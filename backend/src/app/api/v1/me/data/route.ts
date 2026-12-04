import { Types } from "mongoose";
import { route } from "@/lib/api";
import { destroySession } from "@/lib/auth";
import * as C from "@/lib/models/content";
import { User } from "@/lib/models/user";

const userOwned = [C.Attempt, C.LessonProgress, C.Activity, C.TutorSession, C.SpeakingSession, C.Translation, C.Writing, C.Vocab, C.Mistake, C.Feedback];

/** Export all personal learning data as JSON. */
export const GET = route({}, async ({ user }) => {
  const [tutor, speaking, translations, writing, vocab, progress] = await Promise.all([
    C.TutorSession.find({ userId: user._id }).lean(),
    C.SpeakingSession.find({ userId: user._id }).lean(),
    C.Translation.find({ userId: user._id }).lean(),
    C.Writing.find({ userId: user._id }).lean(),
    C.Vocab.find({ userId: user._id }).lean(),
    C.LessonProgress.find({ userId: user._id }).lean(),
  ]);
  return new Response(
    JSON.stringify({ profile: { name: user.name, level: user.level, goal: user.goal }, tutor, speaking, translations, writing, vocab, progress }, null, 2),
    { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="my-english-tutor-data.json"' } },
  );
});

/** Delete the account and all personal learning data. */
export const DELETE = route({}, async ({ user }) => {
  const id = user._id as Types.ObjectId;
  await Promise.all(userOwned.map((m) => (m as unknown as { deleteMany: (f: object) => Promise<unknown> }).deleteMany({ userId: id })));
  await User.deleteOne({ _id: id });
  await destroySession("student");
  return { ok: true };
});
