import { z } from "zod";
import { limitOrThrow, route } from "@/lib/api";
import { Feedback } from "@/lib/models/content";

/** Thumbs up/down on AI output, or a user report (kind: "report"). */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`fb:${user._id}`, 30, 60_000);
  const b = z
    .object({
      kind: z.enum(["tutor", "translate", "speaking", "writing", "report"]),
      helpful: z.boolean().optional(),
      comment: z.string().trim().max(500).optional(),
      ref: z.string().max(80).optional(),
    })
    .parse(await req.json());
  await Feedback.create({ ...b, userId: user._id });
  return { ok: true };
});
