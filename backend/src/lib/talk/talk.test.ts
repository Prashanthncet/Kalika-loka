import { describe, expect, it } from "vitest";
import { TalkReplySchema, TalkReviewSchema } from "../ai/talk";
import { formatMemory, mergeList, mergeMemory } from "./memory";
import { countWords, fillerCount, sessionStats, vocabStats, wpm } from "./metrics";
import { dailyCounts, editDistance, focusFor, gradeCorrection, nextSchedule, normalise, weakestCategory } from "./review";

describe("metrics", () => {
  it("counts words with contractions", () => {
    expect(countWords("I don't know, it's fine.")).toBe(5);
    expect(countWords("")).toBe(0);
  });
  it("counts fillers but not real uses of like / so / you know", () => {
    const f = fillerCount("Um, I went to, like, the market. Uh, basically it was, you know, crowded. I like mangoes. It looks like rain.");
    expect(f.byWord).toEqual({ um: 1, like: 1, uh: 1, basically: 1, "you know": 1 });
    expect(f.total).toBe(5);
    expect(fillerCount("So I went home. I was so tired.").byWord).toEqual({ so: 1 });
    expect(fillerCount("Do you know the way? I would like tea.").total).toBe(0);
    expect(fillerCount("Ummm actually I mean it was okay").byWord).toEqual({ um: 1, actually: 1, "i mean": 1 });
  });
  it("computes WPM only for meaningful timings", () => {
    expect(wpm(30, 15_000)).toBe(120);
    expect(wpm(30, 1000)).toBeNull();
    expect(wpm(2, 10_000)).toBeNull();
    expect(wpm(10, null)).toBeNull();
  });
  it("session stats weight WPM over spoken turns only", () => {
    const s = sessionStats([
      { words: 20, durationMs: 10_000, fillers: 1, spoken: true },
      { words: 40, durationMs: 20_000, fillers: 0, spoken: true },
      { words: 50, durationMs: null, fillers: 2, spoken: false },
    ]);
    expect(s).toMatchObject({ turns: 3, words: 110, fillers: 3, wpm: 120, spokenTurns: 2 });
  });
  it("vocabulary range, overused and new words", () => {
    const v = vocabStats(["The cricket match was good, really good, very good.", "My cricket team won the cricket final"], ["match", "team"]);
    expect(v.overused).toEqual([
      { word: "cricket", count: 3 },
      { word: "good", count: 3 },
    ]);
    expect(v.newWords).toContain("final");
    expect(v.newWords).not.toContain("match");
    expect(v.range).toBeGreaterThan(0);
    expect(v.range).toBeLessThanOrEqual(1);
  });
});

describe("review grading", () => {
  it("normalises case, punctuation and contractions", () => {
    expect(normalise("I DON'T  like it!")).toBe("i do not like it");
    expect(normalise("She’s going.")).toBe("she is going");
    expect(editDistance("kitten", "sitting")).toBe(3);
  });
  it("accepts exact and typo-level answers", () => {
    expect(gradeCorrection("I went to college yesterday.", "i went to college yesterday").result).toBe("correct");
    expect(gradeCorrection("I went to college yesterday.", "I went to colege yesterday").result).toBe("close");
    expect(gradeCorrection("I did not go", "I didn't go").passed).toBe(true);
  });
  it("accepts a sentence containing a short fix", () => {
    expect(gradeCorrection("went", "Yesterday I went to Mysuru", "go").passed).toBe(true);
    expect(gradeCorrection("an apple", "I ate an apple", "a apple").passed).toBe(true);
  });
  it("rejects the original and wrong answers", () => {
    expect(gradeCorrection("I went to college yesterday.", "I go to college yesterday.", "I go to college yesterday.").passed).toBe(false);
    expect(gradeCorrection("went", "I go there", "go").passed).toBe(false);
    expect(gradeCorrection("an apple", "a apple", "a apple").passed).toBe(false);
    expect(gradeCorrection("She works in a bank.", "").passed).toBe(false);
    expect(gradeCorrection("She works in a bank.", "He is a doctor").passed).toBe(false);
  });
  it("does not accept a one-letter typo that restores the original mistake", () => {
    expect(gradeCorrection("She goes to school.", "She go to school.", "She go to school.").passed).toBe(false);
  });
});

describe("spaced repetition", () => {
  const now = new Date("2026-12-01T10:00:00Z");
  const days = (d: Date) => Math.round((d.getTime() - now.getTime()) / 86_400_000);
  it("climbs 1/3/7/14/30 and masters after the 30-day step", () => {
    expect(days(nextSchedule(0, true, now).nextReviewAt)).toBe(3);
    expect(nextSchedule(0, true, now).stage).toBe(1);
    expect(days(nextSchedule(1, true, now).nextReviewAt)).toBe(7);
    expect(days(nextSchedule(2, true, now).nextReviewAt)).toBe(14);
    expect(days(nextSchedule(3, true, now).nextReviewAt)).toBe(30);
    expect(nextSchedule(3, true, now).mastered).toBe(false);
    expect(nextSchedule(4, true, now).mastered).toBe(true);
  });
  it("a miss goes back to stage 0 and counts a lapse", () => {
    const n = nextSchedule(3, false, now);
    expect(n).toMatchObject({ stage: 0, mastered: false, lapse: 1 });
    expect(days(n.nextReviewAt)).toBe(1);
  });
  it("finds the weakest category", () => {
    expect(
      weakestCategory(
        [
          { category: "articles", mastered: false, lapses: 0 },
          { category: "articles", mastered: false, lapses: 0 },
          { category: "tense", mastered: false, lapses: 1 },
          { category: "tense", mastered: true, lapses: 3 },
        ],
        now,
      ),
    ).toBe("tense");
    expect(weakestCategory([], now)).toBeNull();
    expect(focusFor("articles")?.opener).toMatch(/campus/);
    expect(focusFor("unknown_cat")?.topic).toBe("Your week");
  });
  it("daily counts for the sparkline", () => {
    const c = dailyCounts([now, new Date("2026-11-30T23:00:00Z"), new Date("2026-10-01T00:00:00Z")], 30, now);
    expect(c).toHaveLength(30);
    expect(c[29]).toBe(1);
    expect(c[28]).toBe(1);
    expect(c.reduce((a, b) => a + b, 0)).toBe(2);
  });
});

describe("tutor memory", () => {
  it("merges without duplicates, newest first, capped", () => {
    expect(mergeList(["Cricket", "music"], ["cricket ", "coding."], 3)).toEqual(["cricket", "coding", "music"]);
    const m = mergeMemory({ interests: [], goals: ["get a job"], facts: [] }, { goals: ["Get a job"], facts: ["studies BCom"] });
    expect(m.goals).toEqual(["Get a job"]);
    expect(m.facts).toEqual(["studies BCom"]);
  });
  it("formats a short prompt snippet", () => {
    expect(formatMemory(null)).toBe("");
    expect(formatMemory({ interests: [], goals: [], facts: [] })).toBe("");
    expect(formatMemory({ interests: ["cricket"], lastTopic: "Career" })).toMatch(/Interests: cricket\. Last conversation topic: Career\./);
  });
});

describe("talk schemas tolerate small-model output", () => {
  it("drops empty or no-op corrections and caps slips", () => {
    const r = TalkReplySchema.parse({
      reply: "Nice! What did you eat?",
      correction: { original: "I go", corrected: "I go", why: "" },
      slips: [1, 2, 3, 4].map((i) => ({ category: "tense", original: `a${i}`, corrected: `b${i}` })),
    });
    expect(r.correction).toBeNull();
    expect(r.slips).toHaveLength(3);
    expect(r.natural).toBe("");
    const ok = TalkReplySchema.parse({ reply: "Hi?", correction: { original: "I goed", corrected: "I went", why: "past of go" } });
    expect(ok.correction?.category).toBe("other");
    expect(TalkReplySchema.parse({ reply: "Hi?", correction: "none", slips: "none" }).slips).toEqual([]);
  });
  it("review schema defaults lists", () => {
    const r = TalkReviewSchema.parse({ went_well: "Good." });
    expect(r.interests).toEqual([]);
    expect(r.better_sentence).toBe("");
  });
});

describe("kannada hint guard", () => {
  it("keeps Kannada, drops Telugu and Latin", async () => {
    const { isKannada } = await import("../ai/talk");
    expect(isKannada("ನಿನ್ನೆ ನಾನು ಕಾಲೇಜಿಗೆ ಹೋದೆ")).toBe(true);
    expect(isKannada("Yesterday నా కాలేజికి వెళ్లినారు")).toBe(false);
    expect(isKannada("use past tense")).toBe(false);
  });
});
