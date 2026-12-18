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

// `source`/`native` are the learner's own language (Kannada, Telugu or Hindi). Older saved history used the keys `kannada`; both are accepted.
const PhraseSchema = z
  .object({ source: z.string().optional(), kannada: z.string().optional(), english: z.string() })
  .transform((p) => ({ source: p.source ?? p.kannada ?? "", english: p.english }));
const VocabSchema = z
  .object({ word: z.string(), meaning: z.string(), native: z.string().optional(), kannada: z.string().optional() })
  .transform((v) => ({ word: v.word, meaning: v.meaning, native: v.native ?? v.kannada ?? "" }));

export const TranslationSchema = z.object({
  natural_english: z.string().min(1),
  professional_english: z.string().min(1),
  literal_meaning: z.string().default(""),
  /** The English sentence explained back in the learner's language, so they can confirm the meaning was kept. */
  back_translation: z.string().default(""),
  phrases: z.array(PhraseSchema).max(12).default([]),
  vocabulary: z.array(VocabSchema).max(8).default([]),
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
  /** Interview sessions only: a yes/no rubric (never a numeric score, PRD section 2). */
  checklist: z.array(z.object({ criterion: z.string(), met: z.boolean(), tip: z.string().default("") })).max(6).optional(),
  strengths: z.array(z.string()).default([]),
  focus_areas: z.array(z.string()).default([]),
  next_step: z.string().default(""),
});

/** Mock-interview answer feedback: a checklist rubric (never a score), a grammar-fixed version and a stronger version using only the learner's facts. */
export const InterviewFeedbackSchema = z.object({
  summary: z.string().min(1),
  checklist: z.array(z.object({ criterion: z.string(), met: z.boolean(), tip: z.string().default("") })).min(1).max(6),
  corrected_answer: z.string().default(""),
  stronger_answer: z.string().default(""),
  issues: z.array(IssueSchema).max(4).default([]),
  encouragement: z.string().default(""),
});
export type InterviewFeedback = z.infer<typeof InterviewFeedbackSchema>;
