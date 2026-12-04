import { z } from "zod";

/** Versioned AI output contracts (PRD §10). Bump the version when a prompt or schema changes. */
export const TUTOR_CONTRACT_VERSION = "tutor.v1";

export const IssueSchema = z.object({
  category: z.string().min(1),
  span: z.string().default(""),
  replacement: z.string().default(""),
  explanation_simple: z.string().min(1),
  example: z.string().default(""),
});
export type Issue = z.infer<typeof IssueSchema>;

export const TutorResponseSchema = z.object({
  reply: z.string().min(1),
  original: z.string().default(""),
  corrected: z.string().default(""),
  natural_alternative: z.string().default(""),
  issues: z.array(IssueSchema).max(6).default([]),
  encouragement: z.string().default(""),
  retry_prompt: z.string().default(""),
  kannada_hint: z.string().optional(),
  next_activity: z.object({ type: z.string(), topic: z.string() }).optional(),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
});
export type TutorResponse = z.infer<typeof TutorResponseSchema>;

export const TranslationSchema = z.object({
  natural_english: z.string().min(1),
  professional_english: z.string().min(1),
  literal_meaning: z.string().default(""),
  phrases: z.array(z.object({ kannada: z.string(), english: z.string() })).max(12).default([]),
  vocabulary: z
    .array(z.object({ word: z.string(), meaning: z.string(), kannada: z.string().default("") }))
    .max(8)
    .default([]),
  grammar_note: z.string().default(""),
  try_prompt: z.string().default("Now try saying it in English in your own words."),
});
export type TranslationResult = z.infer<typeof TranslationSchema>;

const Note = z.object({ original: z.string().default(""), suggestion: z.string().default(""), why: z.string().min(1) });
export const WritingSchema = z.object({
  summary: z.string().min(1),
  grammar: z.array(Note).default([]),
  clarity: z.array(Note).default([]),
  vocabulary: z.array(Note).default([]),
  tone: z.array(Note).default([]),
  organization: z.array(Note).default([]),
  improved_text: z.string().default(""),
  meaning_preserved: z.boolean().default(true),
});
export type WritingResult = z.infer<typeof WritingSchema>;

export const SpeakingSummarySchema = z.object({
  strengths: z.array(z.string()).default([]),
  focus_areas: z.array(z.string()).default([]),
  next_step: z.string().default(""),
});
