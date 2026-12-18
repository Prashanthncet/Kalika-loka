import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { ERROR_BANK, ORDER_BANK } from "./bank";
import { ERROR_MORE } from "./bank-more-detective";
import { ORDER_MORE } from "./bank-more-order";
import { GAP_BANK, POLITE_BANK, SPELL_BANK, SPRINT_BANK } from "./bank-quiz";
import { bare, correctedSentence, gradeFix, gradeOrder, gradeSpot, shuffledTiles, rng, tokens, wrongRange } from "./grade";

const norm = (s: string) => tokens(s).map(bare).join(" ");
const tileKey = (s: string) => tokens(s).map((t) => t.toLowerCase()).sort().join("\u0000");

describe("extra grammar banks: shape", () => {
  it("has 160 items per game, 40 per level, valid levels", () => {
    for (const bank of [ERROR_MORE, ORDER_MORE]) {
      expect(bank.length).toBe(160);
      for (const x of bank) expect(LEVELS, x.id).toContain(x.level);
      for (const lv of LEVELS) expect(bank.filter((x) => x.level === lv).length, lv).toBe(40);
    }
  });
  it("uses unique ids, also against every existing bank", () => {
    const all = [...ERROR_BANK, ...ORDER_BANK, ...ERROR_MORE, ...ORDER_MORE, ...GAP_BANK, ...SPRINT_BANK, ...POLITE_BANK, ...SPELL_BANK].map((x) => x.id);
    expect(new Set(all).size).toBe(all.length);
    ERROR_MORE.forEach((x, i) => expect(x.id).toBe(`ex${String(i + 1).padStart(3, "0")}`));
    ORDER_MORE.forEach((x, i) => expect(x.id).toBe(`ox${String(i + 1).padStart(3, "0")}`));
  });
  it("has no duplicate sentences (within the new banks or against the old ones)", () => {
    const det = [...ERROR_BANK, ...ERROR_MORE].map((x) => norm(x.sentence));
    expect(new Set(det).size).toBe(det.length);
    const ord = [...ORDER_BANK, ...ORDER_MORE].map((x) => norm(x.sentence));
    expect(new Set(ord).size).toBe(ord.length);
  });
});

describe("extra Error Detective items", () => {
  it.each(ERROR_MORE.map((x) => [x.id, x] as const))("%s grades correctly", (_id, item) => {
    const r = wrongRange(item);
    expect(r).not.toBeNull();
    const [a, b] = r!;
    // the wrong words appear once only, so the first match is the real mistake
    const w = tokens(item.wrong).map(bare);
    const t = tokens(item.sentence).map(bare);
    let hits = 0;
    for (let i = 0; i + w.length <= t.length; i++) if (w.every((x, j) => t[i + j] === x)) hits++;
    expect(hits).toBe(1);
    for (let i = a; i <= b; i++) expect(gradeSpot(item, i)).toBe(true);
    expect(gradeSpot(item, a - 1)).toBe(false);
    expect(gradeSpot(item, b + 1)).toBe(false);
    // three distinct options, one of them the fix; the others fail
    expect(item.options).toHaveLength(3);
    expect(new Set(item.options.map((x) => x.toLowerCase())).size).toBe(3);
    expect(item.options).toContain(item.fix);
    expect(gradeFix(item, item.fix)).toBe(true);
    for (const opt of item.options.filter((x) => x !== item.fix)) expect(gradeFix(item, opt), opt).toBe(false);
    expect(gradeFix(item, item.wrong)).toBe(false);
    // the fix really changes the sentence and leaves it tidy
    const fixed = correctedSentence(item);
    expect(fixed).not.toBe(item.sentence);
    expect(fixed).not.toMatch(/\s{2}|\s[.,?!]/);
    expect(fixed).toMatch(/^[A-Z]/);
    expect(fixed).toMatch(/[.?!]$/);
    expect(item.why.length).toBeGreaterThan(10);
    expect(tokens(item.sentence).length).toBeLessThanOrEqual(18);
  });
});

describe("extra Sentence Order items", () => {
  const range: Record<string, [number, number]> = { beginner: [4, 6], elementary: [6, 8], intermediate: [8, 10], advanced: [10, 14] };
  it.each(ORDER_MORE.map((x) => [x.id, x] as const))("%s grades correctly", (_id, item) => {
    const n = tokens(item.sentence).length;
    const [lo, hi] = range[item.level];
    expect(n).toBeGreaterThanOrEqual(lo);
    expect(n).toBeLessThanOrEqual(hi);
    expect(gradeOrder(item, tokens(item.sentence))).toBe(true);
    expect(gradeOrder(item, [...tokens(item.sentence)].reverse())).toBe(false);
    expect(item.hint.length).toBeGreaterThan(3);
    const tiles = tokens(item.sentence);
    expect(shuffledTiles(item.sentence, rng(3)).map((i) => tiles[i])).not.toEqual(tiles);
    for (const alt of item.alt ?? []) {
      // every alt must be buildable from the sentence's own tiles, differ from the answer, and pass grading
      expect(tileKey(alt), alt).toBe(tileKey(item.sentence));
      expect(alt.toLowerCase()).not.toBe(item.sentence.toLowerCase());
      expect(gradeOrder(item, tokens(alt))).toBe(true);
    }
  });
});
