export type TalkCorrection = { original: string; corrected: string; why: string; category?: string };
export type TalkSlip = { category: string; original: string; corrected: string };
export type TalkMetrics = { words: number; wpm: number | null; fillers: number; fillerWords: Record<string, number> };
export type TalkTeach = { meaning: string; say_it: string; note?: string };
export type TalkReply = { reply: string; teach: TalkTeach | null; repeat?: "correct" | "retry" | null; correction: TalkCorrection | null; natural: string; slips: TalkSlip[]; kannada_hint: string; metrics?: TalkMetrics; saved?: number };

export type UiTurn =
  | { role: "user"; text: string; spoken: boolean; lang?: string; metrics?: TalkMetrics; correction?: TalkCorrection | null; natural?: string; slips?: TalkSlip[] }
  | { role: "assistant"; text: string; kannadaHint?: string; teach?: TalkTeach | null };

export type TalkReport = {
  went_well: string;
  better: { original: string; better: string } | null;
  practise_next: string;
  corrections: TalkCorrection[];
  stats: { turns: number; words: number; fillers: number; wpm: number | null; spokenTurns: number; minutes: number; range: number; unique: number; contentWords?: number };
  fillerWords: Record<string, number>;
  vocab: { newWords: string[]; overused: { word: string; count: number }[] };
  savedToMistakeBook: number;
  remembered: string[];
};

export type Focus = { category: string; label: string; topic: string; opener: string; tip: string; open: number } | null;
