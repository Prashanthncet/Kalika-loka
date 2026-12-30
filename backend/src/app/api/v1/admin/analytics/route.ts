import { route } from "@/lib/api";
import { Activity, Feedback, Lesson, Mistake, ProviderUsage, Scenario, SpeakingSession, Translation, TutorSession, Word, Writing } from "@/lib/models/content";
import { User } from "@/lib/models/user";

const DAYS = 30;

/** The last n UTC days as YYYY-MM-DD, oldest first. */
function lastDays(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i--) out.push(new Date(d.getTime() - i * 86_400_000).toISOString().slice(0, 10));
  return out;
}

type Count = { _id: string | null; count: number };
const toMap = (rows: Count[]) => Object.fromEntries(rows.map((r) => [r._id ?? "", r.count]));

const LEVELS = ["beginner", "elementary", "intermediate", "advanced"];
const GOALS = ["college", "interview", "placement", "daily_conversation", "presentations"];
const LANGS = ["kn", "te", "hi", "en"];

/** Everything the admin Insights page charts: KPIs, time series and breakdowns across the whole installation. */
export const GET = route({ aud: "admin" }, async () => {
  const now = Date.now();
  const day0 = new Date();
  day0.setUTCHours(0, 0, 0, 0);
  const today = day0.toISOString().slice(0, 10);
  const week = new Date(now - 7 * 86_400_000);
  const month = new Date(now - 30 * 86_400_000);
  const days = lastDays(DAYS);
  const since = days[0];

  const [
    students,
    guests,
    onboarded,
    activeTodayIds,
    activeWeekIds,
    activeMonthIds,
    totalActivities,
    lessons,
    scenarios,
    words,
    tutorSessions,
    speakingSessions,
    translations,
    writings,
    mistakesOpen,
    mistakesMastered,
    byDayRaw,
    byTypeRaw,
    newByDayRaw,
    byLevelRaw,
    byGoalRaw,
    byLangRaw,
    helpful,
    unhelpful,
    reports,
    mistakesByCatRaw,
    providerRaw,
    lessonsByLevelRaw,
    scenariosByCatRaw,
  ] = await Promise.all([
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "student", guest: true }),
    User.countDocuments({ role: "student", onboardingComplete: true }),
    Activity.distinct("userId", { day: today }),
    Activity.distinct("userId", { createdAt: { $gte: week } }),
    Activity.distinct("userId", { createdAt: { $gte: month } }),
    Activity.countDocuments({}),
    Lesson.countDocuments(),
    Scenario.countDocuments(),
    Word.countDocuments(),
    TutorSession.countDocuments(),
    SpeakingSession.countDocuments(),
    Translation.countDocuments(),
    Writing.countDocuments(),
    Mistake.countDocuments({ mastered: false }),
    Mistake.countDocuments({ mastered: true }),
    Activity.aggregate<Count>([{ $match: { day: { $gte: since } } }, { $group: { _id: "$day", count: { $sum: 1 } } }]),
    Activity.aggregate<Count>([{ $group: { _id: "$type", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    User.aggregate<Count>([{ $match: { role: "student", createdAt: { $gte: new Date(since + "T00:00:00Z") } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } }]),
    User.aggregate<Count>([{ $match: { role: "student" } }, { $group: { _id: "$level", count: { $sum: 1 } } }]),
    User.aggregate<Count>([{ $match: { role: "student" } }, { $group: { _id: "$goal", count: { $sum: 1 } } }]),
    User.aggregate<Count>([{ $match: { role: "student" } }, { $group: { _id: "$supportLanguage", count: { $sum: 1 } } }]),
    Feedback.countDocuments({ helpful: true }),
    Feedback.countDocuments({ helpful: false }),
    Feedback.countDocuments({ kind: "report" }),
    Mistake.aggregate<Count>([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 8 }]),
    ProviderUsage.aggregate<{ _id: string; calls: number; errors: number; avgLatency: number }>([
      { $group: { _id: "$provider", calls: { $sum: 1 }, errors: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } }, avgLatency: { $avg: "$latencyMs" } } },
      { $sort: { calls: -1 } },
    ]),
    Lesson.aggregate<Count>([{ $group: { _id: "$level", count: { $sum: 1 } } }]),
    Scenario.aggregate<Count>([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);

  const byDay = toMap(byDayRaw);
  const newByDay = toMap(newByDayRaw);
  const level = toMap(byLevelRaw);
  const goal = toMap(byGoalRaw);
  const lang = toMap(byLangRaw);
  const lessonLevel = toMap(lessonsByLevelRaw);

  return {
    kpi: {
      students,
      guests,
      onboarded,
      onboardRate: students ? Math.round((onboarded / students) * 100) : 0,
      activeToday: activeTodayIds.length,
      activeWeek: activeWeekIds.length,
      activeMonth: activeMonthIds.length,
      totalActivities,
      lessons,
      scenarios,
      words,
      tutorSessions,
      speakingSessions,
      translations,
      writings,
      mistakesOpen,
      mistakesMastered,
    },
    activityByDay: days.map((d) => ({ day: d, count: byDay[d] ?? 0 })),
    newStudentsByDay: days.map((d) => ({ day: d, count: newByDay[d] ?? 0 })),
    activityByType: byTypeRaw.map((r) => ({ type: r._id ?? "other", count: r.count })),
    studentsByLevel: LEVELS.map((l) => ({ level: l, count: level[l] ?? 0 })),
    studentsByGoal: GOALS.map((g) => ({ goal: g, count: goal[g] ?? 0 })),
    studentsByLanguage: LANGS.map((l) => ({ lang: l, count: lang[l] ?? 0 })).filter((x) => x.count > 0),
    feedback: { helpful, unhelpful, reports },
    mistakesByCategory: mistakesByCatRaw.map((r) => ({ category: r._id ?? "other", count: r.count })),
    providerHealth: providerRaw.map((r) => ({ provider: r._id, calls: r.calls, errors: r.errors, errRate: r.calls ? Math.round((r.errors / r.calls) * 100) : 0, avgLatency: Math.round(r.avgLatency || 0) })),
    lessonsByLevel: LEVELS.map((l) => ({ level: l, count: lessonLevel[l] ?? 0 })),
    scenariosByCategory: scenariosByCatRaw.map((r) => ({ category: r._id ?? "other", count: r.count })),
    generatedAt: new Date().toISOString(),
  };
});
