/**
 * The profile surface is its own "espresso at night" stage in both light and dark mode, so the card and
 * the recap look the same everywhere. Text colours are chosen for 4.5:1 on the surfaces they sit on.
 */
export const PC = {
  stage: "#120b07",
  card: "#2a1b12",
  cardEdge: "#3b281b",
  stub: "#3a2519",
  sheet: "#0c0705",
  tile: "#1d130d",
  cream: "#f4eee4",
  muted: "#bcab99",
  accent: "#e29358",
  terracotta: "#b45f2b",
  green: "#63dd8d",
} as const;

export type Recap = {
  joinedAt: string;
  totalMinutes: number;
  month: { name: string; percentGone: number; daysGone: number; daysPractised: number; minutes: number };
  weekday: { name: string; minutes: number; morePercent: number | null } | null;
  features: { type: string; label: string; href: string; count: number; minutes: number; firstAt: string }[];
};

export type LearnerProfile = { id: string; name: string; joinedAt: string };

/** "27 Dec 2026". Fixed locale and time zone, so server and browser print the same thing. */
export const shortDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** A stable learner number from the account id (display only). */
export const learnerNumber = (id: string) => String(parseInt(id.slice(-10), 16) % 100_000_000_000 || 0).padStart(11, "0");

export const hoursMinutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} ${m === 1 ? "minute" : "minutes"}`);
