import type { Doc } from "../models/define";
import type { LibraryDocDoc } from "../models/library";
import { CHAPTER_BLOCKS } from "../models/library";

/** Shelf card / document header. Never includes vectors; the full text only when asked for. */
export function docView(d: Doc<LibraryDocDoc>) {
  const blocks = (d.blocks ?? {}) as Record<string, unknown>;
  return {
    id: String(d._id),
    title: d.title,
    kind: d.kind,
    words: d.words,
    pages: d.pages ?? null,
    truncated: !!d.truncated,
    status: d.status,
    error: d.status === "failed" ? (d.error ?? "Something went wrong.") : null,
    progress: d.progress ?? { done: 0, total: 0 },
    chunkCount: d.chunkCount ?? 0,
    chapterBlocks: CHAPTER_BLOCKS.filter((b) => blocks[b]),
    chapterReady: CHAPTER_BLOCKS.every((b) => blocks[b]),
    lastQuiz: d.lastQuiz?.total ? d.lastQuiz : null,
    preview: d.text.slice(0, 240),
    createdAt: d.createdAt,
  };
}

type NoteRow = { _id: unknown; docId?: unknown; docTitle?: string | null; quote?: string | null; text?: string | null; offset?: number | null; createdAt: Date; updatedAt: Date };
export const noteView = (n: NoteRow) => ({
  id: String(n._id),
  docId: n.docId ? String(n.docId) : null,
  docTitle: n.docTitle ?? "",
  quote: n.quote ?? "",
  text: n.text ?? "",
  offset: n.offset ?? null,
  createdAt: n.createdAt,
  updatedAt: n.updatedAt,
});
