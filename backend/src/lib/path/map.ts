import { LEVEL_ORDER } from "./plan";

/**
 * Mastery map: one node per published lesson, in curriculum order (level, then order).
 * State: mastered (LessonProgress.mastered) · in_progress (answered, not mastered) ·
 * available (at or below the learner's level, or the next level up) · locked (further ahead).
 * "You are here" is the first in-progress node, else the first available one.
 */
export type NodeState = "locked" | "available" | "in_progress" | "mastered";

export interface MapLesson {
  slug: string;
  title: string;
  level: string;
  topic: string;
  skill?: string;
  answered: number;
  correct: number;
  mastered: boolean;
  recent?: boolean[]; // last 5 results
}

export interface MapNode {
  slug: string;
  title: string;
  level: string;
  topic: string;
  state: NodeState;
  accuracy: number | null;
  here: boolean;
  recent: boolean[]; // last 5 results, oldest first
  toGo: number; // right answers in a row still needed to master it (0 when mastered)
}

/** How many correct answers in a row would master the lesson (rule: at least 4 of the last 5, see updateMastery). */
export function answersToMaster(recent: boolean[]) {
  for (let k = 0; k < 5; k++) {
    const next = [...recent, ...Array<boolean>(k).fill(true)].slice(-5);
    if (next.length >= 5 && next.filter(Boolean).length >= 4) return k;
  }
  return 5;
}

export function buildMap(lessons: MapLesson[], level: string): { nodes: MapNode[]; mastered: number; total: number } {
  const li = Math.max(0, LEVEL_ORDER.indexOf(level as (typeof LEVEL_ORDER)[number]));
  const idx = (l: string) => LEVEL_ORDER.indexOf(l as (typeof LEVEL_ORDER)[number]);
  const sorted = lessons.map((l, i) => ({ l, i })).sort((a, b) => idx(a.l.level) - idx(b.l.level) || a.i - b.i).map((x) => x.l);
  const nodes: MapNode[] = sorted.map((l) => ({
    slug: l.slug,
    title: l.title,
    level: l.level,
    topic: l.topic,
    state: l.mastered ? "mastered" : l.answered > 0 ? "in_progress" : idx(l.level) <= li + 1 ? "available" : "locked",
    accuracy: l.answered ? Math.round((l.correct / l.answered) * 100) : null,
    here: false,
    recent: (l.recent ?? []).slice(-5),
    toGo: l.mastered ? 0 : Math.max(1, answersToMaster(l.recent ?? [])),
  }));
  const here = nodes.findIndex((n) => n.state === "in_progress" && idx(n.level) <= li + 1);
  const at = here >= 0 ? here : nodes.findIndex((n) => n.state === "available" && idx(n.level) >= li - 1);
  const fallback = at >= 0 ? at : nodes.findIndex((n) => n.state !== "mastered");
  if (fallback >= 0) nodes[fallback].here = true;
  return { nodes, mastered: nodes.filter((n) => n.state === "mastered").length, total: nodes.length };
}
