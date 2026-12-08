import { z } from "zod";
import type { ChatMsg } from "../providers/llm";

/**
 * Role-play (Speak page) prompts and the pure helpers behind its report.
 * Copied from the shared tutor prompt and narrowed for role-play: the scenario's goal is part of the persona prompt,
 * and the output is kept small because the local model is slow.
 */

export type RolePlayLearner = { level: string; goal: string; supportLanguage?: string };
export type RolePlayScenario = { title: string; persona: string; goal?: string };

const SHAPE = `Reply with ONLY one JSON object with these keys, in this order:
{"reply": string, "original": string, "corrected": string, "natural_alternative": string,
 "issues": [{"category": string, "span": string, "replacement": string, "explanation_simple": string, "example": string}],
 "encouragement": string, "kannada_hint": string, "confidence": "high"|"medium"|"low"}`;

const RULES = `You are acting in an English speaking role-play with a college student in India who is learning English. Never shame the learner.
- Stay in character. "reply" is your in-character answer: 1-3 short sentences ending with ONE short question that moves the conversation towards the goal.
- Keep language simple and matched to the learner's level.
- "original" is the learner's last message; "corrected" fixes real errors only ("" if it was fine); "natural_alternative" is how a fluent speaker would say it in this situation.
- Do NOT over-correct informal but acceptable English or valid Indian English.
- "issues": at most 3 real errors, most important first. Each needs a category (verb_tense, article, preposition, subject_verb_agreement, word_choice, spelling, politeness ...), the wrong span, the replacement, a simple explanation and one short example. Empty list if none.
- If the learner writes in Kannada or mixes languages, answer in English and help them say it in English.`;

export function rolePlaySystem(sc: RolePlayScenario, l: RolePlayLearner) {
  const kn =
    l.supportLanguage === "kn"
      ? '"kannada_hint": 1 short sentence in Kannada script explaining the main correction, or "" if not needed.'
      : 'Set "kannada_hint" to "".';
  return [
    RULES,
    `Scene: ${sc.title}. You play ${sc.persona}. The learner plays the other person in the scene (customer, student, candidate...). Speak only as your character, never as the learner.`,
    sc.goal ? `The learner's goal in this scene: ${sc.goal} Help them reach it naturally; do not reach it for them. When it is reached, say so in character and wrap up politely.` : "",
    `Learner level: ${l.level}. Their reason for learning: ${l.goal}.`,
    kn,
    SHAPE,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function rolePlayMessages(system: string, history: { role: "user" | "assistant"; text: string }[], message: string, grounding: string): ChatMsg[] {
  return [
    { role: "system", content: system },
    ...history.slice(-8).map((t) => ({ role: t.role, content: t.text }) as ChatMsg),
    { role: "user", content: `${message}${grounding}` },
  ];
}

export const RolePlayReportSchema = z.object({
  goal_met: z.boolean().default(false),
  goal_why: z.string().default(""),
  strengths: z.array(z.string()).max(5).default([]),
  focus_areas: z.array(z.string()).max(5).default([]),
  next_step: z.string().default(""),
});
export type RolePlayReport = z.infer<typeof RolePlayReportSchema>;

export function reportMessages(sc: RolePlayScenario, transcript: { role: string; text: string }[]): ChatMsg[] {
  const system = `You review an English speaking role-play by a college student in India. Be honest, kind and specific.
Reply with ONLY JSON: {"goal_met": boolean, "goal_why": string, "strengths": [string], "focus_areas": [string], "next_step": string}
goal_met = did the LEARNER achieve EVERY part of the goal themselves? Be strict: false if any part is missing. goal_why = one sentence saying why, quoting what they said if possible.
Max 3 strengths and 3 focus areas, each under 15 words, simple language. next_step = one short practical suggestion.`;
  const lines = transcript.map((t) => `${t.role === "user" ? "Learner" : "Partner"}: ${t.text}`).join("\n");
  return [
    { role: "system", content: system },
    { role: "user", content: `Scene: ${sc.title}\nGoal: ${sc.goal || "Have a polite, clear conversation."}\n\nTranscript:\n${lines}` },
  ];
}

/* ───────────── Phrase matching (pure) ───────────── */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bwon't\b/g, "will not"],
  [/\bcan't\b/g, "can not"],
  [/\bcannot\b/g, "can not"],
  [/\bshan't\b/g, "shall not"],
  [/n't\b/g, " not"],
  [/\bi'm\b/g, "i am"],
  [/'re\b/g, " are"],
  [/'ll\b/g, " will"],
  [/'ve\b/g, " have"],
  [/'d\b/g, " would"],
  [/\b(it|that|there|what|here|he|she|let)'s\b/g, "$1 is"],
];

/** Lower-case, unify quotes, expand contractions, drop punctuation and extra spaces. */
export function normalisePhrase(s: string) {
  let t = s.toLowerCase().replace(/[’‘`]/g, "'");
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  return t
    .replace(/\blet is\b/g, "let us")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/'/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A phrase counts as used when every chunk (split on "..." or "___") appears, in order, as whole words. */
export function phraseUsed(phrase: string, said: string) {
  const hay = ` ${normalisePhrase(said)} `;
  const chunks = phrase
    .split(/\.{3}|…|_{2,}/)
    .map(normalisePhrase)
    .filter(Boolean);
  if (!chunks.length) return false;
  let from = 0;
  for (const c of chunks) {
    const at = hay.indexOf(` ${c} `, from);
    if (at < 0) return false;
    from = at + c.length + 1;
  }
  return true;
}

/** Scenario phrases the learner never used across their turns ("phrases you could have used"). */
export function unusedPhrases(phrases: string[], learnerTurns: string[]) {
  return phrases.filter((p) => !learnerTurns.some((t) => phraseUsed(p, t)));
}
