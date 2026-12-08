import { describe, expect, it } from "vitest";
import { normalisePhrase, phraseUsed, rolePlaySystem, unusedPhrases } from "./speaking";

describe("phrase matching", () => {
  it("normalises case, punctuation and contractions", () => {
    expect(normalisePhrase("I'd like to BOOK a ticket!")).toBe("i would like to book a ticket");
    expect(normalisePhrase("I’m not sure, but I can't")).toBe("i am not sure but i can not");
    expect(normalisePhrase("Let's go")).toBe("let us go");
  });
  it("matches whole words only, in order", () => {
    expect(phraseUsed("How much is it", "ok, how much is it?")).toBe(true);
    expect(phraseUsed("I would like", "I'd like one dosa")).toBe(true);
    expect(phraseUsed("for tomorrow", "for tomorrows")).toBe(false);
    expect(phraseUsed("in sleeper class", "sleeper class in")).toBe(false);
  });
  it("supports gaps with ... or ___", () => {
    expect(phraseUsed("Could I have ... please", "Could I have one coffee please")).toBe(true);
    expect(phraseUsed("I will submit it by ___", "I will submit it by Monday")).toBe(true);
    expect(phraseUsed("Could I have ... please", "please could I have")).toBe(false);
  });
  it("lists the phrases the learner did not use", () => {
    const phrases = ["One ticket to", "How much is it", "Please tell me when"];
    expect(unusedPhrases(phrases, ["one ticket to Majestic", "how much is it?"])).toEqual(["Please tell me when"]);
    expect(unusedPhrases(phrases, [])).toEqual(phrases);
  });
  it("puts the scenario goal into the persona prompt", () => {
    const sys = rolePlaySystem({ title: "Bank", persona: "a bank officer", goal: "Open a savings account." }, { level: "beginner", goal: "college", supportLanguage: "kn" });
    expect(sys).toContain("Open a savings account.");
    expect(sys).toContain("a bank officer");
    expect(sys).toContain("Kannada");
  });
});
