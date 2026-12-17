import { ERROR_BANK, ORDER_BANK, type ErrorItem, type OrderItem } from "./bank";
import { ERROR_MORE } from "./bank-more-detective";
import { GAP_MORE } from "./bank-more-gap";
import { ORDER_MORE } from "./bank-more-order";
import { POLITE_MORE } from "./bank-more-polite";
import { SPELL_MORE } from "./bank-more-spell";
import { SPRINT_MORE } from "./bank-more-sprint";
import { GAP_BANK, POLITE_BANK, SPELL_BANK, SPRINT_BANK, type GapItem, type PoliteItem, type SpellItem, type SprintItem } from "./bank-quiz";

/** Every hand-checked item per game: the original bank plus the larger "more" banks. Rounds and re-grading read these. */
export const ERROR_POOL: readonly ErrorItem[] = [...ERROR_BANK, ...ERROR_MORE];
export const ORDER_POOL: readonly OrderItem[] = [...ORDER_BANK, ...ORDER_MORE];
export const GAP_POOL: readonly GapItem[] = [...GAP_BANK, ...GAP_MORE];
export const SPRINT_POOL: readonly SprintItem[] = [...SPRINT_BANK, ...SPRINT_MORE];
export const POLITE_POOL: readonly PoliteItem[] = [...POLITE_BANK, ...POLITE_MORE];
export const SPELL_POOL: readonly SpellItem[] = [...SPELL_BANK, ...SPELL_MORE];
