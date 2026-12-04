import { route } from "@/lib/api";
import { Activity, Feedback, Lesson, Scenario } from "@/lib/models/content";
import { User } from "@/lib/models/user";

export const GET = route({ aud: "admin" }, async () => {
  const week = new Date(Date.now() - 7 * 86_400_000);
  const [students, onboarded, lessons, scenarios, activeIds, helpful, unhelpful, reports] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "student", onboardingComplete: true }),
    Lesson.countDocuments(),
    Scenario.countDocuments(),
    Activity.distinct("userId", { createdAt: { $gte: week } }),
    Feedback.countDocuments({ helpful: true }),
    Feedback.countDocuments({ helpful: false }),
    Feedback.countDocuments({ kind: "report" }),
  ]);
  return { students, onboarded, lessons, scenarios, activeThisWeek: activeIds.length, helpful, unhelpful, reports };
});
