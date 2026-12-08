import { describe, expect, it } from "vitest";
import { ERROR_BANK, ORDER_BANK } from "./bank";
import { buildPairs, correctedSentence, gradeFix, gradeOrder, gradeSpot, pickItems, rng, sanitizeErrorItem, sanitizeOrderItem, scoreRound, shuffledTiles, tokens, wrongRange } from "./grade";

describe("game banks", () => {
  it("has ~40 items per game spread over every level, unique ids", () => {
    expect(ERROR_BANK.length).toBeGreaterThanOrEqual(40);
    expect(ORDER_BANK.length).toBeGreaterThanOrEqual(40);
    for (const bank of [ERROR_BANK, ORDER_BANK]) {
      expect(new Set(bank.map((x) => x.id)).size).toBe(bank.length);
      for (const lv of ["beginner", "elementary", "intermediate", "advanced"]) expect(bank.filter((x) => x.level === lv).length).toBeGreaterThanOrEqual(8);
    }
  });
  it("every Error Detective item locates its wrong words and offers the fix", () => {
    for (const it of ERROR_BANK) {
      expect(wrongRange(it), it.id).not.toBeNull();
      expect(it.options, it.id).toContain(it.fix);
      expect(correctedSentence(it), it.id).not.toBe(it.sentence);
    }
  });
});

describe("Error Detective grading", () => {
  const item = ERROR_BANK.find((x) => x.id === "e01")!; // I am having two brothers.
  it("accepts a tap on any word of a multi-word error", () => {
    expect(wrongRange(item)).toEqual([1, 2]);
    expect(gradeSpot(item, 1)).toBe(true);
    expect(gradeSpot(item, 2)).toBe(true);
    expect(gradeSpot(item, 0)).toBe(false);
    expect(gradeSpot(item, 3)).toBe(false);
  });
  it("grades the fix case- and space-insensitively, and '' as remove", () => {
    expect(gradeFix(item, " Have ")).toBe(true);
    expect(gradeFix(item, "has")).toBe(false);
    const remove = ERROR_BANK.find((x) => x.id === "e12")!;
    expect(gradeFix(remove, "")).toBe(true);
    expect(gradeFix(remove, "on")).toBe(false);
  });
  it("builds the corrected sentence and keeps punctuation", () => {
    expect(correctedSentence(item)).toBe("I have two brothers.");
    expect(correctedSentence(ERROR_BANK.find((x) => x.id === "e12")!)).toBe("Let us discuss the project.");
    expect(correctedSentence(ERROR_BANK.find((x) => x.id === "e30")!)).toBe("My father is a doctor, isn't he?");
    expect(correctedSentence({ sentence: "We will return it back.", wrong: "back", fix: "" })).toBe("We will return it.");
  });
  it("matches curly apostrophes and punctuation", () => {
    expect(gradeSpot({ sentence: "She don’t like coffee.", wrong: "don't" }, 1)).toBe(true);
  });
});

describe("Sentence Order grading", () => {
  const item = ORDER_BANK[0];
  it("accepts the exact order only", () => {
    expect(gradeOrder(item, tokens(item.sentence))).toBe(true);
    expect(gradeOrder(item, [...tokens(item.sentence)].reverse())).toBe(false);
    expect(gradeOrder({ sentence: "I go home.", alt: ["Home I go."] }, "home I go.")).toBe(true);
  });
  it("shuffles tiles into an order that is never the answer", () => {
    const r = rng(7);
    for (const it of ORDER_BANK) {
      const s = shuffledTiles(it.sentence, r);
      expect([...s].sort((a, b) => a - b)).toEqual(tokens(it.sentence).map((_, i) => i));
      expect(s.some((v, i) => v !== i)).toBe(true);
    }
  });
});

describe("rounds and scoring", () => {
  it("picks 8 items at the level, topping up from the nearest level", () => {
    const r = pickItems(ERROR_BANK, "beginner", 8, rng(1));
    expect(r).toHaveLength(8);
    expect(r.every((x) => x.level === "beginner")).toBe(true);
    const big = pickItems(ERROR_BANK, "advanced", 14, rng(1));
    expect(big).toHaveLength(14);
    expect(big.filter((x) => x.level === "advanced")).toHaveLength(10);
    expect(big.filter((x) => x.level === "intermediate")).toHaveLength(4);
  });
  it("excludes recent items but never returns an empty round", () => {
    const ids = ERROR_BANK.filter((x) => x.level === "beginner").map((x) => x.id);
    expect(pickItems(ERROR_BANK, "beginner", 8, rng(2), ids).every((x) => !ids.includes(x.id))).toBe(true);
    expect(pickItems(ERROR_BANK, "beginner", 8, rng(2), ERROR_BANK.map((x) => x.id))).toHaveLength(8);
  });
  it("scores combos and the optional timer", () => {
    expect(scoreRound([true, true, true]).score).toBe(100 + 125 + 150);
    expect(scoreRound([true, false, true]).maxCombo).toBe(1);
    expect(scoreRound(Array(8).fill(true)).score).toBe(100 + 125 + 150 + 175 + 200 * 4);
    expect(scoreRound([true, true], { timed: true, seconds: 30 }).timeBonus).toBe(20);
    expect(scoreRound([false, false], { timed: true, seconds: 1 }).score).toBe(0);
    expect(scoreRound([]).accuracy).toBe(0);
    expect(scoreRound([false, true, true], { timed: true, seconds: 30, items: 2 }).timeBonus).toBe(20);
  });
  it("builds pairs from own words first without duplicates", () => {
    const own = [{ id: "1", word: "Brave", meaning: "not afraid", kannada: "" }, { id: "2", word: "empty", meaning: "", kannada: "" }];
    const bank = [{ id: "w1", word: "brave", meaning: "x", kannada: "" }, { id: "w2", word: "calm", meaning: "quiet", kannada: "ಶಾಂತ" }];
    const p = buildPairs(own, bank, 8, rng(3));
    expect(p.map((x) => x.word.toLowerCase()).sort()).toEqual(["brave", "calm"]);
    expect(p.find((x) => x.word === "Brave")?.id).toBe("1");
  });
});

describe("AI item sanitising", () => {
  it("keeps good items and drops broken ones", () => {
    expect(sanitizeErrorItem({ sentence: "He don't know the answer.", wrong: "don't", fix: "doesn't", why: "he → doesn't" }, "beginner", "ai-1")).not.toBeNull();
    expect(sanitizeErrorItem({ sentence: "He knows the answer.", wrong: "don't", fix: "doesn't", why: "x" }, "beginner", "ai-2")).toBeNull();
    expect(sanitizeErrorItem({ sentence: "He go home.", wrong: "go", fix: "go", why: "x" }, "beginner", "ai-3")).toBeNull();
    expect(sanitizeOrderItem({ sentence: "Too short." }, "beginner", "ai-4")).toBeNull();
    // model's own corrected sentence must agree with sentence + fix
    expect(sanitizeErrorItem({ sentence: "She is study English.", wrong: "study", fix: "studying", correct: "She is studying English.", why: "present continuous" }, "beginner", "ai-6")).not.toBeNull();
    expect(sanitizeErrorItem({ sentence: "She is good in maths.", wrong: "in", fix: "", correct: "She is good at maths.", why: "good at a subject" }, "beginner", "ai-7")).toBeNull();
    // an empty fix needs a reason that says "remove"
    expect(sanitizeErrorItem({ sentence: "She is study English.", wrong: "study", fix: "", why: "Use studying." }, "beginner", "ai-8")).toBeNull();
    expect(sanitizeErrorItem({ sentence: "Let us discuss about it.", wrong: "about", fix: "", why: "No need for about after discuss." }, "beginner", "ai-9")).not.toBeNull();
    expect(sanitizeOrderItem({ sentence: "I like to read books at night." }, "beginner", "ai-5")?.hint).toBeTruthy();
  });
});
