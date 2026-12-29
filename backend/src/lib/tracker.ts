import type { Types } from "mongoose";
import { EST_MINUTES, levelInfo, streak, utcDay, xpTotal } from "./learning";
import { ClassroomDebate, ClassroomLesson } from "./models/classroom";
import { Activity, Lesson, LessonProgress, Mistake, Vocab, Writing } from "./models/content";
import { LibraryDoc } from "./models/library";
import { MissionRun } from "./models/mission";
import { SpeakingSession } from "./models/content";
import { TalkSession } from "./models/talk";
import { nextUtcMidnight } from "./mission";

/** What each Activity type is called in the app and where it lives. */
export const FEATURE_LABEL: Record<string, { label: string; href: string }> = {
  talk: { label: "Talk", href: "/talk" },
  speaking: { label: "Role-play", href: "/speak" },
  pronunciation: { label: "Pronounce", href: "/pronounce" },
  drill: { label: "Pronounce drills", href: "/pronounce" },
  writing: { label: "Write", href: "/write" },
  game: { label: "Games", href: "/games" },
  lesson_question: { label: "Grammar lessons", href: "/learn" },
  vocabulary: { label: "Flashcards", href: "/vocabulary" },
  translate: { label: "Translate", href: "/translate" },
  tutor: { label: "AI tutor", href: "/tutor" },
  interview: { label: "Interview", href: "/interview" },
  classroom: { label: "Classroom", href: "/classroom" },
  library: { label: "Library", href: "/library" },
  mistake_review: { label: "Mistake book", href: "/mistakes" },
  placement: { label: "Level test", href: "/path" },
  daily_phrase: { label: "Daily phrase", href: "/dashboard" },
  mission: { label: "Daily mission", href: "/mission" },
};
const label = (t: string) => FEATURE_LABEL[t]?.label ?? t;

/** Longest run of consecutive days in a list of YYYY-MM-DD strings. */
export function bestStreak(days: string[]) {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const d of sorted) {
    const n = Math.floor(Date.parse(`${d}T00:00:00Z`) / 86_400_000);
    run = prev && n === prev + 1 ? run + 1 : 1;
    prev = n;
    best = Math.max(best, run);
  }
  return best;
}

/**
 * One learner's complete learning record: what they practise, how much, how they are doing, mission history.
 * Used by the student's own page and by the admin per-user view. Counts are practice evidence, not an exam score.
 */
export async function buildTracker(userId: Types.ObjectId) {
  const now = new Date();
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const since7 = utcDay(new Date(Date.now() - 6 * 86_400_000));
  const [byType, recentDays, recent, allDays, lessonTotal, progress, vocabAll, vocabMastered, vocabDue, mistakeOpen, mistakeMastered, mistakeCats, runs, counts] = await Promise.all([
    Activity.aggregate<{ _id: string; n: number; last: Date; last7: number }>([
      { $match: { userId } },
      { $group: { _id: "$type", n: { $sum: 1 }, last: { $max: "$createdAt" }, last7: { $sum: { $cond: [{ $gte: ["$day", since7] }, 1, 0] } } } },
    ]),
    Activity.aggregate<{ _id: { day: string; type: string }; n: number }>([
      { $match: { userId, createdAt: { $gte: since30 } } },
      { $group: { _id: { day: "$day", type: "$type" }, n: { $sum: 1 } } },
    ]),
    Activity.find({ userId }, { type: 1, detail: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(25).lean(),
    Activity.aggregate<{ _id: string }>([{ $match: { userId } }, { $group: { _id: "$day" } }]),
    Lesson.countDocuments({ published: true }),
    LessonProgress.find({ userId }, { mastered: 1, answered: 1, correct: 1 }).lean(),
    Vocab.countDocuments({ userId }),
    Vocab.countDocuments({ userId, mastery: { $gte: 4 } }),
    Vocab.countDocuments({ userId, nextReviewAt: { $lte: now } }),
    Mistake.countDocuments({ userId, mastered: false }),
    Mistake.countDocuments({ userId, mastered: true }),
    Mistake.aggregate<{ _id: string; n: number }>([{ $match: { userId } }, { $group: { _id: "$category", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]),
    MissionRun.find({ userId }).sort({ seq: -1 }).limit(60).lean(),
    Promise.all([
      TalkSession.countDocuments({ userId }),
      SpeakingSession.countDocuments({ userId }),
      ClassroomLesson.countDocuments({ userId, status: "finished" }),
      ClassroomDebate.countDocuments({ userId, status: "finished" }),
      LibraryDoc.countDocuments({ userId }),
      Writing.countDocuments({ userId }),
    ]),
  ]);

  const typeCounts = Object.fromEntries(byType.map((t) => [t._id, t.n]));
  const mastered = progress.filter((p) => p.mastered).length;
  const xp = xpTotal(typeCounts, mastered);
  const days = allDays.map((d) => d._id);
  const features = byType
    .map((t) => ({
      type: t._id,
      label: label(t._id),
      href: FEATURE_LABEL[t._id]?.href ?? "/dashboard",
      count: t.n,
      minutes: Math.round(t.n * (EST_MINUTES[t._id] ?? 1)),
      last7: t.last7,
      lastAt: t.last,
    }))
    .filter((f) => f.type !== "mission")
    .sort((a, b) => b.count - a.count);
  const notUsed = Object.keys(FEATURE_LABEL)
    .filter((k) => !typeCounts[k] && !["mission", "daily_phrase", "drill"].includes(k))
    .map((k) => ({ type: k, label: label(k), href: FEATURE_LABEL[k].href }));

  const timeline: { day: string; count: number; minutes: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = utcDay(new Date(Date.now() - i * 86_400_000));
    const rows = recentDays.filter((r) => r._id.day === d);
    timeline.push({ day: d, count: rows.reduce((s, r) => s + r.n, 0), minutes: Math.round(rows.reduce((s, r) => s + r.n * (EST_MINUTES[r._id.type] ?? 1), 0)) });
  }

  const finished = runs.filter((r) => r.completedAt);
  const skipped = runs.filter((r) => r.skippedAt);
  const open = runs.find((r) => !r.completedAt && !r.skippedAt) ?? null;
  const tasksDone = (r: (typeof runs)[number]) => r.tasks.filter((t) => t.doneAt).length;
  const stageReached = (r: (typeof runs)[number]) => {
    const firstOpen = r.tasks.find((t) => !t.doneAt);
    return r.completedAt ? "hard" : (firstOpen?.stage ?? "easy");
  };
  const [talkSessions, roleSessions, classes, debates, libraryDocs, writings] = counts;

  return {
    summary: {
      ...levelInfo(xp),
      streak: streak(days),
      bestStreak: bestStreak(days),
      activeDays: days.length,
      activeDays30: timeline.filter((d) => d.count > 0).length,
      totalPractice: byType.filter((t) => t._id !== "mission").reduce((s, t) => s + t.n, 0),
      estMinutes: features.reduce((s, f) => s + f.minutes, 0),
      estMinutes7: Math.round(timeline.slice(-7).reduce((s, d) => s + d.minutes, 0)),
      lastActiveAt: recent[0]?.createdAt ?? null,
    },
    features,
    notUsed,
    learning: {
      lessons: { total: lessonTotal, started: progress.length, mastered, answered: progress.reduce((s, p) => s + (p.answered ?? 0), 0), correct: progress.reduce((s, p) => s + (p.correct ?? 0), 0) },
      words: { saved: vocabAll, wellKnown: vocabMastered, dueNow: vocabDue },
      mistakes: { open: mistakeOpen, fixed: mistakeMastered, top: mistakeCats.map((c) => ({ category: c._id, count: c.n })) },
      made: { talkSessions, roleSessions, classes, debates, libraryDocs, writings },
    },
    missions: {
      completed: finished.length,
      skipped: skipped.length,
      xp: finished.reduce((s, r) => s + (r.xp ?? 0), 0),
      open: open ? { seq: open.seq, done: tasksDone(open), total: open.tasks.length, stage: stageReached(open), openedDay: open.day } : null,
      nextAt: !open && runs[0] && utcDay((runs[0].completedAt ?? runs[0].skippedAt) as Date) >= utcDay() ? nextUtcMidnight().toISOString() : null,
      history: runs.slice(0, 30).map((r) => ({
        seq: r.seq,
        day: r.day,
        status: r.completedAt ? "completed" : r.skippedAt ? "skipped" : "open",
        done: tasksDone(r),
        total: r.tasks.length,
        stage: stageReached(r),
        features: r.tasks.filter((t) => t.kind !== "warmup").map((t) => ({ kind: t.kind, stage: t.stage, done: !!t.doneAt })),
        settledAt: r.completedAt ?? r.skippedAt ?? null,
      })),
    },
    timeline,
    recent: recent.map((a) => ({ type: a.type, label: label(a.type), detail: a.detail ?? "", at: a.createdAt })),
  };
}
