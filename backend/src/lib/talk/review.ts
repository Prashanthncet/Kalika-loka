import { REVIEW_STEPS_DAYS } from "../models/content";

/**
 * Mistake-book review logic. Pure functions, unit-tested in review.test.ts.
 *  - gradeCorrection: forgiving comparison of the learner's fix with the stored correction.
 *  - nextSchedule: 1/3/7/14/30-day ladder; a miss goes back to the first step.
 *  - weakestCategory: the category to focus on today.
 */

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"],
  [/\bwon't\b/g, "will not"],
  [/\bshan't\b/g, "shall not"],
  [/\bain't\b/g, "is not"],
  [/n't\b/g, " not"],
  [/\bi'm\b/g, "i am"],
  [/\blet's\b/g, "let us"],
  [/'re\b/g, " are"],
  [/'ve\b/g, " have"],
  [/'ll\b/g, " will"],
  [/'d\b/g, " would"],
  [/\b(it|that|there|here|what|who|where|he|she)'s\b/g, "$1 is"],
];

/** Lowercase, straight quotes, contractions expanded, punctuation dropped, spaces collapsed. */
export function normalise(s: string): string {
  let t = s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"');
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  return t
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/'/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Levenshtein distance (small strings only). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

export type Grade = { result: "correct" | "close" | "wrong"; passed: boolean; note: string };

/**
 * Forgiving grade. Accepts: exact match after normalising; a small typo (about one per 12 letters);
 * for short fixes ("went", "an apple"), a full sentence that contains the fix. Never accepts the original mistake.
 */
export function gradeCorrection(expected: string, given: string, original = ""): Grade {
  const e = normalise(expected);
  const g = normalise(given);
  const o = normalise(original);
  if (!g) return { result: "wrong", passed: false, note: "Type or say your corrected version." };
  if (!e) return { result: "correct", passed: true, note: "Noted." };
  if (o && g === o && o !== e) return { result: "wrong", passed: false, note: "That is the original sentence. Spot the mistake and change it." };
  if (g === e) return { result: "correct", passed: true, note: "Exactly right." };
  const tolerance = Math.max(1, Math.floor(e.length / 12));
  const d = editDistance(e, g);
  // A typo is fine, unless the typo turns the answer back into the original mistake.
  if (d <= tolerance && !(o && editDistance(o, g) < d)) return { result: "close", passed: true, note: "Right. Check the spelling against the answer." };
  const eWords = e.split(" ");
  if (eWords.length <= 4) {
    const padded = ` ${g} `;
    if (padded.includes(` ${e} `) && !(o && o.split(" ").length <= 4 && padded.includes(` ${o} `) && !e.includes(o)))
      return { result: "correct", passed: true, note: "Right, the fix is in your sentence." };
  }
  return { result: "wrong", passed: false, note: "Not quite. Compare your answer with the correction." };
}

const DAY = 24 * 3600_000;

/** Next review after a review at `stage` (index into REVIEW_STEPS_DAYS). Passing the last (30-day) step masters it. */
export function nextSchedule(stage: number, passed: boolean, now = new Date()) {
  if (!passed) return { stage: 0, nextReviewAt: new Date(now.getTime() + REVIEW_STEPS_DAYS[0] * DAY), mastered: false, lapse: 1 };
  const last = REVIEW_STEPS_DAYS.length - 1;
  if (stage >= last) return { stage: last, nextReviewAt: new Date(now.getTime() + 365 * DAY), mastered: true, lapse: 0 };
  const next = stage + 1;
  return { stage: next, nextReviewAt: new Date(now.getTime() + REVIEW_STEPS_DAYS[next] * DAY), mastered: false, lapse: 0 };
}

/** Weakest category: most open mistakes, misses weigh double, recent ones count a little more. */
export function weakestCategory(rows: { category: string; mastered: boolean; lapses: number; createdAt?: Date }[], now = new Date()): string | null {
  const score = new Map<string, number>();
  for (const r of rows) {
    if (r.mastered) continue;
    const recent = r.createdAt && now.getTime() - new Date(r.createdAt).getTime() < 14 * DAY ? 0.5 : 0;
    score.set(r.category, (score.get(r.category) ?? 0) + 1 + 2 * (r.lapses ?? 0) + recent);
  }
  let best: string | null = null;
  let bestScore = 0;
  for (const [c, s] of score) if (s > bestScore || (s === bestScore && best !== null && c < best)) [best, bestScore] = [c, s];
  return best;
}

/** Per-day counts for the last `days` days (oldest first), for the sparkline. */
export function dailyCounts(dates: Date[], days = 30, now = new Date()): number[] {
  const out = Array(days).fill(0) as number[];
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (const d of dates) {
    const t = new Date(d);
    const day = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
    const idx = days - 1 - Math.round((end - day) / DAY);
    if (idx >= 0 && idx < days) out[idx]++;
  }
  return out;
}

/** Category keys normalised the same way recordMistakes stores them. */
export const categoryKey = (c: string) => c.trim().toLowerCase().replace(/\s+/g, "_") || "other";

/** A conversation prompt that makes the learner use the weak point naturally. */
export const FOCUS_TOPICS: Record<string, { topic: string; opener: string; tip: string }> = {
  tense: { topic: "Last weekend", opener: "What did you do last weekend? Tell me one thing that happened.", tip: "Use the past tense for finished actions: went, saw, ate." },
  verb_tense: { topic: "Last weekend", opener: "What did you do last weekend? Tell me one thing that happened.", tip: "Use the past tense for finished actions: went, saw, ate." },
  articles: { topic: "Your college campus", opener: "Describe your college campus. What is the first building you see?", tip: "Use a/an for one of many, the for a specific one." },
  prepositions: { topic: "Getting to college", opener: "How do you travel to college every day? Walk me through it.", tip: "in the morning, on Monday, at 9 o'clock; by bus, on foot." },
  subject_verb_agreement: { topic: "Your family", opener: "Tell me about someone in your family. What does he or she do every day?", tip: "He/she/it takes -s: she works, he goes." },
  agreement: { topic: "Your family", opener: "Tell me about someone in your family. What does he or she do every day?", tip: "He/she/it takes -s: she works, he goes." },
  word_order: { topic: "Asking questions", opener: "Imagine you meet a new classmate. What questions would you ask them?", tip: "Questions: Where do you live? (not: Where you live?)" },
  plurals: { topic: "Your favourite food", opener: "What are your favourite foods? How many dishes can you cook?", tip: "Count nouns take -s in the plural: two books, many friends." },
  vocabulary: { topic: "Describing people", opener: "Describe your best friend. Try to use three different adjectives.", tip: "Try a new word instead of good/nice: helpful, cheerful, patient." },
  word_choice: { topic: "Describing people", opener: "Describe your best friend. Try to use three different adjectives.", tip: "Try a precise word instead of a general one." },
  spelling: { topic: "Your plans", opener: "What are your plans for the next holiday?", tip: "Say it slowly; spelling matters most when you write." },
  pronouns: { topic: "A person you admire", opener: "Who is a person you admire? What did he or she do?", tip: "he/him/his for a man, she/her for a woman, they for both or unknown." },
};

export function focusFor(category: string | null) {
  if (!category) return null;
  const f = FOCUS_TOPICS[category] ?? { topic: "Your week", opener: "Tell me about your week so far. What was the best part?", tip: "" };
  return { category, ...f };
}
