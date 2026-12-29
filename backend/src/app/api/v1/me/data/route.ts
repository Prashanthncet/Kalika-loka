import { Types } from "mongoose";
import { route } from "@/lib/api";
import { destroySession } from "@/lib/auth";
import * as C from "@/lib/models/content";
import { User } from "@/lib/models/user";
import { PlacementTest, StudyPlan } from "@/lib/models/path";
import { TalkSession, TutorMemory } from "@/lib/models/talk";
import { LibraryChunk, LibraryDoc, LibraryNote } from "@/lib/models/library";
import { ClassroomDebate, ClassroomLesson } from "@/lib/models/classroom";
import { featureModels } from "@/lib/models/registry";

/** Every collection that holds a learner's personal data (export + delete must cover all of them). */
const userOwned = [
  C.Attempt,
  C.LessonProgress,
  C.Activity,
  C.TutorSession,
  C.SpeakingSession,
  C.Translation,
  C.Writing,
  C.Vocab,
  C.Mistake,
  C.Feedback,
  PlacementTest,
  StudyPlan,
  TalkSession,
  TutorMemory,
  LibraryDoc,
  LibraryChunk,
  LibraryNote,
  ClassroomLesson,
  ClassroomDebate,
  ...featureModels,
];

/** Export all personal learning data as JSON. */
export const GET = route({}, async ({ user }) => {
  type Finder = { modelName: string; find: (f: object, p?: object) => { lean: () => Promise<unknown[]> } };
  const data: Record<string, unknown[]> = {};
  await Promise.all(
    userOwned.map(async (m) => {
      const model = m as unknown as Finder;
      // embeddings are large and not personal content: export chunk text without vectors
      data[model.modelName] = await model.find({ userId: user._id }, model.modelName === "LibraryChunk" ? { vector: 0 } : undefined).lean();
    }),
  );
  return new Response(
    JSON.stringify({ profile: { name: user.name, level: user.level, goal: user.goal, supportLanguage: user.supportLanguage }, ...data }, null, 2),
    { headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="my-akshara-loka-data.json"' } },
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
