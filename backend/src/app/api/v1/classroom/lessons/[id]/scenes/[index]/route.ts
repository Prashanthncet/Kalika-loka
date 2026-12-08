import { sceneMaxTokens, sceneMessages } from "@/lib/ai/classroom";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { SCENE_SCHEMAS, type Scene } from "@/lib/classroom/schema";
import { cachedStream } from "@/lib/classroom/service";
import { ClassroomLesson } from "@/lib/models/classroom";
import { streamJson } from "@/lib/providers/stream";
import { oid, requireFlag } from "@/lib/services";
import type { z } from "zod";

/** Generate one scene (streamed) the first time the student reaches it; later calls return the cached scene. */
export const POST = route({}, async ({ user, params }) => {
  const l = await ClassroomLesson.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!l) throw new HttpError(404, "not_found", "Lesson not found.");
  const index = Number(params.index);
  const scene = Number.isInteger(index) ? l.outline[index] : undefined;
  if (!scene) throw new HttpError(404, "not_found", "Scene not found.");
  const cached = l.scenes?.[index] as Scene | null | undefined;
  if (cached) return cachedStream(cached);

  await requireFlag("classroom");
  limitOrThrow(`classroom:scene:${user._id}`, 20, 10 * 60_000);
  const schema = SCENE_SCHEMAS[scene.type] as unknown as z.ZodType<Record<string, unknown>>;
  return streamJson(
    schema,
    sceneMessages({ lessonTitle: l.title, topic: l.topic, scene, index, total: l.outline.length, outline: l.outline, learner: { level: l.level, supportLanguage: user.supportLanguage }, source: l.sourceText }),
    `classroom:scene:${scene.type}`,
    async (data) => {
      const full = { ...data, type: scene.type };
      await ClassroomLesson.updateOne({ _id: l._id, userId: user._id }, { $set: { [`scenes.${index}`]: full } });
      return { type: scene.type };
    },
    { maxTokens: sceneMaxTokens(scene.type), temperature: 0.5 },
  );
});
