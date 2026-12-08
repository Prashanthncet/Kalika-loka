import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { Mistake } from "@/lib/models/content";
import { logActivity, oid } from "@/lib/services";
import { gradeCorrection, nextSchedule } from "@/lib/talk/review";

/** Grade one review answer (forgiving comparison, no model) and move the item along the 1/3/7/14/30-day ladder. */
export const POST = route({}, async ({ req, user, params }) => {
  limitOrThrow(`mreview:${user._id}`, 60, 60_000);
  const { answer } = z.object({ answer: z.string().max(500) }).parse(await req.json());
  const m = await Mistake.findOne({ _id: oid(params.id), userId: user._id });
  if (!m) throw new HttpError(404, "not_found", "Mistake not found.");
  if (m.mastered) throw new HttpError(409, "mastered", "This one is already mastered.");
  const grade = gradeCorrection(m.corrected ?? "", answer, m.original ?? "");
  const next = nextSchedule(m.stage ?? 0, grade.passed);
  m.stage = next.stage;
  m.nextReviewAt = next.nextReviewAt;
  m.mastered = next.mastered;
  m.lapses = (m.lapses ?? 0) + next.lapse;
  m.lastReviewedAt = new Date();
  await m.save();
  // Activity is secondary: never lose a graded review because logging failed.
  await logActivity(user._id, "mistake_review", `${grade.passed ? "pass" : "miss"}:${m.category}`).catch((e: Error) => console.error("[activity]", e.message));
  return {
    grade,
    expected: m.corrected ?? "",
    explanation: m.explanation ?? "",
    mistake: { id: String(m._id), stage: m.stage, nextReviewAt: m.nextReviewAt, mastered: m.mastered, lapses: m.lapses },
  };
});
