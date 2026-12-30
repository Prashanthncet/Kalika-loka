import { z } from "zod";
import { route } from "@/lib/api";
import { Setting } from "@/lib/models/content";
import { PAGES, PAGE_HREFS, pageKey } from "@/lib/pages";
import { getDisabledPages } from "@/lib/services";

async function list() {
  const off = new Set(await getDisabledPages());
  return { pages: PAGES.map((p) => ({ ...p, enabled: !off.has(p.href) })) };
}

export const GET = route({ aud: "admin" }, async () => list());

/** Turn a student section on or off for everyone on this installation. */
export const PUT = route({ aud: "admin" }, async ({ req }) => {
  const b = z.object({ href: z.enum(PAGE_HREFS as [string, ...string[]]), enabled: z.boolean() }).parse(await req.json());
  await Setting.updateOne({ key: pageKey(b.href) }, { value: b.enabled }, { upsert: true });
  return list();
});
