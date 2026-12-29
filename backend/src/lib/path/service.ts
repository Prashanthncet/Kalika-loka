import type { Types } from "mongoose";
import { HttpError } from "../api";
import { learnerProgress } from "../mission";
import { Lesson, LessonProgress } from "../models/content";
import { PlacementTest, StudyPlan, type PlacementTestDoc } from "../models/path";
import type { Doc } from "../models/define";
import { BANK, BANK_BY_ID, type BankItem } from "./bank";
import { buildMap } from "./map";
import { currentWeek } from "./plan";
import { MAX_ITEMS, shuffledOptions, type PlacementResult } from "./placement";

/** What the client may see of an item: never the answer or the explanation. */
export function publicItem(item: BankItem, testId: string) {
  const options = shuffledOptions(item.options, `${testId}:${item.id}`);
  return { view: { id: item.id, skill: item.skill, prompt: item.prompt, passage: item.passage ?? null, audio: item.audio ?? null, options }, options };
}

export function progressOf(t: Pick<PlacementTestDoc, "state">) {
  return { index: t.state.history.length + 1, max: MAX_ITEMS };
}

/** After the test: each answer with the right option and why (safe to reveal now). */
export function review(t: Pick<PlacementTestDoc, "answers">) {
  return t.answers.map((a) => {
    const item = BANK_BY_ID.get(a.id);
    return { id: a.id, prompt: item?.prompt ?? "", skill: item?.skill, level: item?.level, chose: a.choice, answer: item?.options[0] ?? "", correct: a.correct, why: item?.why ?? "" };
  });
}

export async function ownTest(userId: Types.ObjectId, id: string): Promise<Doc<PlacementTestDoc>> {
  const t = await PlacementTest.findOne({ _id: id, userId });
  if (!t) throw new HttpError(404, "not_found", "Placement test not found.");
  return t;
}

export async function lastResult(userId: Types.ObjectId): Promise<{ result: PlacementResult; at: Date; id: string } | null> {
  const t = await PlacementTest.findOne({ userId, done: true }).sort({ updatedAt: -1 }).lean();
  return t?.result ? { result: t.result, at: t.updatedAt, id: String(t._id) } : null;
}

export async function lessonsWithProgress(userId: Types.ObjectId) {
  const [lessons, progress] = await Promise.all([
    Lesson.find({ published: true }, { slug: 1, title: 1, level: 1, topic: 1, skill: 1, order: 1 }).sort({ order: 1 }).lean(),
    LessonProgress.find({ userId }).lean(),
  ]);
  const by = new Map(progress.map((p) => [String(p.lessonId), p]));
  return lessons.map((l) => {
    const p = by.get(String(l._id));
    return { slug: l.slug, title: l.title, level: l.level, topic: l.topic, skill: l.skill, answered: p?.answered ?? 0, correct: p?.correct ?? 0, mastered: p?.mastered ?? false, recent: [...(p?.recent ?? [])] };
  });
}

export async function overview(user: { _id: Types.ObjectId; level?: string | null; goal?: string | null; dailyTargetMinutes?: number | null; supportLanguage?: string | null; name?: string | null }) {
  const [placement, active, plan, lessons, game] = await Promise.all([
    lastResult(user._id),
    PlacementTest.findOne({ userId: user._id, done: false }).sort({ updatedAt: -1 }).lean(),
    StudyPlan.findOne({ userId: user._id }).lean(),
    lessonsWithProgress(user._id),
    learnerProgress(user._id),
  ]);
  const level = user.level ?? "beginner";
  const map = buildMap(lessons, level);
  const week = plan ? currentWeek(plan.startDate, plan.weeks) : null;
  return {
    user: { level, goal: user.goal ?? "college", dailyTargetMinutes: user.dailyTargetMinutes ?? 15, supportLanguage: user.supportLanguage ?? "kn" },
    placement,
    activeTest: active && active.state.history.length > 0 ? { id: String(active._id), answered: active.state.history.length } : null,
    plan: plan
      ? { cefr: plan.cefr, goal: plan.goal, weeks: plan.weeks, dailyMinutes: plan.dailyMinutes, startDate: plan.startDate, currentWeek: week, plan: plan.plan, doneTaskIds: plan.doneTaskIds, note: plan.note ?? null }
      : null,
    map,
    game, // streak, XP and XP level, for the path's header
  };
}

export const bankSize = BANK.length;
