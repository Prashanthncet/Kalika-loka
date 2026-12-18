import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { allStepsDone, MISSION_TOPICS, missionLang, pickTopic, warmupFinished } from "./index";
import { PHRASES, pickPhrases } from "./phrases";

const day = (offset: number) => new Date(Date.UTC(2026, 11, 15) + offset * 86_400_000).toISOString().slice(0, 10);

describe("phrase bank", () => {
  it("has about 20 phrases for every app level, short for beginners", () => {
    for (const l of LEVELS) expect(PHRASES[l]?.length ?? 0).toBeGreaterThanOrEqual(15);
    for (const p of PHRASES.beginner) {
      const words = p.split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(3);
      expect(words).toBeLessThanOrEqual(7);
    }
    const avg = (l: string) => PHRASES[l].reduce((s, p) => s + p.split(/\s+/).length, 0) / PHRASES[l].length;
    expect(avg("advanced")).toBeGreaterThan(avg("intermediate"));
    expect(avg("intermediate")).toBeGreaterThan(avg("elementary"));
    expect(avg("elementary")).toBeGreaterThan(avg("beginner"));
  });
});

describe("pickPhrases", () => {
  it("returns 5 distinct phrases from the level's bank", () => {
    for (const l of LEVELS) {
      for (let i = 0; i < 30; i++) {
        const p = pickPhrases(l, day(i));
        expect(p).toHaveLength(5);
        expect(new Set(p).size).toBe(5);
        for (const x of p) expect(PHRASES[l]).toContain(x);
      }
    }
  });
  it("is deterministic for the same day and level", () => {
    expect(pickPhrases("beginner", "2026-12-15")).toEqual(pickPhrases("beginner", "2026-12-15"));
    expect(pickPhrases("advanced", "2027-01-03", 3)).toEqual(pickPhrases("advanced", "2027-01-03", 3));
  });
  it("gives a different set on consecutive days", () => {
    for (let i = 0; i < 60; i++) expect(pickPhrases("intermediate", day(i))).not.toEqual(pickPhrases("intermediate", day(i + 1)));
  });
  it("respects n and falls back to beginner for unknown levels", () => {
    expect(pickPhrases("beginner", "2026-12-15", 3)).toHaveLength(3);
    for (const p of pickPhrases("unknown", "2026-12-15")) expect(PHRASES.beginner).toContain(p);
  });
});

describe("mission logic", () => {
  it("completes only when all three steps are done", () => {
    expect(allStepsDone({ warmup: true, conversation: true, review: true })).toBe(true);
    expect(allStepsDone({ warmup: true, conversation: false, review: true })).toBe(false);
    expect(allStepsDone({ warmup: true, conversation: true })).toBe(false);
  });
  it("finishes the warm-up when every index is passed or skipped", () => {
    expect(warmupFinished([0, 1, 2, 3, 4], 5)).toBe(true);
    expect(warmupFinished([4, 2, 0, 1, 3, 3], 5)).toBe(true);
    expect(warmupFinished([0, 1, 2, 3], 5)).toBe(false);
    expect(warmupFinished([], 0)).toBe(false);
  });
  it("picks a real topic, deterministic by day, never free talk", () => {
    expect(MISSION_TOPICS).not.toContain("free");
    expect(pickTopic("2026-12-15")).toBe(pickTopic("2026-12-15"));
    const seen = new Set(Array.from({ length: MISSION_TOPICS.length }, (_, i) => pickTopic(day(i))));
    expect(seen.size).toBe(MISSION_TOPICS.length);
  });
  it("defaults the language to Kannada", () => {
    expect(missionLang("te")).toBe("te");
    expect(missionLang("en")).toBe("kn");
    expect(missionLang(undefined)).toBe("kn");
  });
});

import { cleanScript } from "../translate-cache";
describe("cleanScript", () => {
  it("accepts pure Kannada and Telugu", () => {
    expect(cleanScript("ನಾಳೆ ಸಿಗೋಣ.", "kn")).toBe(true);
    expect(cleanScript("రేపు కలుద్దాం.", "te")).toBe(true);
  });
  it("rejects Kannada mixed with Tamil, and the wrong script", () => {
    expect(cleanScript("நாளைக்கு ಸಿಗೋಣ.", "kn")).toBe(false);
    expect(cleanScript("రేపు కలుద్దాం.", "kn")).toBe(false);
    expect(cleanScript("See you", "kn")).toBe(false);
  });
});

describe("per-student variety", () => {
  const ids = Array.from({ length: 30 }, (_, i) => `student-${i}`);
  it("is stable for one student and valid", () => {
    expect(pickPhrases("beginner", "2026-12-15", 5, "a")).toEqual(pickPhrases("beginner", "2026-12-15", 5, "a"));
    expect(new Set(pickPhrases("beginner", "2026-12-15", 5, "a")).size).toBe(5);
  });
  it("gives 30 classmates mostly different phrase sets and topics on the same day", () => {
    const sets = new Set(ids.map((s) => pickPhrases("beginner", "2026-12-15", 5, s).join("|")));
    const topics = new Set(ids.map((s) => pickTopic("2026-12-15", MISSION_TOPICS, s)));
    expect(sets.size).toBeGreaterThanOrEqual(20);
    expect(topics.size).toBeGreaterThanOrEqual(5);
  });
});
