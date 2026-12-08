import { route } from "@/lib/api";
import { MINIMAL_PAIRS, PAIR_GROUPS } from "@/lib/pronounce/pairs";
import { DICTATION, SHADOWING } from "@/lib/pronounce/sentences";

const ORDER = ["beginner", "elementary", "intermediate", "advanced"];

/** Static drill banks; sentences at and around the learner's level come first. */
export const GET = route({}, async ({ user }) => {
  const near = (l: string) => Math.abs(ORDER.indexOf(l) - ORDER.indexOf(user.level));
  const sort = <T extends { level: string }>(xs: T[]) => [...xs].sort((a, b) => near(a.level) - near(b.level));
  return { groups: PAIR_GROUPS, pairs: MINIMAL_PAIRS, shadowing: sort(SHADOWING), dictation: sort(DICTATION) };
});
