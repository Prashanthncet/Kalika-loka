import { route } from "@/lib/api";
import { Scenario } from "@/lib/models/content";

export const GET = route({}, async () => {
  const s = await Scenario.find({ published: true }).sort({ level: 1, title: 1 }).lean();
  return { scenarios: s.map((x) => ({ id: String(x._id), slug: x.slug, title: x.title, level: x.level, description: x.description })) };
});
