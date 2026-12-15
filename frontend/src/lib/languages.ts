import { getPractice } from "./practice";

// Learner languages (mirror of backend/src/lib/languages.ts). Speech and text-to-speech use the BCP-47 tag.
export type NativeLang = "kn" | "te" | "hi";
export type SpeechLang = "en" | NativeLang;

export const NATIVE: Record<NativeLang, { name: string; native: string; bcp47: string; script: RegExp; placeholder: string }> = {
  kn: { name: "Kannada", native: "ಕನ್ನಡ", bcp47: "kn-IN", script: /[ಀ-೿]/g, placeholder: "ನಾನು ನಾಳೆ ಕಾಲೇಜಿಗೆ ಹೋಗುತ್ತೇನೆ" },
  te: { name: "Telugu", native: "తెలుగు", bcp47: "te-IN", script: /[ఀ-౿]/g, placeholder: "నేను రేపు కాలేజీకి వెళ్తాను" },
  hi: { name: "Hindi", native: "हिन्दी", bcp47: "hi-IN", script: /[ऀ-ॿ]/g, placeholder: "मैं कल कॉलेज जाऊँगा" },
};
export const NATIVE_KEYS = Object.keys(NATIVE) as NativeLang[];
export const isNative = (s: string | undefined): s is NativeLang => !!s && s in NATIVE;
/** English uses the learner's chosen accent (Settings: Practice), the others their fixed tag. */
export const speechTag = (l: SpeechLang) => (l === "en" ? getPractice().accent : NATIVE[l].bcp47);

/** Which Indic script the text is mostly written in (for the HTML lang attribute and voices), or undefined for English. */
export function scriptOf(text: string): NativeLang | undefined {
  let best: NativeLang | undefined;
  let max = 0;
  for (const k of NATIVE_KEYS) {
    const n = text.match(NATIVE[k].script)?.length ?? 0;
    if (n > max) (max = n), (best = k);
  }
  return best;
}
