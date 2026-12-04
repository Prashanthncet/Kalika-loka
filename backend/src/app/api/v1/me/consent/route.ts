import { z } from "zod";
import { route } from "@/lib/api";
import { User } from "@/lib/models/user";

/** Microphone/audio-processing consent. Raw audio is never retained; this records agreement to process it. */
export const PATCH = route({}, async ({ req, user }) => {
  const { audioConsent } = z.object({ audioConsent: z.boolean() }).parse(await req.json());
  await User.updateOne({ _id: user._id }, { audioConsent });
  return { ok: true, audioConsent };
});
