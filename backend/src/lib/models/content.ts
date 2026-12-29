import { Schema } from "mongoose";
import { LEVELS } from "./user";
import { created, define, ref, type Id } from "./define";

type Level = (typeof LEVELS)[number];

/* ---------- Curriculum (admin-managed) ---------- */
export interface LessonDoc {
  slug: string;
  title: string;
  level: Level;
  skill: string;
  topic: string;
  order: number;
  explanation: string;
  examples: { en: string; note: string }[];
  kannadaHint: string;
  estimatedMinutes: number;
  published: boolean;
  version: number;
}
export const Lesson = define<LessonDoc>("Lesson", {
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true, maxlength: 120 },
  level: { type: String, enum: LEVELS, required: true, index: true },
  skill: { type: String, default: "grammar" },
  topic: { type: String, required: true },
  order: { type: Number, default: 0 },
  explanation: { type: String, required: true },
  examples: [{ _id: false, en: String, note: String }],
  kannadaHint: { type: String, default: "" },
  estimatedMinutes: { type: Number, default: 5 },
  published: { type: Boolean, default: true },
  version: { type: Number, default: 1 },
});

export interface QuestionDoc {
  lessonId: Id;
  type: "mcq" | "fill";
  prompt: string;
  options: string[];
  answer: string; // mcq: exact option; fill: accepted answers separated by "|"
  explanation: string;
  difficulty: number;
}
export const Question = define<QuestionDoc>("Question", {
  lessonId: { type: Schema.Types.ObjectId, ref: "Lesson", required: true, index: true },
  type: { type: String, enum: ["mcq", "fill"], required: true },
  prompt: { type: String, required: true },
  options: [String],
  answer: { type: String, required: true },
  explanation: { type: String, required: true },
  difficulty: { type: Number, min: 1, max: 3, default: 1 },
});

export interface ScenarioDoc {
  slug: string;
  title: string;
  level: Level;
  description?: string;
  persona: string; // role the AI plays
  opening: string; // first question shown to the learner
  published: boolean;
  category?: string; // interview | college | services | travel | daily | work
  goal?: string; // what the learner must achieve in the role-play
  phrases?: string[]; // useful phrases; the report lists the ones not used
}
export const Scenario = define<ScenarioDoc>("Scenario", {
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  level: { type: String, enum: LEVELS, default: "beginner" },
  description: String,
  persona: { type: String, required: true },
  opening: { type: String, required: true },
  published: { type: Boolean, default: true },
  category: { type: String, default: "daily" },
  goal: { type: String, default: "" },
  phrases: { type: [String], default: [] },
});

export interface WordDoc {
  word: string;
  meaning: string;
  kannada: string;
  example: string;
  level: Level;
}
export const Word = define<WordDoc>("Word", {
  word: { type: String, required: true, unique: true },
  meaning: { type: String, required: true },
  kannada: { type: String, default: "" },
  example: { type: String, required: true },
  level: { type: String, enum: LEVELS, default: "beginner" },
});

export interface PronTargetDoc {
  text: string;
  level: Level;
  tip?: string;
}
export const PronTarget = define<PronTargetDoc>("PronTarget", {
  text: { type: String, required: true, unique: true },
  level: { type: String, enum: LEVELS, default: "beginner" },
  tip: String,
});

/* ---------- Learner data ---------- */
export interface ProgressDoc {
  userId: Id;
  lessonId: Id;
  answered: number;
  correct: number;
  recent: boolean[]; // last 5 results
  mastered: boolean;
}
export const LessonProgress = define<ProgressDoc>(
  "LessonProgress",
  {
    userId: ref(),
    lessonId: ref(false),
    answered: { type: Number, default: 0 },
    correct: { type: Number, default: 0 },
    recent: [Boolean],
    mastered: { type: Boolean, default: false },
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, lessonId: 1 }, { unique: true }),
);

export const Attempt = define<{ userId: Id; lessonId: Id; questionId: Id; answer: string; correct: boolean }>(
  "Attempt",
  { userId: ref(), lessonId: Schema.Types.ObjectId, questionId: Schema.Types.ObjectId, answer: String, correct: Boolean },
  created,
);

/** One row per learning action; drives streak, weekly activity and skill evidence. */
/** Every kind of practice that earns XP and counts towards the streak. */
export const ACTIVITY_TYPES = [
  "lesson_question",
  "tutor",
  "translate",
  "speaking",
  "writing",
  "vocabulary",
  "pronunciation",
  "talk",
  "placement",
  "mistake_review",
  "game",
  "classroom",
  "library",
  "drill",
  "mission",
  "interview",
  "daily_phrase",
] as const;

export const Activity = define<{ userId: Id; type: string; day: string; detail?: string }>(
  "Activity",
  {
    userId: ref(),
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    day: { type: String, required: true }, // YYYY-MM-DD (UTC)
    detail: String,
  },
  created,
  (s) => s.index({ userId: 1, day: 1 }),
);

type Turn = { role: "user" | "assistant"; text?: string; data?: unknown };
const turns = [{ _id: false, role: { type: String, enum: ["user", "assistant"], required: true }, text: String, data: Schema.Types.Mixed, at: { type: Date, default: Date.now } }];

export interface TutorSessionDoc {
  userId: Id;
  mode: "explain" | "correct" | "questions" | "roleplay" | "free";
  title?: string;
  turns: Turn[];
}
export const TutorSession = define<TutorSessionDoc>("TutorSession", {
  userId: ref(),
  mode: { type: String, enum: ["explain", "correct", "questions", "roleplay", "free"], default: "correct" },
  title: String,
  turns,
});

export interface SpeakingSessionDoc {
  userId: Id;
  scenarioId?: Id;
  scenarioTitle?: string;
  turns: Turn[];
  summary?: unknown;
  ended: boolean;
}
export const SpeakingSession = define<SpeakingSessionDoc>("SpeakingSession", {
  userId: ref(),
  scenarioId: Schema.Types.ObjectId,
  scenarioTitle: String,
  turns,
  summary: Schema.Types.Mixed,
  ended: { type: Boolean, default: false },
});

export interface TranslationDoc {
  userId: Id;
  source: string;
  result?: Record<string, unknown>;
  saved: boolean;
}
export const Translation = define<TranslationDoc>("Translation", {
  userId: ref(),
  source: { type: String, required: true },
  result: Schema.Types.Mixed,
  saved: { type: Boolean, default: false },
});

export const Writing = define<{ userId: Id; kind?: string; text?: string; result?: unknown }>("Writing", {
  userId: ref(),
  kind: String,
  text: String,
  result: Schema.Types.Mixed,
});

export interface VocabDoc {
  userId: Id;
  word: string;
  meaning?: string;
  kannada?: string;
  example?: string;
  ease: number; // spaced repetition (SM-2 lite)
  intervalDays: number;
  reps: number;
  nextReviewAt: Date;
  mastery: number;
}
export const Vocab = define<VocabDoc>(
  "Vocab",
  {
    userId: ref(),
    word: { type: String, required: true },
    meaning: String,
    kannada: String,
    example: String,
    ease: { type: Number, default: 2.5 },
    intervalDays: { type: Number, default: 0 },
    reps: { type: Number, default: 0 },
    nextReviewAt: { type: Date, default: () => new Date(), index: true },
    mastery: { type: Number, default: 0 },
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, word: 1 }, { unique: true }),
);

/**
 * Mistake book: every correction from talk/tutor/speaking/writing, with what was said, the fix and why.
 * Reviewed on a spaced schedule (1, 3, 7, 14, 30 days); "mastered" after the 30-day review is passed.
 */
export interface MistakeDoc {
  userId: Id;
  category: string;
  source?: string;
  original?: string;
  corrected?: string;
  explanation?: string;
  example?: string;
  stage: number; // index into REVIEW_STEPS_DAYS
  nextReviewAt: Date;
  lastReviewedAt?: Date;
  lapses: number;
  mastered: boolean;
  createdAt?: Date;
}
export const REVIEW_STEPS_DAYS = [1, 3, 7, 14, 30] as const;
export const Mistake = define<MistakeDoc>(
  "Mistake",
  {
    userId: ref(),
    category: { type: String, required: true },
    source: String,
    original: { type: String, default: "", maxlength: 400 },
    corrected: { type: String, default: "", maxlength: 400 },
    explanation: { type: String, default: "", maxlength: 600 },
    example: { type: String, default: "", maxlength: 300 },
    stage: { type: Number, default: 0 },
    nextReviewAt: { type: Date, default: () => new Date(Date.now() + 24 * 3600_000), index: true },
    lastReviewedAt: Date,
    lapses: { type: Number, default: 0 },
    mastered: { type: Boolean, default: false },
  },
  created,
);

export const Feedback = define<{ userId: Id; kind: string; helpful?: boolean; comment?: string; ref?: string }>(
  "Feedback",
  { userId: { type: Schema.Types.ObjectId, required: true }, kind: { type: String, required: true }, helpful: Boolean, comment: { type: String, maxlength: 500 }, ref: String },
  created,
);

export const ProviderUsage = define<{ provider: string; task: string; status: string; latencyMs: number }>(
  "ProviderUsage",
  { provider: String, task: String, status: String, latencyMs: Number },
  created,
  (s) => s.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }),
);

export const Setting = define<{ key: string; value: unknown }>("Setting", { key: { type: String, unique: true }, value: Schema.Types.Mixed });

export const FLAGS = ["tutor", "translator", "speech", "writing", "classroom", "library"] as const;
export type Flag = (typeof FLAGS)[number];
