import { route } from "@/lib/api";
import { Phrase } from "@/lib/models/games";
import { oid } from "@/lib/services";

export const DELETE = route({}, async ({ user, params }) => {
  await Phrase.deleteOne({ _id: oid(params.id), userId: user._id });
  return { ok: true };
});
