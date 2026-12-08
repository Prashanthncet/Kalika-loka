import { Schema } from "mongoose";
import { define, ref, type Id } from "./define";
import type { PlacementResult, PlacementState } from "../path/placement";
import type { PlanWeek } from "../path/plan";

/** One placement test run. `state` is the adaptive staircase; `current` is the item on screen (options in shown order). */
export interface PlacementTestDoc {
  userId: Id;
  state: PlacementState;
  current?: { id: string; options: string[] } | null;
  answers: { id: string; choice: string; correct: boolean }[];
  done: boolean;
  result?: PlacementResult | null;
}
export const PlacementTest = define<PlacementTestDoc>(
  "PlacementTest",
  {
    userId: ref(),
    state: { type: Schema.Types.Mixed, required: true },
    current: { type: Schema.Types.Mixed, default: null },
    answers: [{ _id: false, id: String, choice: String, correct: Boolean }],
    done: { type: Boolean, default: false },
    result: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);

/** The learner's current study plan (one per user; rebuilt replaces it). */
export interface StudyPlanDoc {
  userId: Id;
  cefr: string;
  goal: string;
  weeks: number;
  dailyMinutes: number;
  startDate: Date;
  plan: PlanWeek[];
  doneTaskIds: string[];
  note?: { en: string; kn?: string } | null;
}
export const StudyPlan = define<StudyPlanDoc>(
  "StudyPlan",
  {
    userId: { type: Schema.Types.ObjectId, required: true, unique: true },
    cefr: { type: String, required: true },
    goal: { type: String, required: true },
    weeks: { type: Number, required: true },
    dailyMinutes: { type: Number, required: true },
    startDate: { type: Date, required: true },
    plan: { type: Schema.Types.Mixed, required: true },
    doneTaskIds: { type: [String], default: [] },
    note: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);
