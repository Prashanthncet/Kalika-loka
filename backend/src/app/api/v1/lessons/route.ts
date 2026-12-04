import { route } from "@/lib/api";
import { Lesson, LessonProgress } from "@/lib/models/content";

export const GET = route({}, async ({ user, url }) => {
  const level = url.searchParams.get("level");
  const filter: Record<string, unknown> = { published: true };
  if (level) filter.level = level;
  const [lessons, progress] = await Promise.all([
    Lesson.find(filter, { explanation: 0, examples: 0 }).sort({ order: 1 }).lean(),
    LessonProgress.find({ userId: user._id }).lean(),
  ]);
  const byLesson = new Map(progress.map((p) => [String(p.lessonId), p]));
  return {
    lessons: lessons.map((l) => {
      const p = byLesson.get(String(l._id));
      return {
        id: String(l._id),
        slug: l.slug,
        title: l.title,
        level: l.level,
        topic: l.topic,
        minutes: l.estimatedMinutes,
        answered: p?.answered ?? 0,
        correct: p?.correct ?? 0,
        mastered: p?.mastered ?? false,
      };
    }),
  };
});
