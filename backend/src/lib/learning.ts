/** Pure learning logic (no I/O) so it is unit-testable. */

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** mcq: exact option; fill: any accepted answer ("a|b"), case/punctuation-insensitive. */
export function gradeAnswer(type: "mcq" | "fill", expected: string, given: string) {
  if (type === "mcq") return given.trim() === expected.trim();
  const g = norm(given);
  return expected.split("|").some((a) => norm(a) === g) && g.length > 0;
}

/** Mastered only after repeated success: >=5 recent answers with >=4 correct (no single lucky answer). */
export function updateMastery(recent: boolean[], correct: boolean) {
  const next = [...recent, correct].slice(-5);
  return { recent: next, mastered: next.length >= 5 && next.filter(Boolean).length >= 4 };
}

/** SM-2 lite. quality: 0 forgot, 3 hard, 4 good, 5 easy. */
export function nextReview(s: { ease: number; intervalDays: number; reps: number }, quality: 0 | 3 | 4 | 5, now = new Date()) {
  let { ease, intervalDays, reps } = s;
  if (quality < 3) {
    reps = 0;
    intervalDays = 1;
  } else {
    reps += 1;
    intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(intervalDays * ease);
  }
  ease = Math.max(1.3, ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  const nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000);
  return { ease, intervalDays, reps, nextReviewAt, mastery: Math.min(5, reps) };
}

/** Word-level transcript comparison. This is NOT a pronunciation score; it shows what the recogniser heard vs the target. */
export function compareTranscript(target: string, heard: string) {
  const a = norm(target).split(" ").filter(Boolean);
  const b = norm(heard).split(" ").filter(Boolean);
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const matchedIdx = new Set<number>();
  for (let i = a.length, j = b.length; i > 0 && j > 0; ) {
    if (a[i - 1] === b[j - 1]) {
      matchedIdx.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  const words = a.map((w, i) => ({ word: w, heard: matchedIdx.has(i) }));
  return {
    words,
    missed: words.filter((w) => !w.heard).map((w) => w.word),
    matchRate: a.length ? Math.round((matchedIdx.size / a.length) * 100) : 0,
    extraWords: Math.max(0, b.length - matchedIdx.size),
  };
}

/** Rough English syllable split for stress/rhythm hints (heuristic, labelled as a guide in the UI). */
export function syllables(word: string): string[] {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return w ? [w] : [];
  const parts = w.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+(?![aeiouy]))?|[^aeiouy]+$/g) ?? [w];
  const out: string[] = [];
  for (const p of parts) {
    if (out.length && !/[aeiouy]/.test(p)) out[out.length - 1] += p;
    else out.push(p);
  }
  if (out.length > 1 && /^(e|es|ed)$/.test(out[out.length - 1]) && !/[^aeiouy]ed$/.test(w.slice(-3))) {
    out[out.length - 2] += out.pop();
  }
  return out;
}

export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

/** Consecutive-day streak ending today (or yesterday, so an unfinished day does not zero it). */
export function streak(days: string[], today = utcDay()) {
  const set = new Set(days);
  const d = new Date(today + "T00:00:00Z");
  if (!set.has(utcDay(d))) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (set.has(utcDay(d))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/** Estimated minutes per activity (documented estimates, shown as "est." in the UI). */
export const EST_MINUTES: Record<string, number> = {
  lesson_question: 1,
  tutor: 1,
  translate: 1,
  speaking: 2,
  writing: 4,
  vocabulary: 0.5,
  pronunciation: 1,
  talk: 2,
  placement: 8,
  mistake_review: 1,
  game: 2,
  classroom: 6,
  library: 3,
  drill: 1,
  interview: 3,
  daily_phrase: 1,
  mission: 0, // a mission's tasks already log their own minutes

};

/** XP rewards effort, never accuracy claims: points per completed practice action, plus a bonus per mastered lesson. */
export const XP_PER: Record<string, number> = {
  lesson_question: 5,
  tutor: 8,
  translate: 5,
  speaking: 15,
  writing: 15,
  vocabulary: 3,
  pronunciation: 6,
  talk: 12,
  placement: 40,
  mistake_review: 6,
  game: 8,
  classroom: 25,
  library: 10,
  drill: 5,
  interview: 10,
  daily_phrase: 2,
  mission: 50,
};
export const MASTERY_XP = 50;

export function xpTotal(counts: Record<string, number>, masteredLessons: number) {
  return Object.entries(counts).reduce((s, [t, n]) => s + (XP_PER[t] ?? 0) * n, 0) + MASTERY_XP * masteredLessons;
}

/** Level n starts at 50*(n-1)^2 XP (L2 at 50, L3 at 200, L4 at 450 ...). */
export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const floor = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, xp, intoLevel: xp - floor, levelSize: next - floor, toNext: next - xp };
}

const BADGES = [
  { id: "first_step", title: "First step", hint: "Complete any practice", test: (s: BadgeStats) => s.total >= 1, of: (s: BadgeStats) => [Math.min(s.total, 1), 1] },
  { id: "streak_3", title: "3-day streak", hint: "Practise 3 days in a row", test: (s: BadgeStats) => s.streak >= 3, of: (s: BadgeStats) => [Math.min(s.streak, 3), 3] },
  { id: "streak_7", title: "Week warrior", hint: "Practise 7 days in a row", test: (s: BadgeStats) => s.streak >= 7, of: (s: BadgeStats) => [Math.min(s.streak, 7), 7] },
  { id: "lesson_master", title: "Lesson master", hint: "Master a grammar lesson", test: (s: BadgeStats) => s.mastered >= 1, of: (s: BadgeStats) => [Math.min(s.mastered, 1), 1] },
  { id: "speaker", title: "Speaker", hint: "Finish 5 speaking turns", test: (s: BadgeStats) => (s.counts.speaking ?? 0) >= 5, of: (s: BadgeStats) => [Math.min(s.counts.speaking ?? 0, 5), 5] },
  { id: "wordsmith", title: "Wordsmith", hint: "Add or review 10 words", test: (s: BadgeStats) => (s.counts.vocabulary ?? 0) >= 10, of: (s: BadgeStats) => [Math.min(s.counts.vocabulary ?? 0, 10), 10] },
  { id: "curious", title: "Curious mind", hint: "Ask the tutor 10 times", test: (s: BadgeStats) => (s.counts.tutor ?? 0) >= 10, of: (s: BadgeStats) => [Math.min(s.counts.tutor ?? 0, 10), 10] },
  { id: "translator", title: "Bridge builder", hint: "Translate 5 sentences", test: (s: BadgeStats) => (s.counts.translate ?? 0) >= 5, of: (s: BadgeStats) => [Math.min(s.counts.translate ?? 0, 5), 5] },
];
type BadgeStats = { counts: Record<string, number>; mastered: number; streak: number; total: number };

export function badges(counts: Record<string, number>, mastered: number, streakDays: number) {
  const s: BadgeStats = { counts, mastered, streak: streakDays, total: Object.values(counts).reduce((a, b) => a + b, 0) };
  return BADGES.map((b) => {
    const [have, need] = b.of(s);
    return { id: b.id, title: b.title, hint: b.hint, earned: b.test(s), have, need };
  });
}
