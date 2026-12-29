import { z } from "zod";
import { teacherMaxTokens, teacherMessages } from "@/lib/ai/classroom";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import type { Scene } from "@/lib/classroom/schema";
import { sceneSummary } from "@/lib/classroom/service";
import { ClassroomLesson } from "@/lib/models/classroom";
import { streamText } from "@/lib/providers/stream";
import { oid, requireFlag } from "@/lib/services";

const body = z.object({
  scene: z.number().int().min(0).max(20),
  mode: z.enum(["ask", "discuss"]).default("ask"),
  text: z.string().trim().min(1).max(600),
  explainIn: z.boolean().optional(),
  /** Explain in this language (Kannada or Telugu) instead of the one saved in the profile. */
  language: z.enum(["kn", "te"]).optional(),
});

/** "Raise hand" question, or the student's answer at a discussion scene: Ms. Kavya replies (streamed). */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("classroom");
  limitOrThrow(`classroom:ask:${user._id}`, 15, 5 * 60_000);
  const b = body.parse(await req.json());
  const l = await ClassroomLesson.findOne({ _id: oid(params.id), userId: user._id }, { title: 1, level: 1, outline: 1, scenes: 1 }).lean();
  if (!l) throw new HttpError(404, "not_found", "Lesson not found.");
  const summary = sceneSummary(l.scenes?.[b.scene] as Scene | null, l.outline[b.scene]?.title ?? l.title);
  return streamText(
    teacherMessages({ mode: b.mode, lessonTitle: l.title, sceneSummary: summary, text: b.text, learner: { level: l.level, supportLanguage: b.language ?? user.supportLanguage }, explainIn: b.mode === "ask" && b.explainIn === true }),
    `classroom:${b.mode}`,
    undefined,
    { maxTokens: teacherMaxTokens(b.mode === "ask" && b.explainIn === true), temperature: 0.4, reasoningEffort: "minimal" },
  );
});
