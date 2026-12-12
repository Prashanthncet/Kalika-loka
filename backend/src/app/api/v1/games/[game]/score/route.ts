import { z } from "zod";
import { route } from "@/lib/api";
import { scoreRound } from "@/lib/games/grade";
import { regrade } from "@/lib/games/regrade";
import { gameParam } from "@/lib/games/rounds";
import { XP_PER } from "@/lib/learning";
import { GameScore } from "@/lib/models/games";
import { logActivity } from "@/lib/services";

const body = z.object({
  results: z
    .array(
      z.object({
        id: z.string().max(40),
        correct: z.boolean(),
        tap: z.number().int().min(0).max(40).optional(), // detective: first word tapped
        choice: z.string().max(300).optional(), // detective: first fix chosen; gap/sprint/polite: option picked; spell: typed word
        tiles: z.array(z.string().max(40)).max(20).optional(), // order: first submitted order
      }),
    )
    .min(1)
    .max(60), // pairs: one result per attempt
  timed: z.boolean().default(false),
  seconds: z.number().min(0).max(3600).optional(),
});

/**
 * Finish a round: re-grade bank items on the server (AI-made Detective/Order items are graded on the device),
 * compute the score, keep the best, and log one "game" activity (XP).
 */
export const POST = route({}, async ({ req, user, params }) => {
  const game = gameParam(params.game);
  const b = body.parse(await req.json());
  const graded = b.results.map((r) => regrade(game, r));
  const s = scoreRound(graded, { timed: b.timed, seconds: b.seconds, items: game === "pairs" ? graded.filter(Boolean).length : undefined });
  const prev = await GameScore.findOne({ userId: user._id, game }).lean();
  const best = Math.max(prev?.best ?? 0, s.score);
  await GameScore.updateOne(
    { userId: user._id, game },
    { $set: { best, last: s.score, bestCombo: Math.max(prev?.bestCombo ?? 0, s.maxCombo) }, $inc: { plays: 1 } },
    { upsert: true, setDefaultsOnInsert: false }, // defaults would clash with $inc on insert
  );
  await logActivity(user._id, "game", game);
  return { ...s, best, newBest: s.score > (prev?.best ?? 0) && s.score > 0, xp: XP_PER.game };
});
