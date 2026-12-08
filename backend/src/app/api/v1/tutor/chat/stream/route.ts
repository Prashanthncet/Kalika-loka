import { z } from "zod";
import { LooseTutor, prepareTutor, settleTutor } from "@/lib/ai/tutor";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { TUTOR_CONTRACT_VERSION } from "@/lib/contracts";
import { TutorSession } from "@/lib/models/content";
import { withHeartbeat } from "@/lib/ai/heartbeat";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";
import { memoryContext } from "@/lib/talk/memory";

const body = z.object({
  sessionId: z.string().optional(),
  mode: z.enum(["explain", "correct", "questions", "roleplay", "free"]).default("correct"),
  message: z.string().trim().min(1).max(1000),
});

/**
 * Streaming tutor turn (NDJSON, see lib/providers/stream.ts). Deltas are the raw contract JSON, so the
 * client can show `reply` as it is written; the final event carries the same shape as POST /tutor/chat:
 * { sessionId, contract, grammarEngine, degraded, result }.
 */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("tutor");
  limitOrThrow(`tutor:${user._id}`, 20, 60_000);
  const b = body.parse(await req.json());
  const session = b.sessionId
    ? await TutorSession.findOne({ _id: oid(b.sessionId), userId: user._id })
    : new TutorSession({ userId: user._id, mode: b.mode, title: b.message.slice(0, 60), turns: [] });
  if (!session) throw new HttpError(404, "not_found", "Session not found.");

  const history = session.turns.map((t) => ({ role: t.role as "user" | "assistant", text: t.text ?? "" }));
  const { msgs, matches, grammarEngine } = await prepareTutor({ mode: b.mode, learner: user, history, message: b.message });
  // what the tutor remembers about this learner (interests, goals, last topic), edited on the Profile page
  const memory = await memoryContext(user._id).catch(() => "");
  if (memory && msgs[0]?.role === "system") msgs[0] = { ...msgs[0], content: `${msgs[0].content}
${memory}` };
  const task = `tutor:${b.mode}`;

  return withHeartbeat(streamJson(LooseTutor, msgs, task, async (out) => {
    const { result, degraded } = await settleTutor(out, msgs, b.message, matches, task);
    session.turns.push({ role: "user", text: b.message } as never, { role: "assistant", text: result.reply, data: result } as never);
    await session.save();
    await Promise.all([logActivity(user._id, "tutor", b.mode), recordMistakes(user._id, result.issues, "tutor")]);
    return { parsed: undefined, raw: undefined, problem: undefined, sessionId: String(session._id), contract: TUTOR_CONTRACT_VERSION, grammarEngine, degraded, result };
  }));
});
