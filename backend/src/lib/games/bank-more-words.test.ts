import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { SPELL_BANK, SPRINT_BANK } from "./bank-quiz";
import { SPELL_MORE } from "./bank-more-spell";
import { SPRINT_MORE } from "./bank-more-sprint";
import { gradeSpell, normChoice } from "./grade";

const count = (bank: readonly { level: string }[], lv: string) => bank.filter((x) => x.level === lv).length;

describe("extra Word Sprint items", () => {
  it("has 200 items, 50 per level, with valid levels", () => {
    expect(SPRINT_MORE).toHaveLength(200);
    for (const lv of LEVELS) expect(count(SPRINT_MORE, lv), lv).toBe(50);
    expect(SPRINT_MORE.every((x) => (LEVELS as readonly string[]).includes(x.level))).toBe(true);
  });

  it("ids and words are unique, also against the main bank", () => {
    const all = [...SPRINT_BANK, ...SPRINT_MORE];
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    expect(SPRINT_MORE.every((x) => /^sx\d{3}$/.test(x.id))).toBe(true);
    const words = all.map((x) => normChoice(x.word));
    expect(new Set(words).size).toBe(words.length);
  });

  it("mixes synonyms and opposites roughly half-half", () => {
    const syn = SPRINT_MORE.filter((x) => x.kind === "syn").length;
    expect(syn).toBeGreaterThanOrEqual(80);
    expect(syn).toBeLessThanOrEqual(120);
  });

  it("offers the answer exactly once among 4 distinct options, never the word itself", () => {
    for (const it of SPRINT_MORE) {
      const norm = it.options.map(normChoice);
      expect(norm, it.id).toHaveLength(4);
      expect(new Set(norm).size, it.id).toBe(4);
      expect(norm.filter((o) => o === normChoice(it.answer)), it.id).toHaveLength(1);
      expect(norm, it.id).not.toContain(normChoice(it.word));
      expect(it.word, it.id).toMatch(/^[a-z]+$/);
      expect(it.options.every((o) => /^[a-z]+(-[a-z]+)?$/.test(o)), it.id).toBe(true);
    }
  });
});

describe("extra Spell Bee words", () => {
  it("has 160 words, 40 per level, with valid levels", () => {
    expect(SPELL_MORE).toHaveLength(160);
    for (const lv of LEVELS) expect(count(SPELL_MORE, lv), lv).toBe(40);
    expect(SPELL_MORE.every((x) => (LEVELS as readonly string[]).includes(x.level))).toBe(true);
  });

  it("ids and words are unique, also against the main bank", () => {
    const all = [...SPELL_BANK, ...SPELL_MORE];
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
    expect(SPELL_MORE.every((x) => /^wx\d{3}$/.test(x.id))).toBe(true);
    const words = all.flatMap((x) => [x.word, ...(x.alt ?? [])].map((s) => s.toLowerCase()));
    expect(new Set(words).size).toBe(words.length);
  });

  it("words are plain letters (lowercase except day and month names), with a hint that never gives them away", () => {
    for (const it of SPELL_MORE) {
      expect(it.word, it.id).toMatch(/^[A-Za-z]+$/);
      if (/[A-Z]/.test(it.word)) expect(it.word, it.id).toMatch(/^(Tuesday|Thursday|Saturday|January)$/);
      expect(it.meaning.toLowerCase(), it.id).not.toContain(it.word.toLowerCase());
      expect(it.kannada, it.id).toMatch(/^[ಀ-೿ ]+$/);
      expect(it.tip.length, it.id).toBeGreaterThan(5);
      for (const a of it.alt ?? []) {
        expect(a, it.id).toMatch(/^[a-z]+$/);
        expect(a, it.id).not.toBe(it.word);
      }
    }
  });

  it("grades the main spelling and listed variants only", () => {
    const colour = SPELL_MORE.find((x) => x.word === "colour")!;
    expect(gradeSpell(colour, " Colour ")).toBe(true);
    expect(gradeSpell(colour, "color")).toBe(true);
    expect(gradeSpell(colour, "colur")).toBe(false);
    const forty = SPELL_MORE.find((x) => x.word === "forty")!;
    expect(gradeSpell(forty, "fourty")).toBe(false);
  });
});
