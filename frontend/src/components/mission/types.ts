/** Daily speaking mission, as the backend sends it (GET /mission/today). */
export type MissionLang = "kn" | "te" | "hi";
export type MissionPhrase = { en: string; native: string; passed: boolean; done: boolean };
export type StepKey = "warmup" | "conversation" | "review";
export type MissionState = {
  day: string;
  lang: MissionLang;
  phrases: MissionPhrase[];
  steps: Record<StepKey, boolean>;
  conversation: { kind: "talk"; topic: string; label: string; href: string };
  review: { due: number };
  completed: boolean;
  completedNow?: boolean;
  streak: number;
  xp: number;
  level: number | string;
};
export type CheckResult = { ok: boolean; expected: string; mission: MissionState };

export const STEP_ORDER: StepKey[] = ["warmup", "conversation", "review"];

/** The step to work on now: the first one not done (null when all three are). */
export function currentStep(m: MissionState): StepKey | null {
  return STEP_ORDER.find((k) => !m.steps[k]) ?? null;
}

export const stepsDone = (m: MissionState) => STEP_ORDER.filter((k) => m.steps[k]).length;

/** Short lines in the learner's own language. */
export const NATIVE: Record<MissionLang, Record<"sub" | StepKey | "perfect" | "almost", string>> = {
  kn: { sub: "ಪ್ರತಿದಿನ 10 ನಿಮಿಷ ಇಂಗ್ಲಿಷ್ ಮಾತನಾಡಿ", warmup: "ನನ್ನ ನಂತರ ಹೇಳಿ", conversation: "ಇಂದಿನ ಮಾತುಕತೆ", review: "ತಪ್ಪುಗಳನ್ನು ಸರಿಪಡಿಸಿ", perfect: "ಸರಿಯಾಗಿದೆ!", almost: "ಇನ್ನೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ" },
  te: { sub: "ప్రతిరోజూ 10 నిమిషాలు ఇంగ్లీష్ మాట్లాడండి", warmup: "నా తర్వాత చెప్పండి", conversation: "ఈ రోజు సంభాషణ", review: "తప్పులను సరిదిద్దండి", perfect: "సరిగ్గా ఉంది!", almost: "మళ్ళీ ప్రయత్నించండి" },
  hi: { sub: "हर दिन 10 मिनट अंग्रेज़ी बोलें", warmup: "मेरे बाद बोलिए", conversation: "आज की बातचीत", review: "गलतियाँ सुधारें", perfect: "बिल्कुल सही!", almost: "फिर से कोशिश करें" },
};
