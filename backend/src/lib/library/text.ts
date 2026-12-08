/**
 * Pure helpers for the document library: text clean-up, chunking, retrieval and citation mapping.
 * No I/O here so they are easy to unit test.
 */

export type Chunk = { idx: number; text: string; start: number; end: number };

/** Normalise extracted/pasted text: unify newlines, drop control chars, collapse runs of blank lines and spaces. */
export function cleanText(raw: string) {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;

/** Paragraph spans [start, end) in the text, split on blank lines. */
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

/** Split a long span at sentence (or word) boundaries into pieces of at most `size` chars. */
function splitLong(text: string, start: number, end: number, size: number) {
  const out: { start: number; end: number }[] = [];
  let s = start;
  while (end - s > size) {
    const window = text.slice(s, s + size);
    let cut = Math.max(window.lastIndexOf(". "), window.lastIndexOf("? "), window.lastIndexOf("! "), window.lastIndexOf("\n"));
    if (cut < size * 0.4) cut = window.lastIndexOf(" ");
    if (cut < size * 0.4) cut = size - 1;
    out.push({ start: s, end: s + cut + 1 });
    s = s + cut + 1;
    while (s < end && /\s/.test(text[s])) s++;
  }
  if (end > s) out.push({ start: s, end });
  return out;
}

/**
 * Chunk by paragraph: paragraphs are packed together up to ~`size` chars; very long paragraphs are split at
 * sentence ends. Each chunk after the first starts with up to `overlap` chars from the end of the previous one
 * (snapped to a word start) so an answer that straddles a boundary is still retrievable.
 */
export function chunkText(text: string, size = 800, overlap = 150): Chunk[] {
  const units = paragraphs(text).flatMap((p) => splitLong(text, p.start, p.end, size));
  const spans: { start: number; end: number }[] = [];
  let cur: { start: number; end: number } | null = null;
  for (const u of units) {
    if (cur && u.end - cur.start <= size) cur.end = u.end;
    else {
      if (cur) spans.push(cur);
      cur = { ...u };
    }
  }
  if (cur) spans.push(cur);
  return spans.map((sp, idx) => {
    let start = sp.start;
    if (idx > 0 && overlap > 0) {
      const prevEnd = spans[idx - 1].end;
      let o = Math.max(spans[idx - 1].start, prevEnd - overlap);
      while (o < prevEnd && !/\s/.test(text[o - 1] ?? " ")) o++; // snap to a word start
      if (o < prevEnd) start = o;
    }
    return { idx, start, end: sp.end, text: text.slice(start, sp.end).trim() };
  });
}

/** Cosine top-k over stored vectors. Items without a vector are skipped. */
export function topK<T extends { vector?: number[] | null }>(query: number[], items: T[], k: number, sim: (a: number[], b: number[]) => number): (T & { score: number })[] {
  return items
    .filter((it) => it.vector && it.vector.length === query.length)
    .map((it) => ({ ...it, score: sim(query, it.vector as number[]) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Plain cosine similarity (same as providers/embed.cosine; duplicated so this file stays dependency-free). */
export function cosineSim(a: number[], b: number[]) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) || 1);
}

/**
 * Citation numbers used in an answer, in first-use order, limited to 1..n.
 * Accepts "[1]", "[1, 3]", "[1][2]", "[2-3]" and "[Source 2]".
 */
export function citedSources(answer: string, n: number): number[] {
  const seen: number[] = [];
  for (const m of answer.matchAll(/\[(?:sources?\s*)?(\d+(?:\s*[-–,]\s*\d+)*)\]/gi)) {
    for (const part of m[1].split(/\s*,\s*/)) {
      const range = part.split(/\s*[-–]\s*/).map(Number);
      const [a, b = a] = range;
      for (let i = a; i <= b && i - a < 10; i++) if (i >= 1 && i <= n && !seen.includes(i)) seen.push(i);
    }
  }
  return seen;
}

/** A short snippet for a source card: the chunk's first ~`len` chars, cut at a word boundary. */
export function snippet(text: string, len = 220) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= len) return t;
  const cut = t.lastIndexOf(" ", len);
  return t.slice(0, cut > len * 0.6 ? cut : len) + "…";
}

/**
 * A representative excerpt of a long document for one small LLM call: the whole text when short, otherwise
 * the opening plus evenly spaced chunks, up to `max` chars.
 */
export function excerpt(text: string, chunks: { text: string }[], max = 5000) {
  if (text.length <= max) return text;
  if (chunks.length <= 1) return text.slice(0, max);
  const per = 700;
  const slots = Math.max(2, Math.floor(max / per));
  const picks: string[] = [];
  for (let i = 0; i < slots; i++) {
    const c = chunks[Math.round((i * (chunks.length - 1)) / (slots - 1))];
    const t = c.text.slice(0, per);
    if (!picks.includes(t)) picks.push(t);
  }
  return picks.join("\n…\n").slice(0, max);
}

/** Escape user input for a MongoDB $regex. */
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
