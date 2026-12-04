"use client";
// Voice choices. Two engines honour the same choice:
//  - Kokoro (server, when the AI service runs): fixed voice ids from the Kokoro voice list.
//  - The browser's own voices (always available): matched by name, kids' voices use a higher pitch.

export type VoicePreset = {
  id: string;
  label: string;
  group: "Female" | "Male" | "Kids";
  kokoro?: string; // Kokoro voice id; kids' voices are browser-only
  browserHints: string[]; // name fragments to look for in speechSynthesis voices
  pitch: number;
  rate: number;
};

export const PRESETS: VoicePreset[] = [
  { id: "f1", label: "Heart", group: "Female", kokoro: "af_heart", browserHints: ["aria", "jenny", "zira"], pitch: 1, rate: 0.95 },
  { id: "f2", label: "Bella", group: "Female", kokoro: "af_bella", browserHints: ["jenny", "samantha", "hazel"], pitch: 1.05, rate: 0.95 },
  { id: "f3", label: "Nicole", group: "Female", kokoro: "af_nicole", browserHints: ["neerja", "heera", "susan"], pitch: 0.95, rate: 0.9 },
  { id: "f4", label: "Sarah", group: "Female", kokoro: "af_sarah", browserHints: ["sonia", "libby", "female"], pitch: 1.1, rate: 1 },
  { id: "f5", label: "Sky", group: "Female", kokoro: "af_sky", browserHints: ["google us english", "karen", "tessa"], pitch: 1.15, rate: 1 },
  { id: "m1", label: "Michael", group: "Male", kokoro: "am_michael", browserHints: ["guy", "david", "mark"], pitch: 1, rate: 0.95 },
  { id: "m2", label: "Fenrir", group: "Male", kokoro: "am_fenrir", browserHints: ["ryan", "george", "james"], pitch: 0.9, rate: 0.9 },
  { id: "m3", label: "Puck", group: "Male", kokoro: "am_puck", browserHints: ["prabhat", "rishi", "daniel"], pitch: 1.05, rate: 1 },
  { id: "m4", label: "Adam", group: "Male", kokoro: "am_adam", browserHints: ["alex", "male", "fred"], pitch: 0.95, rate: 0.95 },
  { id: "m5", label: "Echo", group: "Male", kokoro: "am_echo", browserHints: ["google uk english male", "oliver", "thomas"], pitch: 1.1, rate: 1 },
  { id: "k1", label: "Kid (girl)", group: "Kids", browserHints: ["aria", "jenny", "zira", "samantha", "female"], pitch: 1.75, rate: 1.05 },
  { id: "k2", label: "Kid (boy)", group: "Kids", browserHints: ["guy", "david", "mark", "male"], pitch: 1.55, rate: 1.05 },
];

const KEY = "et_voice";
export const getVoiceId = () => (typeof window === "undefined" ? "f1" : localStorage.getItem(KEY) ?? "f1");
export const setVoiceId = (id: string) => {
  localStorage.setItem(KEY, id);
  window.dispatchEvent(new Event("et-voice"));
};
export const presetById = (id: string) => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

/** Browser voices are loaded asynchronously in Chrome. */
export function browserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  return window.speechSynthesis.getVoices();
}

/** Best installed English voice for a preset (by name hint), else any English voice. */
export function pickBrowserVoice(p: VoicePreset, lang: "en" | "kn"): SpeechSynthesisVoice | undefined {
  const all = browserVoices();
  const prefix = lang === "kn" ? "kn" : "en";
  let pool = all.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  // "male" is a substring of "female": keep the genders apart explicitly.
  if (p.group === "Male" || p.id === "k2") pool = pool.filter((v) => !/female|aria|jenny|zira|hazel|susan|samantha|neerja|heera|sonia|libby/i.test(v.name));
  for (const hint of p.browserHints) {
    const hit = pool.find((v) => v.name.toLowerCase().includes(hint));
    if (hit) return hit;
  }
  return pool.find((v) => v.lang.toLowerCase() === "en-in") ?? pool[0];
}
