import { route } from "@/lib/api";
import { Vocab } from "@/lib/models/content";
import { oid } from "@/lib/services";

export const DELETE = route({}, async ({ user, params }) => {
  await Vocab.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
