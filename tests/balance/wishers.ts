/** People who do what they are asked to, as far as they have the hands for it and the money, and as far as it makes sense to them. */
import { seasonOf, type WishId } from '@game/content';
import { expectedPh } from '@game/ground';
import type { Block, GameState, Way } from '@game/state';
import { apply, canHunt, fits } from '@game/step';
import { isSure } from '@game/wishes';
import { kindOf } from './bay';

/** What is done is not done again, although it stays open until the season ends. */
const open = (state: GameState, id: WishId): boolean => state.wishes.open.some((wish) => wish.id === id && !isSure(state, wish));
/** The tests and the lime that people ask for. They are for `spare` in the habits: done first, they take the labour from liming and planting, and cost about one win in a hundred. Trevor's work in town needs no line, as whoever has labour left goes there. */
export function tries(state: GameState): void {
  // Nobody spends the last of the money on it.
  if (state.cash <= 1_000) return;
  const some = (job: 'soil' | 'roots' | 'top', many: number, by: (block: Block) => number): void => {
    const blocks = state.blocks.filter((block) => fits(state, job, block) && (job === 'soil' || kindOf(block, state.season) !== 'poor')).sort((a, b) => by(a) - by(b)).slice(0, many).map(({ id }) => id);
    if (blocks.length === many) apply(state, { type: 'job', job, blocks });
  };
  if (open(state, 'soil')) some('soil', 3, ({ known }) => known.ph?.at ?? -1);
  const limed = state.blocks.find(({ doses, known: { ph } }) => doses > 0 && (ph === null || ph.added > 0));
  if (open(state, 'again') && limed !== undefined && fits(state, 'soil', limed)) apply(state, { type: 'job', job: 'soil', blocks: [limed.id] });
  if (open(state, 'roots')) some('roots', 2, ({ known }) => known.roots?.at ?? -1);
  if (open(state, 'lime')) some('top', 5, (block) => expectedPh(block, state.season) ?? 9);
}
/** The rest, for `play`, which asks this before each thing it does. */
export const grants = (way: Way, also: (state: GameState) => boolean = () => false) => (state: GameState): boolean => {
  if (state.phase !== 'work') return also(state);
  // Who hires a dog has little use for a closer friend, and a winter's mornings are for truffles.
  if (open(state, 'play') && way === 'mudge' && seasonOf(state.season) !== 'winter' && state.dog?.played === false) apply(state, { type: 'work', what: 'play' });
  const his = state.blocks[state.ferris ?? -1];
  if (open(state, 'named') && seasonOf(state.season) === 'winter' && his !== undefined && canHunt(state, his) && kindOf(his, state.season) !== 'poor') for (const by of [way, 'hire'] as const) apply(state, { type: 'harvest', way: by, block: his.id });
  return also(state);
};
