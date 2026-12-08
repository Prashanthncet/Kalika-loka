import type { Types } from "mongoose";
import { LibraryChunk, LibraryDoc } from "../models/library";
import { cosine, embed } from "../providers/embed";
import { asQuery } from "./ingest";
import { snippet, topK } from "./text";

export type Source = { n: number; docId: string; docTitle: string; chunkIdx: number; start: number; end: number; snippet: string; score: number };

/** Embed the question and return the top-k chunks (one document or the whole library) as numbered sources. */
export async function retrieve(userId: Types.ObjectId, question: string, docId?: Types.ObjectId, k = 5) {
  const filter = docId ? { userId, docId } : { userId };
  const [chunks, [qv]] = await Promise.all([
    LibraryChunk.find(filter, { text: 1, vector: 1, idx: 1, start: 1, end: 1, docId: 1 }).limit(4000).lean(),
    embed([asQuery(question)], "library:query"),
  ]);
  const top = topK(qv, chunks, k, cosine);
  const titles = new Map<string, string>();
  if (top.length) {
    const docs = await LibraryDoc.find({ _id: { $in: [...new Set(top.map((t) => t.docId))] } }, { title: 1 }).lean();
    for (const d of docs) titles.set(String(d._id), d.title);
  }
  const sources: (Source & { text: string })[] = top.map((t, i) => ({
    n: i + 1,
    docId: String(t.docId),
    docTitle: titles.get(String(t.docId)) ?? "",
    chunkIdx: t.idx,
    start: t.start ?? 0,
    end: t.end ?? 0,
    snippet: snippet(t.text),
    score: Math.round(t.score * 1000) / 1000,
    text: t.text,
  }));
  return sources;
}
