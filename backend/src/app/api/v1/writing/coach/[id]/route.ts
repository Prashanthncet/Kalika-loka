import { HttpError, route } from "@/lib/api";
import { sessionView } from "@/lib/ai/writing";
import { WritingCoachSession } from "@/lib/models/games";
import { oid } from "@/lib/services";

export const GET = route({}, async ({ user, params }) => {
  const s = await WritingCoachSession.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  return sessionView(s);
});

export const DELETE = route({}, async ({ user, params }) => {
  await WritingCoachSession.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
