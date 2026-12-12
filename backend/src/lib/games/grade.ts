import { LEVELS } from "../models/user";
import type { ErrorItem, Level, OrderItem } from "./bank";

/** Pure game logic (no I/O): tokenising, grading, scoring and round picking. Unit-tested in grade.test.ts. */

export const tokens = (s: string) => s.trim().split(/\s+/).filter(Boolean);

/** Lower-case word without surrounding punctuation; curly apostrophes become straight. */
export const bare = (tok: string) =>
  tok
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "")
    .replace(/^'+|'+$/g, "");

/** Token range [start, end] (inclusive) of the wrong words, or null when they are not in the sentence. */
export function wrongRange(item: Pick<ErrorItem, "sentence" | "wrong">): [number, number] | null {
  const t = tokens(item.sentence).map(bare);
  const w = tokens(item.wrong).map(bare);
  if (!w.length) return null;
  for (let i = 0; i + w.length <= t.length; i++) if (w.every((x, j) => t[i + j] === x)) return [i, i + w.length - 1];
  return null;
}

/** The sentence with the fix applied (keeps the punctuation that followed the wrong words). */
export function correctedSentence(item: Pick<ErrorItem, "sentence" | "wrong" | "fix">) {
  const t = tokens(item.sentence);
  const r = wrongRange(item);
  if (!r) return item.sentence;
  const tail = t[r[1]].match(/[^\p{L}\p{N}']+$/u)?.[0] ?? "";
  const fix = item.fix.trim();
  const out = [...t.slice(0, r[0]), ...(fix ? [fix + tail] : []), ...t.slice(r[1] + 1)];
  if (!fix && tail && r[0] > 0) out[r[0] - 1] += tail; // removed the last word: keep its punctuation
  return out.join(" ");
}

/** Did the learner tap one of the wrong words? */
export function gradeSpot(item: Pick<ErrorItem, "sentence" | "wrong">, index: number) {
  const r = wrongRange(item);
  return !!r && index >= r[0] && index <= r[1];
}

const normFix = (s: string) => bare(s.replace(/\s+/g, " ").trim()).replace(/\s+/g, " ");
/** Did the learner pick the right fix? ("" = remove the word) */
export function gradeFix(item: Pick<ErrorItem, "fix">, choice: string) {
  return normFix(choice) === normFix(item.fix);
}

const normSentence = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
/** Sentence Order: the learner's tiles (or joined text) against the sentence and any accepted alternatives. */
export function gradeOrder(item: Pick<OrderItem, "sentence" | "alt">, given: string[] | string) {
  const g = normSentence(Array.isArray(given) ? given.join(" ") : given);
  return [item.sentence, ...(item.alt ?? [])].some((s) => normSentence(s) === g);
}

/** Small seeded RNG so a round can be reproduced in tests. */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffled tile order (indices into the sentence's tokens) that is never the answer itself. */
export function shuffledTiles(sentence: string, rand: () => number = Math.random): number[] {
  const n = tokens(sentence).length;
  const idx = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return idx;
  for (let tries = 0; tries < 8; tries++) {
    const s = shuffle(idx, rand);
    if (s.some((v, i) => v !== i)) return s;
  }
  return [...idx.slice(1), idx[0]];
}

/** n items at the learner's level, topped up from the nearest levels when the level has too few. */
export function pickItems<T extends { level: Level; id: string }>(bank: readonly T[], level: Level, n: number, rand: () => number = Math.random, exclude: string[] = []): T[] {
  const li = LEVELS.indexOf(level);
  const byDistance = [...LEVELS].sort((a, b) => Math.abs(LEVELS.indexOf(a) - li) - Math.abs(LEVELS.indexOf(b) - li) || LEVELS.indexOf(a) - LEVELS.indexOf(b));
  const skip = new Set(exclude);
  const out: T[] = [];
  for (const lv of byDistance) {
    if (out.length >= n) break;
    out.push(...shuffle(bank.filter((x) => x.level === lv && !skip.has(x.id)), rand).slice(0, n - out.length));
  }
  if (out.length < n && skip.size) return pickItems(bank, level, n, rand); // everything excluded: allow repeats
  return out;
}

export const ROUND_SIZE = 8;
export const SECONDS_PER_ITEM = 20;

/**
 * Score: 100 per correct answer, a combo bonus of +25 for each answer in a row (capped at +100),
 * and in timed mode 2 points per second left on the clock (only when at least one answer was right).
 * Vocabulary Pairs sends one result per attempt, so `items` (the number of pairs) sets its clock instead.
 */
export function scoreRound(results: boolean[], opts: { timed?: boolean; seconds?: number; items?: number } = {}) {
  let combo = 0;
  let maxCombo = 0;
  let score = 0;
  for (const ok of results) {
    if (ok) {
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      score += 100 + Math.min(combo - 1, 4) * 25;
    } else combo = 0;
  }
  const correct = results.filter(Boolean).length;
  let timeBonus = 0;
  if (opts.timed && correct > 0 && typeof opts.seconds === "number") {
    timeBonus = Math.max(0, Math.round(((opts.items ?? results.length) * SECONDS_PER_ITEM - opts.seconds) * 2));
  }
  return { score: score + timeBonus, correct, total: results.length, maxCombo, timeBonus, accuracy: results.length ? Math.round((correct / results.length) * 100) : 0 };
}

export type PairCard = { id: string; word: string; meaning: string; kannada: string };
/** Vocabulary Pairs: the learner's own words first (shuffled), topped up from the curated list, no duplicates. */
export function buildPairs(own: PairCard[], bank: PairCard[], n: number, rand: () => number = Math.random): PairCard[] {
  const seen = new Set<string>();
  const out: PairCard[] = [];
  for (const w of [...shuffle(own.filter((x) => x.meaning?.trim()), rand), ...shuffle(bank, rand)]) {
    const k = w.word.toLowerCase().trim();
    if (!k || seen.has(k) || !w.meaning?.trim()) continue;
    seen.add(k);
    out.push(w);
    if (out.length >= n) break;
  }
  return out;
}

const normLine = (s: string) => tokens(s).map(bare).join(" ");
/**
 * Clean up an AI-made Error Detective item; null when it is unusable: the wrong word is not in the sentence,
 * the fix does not change anything, the model's own corrected sentence disagrees with sentence+fix,
 * or an empty fix ("delete it") comes without a reason that says so.
 */
export function sanitizeErrorItem(raw: { sentence?: string; wrong?: string; fix?: string; correct?: string; why?: string }, level: Level, id: string): ErrorItem | null {
  const sentence = (raw.sentence ?? "").replace(/\s+/g, " ").trim();
  const wrong = (raw.wrong ?? "").trim();
  const fix = (raw.fix ?? "").trim();
  const why = (raw.why ?? "").trim();
  const n = tokens(sentence).length;
  if (n < 3 || n > 18 || !wrong || !why || tokens(wrong).length > 4) return null;
  if (normFix(wrong) === normFix(fix)) return null;
  const item: ErrorItem = { id, level, sentence, wrong, fix, options: [], why };
  if (!wrongRange(item)) return null;
  const correct = (raw.correct ?? "").trim();
  if (correct && normLine(correct) !== normLine(correctedSentence(item))) return null;
  if (!fix && !/remove|delete|drop|not needed|no need|unnecessary|extra|already|repeat/i.test(why)) return null;
  return item;
}

/** Clean up an AI-made Sentence Order item. */
export function sanitizeOrderItem(raw: { sentence?: string; hint?: string }, level: Level, id: string): OrderItem | null {
  const sentence = (raw.sentence ?? "").replace(/\s+/g, " ").trim();
  const n = tokens(sentence).length;
  if (n < 4 || n > 14) return null;
  return { id, level, sentence, hint: (raw.hint ?? "").trim() || "Find the subject first." };
}

/** Choice games (Fill the Gap, Word Sprint, Say It Right): case-, space- and apostrophe-insensitive match with the bank answer. */
export const normChoice = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
export function gradeChoice(item: { answer: string }, choice: string | undefined) {
  return typeof choice === "string" && normChoice(choice) === normChoice(item.answer);
}

/** Spell Bee: the typed word, ignoring case and surrounding/extra spaces; `alt` holds other accepted spellings. */
export const normSpelling = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
export function gradeSpell(item: { word: string; alt?: string[] }, typed: string | undefined) {
  if (typeof typed !== "string") return false;
  const t = normSpelling(typed);
  return !!t && [item.word, ...(item.alt ?? [])].some((w) => normSpelling(w) === t);
}
