import { z } from "zod";
import { route } from "@/lib/api";
import { TOPICS } from "@/lib/ai/talk";
import { TalkSession, TutorMemory } from "@/lib/models/talk";
import { todaysFocus } from "@/lib/talk/focus";

/** Start a Talk session. The opening question is fixed (no model call), personalised from memory when possible. */
export const POST = route({}, async ({ req, user }) => {
  const body = z
    .object({ topic: z.enum(["free", "my_day", "college", "career", "hobbies", "movies", "music", "gaming", "social", "tech", "food", "travel", "sports", "startup", "focus"]).default("free"), length: z.enum(["short", "normal"]).default("normal") })
    .parse(await req.json().catch(() => ({})));
  let topicLabel = TOPICS[body.topic]?.label ?? "Free talk";
  let opening = TOPICS[body.topic]?.opener ?? TOPICS.free.opener;
  let focusCategory: string | undefined;
  if (body.topic === "focus") {
    const f = await todaysFocus(user._id);
    if (f) {
      topicLabel = `Today's topic: ${f.topic}`;
      opening = f.opener;
      focusCategory = f.category;
    } else {
      topicLabel = TOPICS.my_day.label;
      opening = TOPICS.my_day.opener;
    }
  } else if (body.topic === "free") {
    const m = await TutorMemory.findOne({ userId: user._id }).lean();
    if (m?.lastTopic && !m.lastTopic.startsWith("Free")) opening = `Welcome back! Last time we talked about ${m.lastTopic.replace(/^Today's topic: /, "").toLowerCase()}. What would you like to talk about today?`;
    else if (m?.interests?.length) opening = `Welcome back! Have you had time for ${m.interests[0]} recently? Or is there something else on your mind?`;
  }
  const s = await TalkSession.create({
    userId: user._id,
    topic: body.topic,
    topicLabel,
    focusCategory,
    length: body.length,
    level: user.level ?? "beginner",
    turns: [{ role: "assistant", text: opening }],
  });
  return { sessionId: String(s._id), topic: body.topic, topicLabel, focusCategory: focusCategory ?? null, opening };
});

/** Recent sessions with their headline numbers. */
export const GET = route({}, async ({ user }) => {
  const rows = await TalkSession.find({ userId: user._id }, { topicLabel: 1, ended: 1, report: 1, createdAt: 1, turns: 1 }).sort({ createdAt: -1 }).limit(10).lean();
  return {
    sessions: rows.map((r) => {
      const rep = r.report as { stats?: { words?: number; wpm?: number | null; fillers?: number } } | undefined;
      return { id: String(r._id), topicLabel: r.topicLabel, ended: r.ended, createdAt: r.createdAt, turns: r.turns.filter((t) => t.role === "user").length, stats: rep?.stats ?? null };
    }),
  };
});
