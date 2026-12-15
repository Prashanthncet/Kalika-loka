import { z } from "zod";
import { translateAndTeach } from "@/lib/ai/translate";
import { limitOrThrow, route } from "@/lib/api";
import { NATIVE_LANGS } from "@/lib/languages";
import { Translation } from "@/lib/models/content";
import { logActivity, requireFlag } from "@/lib/services";

export const POST = route({}, async ({ req, user }) => {
  await requireFlag("translator");
  limitOrThrow(`tr:${user._id}`, 15, 60_000);
  const { text } = z.object({ text: z.string().trim().min(1).max(500), lang: z.enum(NATIVE_LANGS).optional() }).parse(await req.json());
  const result = await translateAndTeach(text);
  const doc = await Translation.create({ userId: user._id, source: text, result });
  await logActivity(user._id, "translate");
  return { id: String(doc._id), source: text, ...result };
});

/** Learning history; ?saved=1 returns saved phrases only. */
export const GET = route({}, async ({ user, url }) => {
  const filter: Record<string, unknown> = { userId: user._id };
  if (url.searchParams.get("saved")) filter.saved = true;
  const rows = await Translation.find(filter).sort({ createdAt: -1 }).limit(50).lean();
  return { items: rows.map((r) => ({ id: String(r._id), source: r.source, saved: r.saved, createdAt: r.createdAt, result: r.result })) };
});
