import { z } from "zod";
import { chatJson } from "../providers/llm";

export const PlanNoteSchema = z.object({
  note: z.string().min(10).max(420),
  kn: z.string().max(300).optional(),
});
export type PlanNote = z.infer<typeof PlanNoteSchema>;

const SYSTEM = `You are a warm English coach for Kannada-speaking college students in India.
Write a personal note of EXACTLY two short sentences (max 45 words) about the student's study plan:
first a sentence of encouragement (mention their strongest skill only if it is given), then what the plan will focus on and why.
Never claim anything about the student that is not in the facts given. Plain, friendly English. No lists, no emojis.
Reply with ONLY JSON: {"note": "...", "kn": "..."} where "kn" is one short encouraging sentence in Kannada script (omit "kn" if not asked).`;

/** Small models sometimes answer in Telugu or another script: keep the line only if it is really Kannada. */
export function kannadaOnly(s?: string) {
  const t = s?.trim();
  if (!t || !/[ಀ-೿]/.test(t) || /[ऀ-౿ഀ-෿]/.test(t)) return undefined;
  return t;
}

/** One short LLM call. Callers must treat failure as "no note": the plan works without it. */
export async function planNote(input: { cefr: string; goal: string; weeks: number; dailyMinutes: number; strongest?: string; weakest?: string; kannada: boolean }) {
  const user = [
    `Estimated level: ${input.cefr} (CEFR).`,
    `Goal: ${input.goal.replace(/_/g, " ")}. Plan: ${input.weeks} weeks, ${input.dailyMinutes} minutes a day.`,
    input.strongest ? `Strongest skill: ${input.strongest}.` : "",
    input.weakest ? `Weakest skill: ${input.weakest}.` : "",
    input.kannada ? "Include kn." : "Omit kn.",
  ]
    .filter(Boolean)
    .join("\n");
  const out = await chatJson(PlanNoteSchema, [
    { role: "system", content: SYSTEM },
    { role: "user", content: user },
  ], "path:note");
  return { en: out.note.trim(), kn: input.kannada ? kannadaOnly(out.kn) : undefined };
}
