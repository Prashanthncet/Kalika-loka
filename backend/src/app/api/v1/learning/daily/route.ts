import { route } from "@/lib/api";
import { dayIndex, DAILY_PHRASES, INTERVIEW_QUESTIONS } from "@/lib/daily-data";
import { utcDay } from "@/lib/learning";
import { Activity, Scenario } from "@/lib/models/content";

/** Today's English: a phrase to say aloud, a short talk scenario matched to the level, and an interview question. Deterministic per UTC day. */
export const GET = route({}, async ({ user }) => {
  const i = dayIndex();
  const today = utcDay();
  const phrase = DAILY_PHRASES[i % DAILY_PHRASES.length];
  const question = INTERVIEW_QUESTIONS[i % INTERVIEW_QUESTIONS.length];

  const all = await Scenario.find({ published: true, category: { $ne: "interview" } }).sort({ slug: 1 }).lean();
  const matched = all.filter((s) => s.level === user.level);
  const pool = matched.length ? matched : all;
  const sc = pool.length ? pool[i % pool.length] : null;

  const acts = await Activity.find({ userId: user._id, day: today, type: { $in: ["daily_phrase", "speaking", "interview"] } }, { type: 1, detail: 1 }).lean();
  return {
    date: today,
    phrase: { ...phrase, done: acts.some((a) => a.type === "daily_phrase") },
    talk: sc && { scenarioId: String(sc._id), title: sc.title, description: sc.description ?? "", opening: sc.opening, done: acts.some((a) => a.type === "speaking" && a.detail === sc.title) },
    interview: { ...question, done: acts.some((a) => a.type === "interview") },
  };
});
