import { Schema } from "mongoose";
import { define, ref, type Id } from "./define";
import type { DebateFeedback, OutlineScene, Scene } from "../classroom/schema";

/* ---------- AI Classroom lessons (user-owned) ---------- */
export interface ClassroomLessonDoc {
  userId: Id;
  topic: string;
  level: string;
  length: "short" | "normal";
  sourceDocId?: string;
  sourceTitle?: string;
  sourceText?: string; // trimmed copy of the library text the lesson was built from
  title: string;
  outline: OutlineScene[];
  scenes: (Scene | null)[]; // generated lazily, cached here
  status: "ready" | "in_progress" | "finished";
  progress: { scene: number; quiz: { scene: number; correct: number; total: number }[] };
  finishedAt?: Date;
}
export const ClassroomLesson = define<ClassroomLessonDoc>("ClassroomLesson", {
  userId: ref(),
  topic: { type: String, required: true, maxlength: 160 },
  level: { type: String, default: "beginner" },
  length: { type: String, enum: ["short", "normal"], default: "short" },
  sourceDocId: String,
  sourceTitle: String,
  sourceText: { type: String, maxlength: 4000 },
  title: { type: String, required: true, maxlength: 120 },
  outline: [{ _id: false, type: { type: String }, title: String, goal: String }],
  scenes: { type: [Schema.Types.Mixed], default: [] },
  status: { type: String, enum: ["ready", "in_progress", "finished"], default: "ready" },
  progress: {
    scene: { type: Number, default: 0 },
    quiz: [{ _id: false, scene: Number, correct: Number, total: Number }],
  },
  finishedAt: Date,
});

/* ---------- Roundtable debates (user-owned) ---------- */
export interface ClassroomDebateDoc {
  userId: Id;
  motion: string;
  side: "for" | "against";
  rounds: number;
  turns: { speaker: "moderator" | "opponent" | "student"; text: string }[];
  status: "open" | "finished";
  feedback?: DebateFeedback;
}
export const ClassroomDebate = define<ClassroomDebateDoc>("ClassroomDebate", {
  userId: ref(),
  motion: { type: String, required: true, maxlength: 200 },
  side: { type: String, enum: ["for", "against"], required: true },
  rounds: { type: Number, default: 3 },
  turns: [{ _id: false, speaker: { type: String, enum: ["moderator", "opponent", "student"] }, text: { type: String, maxlength: 1500 } }],
  status: { type: String, enum: ["open", "finished"], default: "open" },
  feedback: Schema.Types.Mixed,
});
