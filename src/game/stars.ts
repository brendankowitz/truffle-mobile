/** Three small aims beside the big one. They change nothing in a run, and are read off it. */
import { lastSeasonOf, PLACES, yearOf } from './content';
import { isUntouched } from './ground';
import { bestFlown } from './box';
import type { GameState } from './state';

export const STARS = ['early', 'full', 'small'] as const;
export type Star = (typeof STARS)[number];

/** The blocks that have been planted here, cleared since or not. In an orchard that was there before, those that were limed, tended, given spores or cleared. */
export const workedOn = ({ place, blocks }: Pick<GameState, 'place' | 'blocks'>): number => blocks.filter((block) => (PLACES[place].found === null ? block.tree !== null || block.notes.some(({ kind }) => kind === 'planted') : !isUntouched(block))).length;
/** The stars that a run shows beyond doubt as it stands. Asked after every command, it sees each one in the moment that it is won, and later it may no longer be able to tell. */
export function starsOf(state: GameState): readonly Star[] {
  const { early, full, small } = PLACES[state.place].stars;
  return STARS.filter((star) => (star === 'full' ? (state.box === null ? state.bestKg : bestFlown(state.box)) >= full : state.won && (star === 'early' ? yearOf(state.season) <= early : workedOn(state) <= small)));
}
/** Whether this run can still win it. A run that has won has settled the two that go by the win. */
export function canStill(state: GameState, star: Star): boolean {
  const { early, small } = PLACES[state.place].stars;
  if (state.phase === 'over') return false;
  if (star === 'full') return state.season < lastSeasonOf(state.place) || !state.sold;
  return !state.won && (star === 'early' ? yearOf(state.season) <= early : workedOn(state) <= small);
}
