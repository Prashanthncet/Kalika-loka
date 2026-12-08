import { describe, expect, it } from "vitest";
import { extractFile, stripMarkdown, titleFrom } from "./ingest";

/** Build a minimal one-page PDF with a correct xref table. */
function makePdf(lines: string[]) {
  const content = "BT /F1 12 Tf 72 720 Td 14 TL " + lines.map((l) => `(${l}) Tj T*`).join(" ") + " ET";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(out);
}

describe("extractFile", () => {
  it("reads text from a PDF", async () => {
    const r = await extractFile(
      "notes.pdf",
      makePdf(["The water cycle moves water between the sea, the air and the land.", "Heat from the sun makes water evaporate and rise as vapour into clouds."]),
    );
    expect(r.kind).toBe("pdf");
    expect(r.pages).toBe(1);
    expect(r.text).toContain("water cycle");
  });

  it("rejects a PDF without a text layer", async () => {
    await expect(extractFile("scan.pdf", makePdf([]))).rejects.toMatchObject({ code: "pdf_no_text" });
  });

  it("reads TXT and rejects other types", async () => {
    const r = await extractFile("a.txt", new TextEncoder().encode("hello there"));
    expect(r).toEqual({ text: "hello there", kind: "txt" });
    await expect(extractFile("a.docx", new Uint8Array([1, 2, 3]))).rejects.toMatchObject({ code: "unsupported_type" });
  });
});

describe("markdown and titles", () => {
  it("strips markdown syntax but keeps words", () => {
    expect(stripMarkdown("# Title\n\nSome **bold** [link](http://x) text\n- item")).toBe("Title\n\nSome bold link text\n• item");
  });
  it("uses the first meaningful line as title", () => {
    expect(titleFrom("\nThe Water Cycle\nbody", "file")).toBe("The Water Cycle");
    expect(titleFrom("x".repeat(200), "file")).toBe("file");
  });
});
