import { describe, expect, it } from "vitest";
import { parseUnderstanding } from "./gemini-audio";

describe("parseUnderstanding", () => {
  it("parses plain English", () => {
    expect(parseUnderstanding('{"text":"My brother are working","language":"en"}')).toEqual({ text: "My brother are working", language: "en", confidence: "high" });
  });
  it("script overrides a wrong self-report", () => {
    const r = parseUnderstanding('{"text":"ನಾನು ನಾಳೆ ಕಾಲೇಜಿಗೆ ಹೋಗುತ್ತೇನೆ","language":"en"}');
    expect(r.language).toBe("kn");
    expect(r.confidence).toBe("medium");
  });
  it("detects Telugu and Hindi", () => {
    expect(parseUnderstanding('{"text":"నేను రేపు","language":"te"}').language).toBe("te");
    expect(parseUnderstanding('{"text":"मैं कल जाऊंगा","language":"other"}').language).toBe("hi");
  });
  it("empty text means other/low", () => {
    expect(parseUnderstanding('{"text":"  ","language":"en"}')).toEqual({ text: "", language: "other", confidence: "low" });
  });
  it("tolerates fences, garbage and unknown language", () => {
    expect(parseUnderstanding('```json\n{"text":"hello there","language":"fr"}\n```').language).toBe("en");
    expect(parseUnderstanding("not json")).toEqual({ text: "", language: "other", confidence: "low" });
  });
  it("digits only is other", () => {
    expect(parseUnderstanding('{"text":"123","language":"en"}').language).toBe("other");
  });
});
