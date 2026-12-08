import { z } from "zod";
import { opponentMessages } from "@/lib/ai/classroom";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { moderatorBridge } from "@/lib/classroom/service";
import { ClassroomDebate } from "@/lib/models/classroom";
import { streamText } from "@/lib/providers/stream";
import { oid, requireFlag } from "@/lib/services";

const body = z.object({ text: z.string().trim().max(800).optional() });

/**
 * One exchange: the student's speech (optional for Rohan's opening) then Rohan's reply (streamed, <60 words).
 * The moderator's bridge line is fixed text so each round costs one model call.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("classroom");
  limitOrThrow(`classroom:turn:${user._id}`, 12, 5 * 60_000);
  const b = body.parse(await req.json());
  const d = await ClassroomDebate.findOne({ _id: oid(params.id), userId: user._id });
  if (!d) throw new HttpError(404, "not_found", "Debate not found.");
  if (d.status === "finished") throw new HttpError(409, "finished", "This debate is over.");
  const studentTurns = d.turns.filter((t) => t.speaker === "student").length;
  const opponentTurns = d.turns.filter((t) => t.speaker === "opponent").length;
  if (b.text) {
    if (studentTurns >= d.rounds) throw new HttpError(409, "rounds_done", "All rounds are done. Ask the moderator for feedback.");
    if (opponentTurns === 0) throw new HttpError(409, "not_your_turn", "Rohan opens first.");
    d.turns.push({ speaker: "student", text: b.text });
  } else if (opponentTurns > studentTurns) {
    throw new HttpError(409, "your_turn", "It is your turn to speak.");
  }
  await d.save();
  const round = d.turns.filter((t) => t.speaker === "student").length;
  return streamText(
    opponentMessages({ motion: d.motion, studentSide: d.side, turns: d.turns, level: user.level ?? "beginner", round, rounds: d.rounds }),
    "classroom:debate",
    async (text) => {
      const words = text.split(/\s+/);
      const said = words.length > 75 ? `${words.slice(0, 70).join(" ")}…` : text;
      const bridge = moderatorBridge(round, d.rounds);
      d.turns.push({ speaker: "opponent", text: said || "I will pass this round." }, { speaker: "moderator", text: bridge });
      await d.save();
      return { opponent: said, moderator: bridge, round, done: round >= d.rounds };
    },
    { maxTokens: 130, temperature: 0.6 },
  );
});
