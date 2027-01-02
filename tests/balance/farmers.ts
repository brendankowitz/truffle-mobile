/** People who furnish the two places beside the orchard, and look after what stands there, or do not. */
import { FARM, GOODS, KITCHEN, PLACES, seasonOf, type Good, type Thing } from '@game/content';
import { canGraze, canStock, costOf, has, mostKept, winterWorth } from '@game/farm';
import { canCook } from '@game/kitchen';
import { givesUp } from '@game/money';
import type { GameState } from '@game/state';
import { apply } from '@game/step';

/** For `play`, which asks this before each thing it does. They buy when `keeps` dollars are left for the orchard. */
export const farms = (things: readonly Thing[], cares = true, also: (state: GameState) => boolean = () => false, keeps = 1_500) => (state: GameState): boolean => {
  if (state.phase === 'work') {
    for (const what of things) {
      const at = state.farm.places.findIndex((place) => place === null), cost = has(state, what) ? null : costOf(state, at, what);
      if (cost !== null && state.cash >= cost + keeps) apply(state, { type: 'place', at, what });
    }
    if (cares) {
      apply(state, { type: 'box' });
      const { frames } = state.farm;
      if (frames !== null) apply(state, { type: 'honey', take: frames.flatMap((ripe, at) => (ripe ? [at] : [])).slice(0, FARM.frames - FARM.leave) });
      // Last winter's harvest is all that is known of the next one.
      if (canStock(state)) { const most = mostKept(state), kg = state.years.at(-2)?.kg ?? 0; apply(state, { type: 'shelf', keep: winterWorth(most, kg) > most * FARM.honey ? most : 0 }); }
      // Where a test found the roots thin, the sheep stay away.
      if (canGraze(state) && seasonOf(state.season) === 'spring') apply(state, { type: 'graze', blocks: state.blocks.filter(({ tree }) => tree !== null).sort((a, b) => (b.known.roots?.lo ?? 50) - (a.known.roots?.lo ?? 50)).slice(0, PLACES[state.place].graze).map(({ id }) => id) });
    }
  }
  return also(state);
};
/** For the habits: cooks what brings the most, where that is more than the truffles and the ten jars would bring this winter. Both numbers are on the sheet, but what the jars would bring has to be known. */
export function cooks(state: GameState): Good | null {
  const jars = mostKept(state), kg = state.years.at(-1)?.kg ?? 0, gain = (good: Good): number => KITCHEN.pays[good] - givesUp(state) - (good === 'honey' ? winterWorth(jars, kg) - winterWorth(Math.min(state.farm.jars - KITCHEN.jars, FARM.sold), kg) : 0);
  return GOODS.filter((good) => canCook(state, good) && gain(good) > 0).sort((a, b) => gain(b) - gain(a))[0] ?? null;
}
