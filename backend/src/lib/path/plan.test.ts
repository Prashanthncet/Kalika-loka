import { describe, expect, it } from "vitest";
import { buildIcs, escapeText, fold, nextSessions } from "./ics";
import { answersToMaster, buildMap } from "./map";
import { buildPlan, currentWeek, lessonQueue, tasksPerDay, weakestSkills, type PlanLesson } from "./plan";

const L = (slug: string, level: string, topic = "Grammar", mastered = false): PlanLesson => ({ slug, title: slug, level, topic, mastered });
const lessons = [L("be-verbs", "beginner"), L("articles", "beginner", "Grammar", true), L("simple-past", "elementary"), L("making-questions", "elementary"), L("directions", "elementary", "Communication"), L("opinions", "intermediate", "Communication"), L("interview", "advanced", "Communication")];

describe("buildPlan", () => {
  it("makes one week per requested week with 5–7 tasks pointing at real routes", () => {
    for (const weeks of [4, 8, 12]) {
      const plan = buildPlan({ cefr: "A2", skillScores: { grammar: 40, vocabulary: 70, reading: 60, listening: 30 }, goal: "placement", weeks, dailyMinutes: 15, lessons });
      expect(plan).toHaveLength(weeks);
      for (const w of plan) {
        expect(w.tasks.length).toBeGreaterThanOrEqual(5);
        expect(w.tasks.length).toBeLessThanOrEqual(7);
        for (const t of w.tasks) expect(t.href).toMatch(/^\/(learn\/[a-z-]+|talk|speak|pronounce|write|games|vocabulary|mistakes|classroom|library|learn)$/);
        expect(new Set(w.tasks.map((t) => t.id)).size).toBe(w.tasks.length);
      }
      expect(plan[0].phase).toBe("Foundations");
      expect(plan.at(-1)!.phase).toBe("Apply");
    }
  });
  it("task count follows daily minutes", () => {
    expect([5, 15, 30].map(tasksPerDay)).toEqual([5, 6, 7]);
    const p = buildPlan({ cefr: "B1", skillScores: {}, goal: "college", weeks: 4, dailyMinutes: 45, lessons });
    expect(p[0].tasks).toHaveLength(7);
  });
  it("starts with the weakest skill and a lesson near the learner's level", () => {
    const p = buildPlan({ cefr: "A2", skillScores: { grammar: 80, vocabulary: 70, reading: 60, listening: 20 }, goal: "interview", weeks: 4, dailyMinutes: 10, lessons });
    expect(p[0].focus.startsWith("Listening")).toBe(true);
    expect(p[0].tasks[0].href).toMatch(/^\/learn\//);
    expect(p[0].tasks[0].href).not.toBe("/learn/articles"); // mastered lessons are skipped
    expect(p.flatMap((w) => w.tasks).some((t) => t.kind === "speak")).toBe(true);
  });
  it("does not repeat a task kind within a 6-task week", () => {
    for (const goal of ["college", "interview", "placement", "daily_conversation", "presentations"] as const)
      for (const w of buildPlan({ cefr: "B1", skillScores: { grammar: 10, vocabulary: 20, reading: 30, listening: 40 }, goal, weeks: 12, dailyMinutes: 15, lessons })) {
        expect(new Set(w.tasks.map((t) => t.kind)).size, `${goal} w${w.n}`).toBe(w.tasks.length);
      }
  });
  it("works with no lessons at all", () => {
    const p = buildPlan({ cefr: "C1", skillScores: {}, goal: "presentations", weeks: 4, dailyMinutes: 20, lessons: [] });
    expect(p[0].tasks[0].href).toBe("/mistakes");
  });
});

describe("helpers", () => {
  it("weakest skills puts unknown last", () => {
    expect(weakestSkills({ reading: 10, grammar: 50 })).toEqual(["reading", "grammar", "vocabulary", "listening"]);
  });
  it("lesson queue skips lessons far below the level", () => {
    const q = lessonQueue(lessons, "B1", "college").map((l) => l.slug);
    expect(q).not.toContain("be-verbs");
    expect(q[0]).toBe("opinions");
  });
  it("current week is clamped", () => {
    const start = new Date("2026-01-01T00:00:00Z");
    expect(currentWeek(start, 4, new Date("2026-01-03T00:00:00Z"))).toBe(1);
    expect(currentWeek(start, 4, new Date("2026-01-09T00:00:00Z"))).toBe(2);
    expect(currentWeek(start, 4, new Date("2027-01-01T00:00:00Z"))).toBe(4);
  });
});

describe("answersToMaster", () => {
  it("counts the correct answers still needed (4 of the last 5)", () => {
    expect(answersToMaster([])).toBe(5);
    expect(answersToMaster([true, true, true, true])).toBe(1);
    expect(answersToMaster([true, true, true, false])).toBe(1);
    expect(answersToMaster([false, false, false, false, false])).toBe(4);
    expect(answersToMaster([true, true, false, false, true])).toBe(3);
  });
});

describe("buildMap", () => {
  const ml = [
    { slug: "a", title: "A", level: "beginner", topic: "G", answered: 5, correct: 5, mastered: true },
    { slug: "b", title: "B", level: "beginner", topic: "G", answered: 2, correct: 1, mastered: false },
    { slug: "c", title: "C", level: "elementary", topic: "G", answered: 0, correct: 0, mastered: false },
    { slug: "d", title: "D", level: "advanced", topic: "G", answered: 0, correct: 0, mastered: false },
  ];
  it("assigns states and one 'you are here'", () => {
    const m = buildMap(ml, "beginner");
    expect(m.nodes.map((n) => n.state)).toEqual(["mastered", "in_progress", "available", "locked"]);
    expect(m.nodes.filter((n) => n.here).map((n) => n.slug)).toEqual(["b"]);
    expect(m.nodes[1].accuracy).toBe(50);
    expect(m.mastered).toBe(1);
  });
  it("higher level unlocks more", () => {
    expect(buildMap(ml, "intermediate").nodes[3].state).toBe("available");
  });
});

describe("ics", () => {
  it("escapes text and folds long lines to 75 octets", () => {
    expect(escapeText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    const long = "DESCRIPTION:" + "ಕನ್ನಡ ".repeat(30);
    const folded = fold(long);
    for (const line of folded.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(folded.split("\r\n").map((l, i) => (i ? l.slice(1) : l)).join("")).toBe(long);
  });
  it("builds a CRLF calendar with one event per session", () => {
    const now = new Date("2026-12-08T10:00:00Z");
    const starts = nextSessions("19:00", -330, 7, now); // 7 pm IST
    expect(starts).toHaveLength(7);
    expect(starts[0].toISOString()).toBe("2026-12-08T13:30:00.000Z");
    const late = nextSessions("07:00", -330, 7, now); // 7 am IST today already passed
    expect(late[0].toISOString()).toBe("2026-12-09T01:30:00.000Z");
    const ics = buildIcs(starts.map((s, i) => ({ uid: `u${i}@akshara`, start: s, minutes: 15, summary: "Study, English" })), now);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(7);
    expect(ics).toContain("DTSTART:20261208T133000Z");
    expect(ics).toContain("DTEND:20261208T134500Z");
    expect(ics).toContain("SUMMARY:Study\\, English");
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/\n/);
  });
});
