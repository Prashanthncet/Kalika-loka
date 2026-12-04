import { route } from "@/lib/api";
import { EST_MINUTES, utcDay } from "@/lib/learning";
import { Activity, Attempt, Lesson, LessonProgress, Mistake, Vocab } from "@/lib/models/content";

/** Skill evidence per skill (counts, not a single "English score") + weekly summary + recurring mistakes. */
export const GET = route({}, async ({ user }) => {
  const since = new Date(Date.now() - 28 * 86_400_000);
  const [acts, mistakes, progress, lessonCount, vocabTotal, vocabMastered, grammarAttempts] = await Promise.all([
    Activity.find({ userId: user._id, createdAt: { $gte: since } }, { type: 1, day: 1 }).lean(),
    Mistake.aggregate([{ $match: { userId: user._id, createdAt: { $gte: since } } }, { $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }]),
    LessonProgress.find({ userId: user._id }).lean(),
    Lesson.countDocuments({ published: true }),
    Vocab.countDocuments({ userId: user._id }),
    Vocab.countDocuments({ userId: user._id, mastery: { $gte: 4 } }),
    Attempt.find({ userId: user._id, createdAt: { $gte: since } }, { correct: 1 }).lean(),
  ]);

  const days: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = utcDay(new Date(Date.now() - i * 86_400_000));
    days.push({ day: d, count: acts.filter((a) => a.day === d).length });
  }
  const week = acts.filter((a) => a.day >= days[0].day);
  const count = (t: string) => acts.filter((a) => a.type === t).length;
  const correct = grammarAttempts.filter((a) => a.correct).length;

  return {
    weekly: {
      days,
      activities: week.length,
      estMinutes: Math.round(week.reduce((s, a) => s + (EST_MINUTES[a.type] ?? 1), 0)),
    },
    skills: {
      grammar: { lessonsMastered: progress.filter((p) => p.mastered).length, lessonsTotal: lessonCount, recentAccuracy: grammarAttempts.length ? Math.round((correct / grammarAttempts.length) * 100) : null, answers: grammarAttempts.length },
      speaking: { sessions: count("speaking") },
      writing: { submissions: count("writing") },
      vocabulary: { saved: vocabTotal, wellKnown: vocabMastered },
      translation: { translations: count("translate") },
      pronunciation: { practices: count("pronunciation") },
    },
    repeatedMistakes: mistakes.map((m) => ({ category: m._id as string, count: m.count as number })),
    note: "Counts show practice evidence, not an official English score. Minutes are estimates.",
  };
});
