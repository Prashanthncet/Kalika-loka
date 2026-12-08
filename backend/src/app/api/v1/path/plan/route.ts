import { z } from "zod";
import { route } from "@/lib/api";
import { StudyPlan } from "@/lib/models/path";
import { CEFR, type Cefr } from "@/lib/path/bank";
import { buildPlan, GOALS } from "@/lib/path/plan";
import { lastResult, lessonsWithProgress } from "@/lib/path/service";

const LEVEL_TO_CEFR: Record<string, Cefr> = { beginner: "A1", elementary: "A2", intermediate: "B1", advanced: "B2" };

const body = z.object({
  weeks: z.union([z.literal(4), z.literal(8), z.literal(12)]),
  dailyMinutes: z.number().int().min(5).max(120),
  goal: z.enum(GOALS).optional(),
});

/** Build (or rebuild) the study plan from the last placement result, or the profile level if there is none. */
export const POST = route({}, async ({ req, user }) => {
  const { weeks, dailyMinutes, goal: g } = body.parse(await req.json());
  const goal = g ?? ((GOALS as readonly string[]).includes(user.goal ?? "") ? (user.goal as (typeof GOALS)[number]) : "college");
  const [last, lessons] = await Promise.all([lastResult(user._id), lessonsWithProgress(user._id)]);
  const cefr: Cefr = last?.result.cefr && CEFR.includes(last.result.cefr) ? last.result.cefr : (LEVEL_TO_CEFR[user.level ?? "beginner"] ?? "A1");
  const skillScores = Object.fromEntries((last?.result.skills ?? []).filter((s) => s.answered).map((s) => [s.skill, s.score]));
  const plan = buildPlan({ cefr, skillScores, goal, weeks, dailyMinutes, lessons });
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  await StudyPlan.findOneAndUpdate(
    { userId: user._id },
    { $set: { cefr, goal, weeks, dailyMinutes, startDate: start, plan, doneTaskIds: [], note: null } },
    { upsert: true },
  );
  return { ok: true, weeks: plan.length };
});

export const DELETE = route({}, async ({ user }) => {
  await StudyPlan.deleteOne({ userId: user._id });
  return { ok: true };
});
