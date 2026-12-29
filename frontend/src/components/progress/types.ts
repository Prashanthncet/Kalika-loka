export type Stage = "easy" | "medium" | "hard";
export type Tracker = {
  summary: { level: number; xp: number; intoLevel: number; levelSize: number; toNext: number; streak: number; bestStreak: number; activeDays: number; activeDays30: number; totalPractice: number; estMinutes: number; estMinutes7: number; lastActiveAt: string | null };
  features: { type: string; label: string; href: string; count: number; minutes: number; last7: number; lastAt: string }[];
  notUsed: { type: string; label: string; href: string }[];
  learning: {
    lessons: { total: number; started: number; mastered: number; answered: number; correct: number };
    words: { saved: number; wellKnown: number; dueNow: number };
    mistakes: { open: number; fixed: number; top: { category: string; count: number }[] };
    made: { talkSessions: number; roleSessions: number; classes: number; debates: number; libraryDocs: number; writings: number };
  };
  missions: {
    completed: number;
    skipped: number;
    xp: number;
    open: { seq: number; done: number; total: number; stage: Stage; openedDay: string } | null;
    nextAt: string | null;
    history: { seq: number; day: string; status: "completed" | "skipped" | "open"; done: number; total: number; stage: Stage; features: { kind: string; stage: Stage; done: boolean }[]; settledAt: string | null }[];
  };
  timeline: { day: string; count: number; minutes: number }[];
  recent: { type: string; label: string; detail: string; at: string }[];
};

export function ago(iso: string | null | undefined): string {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
export const shortDate = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
