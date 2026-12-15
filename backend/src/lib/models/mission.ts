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
