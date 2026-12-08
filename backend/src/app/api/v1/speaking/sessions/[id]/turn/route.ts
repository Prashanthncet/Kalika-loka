import { z } from "zod";
import { TutorResponseSchema } from "@/lib/contracts";
import { groundingNote } from "@/lib/ai/prompts";
import { rolePlayMessages, rolePlaySystem } from "@/lib/ai/speaking";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { Scenario, SpeakingSession } from "@/lib/models/content";
import { checkGrammar } from "@/lib/providers/grammar";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, oid, recordMistakes, requireFlag } from "@/lib/services";

/**
 * One learner turn (typed or an edited transcript), streamed as NDJSON so the partner's reply appears while it is written.
 * Only the most important correction is shown; every correction goes to the mistake book.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("tutor");
  limitOrThrow(`spk:${user._id}`, 20, 60_000);
  const { text } = z.object({ text: z.string().trim().min(1).max(800) }).parse(await req.json());
  const s = await SpeakingSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s || s.ended) throw new HttpError(404, "not_found", "Session not found or already finished.");
  const sc = s.scenarioId ? await Scenario.findById(s.scenarioId).lean() : null;

  const history = s.turns.map((t) => ({ role: t.role as "user" | "assistant", text: t.text ?? "" }));
  const matches = await checkGrammar(text);
  const system = rolePlaySystem({ title: sc?.title ?? s.scenarioTitle ?? "Conversation", persona: sc?.persona ?? "a friendly conversation partner", goal: sc?.goal }, user);
  const msgs = rolePlayMessages(system, history, text, groundingNote(matches));

  return streamJson(
    TutorResponseSchema,
    msgs,
    "speaking:turn",
    async (result) => {
      const all = result.issues.slice(0, 3);
      const shown = all.slice(0, 1); // one correction per turn keeps the conversation flowing
      const data = { ...result, original: result.original || text, issues: shown };
      s.turns.push({ role: "user", text } as never, { role: "assistant", text: result.reply, data } as never);
      await s.save();
      await Promise.all([logActivity(user._id, "speaking", s.scenarioTitle ?? ""), recordMistakes(user._id, all, "speaking")]);
      return { original: data.original, issues: shown, recorded: all.length };
    },
    { maxTokens: 450 },
  );
});
