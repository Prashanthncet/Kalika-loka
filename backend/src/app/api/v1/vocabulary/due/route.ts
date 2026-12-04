import { route } from "@/lib/api";
import { Vocab } from "@/lib/models/content";

export const GET = route({}, async ({ user }) => {
  const due = await Vocab.find({ userId: user._id, nextReviewAt: { $lte: new Date() } }).sort({ nextReviewAt: 1 }).limit(20).lean();
  return { items: due.map((v) => ({ id: String(v._id), word: v.word, meaning: v.meaning, kannada: v.kannada, example: v.example })) };
});
