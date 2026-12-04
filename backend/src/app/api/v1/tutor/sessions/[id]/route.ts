import { HttpError, route } from "@/lib/api";
import { TutorSession } from "@/lib/models/content";
import { oid } from "@/lib/services";

export const GET = route({}, async ({ user, params }) => {
  const s = await TutorSession.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  return { id: String(s._id), mode: s.mode, title: s.title, turns: s.turns };
});

export const DELETE = route({}, async ({ user, params }) => {
  await TutorSession.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
