import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { currentIndex, MISSION_TOPICS, missionLang, nextUtcMidnight, pickTopic, warmupFinished } from "./index";
import { buildTasks, FEATURES, pickFeatures, signatureOf, STAGES, TASKS_PER_MISSION } from "./tasks";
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
  it("finds the first task that is not done", () => {
    expect(currentIndex([{ doneAt: new Date() }, { doneAt: null }, { doneAt: null }])).toBe(1);
    expect(currentIndex([{ doneAt: new Date() }])).toBe(-1);
    expect(currentIndex([{}, {}])).toBe(0);
  });
  it("opens the next mission at the next UTC midnight", () => {
    expect(nextUtcMidnight(new Date("2026-12-15T23:59:00Z")).toISOString()).toBe("2026-12-16T00:00:00.000Z");
    expect(nextUtcMidnight(new Date("2026-12-31T10:00:00Z")).toISOString()).toBe("2027-01-01T00:00:00.000Z");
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

const EL = { review: true, library: true, reviewDue: 4 };
const stageOf = (seed: string, seq = 1, el = EL) => buildTasks({ seed, seq, day: "2026-12-15", level: "beginner", el });

describe("mission tasks", () => {
  it("builds a warm-up plus 2 Easy, 3 Intermediate and 3 Advanced tasks, in stage order", () => {
    const t = stageOf("u1");
    expect(t).toHaveLength(TASKS_PER_MISSION);
    expect(t[0].kind).toBe("warmup");
    const count = (st: string) => t.filter((x) => x.stage === st).length;
    expect([count("easy"), count("medium"), count("hard")]).toEqual([3, 3, 3]); // warm-up counts as Easy
    const ranks = t.map((x) => STAGES.indexOf(x.stage));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });
  it("never repeats a feature inside one mission", () => {
    for (let i = 0; i < 40; i++) {
      const kinds = stageOf(`u${i}`, 1 + (i % 6)).map((x) => x.kind);
      expect(new Set(kinds).size).toBe(kinds.length);
    }
  });
  it("gets harder: the same feature asks for more in Advanced than in Easy", () => {
    for (const f of FEATURES) expect(f.need.hard).toBeGreaterThanOrEqual(f.need.easy);
    const talk = FEATURES.find((f) => f.kind === "talk")!;
    expect(talk.need.hard).toBeGreaterThan(talk.need.easy);
  });
  it("keeps Classroom in Advanced only, and skips Review / Library when they cannot be done", () => {
    for (let i = 0; i < 60; i++) {
      for (const t of stageOf(`c${i}`, 1 + (i % 7))) if (t.kind === "classroom") expect(t.stage).toBe("hard");
      const none = stageOf(`c${i}`, 1 + (i % 7), { review: false, library: false, reviewDue: 0 }).map((x) => x.kind);
      expect(none).not.toContain("review");
      expect(none).not.toContain("library");
    }
  });
  it("covers every feature within 2 missions, for any student", () => {
    for (let i = 0; i < 30; i++) {
      const seen = new Set<string>();
      for (let seq = 1; seq <= 2; seq++) for (const k of pickFeatures(`s${i}`, seq, EL)) seen.add(k);
      expect(seen.size).toBe(FEATURES.length);
    }
  });
  it("scales the counts with the learner's level", () => {
    const need = (level: string) => buildTasks({ seed: "x", seq: 1, day: "2026-12-15", level, el: EL }).reduce((s, t) => s + t.need, 0);
    expect(need("advanced")).toBeGreaterThan(need("beginner"));
  });
  it("never shows a count in a hint that differs from the task's count", () => {
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++)
        for (const t of buildTasks({ seed: `h${i}`, seq: 1 + (i % 4), day: "2026-12-15", level, el: EL })) {
          if (t.kind === "warmup") continue;
          expect(t.hint).not.toContain("{n}");
          for (const m of t.hint.matchAll(/\d+/g)) expect(Number(m[0]), `${t.kind} ${level}: ${t.hint}`).toBe(t.need);
        }
  });
  it("sizes the review task to the mistakes that are due", () => {
    for (let seq = 1; seq <= 5; seq++) {
      const r = buildTasks({ seed: "rv", seq, day: "2026-12-15", level: "beginner", el: { review: true, library: false, reviewDue: 1 } }).find((t) => t.kind === "review");
      if (r) expect(r.need).toBe(1);
    }
  });
  it("gives 500 students different missions: no identical mission is held by more than 3 of them", () => {
    const groups = new Map<string, number>();
    for (let i = 0; i < 500; i++) {
      const seed = `student-${i}-${(i * 7919).toString(16)}`;
      const t = stageOf(seed, 1);
      const phrases = pickPhrases("beginner", "2026-12-15", 5, `${seed}:1`);
      const sig = signatureOf(t, phrases);
      groups.set(sig, (groups.get(sig) ?? 0) + 1);
    }
    expect(Math.max(...groups.values())).toBeLessThanOrEqual(3);
    expect(groups.size).toBeGreaterThan(450);
  });
  it("makes two neighbours' tasks differ", () => {
    const a = stageOf("neighbour-a").map((t) => t.kind).join(",");
    const b = stageOf("neighbour-b").map((t) => t.kind).join(",");
    const c = stageOf("neighbour-c").map((t) => t.kind).join(",");
    expect(new Set([a, b, c]).size).toBeGreaterThan(1);
  });
});
