import { describe, expect, it } from "vitest";
import { LANGS, NATIVE_LANGS, nativeStyle } from "../languages";
import { teacherMaxTokens, teacherMessages } from "./classroom";
import { usableCacheRow } from "../translate-cache";

const TAMIL = /[஀-௿]/;
const OTHER: Record<string, RegExp[]> = {
  kn: [/[ऀ-ॿ]/, /[ఀ-౿]/],
  te: [/[ऀ-ॿ]/, /[ಀ-೿]/],
  hi: [/[ఀ-೿]/],
};

describe("nativeStyle", () => {
  for (const l of NATIVE_LANGS) {
    it(`${l}: names the language, uses only its script, no Tamil`, () => {
      const s = nativeStyle(l);
      expect(s).toContain(LANGS[l].name);
      expect(s).toContain(LANGS[l].native);
      expect(s.match(LANGS[l].script)!.length).toBeGreaterThan(20);
      expect(TAMIL.test(s)).toBe(false);
      for (const re of OTHER[l]) expect(re.test(s)).toBe(false);
      expect(s).toMatch(/stiff:/);
      expect(s).toMatch(/natural:/);
    });
  }
});

describe("teacherMessages", () => {
  const base = { lessonTitle: "Tenses", sceneSummary: "past tense", text: "what is tense", learner: { level: "beginner", supportLanguage: "te" } };
  const sys = (o: Partial<Parameters<typeof teacherMessages>[0]>) => teacherMessages({ mode: "ask", ...base, ...o })[0].content;

  it("picks the support language", () => {
    expect(sys({})).toContain("Telugu");
    expect(sys({ learner: { level: "beginner", supportLanguage: "kn" } })).toContain("Kannada");
    expect(sys({ learner: { level: "beginner", supportLanguage: "hi" } })).toContain("Hindi");
  });
  it("defaults to Kannada for en/unset", () => {
    expect(sys({ learner: { level: "beginner", supportLanguage: "en" } })).toContain("Kannada");
    expect(sys({ learner: { level: "beginner", supportLanguage: "" } })).not.toContain("Telugu");
  });
  it("explainIn asks for the native explanation and the Say it in English line", () => {
    const s = sys({ explainIn: true });
    expect(s).toContain("Say it in English:");
    expect(s).toContain("80-110 words");
    expect(sys({})).not.toContain("Say it in English:");
  });
  it("discuss mode keeps English feedback with a native line", () => {
    expect(sys({ mode: "discuss" })).toContain("Telugu script");
  });
  it("larger token budget only for explainIn", () => {
    expect(teacherMaxTokens(true)).toBeGreaterThanOrEqual(600);
    expect(teacherMaxTokens(false)).toBeLessThan(800);
  });
});

describe("translation cache version", () => {
  const row = { text: "Hello there", translated: "ನಮಸ್ಕಾರ" };
  it("ignores rows without v or v<2", () => {
    expect(usableCacheRow(row, "kn")).toBe(false);
    expect(usableCacheRow({ ...row, v: 1 }, "kn")).toBe(false);
  });
  it("accepts v2 in the right script, rejects mixed script", () => {
    expect(usableCacheRow({ ...row, v: 2 }, "kn")).toBe(true);
    expect(usableCacheRow({ ...row, v: 2, translated: "நாளைக்கு ಸಿಗೋಣ" }, "kn")).toBe(false);
  });
});

import { correctionFits } from "./talk";
describe("correctionFits", () => {
  it("keeps a correction of what was said", () => {
    expect(correctionFits("My brother are working in Hyderabad", "My brother is working in Hyderabad")).toBe(true);
    expect(correctionFits("I go college yesterday", "I went to college yesterday")).toBe(true);
  });
  it("drops a correction copied from an earlier turn", () => {
    expect(correctionFits("I like to play cricket with my friends", "My brother is working")).toBe(false);
  });
});
