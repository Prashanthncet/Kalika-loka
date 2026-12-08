import { HttpError, route } from "@/lib/api";
import { Mistake } from "@/lib/models/content";
import { oid } from "@/lib/services";

/** Remove one item from the mistake book (e.g. a wrong correction). */
export const DELETE = route({}, async ({ user, params }) => {
  const r = await Mistake.deleteOne({ _id: oid(params.id), userId: user._id });
  if (!r.deletedCount) throw new HttpError(404, "not_found", "Mistake not found.");
  return { ok: true };
});
