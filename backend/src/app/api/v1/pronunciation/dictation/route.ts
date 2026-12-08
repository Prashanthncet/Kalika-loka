import { z } from "zod";
import { route } from "@/lib/api";
import { diffWords } from "@/lib/pronounce/diff";
import { logDrill } from "@/lib/pronounce/log";

/** Dictation check: word-by-word diff of what the learner typed against the sentence. */
export const POST = route({}, async ({ req, user }) => {
  const b = z.object({ target: z.string().trim().min(1).max(300), typed: z.string().max(500) }).parse(await req.json());
  await logDrill(user._id, "dictation");
  return diffWords(b.target, b.typed);
});
