import { HttpError, route } from "@/lib/api";
import { Scenario } from "@/lib/models/content";
import { oid } from "@/lib/services";
import { scenarioInput } from "@/lib/validators";

export const PUT = route({ aud: "admin" }, async ({ req, params }) => {
  const b = scenarioInput.parse(await req.json());
  const r = await Scenario.updateOne({ _id: oid(params.id) }, b);
  if (!r.matchedCount) throw new HttpError(404, "not_found", "Scenario not found.");
  return { ok: true };
});

export const DELETE = route({ aud: "admin" }, async ({ params }) => {
  await Scenario.deleteOne({ _id: oid(params.id) });
  return { ok: true };
});
