import { z } from "zod";

/**
 * Classroom AI output contracts. A 4B model on a CPU is slow and a little sloppy, so the schemas are forgiving:
 * long lists are trimmed instead of rejected (a rejection costs a 20-40 s repair call), and quiz answers given
 * as a letter, an index or the option text are all normalised to an index.
 */

export const SCENE_TYPES = ["slide", "whiteboard", "quiz", "discussion"] as const;
export type SceneType = (typeof SCENE_TYPES)[number];

/** Scene type sequence by lesson length: the model only writes titles and goals, the shape is fixed. */
export const SCENE_PLAN: Record<"short" | "normal", SceneType[]> = {
  short: ["slide", "whiteboard", "quiz", "discussion"],
  normal: ["slide", "whiteboard", "slide", "quiz", "discussion", "quiz"],
};

const str = (max: number) => z.string().trim().min(1).transform((s) => s.slice(0, max));
const optStr = (max: number) =>
  z
    .string()
    .optional()
    .nullable()
    .transform((s) => (s ?? "").trim().slice(0, max));
/** Array of at least `min`, trimmed to `max` (no repair call for an over-long list). */
const capped = <T extends z.ZodType>(item: T, max: number, min = 1) => z.array(item).min(min).transform((a) => a.slice(0, max) as z.output<T>[]);

export const OutlineSchema = z.object({
  title: str(90),
  scenes: capped(z.object({ title: str(70), goal: optStr(160) }), 8),
});
export type Outline = z.output<typeof OutlineSchema>;
export type OutlineScene = { type: SceneType; title: string; goal: string };

/** Force the outline onto the fixed scene plan: pad missing scenes, drop extras, assign types. */
export function normalizeOutline(o: Outline, length: "short" | "normal", topic: string): { title: string; scenes: OutlineScene[] } {
  const plan = SCENE_PLAN[length];
  const fallback: Record<SceneType, string> = { slide: "Key ideas", whiteboard: "Worked examples", quiz: "Quick check", discussion: "Your turn to speak" };
  return {
    title: o.title || topic,
    scenes: plan.map((type, i) => ({ type, title: o.scenes[i]?.title || fallback[type], goal: o.scenes[i]?.goal ?? "" })),
  };
}

const aside = z
  .object({ who: z.string().optional().nullable(), q: str(160), a: str(260) })
  .optional()
  .nullable()
  .transform((x) => (x ? { who: /meera/i.test(x.who ?? "") ? "Meera" : "Arjun", q: x.q, a: x.a } : undefined));

export const SlideSchema = z.object({
  heading: str(90),
  bullets: capped(str(140), 4),
  example: optStr(200),
  narration: str(600),
  kn: optStr(200),
  aside,
});

export const WhiteboardSchema = z.object({
  heading: optStr(90),
  steps: capped(z.object({ write: str(120), say: str(280) }), 5),
  kn: optStr(200),
  aside,
});

const LETTERS = ["a", "b", "c", "d"];
/** Model answers arrive as "B", "b)", 1, "1" or the option text: map to an index, or -1. */
export function answerIndex(answer: unknown, options: string[]): number {
  if (typeof answer === "number") return Number.isInteger(answer) && answer >= 0 && answer < options.length ? answer : -1;
  const a = String(answer ?? "").trim();
  if (!a) return -1;
  const exact = options.findIndex((o) => o.trim().toLowerCase() === a.toLowerCase());
  if (exact >= 0) return exact;
  const m = /^([a-d])(?:[).:\s]|$)/i.exec(a);
  if (m) {
    const i = LETTERS.indexOf(m[1].toLowerCase());
    return i < options.length ? i : -1;
  }
  if (/^\d$/.test(a)) {
    const n = Number(a);
    return n < options.length ? n : -1; // treat digits as 0-based
  }
  const loose = options.findIndex((o) => o.toLowerCase().includes(a.toLowerCase()) || a.toLowerCase().includes(o.toLowerCase()));
  return loose;
}

const QuestionSchema = z
  .object({
    q: str(220),
    options: z.array(z.union([z.string(), z.number()]).transform((s) => String(s).trim().replace(/^[A-Da-d][).]\s+/, "").slice(0, 120))).min(2),
    answer: z.union([z.string(), z.number()]),
    why: optStr(260),
  })
  .transform((x, ctx) => {
    const options = x.options.slice(0, 4);
    const answer = answerIndex(x.answer, options);
    if (answer < 0) {
      ctx.addIssue({ code: "custom", message: "answer must be one of the options" });
      return z.NEVER;
    }
    return { q: x.q, options, answer, why: x.why };
  });

export const QuizSchema = z.object({ questions: capped(QuestionSchema, 3) });

export const DiscussionSchema = z.object({
  prompt: str(240),
  turns: capped(z.object({ name: z.string().optional().nullable(), line: str(220) }), 3, 0).transform((t) =>
    t.map((x, i) => ({ name: /meera/i.test(x.name ?? "") ? "Meera" : /arjun/i.test(x.name ?? "") ? "Arjun" : i % 2 ? "Meera" : "Arjun", line: x.line })),
  ),
  kn: optStr(200),
});

export const SCENE_SCHEMAS = { slide: SlideSchema, whiteboard: WhiteboardSchema, quiz: QuizSchema, discussion: DiscussionSchema } as const;
export type Scene =
  | ({ type: "slide" } & z.output<typeof SlideSchema>)
  | ({ type: "whiteboard" } & z.output<typeof WhiteboardSchema>)
  | ({ type: "quiz" } & z.output<typeof QuizSchema>)
  | ({ type: "discussion" } & z.output<typeof DiscussionSchema>);

/** Server-side grading of a quiz attempt (the client grades with the same rule for instant feedback). */
export function gradeQuiz(questions: { answer: number }[], picks: (number | null)[]) {
  const correct = questions.reduce((n, q, i) => n + (picks[i] === q.answer ? 1 : 0), 0);
  return { correct, total: questions.length };
}

/* ---------- Debate ---------- */
export const DebateFeedbackSchema = z.object({
  summary: str(400),
  strengths: capped(str(160), 3, 0),
  phrases: capped(str(100), 4, 0),
  corrections: capped(
    z.object({ original: str(200), corrected: str(200), why: optStr(200), category: optStr(30) }),
    2,
    0,
  ),
});
export type DebateFeedback = z.output<typeof DebateFeedbackSchema>;
