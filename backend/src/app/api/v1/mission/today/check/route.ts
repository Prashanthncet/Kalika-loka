import { z } from "zod";
import { HttpError, limitOrThrow, route } from "@/lib/api";
import { saidTarget } from "@/lib/ai/speaking";
import { getOrCreateMission, missionState, recordWarmup } from "@/lib/mission";

/** Warm-up: did the learner say phrase `index`? (forgiving text match, no model). `skip: true` moves on without passing. */
export const POST = route({}, async ({ req, user }) => {
  limitOrThrow(`mission-check:${user._id}`, 60, 60_000);
  const body = z
    .object({ index: z.number().int().min(0), said: z.string().max(500).optional(), skip: z.boolean().optional() })
    .parse(await req.json());
  const m = await getOrCreateMission(user);
  const phrase = m.phrases[body.index];
  if (!phrase) throw new HttpError(400, "bad_index", "There is no phrase with that number.");
  const ok = !body.skip && saidTarget(phrase.en, body.said ?? "");
  const r = body.skip || ok ? await recordWarmup(m, body.index, ok) : { mission: m, completedNow: false };
  return { ok, expected: phrase.en, mission: await missionState(r.mission, { completedNow: r.completedNow }) };
});
