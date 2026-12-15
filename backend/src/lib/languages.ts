/** Learner languages. One table drives script detection, speech codes, IndicTrans2 codes and prompt wording. */
export const NATIVE_LANGS = ["kn", "te", "hi"] as const;
export type NativeLang = (typeof NATIVE_LANGS)[number];

export const LANGS: Record<NativeLang, { name: string; native: string; script: RegExp; bcp47: string; indic: string }> = {
  kn: { name: "Kannada", native: "ಕನ್ನಡ", script: /[ಀ-೿]/g, bcp47: "kn-IN", indic: "kan_Knda" },
  te: { name: "Telugu", native: "తెలుగు", script: /[ఀ-౿]/g, bcp47: "te-IN", indic: "tel_Telu" },
  hi: { name: "Hindi", native: "हिन्दी", script: /[ऀ-ॿ]/g, bcp47: "hi-IN", indic: "hin_Deva" },
};

/** Which Indic script dominates the text, or null when there is none (plain English or romanised). */
export function detectScript(text: string): NativeLang | null {
  let best: NativeLang | null = null;
  let max = 0;
  for (const k of NATIVE_LANGS) {
    const n = text.match(LANGS[k].script)?.length ?? 0;
    if (n > max) (max = n), (best = k);
  }
  return best;
}

export const isNativeLang = (s: unknown): s is NativeLang => typeof s === "string" && s in LANGS;

const STYLE: Record<NativeLang, { register: string; you: string; stiff: [string, string][] }> = {
  kn: {
    register: "ಮಾತನಾಡುವ ಕನ್ನಡ (everyday spoken Kannada, the way people talk in Karnataka, not the written/textbook form)",
    you: "ನೀವು",
    stiff: [
      ["ನಿಮ್ಮ ಅಭಿಪ್ರಾಯವನ್ನು ವ್ಯಕ್ತಪಡಿಸಿರಿ", "ನಿಮಗೆ ಏನನ್ನಿಸುತ್ತೆ, ಹೇಳಿ"],
      ["ಈ ವಾಕ್ಯದಲ್ಲಿ ಕ್ರಿಯಾಪದವು ಭೂತಕಾಲದಲ್ಲಿದೆ", "ಈ ಸೆಂಟೆನ್ಸ್‌ನಲ್ಲಿ ವರ್ಬ್ ಪಾಸ್ಟ್ ಟೆನ್ಸ್‌ನಲ್ಲಿ ಇದೆ ನೋಡಿ"],
    ],
  },
  te: {
    register: "మాట్లాడే తెలుగు (everyday spoken Telugu, the way people talk in Andhra and Telangana, not the written/textbook form)",
    you: "మీరు",
    stiff: [
      ["మీ అభిప్రాయాన్ని వ్యక్తీకరించండి", "మీకేమనిపిస్తోందో చెప్పండి"],
      ["ఈ వాక్యంలో క్రియాపదం భూతకాలంలో ఉంది", "ఈ సెంటెన్స్‌లో వర్బ్ పాస్ట్ టెన్స్‌లో ఉంది చూడండి"],
    ],
  },
  hi: {
    register: "बोलचाल की हिन्दी (everyday spoken Hindi, the way people talk, not shuddh/textbook Hindi)",
    you: "आप",
    stiff: [
      ["अपने विचार व्यक्त कीजिए", "आपको क्या लगता है, बताइए"],
      ["इस वाक्य में क्रिया भूतकाल में है", "इस सेंटेंस में वर्ब पास्ट टेन्स में है"],
    ],
  },
};

/**
 * Prompt fragment: write natural SPOKEN Kannada/Telugu/Hindi, as a friendly college teacher or older sibling talks to a
 * rural student, not stiff translated text. Shared by every prompt that asks for native-language text.
 */
export function nativeStyle(lang: NativeLang): string {
  const L = LANGS[lang];
  const S = STYLE[lang];
  const ex = S.stiff.map(([bad, good]) => `  stiff: ${bad}\n  natural: ${good}`).join("\n");
  return `${L.name} style (very important): write ${S.register}, like a friendly college teacher or an older sibling talking to a rural student.
- Short, simple sentences. Warm, encouraging, respectful "${S.you}" tone (friendly, but no rude slang; never call the student "dude/dear" or start with filler interjections, just start with the point).
- NOT formal, literary or bookish words. NOT a word-for-word translation of English; say it the way a person would say it aloud.
- Keep English words that people really say in English (smartphone, battery, college, exam, class, interview, tense, sentence, verb, object, bus, canteen) written in ${L.name} script as spoken, or in English letters if technical. Do not invent heavy ${L.name} words for them.
- Only everyday nouns/technical terms stay English; connecting words ("for example", "so", "now", "because") stay in ${L.name}. Write full English example sentences in English letters inside quotes.
- Use ONLY ${L.name} script (${L.native}) plus English words. Never use Tamil or any other Indian script.
Stiff vs natural:
${ex}`;
}
