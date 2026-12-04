import { z } from "zod";
import { route } from "@/lib/api";
import { Translation } from "@/lib/models/content";
import { oid } from "@/lib/services";

export const PATCH = route({}, async ({ req, user, params }) => {
  const { saved } = z.object({ saved: z.boolean() }).parse(await req.json());
  await Translation.updateOne({ _id: oid(params.id), userId: user._id }, { saved });
  return { ok: true, saved };
});
