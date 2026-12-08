import { z } from "zod";
import { route } from "@/lib/api";
import { Mistake } from "@/lib/models/content";

/** Mistakes due for review now (oldest due first). Items without a stored correction cannot be drilled and are skipped. */
export const GET = route({}, async ({ user, url }) => {
  const { limit, category } = z
    .object({ limit: z.coerce.number().int().min(1).max(30).default(10), category: z.string().max(60).optional() })
    .parse(Object.fromEntries(url.searchParams));
  const filter = { userId: user._id, mastered: false, corrected: { $nin: ["", null] }, nextReviewAt: { $lte: new Date() }, ...(category ? { category } : {}) };
  const [rows, total] = await Promise.all([Mistake.find(filter).sort({ nextReviewAt: 1 }).limit(limit).lean(), Mistake.countDocuments(filter)]);
  return {
    total,
    items: rows.map((m) => ({ id: String(m._id), category: m.category, original: m.original ?? "", explanation: m.explanation ?? "", example: m.example ?? "", stage: m.stage, lapses: m.lapses })),
  };
});
