/**
 * The learner's "recap": the few true facts shown after they scratch their profile card.
 * Pure, so every number can be tested. Minutes are estimates (see EST_MINUTES), and days are UTC
 * days, the same ones streaks use.
 */
import { EST_MINUTES } from "./learning";

/** One row per (day, activity type). */
export type RecapRow = { day: string; type: string; n: number; first: Date };
export type RecapLabel = (type: string) => { label: string; href: string };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const minutesOf = (r: RecapRow) => r.n * (EST_MINUTES[r.type] ?? 1);

export function buildRecap(rows: RecapRow[], joinedAt: Date, label: RecapLabel, now = new Date()) {
  const practice = rows.filter((r) => r.type !== "mission"); // the mission itself is a reward, not practice
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const inMonth = practice.filter((r) => r.day.startsWith(prefix));

  const byWeekday = new Map<number, number>();
  for (const r of practice) {
    const d = new Date(`${r.day}T00:00:00Z`).getUTCDay();
    byWeekday.set(d, (byWeekday.get(d) ?? 0) + minutesOf(r));
  }
  const weekdays = [...byWeekday].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const [top, second] = weekdays;
  const morePct = top && second && second[1] > 0 ? Math.round(((top[1] - second[1]) / second[1]) * 100) : 0;

  const byType = new Map<string, { count: number; minutes: number; first: Date }>();
  for (const r of practice) {
    const f = byType.get(r.type) ?? { count: 0, minutes: 0, first: r.first };
    f.count += r.n;
    f.minutes += minutesOf(r);
    if (r.first < f.first) f.first = r.first;
    byType.set(r.type, f);
  }
  const features = [...byType]
    .map(([type, f]) => ({ type, ...label(type), count: f.count, minutes: Math.round(f.minutes), firstAt: f.first.toISOString() }))
    .sort((a, b) => b.minutes - a.minutes || b.count - a.count || a.type.localeCompare(b.type));

  return {
    joinedAt: joinedAt.toISOString(),
    totalMinutes: Math.round(practice.reduce((s, r) => s + minutesOf(r), 0)),
    month: {
      name: MONTHS[month],
      percentGone: Math.round((now.getUTCDate() / daysInMonth) * 100),
      daysGone: now.getUTCDate(),
      daysPractised: new Set(inMonth.map((r) => r.day)).size,
      minutes: Math.round(inMonth.reduce((s, r) => s + minutesOf(r), 0)),
    },
    weekday: top ? { name: WEEKDAYS[top[0]], minutes: Math.round(top[1]), morePercent: morePct > 0 ? morePct : null } : null,
    features: features.slice(0, 8),
  };
}
