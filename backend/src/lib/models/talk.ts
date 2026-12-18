import { Schema } from "mongoose";
import { define, ref, type Id } from "./define";

/* ---------- Talk: voice-first free conversation ---------- */
export type TalkCorrection = { original: string; corrected: string; why: string };
export type TalkSlip = { category: string; original: string; corrected: string };
export interface TalkTurn {
  role: "user" | "assistant";
  text: string;
  at?: Date;
  // learner turns
  spoken?: boolean;
  words?: number;
  durationMs?: number | null;
  wpm?: number | null;
  fillers?: number;
  fillerWords?: Record<string, number>;
  // tutor turns
  correction?: TalkCorrection | null;
  natural?: string;
  slips?: TalkSlip[];
  kannadaHint?: string;
  teach?: { meaning: string; say_it: string; note?: string } | null;
  /** Sentence the learner is asked to repeat next (from a teach card, or a correction while they retry). */
  target?: string;
  latencyMs?: number;
}
export interface TalkSessionDoc {
  userId: Id;
  topic: string; // key: see TOPICS in lib/ai/talk.ts, or "focus"
  topicLabel: string;
  focusCategory?: string;
  length: "short" | "normal";
  level: string;
  turns: TalkTurn[];
  report?: unknown;
  ended: boolean;
  endedAt?: Date;
}
export const TalkSession = define<TalkSessionDoc>(
  "TalkSession",
  {
    userId: ref(),
    topic: { type: String, default: "free" },
    topicLabel: { type: String, default: "Free talk" },
    focusCategory: String,
    length: { type: String, enum: ["short", "normal"], default: "normal" },
    level: { type: String, default: "beginner" },
    turns: [
      {
        _id: false,
        role: { type: String, enum: ["user", "assistant"], required: true },
        text: { type: String, default: "", maxlength: 2000 },
        at: { type: Date, default: Date.now },
        spoken: Boolean,
        words: Number,
        durationMs: Number,
        wpm: Number,
        fillers: Number,
        fillerWords: Schema.Types.Mixed,
        correction: Schema.Types.Mixed,
        natural: String,
        slips: Schema.Types.Mixed,
        kannadaHint: String,
        teach: Schema.Types.Mixed,
        target: String,
        latencyMs: Number,
      },
    ],
    report: Schema.Types.Mixed,
    ended: { type: Boolean, default: false },
    endedAt: Date,
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, createdAt: -1 }),
);

/* ---------- Tutor memory: what the tutor remembers between sessions (learner-editable) ---------- */
export interface TutorMemoryDoc {
  userId: Id;
  interests: string[];
  goals: string[];
  facts: string[];
  lastTopic?: string;
}
export const TutorMemory = define<TutorMemoryDoc>(
  "TutorMemory",
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true },
    interests: { type: [String], default: [] },
    goals: { type: [String], default: [] },
    facts: { type: [String], default: [] },
    lastTopic: { type: String, default: "" },
  },
  { timestamps: true },
);
