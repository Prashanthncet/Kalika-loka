import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { LibraryDoc } from "@/lib/models/library";
import { logLibrary } from "@/lib/library/log";
import { oid } from "@/lib/services";

/** The chapter quiz is graded in the browser; this records the result and counts it as practice. */
export const POST = route({}, async ({ req, user, params }) => {
  const b = z.object({ score: z.number().int().min(0).max(10), total: z.number().int().min(1).max(10) }).refine((v) => v.score <= v.total).parse(await req.json());
  const r = await LibraryDoc.updateOne({ _id: oid(params.id), userId: user._id }, { lastQuiz: { ...b, at: new Date() } });
  if (!r.matchedCount) throw new HttpError(404, "not_found", "Document not found.");
  await logLibrary(user._id, `quiz ${b.score}/${b.total}`);
  return { ok: true };
});
