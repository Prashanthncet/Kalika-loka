import { route } from "@/lib/api";
import { BANK_COUNTS, GAME_META } from "@/lib/games/rounds";
import { XP_PER } from "@/lib/learning";
import { GAMES, GameScore } from "@/lib/models/games";

/** Games hub: every game with the learner's best score. */
export const GET = route({}, async ({ user }) => {
  const rows = await GameScore.find({ userId: user._id }).lean();
  return {
    xpPerRound: XP_PER.game,
    games: GAMES.map((g) => {
      const r = rows.find((x) => x.game === g);
      return { id: g, ...GAME_META[g], items: BANK_COUNTS[g], best: r?.best ?? 0, plays: r?.plays ?? 0, bestCombo: r?.bestCombo ?? 0, lastPlayedAt: r?.updatedAt ?? null };
    }),
  };
});
