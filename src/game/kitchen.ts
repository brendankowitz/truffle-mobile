/** What the farm's kitchen makes of the small and torn truffles: one batch a year at most, chosen as the basket is sold and paid for by the stand later on. It takes no labour, and nobody has to use it. */
import { GOODS, KITCHEN, lastSeasonOf, type Good } from './content';
import { weigh } from './box';
import { book, type Crop, type GameState } from './state';

/** Whether something can be made of this basket. Shut is where there is too little, nobody to come back for it in spring, or no basket at all, and then there is nothing to say. The restaurants come first. */
export function kitchenOf({ crop, box, rope, farm, signed, season, place }: GameState): 'open' | 'promised' | 'shut' {
  if (crop === null || box !== null || rope !== null || farm.batch !== null || season >= lastSeasonOf(place) || crop.small < KITCHEN.takes) return 'shut';
  return weigh(crop.black - KITCHEN.takes) >= signed ? 'open' : 'promised';
}
/** Whether there is a kitchen to come home to in the winter after this autumn. */
export const mayCook = ({ box, rope, season, place }: GameState): boolean => box === null && rope === null && season + 1 < lastSeasonOf(place);
export const hasJars = ({ farm }: GameState): boolean => farm.jars >= KITCHEN.jars;
export const canCook = (state: GameState, what: Good): boolean => (GOODS as readonly unknown[]).includes(what) && kitchenOf(state) === 'open' && (what !== 'honey' || hasJars(state));
/** What is left of a basket for the market. The small ones were the worst of it, so the rest is better, but never worth less than nothing. */
export function without(crop: Crop): Crop {
  const black = weigh(crop.black - KITCHEN.takes);
  return { ...crop, black, small: weigh(crop.small - KITCHEN.takes), quality: black > 0 ? Math.max(0, crop.quality * crop.black - KITCHEN.small * KITCHEN.takes) / black : crop.quality };
}
/** Puts a batch by, for the season in which the stand sells it. */
export function cook(state: GameState, what: Good): void { if (what === 'honey') state.farm.jars -= KITCHEN.jars; state.farm.batch = { what, ready: state.season + KITCHEN.waits[what] }; }
const BOOKS = { butter: 'Truffle butter and salt', honey: 'Truffle honey', cheese: 'Truffle cheese' } as const satisfies Record<Good, string>;
/** The stand sells what waits there. */
export function sellBatch(state: GameState): void { const { farm } = state; if (farm.batch !== null) { book(state, BOOKS[farm.batch.what], KITCHEN.pays[farm.batch.what]); farm.batch = null; } }
