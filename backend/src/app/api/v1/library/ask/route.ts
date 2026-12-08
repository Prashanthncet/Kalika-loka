import { z } from "zod";
import { askMessages } from "@/lib/ai/library";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { retrieve } from "@/lib/library/retrieve";
import { citedSources } from "@/lib/library/text";
import { LibraryDoc } from "@/lib/models/library";
import { withHeartbeat } from "@/lib/library/stream";
import { streamText } from "@/lib/providers/stream";
import { logLibrary } from "@/lib/library/log";
import { oid, requireFlag } from "@/lib/services";

const body = z.object({
  question: z.string().trim().min(2).max(500),
  docId: z.string().optional(), // omit to search the whole library
  kannada: z.boolean().optional(),
});

/**
 * Cited Q&A over the student's documents: retrieve top 5 chunks -> stream a short answer citing [n].
 * The final event carries `sources` (numbered cards with offsets for the reader) and `cited` (numbers used).
 */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("library");
  limitOrThrow(`lib-ai:${user._id}`, 15, 60_000);
  const b = body.parse(await req.json());
  const docId = b.docId ? oid(b.docId) : undefined;
  if (docId) {
    const d = await LibraryDoc.findOne({ _id: docId, userId: user._id }, { status: 1 }).lean();
    if (!d) throw new HttpError(404, "not_found", "Document not found.");
    if (d.status !== "ready") throw new HttpError(409, "not_ready", "This document is still being prepared. Try again in a moment.");
  }
  const kannada = !!b.kannada && user.supportLanguage === "kn";
  return withHeartbeat(async () => {
    const found = await retrieve(user._id, b.question, docId, 5);
    if (!found.length) throw new HttpError(409, "no_documents", "Add a document to your library first.");
    const sources = found.map(({ text: _text, ...s }) => s);
    return streamText(
      askMessages(b.question, found, kannada),
      "library:ask",
      async (answer) => {
        const cited = citedSources(answer, sources.length);
        await logLibrary(user._id, "ask");
        return { sources, cited };
      },
      { maxTokens: kannada ? 450 : 300, temperature: 0.2 },
    );
  });
});
