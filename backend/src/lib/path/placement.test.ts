import { describe, expect, it } from "vitest";
import { BANK, CEFR, SKILLS, type BankItem, type Cefr } from "./bank";
import { applyAnswer, cefrToLevel, estimate, initialState, isDone, MAX_ITEMS, MIN_ITEMS, pickNext, shuffledOptions, skillEstimate, type PlacementState } from "./placement";

/** Simulate a learner who answers correctly exactly when the item is at or below `true level`. */
function run(trueLevel: number, noise: (i: number) => boolean = () => false) {
  let s: PlacementState = initialState();
  let i = 0;
  while (!isDone(s, BANK.length)) {
    const item = pickNext(s, BANK, () => 0.5);
    if (!item) break;
    const right = CEFR.indexOf(item.level) <= trueLevel;
    s = applyAnswer(s, item, noise(i++) ? !right : right);
  }
  return s;
}

describe("bank", () => {
  it("has ~50 unique items covering every level × skill with 4 distinct options", () => {
    expect(BANK.length).toBeGreaterThanOrEqual(48);
    expect(new Set(BANK.map((b) => b.id)).size).toBe(BANK.length);
    for (const lv of CEFR) for (const sk of SKILLS) expect(BANK.some((b) => b.level === lv && b.skill === sk), `${lv} ${sk}`).toBe(true);
    for (const b of BANK) {
      expect(b.options).toHaveLength(4);
      expect(new Set(b.options).size).toBe(4);
      if (b.skill === "listening") expect(b.audio).toBeTruthy();
      if (b.skill === "reading") expect(b.passage).toBeTruthy();
    }
  });
});

describe("applyAnswer", () => {
  it("starts at A2, moves up after two right and down after two wrong", () => {
    const item = (level: Cefr): BankItem => ({ id: Math.random().toString(), level, skill: "grammar", prompt: "", options: [], why: "" });
    let s = initialState();
    expect(CEFR[s.levelIdx]).toBe("A2");
    s = applyAnswer(s, item("A2"), true);
    expect(CEFR[s.levelIdx]).toBe("A2");
    s = applyAnswer(s, item("A2"), true);
    expect(CEFR[s.levelIdx]).toBe("B1");
    s = applyAnswer(s, item("B1"), false);
    s = applyAnswer(s, item("B1"), false);
    expect(CEFR[s.levelIdx]).toBe("A2");
    expect(s.reversals).toBe(1);
  });
  it("a right then wrong answer resets the streak", () => {
    const it1: BankItem = { id: "x", level: "A2", skill: "grammar", prompt: "", options: [], why: "" };
    let s = applyAnswer(initialState(), it1, true);
    s = applyAnswer(s, { ...it1, id: "y" }, false);
    s = applyAnswer(s, { ...it1, id: "z" }, true);
    expect(CEFR[s.levelIdx]).toBe("A2");
  });
});

describe("adaptive run", () => {
  it.each([0, 1, 2, 3, 4])("finds a consistent learner at level %i within %s–%s questions", (lv) => {
    const s = run(lv);
    expect(s.history.length).toBeGreaterThanOrEqual(MIN_ITEMS);
    expect(s.history.length).toBeLessThanOrEqual(MAX_ITEMS);
    expect(estimate(s.history).cefr).toBe(CEFR[lv]);
  });
  it("never repeats an item and covers all four skills", () => {
    const s = run(2);
    expect(new Set(s.history.map((h) => h.id)).size).toBe(s.history.length);
    for (const k of SKILLS) expect(s.history.filter((h) => h.skill === k).length).toBeGreaterThanOrEqual(3);
  });
  it("stays within one level with occasional slips", () => {
    const s = run(2, (i) => i % 7 === 3);
    const c = CEFR.indexOf(estimate(s.history).cefr);
    expect(Math.abs(c - 2)).toBeLessThanOrEqual(1);
  });
  it("returns null when the bank is exhausted", () => {
    let s = initialState();
    for (const b of BANK) s = applyAnswer(s, b, true);
    expect(pickNext(s, BANK)).toBeNull();
  });
});

describe("scoring", () => {
  it("A1 when nothing is passed", () => {
    expect(estimate([{ id: "a", level: "A1", skill: "grammar", correct: false }]).cefr).toBe("A1");
  });
  it("skill estimate is null without evidence and grows with correct answers", () => {
    expect(skillEstimate("reading", []).level).toBeNull();
    const lo = skillEstimate("reading", [{ id: "a", level: "B1", skill: "reading", correct: false }]);
    const hi = skillEstimate("reading", [{ id: "a", level: "B1", skill: "reading", correct: true }]);
    expect(lo.level).toBe("A2");
    expect(hi.level).toBe("B1");
    expect(hi.score).toBeGreaterThan(lo.score);
  });
  it("maps CEFR to profile levels", () => {
    expect(CEFR.map(cefrToLevel)).toEqual(["beginner", "elementary", "intermediate", "advanced", "advanced"]);
  });
  it("shuffles deterministically and keeps every option", () => {
    const o = ["a", "b", "c", "d"];
    expect(shuffledOptions(o, "t1:x")).toEqual(shuffledOptions(o, "t1:x"));
    expect([...shuffledOptions(o, "t1:x")].sort()).toEqual(o);
    const firsts = new Set(BANK.map((b) => shuffledOptions(b.options, `seed:${b.id}`).indexOf(b.options[0])));
    expect(firsts.size).toBe(4); // the right answer is not always in the same place
  });
});
