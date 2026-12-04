import { z } from "zod";
import { runTutor } from "@/lib/ai/tutor";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { TUTOR_CONTRACT_VERSION } from "@/lib/contracts";
import { TutorSession } from "@/lib/models/content";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";

const body = z.object({
  sessionId: z.string().optional(),
  mode: z.enum(["explain", "correct", "questions", "roleplay", "free"]).default("correct"),
  message: z.string().trim().min(1).max(1000),
});

export const POST = route({}, async ({ req, user }) => {
  await requireFlag("tutor");
  limitOrThrow(`tutor:${user._id}`, 20, 60_000);
  const b = body.parse(await req.json());
  const session = b.sessionId
    ? await TutorSession.findOne({ _id: oid(b.sessionId), userId: user._id })
    : new TutorSession({ userId: user._id, mode: b.mode, title: b.message.slice(0, 60), turns: [] });
  if (!session) throw new HttpError(404, "not_found", "Session not found.");

  const history = session.turns.map((t) => ({ role: t.role as "user" | "assistant", text: t.text ?? "" }));
  const { result, grammarEngine, degraded } = await runTutor({ mode: b.mode, learner: user, history, message: b.message });

  session.turns.push({ role: "user", text: b.message } as never, { role: "assistant", text: result.reply, data: result } as never);
  await session.save();
  await Promise.all([logActivity(user._id, "tutor", b.mode), recordMistakes(user._id, result.issues, "tutor")]);
  return { sessionId: String(session._id), contract: TUTOR_CONTRACT_VERSION, grammarEngine, degraded, result };
});
