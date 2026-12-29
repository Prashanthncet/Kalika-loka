import { HttpError } from "../api";
import { env } from "../env";
import { LibraryChunk, LibraryDoc } from "../models/library";
import { embed } from "../providers/embed";
import { chunkText, cleanText, wordCount } from "./text";
import type { Types } from "mongoose";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_TEXT_CHARS = 400_000; // ~ 500 chunks; plenty for a chapter, an article or placement notes
export const MAX_DOCS_PER_USER = 60;
const BATCH = 16;

/** nomic-embed-text is trained with task prefixes; other embedding models ignore them harmlessly. */
const usesNomic = () => env().LLM_PROVIDER === "ollama" && /nomic/i.test(env().OLLAMA_EMBED_MODEL);
export const asDocument = (t: string) => (usesNomic() ? `search_document: ${t}` : t);
export const asQuery = (t: string) => (usesNomic() ? `search_query: ${t}` : t);

export type Extracted = { text: string; pages?: number; kind: "pdf" | "txt" | "md" };

/** Text from an uploaded file. PDFs via unpdf (pdf.js); scanned PDFs have no text layer and are rejected clearly. */
export async function extractFile(name: string, bytes: Uint8Array): Promise<Extracted> {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const isPdf = ext === "pdf" || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46); // %PDF
  if (isPdf) {
    let text = "";
    let pages = 0;
    try {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(bytes);
      const r = await extractText(pdf, { mergePages: false });
      pages = r.totalPages;
      text = (r.text as string[]).map((p) => p.trim()).join("\n\n");
    } catch {
      throw new HttpError(400, "pdf_unreadable", "This PDF could not be opened. It may be damaged or password-protected.");
    }
    if (wordCount(text) < 20)
      throw new HttpError(400, "pdf_no_text", "This PDF has no selectable text (it looks like a scan or photos). Copy the text and paste it instead.");
    return { text, pages, kind: "pdf" };
  }
  if (ext !== "txt" && ext !== "md" && ext !== "markdown") throw new HttpError(400, "unsupported_type", "Upload a PDF, TXT or MD file.");
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  if (text.includes("\u0000")) throw new HttpError(400, "unsupported_type", "This file does not look like plain text.");
  return { text, kind: ext === "txt" ? "txt" : "md" };
}

/** Light Markdown → reading text: drop images/links syntax and heading/list markers but keep the words. */
export function stripMarkdown(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*/g, ""))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/^>\s?/gm, "");
}

export function titleFrom(text: string, fallback: string) {
  const first = text.split("\n").find((l) => l.trim().length > 3)?.trim() ?? "";
  const t = first.length <= 90 ? first : fallback;
  return (t || fallback || "Untitled document").slice(0, 120);
}

/** Create the document row (status "processing") and start embedding in the background. */
export async function createDoc(userId: Types.ObjectId, input: { title?: string; text: string; kind: "pdf" | "txt" | "md" | "paste"; pages?: number; fallbackTitle: string }) {
  const count = await LibraryDoc.countDocuments({ userId });
  if (count >= MAX_DOCS_PER_USER) throw new HttpError(400, "library_full", `Your library holds ${MAX_DOCS_PER_USER} documents. Delete one to add another.`);
  let text = cleanText(input.kind === "md" ? stripMarkdown(input.text) : input.text);
  if (wordCount(text) < 15) throw new HttpError(400, "too_short", "This text is too short to study. Add at least a paragraph.");
  const truncated = text.length > MAX_TEXT_CHARS;
  if (truncated) text = text.slice(0, MAX_TEXT_CHARS);
  const doc = await LibraryDoc.create({
    userId,
    title: (input.title?.trim() || titleFrom(text, input.fallbackTitle)).slice(0, 140),
    kind: input.kind,
    text,
    words: wordCount(text),
    pages: input.pages,
    truncated,
    status: "processing",
    progress: { done: 0, total: 0 },
    blocks: {},
  });
  void ingest(doc._id).catch((e) => console.error("[library] ingest failed:", (e as Error).name));
  return doc;
}

/** Chunk + embed (batches of 16) + store. Runs in the background; progress is written to the doc for polling. */
export async function ingest(docId: Types.ObjectId) {
  const doc = await LibraryDoc.findById(docId);
  if (!doc) return;
  try {
    await LibraryChunk.deleteMany({ docId });
    const chunks = chunkText(doc.text);
    await LibraryDoc.updateOne({ _id: docId }, { status: "processing", error: null, progress: { done: 0, total: chunks.length } });
    for (let i = 0; i < chunks.length; i += BATCH) {
      const batch = chunks.slice(i, i + BATCH);
      const vectors = await embed(batch.map((c) => asDocument(c.text)), "library:embed");
      if (vectors.length !== batch.length) throw new Error("embedding count mismatch");
      await LibraryChunk.insertMany(batch.map((c, j) => ({ userId: doc.userId, docId, idx: c.idx, text: c.text, start: c.start, end: c.end, vector: vectors[j] })));
      const still = await LibraryDoc.updateOne({ _id: docId }, { progress: { done: Math.min(i + BATCH, chunks.length), total: chunks.length } });
      if (!still.matchedCount) return void (await LibraryChunk.deleteMany({ docId })); // deleted while ingesting
    }
    await LibraryDoc.updateOne({ _id: docId }, { status: "ready", chunkCount: chunks.length });
  } catch (e) {
    console.error("[library] ingest failed", e instanceof Error ? e.message : "unknown");
    await LibraryDoc.updateOne(
      { _id: docId },
      { status: "failed", error: "Could not prepare this document for questions. The local embedding model may be offline (ollama pull nomic-embed-text). Try again." },
    );
  }
}

/** A doc stuck in "processing" with no progress for 10 minutes was interrupted (e.g. a server restart). */
export async function markStale(userId: Types.ObjectId) {
  await LibraryDoc.updateMany(
    { userId, status: "processing", updatedAt: { $lt: new Date(Date.now() - 10 * 60_000) } },
    { status: "failed", error: "Preparing this document was interrupted. Try again." },
  );
}
