import { z } from "zod";
import { route } from "@/lib/api";
import { sessionView, TASKS } from "@/lib/ai/writing";
import { COACH_TASKS, WritingCoachSession } from "@/lib/models/games";
import { requireFlag } from "@/lib/services";

/** Coach sessions, newest first, plus the task list. */
export const GET = route({}, async ({ user }) => {
  const rows = await WritingCoachSession.find({ userId: user._id }, { task: 1, topic: 1, stage: 1, drafts: { $slice: -1 }, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(12).lean();
  return {
    tasks: COACH_TASKS.map((t) => ({ id: t, title: TASKS[t].title, brief: TASKS[t].brief, target: TASKS[t].target })),
    sessions: rows.map((r) => ({ id: String(r._id), task: r.task, taskTitle: TASKS[r.task].title, topic: r.topic ?? "", stage: r.stage, words: r.drafts?.[0]?.words ?? 0, updatedAt: r.updatedAt })),
  };
});

/** Start a session: the coach opens with a guiding question (static, instant; no model call). */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("writing");
  const b = z.object({ task: z.enum(COACH_TASKS), topic: z.string().trim().max(200).default("") }).parse(await req.json());
  const t = TASKS[b.task];
  const s = await WritingCoachSession.create({
    userId: user._id,
    task: b.task,
    topic: b.topic,
    stage: "blank",
    drafts: [],
    turns: [{ role: "assistant", data: { focus: "Getting started", step: t.starter, question: t.opening, note: null, praise: "", stage: "blank" } }],
  });
  return new Response(JSON.stringify(sessionView(s.toObject())), { status: 201, headers: { "Content-Type": "application/json" } });
});
