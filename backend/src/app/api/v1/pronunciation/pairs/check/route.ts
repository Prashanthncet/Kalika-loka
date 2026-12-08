import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { gradeListen, MINIMAL_PAIRS, whichHeard } from "@/lib/pronounce/pairs";
import { logDrill } from "@/lib/pronounce/log";

const Body = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("listen"), id: z.string(), played: z.enum(["a", "b"]), picked: z.enum(["a", "b"]) }),
  z.object({ mode: z.literal("say"), id: z.string(), heard: z.string().trim().max(200) }),
]);

/** Minimal-pair answer. "say" reports which word the recogniser wrote; it is not a pronunciation score. */
export const POST = route({}, async ({ req, user }) => {
  const b = Body.parse(await req.json());
  const pair = MINIMAL_PAIRS.find((p) => p.id === b.id);
  if (!pair) throw new HttpError(404, "not_found", "Pair not found.");
  await logDrill(user._id, `pairs:${pair.id}`);
  if (b.mode === "listen") return { mode: b.mode, correct: gradeListen(b.played, b.picked), played: pair[b.played] };
  return { mode: b.mode, heard: whichHeard(pair, b.heard), transcript: b.heard };
});
