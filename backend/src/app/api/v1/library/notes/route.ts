import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { escapeRegex } from "@/lib/library/text";
import { noteView } from "@/lib/library/view";
import { LibraryDoc, LibraryNote } from "@/lib/models/library";
import { oid } from "@/lib/services";

/** Notebook: ?q= searches quote, note and document title; ?docId= limits to one document. */
export const GET = route({}, async ({ user, url }) => {
  const filter: Record<string, unknown> = { userId: user._id };
  const docId = url.searchParams.get("docId");
  if (docId) filter.docId = oid(docId);
  const q = url.searchParams.get("q")?.trim().slice(0, 80);
  if (q) {
    const re = { $regex: escapeRegex(q), $options: "i" };
    filter.$or = [{ text: re }, { quote: re }, { docTitle: re }];
  }
  const rows = await LibraryNote.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  return { items: rows.map(noteView) };
});

const add = z
  .object({
    docId: z.string().optional(),
    quote: z.string().trim().max(2000).default(""),
    text: z.string().trim().max(4000).default(""),
    offset: z.number().int().min(0).optional(),
  })
  .refine((v) => v.quote || v.text, { message: "Write a note or select a passage." });

export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`lib-note:${user._id}`, 60, 60_000);
  const b = add.parse(await req.json());
  let docTitle = "";
  if (b.docId) {
    const d = await LibraryDoc.findOne({ _id: oid(b.docId), userId: user._id }, { title: 1 }).lean();
    if (!d) throw new HttpError(404, "not_found", "Document not found.");
    docTitle = d.title;
  }
  const n = await LibraryNote.create({ userId: user._id, docId: b.docId ? oid(b.docId) : null, docTitle, quote: b.quote, text: b.text, offset: b.offset });
  return new Response(JSON.stringify(noteView(n.toObject())), { status: 201, headers: { "Content-Type": "application/json" } });
});
