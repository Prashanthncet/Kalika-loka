import { HttpError, route } from "@/lib/api";
import { TalkSession } from "@/lib/models/talk";
import { oid } from "@/lib/services";

export const GET = route({}, async ({ user, params }) => {
  const s = await TalkSession.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  return { id: String(s._id), topic: s.topic, topicLabel: s.topicLabel, length: s.length, turns: s.turns, report: s.report ?? null, ended: s.ended, createdAt: s.createdAt };
});
