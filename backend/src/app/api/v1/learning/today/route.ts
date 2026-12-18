import { route } from "@/lib/api";
import { badges, EST_MINUTES, levelInfo, streak, utcDay, xpTotal } from "@/lib/learning";
import { Activity, Lesson, LessonProgress, Vocab } from "@/lib/models/content";

export const GET = route({}, async ({ user }) => {
  const since = new Date(Date.now() - 60 * 86_400_000);
  const acts = await Activity.find({ userId: user._id, createdAt: { $gte: since } }, { type: 1, day: 1 }).lean();
  const today = utcDay();
  const todayActs = acts.filter((a) => a.day === today);
  const weekStart = utcDay(new Date(Date.now() - 6 * 86_400_000));
  const est = (list: typeof acts) => Math.round(list.reduce((s, a) => s + (EST_MINUTES[a.type] ?? 1), 0));

  const mastered = (await LessonProgress.find({ userId: user._id, mastered: true }, { lessonId: 1 }).lean()).map((p) => p.lessonId);
  const lessons = await Lesson.find({ published: true, _id: { $nin: mastered } }).sort({ order: 1 }).lean();
  const next = lessons.find((l) => l.level === user.level) ?? lessons[0] ?? null;
  const vocabDue = await Vocab.countDocuments({ userId: user._id, nextReviewAt: { $lte: new Date() } });

  const grouped = await Activity.aggregate<{ _id: string; n: number }>([{ $match: { userId: user._id } }, { $group: { _id: "$type", n: { $sum: 1 } } }]);
  const counts = Object.fromEntries(grouped.map((g) => [g._id, g.n]));
  const days = streak([...new Set(acts.map((a) => a.day))]);
  const xp = xpTotal(counts, mastered.length);

  return {
    name: user.name,
    supportLanguage: user.supportLanguage,
    streak: days,
    ...levelInfo(xp),
    badges: badges(counts, mastered.length, days),
    masteredLessons: mastered.length,
    dailyTargetMinutes: user.dailyTargetMinutes,
    estMinutesToday: est(todayActs),
    activitiesToday: todayActs.length,
    activitiesThisWeek: acts.filter((a) => a.day >= weekStart).length,
    recommendedLesson: next && { slug: next.slug, title: next.title, topic: next.topic, level: next.level, minutes: next.estimatedMinutes },
    vocabDue,
  };
});
