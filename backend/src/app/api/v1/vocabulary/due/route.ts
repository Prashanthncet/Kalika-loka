import { route } from "@/lib/api";
import { Vocab } from "@/lib/models/content";

/** Cards due now (oldest first, max 20 per session) and the total due count. */
export const GET = route({}, async ({ user }) => {
  const q = { userId: user._id, nextReviewAt: { $lte: new Date() } };
  const [due, count] = await Promise.all([Vocab.find(q).sort({ nextReviewAt: 1 }).limit(20).lean(), Vocab.countDocuments(q)]);
  return { count, items: due.map((v) => ({ id: String(v._id), word: v.word, meaning: v.meaning, kannada: v.kannada, example: v.example, mastery: v.mastery, reps: v.reps })) };
});
