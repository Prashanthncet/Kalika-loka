import { HttpError, route } from "@/lib/api";
import { Lesson, Question } from "@/lib/models/content";
import { lessonInput } from "@/lib/validators";

export const GET = route({ aud: "admin" }, async () => {
  const [lessons, counts] = await Promise.all([Lesson.find().sort({ level: 1, order: 1 }).lean(), Question.aggregate([{ $group: { _id: "$lessonId", n: { $sum: 1 } } }])]);
  const n = new Map(counts.map((c) => [String(c._id), c.n as number]));
  return {
    items: lessons.map((l) => ({ id: String(l._id), slug: l.slug, title: l.title, level: l.level, topic: l.topic, order: l.order, published: l.published, questions: n.get(String(l._id)) ?? 0 })),
  };
});

export const POST = route({ aud: "admin" }, async ({ req }) => {
  const b = lessonInput.parse(await req.json());
  try {
    const l = await Lesson.create(b);
    return new Response(JSON.stringify({ id: String(l._id) }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "slug_taken", "A lesson with this slug already exists.");
    throw e;
  }
});
