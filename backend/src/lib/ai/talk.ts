import { z } from "zod";
import type { ChatMsg } from "../providers/llm";

/* Talk: voice conversation partner. Small JSON, "reply" first so it can stream to the screen early. */

const str = z.string().catch("");

/** Mostly Kannada script (U+0C80-U+0CFF) and no other Indic script. */
export function isKannada(s: string) {
  const kn = (s.match(/[ಀ-೿]/g) ?? []).length;
  const otherIndic = (s.match(/[ऀ-౿ഀ-෿]/g) ?? []).length;
  return kn >= 3 && otherIndic === 0;
}
const Correction = z
  .object({ original: str, corrected: str, why: str, category: z.string().catch("other").optional().transform((c) => c || "other") })
  .nullable()
  .catch(null)
  .transform((c) => (c && c.original.trim() && c.corrected.trim() && c.original.trim() !== c.corrected.trim() ? c : null));

export const TalkReplySchema = z.object({
  reply: z.string().min(1),
  correction: Correction.optional().transform((c) => c ?? null),
  natural: str.optional().transform((s) => s ?? ""),
  slips: z
    .array(z.object({ category: str, original: str, corrected: str }))
    .catch([])
    .optional()
    .transform((a) => (a ?? []).filter((s) => s.original.trim() && s.corrected.trim() && s.original !== s.corrected).slice(0, 3)),
  // Small models sometimes answer in Telugu or Devanagari script: keep the hint only if it is really Kannada.
  kannada_hint: str.optional().transform((s) => (s && isKannada(s) ? s.trim() : "")),
});
export type TalkReply = z.infer<typeof TalkReplySchema>;

export const TOPICS: Record<string, { label: string; opener: string; brief: string }> = {
  free: { label: "Free talk", opener: "Hi! What would you like to talk about today?", brief: "Anything the learner wants to talk about." },
  my_day: { label: "My day", opener: "How has your day been so far? Tell me one thing you did today.", brief: "The learner's day: routine, meals, classes, small events." },
  college: { label: "College life", opener: "How is college going these days? What is your favourite subject?", brief: "College life: classes, friends, exams, hostel, fests." },
  career: { label: "Career", opener: "What kind of job would you like after college? Why does it interest you?", brief: "Career plans, interviews, internships, skills." },
  hobbies: { label: "Hobbies", opener: "What do you like to do in your free time?", brief: "Hobbies: sports, music, films, games, cooking." },
};

export type TalkLearner = { level: string; supportLanguage: string; goal?: string };

export function talkSystem(o: { learner: TalkLearner; topicBrief: string; focusTip?: string; length: "short" | "normal"; memory: string }) {
  const len = o.length === "short" ? "ONE short sentence, then one short follow-up question" : "at most TWO short sentences, then one follow-up question";
  const kn =
    o.learner.supportLanguage === "kn"
      ? 'If there is a correction, "kannada_hint" is ONE short sentence in Kannada script explaining it; otherwise "".'
      : '"kannada_hint" is always "".';
  return [
    `You are Kalika, a warm, patient English conversation partner for a Kannada-speaking college student in India. Level: ${o.learner.level}. Use simple words for beginners.`,
    `Topic: ${o.topicBrief}`,
    o.focusTip ? `Today's focus: ${o.focusTip} Steer gently so the learner uses it.` : "",
    o.memory,
    `Rules:
- "reply": react to what they said like a friend (${len}). ALWAYS end with a question. Do not correct inside the reply. Plain text for speaking aloud: no emojis, no lists.
- "correction": AT MOST ONE clear, important grammar mistake from the learner's LAST message: {"original": their exact words, "corrected": fixed words, "why": max 12 simple words, "category": one of tense|articles|prepositions|subject_verb_agreement|word_order|plurals|pronouns|word_choice|other}. null if the message is fine. Never correct style or punctuation; ignore speech-recognition mistakes like missing commas or capitals.
- "slips": up to 3 smaller mistakes not in "correction": [{"category": same list, "original": words, "corrected": words}]. [] if none.
- "natural": how a fluent speaker would say their last message, only if clearly more natural; else "".
- ${kn}
Reply with ONLY JSON: {"reply": "...", "correction": null, "slips": [], "natural": "", "kannada_hint": ""}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function talkMessages(system: string, history: { role: "user" | "assistant"; text: string }[], message: string): ChatMsg[] {
  return [
    { role: "system", content: system },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.text }) as ChatMsg),
    { role: "user", content: message },
  ];
}

/* End-of-session review (+ what to remember, in the same call to save a model round-trip). */
export const TalkReviewSchema = z.object({
  went_well: z.string().min(1),
  better_original: str.optional().transform((s) => s ?? ""),
  better_sentence: str.optional().transform((s) => s ?? ""),
  practise_next: str.optional().transform((s) => s ?? ""),
  interests: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 4)),
  goals: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 3)),
  facts: z.array(z.string()).catch([]).optional().transform((a) => (a ?? []).slice(0, 3)),
});
export type TalkReview = z.infer<typeof TalkReviewSchema>;

export function reviewMessages(o: { level: string; topic: string; learnerLines: string[]; corrections: string[]; fillers: number; wpm: number | null }): ChatMsg[] {
  const lines = o.learnerLines.slice(-12).map((l, i) => `${i + 1}. ${l.slice(0, 240)}`).join("\n");
  return [
    {
      role: "system",
      content: `You review a short English conversation by a ${o.level} Kannada-speaking college student. Write TO the student ("you"), kind, specific and brief.
Reply with ONLY JSON:
{"went_well": "1-2 sentences on what they did well, quoting something they said",
 "better_original": "one sentence they said (exact words)",
 "better_sentence": "that sentence said better, natural and correct",
 "practise_next": "one short, concrete thing to practise next",
 "interests": ["hobbies or things they said they like, 1-3 words each"],
 "goals": ["future plans or goals they stated"],
 "facts": ["lasting facts about them, e.g. 'studies BCom in Mysuru'"]}
Lists may be empty, and usually are. Only include what the learner clearly said about themselves; never one-off events (an exam yesterday) or topics they only mentioned.`,
    },
    {
      role: "user",
      content: `Topic: ${o.topic}\nWhat the learner said:\n${lines}\n\nCorrections already given: ${o.corrections.join(" | ") || "none"}\nFiller words counted: ${o.fillers}. Speaking speed: ${o.wpm ? `${o.wpm} words per minute` : "not measured"}.`,
    },
  ];
}
