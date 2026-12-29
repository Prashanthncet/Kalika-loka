import { limitOrThrow, route } from "@/lib/api";
import { currentMission, evaluate, fillNatives, missionLang, missionState } from "@/lib/mission";
import { MissionRun } from "@/lib/models/mission";

/**
 * The learner's current mission: warm-up + Easy, Intermediate and Advanced tasks, strictly in order.
 * An unfinished mission stays here (it carries over); a finished or skipped one is followed by a new one the next day.
 * The tasks tick themselves from the learner's real practice (see lib/mission). Phrase meanings are filled in the
 * learner's language; if translation fails they come back "" and the next GET retries.
 */
export const GET = route({}, async ({ user }) => {
  limitOrThrow(`mission:${user._id}`, 30, 60_000);
  const cur = await currentMission(user);
  let m = cur.mission;
  const lang = missionLang(user.supportLanguage);
  if (!m.completedAt && !m.skippedAt && m.lang !== lang) {
    // Learner switched their language: show the meanings in the new one.
    const phrases = m.phrases.map((p) => ({ en: p.en, native: "" }));
    await MissionRun.updateOne({ _id: m._id }, { $set: { lang, phrases } });
    m = { ...m, lang, phrases };
  }
  if (!cur.waiting) m = await fillNatives(m);
  const { mission, completedNow } = await evaluate(m);
  return missionState(mission, { waiting: cur.waiting, completedNow });
});
