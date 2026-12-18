import { z } from "zod";
import { outlineMessages } from "@/lib/ai/classroom";
import { limitOrThrow, route } from "@/lib/api";
import { normalizeOutline, OutlineSchema, SCENE_PLAN } from "@/lib/classroom/schema";
import { lessonCard } from "@/lib/classroom/service";
import { ClassroomLesson } from "@/lib/models/classroom";
import { LEVELS } from "@/lib/models/user";
import { streamJson } from "@/lib/providers/stream";
import { requireFlag } from "@/lib/services";

/** The student's generated lessons, newest first. */
export const GET = route({}, async ({ user }) => {
  const rows = await ClassroomLesson.find({ userId: user._id }, { sourceText: 0, scenes: 0 }).sort({ updatedAt: -1 }).limit(40).lean();
  // `scenes` is excluded for size; count ready scenes separately.
  const counts = await ClassroomLesson.aggregate<{ _id: unknown; ready: number }>([
    { $match: { userId: user._id } },
    { $project: { ready: { $size: { $filter: { input: { $ifNull: ["$scenes", []] }, cond: { $ne: ["$$this", null] } } } } } },
  ]);
  const ready = new Map(counts.map((c) => [String(c._id), c.ready]));
  return { lessons: rows.map((r) => ({ ...lessonCard({ ...r, scenes: [] }), ready: ready.get(String(r._id)) ?? 0 })) };
});

const body = z.object({
  topic: z.string().trim().min(2).max(160),
  level: z.enum(LEVELS).optional(),
  length: z.enum(["short", "normal"]).default("short"),
  source: z.object({ id: z.string().max(64).optional(), title: z.string().trim().max(160).default(""), text: z.string().trim().min(20).max(20000) }).optional(),
});

/** Generate the outline (one small streamed LLM call); scenes are generated later, one by one. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("classroom");
  limitOrThrow(`classroom:outline:${user._id}`, 6, 10 * 60_000);
  const b = body.parse(await req.json());
  const level = b.level ?? user.level ?? "beginner";
  const types = SCENE_PLAN[b.length];
  const sourceText = b.source?.text.slice(0, 4000);
  return streamJson(
    OutlineSchema,
    outlineMessages({ topic: b.topic, level, types, source: sourceText, sourceTitle: b.source?.title }),
    "classroom:outline",
    async (o) => {
      const n = normalizeOutline(o, b.length, b.topic);
      const doc = await ClassroomLesson.create({
        userId: user._id,
        topic: b.topic,
        level,
        length: b.length,
        sourceDocId: b.source?.id,
        sourceTitle: b.source?.title || undefined,
        sourceText,
        title: n.title,
        outline: n.scenes,
        scenes: n.scenes.map(() => null),
      });
      return { id: String(doc._id), outline: n.scenes, title: n.title };
    },
    { maxTokens: 1024, temperature: 0.5 }, // Gemini counts hidden thinking against max_tokens
  );
});
