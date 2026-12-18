import type { Types } from "mongoose";
import { isNativeLang, type NativeLang } from "../languages";
import { levelInfo, streak, utcDay, XP_PER, xpTotal } from "../learning";
import { TOPICS } from "../ai/talk";
import { Activity, LessonProgress, Mistake } from "../models/content";
import { Mission, type MissionDoc, type MissionStep } from "../models/mission";
import type { Doc } from "../models/define";
import { logActivity } from "../services";
import { cleanScript, translateCached } from "../translate-cache";
import { dayNumber, hash, pickPhrases } from "./phrases";

/* ───────────── Pure helpers (unit-tested) ───────────── */

export const MISSION_STEPS: MissionStep[] = ["warmup", "conversation", "review"];
export const MISSION_PHRASES = 5;
export const MISSION_XP = XP_PER.mission;

export const allStepsDone = (steps: Partial<Record<MissionStep, boolean>>) => MISSION_STEPS.every((s) => steps[s] === true);

/** Warm-up is finished when every phrase index has been passed or skipped. */
export const warmupFinished = (done: number[], count: number) => count > 0 && Array.from({ length: count }, (_, i) => i).every((i) => done.includes(i));

/** Conversation topics for the mission: every Talk topic except open "free" talk (and "focus", if one exists). */
export const MISSION_TOPICS = Object.keys(TOPICS)
  .filter((k) => k !== "free" && k !== "focus")
  .sort();

/** Today's conversation topic, deterministic by day (walks the topics in a stable shuffled order). */
export function pickTopic(day: string, topics = MISSION_TOPICS, seed = "") {
  const d = dayNumber(day);
  const order = [...topics].sort((a, b) => hash(`t:${seed}:${a}`) - hash(`t:${seed}:${b}`));
  return order[((d % order.length) + order.length) % order.length];
}

export const missionLang = (supportLanguage: unknown): NativeLang => (isNativeLang(supportLanguage) ? supportLanguage : "kn");

/* ───────────── Data ───────────── */

type MissionUser = { _id: Types.ObjectId; level?: string | null; supportLanguage?: string | null };
type MissionRow = Doc<MissionDoc>;

/** Same filter as GET /mistakes/due. */
export const reviewDue = (userId: Types.ObjectId) =>
  Mistake.countDocuments({ userId, mastered: false, corrected: { $nin: ["", null] }, nextReviewAt: { $lte: new Date() } });

/** Streak and XP/level exactly as GET /learning/today computes them. */
async function progress(userId: Types.ObjectId) {
  const since = new Date(Date.now() - 60 * 86_400_000);
  const [acts, grouped, mastered] = await Promise.all([
    Activity.find({ userId, createdAt: { $gte: since } }, { day: 1 }).lean(),
    Activity.aggregate<{ _id: string; n: number }>([{ $match: { userId } }, { $group: { _id: "$type", n: { $sum: 1 } } }]),
    LessonProgress.countDocuments({ userId, mastered: true }),
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g._id, g.n]));
  return { streak: streak([...new Set(acts.map((a) => a.day))]), ...levelInfo(xpTotal(counts, mastered)) };
}

/** Today's mission, created on first use (upsert, so parallel requests never clash on the unique index). */
export async function getOrCreateMission(user: MissionUser): Promise<MissionRow> {
  const day = utcDay();
  const level = user.level ?? "beginner";
  const seed = String(user._id);
  const topic = pickTopic(day, MISSION_TOPICS, seed);
  const init: Partial<MissionDoc> = {
    level,
    lang: missionLang(user.supportLanguage),
    phrases: pickPhrases(level, day, MISSION_PHRASES, seed).map((en) => ({ en, native: "" })),
    warmupPassed: [],
    warmupDone: [],
    steps: { warmup: false, conversation: false, review: false },
    conversation: { kind: "talk", topic, label: TOPICS[topic]?.label ?? topic, href: `/talk?topic=${topic}` },
    completedAt: null,
    xp: 0,
  };
  try {
    return (await Mission.findOneAndUpdate({ userId: user._id, day }, { $setOnInsert: init }, { upsert: true, new: true }).lean()) as MissionRow;
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    return (await Mission.findOne({ userId: user._id, day }).lean()) as MissionRow;
  }
}

/** Fills in missing meanings (model or cache). Never throws: on failure the phrases keep native "" and the next GET retries. */
export async function fillNatives(m: MissionRow): Promise<MissionRow> {
  const lang = missionLang(m.lang);
  const good = (n?: string) => !!n && cleanScript(n, lang); // a mixed-script meaning (e.g. Tamil inside Kannada) is redone
  if (m.phrases.every((p) => good(p.native))) return m;
  try {
    const natives = await translateCached(
      m.phrases.map((p) => p.en),
      lang,
    );
    const phrases = m.phrases.map((p, i) => ({ en: p.en, native: good(p.native) ? p.native : good(natives[i]) ? natives[i] : "" }));
    await Mission.updateOne({ _id: m._id }, { $set: { phrases } });
    return { ...m, phrases };
  } catch (e) {
    console.error("[mission] translation failed:", e instanceof Error ? e.message : e);
    return m;
  }
}

/**
 * Completes the mission if every step is done. Atomic: only the request that flips completedAt gets true back,
 * so the XP activity is logged exactly once.
 */
async function completeIfDone(missionId: Types.ObjectId, userId: Types.ObjectId): Promise<boolean> {
  const r = await Mission.updateOne(
    { _id: missionId, completedAt: null, "steps.warmup": true, "steps.conversation": true, "steps.review": true },
    { $set: { completedAt: new Date(), xp: MISSION_XP } },
  );
  if (r.modifiedCount !== 1) return false;
  await logActivity(userId, "mission");
  return true;
}

/** Sets one step on the given mission and completes it when all steps are done. Returns the fresh row. */
export async function setStep(m: MissionRow, step: MissionStep): Promise<{ mission: MissionRow; completedNow: boolean }> {
  if (!m.steps?.[step]) await Mission.updateOne({ _id: m._id }, { $set: { [`steps.${step}`]: true } });
  const completedNow = await completeIfDone(m._id, m.userId);
  return { mission: ((await Mission.findById(m._id).lean()) as MissionRow) ?? m, completedNow };
}

/** Records a warm-up attempt (passed or skipped); marks the warm-up step when every phrase is done. */
export async function recordWarmup(m: MissionRow, index: number, passed: boolean): Promise<{ mission: MissionRow; completedNow: boolean }> {
  const add: Record<string, number> = { warmupDone: index };
  if (passed) add.warmupPassed = index;
  const fresh = ((await Mission.findOneAndUpdate({ _id: m._id }, { $addToSet: add }, { new: true }).lean()) as MissionRow) ?? m;
  if (warmupFinished(fresh.warmupDone, fresh.phrases.length)) return setStep(fresh, "warmup");
  return { mission: fresh, completedNow: false };
}

/**
 * Marks a step on TODAY's mission if the learner has one (no-op otherwise). Used by the Talk and Speaking end routes.
 * Never throws: a mission problem must not break the route that called it.
 */
export async function markMissionStep(userId: Types.ObjectId, step: MissionStep): Promise<void> {
  try {
    const m = (await Mission.findOne({ userId, day: utcDay() }).lean()) as MissionRow | null;
    if (m) await setStep(m, step);
  } catch (e) {
    console.error("[mission] markMissionStep failed:", e instanceof Error ? e.message : e);
  }
}

/** Auto-completes the review step when nothing is due. Returns the due count with the updated row. */
export async function syncReview(m: MissionRow): Promise<{ mission: MissionRow; due: number; completedNow: boolean }> {
  const due = await reviewDue(m.userId);
  if (due === 0 && !m.steps?.review) return { ...(await setStep(m, "review")), due };
  return { mission: m, due, completedNow: false };
}

/** The MissionState object every mission endpoint returns. */
export async function missionState(m: MissionRow, opts: { due?: number; completedNow?: boolean } = {}) {
  const [due, prog] = await Promise.all([opts.due ?? reviewDue(m.userId), progress(m.userId)]);
  const passed = new Set(m.warmupPassed ?? []);
  const done = new Set(m.warmupDone ?? []);
  return {
    day: m.day,
    lang: missionLang(m.lang),
    phrases: m.phrases.map((p, i) => ({ en: p.en, native: p.native ?? "", passed: passed.has(i), done: done.has(i) })),
    steps: { warmup: !!m.steps?.warmup, conversation: !!m.steps?.conversation, review: !!m.steps?.review },
    conversation: { kind: "talk" as const, topic: m.conversation.topic, label: m.conversation.label, href: m.conversation.href },
    review: { due },
    completed: !!m.completedAt,
    ...(opts.completedNow ? { completedNow: true } : {}),
    ...prog,
  };
}
