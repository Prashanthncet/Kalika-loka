import { describe, expect, it } from "vitest";
import { chunkText, citedSources, cleanText, cosineSim, excerpt, paragraphs, snippet, topK, wordCount } from "./text";

const para = (n: number, len: number) => Array.from({ length: n }, (_, i) => `Paragraph ${i} ` + "word ".repeat(Math.ceil(len / 5))).map((s) => s.trim());

describe("cleanText", () => {
  it("normalises newlines, spaces and blank runs", () => {
    expect(cleanText("a\r\nb\t\t c\n\n\n\nd \u0007")).toBe("a\nb c\n\nd");
  });
});

describe("paragraphs", () => {
  it("finds blank-line separated spans", () => {
    const t = "one\n\ntwo two\n \nthree";
    expect(paragraphs(t).map((p) => t.slice(p.start, p.end))).toEqual(["one", "two two", "three"]);
  });
});

describe("chunkText", () => {
  it("packs short paragraphs into one chunk", () => {
    const t = para(3, 100).join("\n\n");
    const c = chunkText(t, 800, 100);
    expect(c).toHaveLength(1);
    expect(c[0].text).toBe(t);
  });

  it("keeps chunks near the size limit with overlap and valid offsets", () => {
    const t = para(12, 300).join("\n\n");
    const c = chunkText(t, 800, 150);
    expect(c.length).toBeGreaterThan(3);
    for (const ch of c) {
      expect(ch.end - ch.start).toBeLessThanOrEqual(800 + 150);
      expect(t.slice(ch.start, ch.end).trim()).toBe(ch.text);
    }
    // overlap: each chunk starts before the previous one ends
    for (let i = 1; i < c.length; i++) expect(c[i].start).toBeLessThan(c[i - 1].end);
    // full coverage
    expect(c[0].start).toBe(0);
    expect(c.at(-1)!.end).toBe(t.length);
  });

  it("splits a single huge paragraph at sentence ends", () => {
    const t = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const c = chunkText(t, 300, 0);
    expect(c.length).toBeGreaterThan(4);
    for (const ch of c) {
      expect(ch.text.length).toBeLessThanOrEqual(300);
      expect(ch.text.endsWith(".")).toBe(true);
    }
  });

  it("returns nothing for empty text", () => {
    expect(chunkText("")).toEqual([]);
  });
});

describe("topK", () => {
  it("ranks by cosine and skips missing/mismatched vectors", () => {
    const items = [
      { id: "a", vector: [1, 0] },
      { id: "b", vector: [0.7, 0.7] },
      { id: "c", vector: [0, 1] },
      { id: "d", vector: null },
      { id: "e", vector: [1, 0, 0] },
    ];
    const r = topK([1, 0], items, 2, cosineSim);
    expect(r.map((x) => x.id)).toEqual(["a", "b"]);
    expect(r[0].score).toBeCloseTo(1);
  });
  it("cosine handles zero vectors", () => {
    expect(cosineSim([0, 0], [1, 0])).toBe(0);
  });
});

describe("citedSources", () => {
  it("maps citation markers to source numbers in first-use order", () => {
    expect(citedSources("Rain falls [2]. Clouds form [1, 3]. Again [2][4].", 5)).toEqual([2, 1, 3, 4]);
  });
  it("handles ranges and 'Source n', ignores out-of-range", () => {
    expect(citedSources("See [Source 2] and [3-5] and [9] and [0].", 5)).toEqual([2, 3, 4, 5]);
  });
  it("returns empty for no citations", () => {
    expect(citedSources("The documents do not say.", 5)).toEqual([]);
  });
});

describe("snippet / excerpt / wordCount", () => {
  it("cuts snippets at a word boundary", () => {
    const s = snippet("alpha beta gamma delta epsilon", 14);
    expect(s).toBe("alpha beta…");
  });
  it("returns whole text when short, sampled excerpt when long", () => {
    expect(excerpt("short", [], 100)).toBe("short");
    const chunks = Array.from({ length: 20 }, (_, i) => ({ text: `chunk${i} ` + "x".repeat(900) }));
    const e = excerpt("y".repeat(20000), chunks, 3000);
    expect(e.length).toBeLessThanOrEqual(3000);
    expect(e.startsWith("chunk0")).toBe(true);
  });
  it("counts words", () => {
    expect(wordCount(" one  two\nthree ")).toBe(3);
  });
});
