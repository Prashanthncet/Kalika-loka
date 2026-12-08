import { z } from "zod";
import type { CoachStage, CoachTask } from "../models/games";

/**
 * Socratic writing coach (prompt ideas adapted from utsabpanta/ai-tutoring, MIT).
 * The coach never writes the piece for the student: it finds the stage the draft is at
 * (blank page → outline → draft → revision) and gives ONE most important next step per round.
 */

export const TASKS: Record<CoachTask, { title: string; brief: string; target: number; opening: string; starter: string }> = {
  self_introduction: {
    title: "Self-introduction",
    brief: "Introduce yourself for a class, interview or new group: name, place, studies, interests, goal.",
    target: 120,
    opening: "Who will hear or read this introduction: a class, an interviewer, or new friends? Write three facts about yourself that matter to them.",
    starter: "Write three short facts about yourself: where you are from, what you study, and one thing you enjoy.",
  },
  email_professor: {
    title: "Email to a professor",
    brief: "A short, polite email with a clear subject, a greeting, one request, and a sign-off.",
    target: 120,
    opening: "What exactly do you need from your professor, and by when? Write that in one sentence first.",
    starter: "Write one sentence that says what you need from the professor and why.",
  },
  leave_letter: {
    title: "Leave letter",
    brief: "A formal leave request: to whom, the reason, exact dates, and how you will catch up.",
    target: 120,
    opening: "Who is the letter to, which dates do you need, and what is the reason? Note those three things.",
    starter: "List the three facts the letter must carry: the dates, the reason, and who it is addressed to.",
  },
  sop_paragraph: {
    title: "SOP paragraph",
    brief: "One paragraph of a Statement of Purpose: a real moment that made you choose this field and where you want to go.",
    target: 180,
    opening: "Think of one real moment that made you choose your field. What happened, and what did you do next?",
    starter: "Describe one real moment (a project, a problem, a person) that pushed you towards your field.",
  },
  essay: {
    title: "Short essay",
    brief: "A short essay with a clear opinion, two or three supporting points with examples, and a conclusion.",
    target: 300,
    opening: "What is your topic, and what is your opinion about it in one sentence?",
    starter: "Write your main opinion in one sentence, then list two reasons for it.",
  },
};

export const countWords = (s: string) => (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’-]*/gu) ?? []).length;
const sentencesIn = (s: string) => s.split(/[.!?]+(?:\s|$)/).filter((x) => countWords(x) >= 4).length;

/**
 * Stage of the student's writing (pure; unit-tested):
 *  blank     – fewer than 8 words
 *  outline   – notes or a list (mostly bullet/short lines) or under a third of the target length with < 3 sentences
 *  draft     – a first full attempt (no earlier draft with substance)
 *  revision  – a later version of an existing draft
 */
export function detectStage(text: string, target: number, previousWords = 0): CoachStage {
  const words = countWords(text);
  if (words < 8) return "blank";
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const listy = lines.filter((l) => /^([-*•–]|\d+[.)])\s*/.test(l) || countWords(l) <= 5).length;
  const sentences = sentencesIn(text);
  if ((lines.length >= 2 && listy / lines.length >= 0.6) || (words < target / 3 && sentences < 3)) return "outline";
  return previousWords >= Math.max(30, target / 3) ? "revision" : "draft";
}

/** "Write it for me" style requests (English, Kanglish and Kannada). */
export function isWriteForMeRequest(message: string) {
  const m = message.toLowerCase();
  return (
    /\b(write|draft|compose|generate|make|prepare|create|do|finish|complete)\b[^.?!]{0,50}\bfor me\b/.test(m) ||
    /\b(can|could|will|would) you\b[^.?!]{0,20}\b(write|draft|compose|generate)\b/.test(m) ||
    /\b(please|pls|plz|just)\s+(write|draft|compose)\b/.test(m) ||
    /\bgive me (a |an |the )?(sample|model|ready-?made|full|complete|whole)\b/.test(m) ||
    /ಬರೆದು\s*ಕೊಡಿ|ಬರೆದುಕೊಡಿ/.test(message)
  );
}

/** Kind refusal with a nudge that fits the stage; no model call needed. */
export function refusal(task: CoachTask, stage: CoachStage) {
  const t = TASKS[task];
  const nudge =
    stage === "blank" ? t.starter : stage === "outline" ? "Pick your strongest note and turn it into one full sentence." : "Read your draft aloud and mark the one sentence you like least. We will fix that one together.";
  return {
    stage,
    focus: "This is your piece",
    step: nudge,
    question: "What is one thing you already know you want to say?",
    note: null,
    praise: "I can't write it for you, because the marks and the voice should be yours. But I will stay with you sentence by sentence.",
    refused: true,
  };
}

const CoachNote = z.object({ original: z.string().default(""), suggestion: z.string().default(""), why: z.string().default("") });
export const CoachReplySchema = z.object({
  focus: z.string().min(1).max(80),
  step: z.string().min(1).max(400),
  question: z.string().default(""),
  note: CoachNote.nullable().default(null),
  praise: z.string().default(""),
});
export type CoachReply = z.infer<typeof CoachReplySchema>;

const STAGE_GUIDE: Record<CoachStage, string> = {
  blank: "The page is (almost) empty. Help them get ideas out: ask about their facts and audience. No grammar feedback yet.",
  outline: "They have notes or an outline. Help them choose an order and turn the strongest point into a first sentence. No grammar nit-picking.",
  draft: "They have a first draft. Fix the single most important issue in this order of priority: missing purpose/main point, organisation, missing key detail, tone for the audience, then one grammar pattern.",
  revision: "This is a revision. First say briefly whether the last step was done well, then give the next most important single improvement.",
};

export function coachSystem(o: { task: CoachTask; stage: CoachStage; level: string; supportLanguage: string; topic?: string; lastStep?: string }) {
  const t = TASKS[o.task];
  return `You are a kind, Socratic writing coach for an Indian college student (English level: ${o.level}).
Task: ${t.title}. ${t.brief}${o.topic ? ` Topic/context from the student: ${o.topic}.` : ""}
Stage: ${o.stage}. ${STAGE_GUIDE[o.stage]}
${o.lastStep ? `Your last advice was: "${o.lastStep}".` : ""}
Rules: NEVER write the piece or full sentences of it for the student. Give ONE most important next step only. Ask ONE guiding question.
"note" may point at one short phrase from THEIR text (original) with a hint (suggestion, max 8 words, may be a pattern like "I have + past participle") and why; use null when there is nothing to quote.
Simple words, short sentences.${o.supportLanguage === "kn" ? " You may add a few Kannada words (Kannada script) in \"why\" if it helps." : ""}
Reply with ONLY JSON: {"focus": string (3-6 words), "step": string (1-2 sentences), "question": string, "note": {"original": string, "suggestion": string, "why": string} | null, "praise": string (one specific strength, 1 sentence)}`;
}

/** Small local models sometimes drift into other Indic scripts (Telugu, Devanagari…) when asked for Kannada: drop those runs. */
const ch = (n: number) => String.fromCharCode(n);
/** Devanagari … Telugu (U+0900–U+0C7F) and Malayalam/Sinhala (U+0D00–U+0DFF): every Indic block except Kannada (U+0C80–U+0CFF). */
const OTHER_INDIC = `${ch(0x900)}-${ch(0xc7f)}${ch(0xd00)}-${ch(0xdff)}`;
const OTHER_RUN = new RegExp(`[${OTHER_INDIC}][${OTHER_INDIC}\\s,.!?${ch(0x964)}]*`, "g");
export const stripOtherScripts = (s: string) => s.replace(OTHER_RUN, " ").replace(/\s{2,}/g, " ").trim();

/** Strip suggestions that are really a rewrite of the student's work (long full sentences) and wrong-script text. */
export function guardReply(r: CoachReply): CoachReply {
  const c = stripOtherScripts;
  const note = r.note ? { original: r.note.original, suggestion: countWords(r.note.suggestion) > 14 ? "" : c(r.note.suggestion), why: c(r.note.why) } : null;
  return { focus: c(r.focus), step: c(r.step), question: c(r.question), praise: c(r.praise), note };
}

/** API view of a coach session (drafts are numbered versions). */
export const sessionView = (s: { _id: unknown; task: string; topic?: string; stage: string; drafts: { text: string; words: number; stage: string; at: Date }[]; turns: { role: string; text?: string; data?: unknown; at?: Date }[]; createdAt?: Date; updatedAt?: Date }) => ({
  id: String(s._id),
  task: s.task,
  taskTitle: TASKS[s.task as keyof typeof TASKS]?.title ?? s.task,
  target: TASKS[s.task as keyof typeof TASKS]?.target ?? 150,
  topic: s.topic ?? "",
  stage: s.stage,
  drafts: s.drafts.map((d, i) => ({ version: i + 1, text: d.text, words: d.words, stage: d.stage, at: d.at })),
  turns: s.turns.map((t) => ({ role: t.role, text: t.text ?? "", data: t.data ?? null, at: t.at })),
  createdAt: s.createdAt,
  updatedAt: s.updatedAt,
});
