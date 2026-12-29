/** People who do what they are asked to, as far as they have the hands for it and the money, and as far as it makes sense to them. */
import { seasonOf, type WishId } from '@game/content';
import { expectedPh } from '@game/ground';
import type { Block, GameState, Way } from '@game/state';
import { apply, canHunt, fits } from '@game/step';
import { kindOf } from './bay';

/** For `play`, which asks this before each thing it does. */
export const grants = (way: Way, also: (state: GameState) => boolean = () => false) => (state: GameState): boolean => {
  if (state.phase !== 'work') return also(state);
  const open = (id: WishId): boolean => state.wishes.open.some((wish) => wish.id === id), some = (job: 'soil' | 'roots' | 'top', many: number, by: (block: Block) => number): void => {
    const blocks = state.blocks.filter((block) => fits(state, job, block) && (job === 'soil' || kindOf(block, state.season) !== 'poor')).sort((a, b) => by(a) - by(b)).slice(0, many).map(({ id }) => id);
    if (blocks.length === many) apply(state, { type: 'job', job, blocks });
  };
  // Nobody spends the last of the money on it.
  if (state.cash > 1_000) {
    if (open('soil')) some('soil', 3, ({ known }) => known.ph?.at ?? -1);
    if (open('roots')) some('roots', 2, ({ known }) => known.roots?.at ?? -1);
    if (open('lime')) some('top', 5, (block) => expectedPh(block, state.season) ?? 9);
  }
  // Who hires a dog has little use for a closer friend, and a winter's mornings are for truffles.
  if (open('play') && way === 'mudge' && seasonOf(state.season) !== 'winter' && state.dog?.played === false) apply(state, { type: 'work', what: 'play' });
  const his = state.blocks[state.ferris ?? -1];
  if (open('named') && seasonOf(state.season) === 'winter' && his !== undefined && canHunt(state, his) && kindOf(his, state.season) !== 'poor') for (const by of [way, 'hire'] as const) apply(state, { type: 'harvest', way: by, block: his.id });
  return also(state);
};
