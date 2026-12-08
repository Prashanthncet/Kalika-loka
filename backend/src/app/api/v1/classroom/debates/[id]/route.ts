import { HttpError, route } from "@/lib/api";
import { ClassroomDebate } from "@/lib/models/classroom";
import { oid } from "@/lib/services";

export const GET = route({}, async ({ user, params }) => {
  const d = await ClassroomDebate.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!d) throw new HttpError(404, "not_found", "Debate not found.");
  return { debate: { id: String(d._id), motion: d.motion, side: d.side, rounds: d.rounds, status: d.status, turns: d.turns, feedback: d.feedback ?? null } };
});

export const DELETE = route({}, async ({ user, params }) => {
  await ClassroomDebate.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
