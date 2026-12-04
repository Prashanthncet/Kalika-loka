import { describe, expect, it } from "vitest";
import { badges, compareTranscript, levelInfo, xpTotal, gradeAnswer, nextReview, streak, syllables, updateMastery } from "./learning";

describe("gradeAnswer", () => {
  it("accepts alternatives and ignores case/punctuation for fill", () => {
    expect(gradeAnswer("fill", "am|'m", " AM. ")).toBe(true);
    expect(gradeAnswer("fill", "went", "go")).toBe(false);
    expect(gradeAnswer("fill", "went", "")).toBe(false);
  });
  it("mcq is exact", () => {
    expect(gradeAnswer("mcq", "an", "an")).toBe(true);
    expect(gradeAnswer("mcq", "an", "a")).toBe(false);
  });
});

describe("updateMastery", () => {
  it("one lucky answer is not mastery", () => {
    expect(updateMastery([], true).mastered).toBe(false);
  });
  it("needs 4 of last 5 correct", () => {
    expect(updateMastery([true, true, true, true], true).mastered).toBe(true);
    expect(updateMastery([true, false, true, false], true).mastered).toBe(false);
  });
});

describe("nextReview", () => {
  const base = { ease: 2.5, intervalDays: 0, reps: 0 };
  it("grows intervals and resets on failure", () => {
    const a = nextReview(base, 4);
    expect(a.intervalDays).toBe(1);
    const b = nextReview(a, 4);
    expect(b.intervalDays).toBe(3);
    const c = nextReview(b, 0);
    expect(c.intervalDays).toBe(1);
    expect(c.reps).toBe(0);
  });
});

describe("compareTranscript", () => {
  it("finds missed words without scoring pronunciation", () => {
    const r = compareTranscript("I went to the market yesterday", "I go to market yesterday");
    expect(r.missed).toEqual(["went", "the"]);
    expect(r.matchRate).toBe(67);
  });
  it("handles empty input", () => {
    expect(compareTranscript("", "").matchRate).toBe(0);
  });
});

describe("syllables", () => {
  it("splits common words", () => {
    expect(syllables("yesterday").length).toBe(3);
    expect(syllables("market").length).toBe(2);
    expect(syllables("go")).toEqual(["go"]);
  });
});

describe("streak", () => {
  it("counts consecutive days, tolerating an unfinished today", () => {
    expect(streak(["2026-12-01", "2026-12-02"], "2026-12-03")).toBe(2);
    expect(streak(["2026-12-03", "2026-12-02", "2026-11-30"], "2026-12-03")).toBe(2);
    expect(streak([], "2026-12-03")).toBe(0);
  });
});

describe("xp, levels and badges", () => {
  it("derives XP from counted practice plus mastery bonus", () => {
    expect(xpTotal({ lesson_question: 10, speaking: 2 }, 1)).toBe(10 * 5 + 2 * 15 + 50);
    expect(xpTotal({ unknown: 99 }, 0)).toBe(0);
  });
  it("level thresholds are 0, 50, 200, 450", () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(49).level).toBe(1);
    expect(levelInfo(50)).toMatchObject({ level: 2, intoLevel: 0, levelSize: 150 });
    expect(levelInfo(449).level).toBe(3);
    expect(levelInfo(450).level).toBe(4);
  });
  it("badges earn only when evidence exists", () => {
    const none = badges({}, 0, 0);
    expect(none.every((b) => !b.earned)).toBe(true);
    const some = badges({ speaking: 5, tutor: 1 }, 1, 3);
    const got = some.filter((b) => b.earned).map((b) => b.id);
    expect(got).toEqual(expect.arrayContaining(["first_step", "streak_3", "lesson_master", "speaker"]));
    expect(got).not.toContain("streak_7");
  });
});
