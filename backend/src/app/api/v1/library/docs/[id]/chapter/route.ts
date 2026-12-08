import { z } from "zod";
import { BLOCK_MAX_TOKENS, BLOCK_SCHEMAS, chapterMessages, QuizBlock } from "@/lib/ai/library";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { excerpt } from "@/lib/library/text";
import { CHAPTER_BLOCKS, LibraryChunk, LibraryDoc } from "@/lib/models/library";
import { withHeartbeat } from "@/lib/library/stream";
import { streamJson } from "@/lib/providers/stream";
import { logLibrary } from "@/lib/library/log";
import { oid, requireFlag } from "@/lib/services";

const body = z.object({ block: z.enum(CHAPTER_BLOCKS), refresh: z.boolean().optional() });

/** Keep only quiz questions whose answer index points at a real option. */
function cleanQuiz(q: z.infer<typeof QuizBlock>) {
  return { questions: q.questions.filter((x) => x.answer < x.options.length) };
}

/**
 * Living Book: generate ONE chapter block (summary | vocab | quiz | discuss) as an NDJSON stream and cache it.
 * A cached block comes back immediately as a single "done" event, so the client handles both the same way.
 */
export const POST = route({}, async ({ req, user, params }) => {
  await requireFlag("library");
  const b = body.parse(await req.json());
  const id = oid(params.id);
  const d = await LibraryDoc.findOne({ _id: id, userId: user._id }).lean();
  if (!d) throw new HttpError(404, "not_found", "Document not found.");
  const cached = (d.blocks as Record<string, unknown> | undefined)?.[b.block];
  if (cached && !b.refresh) {
    return new Response(JSON.stringify({ t: "done", data: { ...(cached as object), cached: true } }) + "\n", {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  limitOrThrow(`lib-ai:${user._id}`, 15, 60_000);
  const chunks = d.text.length > 5000 ? await LibraryChunk.find({ docId: id }, { text: 1, idx: 1 }).sort({ idx: 1 }).lean() : [];
  const source = excerpt(d.text, chunks, 5000);
  const kannada = user.supportLanguage === "kn";
  const schema = BLOCK_SCHEMAS[b.block] as z.ZodType<Record<string, unknown>>;
  return withHeartbeat(async () => streamJson(
    schema,
    chapterMessages(b.block, d.title, source, kannada),
    `library:chapter:${b.block}`,
    async (data) => {
      const value = b.block === "quiz" ? cleanQuiz(data as z.infer<typeof QuizBlock>) : data;
      await LibraryDoc.updateOne({ _id: id, userId: user._id }, { $set: { [`blocks.${b.block}`]: value } });
      await logLibrary(user._id, `chapter ${b.block}`);
      return value;
    },
    { maxTokens: BLOCK_MAX_TOKENS[b.block], temperature: 0.3 },
  ));
});
