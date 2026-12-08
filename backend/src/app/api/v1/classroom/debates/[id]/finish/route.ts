import { debateFeedbackMessages } from "@/lib/ai/classroom";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { DebateFeedbackSchema } from "@/lib/classroom/schema";
import { cachedStream } from "@/lib/classroom/service";
import { ClassroomDebate } from "@/lib/models/classroom";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";

/** Moderator's feedback on the student's English: phrases to use, 1-2 corrections saved to "My mistakes". */
export const POST = route({}, async ({ user, params }) => {
  const d = await ClassroomDebate.findOne({ _id: oid(params.id), userId: user._id });
  if (!d) throw new HttpError(404, "not_found", "Debate not found.");
  if (d.feedback) return cachedStream(d.feedback);
  const lines = d.turns.filter((t) => t.speaker === "student").map((t) => t.text);
  if (!lines.length) throw new HttpError(409, "no_speech", "Say at least one argument first.");
  await requireFlag("classroom");
  limitOrThrow(`classroom:finish:${user._id}`, 6, 10 * 60_000);
  return streamJson(
    DebateFeedbackSchema,
    debateFeedbackMessages({ motion: d.motion, studentSide: d.side, studentLines: lines, level: user.level ?? "beginner", supportLanguage: user.supportLanguage }),
    "classroom:debate-feedback",
    async (fb) => {
      // keep only corrections that quote something the student actually wrote
      const all = lines.join(" ").toLowerCase();
      const corrections = fb.corrections.filter((c) => c.original.toLowerCase() !== c.corrected.toLowerCase() && all.includes(c.original.toLowerCase().replace(/[.!?]$/, "")));
      const feedback = { ...fb, corrections };
      d.feedback = feedback;
      d.status = "finished";
      await d.save();
      await Promise.all([
        recordMistakes(
          user._id,
          corrections.map((c) => ({ category: c.category || "grammar", span: c.original, replacement: c.corrected, explanation_simple: c.why || "A more correct way to say it.", example: c.corrected })),
          "classroom",
        ),
        logActivity(user._id, "classroom", `debate:${d.motion}`.slice(0, 120)),
      ]);
      return { corrections };
    },
    { maxTokens: 420, temperature: 0.3 },
  );
});
