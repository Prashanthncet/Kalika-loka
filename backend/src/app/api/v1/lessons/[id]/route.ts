import { HttpError, route } from "@/lib/api";
import { Lesson, LessonProgress, Question } from "@/lib/models/content";

/** Lesson by slug, with questions (answers/explanations are NOT sent until an attempt is made). */
export const GET = route({}, async ({ user, params }) => {
  const l = await Lesson.findOne({ slug: params.id, published: true }).lean();
  if (!l) throw new HttpError(404, "not_found", "Lesson not found.");
  const [qs, p] = await Promise.all([Question.find({ lessonId: l._id }).sort({ difficulty: 1, _id: 1 }).lean(), LessonProgress.findOne({ userId: user._id, lessonId: l._id }).lean()]);
  return {
    lesson: {
      id: String(l._id),
      slug: l.slug,
      title: l.title,
      level: l.level,
      topic: l.topic,
      explanation: l.explanation,
      examples: l.examples,
      kannadaHint: user.supportLanguage === "kn" ? l.kannadaHint : "",
      minutes: l.estimatedMinutes,
    },
    questions: qs.map((q) => ({ id: String(q._id), type: q.type, prompt: q.prompt, options: q.options, difficulty: q.difficulty })),
    progress: { answered: p?.answered ?? 0, correct: p?.correct ?? 0, mastered: p?.mastered ?? false, recent: p?.recent ?? [] },
  };
});
