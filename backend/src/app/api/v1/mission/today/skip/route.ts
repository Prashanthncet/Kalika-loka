import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { currentMission, isOpen, missionState, skipMission } from "@/lib/mission";

/** "Skip this day": the learner gives up the open mission (no XP, no streak credit). The next mission opens tomorrow. */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`mission-skip:${user._id}`, 10, 60_000);
  z.object({ confirm: z.literal(true) }).parse(await req.json());
  const { mission: m } = await currentMission(user);
  if (!isOpen(m)) throw new HttpError(409, "mission_closed", "There is no open mission to skip.");
  return missionState(await skipMission(m), { waiting: true });
});
