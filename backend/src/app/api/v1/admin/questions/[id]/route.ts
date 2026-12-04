import { HttpError, route } from "@/lib/api";
import { Question } from "@/lib/models/content";
import { oid } from "@/lib/services";
import { questionInput } from "@/lib/validators";

export const PUT = route({ aud: "admin" }, async ({ req, params }) => {
  const b = questionInput.parse(await req.json());
  const r = await Question.updateOne({ _id: oid(params.id) }, b);
  if (!r.matchedCount) throw new HttpError(404, "not_found", "Question not found.");
  return { ok: true };
});

export const DELETE = route({ aud: "admin" }, async ({ params }) => {
  await Question.deleteOne({ _id: oid(params.id) });
  return { ok: true };
});
