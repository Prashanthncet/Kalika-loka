import { route } from "@/lib/api";
import { TutorSession } from "@/lib/models/content";

export const GET = route({}, async ({ user }) => {
  const s = await TutorSession.find({ userId: user._id }, { title: 1, mode: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(30).lean();
  return { sessions: s.map((x) => ({ id: String(x._id), title: x.title, mode: x.mode, updatedAt: x.updatedAt })) };
});
