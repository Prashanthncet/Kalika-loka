import { route } from "@/lib/api";
import { buildRound, gameParam } from "@/lib/games/rounds";

/** A round of 8 items from the static banks (no language model). `?exclude=id,id` skips items just played. */
export const GET = route({}, async ({ user, params, url }) => {
  const game = gameParam(params.game);
  const exclude = (url.searchParams.get("exclude") ?? "").split(",").filter(Boolean).slice(0, 80);
  return buildRound(game, user, exclude);
});
