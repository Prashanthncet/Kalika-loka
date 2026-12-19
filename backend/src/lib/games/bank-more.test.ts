import { describe, expect, it } from "vitest";
import { LEVELS } from "../models/user";
import { GAP_BANK, POLITE_BANK } from "./bank-quiz";
import { GAP_MORE } from "./bank-more-gap";
import { POLITE_MORE } from "./bank-more-polite";
import { normChoice } from "./grade";

const count = (bank: readonly { level: string }[], lv: string) => bank.filter((x) => x.level === lv).length;

describe("extra quiz banks", () => {
  it("has the expected size, spread evenly over every level", () => {
    expect(GAP_MORE).toHaveLength(160);
    expect(POLITE_MORE).toHaveLength(120);
    for (const lv of LEVELS) {
      expect(count(GAP_MORE, lv), lv).toBe(40);
      expect(count(POLITE_MORE, lv), lv).toBe(30);
    }
    for (const it of [...GAP_MORE, ...POLITE_MORE]) expect((LEVELS as readonly string[]).includes(it.level), it.id).toBe(true);
  });

  it("uses unique ids that don't clash with the main banks", () => {
    const gapIds = [...GAP_BANK, ...GAP_MORE].map((x) => x.id);
    const politeIds = [...POLITE_BANK, ...POLITE_MORE].map((x) => x.id);
    expect(new Set(gapIds).size).toBe(gapIds.length);
    expect(new Set(politeIds).size).toBe(politeIds.length);
    expect(GAP_MORE.every((x) => /^gx\d{3}$/.test(x.id))).toBe(true);
    expect(POLITE_MORE.every((x) => /^px\d{3}$/.test(x.id))).toBe(true);
  });

  it("never repeats a sentence or situation", () => {
    const sentences = [...GAP_BANK, ...GAP_MORE].map((x) => normChoice(x.sentence));
    const situations = [...POLITE_BANK, ...POLITE_MORE].map((x) => normChoice(x.situation));
    expect(new Set(sentences).size).toBe(sentences.length);
    expect(new Set(situations).size).toBe(situations.length);
  });

  it("offers the answer once among distinct options", () => {
    for (const it of [...GAP_MORE, ...POLITE_MORE]) {
      const norm = it.options.map(normChoice);
      expect(new Set(norm).size, it.id).toBe(norm.length);
      expect(norm.filter((o) => o === normChoice(it.answer)), it.id).toHaveLength(1);
      expect(it.options.every((o) => o.trim().length > 0 && o.length <= 300), it.id).toBe(true);
      expect(it.why.length, it.id).toBeGreaterThan(10);
    }
    for (const it of GAP_MORE) expect(it.options, it.id).toHaveLength(4);
    for (const it of POLITE_MORE) expect(it.options.length, it.id).toBeGreaterThanOrEqual(3);
    for (const it of POLITE_MORE) expect(it.options.length, it.id).toBeLessThanOrEqual(4);
  });

  it("gap sentences have exactly one blank", () => {
    for (const it of GAP_MORE) expect(it.sentence.split("___"), it.id).toHaveLength(2);
  });

  it("does not always make the right answer the longest option", () => {
    const longest = (it: { answer: string; options: string[] }) => it.options.every((o) => o === it.answer || o.length < it.answer.length);
    expect(GAP_MORE.filter(longest).length / GAP_MORE.length).toBeLessThan(0.5);
    expect(POLITE_MORE.filter(longest).length / POLITE_MORE.length).toBeLessThan(0.6);
  });
});
