import { z } from "zod";
import { HttpError, route } from "@/lib/api";
import { noteView } from "@/lib/library/view";
import { LibraryNote } from "@/lib/models/library";
import { oid } from "@/lib/services";

export const PATCH = route({}, async ({ req, user, params }) => {
  const { text } = z.object({ text: z.string().trim().max(4000) }).parse(await req.json());
  const n = await LibraryNote.findOneAndUpdate({ _id: oid(params.id), userId: user._id }, { text }, { new: true }).lean();
  if (!n) throw new HttpError(404, "not_found", "Note not found.");
  return noteView(n);
});

export const DELETE = route({}, async ({ user, params }) => {
  await LibraryNote.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
