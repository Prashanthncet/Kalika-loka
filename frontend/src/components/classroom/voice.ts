"use client";
import { lineSeconds, type Line, type Speaker } from "./lesson";
import { getNativePrefs, speakNative } from "./nativeVoice";

/**
 * Classroom narration through the browser's own voices (works offline). Each person has a distinct voice:
 * Ms. Kavya: a female en-IN voice when installed; Arjun: a male voice; Meera: another female voice, higher.
 * When the browser has no voices (or speech is muted) lines advance on a reading timer instead.
 */
type Spec = { female: boolean; hints: string[]; pitch: number; rate: number; skip?: number };
const SPECS: Record<Speaker, Spec> = {
  teacher: { female: true, hints: ["neerja", "heera", "veena", "kalpana", "female", "zira", "aria", "jenny"], pitch: 1, rate: 0.95 },
  arjun: { female: false, hints: ["prabhat", "ravi", "hemant", "rishi", "guy", "david", "mark", "male"], pitch: 0.95, rate: 1.04 },
  meera: { female: true, hints: ["swara", "sonia", "libby", "samantha", "hazel", "jenny", "aria", "zira"], pitch: 1.22, rate: 1, skip: 1 },
  student: { female: true, hints: [], pitch: 1, rate: 1 },
  rohan: { female: false, hints: ["ravi", "hemant", "prabhat", "david", "guy", "mark", "male"], pitch: 0.85, rate: 1, skip: 1 },
};
const FEMALE = /female|neerja|heera|veena|kalpana|swara|zira|aria|jenny|hazel|susan|samantha|sonia|libby|karen|tessa|moira/i;

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

type VLang = "en" | "kn" | "te" | "hi";
function voices(lang: VLang) {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
}

export function voiceFor(speaker: Speaker, lang: VLang = "en"): SpeechSynthesisVoice | undefined {
  const spec = SPECS[speaker];
  const all = voices(lang);
  if (lang !== "en") return all[0];
  const gendered = all.filter((v) => (spec.female ? FEMALE.test(v.name) : !FEMALE.test(v.name)));
  const pool = gendered.length ? gendered : all;
  const indian = pool.filter((v) => /-in$/i.test(v.lang));
  for (const h of spec.hints) {
    const hit = (indian.length ? indian : pool).find((v) => v.name.toLowerCase().includes(h)) ?? pool.find((v) => v.name.toLowerCase().includes(h));
    if (hit) {
      // Meera should not share Ms. Kavya's voice when another one exists
      if (spec.skip && hit === voiceFor(spec.female ? "teacher" : "arjun")) continue;
      return hit;
    }
  }
  const base = indian.length ? indian : pool;
  return base[Math.min(spec.skip ?? 0, base.length - 1)];
}

type SpeakOpts = { rate: number; muted: boolean; signal: AbortSignal; onLoading?: (loading: boolean) => void };

/**
 * Speak one line; resolves when it ends (or is cancelled).
 * Kannada/Telugu/Hindi lines use the natural server voice the learner picked, then a device voice, then a reading timer.
 */
export async function speakLine(line: Line, opts: SpeakOpts): Promise<void> {
  const lang = line.lang ?? "en";
  const prefs = getNativePrefs();
  if (lang !== "en" && !opts.muted && prefs.engine === "ai") {
    const spoken = await speakNative(line.text, lang, { voice: prefs.voice, rate: opts.rate, signal: opts.signal, onLoading: opts.onLoading });
    if (spoken || opts.signal.aborted) return;
  }
  if (lang !== "en" && prefs.engine === "off") return speakWithDevice(line, { ...opts, muted: true });
  return speakWithDevice(line, opts);
}

/** The browser's own voices (works offline). A line with no usable voice stays on screen for a reading time instead. */
function speakWithDevice(line: Line, opts: SpeakOpts): Promise<void> {
  return new Promise((resolve) => {
    if (opts.signal.aborted) return resolve();
    const lang = line.lang ?? "en";
    const spec = SPECS[line.speaker];
    const voice = !opts.muted && canSpeak() ? voiceFor(line.speaker, lang) : undefined;
    // A native line with no native voice stays on screen for at least 4 s so it can be read.
    const ms = Math.max(lineSeconds(line.text, opts.rate) * 1000, lang !== "en" && !voice ? 4000 : 0);
    let done = false;
    let guard: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      opts.signal.removeEventListener("abort", onAbort);
      resolve();
    };
    const onAbort = () => {
      if (canSpeak()) window.speechSynthesis.cancel();
      finish();
    };
    opts.signal.addEventListener("abort", onAbort);
    if (!voice) {
      // reading pace for captions only
      guard = setTimeout(finish, ms + 400);
      return;
    }
    const u = new SpeechSynthesisUtterance(line.text);
    u.voice = voice;
    u.lang = voice.lang;
    u.pitch = spec.pitch;
    u.rate = Math.min(2, (lang !== "en" ? 0.9 : spec.rate) * opts.rate);
    u.onend = finish;
    u.onerror = finish;
    // Chrome sometimes never fires onend for long text: give up after twice the expected time.
    guard = setTimeout(finish, ms * 2.2 + 3000);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  });
}

/** Voices load asynchronously in Chromium: call back once they are available. */
export function onVoicesReady(cb: () => void) {
  if (!canSpeak()) return () => {};
  if (window.speechSynthesis.getVoices().length) cb();
  window.speechSynthesis.addEventListener("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
}
