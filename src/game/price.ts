/** What a kilogram is worth this winter, what is owed for one that was promised and never came, and what it costs to wash, grade and carry it. The box and the market both reckon by it. */
import { COSTS, PRICE, SALE } from './content';
import type { GameState } from './state';

export const kiloPrice = ({ market }: Pick<GameState, 'market'>): number => Math.round(PRICE * market);
export const fineOn = (state: Pick<GameState, 'market'>, missing: number): number => Math.round(missing * kiloPrice(state) * SALE.penalty);
/** Rounded as money going out is rounded in the books, a half towards zero. */
export const freightOf = (kg: number): number => -Math.round(-kg * COSTS.kilo);
