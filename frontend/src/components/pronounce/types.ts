export type Sentence = { id: string; text: string; level: string; focus?: string };
export type PairGroup = { id: string; label: string; tip: string; kn: string };
export type MinimalPair = { id: string; group: string; a: string; b: string };
export type Drills = { groups: PairGroup[]; pairs: MinimalPair[]; shadowing: Sentence[]; dictation: Sentence[] };
export type Cmp = { words: { word: string; heard: boolean }[]; missed: string[]; matchRate: number; limitations: string };
