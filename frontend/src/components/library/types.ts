export type DocStatus = "processing" | "ready" | "failed";
export type BlockName = "summary" | "vocab" | "quiz" | "discuss";

export type LibDoc = {
  id: string;
  title: string;
  kind: "pdf" | "txt" | "md" | "paste";
  words: number;
  pages: number | null;
  truncated: boolean;
  status: DocStatus;
  error: string | null;
  progress: { done: number; total: number };
  chunkCount: number;
  chapterBlocks: BlockName[];
  chapterReady: boolean;
  lastQuiz: { score: number; total: number; at: string } | null;
  preview: string;
  createdAt: string;
};

export type FullDoc = LibDoc & { text: string; blocks: Partial<Blocks>; supportLanguage: "kn" | "en" };

export type Summary = { summary: string; key_points: string[] };
export type VocabWord = { word: string; meaning: string; kannada: string; example: string };
export type Quiz = { questions: { q: string; options: string[]; answer: number; why: string }[] };
export type Discuss = { questions: string[] };
export type Blocks = { summary: Summary; vocab: { words: VocabWord[] }; quiz: Quiz; discuss: Discuss };

export type Source = { n: number; docId: string; docTitle: string; chunkIdx: number; start: number; end: number; snippet: string; score: number };
export type AskResult = { text: string; sources: Source[]; cited: number[] };

export type Note = { id: string; docId: string | null; docTitle: string; quote: string; text: string; offset: number | null; createdAt: string };

/** A passage to show in the reader: character offsets into the document text. */
export type Focus = { start: number; end: number; key: number };

/** Paragraph spans split on blank lines (mirrors backend/src/lib/library/text.ts). */
export function paragraphs(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  const re = /\n\s*\n/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ start: last, end: m.index });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ start: last, end: text.length });
  return out.filter((p) => text.slice(p.start, p.end).trim().length > 0);
}

export const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const readMinutes = (words: number) => Math.max(1, Math.round(words / 180));

export const KIND_LABEL: Record<LibDoc["kind"], string> = { pdf: "PDF", txt: "Text file", md: "Markdown", paste: "Pasted" };

/** Serif reading face: a text serif (not the display italic) for long reading, with Kannada fallback. */
export const READING_FONT = '"Iowan Old Style", "Charter", "Palatino Linotype", "Book Antiqua", Georgia, "Noto Sans Kannada Variable", serif';
