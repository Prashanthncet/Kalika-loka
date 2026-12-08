import { z } from "zod";
import { route } from "@/lib/api";
import { Activity, Mistake } from "@/lib/models/content";
import { categoryLabel, todaysFocus } from "@/lib/talk/focus";
import { dailyCounts } from "@/lib/talk/review";

const DAY = 24 * 3600_000;

/**
 * The learner's mistake book: items (newest first, optional category/status filter), per-category counts with a
 * 30-day sparkline, how many are due, a weekly review summary and today's focus category.
 */
export const GET = route({}, async ({ user, url }) => {
  const q = z
    .object({ category: z.string().max(60).optional(), status: z.enum(["open", "mastered", "all"]).default("all") })
    .parse(Object.fromEntries(url.searchParams));
  const now = new Date();
  const all = await Mistake.find({ userId: user._id }).sort({ createdAt: -1 }).limit(1000).lean();
  const since30 = new Date(now.getTime() - 30 * DAY);

  const byCat = new Map<string, typeof all>();
  for (const m of all) byCat.set(m.category, [...(byCat.get(m.category) ?? []), m]);
  const categories = [...byCat.entries()]
    .map(([category, rows]) => ({
      category,
      label: categoryLabel(category),
      count: rows.length,
      open: rows.filter((r) => !r.mastered).length,
      mastered: rows.filter((r) => r.mastered).length,
      due: rows.filter((r) => !r.mastered && r.corrected && new Date(r.nextReviewAt) <= now).length,
      spark: dailyCounts(rows.filter((r) => r.createdAt && r.createdAt >= since30).map((r) => r.createdAt as Date), 30, now),
    }))
    .sort((a, b) => b.open - a.open || b.count - a.count);

  const weekAgo = new Date(now.getTime() - 7 * DAY);
  const reviews = await Activity.find({ userId: user._id, type: "mistake_review", createdAt: { $gte: weekAgo } }, { detail: 1 }).lean();
  const week = {
    added: all.filter((m) => m.createdAt && m.createdAt >= weekAgo).length,
    reviewed: reviews.length,
    passed: reviews.filter((r) => r.detail?.startsWith("pass")).length,
    mastered: all.filter((m) => m.mastered && m.lastReviewedAt && m.lastReviewedAt >= weekAgo).length,
  };

  const items = all
    .filter((m) => (!q.category || m.category === q.category) && (q.status === "all" || (q.status === "mastered" ? m.mastered : !m.mastered)))
    .slice(0, 200)
    .map((m) => ({
      id: String(m._id),
      category: m.category,
      source: m.source ?? "",
      original: m.original ?? "",
      corrected: m.corrected ?? "",
      explanation: m.explanation ?? "",
      example: m.example ?? "",
      stage: m.stage,
      nextReviewAt: m.nextReviewAt,
      lapses: m.lapses,
      mastered: m.mastered,
      createdAt: m.createdAt,
    }));

  return {
    total: all.length,
    open: all.filter((m) => !m.mastered).length,
    due: categories.reduce((a, c) => a + c.due, 0),
    spark: dailyCounts(all.filter((m) => m.createdAt && m.createdAt >= since30).map((m) => m.createdAt as Date), 30, now),
    categories,
    week,
    focus: await todaysFocus(user._id),
    items,
  };
});
