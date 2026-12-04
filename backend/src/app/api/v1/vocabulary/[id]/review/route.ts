import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { nextReview } from "@/lib/learning";
import { Vocab } from "@/lib/models/content";
import { logActivity, oid } from "@/lib/services";

export const POST = route({}, async ({ req, user, params }) => {
  const { quality } = z.object({ quality: z.union([z.literal(0), z.literal(3), z.literal(4), z.literal(5)]) }).parse(await req.json());
  const v = await Vocab.findOne({ _id: oid(params.id), userId: user._id });
  if (!v) throw new HttpError(404, "not_found", "Word not found.");
  Object.assign(v, nextReview({ ease: v.ease, intervalDays: v.intervalDays, reps: v.reps }, quality));
  await v.save();
  await logActivity(user._id, "vocabulary", "review");
  return { nextReviewAt: v.nextReviewAt, intervalDays: v.intervalDays, mastery: v.mastery };
});
