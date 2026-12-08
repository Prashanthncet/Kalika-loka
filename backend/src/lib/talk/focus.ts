import type { Types } from "mongoose";
import { Mistake } from "../models/content";
import { focusFor, weakestCategory } from "./review";

export type Focus = { category: string; label: string; topic: string; opener: string; tip: string; open: number } | null;

export const categoryLabel = (c: string) => c.replace(/_/g, " ").replace(/^\w/, (x) => x.toUpperCase());

/** Today's focus: the learner's weakest open mistake category, with a matching conversation topic. */
export async function todaysFocus(userId: Types.ObjectId): Promise<Focus> {
  const rows = await Mistake.find({ userId, mastered: false }, { category: 1, mastered: 1, lapses: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(300).lean();
  const cat = weakestCategory(rows);
  const f = focusFor(cat);
  if (!f) return null;
  return { ...f, label: categoryLabel(f.category), open: rows.filter((r) => r.category === f.category).length };
}
