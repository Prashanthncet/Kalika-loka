import { limitOrThrow, route } from "@/lib/api";
import { buildTracker } from "@/lib/tracker";

/** The learner's complete learning record: practice per feature, lessons, words, mistakes, mission history, 30-day timeline. */
export const GET = route({}, async ({ user }) => {
  limitOrThrow(`tracker:${user._id}`, 20, 60_000);
  return buildTracker(user._id);
});
