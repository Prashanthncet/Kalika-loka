import { Schema } from "mongoose";
import { define, ref, type Id } from "./define";

/**
 * Learner-owned models for games, the writing coach and the phrasebook.
 * Every model here has a userId and must be included in the data export/delete route.
 */

export const GAMES = ["detective", "order", "pairs", "gap", "spell", "sprint", "polite"] as const;
export type GameId = (typeof GAMES)[number];

/** Best score per learner per game. */
export interface GameScoreDoc {
  userId: Id;
  game: GameId;
  best: number;
  last: number;
  plays: number;
  bestCombo: number;
  /** ids of bank items already served, so rounds don't repeat until the pool is used up */
  seen?: string[];
}
export const GameScore = define<GameScoreDoc>(
  "GameScore",
  {
    userId: ref(),
    game: { type: String, enum: GAMES, required: true },
    best: { type: Number, default: 0 },
    last: { type: Number, default: 0 },
    plays: { type: Number, default: 0 },
    bestCombo: { type: Number, default: 0 },
    seen: { type: [String], default: undefined },
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, game: 1 }, { unique: true }),
);

/** Socratic writing coach: one session per piece of writing, with every draft the student saved. */
export const COACH_TASKS = ["self_introduction", "email_professor", "leave_letter", "sop_paragraph", "essay"] as const;
export type CoachTask = (typeof COACH_TASKS)[number];
export const COACH_STAGES = ["blank", "outline", "draft", "revision"] as const;
export type CoachStage = (typeof COACH_STAGES)[number];

export interface CoachDraft {
  text: string;
  words: number;
  stage: CoachStage;
  at: Date;
}
export interface CoachTurn {
  role: "user" | "assistant";
  text?: string;
  data?: unknown;
  at?: Date;
}
export interface WritingCoachSessionDoc {
  userId: Id;
  task: CoachTask;
  topic: string;
  stage: CoachStage;
  drafts: CoachDraft[];
  turns: CoachTurn[];
}
export const WritingCoachSession = define<WritingCoachSessionDoc>("WritingCoachSession", {
  userId: ref(),
  task: { type: String, enum: COACH_TASKS, required: true },
  topic: { type: String, default: "", maxlength: 200 },
  stage: { type: String, enum: COACH_STAGES, default: "blank" },
  drafts: [{ _id: false, text: { type: String, maxlength: 6000 }, words: Number, stage: String, at: { type: Date, default: Date.now } }],
  turns: [{ _id: false, role: { type: String, enum: ["user", "assistant"], required: true }, text: String, data: Schema.Types.Mixed, at: { type: Date, default: Date.now } }],
});

/** Phrasebook: useful whole phrases (the Vocab model has no `kind` field, so phrases live here). */
export interface PhraseDoc {
  userId: Id;
  text: string;
  meaning: string;
  kannada: string;
  category: string;
  example: string;
}
export const Phrase = define<PhraseDoc>(
  "Phrase",
  {
    userId: ref(),
    text: { type: String, required: true, maxlength: 160 },
    meaning: { type: String, default: "", maxlength: 300 },
    kannada: { type: String, default: "", maxlength: 200 },
    category: { type: String, default: "general", maxlength: 40 },
    example: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, text: 1 }, { unique: true }),
);
