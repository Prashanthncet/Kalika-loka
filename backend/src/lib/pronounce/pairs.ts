/**
 * Minimal pairs chosen for sounds Kannada speakers often merge in English.
 * Static data plus pure grading; nothing here scores pronunciation.
 */
export type PairGroup = { id: string; label: string; tip: string; kn: string };
export type MinimalPair = { id: string; group: string; a: string; b: string };

export const PAIR_GROUPS: PairGroup[] = [
  { id: "v-w", label: "v / w", tip: "v: top teeth touch the lower lip. w: round the lips, teeth do not touch.", kn: "v: ಮೇಲಿನ ಹಲ್ಲು ಕೆಳತುಟಿಯನ್ನು ಮುಟ್ಟುತ್ತದೆ. w: ತುಟಿಗಳನ್ನು ಗುಂಡಾಗಿ ಮಾಡಿ, ಹಲ್ಲು ಮುಟ್ಟುವುದಿಲ್ಲ." },
  { id: "s-sh", label: "s / sh", tip: "s: smile, tongue near the teeth. sh: push the lips forward, tongue a little back.", kn: "s: ನಗುವಂತೆ ತುಟಿ. sh: ತುಟಿಗಳನ್ನು ಮುಂದೆ ಚಾಚಿ." },
  { id: "z-s", label: "z / s / j", tip: "z is a buzzing s: your throat vibrates. j starts with the tongue touching the roof of the mouth.", kn: "z ಹೇಳುವಾಗ ಗಂಟಲು ಕಂಪಿಸುತ್ತದೆ (ಜೇನುನೊಣದಂತೆ ಝೇಂಕಾರ). s ನಲ್ಲಿ ಕಂಪನ ಇಲ್ಲ." },
  { id: "vowel-length", label: "short / long vowels", tip: "Short vowels (ship, full) are quick and relaxed. Long vowels (sheep, fool) are held longer.", kn: "ship, full: ಹ್ರಸ್ವ ಸ್ವರ. sheep, fool: ದೀರ್ಘ ಸ್ವರ, ಸ್ವಲ್ಪ ಹೆಚ್ಚು ಹೊತ್ತು ಎಳೆಯಿರಿ." },
  { id: "th-t", label: "th / t", tip: "th (thin): put the tongue tip lightly between the teeth and blow. t: tongue behind the teeth.", kn: "th: ನಾಲಿಗೆಯ ತುದಿ ಹಲ್ಲುಗಳ ನಡುವೆ ಇಟ್ಟು ಗಾಳಿ ಬಿಡಿ. ಇದು 'ಥ' ಅಲ್ಲ." },
  { id: "th-d", label: "th / d", tip: "th (they): tongue between the teeth with voice. d: tongue taps behind the teeth.", kn: "they ನಲ್ಲಿ ನಾಲಿಗೆ ಹಲ್ಲುಗಳ ನಡುವೆ, ಧ್ವನಿಯೊಂದಿಗೆ. day ನಲ್ಲಿ ನಾಲಿಗೆ ಹಲ್ಲಿನ ಹಿಂದೆ." },
  { id: "f-p", label: "f / p", tip: "f: top teeth on the lower lip and let air flow. p: close both lips, then pop them open.", kn: "f: ಮೇಲಿನ ಹಲ್ಲು ಕೆಳತುಟಿಯ ಮೇಲೆ, ಗಾಳಿ ಹರಿಯಲಿ. ಇದು 'ಫ' (ph) ಅಲ್ಲ." },
  { id: "final", label: "final consonants", tip: "Say the last sound clearly: card ends with a soft voiced d, cart with a short t.", kn: "ಪದದ ಕೊನೆಯ ವ್ಯಂಜನವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳಿ; ಕೊನೆಯಲ್ಲಿ 'ಉ' ಸೇರಿಸಬೇಡಿ." },
];

const P = (group: string, list: [string, string][]): MinimalPair[] => list.map(([a, b]) => ({ id: `${a}-${b}`, group, a, b }));

export const MINIMAL_PAIRS: MinimalPair[] = [
  ...P("v-w", [["vest", "west"], ["vine", "wine"], ["vet", "wet"], ["veil", "wail"], ["viper", "wiper"], ["vent", "went"]]),
  ...P("s-sh", [["sip", "ship"], ["seat", "sheet"], ["sell", "shell"], ["sort", "short"], ["save", "shave"], ["sign", "shine"]]),
  ...P("z-s", [["zip", "sip"], ["zeal", "seal"], ["prize", "price"], ["eyes", "ice"], ["buzz", "bus"], ["zest", "jest"]]),
  ...P("vowel-length", [["ship", "sheep"], ["full", "fool"], ["live", "leave"], ["fill", "feel"], ["pull", "pool"], ["bit", "beat"], ["still", "steal"]]),
  ...P("th-t", [["thin", "tin"], ["three", "tree"], ["thank", "tank"], ["thought", "taught"], ["path", "pat"], ["both", "boat"]]),
  ...P("th-d", [["they", "day"], ["then", "den"], ["though", "dough"], ["breathe", "breed"], ["there", "dare"]]),
  ...P("f-p", [["fan", "pan"], ["fine", "pine"], ["feel", "peel"], ["coffee", "copy"], ["leaf", "leap"], ["fast", "past"]]),
  ...P("final", [["cart", "card"], ["bet", "bed"], ["back", "bag"], ["rope", "robe"], ["half", "have"], ["cap", "cab"]]),
];

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z' ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Which word of the pair did the speech recogniser write? Not a score: just what the browser heard. */
export function whichHeard(pair: Pick<MinimalPair, "a" | "b">, transcript: string): "a" | "b" | "both" | "neither" {
  const w = words(transcript);
  const hasA = w.includes(pair.a.toLowerCase());
  const hasB = w.includes(pair.b.toLowerCase());
  return hasA && hasB ? "both" : hasA ? "a" : hasB ? "b" : "neither";
}

/** Listen mode: did the learner pick the word that was played? */
export function gradeListen(played: "a" | "b", picked: "a" | "b") {
  return played === picked;
}
