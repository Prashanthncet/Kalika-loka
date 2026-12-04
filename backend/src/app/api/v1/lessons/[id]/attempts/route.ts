import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { gradeAnswer, updateMastery } from "@/lib/learning";
import { Attempt, Lesson, LessonProgress, Question } from "@/lib/models/content";
import { logActivity, oid } from "@/lib/services";

const body = z.object({ questionId: z.string(), answer: z.string().max(200) });

export const POST = route({}, async ({ req, user, params }) => {
  limitOrThrow(`att:${user._id}`, 120, 60_000);
  const { questionId, answer } = body.parse(await req.json());
  const lesson = await Lesson.findOne({ slug: params.id }).lean();
  if (!lesson) throw new HttpError(404, "not_found", "Lesson not found.");
  const q = await Question.findOne({ _id: oid(questionId), lessonId: lesson._id }).lean();
  if (!q) throw new HttpError(404, "not_found", "Question not found.");

  const correct = gradeAnswer(q.type, q.answer, answer);
  const prev = await LessonProgress.findOne({ userId: user._id, lessonId: lesson._id }).lean();
  const m = updateMastery(prev?.recent ?? [], correct);
  await Promise.all([
    Attempt.create({ userId: user._id, lessonId: lesson._id, questionId: q._id, answer, correct }),
    LessonProgress.updateOne(
      { userId: user._id, lessonId: lesson._id },
      { $inc: { answered: 1, correct: correct ? 1 : 0 }, $set: { recent: m.recent, mastered: m.mastered } },
      { upsert: true },
    ),
    logActivity(user._id, "lesson_question", lesson.slug),
  ]);

  // Wrong answer: teach, then offer a similar retry question (same lesson, different question).
  let retryQuestionId: string | null = null;
  if (!correct) {
    const other = await Question.find({ lessonId: lesson._id, _id: { $ne: q._id } }, { _id: 1 }).lean();
    if (other.length) retryQuestionId = String(other[Math.floor(Math.random() * other.length)]._id);
  }
  return {
    correct,
    correctAnswer: q.type === "fill" ? q.answer.split("|")[0] : q.answer,
    explanation: q.explanation,
    mastered: m.mastered,
    recent: m.recent,
    retryQuestionId,
    lessonRef: { slug: lesson.slug, title: lesson.title },
  };
});
