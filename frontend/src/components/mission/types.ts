/** Daily mission journey, as the backend sends it (GET /mission/today). */
export type MissionLang = "kn" | "te" | "hi";
export type MissionPhrase = { en: string; native: string; passed: boolean; done: boolean };
export type StageKey = "easy" | "medium" | "hard";
export type MissionTaskState = {
  key: string;
  kind: string;
  stage: StageKey;
  title: string;
  hint: string;
  href: string;
  need: number;
  have: number;
  minutes: number;
  done: boolean;
  current: boolean;
  locked: boolean;
};
export type MissionStage = { key: StageKey; label: string; blurb: string; tasks: MissionTaskState[]; done: boolean; locked: boolean; current: boolean };
export type MissionState = {
  id: string;
  seq: number; // "Day N" of this learner's journey
  day: string;
  carriedDays: number; // an unfinished mission carries over: how many days old it is
  learnerLevel: string;
  lang: MissionLang;
  phrases: MissionPhrase[];
  stages: MissionStage[];
  currentKey: string | null;
  done: number;
  total: number;
  minutes: number;
  review: { due: number };
  completed: boolean;
  skipped: boolean;
  waiting: boolean; // finished or skipped today: the next mission opens tomorrow
  nextAt: string | null;
  completedNow?: boolean;
  streak: number;
  xp: number;
  level: number;
};
export type CheckResult = { ok: boolean; expected: string; mission: MissionState };

export const allTasks = (m: MissionState) => m.stages.flatMap((s) => s.tasks);
export const currentTask = (m: MissionState) => allTasks(m).find((t) => t.current) ?? null;

/** Short lines in the learner's own language. */
export const NATIVE: Record<MissionLang, Record<"sub" | "warmup" | "perfect" | "almost", string>> = {
  kn: { sub: "ಒಂದೊಂದು ಹಂತವಾಗಿ ಇಂಗ್ಲಿಷ್ ಕಲಿಯಿರಿ", warmup: "ನನ್ನ ನಂತರ ಹೇಳಿ", perfect: "ಸರಿಯಾಗಿದೆ!", almost: "ಇನ್ನೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ" },
  te: { sub: "ఒక్కో మెట్టుగా ఇంగ్లీష్ నేర్చుకోండి", warmup: "నా తర్వాత చెప్పండి", perfect: "సరిగ్గా ఉంది!", almost: "మళ్ళీ ప్రయత్నించండి" },
  hi: { sub: "एक-एक कदम करके अंग्रेज़ी सीखें", warmup: "मेरे बाद बोलिए", perfect: "बिल्कुल सही!", almost: "फिर से कोशिश करें" },
};
