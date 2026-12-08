import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { createDoc, extractFile, markStale, MAX_UPLOAD_BYTES } from "@/lib/library/ingest";
import { docView } from "@/lib/library/view";
import { LibraryDoc } from "@/lib/models/library";
import { requireFlag } from "@/lib/services";

/** The student's shelf. `supportLanguage` lets the client offer Kannada help. */
export const GET = route({}, async ({ user }) => {
  await markStale(user._id);
  const docs = await LibraryDoc.find({ userId: user._id }).sort({ createdAt: -1 }).limit(100).lean();
  return { items: docs.map(docView), supportLanguage: user.supportLanguage };
});

const paste = z.object({
  title: z.string().trim().max(140).optional(),
  text: z.string().trim().min(1).max(400_000),
});

/** Add a document: multipart `file` (PDF/TXT/MD, <= 10 MB, optional `title`) or JSON { title?, text } for pasted text. */
export const POST = route({}, async ({ req, user }) => {
  await requireFlag("library");
  limitOrThrow(`lib-up:${user._id}`, 8, 10 * 60_000);
  const type = req.headers.get("content-type") ?? "";
  let doc;
  if (type.includes("multipart/form-data")) {
    const len = Number(req.headers.get("content-length") ?? 0);
    if (len > MAX_UPLOAD_BYTES + 64 * 1024) throw new HttpError(413, "too_large", "Files must be 10 MB or smaller.");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "no_file", "Choose a file to upload.");
    if (file.size > MAX_UPLOAD_BYTES) throw new HttpError(413, "too_large", "Files must be 10 MB or smaller.");
    const ex = await extractFile(file.name, new Uint8Array(await file.arrayBuffer()));
    const title = String(form.get("title") ?? "").trim();
    doc = await createDoc(user._id, { ...ex, title, fallbackTitle: file.name.replace(/\.[^.]+$/, "") });
  } else {
    const b = paste.parse(await req.json());
    doc = await createDoc(user._id, { title: b.title, text: b.text, kind: "paste", fallbackTitle: "Pasted text" });
  }
  return new Response(JSON.stringify(docView(doc.toObject())), { status: 201, headers: { "Content-Type": "application/json" } });
});
