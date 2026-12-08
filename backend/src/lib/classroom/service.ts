import type { ClassroomLessonDoc } from "../models/classroom";
import type { Doc } from "../models/define";
import type { Scene } from "./schema";

/** One NDJSON "done" event, for a scene that is already cached (same wire format as streamJson). */
export function cachedStream(data: unknown) {
  return new Response(JSON.stringify({ t: "done", data }) + "\n", { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}

/** Short text description of a scene to ground the teacher's answers. */
export function sceneSummary(s: Scene | null | undefined, title: string): string {
  if (!s) return title;
  switch (s.type) {
    case "slide":
      return `Slide "${s.heading}": ${s.bullets.join("; ")}. Example: ${s.example}`;
    case "whiteboard":
      return `Whiteboard "${s.heading || title}": ${s.steps.map((x) => x.write).join(" | ")}`;
    case "quiz":
      return `Quiz: ${s.questions.map((q) => `${q.q} (answer: ${q.options[q.answer]})`).join(" ")}`;
    case "discussion":
      return `Discussion question: ${s.prompt}`;
  }
}

export function lessonCard(l: Doc<ClassroomLessonDoc>) {
  const ready = (l.scenes ?? []).filter(Boolean).length;
  return {
    id: String(l._id),
    title: l.title,
    topic: l.topic,
    level: l.level,
    length: l.length,
    status: l.status,
    sourceTitle: l.sourceTitle,
    scenes: l.outline.length,
    ready,
    sceneTypes: l.outline.map((s) => s.type),
    progress: l.progress?.scene ?? 0,
    updatedAt: l.updatedAt,
  };
}

export function lessonFull(l: Doc<ClassroomLessonDoc>) {
  const scenes = l.outline.map((_, i) => (l.scenes?.[i] as Scene | null | undefined) ?? null);
  return { ...lessonCard(l), outline: l.outline, scenes, quiz: l.progress?.quiz ?? [], hasSource: !!l.sourceText };
}

export const DEBATE_ROUNDS = 3;

export function moderatorOpening(motion: string, side: "for" | "against") {
  return `Welcome to the roundtable. Today's motion: "${motion}". You speak ${side} the motion, and Rohan speaks ${side === "for" ? "against" : "for"} it. We have ${DEBATE_ROUNDS} rounds. Rohan, please open.`;
}

/** What the moderator says after Rohan speaks, given how many times the student has spoken. */
export function moderatorBridge(studentTurns: number, rounds: number) {
  if (studentTurns === 0) return "Thank you, Rohan. Now your opening argument, please: two to four sentences with one reason or example.";
  if (studentTurns >= rounds) return "Thank you both. That was the final round. When you are ready, I will give you feedback on your English.";
  const lines = ["Good points on both sides. Your rebuttal, please: answer Rohan's argument and add one of your own.", 'Interesting! Last round. Try a phrase like "I see your point, but…" or "For example…".'];
  return lines[(studentTurns - 1) % lines.length];
}
