import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { gradeQuiz, type Scene } from "@/lib/classroom/schema";
import { lessonFull } from "@/lib/classroom/service";
import { ClassroomLesson } from "@/lib/models/classroom";
import { logActivity, oid } from "@/lib/services";
import type { Id } from "@/lib/models/define";

async function load(userId: Id, id: string) {
  const l = await ClassroomLesson.findOne({ _id: oid(id), userId });
  if (!l) throw new HttpError(404, "not_found", "Lesson not found.");
  return l;
}

export const GET = route({}, async ({ user, params }) => {
  const l = await load(user._id, params.id);
  return { lesson: lessonFull(l.toObject()) };
});

const patch = z.object({
  scene: z.number().int().min(0).max(20).optional(),
  quiz: z.object({ scene: z.number().int().min(0).max(20), picks: z.array(z.number().int().min(-1).max(3).nullable()).max(5) }).optional(),
  finished: z.literal(true).optional(),
});

/** Progress: current scene, a quiz attempt (graded here with the stored answers), or "finished". */
export const PATCH = route({}, async ({ req, user, params }) => {
  const b = patch.parse(await req.json());
  const l = await load(user._id, params.id);
  let result: { correct: number; total: number } | undefined;
  if (b.scene !== undefined) {
    l.progress.scene = Math.min(b.scene, l.outline.length - 1);
    if (l.status === "ready") l.status = "in_progress";
  }
  if (b.quiz) {
    const s = l.scenes[b.quiz.scene] as Scene | null;
    if (!s || s.type !== "quiz") throw new HttpError(400, "not_quiz", "That scene is not a quiz.");
    result = gradeQuiz(s.questions, b.quiz.picks);
    l.progress.quiz = [...l.progress.quiz.filter((q) => q.scene !== b.quiz!.scene), { scene: b.quiz.scene, ...result }];
  }
  let firstFinish = false;
  if (b.finished && l.status !== "finished") {
    l.status = "finished";
    l.finishedAt = new Date();
    firstFinish = true;
  }
  await l.save();
  if (firstFinish) await logActivity(user._id, "classroom", `lesson:${l.title}`.slice(0, 120));
  return { ok: true, status: l.status, quiz: result };
});

export const DELETE = route({}, async ({ user, params }) => {
  const r = await ClassroomLesson.deleteOne({ _id: oid(params.id), userId: user._id });
  if (!r.deletedCount) throw new HttpError(404, "not_found", "Lesson not found.");
  return { ok: true };
});
