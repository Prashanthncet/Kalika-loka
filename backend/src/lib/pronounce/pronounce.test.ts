import { describe, expect, it } from "vitest";
import { diffWords } from "./diff";
import { gradeListen, MINIMAL_PAIRS, PAIR_GROUPS, whichHeard } from "./pairs";

describe("minimal pairs", () => {
  it("has a sizeable bank with unique ids and known groups", () => {
    expect(MINIMAL_PAIRS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(MINIMAL_PAIRS.map((p) => p.id)).size).toBe(MINIMAL_PAIRS.length);
    const groups = new Set(PAIR_GROUPS.map((g) => g.id));
    expect(MINIMAL_PAIRS.every((p) => groups.has(p.group))).toBe(true);
  });
  it("reports which word the recogniser wrote", () => {
    const p = { a: "ship", b: "sheep" };
    expect(whichHeard(p, "Ship.")).toBe("a");
    expect(whichHeard(p, "the sheep")).toBe("b");
    expect(whichHeard(p, "ship sheep")).toBe("both");
    expect(whichHeard(p, "chip")).toBe("neither");
    expect(whichHeard(p, "shipping")).toBe("neither");
    expect(whichHeard({ a: "they", b: "day" }, "They")).toBe("a");
  });
  it("grades listen mode", () => {
    expect(gradeListen("a", "a")).toBe(true);
    expect(gradeListen("a", "b")).toBe(false);
  });
});

describe("diffWords", () => {
  it("ignores case and punctuation", () => {
    const d = diffWords("Please bring your ID card tomorrow.", "please bring your id card tomorrow");
    expect(d.perfect).toBe(true);
    expect(d.correct).toBe(6);
  });
  it("marks wrong, missing and extra words", () => {
    const d = diffWords("The library is open from nine to five.", "The libary is open from nine five today");
    expect(d.ops).toEqual([
      { type: "ok", word: "The" },
      { type: "wrong", word: "library", typed: "libary" },
      { type: "ok", word: "is" },
      { type: "ok", word: "open" },
      { type: "ok", word: "from" },
      { type: "ok", word: "nine" },
      { type: "missing", word: "to" },
      { type: "ok", word: "five." },
      { type: "extra", typed: "today" },
    ]);
    expect(d.correct).toBe(6);
    expect(d.total).toBe(8);
    expect(d.perfect).toBe(false);
  });
  it("handles empty input", () => {
    const d = diffWords("Good morning", "");
    expect(d.ops.map((o) => o.type)).toEqual(["missing", "missing"]);
    expect(d.correct).toBe(0);
  });
});
