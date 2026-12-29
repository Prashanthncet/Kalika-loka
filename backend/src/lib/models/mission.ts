import { define, ref, type Id } from "./define";

/** Shared, user-independent cache of English -> Kannada/Telugu/Hindi translations (saves model calls). */
export interface TranslationCacheDoc {
  lang: string;
  text: string;
  translated: string;
  /** Style version: 2 = natural spoken style. Older rows (no v) are formal and get re-translated. */
  v?: number;
}
export const TranslationCache = define<TranslationCacheDoc>(
  "TranslationCache",
  {
    lang: { type: String, required: true },
    text: { type: String, required: true },
    translated: { type: String, required: true },
    v: { type: Number },
  },
  { timestamps: true },
  (s) => s.index({ lang: 1, text: 1 }, { unique: true }),
);

export type MissionStep = "warmup" | "conversation" | "review";

/** One daily speaking mission per learner per UTC day: say-after-me warm-up, one conversation, mistake review. */
export interface MissionDoc {
  userId: Id;
  day: string; // YYYY-MM-DD (UTC)
  level: string;
  lang: string;
  phrases: { en: string; native: string }[];
  warmupPassed: number[];
  warmupDone: number[]; // passed or skipped
  steps: Record<MissionStep, boolean>;
  conversation: { kind: "talk"; topic: string; label: string; href: string };
  completedAt?: Date | null;
  xp: number;
}
export const Mission = define<MissionDoc>(
  "Mission",
  {
    userId: ref(false),
    day: { type: String, required: true },
    level: { type: String, required: true },
    lang: { type: String, required: true },
    phrases: [{ _id: false, en: { type: String, required: true }, native: { type: String, default: "" } }],
    warmupPassed: { type: [Number], default: [] },
    warmupDone: { type: [Number], default: [] },
    steps: {
      warmup: { type: Boolean, default: false },
      conversation: { type: Boolean, default: false },
      review: { type: Boolean, default: false },
    },
    conversation: { kind: { type: String, default: "talk" }, topic: String, label: String, href: String },
    completedAt: { type: Date, default: null },
    xp: { type: Number, default: 0 },
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, day: 1 }, { unique: true }),
);

export type MissionStage = "easy" | "medium" | "hard";
export interface MissionTask {
  key: string; // stable id inside the mission, e.g. "talk"
  stage: MissionStage;
  kind: string; // feature key (talk, roleplay, game, ...)
  title: string;
  hint: string;
  href: string;
  need: number;
  types: string[]; // Activity types that count as evidence
  detail?: string; // Activity detail must start with this (e.g. a game id)
  minutes: number;
  unlockedAt?: Date | null;
  doneAt?: Date | null;
}

/**
 * A learner's mission (the new "Daily mission journey"): 3 stages (Easy, Intermediate, Advanced) of 3 tasks each,
 * strictly in order. It stays open until every task is done, or the learner skips it. Next mission opens the next UTC day.
 */
export interface MissionRunDoc {
  userId: Id;
  seq: number; // 1, 2, 3 ... per learner
  day: string; // UTC day it was opened
  level: string; // the learner's level when it was built
  lang: string;
  signature: string; // hash of what makes this mission recognisable; keeps missions different between students
  phrases: { en: string; native: string }[];
  warmupPassed: number[];
  warmupDone: number[];
  tasks: MissionTask[];
  startedAt: Date;
  completedAt?: Date | null;
  skippedAt?: Date | null;
  xp: number;
}
export const MissionRun = define<MissionRunDoc>(
  "MissionRun",
  {
    userId: ref(false),
    seq: { type: Number, required: true },
    day: { type: String, required: true },
    level: { type: String, required: true },
    lang: { type: String, required: true },
    signature: { type: String, required: true },
    phrases: [{ _id: false, en: { type: String, required: true }, native: { type: String, default: "" } }],
    warmupPassed: { type: [Number], default: [] },
    warmupDone: { type: [Number], default: [] },
    tasks: [
      {
        _id: false,
        key: { type: String, required: true },
        stage: { type: String, enum: ["easy", "medium", "hard"], required: true },
        kind: { type: String, required: true },
        title: { type: String, required: true },
        hint: { type: String, default: "" },
        href: { type: String, required: true },
        need: { type: Number, required: true },
        types: [String],
        detail: String,
        minutes: { type: Number, default: 1 },
        unlockedAt: { type: Date, default: null },
        doneAt: { type: Date, default: null },
      },
    ],
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, default: null },
    skippedAt: { type: Date, default: null },
    xp: { type: Number, default: 0 },
  },
  { timestamps: true },
  (s) => {
    s.index({ userId: 1, seq: 1 }, { unique: true });
    s.index({ day: 1, signature: 1 });
  },
);
