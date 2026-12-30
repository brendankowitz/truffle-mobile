/** What a kilogram is worth this winter, and what is owed for one that was promised and never came. The box and the market both reckon by it. */
import { PRICE, SALE } from './content';
import type { GameState } from './state';

export const kiloPrice = ({ market }: Pick<GameState, 'market'>): number => Math.round(PRICE * market);
export const fineOn = (state: Pick<GameState, 'market'>, missing: number): number => Math.round(missing * kiloPrice(state) * SALE.penalty);
