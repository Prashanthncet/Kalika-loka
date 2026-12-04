import { HttpError, route } from "@/lib/api";
import { Lesson, Question } from "@/lib/models/content";
import { oid } from "@/lib/services";
import { questionInput } from "@/lib/validators";

export const POST = route({ aud: "admin" }, async ({ req, params }) => {
  const b = questionInput.parse(await req.json());
  if (!(await Lesson.exists({ _id: oid(params.id) }))) throw new HttpError(404, "not_found", "Lesson not found.");
  const q = await Question.create({ ...b, lessonId: oid(params.id) });
  return new Response(JSON.stringify({ id: String(q._id) }), { status: 201, headers: { "Content-Type": "application/json" } });
});
