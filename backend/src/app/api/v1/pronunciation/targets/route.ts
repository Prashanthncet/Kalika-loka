import { route } from "@/lib/api";
import { syllables } from "@/lib/learning";
import { PronTarget } from "@/lib/models/content";

export const GET = route({}, async ({ user }) => {
  const t = await PronTarget.find({}).sort({ level: 1 }).lean();
  const mine = t.filter((x) => x.level === user.level);
  return {
    targets: (mine.length ? mine : t).map((x) => ({
      id: String(x._id),
      text: x.text,
      tip: x.tip,
      level: x.level,
      syllables: x.text.split(/\s+/).map((w) => ({ word: w, parts: syllables(w) })),
    })),
  };
});
