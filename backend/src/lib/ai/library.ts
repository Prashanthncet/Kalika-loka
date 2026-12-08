import { z } from "zod";
import type { ChatMsg } from "../providers/llm";
import type { ChapterBlock } from "../models/library";

/**
 * Prompts for the Library (the student's own documents). The local model is small and slow, so every call is
 * short: one block or one answer at a time, capped lists, plain English for a Kannada-speaking college student.
 */

const VOICE = "You are a kind English tutor for Kannada-speaking college students in India. Use short sentences and common words (CEFR B1).";

/* ---------- Ask: cited answers from the student's documents ---------- */

export function askMessages(question: string, sources: { n: number; text: string; docTitle: string }[], kannada: boolean): ChatMsg[] {
  const ctx = sources.map((s) => `[${s.n}] (${s.docTitle})\n${s.text}`).join("\n\n");
  return [
    {
      role: "system",
      content:
        `${VOICE} Answer the student's question using ONLY the numbered sources from their own documents. ` +
        "Cite every fact with its source number in square brackets, like [1] or [2]. " +
        "If the sources do not contain the answer, say clearly: \"Your documents don't say this.\" and do not guess. " +
        "Keep the answer under 120 words." +
        (kannada ? " After the English answer, add one line starting with \"ಕನ್ನಡದಲ್ಲಿ:\" that explains the main idea simply in Kannada script." : ""),
    },
    { role: "user", content: `Sources:\n${ctx || "(no sources found)"}\n\nQuestion: ${question}` },
  ];
}

/* ---------- Living Book: a study chapter made of small blocks ---------- */

export const SummaryBlock = z.object({
  summary: z.string().min(1).max(1600),
  key_points: z.array(z.string().max(240)).max(5).default([]),
});
export const VocabBlock = z.object({
  words: z
    .array(
      z.object({
        word: z.string().min(1).max(60),
        meaning: z.string().max(240).default(""),
        kannada: z.string().max(100).default(""),
        example: z.string().max(240).default(""),
      }),
    )
    .min(1)
    .max(8),
});
export const QuizBlock = z.object({
  questions: z
    .array(
      z.object({
        q: z.string().min(1).max(300),
        options: z.array(z.string().min(1).max(160)).min(2).max(4),
        answer: z.coerce.number().int().min(0).max(3),
        why: z.string().max(300).default(""),
      }),
    )
    .min(1)
    .max(4),
});
export const DiscussBlock = z.object({ questions: z.array(z.string().min(1).max(240)).min(1).max(3) });

export const BLOCK_SCHEMAS = { summary: SummaryBlock, vocab: VocabBlock, quiz: QuizBlock, discuss: DiscussBlock } as const;

const BLOCK_ASK: Record<ChapterBlock, (kannada: boolean) => string> = {
  summary: () =>
    'Write a plain-English summary of this text (4-6 sentences) and up to 4 key points. JSON: {"summary": string, "key_points": [string]}',
  vocab: (kn) =>
    "Pick 6 to 8 useful English words or phrases from this text that a college student should learn. For each give a simple meaning" +
    (kn ? ", the Kannada word or meaning in Kannada script" : "") +
    ', and a short example sentence. JSON: {"words": [{"word": string, "meaning": string, ' +
    (kn ? '"kannada": string, ' : "") +
    '"example": string}]}',
  quiz: () =>
    'Write exactly 4 multiple-choice comprehension questions about this text. Each has 4 short options, "answer" is the index (0-3) of the correct option, "why" is one sentence. Only ask about facts stated in the text. JSON: {"questions": [{"q": string, "options": [string, string, string, string], "answer": number, "why": string}]}',
  discuss: () =>
    'Write 3 open discussion questions about this text that make a student speak or write in English (opinion, connection to their life, what-if). JSON: {"questions": [string, string, string]}',
};

export const BLOCK_MAX_TOKENS: Record<ChapterBlock, number> = { summary: 450, vocab: 650, quiz: 700, discuss: 220 };

export function chapterMessages(block: ChapterBlock, title: string, text: string, kannada: boolean): ChatMsg[] {
  return [
    { role: "system", content: `${VOICE} You turn a student's reading into study material. Reply with ONLY a JSON object.` },
    { role: "user", content: `Title: ${title}\n\nText:\n${text}\n\nTask: ${BLOCK_ASK[block](kannada)}` },
  ];
}

/* ---------- Immersive reading helper ---------- */

export const HELPER_ACTIONS = ["explain", "simplify", "kannada", "quiz"] as const;
export type HelperAction = (typeof HELPER_ACTIONS)[number];

const HELPER_ASK: Record<HelperAction, string> = {
  explain: "Explain what this passage means in simple English, in 2-4 short sentences. Explain any hard word in brackets.",
  simplify: "Rewrite this passage in very simple English (short sentences, common words). Keep the meaning. Do not add anything.",
  kannada:
    "Explain the meaning of this passage in simple Kannada (Kannada script), 2-4 sentences. Then list up to 3 hard English words from it as: word – ಕನ್ನಡ ಅರ್ಥ.",
  quiz: "Ask ONE short comprehension question about this passage, then on a new line write \"Answer:\" followed by the answer in one sentence.",
};

export const helperMessages = (action: HelperAction, passage: string): ChatMsg[] => [
  { role: "system", content: `${VOICE} Be brief. Plain text only, no Markdown headings.` },
  { role: "user", content: `Passage:\n"""${passage}"""\n\n${HELPER_ASK[action]}` },
];
