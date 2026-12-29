import { describe, expect, it } from "vitest";
import { ankiTag, cardBack, csvField, csvRow, toAnkiCsv } from "./anki";

const BOM = String.fromCharCode(0xfeff);

describe("CSV escaping", () => {
  it("leaves plain fields alone", () => {
    expect(csvField("brave")).toBe("brave");
    expect(csvField(null)).toBe("");
  });
  it("quotes commas, quotes and newlines (RFC 4180)", () => {
    expect(csvField("a, b")).toBe('"a, b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField("line1\nline2")).toBe('"line1\nline2"');
    expect(csvField(" padded ")).toBe('" padded "');
    expect(csvRow(["x", "y,z", ""])).toBe('x,"y,z",');
  });
  it("neutralises spreadsheet formulas", () => {
    expect(csvField("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvField("-5")).toBe("'-5");
  });
  it("keeps Kannada intact", () => {
    expect(csvField("ಧೈರ್ಯಶಾಲಿ")).toBe("ಧೈರ್ಯಶಾಲಿ");
  });
});

describe("Anki export", () => {
  it("starts with a UTF-8 BOM and Anki headers, uses CRLF", () => {
    const csv = toAnkiCsv([{ front: "brave", meaning: "not afraid, bold", kannada: "ಧೈರ್ಯಶಾಲಿ", example: 'She was "brave".', tags: ["Akshara Loka", "word"] }]);
    expect(csv.startsWith(BOM + "#separator:comma\r\n")).toBe(true);
    expect(csv).toContain("#columns:front,back,tags\r\n");
    const row = csv.split("\r\n")[4];
    expect(row).toBe('brave,"not afraid, bold<br>ಧೈರ್ಯಶಾಲಿ<br><i>She was ""brave"".</i>",akshara_loka word');
    expect(csv.endsWith("\r\n")).toBe(true);
  });
  it("escapes HTML on the back and cleans tags", () => {
    expect(cardBack({ meaning: "a < b", example: "x & y" })).toBe("a &lt; b<br><i>x &amp; y</i>");
    expect(ankiTag("  Interview Phrases! ")).toBe("interview_phrases");
  });
});
