/**
 * Minimal RFC 5545 calendar writer: CRLF line endings, 75-octet line folding, TEXT escaping, UTC times.
 */
export interface IcsEvent {
  uid: string;
  start: Date;
  minutes: number;
  summary: string;
  description?: string;
  url?: string;
}

export const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Fold a content line to ≤75 octets (UTF-8), continuation lines start with one space. Never splits a character. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = parts.length ? 74 : 75; // continuation lines carry a leading space
    if (bytes + b > limit) {
      parts.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

export function buildIcs(events: IcsEvent[], now = new Date(), name = "Akshara Loka study plan"): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Akshara Loka//Study path//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${escapeText(name)}`];
  for (const e of events) {
    const end = new Date(e.start.getTime() + e.minutes * 60_000);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${icsDate(now)}`,
      `DTSTART:${icsDate(e.start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${escapeText(e.summary)}`,
      ...(e.description ? [`DESCRIPTION:${escapeText(e.description)}`] : []),
      ...(e.url ? [`URL:${e.url}`] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:-PT10M",
      `DESCRIPTION:${escapeText(e.summary)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/**
 * Start times for the next `days` days at local HH:MM. `tzOffsetMin` is the browser's getTimezoneOffset()
 * (minutes to ADD to local time to get UTC; India is -330). If today's slot has passed, start tomorrow.
 */
export function nextSessions(time: string, tzOffsetMin: number, days = 7, now = new Date()): Date[] {
  const [h, m] = time.split(":").map(Number);
  const localNow = new Date(now.getTime() - tzOffsetMin * 60_000); // wall-clock as if UTC
  const out: Date[] = [];
  for (let d = 0; out.length < days && d < days + 1; d++) {
    const wall = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate() + d, h, m);
    const utc = new Date(wall + tzOffsetMin * 60_000);
    if (utc.getTime() > now.getTime()) out.push(utc);
  }
  return out;
}
