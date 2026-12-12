import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { GAMES } from "../models/games";
import { ERROR_BANK, ORDER_BANK } from "./bank";
import { GAP_BANK, POLITE_BANK, SPELL_BANK, SPRINT_BANK } from "./bank-quiz";
import { gradeChoice, gradeSpell, normChoice, pickItems, rng, scoreRound } from "./grade";
import { regrade } from "./regrade";

const perLevel = (bank: readonly { level: string }[]) => Object.fromEntries(LEVELS.map((lv) => [lv, bank.filter((x) => x.level === lv).length]));

describe("quiz game banks", () => {
  it("has enough items, unique ids and every level covered", () => {
    const sizes: [readonly { id: string; level: string }[], number][] = [
      [GAP_BANK, 40],
      [SPELL_BANK, 40],
      [SPRINT_BANK, 48],
      [POLITE_BANK, 32],
    ];
    for (const [bank, min] of sizes) {
      expect(bank.length).toBeGreaterThanOrEqual(min);
      expect(new Set(bank.map((x) => x.id)).size).toBe(bank.length);
      for (const n of Object.values(perLevel(bank))) expect(n).toBeGreaterThanOrEqual(8);
      expect(bank.every((x) => (LEVELS as readonly string[]).includes(x.level))).toBe(true);
    }
  });

  it("every choice item offers its answer once, among distinct options", () => {
    for (const it of [...GAP_BANK, ...SPRINT_BANK, ...POLITE_BANK]) {
      const norm = it.options.map(normChoice);
      expect(new Set(norm).size, it.id).toBe(norm.length);
      expect(norm.filter((o) => o === normChoice(it.answer)), it.id).toHaveLength(1);
      expect(it.options.every((o) => o.trim().length > 0 && o.length <= 300), it.id).toBe(true);
    }
    for (const it of [...GAP_BANK, ...SPRINT_BANK]) expect(it.options, it.id).toHaveLength(4);
    for (const it of POLITE_BANK) expect(it.options.length, it.id).toBeGreaterThanOrEqual(3);
  });

  it("gap sentences have exactly one blank and a reason", () => {
    for (const it of GAP_BANK) {
      expect(it.sentence.split("___"), it.id).toHaveLength(2);
      expect(it.why.length, it.id).toBeGreaterThan(10);
    }
    for (const it of POLITE_BANK) expect(it.why.length, it.id).toBeGreaterThan(10);
  });

  it("sprint never offers the word itself", () => {
    for (const it of SPRINT_BANK) expect(it.options.map(normChoice), it.id).not.toContain(normChoice(it.word));
  });

  it("spell words are plain letters, and the hint never gives the word away", () => {
    for (const it of SPELL_BANK) {
      expect(it.word, it.id).toMatch(/^[A-Za-z]+$/);
      expect(it.meaning.toLowerCase(), it.id).not.toContain(it.word.toLowerCase());
      expect(it.kannada, it.id).toMatch(/[ಀ-೿]/);
      expect(it.tip.length, it.id).toBeGreaterThan(5);
    }
    expect(new Set(SPELL_BANK.map((x) => x.word.toLowerCase())).size).toBe(SPELL_BANK.length);
  });

  it("rounds draw 8 items at the learner's level", () => {
    const banks: (readonly { id: string; level: (typeof LEVELS)[number] }[])[] = [GAP_BANK, SPELL_BANK, SPRINT_BANK, POLITE_BANK];
    for (const bank of banks) {
      for (const lv of LEVELS) {
        const r = pickItems(bank, lv, 8, rng(5));
        expect(r).toHaveLength(8);
        expect(r.every((x) => x.level === lv)).toBe(true);
      }
    }
  });
});

describe("choice grading", () => {
  const gap = GAP_BANK.find((x) => x.id === "g01")!; // She is good ___ maths. → at
  it("matches the bank answer ignoring case, spaces and curly quotes", () => {
    expect(gradeChoice(gap, "at")).toBe(true);
    expect(gradeChoice(gap, "  AT ")).toBe(true);
    expect(gradeChoice(gap, "in")).toBe(false);
    expect(gradeChoice(gap, "")).toBe(false);
    expect(gradeChoice(gap, undefined)).toBe(false);
    expect(gradeChoice({ answer: "You're welcome." }, "You’re  welcome.")).toBe(true);
    expect(gradeChoice({ answer: "had I entered" }, "had I  entered")).toBe(true);
  });
});

describe("spell grading", () => {
  const acc = SPELL_BANK.find((x) => x.word === "accommodation")!;
  it("ignores case and surrounding spaces but not letters", () => {
    expect(gradeSpell(acc, "accommodation")).toBe(true);
    expect(gradeSpell(acc, " Accommodation  ")).toBe(true);
    expect(gradeSpell(acc, "ACCOMMODATION")).toBe(true);
    expect(gradeSpell(acc, "accomodation")).toBe(false);
    expect(gradeSpell(acc, "accommodations")).toBe(false);
    expect(gradeSpell(acc, "")).toBe(false);
    expect(gradeSpell(acc, "   ")).toBe(false);
    expect(gradeSpell(acc, undefined)).toBe(false);
  });
  it("accepts listed alternative spellings only", () => {
    const n = SPELL_BANK.find((x) => x.word === "neighbour")!;
    expect(gradeSpell(n, "neighbor")).toBe(true);
    expect(gradeSpell(n, "Neighbour")).toBe(true);
    expect(gradeSpell(n, "nieghbour")).toBe(false);
    expect(gradeSpell({ word: "Wednesday" }, "wednesday")).toBe(true);
  });
});

describe("server re-grading", () => {
  it("knows every game", () => {
    expect(GAMES).toEqual(expect.arrayContaining(["gap", "spell", "sprint", "polite"]));
  });
  it("grades quiz games from the bank and ignores the device's own verdict", () => {
    const gap = GAP_BANK[0];
    const wrongGap = gap.options.find((o) => o !== gap.answer)!;
    expect(regrade("gap", { id: gap.id, correct: false, choice: gap.answer })).toBe(true);
    expect(regrade("gap", { id: gap.id, correct: true, choice: wrongGap })).toBe(false);
    expect(regrade("gap", { id: gap.id, correct: true })).toBe(false); // no answer sent
    expect(regrade("gap", { id: "nope", correct: true, choice: gap.answer })).toBe(false); // not in the bank

    const sp = SPRINT_BANK[0];
    expect(regrade("sprint", { id: sp.id, correct: false, choice: sp.answer.toUpperCase() })).toBe(true);
    expect(regrade("sprint", { id: sp.id, correct: true, choice: sp.options.find((o) => o !== sp.answer) })).toBe(false);

    const po = POLITE_BANK[0];
    expect(regrade("polite", { id: po.id, correct: false, choice: po.answer })).toBe(true);
    expect(regrade("polite", { id: po.id, correct: true, choice: po.options[1] })).toBe(false);
    // ids are per game: a gap id is not a polite item
    expect(regrade("polite", { id: gap.id, correct: true, choice: gap.answer })).toBe(false);

    const w = SPELL_BANK.find((x) => x.word === "necessary")!;
    expect(regrade("spell", { id: w.id, correct: false, choice: " Necessary " })).toBe(true);
    expect(regrade("spell", { id: w.id, correct: true, choice: "neccessary" })).toBe(false);
    expect(regrade("spell", { id: w.id, correct: true })).toBe(false);
  });
  it("keeps the old games' rules: bank items re-graded, AI items and pairs trusted", () => {
    const e = ERROR_BANK.find((x) => x.id === "e01")!;
    expect(regrade("detective", { id: e.id, correct: false, tap: 1, choice: "have" })).toBe(true);
    expect(regrade("detective", { id: e.id, correct: true, tap: 0, choice: "have" })).toBe(false);
    expect(regrade("detective", { id: e.id, correct: true })).toBe(false);
    expect(regrade("detective", { id: "ai-x-1", correct: true, tap: 0, choice: "x" })).toBe(true);
    const o = ORDER_BANK[0];
    expect(regrade("order", { id: o.id, correct: false, tiles: o.sentence.split(" ") })).toBe(true);
    expect(regrade("order", { id: o.id, correct: true })).toBe(false);
    expect(regrade("pairs", { id: "w1", correct: true })).toBe(true);
  });
  it("scores a quiz round like every other game", () => {
    const graded = SPRINT_BANK.slice(0, 8).map((it) => regrade("sprint", { id: it.id, correct: false, choice: it.answer }));
    expect(scoreRound(graded).score).toBe(100 + 125 + 150 + 175 + 200 * 4);
  });
});
