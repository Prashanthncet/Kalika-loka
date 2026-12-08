import { route } from "@/lib/api";
import { Scenario } from "@/lib/models/content";

const LEVEL_ORDER = ["beginner", "elementary", "intermediate", "advanced"];

export const GET = route({}, async () => {
  const s = await Scenario.find({ published: true }).lean();
  s.sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.title.localeCompare(b.title));
  return {
    scenarios: s.map((x) => ({
      id: String(x._id),
      slug: x.slug,
      title: x.title,
      level: x.level,
      description: x.description,
      category: x.category || "daily",
      goal: x.goal ?? "",
      phrases: x.phrases ?? [],
    })),
  };
});
