export const CEFR = ["A1", "A2", "B1", "B2", "C1"] as const;
export type Cefr = (typeof CEFR)[number];
export type Skill = "grammar" | "vocabulary" | "reading" | "listening";

export type SkillEstimate = { skill: Skill; level: Cefr | null; score: number; answered: number; correct: number };
export type PlacementResult = { cefr: Cefr; confidence: "low" | "medium" | "high"; answered: number; correct: number; skills: SkillEstimate[] };
export type ReviewRow = { id: string; prompt: string; skill: Skill; level: Cefr; chose: string; answer: string; correct: boolean; why: string };

export type PlanTask = { id: string; day: number; kind: string; title: string; detail: string; href: string; minutes: number };
export type PlanWeek = { n: number; phase: string; focus: string; tasks: PlanTask[] };
export type MapNode = { slug: string; title: string; level: string; topic: string; state: "locked" | "available" | "in_progress" | "mastered"; accuracy: number | null; here: boolean; recent: boolean[]; toGo: number };

export type Overview = {
  user: { level: string; goal: string; dailyTargetMinutes: number; supportLanguage: string };
  placement: { result: PlacementResult; at: string; id: string } | null;
  activeTest: { id: string; answered: number } | null;
  plan: { cefr: string; goal: string; weeks: number; dailyMinutes: number; startDate: string; currentWeek: number; plan: PlanWeek[]; doneTaskIds: string[]; note: { en: string; kn?: string } | null } | null;
  map: { nodes: MapNode[]; mastered: number; total: number };
  game: { streak: number; xp: number; level: number; intoLevel: number; levelSize: number; toNext: number };
};

/** Plain-words meaning of each level for a college student, with a short Kannada line. */
export const CEFR_INFO: Record<Cefr, { name: string; profile: string; means: string; next: string; kn: string }> = {
  A1: {
    name: "Beginner",
    profile: "beginner",
    means: "You understand everyday words and very simple sentences: introductions, numbers, times and short notices.",
    next: "Build sentence patterns (am/is/are, simple present) so you can speak in full sentences.",
    kn: "ನೀವು ಮೂಲ ಇಂಗ್ಲಿಷ್ ಪದಗಳು ಮತ್ತು ಸರಳ ವಾಕ್ಯಗಳನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತೀರಿ.",
  },
  A2: {
    name: "Elementary",
    profile: "elementary",
    means: "You handle simple, routine situations: asking for directions, talking about your day, reading short notices and messages.",
    next: "Past tense, asking questions, and speaking a little longer each time.",
    kn: "ದಿನನಿತ್ಯದ ಸರಳ ವಿಷಯಗಳ ಬಗ್ಗೆ ನೀವು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಬಲ್ಲಿರಿ.",
  },
  B1: {
    name: "Intermediate",
    profile: "intermediate",
    means: "You manage most college and daily situations, follow the main points of clear speech and write simple connected text.",
    next: "Fluency: giving opinions, longer answers, and fewer small mistakes.",
    kn: "ಕಾಲೇಜು ಮತ್ತು ದಿನನಿತ್ಯದ ಹೆಚ್ಚಿನ ಸಂದರ್ಭಗಳನ್ನು ನೀವು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ನಿಭಾಯಿಸಬಲ್ಲಿರಿ.",
  },
  B2: {
    name: "Upper-intermediate",
    profile: "advanced",
    means: "You discuss many topics with confidence, understand the main ideas of complex text, and can take part in interviews and group discussions.",
    next: "Precision and tone: professional English, presentations and fewer fillers.",
    kn: "ನೀವು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಆತ್ಮವಿಶ್ವಾಸದಿಂದ ಚರ್ಚಿಸಿ ನಿಮ್ಮ ಅಭಿಪ್ರಾಯ ವಿವರಿಸಬಲ್ಲಿರಿ.",
  },
  C1: {
    name: "Advanced",
    profile: "advanced",
    means: "You express yourself fluently, catch implied meaning, and use English flexibly for study and work.",
    next: "Polish: style, persuasive speaking and nuance.",
    kn: "ಕಠಿಣ ವಿಷಯಗಳನ್ನೂ ನೀವು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಮತ್ತು ಸಹಜವಾಗಿ ವ್ಯಕ್ತಪಡಿಸಬಲ್ಲಿರಿ.",
  },
};

export const SKILL_LABEL: Record<Skill, string> = { grammar: "Grammar", vocabulary: "Vocabulary", reading: "Reading", listening: "Listening" };

export const GOAL_LABEL: Record<string, string> = {
  college: "College studies",
  interview: "Job interviews",
  placement: "Campus placements",
  daily_conversation: "Daily conversation",
  presentations: "Presentations",
};
