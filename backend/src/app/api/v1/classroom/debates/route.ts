import { z } from "zod";
import { limitOrThrow, route } from "@/lib/api";
import { DEBATE_ROUNDS, moderatorOpening } from "@/lib/classroom/service";
import { ClassroomDebate } from "@/lib/models/classroom";
import { requireFlag } from "@/lib/services";

export const GET = route({}, async ({ user }) => {
  const rows = await ClassroomDebate.find({ userId: user._id }, { motion: 1, side: 1, status: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).limit(10).lean();
  return { debates: rows.map((d) => ({ id: String(d._id), motion: d.motion, side: d.side, status: d.status, updatedAt: d.updatedAt })) };
});

const body = z.object({ motion: z.string().trim().min(8).max(200), side: z.enum(["for", "against"]) });

/** Start a roundtable: the moderator's opening is fixed text (no model call), Rohan opens next via /turn. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("classroom");
  limitOrThrow(`classroom:debate:${user._id}`, 10, 10 * 60_000);
  const b = body.parse(await req.json());
  const d = await ClassroomDebate.create({
    userId: user._id,
    motion: b.motion,
    side: b.side,
    rounds: DEBATE_ROUNDS,
    turns: [{ speaker: "moderator", text: moderatorOpening(b.motion, b.side) }],
  });
  return { debate: { id: String(d._id), motion: d.motion, side: d.side, rounds: d.rounds, status: d.status, turns: d.turns } };
});
