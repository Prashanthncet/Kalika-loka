import { CEFR, type Cefr, type Skill } from "./bank";
import { cefrToLevel } from "./placement";

/**
 * Rule-based study plan: week-by-week focus plus 5–7 daily tasks that point at real app routes.
 * The weakest placement skills get extra drills; the learner's goal decides the speaking practice;
 * grammar lessons come from published Lessons near the learner's level that are not mastered yet.
 */
export const LEVEL_ORDER = ["beginner", "elementary", "intermediate", "advanced"] as const;
export const GOALS = ["college", "interview", "placement", "daily_conversation", "presentations"] as const;
export type Goal = (typeof GOALS)[number];
export const PLAN_WEEKS = [4, 8, 12] as const;

export type TaskKind = "lesson" | "talk" | "speak" | "pronounce" | "write" | "games" | "vocabulary" | "mistakes" | "classroom" | "library";

export interface PlanLesson {
  slug: string;
  title: string;
  level: string;
  topic: string;
  mastered: boolean;
}

export interface PlanTask {
  id: string;
  day: number; // 1..7
  kind: TaskKind;
  title: string;
  detail: string;
  href: string;
  minutes: number;
}

export interface PlanWeek {
  n: number;
  phase: "Foundations" | "Build" | "Apply";
  focus: string;
  tasks: PlanTask[];
}

export interface PlanInput {
  cefr: Cefr;
  skillScores: Partial<Record<Skill, number>>; // 0–100
  goal: Goal;
  weeks: number;
  dailyMinutes: number;
  lessons: PlanLesson[]; // published, in curriculum order
}

type Drill = { kind: TaskKind; title: string; detail: string };

const SKILL_DRILLS: Record<Skill, Drill[]> = {
  grammar: [
    { kind: "games", title: "Error detective", detail: "Spot and fix the grammar mistakes in short sentences." },
    { kind: "write", title: "Write five sentences", detail: "Use this week's grammar point in five sentences about your day; get feedback." },
    { kind: "mistakes", title: "Review your mistake book", detail: "Go through the corrections that are due today." },
  ],
  vocabulary: [
    { kind: "vocabulary", title: "Flashcards: 10 words", detail: "Review due cards and add five new words you met this week." },
    { kind: "games", title: "Word pairs game", detail: "Match words with their meanings against the clock." },
  ],
  reading: [
    { kind: "library", title: "Read one short text", detail: "Open a note or PDF in your library and read one section slowly; note three new words." },
    { kind: "classroom", title: "Reading class", detail: "Ask the AI teacher to explain a short article on a topic you like." },
  ],
  listening: [
    { kind: "pronounce", title: "Dictation and shadowing", detail: "Listen, type what you hear, then repeat it aloud." },
    { kind: "talk", title: "Listen and reply", detail: "A five-minute voice chat: listen fully before you answer." },
  ],
};

const GOAL_PRACTICE: Record<Goal, Drill[]> = {
  college: [
    { kind: "classroom", title: "Join a class discussion", detail: "Pick a subject topic and ask the AI teacher two questions in English." },
    { kind: "speak", title: "Role-play: viva or lab", detail: "Answer viva-style questions about your subject." },
  ],
  interview: [
    { kind: "speak", title: "Role-play: job interview", detail: "Practise “Tell me about yourself” and two follow-up questions." },
    { kind: "talk", title: "Talk about your strengths", detail: "Explain one project or achievement in under two minutes." },
  ],
  placement: [
    { kind: "speak", title: "Role-play: HR round", detail: "Practise the HR questions asked in campus placement drives." },
    { kind: "talk", title: "Group-discussion warm-up", detail: "Give your opinion on a current topic and defend it politely." },
  ],
  daily_conversation: [
    { kind: "talk", title: "Everyday conversation", detail: "Chat about your day, food, travel or the weekend." },
    { kind: "speak", title: "Role-play: daily situations", detail: "Bank, railway counter, shop or hostel office." },
  ],
  presentations: [
    { kind: "speak", title: "Present for two minutes", detail: "Present one slide's worth of a topic and take a question." },
    { kind: "pronounce", title: "Stress and clarity", detail: "Shadow sentences with clear word stress and pauses." },
  ],
};

const FLASHCARDS: Drill = { kind: "vocabulary", title: "Flashcards", detail: "Review the words due today and add three new ones." };
const MISTAKES: Drill = { kind: "mistakes", title: "Mistake book review", detail: "Clear the corrections that are due today." };
const GAME: Drill = { kind: "games", title: "Sentence-order game", detail: "Play one round: put the words in the right order." };

const ALL_DRILLS: Drill[] = [...Object.values(SKILL_DRILLS).flat(), ...Object.values(GOAL_PRACTICE).flat(), FLASHCARDS, MISTAKES, GAME];

const ROUTE: Record<Exclude<TaskKind, "lesson">, string> = {
  talk: "/talk",
  speak: "/speak",
  pronounce: "/pronounce",
  write: "/write",
  games: "/games",
  vocabulary: "/vocabulary",
  mistakes: "/mistakes",
  classroom: "/classroom",
  library: "/library",
};

export const tasksPerDay = (dailyMinutes: number) => (dailyMinutes <= 10 ? 5 : dailyMinutes <= 20 ? 6 : 7);

/** Skills sorted weakest first; skills with no evidence go last. */
export function weakestSkills(scores: Partial<Record<Skill, number>>): Skill[] {
  const all: Skill[] = ["grammar", "vocabulary", "reading", "listening"];
  return [...all].sort((a, b) => (scores[a] ?? 101) - (scores[b] ?? 101));
}

/** Unmastered lessons from one level below the learner up, communication lessons first for speaking goals. */
export function lessonQueue(lessons: PlanLesson[], cefr: Cefr, goal: Goal): PlanLesson[] {
  const target = LEVEL_ORDER.indexOf(cefrToLevel(cefr));
  const idx = (l: PlanLesson) => LEVEL_ORDER.indexOf(l.level as (typeof LEVEL_ORDER)[number]);
  const open = lessons.filter((l) => !l.mastered && idx(l) >= Math.max(0, target - 1));
  const speakingGoal = goal !== "college";
  const rank = (l: PlanLesson) => Math.abs(idx(l) - target) * 2 + (idx(l) < target ? 0 : 1) + (speakingGoal && l.topic === "Communication" ? -0.5 : 0);
  return open.map((l, i) => ({ l, k: rank(l) + i / 1000 })).sort((a, b) => a.k - b.k).map((x) => x.l);
}

const phaseOf = (n: number, weeks: number): PlanWeek["phase"] => (n <= Math.ceil(weeks / 3) ? "Foundations" : n <= Math.ceil((2 * weeks) / 3) ? "Build" : "Apply");

export function buildPlan(input: PlanInput): PlanWeek[] {
  const weeks = Math.max(1, Math.min(12, Math.round(input.weeks)));
  const minutes = Math.max(5, Math.min(120, Math.round(input.dailyMinutes)));
  const perWeek = tasksPerDay(minutes);
  const weak = weakestSkills(input.skillScores);
  const queue = lessonQueue(input.lessons, input.cefr, input.goal);
  const goalDrills = GOAL_PRACTICE[input.goal] ?? GOAL_PRACTICE.college;
  let li = 0;
  const out: PlanWeek[] = [];

  for (let n = 1; n <= weeks; n++) {
    const phase = phaseOf(n, weeks);
    // Rotate the weak-skill focus: weakest, second weakest, weakest, third…
    const focusSkill = weak[[0, 1, 0, 2, 0, 1, 3][(n - 1) % 7]];
    const second = weak.find((s) => s !== focusSkill) ?? "vocabulary";
    const lesson = queue[li++] as PlanLesson | undefined;
    const lesson2 = perWeek >= 7 ? (queue[li++] as PlanLesson | undefined) : undefined;
    const days: (Drill & { href?: string })[] = [];
    const used = new Set<TaskKind>();
    /** First candidate (rotated by week) whose kind is not used yet this week; falls back to the rotation's first. */
    const add = (cands: Drill[], k = 0) => {
      const rot = cands.map((_, i) => cands[(n - 1 + k + i) % cands.length]);
      const d = rot.find((c) => !used.has(c.kind)) ?? ALL_DRILLS.find((c) => !used.has(c.kind)) ?? rot[0];
      used.add(d.kind);
      days.push(d);
    };
    const lessonTask = (l: PlanLesson | undefined): Drill & { href?: string } =>
      l ? { kind: "lesson", title: `Lesson: ${l.title}`, detail: `${l.topic} · read the explanation and pass the quiz.`, href: `/learn/${l.slug}` } : MISTAKES;

    const first = lessonTask(lesson);
    days.push(first);
    used.add(first.kind);
    add(SKILL_DRILLS[focusSkill]);
    add(goalDrills);
    add([...SKILL_DRILLS[second], ...SKILL_DRILLS[focusSkill]], 1);
    add(phase === "Foundations" ? [FLASHCARDS, MISTAKES, GAME] : [MISTAKES, FLASHCARDS, GAME]);
    if (perWeek >= 6) add(phase === "Apply" ? [...goalDrills, ...SKILL_DRILLS[focusSkill]] : [...SKILL_DRILLS[focusSkill], ...goalDrills], 1);
    if (perWeek >= 7) {
      if (lesson2) days.push(lessonTask(lesson2));
      else add([GAME, ...goalDrills, FLASHCARDS]);
    }

    const focus = `${cap(focusSkill)}${lesson ? ` · ${lesson.title}` : ""}`;
    out.push({
      n,
      phase,
      focus,
      tasks: days.map((d, i) => ({
        id: `w${n}d${i + 1}`,
        day: i + 1,
        kind: d.kind,
        title: d.title,
        detail: d.detail,
        href: d.href ?? ROUTE[d.kind as Exclude<TaskKind, "lesson">] ?? "/learn",
        minutes,
      })),
    });
  }
  return out;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Which week of the plan "now" falls in (1-based, clamped). */
export function currentWeek(start: Date, weeks: number, now = new Date()) {
  const n = Math.floor((now.getTime() - start.getTime()) / (7 * 86400_000)) + 1;
  return Math.max(1, Math.min(weeks, n));
}

export const isCefr = (s: string): s is Cefr => (CEFR as readonly string[]).includes(s);
