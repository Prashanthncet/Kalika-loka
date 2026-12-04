import { route } from "@/lib/api";
import { Feedback } from "@/lib/models/content";

export const GET = route({ aud: "admin" }, async ({ url }) => {
  const kind = url.searchParams.get("kind");
  const rows = await Feedback.find(kind ? { kind } : {}).sort({ createdAt: -1 }).limit(100).lean();
  return { items: rows.map((r) => ({ id: String(r._id), kind: r.kind, helpful: r.helpful, comment: r.comment, ref: r.ref, createdAt: r.createdAt })) };
});
