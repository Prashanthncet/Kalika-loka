import { z } from "zod";
import { runTutor } from "@/lib/ai/tutor";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { Scenario, SpeakingSession } from "@/lib/models/content";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";

/** One learner turn (typed or from an edited transcript). Returns 1-2 priority corrections and the next question. */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("tutor");
  limitOrThrow(`spk:${user._id}`, 20, 60_000);
  const { text } = z.object({ text: z.string().trim().min(1).max(800) }).parse(await req.json());
  const s = await SpeakingSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s || s.ended) throw new HttpError(404, "not_found", "Session not found or already finished.");
  const sc = s.scenarioId ? await Scenario.findById(s.scenarioId).lean() : null;

  const history = s.turns.map((t) => ({ role: t.role as "user" | "assistant", text: t.text ?? "" }));
  const { result, degraded } = await runTutor({
    mode: "roleplay",
    learner: user,
    history,
    message: text,
    persona: sc?.persona,
  });
  const priority = result.issues.slice(0, 2); // keep feedback actionable: at most two corrections
  s.turns.push({ role: "user", text } as never, { role: "assistant", text: result.reply, data: { ...result, issues: priority } } as never);
  await s.save();
  await Promise.all([logActivity(user._id, "speaking", s.scenarioTitle ?? ""), recordMistakes(user._id, priority, "speaking")]);
  return { degraded, result: { ...result, issues: priority } };
});
