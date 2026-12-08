/**
 * Anki / spreadsheet export for flashcards: columns front,back,tags (Anki import headers on top);
 * a UTF-8 byte-order mark makes Excel open Kannada text correctly (Anki ignores it).
 */

export const BOM = "\uFEFF";

/** RFC 4180 field: quote when it holds a comma, quote, CR or LF (or leading/trailing spaces); double inner quotes. */
export function csvField(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formulas (=, +, -, @ at the start) so an exported card cannot run in Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const csvRow = (fields: unknown[]) => fields.map(csvField).join(",");

/** Anki tags are space-separated and cannot contain spaces. */
export const ankiTag = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\p{L}\p{N}_:-]/gu, "");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type CardSource = { front: string; meaning?: string; kannada?: string; example?: string; tags: string[] };

/** Back of the card: meaning, Kannada and example on separate lines (Anki renders <br>). */
export function cardBack(c: Omit<CardSource, "front" | "tags">) {
  return [c.meaning, c.kannada, c.example ? `<i>${esc(c.example)}</i>` : ""]
    .map((x, i) => (i < 2 && x ? esc(x) : x))
    .filter((x) => x && x.trim())
    .join("<br>");
}

export function toAnkiCsv(cards: CardSource[]) {
  // Anki (2.1.55+) reads these "#" header lines: comma separated, HTML allowed, named columns, tags in column 3.
  const header = ["#separator:comma", "#html:true", "#columns:front,back,tags", "#tags column:3"];
  const lines = [...header, ...cards.map((c) => csvRow([c.front, cardBack(c), c.tags.map(ankiTag).filter(Boolean).join(" ")]))];
  return BOM + lines.join("\r\n") + "\r\n";
}
