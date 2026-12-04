import { HttpError, route } from "@/lib/api";
import { Scenario } from "@/lib/models/content";
import { scenarioInput } from "@/lib/validators";

export const GET = route({ aud: "admin" }, async () => {
  const s = await Scenario.find().sort({ level: 1, title: 1 }).lean();
  return { items: s.map((x) => ({ ...x, id: String(x._id) })) };
});

export const POST = route({ aud: "admin" }, async ({ req }) => {
  const b = scenarioInput.parse(await req.json());
  try {
    const s = await Scenario.create(b);
    return new Response(JSON.stringify({ id: String(s._id) }), { status: 201, headers: { "Content-Type": "application/json" } });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw new HttpError(409, "slug_taken", "A scenario with this slug already exists.");
    throw e;
  }
});
