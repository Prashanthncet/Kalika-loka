import { route } from "@/lib/api";
import { User } from "@/lib/models/user";
import { profileSchema } from "@/lib/validators";

export const PATCH = route({}, async ({ req, user }) => {
  const body = profileSchema.parse(await req.json());
  await User.updateOne({ _id: user._id }, { ...body, onboardingComplete: true });
  return { ok: true };
});
