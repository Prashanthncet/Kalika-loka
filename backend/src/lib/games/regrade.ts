import type { GameId } from "../models/games";
import { ERROR_BANK, ORDER_BANK } from "./bank";
import { GAP_BANK, POLITE_BANK, SPELL_BANK, SPRINT_BANK } from "./bank-quiz";
import { gradeChoice, gradeFix, gradeOrder, gradeSpell, gradeSpot } from "./grade";

/** One answer as the device reports it (see the score route's schema). */
export type ResultIn = { id: string; correct: boolean; tap?: number; choice?: string; tiles?: string[] };

const CHOICE_BANKS = { gap: GAP_BANK, sprint: SPRINT_BANK, polite: POLITE_BANK } as const;

/**
 * Server-side grading of one answer. Bank items are always re-graded; the device's own `correct` is only
 * trusted for Detective/Order items made by the AI (not in the bank) and for Vocabulary Pairs (the learner's own words).
 * The four quiz games have no AI items, so an unknown id or a missing answer is simply wrong.
 */
export function regrade(game: GameId, r: ResultIn): boolean {
  if (game === "gap" || game === "sprint" || game === "polite") {
    const it = (CHOICE_BANKS[game] as readonly { id: string; answer: string }[]).find((x) => x.id === r.id);
    return !!it && gradeChoice(it, r.choice);
  }
  if (game === "spell") {
    const it = SPELL_BANK.find((x) => x.id === r.id);
    return !!it && gradeSpell(it, r.choice);
  }
  if (game === "detective") {
    const it = ERROR_BANK.find((x) => x.id === r.id);
    if (it) return r.tap !== undefined && r.choice !== undefined && gradeSpot(it, r.tap) && gradeFix(it, r.choice);
  }
  if (game === "order") {
    const it = ORDER_BANK.find((x) => x.id === r.id);
    if (it) return !!r.tiles && gradeOrder(it, r.tiles);
  }
  return r.correct;
}
