import { z } from "zod";
import { prepareTranslation } from "@/lib/ai/translate";
import { limitOrThrow, route } from "@/lib/api";
import { TranslationSchema } from "@/lib/contracts";
import { Translation } from "@/lib/models/content";
import { withHeartbeat } from "@/lib/ai/heartbeat";
import { streamJson } from "@/lib/providers/stream";
import { logActivity, requireFlag } from "@/lib/services";

/**
 * Streaming Kannada -> English lesson (NDJSON). Deltas are the raw TranslationSchema JSON, so
 * `natural_english` appears first; the final event matches POST /translate: { id, source, draft, engine, ...lesson }.
 */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("translator");
  limitOrThrow(`tr:${user._id}`, 15, 60_000);
  const { text } = z.object({ text: z.string().trim().min(1).max(500) }).parse(await req.json());
  const { draft, engine, msgs } = await prepareTranslation(text);
  return withHeartbeat(streamJson(TranslationSchema, msgs, "translate:teach", async (lesson) => {
    const result = { draft, engine, ...lesson };
    const doc = await Translation.create({ userId: user._id, source: text, result });
    await logActivity(user._id, "translate");
    return { id: String(doc._id), source: text, draft, engine };
  }));
});
