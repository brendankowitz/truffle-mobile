/** What a kilogram is worth this winter, what is owed for one that was promised and never came, what a Lifeline takes of a sale, and what it costs to wash, grade and carry it. The box and the market both reckon by it. */
import { COSTS, LIFELINES, PRICE, SALE } from './content';
import type { GameState } from './state';

export const kiloPrice = ({ market }: Pick<GameState, 'market'>): number => Math.round(PRICE * market);
export const fineOn = (state: Pick<GameState, 'market'>, missing: number): number => Math.round(missing * kiloPrice(state) * SALE.penalty);
/** What a sale of that worth brings, and what others have of it: whoever bought a quarter, and whoever bought a tenth. Each is rounded by itself and from the whole, so that no dollar hangs on the order. */
export function paidFor({ lifeline }: Pick<GameState, 'lifeline'>, worth: number, tenth = 0): { readonly money: number; readonly quarter: number; readonly tenth: number } {
  const paid = worth * (lifeline === 'coop' ? LIFELINES.coop.pays : 1);
  return { money: Math.round(paid), quarter: lifeline === 'share' ? Math.round(paid * LIFELINES.share.takes) : 0, tenth: Math.round(paid * tenth) };
}
/** Rounded as money going out is rounded in the books, a half towards zero. */
export const freightOf = (kg: number): number => -Math.round(-kg * COSTS.kilo);
