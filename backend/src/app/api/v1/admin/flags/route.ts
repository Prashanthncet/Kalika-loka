import { z } from "zod";
import { route } from "@/lib/api";
import { FLAGS, Setting } from "@/lib/models/content";
import { getFlags } from "@/lib/services";

export const GET = route({ aud: "admin" }, async () => ({ flags: await getFlags() }));

/** Kill switches for expensive AI features. */
export const PUT = route({ aud: "admin" }, async ({ req }) => {
  const b = z.object({ flag: z.enum(FLAGS), enabled: z.boolean() }).parse(await req.json());
  await Setting.updateOne({ key: `flag:${b.flag}` }, { value: b.enabled }, { upsert: true });
  return { flags: await getFlags() };
});
