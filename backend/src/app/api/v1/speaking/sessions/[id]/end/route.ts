import { HttpError, route } from "@/lib/api";
import { SpeakingSummarySchema } from "@/lib/contracts";
import { SUMMARY_SYSTEM } from "@/lib/ai/prompts";
import { SpeakingSession } from "@/lib/models/content";
import { chatJson, LlmOutputError } from "@/lib/providers/llm";
import { oid } from "@/lib/services";

export const POST = route({}, async ({ user, params }) => {
  const s = await SpeakingSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  if (s.ended) return { summary: s.summary };
  const learnerTurns = s.turns.filter((t) => t.role === "user");
  let summary: unknown = { strengths: [], focus_areas: [], next_step: "Try another scenario to keep practising." };
  if (learnerTurns.length) {
    const transcript = s.turns.map((t) => `${t.role === "user" ? "Learner" : "Partner"}: ${t.text}`).join("\n");
    try {
      summary = await chatJson(SpeakingSummarySchema, [{ role: "system", content: SUMMARY_SYSTEM }, { role: "user", content: transcript }], "speaking:summary");
    } catch (e) {
      if (!(e instanceof LlmOutputError)) throw e; // provider errors surface as 503; bad output keeps the plain fallback
    }
  }
  s.summary = summary;
  s.ended = true;
  await s.save();
  return { summary, turns: learnerTurns.length };
});
