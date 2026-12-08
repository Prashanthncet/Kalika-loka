import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { Vocab } from "@/lib/models/content";
import { logActivity } from "@/lib/services";

const add = z.object({
  word: z.string().trim().min(1).max(60),
  meaning: z.string().trim().max(300).default(""),
  kannada: z.string().trim().max(100).default(""),
  example: z.string().trim().max(300).default(""),
});

const view = (v: { _id: unknown; word: string; meaning?: string | null; kannada?: string | null; example?: string | null; nextReviewAt: Date; mastery: number }) => ({
  id: String(v._id),
  word: v.word,
  meaning: v.meaning,
  kannada: v.kannada,
  example: v.example,
  nextReviewAt: v.nextReviewAt,
  mastery: v.mastery,
});

export const GET = route({}, async ({ user }) => {
  const [items, dueCount] = await Promise.all([
    Vocab.find({ userId: user._id }).sort({ createdAt: -1 }).limit(300).lean(),
    Vocab.countDocuments({ userId: user._id, nextReviewAt: { $lte: new Date() } }),
  ]);
  return { items: items.map(view), dueCount };
});

export const POST = route({}, async ({ req, user }) => {
  const b = add.parse(await req.json());
  try {
    const v = await Vocab.create({ ...b, userId: user._id, word: b.word.toLowerCase() });
    await logActivity(user._id, "vocabulary", "add");
    return new Response(JSON.stringify(view(v)), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "exists", "Already in your word list.");
    throw e;
  }
});
