import { Types } from "mongoose";
import { HttpError } from "./api";
import { Activity, Flag, FLAGS, Mistake, Setting } from "./models/content";
import { PAGE_HREFS, pageKey } from "./pages";
import { utcDay } from "./learning";
import type { Issue } from "./contracts";

export async function logActivity(userId: Types.ObjectId, type: string, detail?: string) {
  await Activity.create({ userId, type, day: utcDay(), detail });
}

export async function recordMistakes(userId: Types.ObjectId, issues: Issue[], source: string) {
  if (!issues.length) return;
  await Mistake.insertMany(
    issues.map((i) => ({
      userId,
      category: i.category.toLowerCase().replace(/\s+/g, "_"),
      source,
      original: (i.span ?? "").slice(0, 400),
      corrected: (i.replacement ?? "").slice(0, 400),
      explanation: (i.explanation_simple ?? "").slice(0, 600),
      example: (i.example ?? "").slice(0, 300),
    })),
  );
}

export async function getFlags(): Promise<Record<Flag, boolean>> {
  const rows = await Setting.find({ key: { $in: FLAGS.map((f) => `flag:${f}`) } }).lean();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(FLAGS.map((f) => [f, map[`flag:${f}`] !== false])) as Record<Flag, boolean>;
}

export async function requireFlag(flag: Flag) {
  if (!(await getFlags())[flag]) throw new HttpError(503, "feature_disabled", "This feature is temporarily turned off.");
}

/** Student section hrefs the admin has turned off (default: every page is on). */
export async function getDisabledPages(): Promise<string[]> {
  const rows = await Setting.find({ key: { $in: PAGE_HREFS.map(pageKey) }, value: false }).lean();
  return rows.map((r) => r.key.slice("page:".length));
}

export const oid = (id: string) => {
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "not_found", "Not found.");
  return new Types.ObjectId(id);
};
