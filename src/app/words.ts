/** How numbers and seasons are put. */
import { GOAL, seasonOf, yearOf, type Season } from '@game/content';
export const dollars = (amount: number): string => `${amount < 0 ? '−' : ''}$${Math.abs(Math.round(amount)).toLocaleString('en-NZ')}`;
/** Whole from 10 on, but what falls short of the goal is never rounded up to it. */
export const kilos = (kg: number): string => `${kg < 10 ? Math.round(kg * 10) / 10 : kg < GOAL.kg && Math.round(kg) >= GOAL.kg ? Math.floor(kg * 10) / 10 : Math.round(kg)}`;
export const count = (n: number, one: string, more = `${one}s`): string => `${n} ${n === 1 ? one : more}`;
export const SEASON_NAMES: Readonly<Record<Season, string>> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export const whenOf = (season: number): string => `${SEASON_NAMES[seasonOf(season)]}, year ${yearOf(season)}`;
export const JOB_WORDS = {
  lime: { name: 'Lime', does: 'pH up 0.6, before planting only' }, top: { name: 'Top up lime', does: 'pH up 0.3. Past 8.3 is too much' }, plant: { name: 'Plant', does: 'Twenty trees a block' }, soil: { name: 'Soil test', does: 'pH and water. Best at pH 7.5 to 8.3' }, roots: { name: 'Root test', does: 'What lives on the roots' },
  tend: { name: 'Weed and prune', does: 'Roots spread faster this year' }, traps: { name: 'Spore traps', does: 'Mating balance towards even' }, clear: { name: 'Clear', does: 'Pulls the trees out' },
} as const;
export const STOCK_WORDS = {
  certified: { name: 'Certified', does: 'Good roots, hardly ever the wrong ones' }, bargain: { name: 'Bargain nursery', does: 'Anything from nothing to good. One in four has the wrong truffle' }, diy: { name: 'Do it yourself', does: 'Plain trees and a jar of spores. Slow to plant' },
} as const;
export const TREE_WORDS = { hazel: { name: 'Hazel', does: 'First fruit about year 5. Thirsty' }, oak: { name: 'English oak', does: 'First fruit about year 6. Bears drought' } } as const;
