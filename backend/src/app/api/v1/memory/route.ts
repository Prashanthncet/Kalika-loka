import { z } from "zod";
import { route } from "@/lib/api";
import { TutorMemory } from "@/lib/models/talk";
import { MEMORY_LIMITS, mergeList } from "@/lib/talk/memory";

const shape = (m: { interests?: string[]; goals?: string[]; facts?: string[]; lastTopic?: string; updatedAt?: Date } | null) => ({
  interests: m?.interests ?? [],
  goals: m?.goals ?? [],
  facts: m?.facts ?? [],
  lastTopic: m?.lastTopic ?? "",
  updatedAt: m?.updatedAt ?? null,
  limits: MEMORY_LIMITS,
});

/** What the tutor remembers about the learner between sessions. */
export const GET = route({}, async ({ user }) => shape(await TutorMemory.findOne({ userId: user._id }).lean()));

/** Replace the memory with the learner's edited lists. */
export const PUT = route({}, async ({ req, user }) => {
  const list = z.array(z.string().max(200)).max(40).default([]);
  const b = z.object({ interests: list, goals: list, facts: list, lastTopic: z.string().max(120).optional() }).parse(await req.json());
  const doc = await TutorMemory.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        interests: mergeList([], b.interests, MEMORY_LIMITS.interests),
        goals: mergeList([], b.goals, MEMORY_LIMITS.goals),
        facts: mergeList([], b.facts, MEMORY_LIMITS.facts),
        ...(b.lastTopic !== undefined ? { lastTopic: b.lastTopic.trim() } : {}),
      },
    },
    { upsert: true, new: true },
  ).lean();
  return shape(doc);
});

/** Forget everything. */
export const DELETE = route({}, async ({ user }) => {
  await TutorMemory.deleteOne({ userId: user._id });
  return shape(null);
});
