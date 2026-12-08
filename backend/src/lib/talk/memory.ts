import type { Types } from "mongoose";
import { TutorMemory } from "../models/talk";

/** Limits keep the memory small enough to fit in every prompt. */
export const MEMORY_LIMITS = { interests: 12, goals: 6, facts: 10, itemChars: 80 } as const;
export type MemoryLists = { interests: string[]; goals: string[]; facts: string[] };

const clean = (s: string) => s.replace(/\s+/g, " ").trim().replace(/[.;,]+$/, "").slice(0, MEMORY_LIMITS.itemChars);

/** Dedupe case-insensitively, drop empties, cap length. `incoming` comes first (newest wins). */
export function mergeList(existing: string[], incoming: string[], cap: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...incoming, ...existing]) {
    const v = clean(raw ?? "");
    const k = v.toLowerCase();
    if (!v || seen.has(k)) continue;
    seen.add(k);
    out.push(v);
  }
  return out.slice(0, cap);
}

export function mergeMemory(existing: MemoryLists, incoming: Partial<MemoryLists>): MemoryLists {
  return {
    interests: mergeList(existing.interests, incoming.interests ?? [], MEMORY_LIMITS.interests),
    goals: mergeList(existing.goals, incoming.goals ?? [], MEMORY_LIMITS.goals),
    facts: mergeList(existing.facts, incoming.facts ?? [], MEMORY_LIMITS.facts),
  };
}

/** Prompt snippet from stored memory; "" when there is nothing to remember. */
export function formatMemory(m: Partial<MemoryLists> & { lastTopic?: string } | null | undefined): string {
  if (!m) return "";
  const parts: string[] = [];
  if (m.interests?.length) parts.push(`Interests: ${m.interests.slice(0, 8).join(", ")}.`);
  if (m.goals?.length) parts.push(`Goals: ${m.goals.slice(0, 4).join("; ")}.`);
  if (m.facts?.length) parts.push(`Facts: ${m.facts.slice(0, 6).join("; ")}.`);
  if (m.lastTopic) parts.push(`Last conversation topic: ${m.lastTopic}.`);
  if (!parts.length) return "";
  return `What you remember about this learner (use it naturally, never list it back): ${parts.join(" ")}`;
}

/**
 * Short prompt snippet describing what the tutor remembers about a learner (interests, goals, facts, last topic).
 * Returns "" when nothing is stored. Safe to call from any feature; never throws on a missing document.
 */
export async function memoryContext(userId: Types.ObjectId | string): Promise<string> {
  const m = await TutorMemory.findOne({ userId }).lean();
  return formatMemory(m);
}

/** Merge newly extracted items into the learner's memory (creates the document on first use). */
export async function rememberFrom(userId: Types.ObjectId, incoming: Partial<MemoryLists>, lastTopic?: string) {
  const cur = await TutorMemory.findOne({ userId }).lean();
  const merged = mergeMemory({ interests: cur?.interests ?? [], goals: cur?.goals ?? [], facts: cur?.facts ?? [] }, incoming);
  await TutorMemory.updateOne({ userId }, { $set: { ...merged, ...(lastTopic ? { lastTopic: clean(lastTopic) } : {}) } }, { upsert: true });
}
