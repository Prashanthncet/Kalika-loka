/**
 * Speaking metrics for Talk sessions. Pure functions, unit-tested in metrics.test.ts.
 * All counts come from the transcript the learner sent; browsers often drop "um" and "uh"
 * from speech recognition, so filler counts are a lower bound and the UI says so.
 */

/** Lowercase word tokens (keeps inner apostrophes: don't, I'm). */
export function words(text: string): string[] {
  return (text.toLowerCase().replace(/[’‘`]/g, "'").match(/[a-z]+(?:'[a-z]+)*/g) ?? []).filter(Boolean);
}

export const countWords = (text: string) => words(text).length || (text.match(/[\u0C00-\u0CFF]+/g) ?? []).length;

/** Single-word fillers, plus "you know" / "i mean" as phrases. "like" is only a filler when it is not a verb ("I like tea"). */
export const FILLERS = ["um", "uh", "erm", "hmm", "like", "actually", "basically", "literally", "so", "you know", "i mean"] as const;

const LIKE_VERB_BEFORE = new Set(["i", "you", "we", "they", "would", "do", "don't", "did", "didn't", "really", "also", "not", "will", "they'd", "i'd", "we'd", "you'd", "she", "he", "people", "students", "friends"]);

/** Filler words in a transcript. "so" counts only at the start of a sentence ("So, um, I went…"). */
export function fillerCount(text: string): { total: number; byWord: Record<string, number> } {
  const byWord: Record<string, number> = {};
  const add = (w: string) => (byWord[w] = (byWord[w] ?? 0) + 1);
  const sentences = text.toLowerCase().split(/[.!?]+/);
  for (const s of sentences) {
    const w = words(s);
    for (let i = 0; i < w.length; i++) {
      const cur = w[i];
      const prev = w[i - 1];
      const next = w[i + 1];
      if (cur === "you" && next === "know" && !(w[i + 2] && /^(how|what|that|where|why|who|the|a|an|him|her|them|it)$/.test(w[i + 2]))) {
        add("you know");
        i++;
        continue;
      }
      if (cur === "i" && next === "mean" && (i + 2 >= w.length || /^(um|uh|like|it|the|we|i|you)$/.test(w[i + 2]))) {
        add("i mean");
        i++;
        continue;
      }
      if (/^(u+m+|u+h+|e+rm+|h+m+)$/.test(cur)) {
        add(cur.startsWith("u") ? (cur.includes("m") ? "um" : "uh") : cur.startsWith("e") ? "erm" : "hmm");
        continue;
      }
      if (cur === "like") {
        // "I like tea", "would like", "looks like rain", "something like that" are real uses, not fillers.
        if (prev && (LIKE_VERB_BEFORE.has(prev) || /(n't|'d)$/.test(prev) || /^(look|looks|looked|feel|feels|felt|seem|seems|sound|sounds|something|anything|nothing|more|much|things|just)$/.test(prev))) continue;
        add("like");
        continue;
      }
      if (cur === "actually" || cur === "basically" || cur === "literally") {
        add(cur);
        continue;
      }
      if (cur === "so" && i === 0 && w.length > 1) add("so");
    }
  }
  return { total: Object.values(byWord).reduce((a, b) => a + b, 0), byWord };
}

/** Words per minute; null when the timing is too short to be meaningful (< 2 s or < 3 words). */
export function wpm(wordCount: number, durationMs: number | null | undefined): number | null {
  if (!durationMs || durationMs < 2000 || wordCount < 3) return null;
  const v = Math.round(wordCount / (durationMs / 60_000));
  return v > 0 && v < 400 ? v : null;
}

/** Common function words ignored when looking at vocabulary range or overuse. */
const STOP = new Set(
  "a an the and or but if so to of in on at by for with from up down out about into over after before is am are was were be been being have has had do does did i me my mine you your yours he him his she her hers it its we us our they them their this that these those there here what which who whom whose when where why how not no yes very can could will would shall should may might must just also too then than as because um uh like i'm it's don't didn't i've i'll i'd you're we're they're that's there's".split(" "),
);

export type VocabStats = { total: number; unique: number; range: number; overused: { word: string; count: number }[]; newWords: string[] };

/**
 * Vocabulary range: unique content words / all content words (0-1), the words repeated three or more times,
 * and content words not seen in `previous` sessions (capped).
 */
export function vocabStats(texts: string[], previous: Iterable<string> = []): VocabStats {
  const counts = new Map<string, number>();
  let total = 0;
  for (const t of texts)
    for (const w of words(t)) {
      if (STOP.has(w) || w.length < 3) continue;
      total++;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
  const prev = new Set(previous);
  const overused = [...counts.entries()]
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));
  const newWords = prev.size ? [...counts.keys()].filter((w) => !prev.has(w) && w.length >= 4).slice(0, 8) : [];
  return { total, unique: counts.size, range: total ? Math.round((counts.size / total) * 100) / 100 : 0, overused, newWords };
}

/** Content words of a text, for building the "seen before" set. */
export function contentWords(text: string): string[] {
  return words(text).filter((w) => !STOP.has(w) && w.length >= 3);
}

/** Session totals from per-turn measurements. Average WPM is weighted by words over spoken time. */
export function sessionStats(turns: { words: number; durationMs?: number | null; fillers: number; spoken?: boolean }[]) {
  const spoken = turns.filter((t) => t.spoken && t.durationMs && t.durationMs >= 2000 && t.words >= 3);
  const spokenWords = spoken.reduce((a, t) => a + t.words, 0);
  const spokenMs = spoken.reduce((a, t) => a + (t.durationMs ?? 0), 0);
  return {
    turns: turns.length,
    words: turns.reduce((a, t) => a + t.words, 0),
    fillers: turns.reduce((a, t) => a + t.fillers, 0),
    wpm: wpm(spokenWords, spokenMs),
    spokenTurns: spoken.length,
  };
}
