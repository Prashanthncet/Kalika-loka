import { Schema } from "mongoose";
import { define, ref, type Id } from "./define";

/* ---------- Library: the student's own documents (RAG + study chapters + notebook) ---------- */

export const LIBRARY_KINDS = ["pdf", "txt", "md", "paste"] as const;
export const LIBRARY_STATUS = ["processing", "ready", "failed"] as const;
export const CHAPTER_BLOCKS = ["summary", "vocab", "quiz", "discuss"] as const;
export type ChapterBlock = (typeof CHAPTER_BLOCKS)[number];

export interface LibraryDocDoc {
  userId: Id;
  title: string;
  kind: (typeof LIBRARY_KINDS)[number];
  text: string; // cleaned full text (capped, see lib/library/ingest.ts)
  words: number;
  pages?: number; // PDFs only
  truncated: boolean;
  status: (typeof LIBRARY_STATUS)[number];
  error?: string;
  progress: { done: number; total: number }; // chunks embedded so far
  chunkCount: number;
  /** Study chapter blocks, generated lazily one by one and cached. */
  blocks: Partial<Record<ChapterBlock, unknown>>;
  lastQuiz?: { score: number; total: number; at: Date };
}
export const LibraryDoc = define<LibraryDocDoc>(
  "LibraryDoc",
  {
    userId: ref(),
    title: { type: String, required: true, maxlength: 140 },
    kind: { type: String, enum: LIBRARY_KINDS, required: true },
    text: { type: String, required: true },
    words: { type: Number, default: 0 },
    pages: Number,
    truncated: { type: Boolean, default: false },
    status: { type: String, enum: LIBRARY_STATUS, default: "processing" },
    error: String,
    progress: { _id: false, done: { type: Number, default: 0 }, total: { type: Number, default: 0 } },
    chunkCount: { type: Number, default: 0 },
    blocks: { type: Schema.Types.Mixed, default: {} },
    lastQuiz: { _id: false, score: Number, total: Number, at: Date },
  },
  { timestamps: true, minimize: false },
  (s) => s.index({ userId: 1, createdAt: -1 }),
);

export interface LibraryChunkDoc {
  userId: Id;
  docId: Id;
  idx: number;
  text: string;
  start: number; // offsets into LibraryDoc.text, used to scroll the reader to a cited passage
  end: number;
  vector: number[];
}
export const LibraryChunk = define<LibraryChunkDoc>(
  "LibraryChunk",
  {
    userId: ref(),
    docId: ref(),
    idx: { type: Number, required: true },
    text: { type: String, required: true },
    start: Number,
    end: Number,
    vector: { type: [Number], default: undefined },
  },
  { timestamps: false },
  (s) => s.index({ docId: 1, idx: 1 }),
);

export interface LibraryNoteDoc {
  userId: Id;
  docId?: Id | null;
  docTitle?: string;
  quote?: string; // the passage saved from the reader
  text: string; // the student's own note (may be empty when only a quote was saved)
  offset?: number; // position of the quote in the document text
}
export const LibraryNote = define<LibraryNoteDoc>(
  "LibraryNote",
  {
    userId: ref(),
    docId: { type: Schema.Types.ObjectId, index: true },
    docTitle: { type: String, maxlength: 140 },
    quote: { type: String, maxlength: 2000, default: "" },
    text: { type: String, maxlength: 4000, default: "" },
    offset: Number,
  },
  { timestamps: true },
  (s) => s.index({ userId: 1, createdAt: -1 }),
);
