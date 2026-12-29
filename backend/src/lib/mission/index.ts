import type { Types } from "mongoose";
import { isNativeLang, type NativeLang } from "../languages";
import { levelInfo, streak, utcDay, XP_PER, xpTotal } from "../learning";
import { Activity, LessonProgress, Mistake } from "../models/content";
import { LibraryDoc } from "../models/library";
import { MissionRun, type MissionRunDoc, type MissionStage, type MissionTask } from "../models/mission";
import type { Doc } from "../models/define";
import { logActivity } from "../services";
import { cleanScript, translateCached } from "../translate-cache";
import { dayNumber, hash, pickPhrases } from "./phrases";
import { buildTasks, signatureOf, STAGE_BLURB, STAGE_LABEL, STAGES, MISSION_TOPICS, WARMUP_KIND } from "./tasks";

export { MISSION_TOPICS, STAGE_LABEL, STAGES };

/* ───────────── Pure helpers (unit-tested) ───────────── */

export const MISSION_XP = XP_PER.mission;
export const MISSION_PHRASES = 5;
/** At most this many other students may hold a mission that looks identical on the same day. */
export const MAX_TWINS = 2;

/** Warm-up is finished when every phrase index has been passed or skipped. */
export const warmupFinished = (done: number[], count: number) => count > 0 && Array.from({ length: count }, (_, i) => i).every((i) => done.includes(i));

/** Today's Talk topic (deterministic by day); kept for tests and tools. */
export function pickTopic(day: string, topics = MISSION_TOPICS, seed = "") {
  const d = dayNumber(day);
  const order = [...topics].sort((a, b) => hash(`t:${seed}:${a}`) - hash(`t:${seed}:${b}`));
  return order[((d % order.length) + order.length) % order.length];
}

export const missionLang = (supportLanguage: unknown): NativeLang => (isNativeLang(supportLanguage) ? supportLanguage : "kn");

type Row = Doc<MissionRunDoc>;
export const isOpen = (m: { completedAt?: Date | null; skippedAt?: Date | null }) => !m.completedAt && !m.skippedAt;
const settledAt = (m: Row) => m.completedAt ?? m.skippedAt ?? null;

/** The index of the first task that is not done (-1 when all are). */
export const currentIndex = (tasks: { doneAt?: Date | null }[]) => tasks.findIndex((t) => !t.doneAt);

/** Midnight (UTC) that starts tomorrow. */
export const nextUtcMidnight = (now = new Date()) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));

/* ───────────── Data ───────────── */

type MissionUser = { _id: Types.ObjectId; level?: string | null; supportLanguage?: string | null };

/** Same filter as GET /mistakes/due. */
export const reviewDue = (userId: Types.ObjectId) =>
  Mistake.countDocuments({ userId, mastered: false, corrected: { $nin: ["", null] }, nextReviewAt: { $lte: new Date() } });

/** Streak and XP/level exactly as GET /learning/today computes them. */
export async function learnerProgress(userId: Types.ObjectId) {
  const since = new Date(Date.now() - 60 * 86_400_000);
  const [acts, grouped, mastered] = await Promise.all([
    Activity.find({ userId, createdAt: { $gte: since } }, { day: 1 }).lean(),
    Activity.aggregate<{ _id: string; n: number }>([{ $match: { userId } }, { $group: { _id: "$type", n: { $sum: 1 } } }]),
    LessonProgress.countDocuments({ userId, mastered: true }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g._id, g.n]));
  return { streak: streak([...new Set(acts.map((a) => a.day))]), ...levelInfo(xpTotal(counts, mastered)) };
}

/** Builds and saves mission number `seq` (race-safe: the unique {userId, seq} index decides). */
async function createMission(user: MissionUser, seq: number): Promise<Row> {
  const day = utcDay();
  const level = user.level ?? "beginner";
  const [due, library] = await Promise.all([reviewDue(user._id), LibraryDoc.countDocuments({ userId: user._id })]);
  const el = { review: due > 0, library: library > 0, reviewDue: due };
  let tasks: MissionTask[] = [];
  let phrases: string[] = [];
  let signature = "";
  // A student-specific seed already makes missions differ. This loop guarantees it: if 3 other students already
  // hold an identical mission today, change the salt and build again.
  for (let salt = 0; salt < 6; salt++) {
    const seed = salt ? `${user._id}:${salt}` : String(user._id);
    tasks = buildTasks({ seed, seq, day, level, el });
    phrases = pickPhrases(level, day, MISSION_PHRASES, `${seed}:${seq}`);
    signature = signatureOf(tasks, phrases);
    const twins = await MissionRun.countDocuments({ day, signature, userId: { $ne: user._id } });
    if (twins < MAX_TWINS) break;
  }
  const now = new Date();
  tasks = tasks.map((t, i) => ({ ...t, unlockedAt: i === 0 ? now : null, doneAt: null }));
  const init: Partial<MissionRunDoc> = {
    seq,
    day,
    level,
    lang: missionLang(user.supportLanguage),
    signature,
    phrases: phrases.map((en) => ({ en, native: "" })),
    warmupPassed: [],
    warmupDone: [],
    tasks,
    startedAt: now,
    completedAt: null,
    skippedAt: null,
    xp: 0,
  };
  try {
    return (await MissionRun.findOneAndUpdate({ userId: user._id, seq }, { $setOnInsert: init }, { upsert: true, new: true }).lean()) as Row;
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    return (await MissionRun.findOne({ userId: user._id, seq }).lean()) as Row;
  }
}

/**
 * The learner's current mission.
 *  - an unfinished mission stays current, however many days old (it blocks the next one);
 *  - once it is finished (or skipped) the next mission opens on the next UTC day, until then `waiting` is true.
 */
export async function currentMission(user: MissionUser): Promise<{ mission: Row; waiting: boolean }> {
  const last = (await MissionRun.findOne({ userId: user._id }).sort({ seq: -1 }).lean()) as Row | null;
  if (last && isOpen(last)) return { mission: last, waiting: false };
  const at = last ? settledAt(last) : null;
  if (last && at && utcDay(at) >= utcDay()) return { mission: last, waiting: true };
  return { mission: await createMission(user, (last?.seq ?? 0) + 1), waiting: false };
}

/** Fills in missing meanings (model or cache). Never throws: on failure the phrases keep native "" and the next GET retries. */
export async function fillNatives(m: Row): Promise<Row> {
  const lang = missionLang(m.lang);
  const good = (n?: string) => !!n && cleanScript(n, lang);
  if (m.phrases.every((p) => good(p.native))) return m;
  try {
    const natives = await translateCached(
      m.phrases.map((p) => p.en),
      lang,
    );
    const phrases = m.phrases.map((p, i) => ({ en: p.en, native: good(p.native) ? p.native : good(natives[i]) ? natives[i] : "" }));
    await MissionRun.updateOne({ _id: m._id }, { $set: { phrases } });
    return { ...m, phrases };
  } catch (e) {
    console.error("[mission] translation failed:", e instanceof Error ? e.message : e);
    return m;
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const evidence = (userId: Types.ObjectId, t: MissionTask) => ({
  userId,
  type: { $in: t.types },
  createdAt: { $gte: t.unlockedAt ?? new Date(0) },
  ...(t.detail ? { detail: { $regex: `^${escapeRe(t.detail)}` } } : {}),
});

/** When the task was finished (the time of the activity that completed it), or null if it is not finished yet. */
async function taskDoneAt(m: Row, t: MissionTask): Promise<Date | null> {
  if (t.kind === WARMUP_KIND) return warmupFinished(m.warmupDone, m.phrases.length) ? new Date() : null;
  if (t.kind === "review" && (await reviewDue(m.userId)) === 0) return new Date(); // nothing left to fix
  const hits = await Activity.find(evidence(m.userId, t), { createdAt: 1 }).sort({ createdAt: 1 }).limit(t.need).lean();
  return hits.length >= t.need ? (hits[hits.length - 1].createdAt as Date) : null;
}

/** How much of the task is done so far (0..need). */
async function taskProgress(m: Row, t: MissionTask): Promise<number> {
  if (t.kind === WARMUP_KIND) return Math.min(t.need, m.warmupDone.length);
  return Math.min(t.need, await Activity.countDocuments(evidence(m.userId, t)));
}

/**
 * Looks at the learner's real activity and ticks the tasks they have finished, strictly in order: a task only counts
 * activity done after it was unlocked. Completes the mission when the last task is ticked (XP is logged exactly once).
 */
export async function evaluate(m: Row): Promise<{ mission: Row; completedNow: boolean }> {
  if (!isOpen(m)) return { mission: m, completedNow: false };
  const tasks = m.tasks.map((t) => ({ ...t }));
  let changed = false;
  for (let i = 0; i < tasks.length; i++) {
    const t = tasks[i];
    if (t.doneAt) continue;
    if (!t.unlockedAt) {
      t.unlockedAt = i === 0 ? m.startedAt : (tasks[i - 1].doneAt ?? null);
      changed = true;
    }
    const at = await taskDoneAt({ ...m, tasks }, t);
    if (!at) break;
    t.doneAt = at;
    if (tasks[i + 1]) tasks[i + 1].unlockedAt = at;
    changed = true;
  }
  let mission: Row = { ...m, tasks };
  if (changed) await MissionRun.updateOne({ _id: m._id, completedAt: null, skippedAt: null }, { $set: { tasks } });
  let completedNow = false;
  if (tasks.every((t) => t.doneAt)) {
    const now = new Date();
    const r = await MissionRun.updateOne({ _id: m._id, completedAt: null, skippedAt: null }, { $set: { completedAt: now, xp: MISSION_XP } });
    if (r.modifiedCount === 1) {
      completedNow = true;
      mission = { ...mission, completedAt: now, xp: MISSION_XP };
      await logActivity(m.userId, "mission", `day ${m.seq}`);
    }
  }
  return { mission, completedNow };
}

/** Records a warm-up attempt (passed or skipped), then re-checks the mission. */
export async function recordWarmup(m: Row, index: number, passed: boolean): Promise<{ mission: Row; completedNow: boolean }> {
  const add: Record<string, number> = { warmupDone: index };
  if (passed) add.warmupPassed = index;
  const fresh = ((await MissionRun.findOneAndUpdate({ _id: m._id, completedAt: null, skippedAt: null }, { $addToSet: add }, { new: true }).lean()) as Row | null) ?? m;
  return evaluate(fresh);
}

/** "Skip this day": gives up the open mission (no XP). The next mission opens tomorrow. */
export async function skipMission(m: Row): Promise<Row> {
  await MissionRun.updateOne({ _id: m._id, completedAt: null, skippedAt: null }, { $set: { skippedAt: new Date() } });
  return ((await MissionRun.findById(m._id).lean()) as Row | null) ?? m;
}

/**
 * Called when a Talk or Role-play session ends: re-checks the open mission so the tick (and the celebration) are
 * there when the learner comes back. Never throws: a mission problem must not break the route that called it.
 */
export async function markMissionStep(userId: Types.ObjectId, _step?: string): Promise<void> {
  try {
    const m = (await MissionRun.findOne({ userId }).sort({ seq: -1 }).lean()) as Row | null;
    if (m && isOpen(m)) await evaluate(m);
  } catch (e) {
    console.error("[mission] markMissionStep failed:", e instanceof Error ? e.message : e);
  }
}

/** The state object every mission endpoint returns. */
export async function missionState(m: Row, opts: { waiting?: boolean; completedNow?: boolean } = {}) {
  const [due, prog] = await Promise.all([reviewDue(m.userId), learnerProgress(m.userId)]);
  const open = isOpen(m);
  const cur = open ? currentIndex(m.tasks) : -1;
  const haves = new Map<number, number>();
  if (cur >= 0) haves.set(cur, await taskProgress(m, m.tasks[cur]));
  const passed = new Set(m.warmupPassed ?? []);
  const done = new Set(m.warmupDone ?? []);
  const tasks = m.tasks.map((t, i) => ({
    key: t.key,
    kind: t.kind,
    stage: t.stage,
    title: t.title,
    hint: t.hint,
    href: t.href,
    need: t.need,
    minutes: t.minutes,
    done: !!t.doneAt,
    current: i === cur,
    locked: open && cur >= 0 && i > cur,
    have: t.doneAt ? t.need : (haves.get(i) ?? 0),
  }));
  const stages = STAGES.map((key) => {
    const list = tasks.filter((t) => t.stage === key);
    const prior = STAGES.slice(0, STAGES.indexOf(key)).flatMap((k) => tasks.filter((t) => t.stage === k));
    return {
      key,
      label: STAGE_LABEL[key as MissionStage],
      blurb: STAGE_BLURB[key as MissionStage],
      tasks: list,
      done: list.length > 0 && list.every((t) => t.done),
      locked: open && prior.some((t) => !t.done),
      current: list.some((t) => t.current),
    };
  });
  const today = utcDay();
  return {
    id: String(m._id),
    seq: m.seq,
    day: m.day,
    startedDay: m.day,
    carriedDays: open ? Math.max(0, dayNumber(today) - dayNumber(m.day)) : 0,
    learnerLevel: m.level,
    lang: missionLang(m.lang),
    phrases: m.phrases.map((p, i) => ({ en: p.en, native: p.native ?? "", passed: passed.has(i), done: done.has(i) })),
    stages,
    currentKey: cur >= 0 ? m.tasks[cur].key : null,
    done: tasks.filter((t) => t.done).length,
    total: tasks.length,
    minutes: tasks.reduce((s, t) => s + t.minutes, 0),
    review: { due },
    completed: !!m.completedAt,
    skipped: !!m.skippedAt,
    waiting: !!opts.waiting,
    nextAt: opts.waiting ? nextUtcMidnight().toISOString() : null,
    ...(opts.completedNow ? { completedNow: true } : {}),
    ...prog,
  };
}

/** The old three-step API is gone; this keeps imports of the type name working. */
export type MissionStateServer = Awaited<ReturnType<typeof missionState>>;
