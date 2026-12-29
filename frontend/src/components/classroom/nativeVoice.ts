"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/client";

/**
 * Natural Kannada / Telugu / Hindi narration.
 * Browsers rarely ship these voices, so the server turns the text into speech (Gemini voices, POST /api/v1/tts).
 * The learner picks the engine and the voice; the choice is remembered on this device.
 *   "ai"     natural voice from the server (falls back to the device voice, then to captions, when it is busy)
 *   "device" a Kannada/Telugu voice installed in this browser, if there is one
 *   "off"    captions only
 */

export type NativeLang = "kn" | "te" | "hi";
export type NativePrefs = { engine: "ai" | "device" | "off"; voice: string };
export type NativeVoiceInfo = { id: string; label: string; style: string; gender: "woman" | "man" };

const KEY = "kl_native_voice";
const DEFAULT: NativePrefs = { engine: "ai", voice: "Kore" };

/* ---------- saved choice (shared by every component on the page) ---------- */
let prefs: NativePrefs | null = null;
const subs = new Set<() => void>();

function read(): NativePrefs {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<NativePrefs> | null;
    if (j && (j.engine === "ai" || j.engine === "device" || j.engine === "off")) return { engine: j.engine, voice: typeof j.voice === "string" && /^[A-Za-z]{3,24}$/.test(j.voice) ? j.voice : DEFAULT.voice };
  } catch {
    /* private mode or bad data: use the default */
  }
  return DEFAULT;
}
export const getNativePrefs = (): NativePrefs => (prefs ??= typeof window === "undefined" ? DEFAULT : read());
export function setNativePrefs(next: Partial<NativePrefs>) {
  prefs = { ...getNativePrefs(), ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* the choice just is not remembered */
  }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const useNativePrefs = () => useSyncExternalStore(subscribe, getNativePrefs, () => DEFAULT);

/* ---------- which natural voices the server offers ---------- */
type Offer = { native: boolean; voices: NativeVoiceInfo[]; defaultVoice: string };
let offer: Promise<Offer> | null = null;
export function loadVoiceOffer(): Promise<Offer> {
  offer ??= api<Offer>("/tts").catch(() => {
    offer = null; // try again next time
    return { native: false, voices: [], defaultVoice: DEFAULT.voice };
  });
  return offer;
}
export function useVoiceOffer() {
  const [o, setO] = useState<Offer | null>(null);
  useEffect(() => {
    let live = true;
    void loadVoiceOffer().then((v) => live && setO(v));
    return () => {
      live = false;
    };
  }, []);
  return o;
}

/* ---------- audio clips ---------- */
const clips = new Map<string, Promise<string | null>>(); // key -> blob URL, or null when the server could not make it
let downUntil = 0; // after "busy" answers go straight to the fallback for a short while

export function clipFor(text: string, lang: NativeLang, voice: string): Promise<string | null> {
  const key = `${lang}|${voice}|${text}`;
  const hit = clips.get(key);
  if (hit) return hit;
  if (Date.now() < downUntil) return Promise.resolve(null);
  const p = (async () => {
    try {
      const res = await fetch("/api/v1/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang, voice }) });
      if (!res.ok) {
        if (res.status === 503 || res.status === 429) downUntil = Date.now() + (res.status === 429 ? 20_000 : 60_000);
        clips.delete(key);
        return null;
      }
      return URL.createObjectURL(await res.blob());
    } catch {
      clips.delete(key);
      return null;
    }
  })();
  clips.set(key, p);
  if (clips.size > 40) {
    const oldest = clips.keys().next().value as string;
    void clips.get(oldest)?.then((u) => u && URL.revokeObjectURL(u));
    clips.delete(oldest);
  }
  return p;
}

/** Sentence-sized pieces (the server accepts up to 300 characters per clip), so the first words start sooner. */
export function splitForSpeech(text: string, max = 240): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?।॥…])\s+/)
    .filter(Boolean);
  const out: string[] = [];
  let cur = "";
  const push = (s: string) => {
    if (cur && (cur + " " + s).length > max) {
      out.push(cur);
      cur = s;
    } else cur = cur ? `${cur} ${s}` : s;
  };
  for (const s of sentences) {
    if (s.length <= max) push(s);
    else {
      // a very long sentence: cut at commas, then at spaces
      let rest = s;
      while (rest.length > max) {
        const cut = Math.max(rest.lastIndexOf(",", max), rest.lastIndexOf(" ", max));
        const at = cut > max / 3 ? cut + 1 : max;
        push(rest.slice(0, at).trim());
        rest = rest.slice(at).trim();
      }
      if (rest) push(rest);
    }
  }
  if (cur) out.push(cur);
  return out;
}

let current: AbortController | null = null;
/** Stop whatever natural-voice audio is playing. */
export function stopNative() {
  current?.abort();
  current = null;
}

function play(url: string, rate: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const a = new Audio(url);
    a.playbackRate = rate;
    const end = () => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    };
    const onAbort = () => {
      a.pause();
      end();
    };
    signal.addEventListener("abort", onAbort);
    a.onended = end;
    a.onerror = end;
    a.play().catch(end);
  });
}

/**
 * Speak `text` with a natural voice. Resolves true when it was spoken (even if stopped), false when the natural voice
 * is not available, so the caller can use the device voice or captions instead. Next sentences are fetched while one plays.
 */
export async function speakNative(text: string, lang: NativeLang, o: { voice: string; rate?: number; signal?: AbortSignal; onLoading?: (loading: boolean) => void }): Promise<boolean> {
  stopNative();
  const ac = new AbortController();
  current = ac;
  const stop = () => ac.abort();
  o.signal?.addEventListener("abort", stop);
  try {
    const parts = splitForSpeech(text);
    if (!parts.length) return true;
    const ahead = (i: number) => (i < parts.length ? clipFor(parts[i], lang, o.voice) : null);
    let next = ahead(0);
    ahead(1);
    for (let i = 0; i < parts.length; i++) {
      const pending = next;
      next = ahead(i + 1);
      ahead(i + 2);
      o.onLoading?.(true);
      const url = await pending;
      o.onLoading?.(false);
      if (ac.signal.aborted) return true;
      if (!url) return i > 0; // the first piece failed: let the caller fall back; later pieces: carry on with what played
      await play(url, o.rate ?? 1, ac.signal);
      if (ac.signal.aborted) return true;
    }
    return true;
  } finally {
    o.onLoading?.(false);
    o.signal?.removeEventListener("abort", stop);
    if (current === ac) current = null;
  }
}

/** Start preparing the first sentence of the next few native lines, so there is no long pause between them. */
export function warmNative(lines: { text: string; lang?: string }[]) {
  const p = getNativePrefs();
  if (p.engine !== "ai") return;
  for (const l of lines.slice(0, 3)) {
    if (l.lang === "kn" || l.lang === "te" || l.lang === "hi") {
      const first = splitForSpeech(l.text)[0];
      if (first) void clipFor(first, l.lang, p.voice);
    }
  }
}
