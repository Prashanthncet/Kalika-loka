import { HttpError, limitOrThrow, route } from "@/lib/api";
import { planNote } from "@/lib/ai/path";
import { StudyPlan } from "@/lib/models/path";
import { lastResult } from "@/lib/path/service";

/**
 * Optional: one short LLM call for a two-sentence personal note on the plan. If the model is slow or
 * down, the plan is unaffected and this returns { note: null }.
 */
export const POST = route({}, async ({ user }) => {
  limitOrThrow(`path-note:${user._id}`, 6, 60 * 60_000);
  const plan = await StudyPlan.findOne({ userId: user._id }).lean();
  if (!plan) throw new HttpError(404, "no_plan", "Make a study plan first.");
  if (plan.note) return { note: plan.note };
  const last = await lastResult(user._id);
  const skills = (last?.result.skills ?? []).filter((s) => s.answered).sort((a, b) => b.score - a.score);
  try {
    const note = await planNote({
      cefr: plan.cefr,
      goal: plan.goal,
      weeks: plan.weeks,
      dailyMinutes: plan.dailyMinutes,
      strongest: skills[0]?.skill,
      weakest: skills.at(-1)?.skill,
      kannada: user.supportLanguage === "kn",
    });
    await StudyPlan.updateOne({ _id: plan._id }, { $set: { note } });
    return { note };
  } catch {
    return { note: null };
  }
});
