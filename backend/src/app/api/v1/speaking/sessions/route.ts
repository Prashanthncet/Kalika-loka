import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { Scenario, SpeakingSession } from "@/lib/models/content";
import { oid } from "@/lib/services";

export const POST = route({}, async ({ req, user }) => {
  const { scenarioId } = z.object({ scenarioId: z.string() }).parse(await req.json());
  const sc = await Scenario.findOne({ _id: oid(scenarioId), published: true }).lean();
  if (!sc) throw new HttpError(404, "not_found", "Scenario not found.");
  const s = await SpeakingSession.create({
    userId: user._id,
    scenarioId: sc._id,
    scenarioTitle: sc.title,
    turns: [{ role: "assistant", text: sc.opening }],
  });
  return {
    sessionId: String(s._id),
    scenario: { title: sc.title, description: sc.description, persona: sc.persona, goal: sc.goal ?? "", category: sc.category || "daily", level: sc.level, phrases: sc.phrases ?? [] },
    opening: sc.opening,
  };
});

export const GET = route({}, async ({ user }) => {
  const rows = await SpeakingSession.find({ userId: user._id }, { scenarioTitle: 1, ended: 1, summary: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(20).lean();
  return { sessions: rows.map((r) => ({ id: String(r._id), title: r.scenarioTitle, ended: r.ended, summary: r.summary, createdAt: r.createdAt })) };
});
