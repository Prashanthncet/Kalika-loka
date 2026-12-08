import { z } from "zod";
import { route } from "@/lib/api";
import { User } from "@/lib/models/user";
import { CEFR } from "@/lib/path/bank";
import { cefrToLevel } from "@/lib/path/placement";

const body = z.object({ cefr: z.enum(CEFR) });

/** Set the profile level from a placement result (the learner chooses to accept it). */
export const POST = route({}, async ({ req, user }) => {
  const { cefr } = body.parse(await req.json());
  const level = cefrToLevel(cefr);
  await User.updateOne({ _id: user._id }, { $set: { level } });
  return { ok: true, level };
});
