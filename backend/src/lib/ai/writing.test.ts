import { describe, expect, it } from "vitest";
import { coachSystem, countWords, detectStage, guardReply, isWriteForMeRequest, refusal } from "./writing";

const draft =
  "Good morning everyone. My name is Kavya and I come from Tumakuru. I am studying B.Com in the second year at a college in Bengaluru. " +
  "In my free time I like to read Kannada novels and play badminton with my friends. I want to become a chartered accountant because I enjoy working with numbers. " +
  "Thank you for listening to me today.";

describe("coach stage detection", () => {
  it("counts words, including Kannada", () => {
    expect(countWords("I'm Kavya, from Tumakuru.")).toBe(4);
    expect(countWords("ನನ್ನ ಹೆಸರು ಕಾವ್ಯ")).toBe(3);
    expect(countWords("   ")).toBe(0);
  });
  it("blank page", () => {
    expect(detectStage("", 120)).toBe("blank");
    expect(detectStage("My name is Kavya.", 120)).toBe("blank");
  });
  it("outline: bullet notes or a few short lines", () => {
    expect(detectStage("- from Tumakuru\n- B.Com second year\n- badminton, novels\n- want to be a CA", 120)).toBe("outline");
    expect(detectStage("Kavya from Tumakuru, studying B.Com, likes badminton.", 120)).toBe("outline");
  });
  it("draft, then revision once a real draft exists", () => {
    expect(detectStage(draft, 120)).toBe("draft");
    expect(detectStage(draft, 120, 10)).toBe("draft");
    expect(detectStage(draft, 120, countWords(draft))).toBe("revision");
  });
});

describe("write-it-for-me guard", () => {
  it.each(["Can you write my SOP?", "please write the leave letter", "Write the whole essay for me", "just do it for me", "give me a sample email", "ದಯವಿಟ್ಟು ಬರೆದು ಕೊಡಿ"])("refuses: %s", (m) => {
    expect(isWriteForMeRequest(m)).toBe(true);
  });
  it.each(["How do I start my email?", "Is my second sentence too long?", "I want to make the essay better", "What should I write about first?"])("allows: %s", (m) => {
    expect(isWriteForMeRequest(m)).toBe(false);
  });
  it("refusal is kind and nudges by stage", () => {
    const r = refusal("essay", "blank");
    expect(r.refused).toBe(true);
    expect(r.step).toMatch(/opinion/);
    expect(refusal("essay", "draft").step).toMatch(/one sentence/);
  });
});

describe("coach prompt", () => {
  it("forbids writing for the student and asks for one step", () => {
    const s = coachSystem({ task: "leave_letter", stage: "draft", level: "beginner", supportLanguage: "kn" });
    expect(s).toMatch(/NEVER write/);
    expect(s).toMatch(/ONE most important/);
    expect(s).toMatch(/Kannada/);
  });
  it("drops long rewrite suggestions", () => {
    const r = guardReply({ focus: "x", step: "y", question: "", praise: "", note: { original: "a", suggestion: "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen", why: "z" } });
    expect(r.note?.suggestion).toBe("");
  });
  it("keeps Kannada but drops other Indic scripts the model drifted into", () => {
    const r = guardReply({ focus: "Reason", step: "Say why.", question: "", praise: "", note: { original: "", suggestion: "", why: "Explains the cause. సిక్కు మార్గం నిర్మాణం ಕಾರಣ ಹೇಳಿ" } });
    expect(r.note?.why).toBe("Explains the cause. ಕಾರಣ ಹೇಳಿ");
  });
});
