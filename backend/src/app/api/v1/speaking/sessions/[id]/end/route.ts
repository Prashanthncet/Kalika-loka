import { HttpError, route } from "@/lib/api";
import { reportMessages, RolePlayReportSchema, unusedPhrases } from "@/lib/ai/speaking";
import { Scenario, SpeakingSession } from "@/lib/models/content";
import { chatJson, LlmOutputError } from "@/lib/providers/llm";
import { markMissionStep } from "@/lib/mission";
import { oid } from "@/lib/services";

/**
 * End-of-session report: did the learner reach the scenario goal (model's judgement, with a reason),
 * strengths/focus areas, and the scenario phrases they did not use (exact matching, no model).
 */
export const POST = route({}, async ({ user, params }) => {
  const s = await SpeakingSession.findOne({ _id: oid(params.id), userId: user._id });
  if (!s) throw new HttpError(404, "not_found", "Session not found.");
  const learnerTurns = s.turns.filter((t) => t.role === "user");
  if (s.ended) return { summary: s.summary, turns: learnerTurns.length };
  const sc = s.scenarioId ? await Scenario.findById(s.scenarioId).lean() : null;
  const goal = sc?.goal ?? "";
  const phrases = sc?.phrases ?? [];
  const said = learnerTurns.map((t) => t.text ?? "");
  const missing = unusedPhrases(phrases, said);

  let report = { goal_met: false, goal_why: "You ended before taking a turn.", strengths: [] as string[], focus_areas: [] as string[], next_step: "Try another scenario to keep practising." };
  let estimated = false;
  if (learnerTurns.length) {
    try {
      report = await chatJson(RolePlayReportSchema, reportMessages({ title: sc?.title ?? s.scenarioTitle ?? "Conversation", persona: sc?.persona ?? "", goal }, s.turns.map((t) => ({ role: t.role, text: t.text ?? "" }))), "speaking:report");
      estimated = true;
    } catch (e) {
      if (!(e instanceof LlmOutputError)) throw e; // provider errors surface as 503; bad output keeps the plain fallback
      report = { ...report, goal_why: "The tutor could not judge this session.", next_step: "Try the scenario again." };
    }
  }
  const summary = {
    strengths: report.strengths.slice(0, 3),
    focus_areas: report.focus_areas.slice(0, 3),
    next_step: report.next_step,
    goal: goal || null,
    goal_met: goal ? { met: report.goal_met, why: report.goal_why, estimated } : null,
    phrases_used: phrases.filter((p) => !missing.includes(p)),
    phrases_missed: missing,
  };
  s.summary = summary;
  s.ended = true;
  await s.save();
  if (learnerTurns.length) await markMissionStep(user._id, "conversation"); // daily mission; never throws
  return { summary, turns: learnerTurns.length };
});
