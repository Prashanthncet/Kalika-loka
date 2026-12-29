import { TOPICS } from "../ai/talk";
import type { MissionStage, MissionTask } from "../models/mission";
import { hash, shuffled } from "./phrases";

/**
 * The mission catalogue: every practice feature in the app, written for three stages.
 * A mission = warm-up + 2 Easy + 3 Intermediate + 3 Advanced tasks. The features rotate through a per-student order,
 * so each student gets a different mix, and every feature turns up every few missions.
 */

export const STAGES: MissionStage[] = ["easy", "medium", "hard"];
export const STAGE_LABEL: Record<MissionStage, string> = { easy: "Easy", medium: "Intermediate", hard: "Advanced" };
export const STAGE_BLURB: Record<MissionStage, string> = {
  easy: "Warm up with short, simple practice.",
  medium: "Longer practice, a little more thinking.",
  hard: "Real-life challenges. You are ready.",
};

export const GAME_IDS = ["detective", "gap", "order", "pairs", "polite", "spell", "sprint"] as const;
const GAME_NAME: Record<string, string> = { detective: "Detective", gap: "Fill the gap", order: "Word order", pairs: "Pairs", polite: "Polite or rude", spell: "Spelling", sprint: "Sprint" };

type Need = Record<MissionStage, number>;
type Ctx = { stage: MissionStage; need: number; seed: string; day: string; topic: string; topicLabel: string; game: string };
type Feature = {
  kind: string;
  stages: MissionStage[]; // where it can appear
  need: Need;
  types: string[];
  minutes: number; // estimated minutes at the "need" count
  href: (c: Ctx) => string;
  detail?: (c: Ctx) => string | undefined;
  title: (c: Ctx) => string;
  hint: Record<MissionStage, string>; // "{n}" becomes the task's count
};
const ALL: MissionStage[] = ["easy", "medium", "hard"];
const n = (c: Ctx, one: string, many: string) => (c.need === 1 ? one : many.replace("{n}", String(c.need)));

export const FEATURES: Feature[] = [
  {
    kind: "talk",
    stages: ALL,
    need: { easy: 3, medium: 5, hard: 8 },
    types: ["talk"],
    minutes: 2,
    href: (c) => `/talk?topic=${c.topic}`,
    title: (c) => `Talk with Akshara about “${c.topicLabel}”`,
    hint: { easy: "Say {n} short sentences. Mistakes are fine.", medium: "Keep the conversation going for {n} replies.", hard: "Hold a longer chat: {n} replies, in full sentences." },
  },
  {
    kind: "roleplay",
    stages: ALL,
    need: { easy: 3, medium: 5, hard: 8 },
    types: ["speaking"],
    minutes: 2,
    href: () => "/speak",
    title: (c) => (c.stage === "hard" ? "Role-play a real situation" : "Try a role-play"),
    hint: { easy: "Pick an easy scene (shop, bus, hotel) and answer {n} times.", medium: "Pick a scene and answer {n} times.", hard: "Pick an interview, bank or viva scene and answer {n} times." },
  },
  {
    kind: "pronounce",
    stages: ALL,
    need: { easy: 3, medium: 5, hard: 8 },
    types: ["pronunciation", "drill"],
    minutes: 1,
    href: () => "/pronounce",
    title: (c) => n(c, "Practise one sound", "Practise {n} sounds or sentences"),
    hint: { easy: "Repeat after the voice.", medium: "Try shadowing or minimal pairs.", hard: "Shadow a full sentence or do a dictation." },
  },
  {
    kind: "write",
    stages: ALL,
    need: { easy: 1, medium: 1, hard: 3 },
    types: ["writing"],
    minutes: 4,
    href: () => "/write",
    title: (c) => (c.stage === "hard" ? "Write with the coach" : "Write and get feedback"),
    hint: { easy: "Write a few sentences about your day.", medium: "Write a short paragraph and read the notes.", hard: "Use the writing coach: answer its questions {n} times." },
  },
  {
    kind: "game",
    stages: ALL,
    need: { easy: 1, medium: 2, hard: 3 },
    types: ["game"],
    minutes: 2,
    href: (c) => `/games/${c.game}`,
    detail: (c) => c.game,
    title: (c) => `Play “${GAME_NAME[c.game] ?? c.game}”`,
    hint: { easy: "Finish one round.", medium: "Finish {n} rounds.", hard: "Finish {n} rounds and beat your score." },
  },
  {
    kind: "lesson",
    stages: ALL,
    need: { easy: 5, medium: 8, hard: 12 },
    types: ["lesson_question"],
    minutes: 1,
    href: () => "/learn",
    title: (c) => `Grammar lab: answer ${c.need} questions`,
    hint: { easy: "Open any lesson at your level.", medium: "Pick a lesson you have not mastered yet.", hard: "Pick a harder lesson and aim to master it." },
  },
  {
    kind: "vocab",
    stages: ALL,
    need: { easy: 3, medium: 5, hard: 8 },
    types: ["vocabulary"],
    minutes: 1,
    href: () => "/vocabulary",
    title: (c) => `Flashcards: add or review ${c.need} words`,
    hint: { easy: "Add {n} words you met today.", medium: "Review words that are due, then add new ones.", hard: "Review due cards and add useful phrases." },
  },
  {
    kind: "translate",
    stages: ALL,
    need: { easy: 2, medium: 3, hard: 5 },
    types: ["translate"],
    minutes: 1,
    href: () => "/translate",
    title: (c) => `Translate ${c.need} sentences`,
    hint: { easy: "Type or speak in your language, read the English.", medium: "Translate and then say the English aloud.", hard: "Translate longer sentences and check the tone." },
  },
  {
    kind: "tutor",
    stages: ALL,
    need: { easy: 2, medium: 3, hard: 5 },
    types: ["tutor"],
    minutes: 1,
    href: () => "/tutor",
    title: (c) => `Ask the AI tutor ${c.need} things`,
    hint: { easy: "Ask what a word or rule means.", medium: "Ask for corrections of your own sentences.", hard: "Ask for practice questions and answer them." },
  },
  {
    kind: "interview",
    stages: ALL,
    need: { easy: 1, medium: 2, hard: 3 },
    types: ["interview"],
    minutes: 3,
    href: () => "/interview",
    title: (c) => n(c, "Answer an interview question", "Answer {n} interview questions"),
    hint: { easy: "“Tell me about yourself” is a good start.", medium: "Pick HR questions and use real examples.", hard: "Answer like it is the real job interview." },
  },
  {
    kind: "classroom",
    stages: ["hard"],
    need: { easy: 1, medium: 1, hard: 1 },
    types: ["classroom"],
    minutes: 6,
    href: () => "/classroom",
    title: () => "Finish a Classroom lesson or debate",
    hint: { easy: "", medium: "", hard: "Pick any topic. Ms. Kavya teaches; you answer her questions. Finish the class to tick this." },
  },
  {
    kind: "library",
    stages: ["medium", "hard"],
    need: { easy: 1, medium: 1, hard: 2 },
    types: ["library"],
    minutes: 3,
    href: () => "/library",
    title: (c) => n(c, "Study from your Library", "Study from your Library {n} times"),
    hint: { easy: "", medium: "Ask one of your notes a question, or take its quiz.", hard: "Ask your notes a question, then take the quiz." },
  },
  {
    kind: "review",
    stages: ["medium", "hard"],
    need: { easy: 1, medium: 2, hard: 3 },
    types: ["mistake_review"],
    minutes: 1,
    href: () => "/mistakes",
    title: (c) => n(c, "Fix one old mistake", "Fix {n} old mistakes"),
    hint: { easy: "", medium: "Say or type the correct sentence.", hard: "Fix them without looking at the answer." },
  },
];
const FEATURE = Object.fromEntries(FEATURES.map((f) => [f.kind, f])) as Record<string, Feature>;

export const WARMUP_KIND = "warmup";
const SLOTS: MissionStage[] = ["easy", "easy", "medium", "medium", "medium", "hard", "hard", "hard"];
export const TASKS_PER_MISSION = SLOTS.length + 1; // + warm-up
const LEVEL_BONUS: Record<string, number> = { beginner: 0, elementary: 0, intermediate: 1, advanced: 2 };

export const MISSION_TOPICS = Object.keys(TOPICS)
  .filter((k) => k !== "free" && k !== "focus")
  .sort();

export type Eligibility = { review: boolean; library: boolean; reviewDue: number };

/** Which feature each of the 8 slots (2 Easy, 3 Intermediate, 3 Advanced) uses for mission number `seq`. Pure and deterministic. */
export function pickFeatures(seed: string, seq: number, el: Eligibility): string[] {
  const ok = (k: string) => (k === "review" ? el.review : k === "library" ? el.library : true);
  const cycle = shuffled(FEATURES.map((f) => f.kind).filter(ok), hash(`cycle:${seed}`));
  // This mission uses the next 8 features round the student's own cycle, so every feature comes up within 2 missions.
  const start = ((seq - 1) * SLOTS.length) % cycle.length;
  const window = Array.from({ length: SLOTS.length }, (_, i) => cycle[(start + i) % cycle.length]);
  const chosen: string[] = SLOTS.map(() => "");
  // The most restricted features pick their slot first (e.g. Classroom: Advanced only), the flexible ones fill the rest.
  const byFlex = window.map((k, i) => ({ k, i })).sort((a, b) => FEATURE[a.k].stages.length - FEATURE[b.k].stages.length || a.i - b.i);
  for (const { k } of byFlex) {
    const allowed = FEATURE[k].stages;
    const free = SLOTS.map((st, i) => ({ st, i })).filter(({ st, i }) => !chosen[i] && allowed.includes(st));
    // restricted features prefer the hardest allowed slot; flexible ones take the first free slot
    const slot = allowed.length < 3 ? free[free.length - 1] : free[0];
    if (slot) chosen[slot.i] = k;
  }
  return chosen;
}

/** Builds the 9 tasks (warm-up first, then Easy, Intermediate, Advanced) for one learner's mission. */
export function buildTasks(o: { seed: string; seq: number; day: string; level: string; el: Eligibility }): MissionTask[] {
  const kinds = pickFeatures(o.seed, o.seq, o.el);
  const bonus = LEVEL_BONUS[o.level] ?? 0;
  const topic = MISSION_TOPICS[hash(`topic:${o.seed}:${o.seq}`) % MISSION_TOPICS.length];
  const game = GAME_IDS[hash(`game:${o.seed}:${o.seq}`) % GAME_IDS.length];
  const tasks: MissionTask[] = [
    { key: WARMUP_KIND, stage: "easy", kind: WARMUP_KIND, title: "Say 5 phrases after me", hint: "Listen, then say each phrase. You can skip a phrase you find hard.", href: "/mission", need: 5, types: [], minutes: 3 },
  ];
  SLOTS.forEach((stage, i) => {
    const kind = kinds[i];
    if (!kind) return;
    const f = FEATURE[kind];
    const raw = f.need[stage];
    const need = kind === "review" ? Math.max(1, Math.min(raw, o.el.reviewDue)) : raw >= 3 ? raw + bonus : raw;
    const ctx: Ctx = { stage, need, seed: o.seed, day: o.day, topic, topicLabel: TOPICS[topic]?.label ?? topic, game };
    const detail = f.detail?.(ctx);
    tasks.push({
      key: kind,
      stage,
      kind,
      title: f.title(ctx),
      hint: f.hint[stage].replace("{n}", String(need)),
      href: f.href(ctx),
      need,
      types: f.types,
      ...(detail ? { detail } : {}),
      minutes: Math.max(1, Math.round(f.minutes * need * (f.kind === "classroom" || f.kind === "interview" || f.kind === "write" ? 1 : 0.5))),
    });
  });
  return tasks;
}

/** What makes two missions "the same" for the same-day uniqueness check. */
export function signatureOf(tasks: MissionTask[], phrases: string[]) {
  const t = tasks.map((x) => `${x.kind}:${x.href}:${x.need}`).join("|");
  return hash(`${t}#${[...phrases].sort().join("|")}`).toString(36);
}
