import type { Line, Speaker } from "./lesson";

/** The student's own language. Anything that is not kn/te/hi counts as Kannada. */
export type Native = "kn" | "te" | "hi";
export type ScriptLang = "en" | Native;

export const toNative = (s?: string | null): Native => (s === "te" || s === "hi" ? s : "kn");

export const NATIVE_NAME: Record<Native, { native: string; english: string }> = {
  kn: { native: "ಕನ್ನಡ", english: "Kannada" },
  te: { native: "తెలుగు", english: "Telugu" },
  hi: { native: "हिंदी", english: "Hindi" },
};
/** "See it in Kannada" in Kannada, etc. */
export const SEE_IN: Record<Native, string> = { kn: "ಕನ್ನಡದಲ್ಲಿ ನೋಡಿ", te: "తెలుగులో చూడండి", hi: "हिंदी में देखें" };
export const EXPLAIN_IN: Record<Native, string> = { kn: "Explain in ಕನ್ನಡ", te: "Explain in తెలుగు", hi: "हिंदी में समझाइए" };
export const EXPLAIN_AGAIN: Record<Native, string> = { kn: "Explain again in ಕನ್ನಡ", te: "Explain again in తెలుగు", hi: "फिर से हिंदी में समझाइए" };

/** Which script a piece of text is mostly written in (by the first native-script letter found). */
export function scriptOf(text: string): ScriptLang {
  if (/[ಀ-೿]/.test(text)) return "kn";
  if (/[ఀ-౿]/.test(text)) return "te";
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  return "en";
}

/** Split a reply into paragraphs (one per newline), each tagged with its own script. */
export function splitScripts(text: string): { text: string; lang: ScriptLang }[] {
  return text
    .split(/\n+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ text: t, lang: scriptOf(t) }));
}

/** A teacher reply as narration lines: English lines use the English voice, native lines a native voice if there is one. */
/** The model sometimes slips a letter of another script (e.g. Korean) into Kannada or Telugu; drop anything we never teach in. */
export const stripForeign = (s: string) => s.replace(/[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Arabic}\p{Script=Cyrillic}\p{Script=Tamil}\p{Script=Malayalam}\p{Script=Bengali}\p{Script=Gujarati}\p{Script=Gurmukhi}\p{Script=Oriya}\p{Script=Sinhala}]+/gu, "");

export function replyLines(text: string, speaker: Speaker = "teacher"): Line[] {
  const clean = stripForeign(text);
  const parts = splitScripts(clean);
  return (parts.length ? parts : [{ text: clean, lang: "en" as ScriptLang }]).map((p) => ({ speaker, text: p.text, lang: p.lang }));
}

/** True when the browser has a speech voice for this language. */
export function hasVoice(lang: Native): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang));
}
