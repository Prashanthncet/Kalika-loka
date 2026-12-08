import { CEFR, SKILLS, type BankItem, type Cefr, type Skill } from "./bank";

/**
 * Rule-based adaptive placement (a simple staircase, no LLM):
 *  - start at A2; two correct answers in a row at a level → move up, two wrong in a row → move down;
 *  - questions rotate through the four skills so each gets evidence;
 *  - stop after MAX_ITEMS, or after MIN_ITEMS once the level is stable (direction keeps reversing,
 *    the learner keeps hitting the top/bottom, or the last answers all sit within two adjacent levels).
 * Everything here is pure so it can be unit-tested and replayed from stored history.
 */
export const START_LEVEL = 1; // A2
export const MIN_ITEMS = 14;
export const MAX_ITEMS = 20;

export interface Answered {
  id: string;
  level: Cefr;
  skill: Skill;
  correct: boolean;
}

export interface PlacementState {
  levelIdx: number;
  streakRight: number;
  streakWrong: number;
  lastMove: -1 | 0 | 1;
  reversals: number;
  edgeHits: number; // passed C1 twice more, or failed A1 twice more
  history: Answered[];
}

export const initialState = (): PlacementState => ({ levelIdx: START_LEVEL, streakRight: 0, streakWrong: 0, lastMove: 0, reversals: 0, edgeHits: 0, history: [] });

export function applyAnswer(s: PlacementState, item: Pick<BankItem, "id" | "level" | "skill">, correct: boolean): PlacementState {
  const n: PlacementState = { ...s, history: [...s.history, { id: item.id, level: item.level, skill: item.skill, correct }] };
  let move: -1 | 0 | 1 = 0;
  if (correct) {
    n.streakRight += 1;
    n.streakWrong = 0;
    if (n.streakRight >= 2) {
      n.streakRight = 0;
      if (n.levelIdx < CEFR.length - 1) move = 1;
      else n.edgeHits += 1;
    }
  } else {
    n.streakWrong += 1;
    n.streakRight = 0;
    if (n.streakWrong >= 2) {
      n.streakWrong = 0;
      if (n.levelIdx > 0) move = -1;
      else n.edgeHits += 1;
    }
  }
  if (move) {
    if (n.lastMove && move !== n.lastMove) n.reversals += 1;
    n.lastMove = move;
    n.levelIdx += move;
  }
  return n;
}

export function isStable(s: PlacementState) {
  if (s.reversals >= 3 || s.edgeHits >= 2) return true;
  const last = s.history.slice(-8).map((h) => CEFR.indexOf(h.level));
  return last.length >= 8 && Math.max(...last) - Math.min(...last) <= 1;
}

export function isDone(s: PlacementState, bankSize = Infinity) {
  const n = s.history.length;
  return n >= MAX_ITEMS || n >= bankSize || (n >= MIN_ITEMS && isStable(s));
}

/**
 * Next item: an unused item at the current level (or the nearest level that still has items, lower first),
 * preferring the skill with the least evidence so far. `rand` (0..1) breaks ties so retakes differ.
 */
export function pickNext(s: PlacementState, bank: BankItem[], rand: () => number = Math.random): BankItem | null {
  const used = new Set(s.history.map((h) => h.id));
  const asked = Object.fromEntries(SKILLS.map((k) => [k, s.history.filter((h) => h.skill === k).length])) as Record<Skill, number>;
  const lastSkill = s.history.at(-1)?.skill;
  for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
    const lv = CEFR[s.levelIdx + d];
    if (!lv) continue;
    const pool = bank.filter((i) => i.level === lv && !used.has(i.id));
    if (!pool.length) continue;
    const score = (i: BankItem) => asked[i.skill] * 10 + (i.skill === lastSkill ? 5 : 0) + rand();
    return pool.map((i) => ({ i, k: score(i) })).sort((a, b) => a.k - b.k)[0].i;
  }
  return null;
}

/* ───────── Scoring ───────── */

export interface SkillEstimate {
  skill: Skill;
  level: Cefr | null;
  score: number; // 0–100, rough
  answered: number;
  correct: number;
}

export interface PlacementResult {
  cefr: Cefr;
  confidence: "low" | "medium" | "high";
  answered: number;
  correct: number;
  skills: SkillEstimate[];
}

/** Overall CEFR: the highest level answered at least twice with ≥60% correct; A1 if none. */
export function estimate(history: Answered[]): PlacementResult {
  let best = 0;
  let bestN = 0;
  CEFR.forEach((lv, idx) => {
    const at = history.filter((h) => h.level === lv);
    const ok = at.filter((h) => h.correct).length;
    if (at.length >= 2 && ok / at.length >= 0.6) {
      best = idx;
      bestN = at.length;
    }
  });
  const above = history.filter((h) => CEFR.indexOf(h.level) === best + 1).length;
  const confidence = bestN >= 4 && (above >= 2 || best === CEFR.length - 1) ? "high" : bestN >= 3 ? "medium" : "low";
  return {
    cefr: CEFR[best],
    confidence,
    answered: history.length,
    correct: history.filter((h) => h.correct).length,
    skills: SKILLS.map((k) => skillEstimate(k, history.filter((h) => h.skill === k))),
  };
}

/**
 * Per-skill estimate from 3–6 answers, so it is rough: each answer counts as its level ± half a step
 * (+ when right, − when wrong); the mean picks the level and a 0–100 bar.
 */
export function skillEstimate(skill: Skill, items: Answered[]): SkillEstimate {
  const correct = items.filter((h) => h.correct).length;
  if (!items.length) return { skill, level: null, score: 0, answered: 0, correct: 0 };
  const mean = items.reduce((a, h) => a + CEFR.indexOf(h.level) + (h.correct ? 0.5 : -0.5), 0) / items.length;
  const idx = Math.max(0, Math.min(CEFR.length - 1, Math.floor(mean)));
  const score = Math.round(Math.max(0, Math.min(1, (mean + 0.5) / CEFR.length)) * 100);
  return { skill, level: CEFR[idx], score, answered: items.length, correct };
}

/** Map CEFR onto the app's four profile levels. */
export function cefrToLevel(c: Cefr): "beginner" | "elementary" | "intermediate" | "advanced" {
  return c === "A1" ? "beginner" : c === "A2" ? "elementary" : c === "B1" ? "intermediate" : "advanced";
}

/** Deterministic option order for one item in one test (so a reload shows the same order). */
export function shuffledOptions(options: string[], seed: string): string[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out = [...options];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
