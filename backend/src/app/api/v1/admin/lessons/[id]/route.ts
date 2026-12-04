import { HttpError, route } from "@/lib/api";
import { Lesson, Question } from "@/lib/models/content";
import { oid } from "@/lib/services";
import { lessonInput } from "@/lib/validators";

export const GET = route({ aud: "admin" }, async ({ params }) => {
  const l = await Lesson.findById(oid(params.id)).lean();
  if (!l) throw new HttpError(404, "not_found", "Lesson not found.");
  const qs = await Question.find({ lessonId: l._id }).sort({ difficulty: 1, _id: 1 }).lean();
  return { lesson: { ...l, id: String(l._id) }, questions: qs.map((q) => ({ ...q, id: String(q._id) })) };
});

export const PUT = route({ aud: "admin" }, async ({ req, params }) => {
  const b = lessonInput.parse(await req.json());
  const r = await Lesson.updateOne({ _id: oid(params.id) }, { ...b, $inc: { version: 1 } });
  if (!r.matchedCount) throw new HttpError(404, "not_found", "Lesson not found.");
  return { ok: true };
});

export const DELETE = route({ aud: "admin" }, async ({ params }) => {
  const id = oid(params.id);
  await Promise.all([Question.deleteMany({ lessonId: id }), Lesson.deleteOne({ _id: id })]);
  return { ok: true };
});
