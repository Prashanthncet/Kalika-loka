import type { TutorResult } from "@/components/Correction";

export type Scenario = { id: string; slug: string; title: string; level: string; description?: string; category: string; goal: string; phrases: string[] };
export type SessionScenario = { title: string; description?: string; persona: string; goal: string; category: string; level: string; phrases: string[] };
export type TurnResult = TutorResult & { recorded?: number };
export type Turn = { role: "user" | "assistant"; text: string; feedback?: TurnResult };
export type Report = {
  strengths: string[];
  focus_areas: string[];
  next_step: string;
  goal: string | null;
  goal_met: { met: boolean; why: string; estimated?: boolean } | null;
  phrases_used?: string[];
  phrases_missed?: string[];
};

export const CATEGORIES: { id: string; label: string }[] = [
  { id: "interview", label: "Interviews" },
  { id: "college", label: "College" },
  { id: "work", label: "Work" },
  { id: "services", label: "Services" },
  { id: "travel", label: "Travel" },
  { id: "daily", label: "Everyday" },
];
export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? "Everyday";

/** "Ms. Kavya, an HR manager...; polite" -> { name: "Ms. Kavya", intro: "Ms. Kavya, an HR manager ..." }; unnamed personas keep their own words. */
export function personaRole(persona: string): { name: string; intro: string; initial: string } {
  const first = persona.split(/[;]| who | that /)[0].trim();
  const m = first.match(/^([A-Z][\w.]*(?:\s[A-Z][\w.]*)?),\s*(.+)$/);
  if (m) return { name: m[1], intro: `${m[1]}, ${m[2]}`, initial: m[1].replace(/^(Mr|Ms|Mrs|Dr)\.?\s+/, "").charAt(0).toUpperCase() };
  const core = first.replace(/^(a|an|the)\s+/i, "");
  return { name: "your partner", intro: first, initial: core.charAt(0).toUpperCase() };
}
