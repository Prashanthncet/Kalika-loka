import { z } from "zod";
import { route } from "@/lib/api";
import { compareTranscript } from "@/lib/learning";
import { logActivity } from "@/lib/services";

/** Transcript comparison only. Deliberately NOT a pronunciation score (PRD: no unsupported scores). */
export const POST = route({}, async ({ req, user }) => {
  const b = z.object({ target: z.string().trim().min(1).max(300), heard: z.string().trim().max(500) }).parse(await req.json());
  await logActivity(user._id, "pronunciation");
  return {
    ...compareTranscript(b.target, b.heard),
    limitations: "This compares what the speech recogniser heard with the target words. It does not measure accent or individual sounds.",
  };
});
