import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { docView } from "@/lib/library/view";
import { LibraryChunk, LibraryDoc, LibraryNote } from "@/lib/models/library";
import { oid } from "@/lib/services";

const TEXT_CAP = 12_000;

/**
 * Contract used by other features (Classroom builds a class from a document): { id, title, text } with text
 * capped at 12000 chars. `?full=1` returns the whole text for the reader plus the cached chapter blocks.
 */
export const GET = route({}, async ({ user, params, url }) => {
  const d = await LibraryDoc.findOne({ _id: oid(params.id), userId: user._id }).lean();
  if (!d) throw new HttpError(404, "not_found", "Document not found.");
  const full = url.searchParams.get("full") === "1";
  return {
    ...docView(d),
    id: String(d._id),
    title: d.title,
    text: full ? d.text : d.text.slice(0, TEXT_CAP),
    ...(full ? { blocks: d.blocks ?? {}, supportLanguage: user.supportLanguage } : {}),
  };
});

export const PATCH = route({}, async ({ req, user, params }) => {
  const { title } = z.object({ title: z.string().trim().min(1).max(140) }).parse(await req.json());
  const r = await LibraryDoc.updateOne({ _id: oid(params.id), userId: user._id }, { title });
  if (!r.matchedCount) throw new HttpError(404, "not_found", "Document not found.");
  await LibraryNote.updateMany({ docId: oid(params.id), userId: user._id }, { docTitle: title });
  return { ok: true };
});

/** Deletes the document, its chunks and the notes saved from it. */
export const DELETE = route({}, async ({ user, params }) => {
  const id = oid(params.id);
  const r = await LibraryDoc.deleteOne({ _id: id, userId: user._id });
  if (!r.deletedCount) throw new HttpError(404, "not_found", "Document not found.");
  await Promise.all([LibraryChunk.deleteMany({ docId: id, userId: user._id }), LibraryNote.deleteMany({ docId: id, userId: user._id })]);
  return { ok: true };
});
