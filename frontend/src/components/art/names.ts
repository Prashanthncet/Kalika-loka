/** Plain (server-safe) lists of the art names, for loops and type unions. */
export const SECTION_NAMES = ["dashboard", "path", "talk", "speak", "pronounce", "write", "games", "mistakes", "learn", "classroom", "library", "vocabulary", "tutor", "translate", "progress", "profile"] as const;
export type SectionName = (typeof SECTION_NAMES)[number];

export const GAME_IDS = ["detective", "order", "pairs", "gap", "spell", "sprint", "polite"] as const;
export type GameId = (typeof GAME_IDS)[number];

export const EMPTY_KINDS = ["empty", "offline", "success", "welcome"] as const;
export type EmptyKind = (typeof EMPTY_KINDS)[number];

export const PORTRAIT_NAMES = ["kavya", "arjun", "meera", "rohan"] as const;
export type PortraitName = (typeof PORTRAIT_NAMES)[number];

export type ArtTone = "auto" | "espresso" | "accent" | "paper";
