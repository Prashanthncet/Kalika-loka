import { z } from "zod";
import { limitOrThrow, route } from "@/lib/api";
import { getOrCreateMission, missionState, setStep } from "@/lib/mission";

/** Marks the conversation or review step of today's mission; completes the mission when all three steps are done. */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`mission-step:${user._id}`, 20, 60_000);
  const { step } = z.object({ step: z.enum(["conversation", "review"]) }).parse(await req.json());
  const { mission, completedNow } = await setStep(await getOrCreateMission(user), step);
  return { mission: await missionState(mission, { completedNow }) };
});
