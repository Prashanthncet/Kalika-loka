import { limitOrThrow, route } from "@/lib/api";
import { fillNatives, getOrCreateMission, missionLang, missionState, syncReview } from "@/lib/mission";
import { Mission } from "@/lib/models/mission";

/**
 * Today's speaking mission (created on first visit): 5 say-after-me phrases with their meaning in the learner's
 * language, one Talk topic, and the mistake review. Review is marked done automatically when nothing is due.
 * If translation fails the phrases come back with native "" and the next GET retries.
 */
export const GET = route({}, async ({ user }) => {
  limitOrThrow(`mission:${user._id}`, 30, 60_000);
  let m = await getOrCreateMission(user);
  const lang = missionLang(user.supportLanguage);
  if (m.lang !== lang) {
    // Learner switched their language today: show the meanings in the new language.
    const phrases = m.phrases.map((p) => ({ en: p.en, native: "" }));
    await Mission.updateOne({ _id: m._id }, { $set: { lang, phrases } });
    m = { ...m, lang, phrases };
  }
  m = await fillNatives(m);
  const { mission, due, completedNow } = await syncReview(m);
  return missionState(mission, { due, completedNow });
});
