import { HttpError, limitOrThrow, route } from "@/lib/api";
import { ingest } from "@/lib/library/ingest";
import { LibraryDoc } from "@/lib/models/library";
import { oid, requireFlag } from "@/lib/services";

/** Re-run chunking + embedding for a document whose preparation failed or was interrupted. */
export const POST = route({}, async ({ user, params }) => {
  await requireFlag("library");
  limitOrThrow(`lib-up:${user._id}`, 8, 10 * 60_000);
  const d = await LibraryDoc.findOneAndUpdate(
    { _id: oid(params.id), userId: user._id, status: { $ne: "processing" } },
    { status: "processing", error: null, progress: { done: 0, total: 0 } },
  );
  if (!d) throw new HttpError(404, "not_found", "Document not found or already being prepared.");
  void ingest(d._id).catch((e) => console.error("[library] ingest failed:", (e as Error).name));
  return { ok: true };
});
