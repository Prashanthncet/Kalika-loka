import { describe, expect, it } from "vitest";
import { answerIndex, DebateFeedbackSchema, DiscussionSchema, gradeQuiz, normalizeOutline, OutlineSchema, QuizSchema, SlideSchema, WhiteboardSchema } from "./schema";
import { moderatorBridge, sceneSummary } from "./service";
// The export builder and player script live in the frontend (client-side); they are pure, so they are tested here.
import * as client from "../../../../frontend/src/components/classroom/lesson";

describe("outline", () => {
  it("parses and forces the fixed scene plan", () => {
    const o = OutlineSchema.parse({ title: "Present perfect vs past simple", scenes: [{ title: "Two tenses" }, { title: "Board work", goal: "See examples" }, { title: "Check" }, { title: "Talk" }, { title: "Extra" }] });
    const n = normalizeOutline(o, "short", "tenses");
    expect(n.scenes.map((s) => s.type)).toEqual(["slide", "whiteboard", "quiz", "discussion"]);
    expect(n.scenes[0]).toEqual({ type: "slide", title: "Two tenses", goal: "" });
  });
  it("pads a short outline for a normal lesson", () => {
    const n = normalizeOutline(OutlineSchema.parse({ title: "Emails", scenes: [{ title: "Greeting" }] }), "normal", "Email etiquette");
    expect(n.scenes).toHaveLength(6);
    expect(n.scenes[3]).toMatchObject({ type: "quiz", title: "Quick check" });
  });
  it("rejects an outline with no scenes", () => {
    expect(OutlineSchema.safeParse({ title: "x", scenes: [] }).success).toBe(false);
  });
});

describe("scenes", () => {
  it("trims long slide lists and normalises the aside", () => {
    const s = SlideSchema.parse({ heading: "H", bullets: ["a", "b", "c", "d", "e"], example: null, narration: "Hello class", aside: { who: "meera", q: "Example?", a: "Sure" } });
    expect(s.bullets).toHaveLength(4);
    expect(s.example).toBe("");
    expect(s.aside).toEqual({ who: "Meera", q: "Example?", a: "Sure" });
    expect(SlideSchema.parse({ heading: "H", bullets: ["a"], narration: "n" }).aside).toBeUndefined();
  });
  it("caps whiteboard steps at 5", () => {
    const w = WhiteboardSchema.parse({ steps: Array.from({ length: 7 }, (_, i) => ({ write: `w${i}`, say: `s${i}` })) });
    expect(w.steps).toHaveLength(5);
    expect(w.heading).toBe("");
  });
  it("maps discussion names", () => {
    const d = DiscussionSchema.parse({ prompt: "Why?", turns: [{ name: "ARJUN", line: "x" }, { line: "y" }] });
    expect(d.turns.map((t) => t.name)).toEqual(["Arjun", "Meera"]);
  });
});

describe("quiz", () => {
  const options = ["has gone", "went", "go", "going"];
  it("normalises answers given as text, letter or index", () => {
    expect(answerIndex("went", options)).toBe(1);
    expect(answerIndex("B", options)).toBe(1);
    expect(answerIndex("c) go", options)).toBe(2);
    expect(answerIndex(3, options)).toBe(3);
    expect(answerIndex("Has gone", options)).toBe(0);
    expect(answerIndex("nothing", options)).toBe(-1);
    expect(answerIndex(7, options)).toBe(-1);
  });
  it("parses questions, strips option letters, trims to 3 and 4 options", () => {
    const q = QuizSchema.parse({
      questions: [
        { q: "I ___ to Mysuru last year.", options: ["A) went", "B) have gone", "C) go", "D) going", "E) gone"], answer: "A", why: "Finished time." },
        { q: "q2", options: ["x", "y"], answer: "y" },
        { q: "q3", options: ["x", "y"], answer: 0 },
        { q: "q4", options: ["x", "y"], answer: 1 },
      ],
    });
    expect(q.questions).toHaveLength(3);
    expect(q.questions[0].options).toEqual(["went", "have gone", "go", "going"]);
    expect(q.questions[0].answer).toBe(0);
    expect(q.questions[1].answer).toBe(1);
  });
  it("fails validation when the answer is not an option (triggers the repair call)", () => {
    expect(QuizSchema.safeParse({ questions: [{ q: "q", options: ["x", "y"], answer: "z" }] }).success).toBe(false);
  });
  it("grades the same on server and client", () => {
    const qs = [{ answer: 0 }, { answer: 2 }, { answer: 1 }];
    expect(gradeQuiz(qs, [0, 1, 1])).toEqual({ correct: 2, total: 3 });
    expect(client.gradeQuiz(qs, [0, 1, 1])).toEqual({ correct: 2, total: 3 });
    expect(client.gradeQuiz(qs, [null, null])).toEqual({ correct: 0, total: 3 });
  });
});

describe("debate", () => {
  it("parses feedback with defaults and caps", () => {
    const f = DebateFeedbackSchema.parse({ summary: "Good.", strengths: [], phrases: ["a", "b", "c", "d", "e"], corrections: [{ original: "He go", corrected: "He goes" }] });
    expect(f.phrases).toHaveLength(4);
    expect(f.corrections[0]).toMatchObject({ why: "", category: "" });
  });
  it("moderator bridges", () => {
    expect(moderatorBridge(0, 3)).toMatch(/opening/);
    expect(moderatorBridge(3, 3)).toMatch(/final round/);
  });
});

const lesson = {
  title: "Email </script><b>etiquette</b>",
  topic: "Email",
  level: "beginner",
  outline: [
    { type: "slide" as const, title: "Basics", goal: "" },
    { type: "whiteboard" as const, title: "Board", goal: "" },
    { type: "quiz" as const, title: "Check", goal: "" },
    { type: "discussion" as const, title: "Talk", goal: "" },
  ],
  scenes: [
    { type: "slide" as const, heading: "Subject lines", bullets: ["Be short"], example: "Subject: Leave request", narration: "Let's begin.", kn: "ಸರಳವಾಗಿ ಬರೆಯಿರಿ", aside: { who: "Arjun" as const, q: "Why short?", a: "People skim." } },
    { type: "whiteboard" as const, heading: "", steps: [{ write: "Dear Sir,", say: "Start politely." }, { write: "Regards,", say: "End politely." }] },
    { type: "quiz" as const, questions: [{ q: "Pick one", options: ["a", "b", "c", "d"], answer: 2, why: "Because." }] },
    null,
  ],
};

describe("player script", () => {
  it("builds slide lines with the classmate aside and Meera's example request", () => {
    const s = client.sceneScript(lesson.scenes[0]!, { kn: true });
    expect(s.map((l) => l.speaker)).toEqual(["teacher", "arjun", "teacher", "meera", "teacher", "teacher"]);
    expect(s.at(-1)).toMatchObject({ lang: "kn" });
    expect(client.sceneScript(lesson.scenes[0]!).some((l) => l.lang === "kn")).toBe(false);
  });
  it("cues each whiteboard step and calls on the student in discussions", () => {
    expect(client.sceneScript(lesson.scenes[1]!).map((l) => l.cue)).toEqual([0, 1]);
    const d = client.sceneScript({ type: "discussion", prompt: "Tell us", turns: [{ name: "Meera", line: "I think" }] }, { studentName: "Asha" });
    expect(d.at(-1)).toMatchObject({ callOn: true, speaker: "teacher" });
    expect(d.at(-1)!.text).toContain("Asha");
  });
});

describe("offline export", () => {
  const html = client.buildLessonHtml(lesson, { kn: true, exportedAt: "2026-12-08" });
  it("is one self-contained document", () => {
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).not.toMatch(/<script[^>]+src=/);
    expect(html).not.toMatch(/<link[^>]+href=/);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).toContain("2026-12-08");
  });
  it("escapes the title and cannot break out of the data script", () => {
    expect(html).toContain("<title>Email &lt;/script&gt;&lt;b&gt;etiquette&lt;/b&gt;");
    expect(html.match(/<\/script>/g)).toHaveLength(2); // data + code, nothing injected
  });
  it("embeds only generated scenes with their scripts and quiz answers", () => {
    const json = html.slice(html.indexOf('type="application/json">') + 24, html.indexOf("</script>"));
    const data = JSON.parse(json);
    expect(data.scenes).toHaveLength(3);
    expect(data.scenes[2].scene.questions[0].answer).toBe(2);
    expect(data.scenes[0].script.length).toBeGreaterThan(2);
    expect(data.title).toBe(lesson.title);
  });
  it("builds a safe file name", () => {
    expect(client.exportFileName("Email </script> etiquette!")).toBe("akshara-loka-email-script-etiquette.html");
    expect(client.exportFileName("ಕನ್ನಡ")).toBe("akshara-loka-lesson.html");
  });
  it("summarises scenes for grounding", () => {
    expect(sceneSummary({ type: "quiz", questions: [{ q: "Pick", options: ["a", "b"], answer: 1, why: "" }] }, "t")).toContain("answer: b");
    expect(sceneSummary(null, "Title")).toBe("Title");
  });
});
