/** Whether a saved run can be gone on with. Each field can be sound by itself and the parts still disagree. */
import { isCard } from './cards';
import { isWhole, type Check } from './check';
import { BLOCKS, LAST_SEASON, yearOf } from './content';
import { isState, type GameState } from './state';

const isBlockOrNone = (id: number | null): boolean => id === null || isWhole(id, 0, BLOCKS - 1);

/** Whether there is what the phase needs, so that the player has a way out of it. */
function canLeave({ phase, season, crop, cards, lifeline, ending }: GameState): boolean {
  if (phase === 'hunt' || phase === 'market') return crop !== null;
  if (phase === 'evening') return cards.some(isCard);
  // It is for the seasons after it, and after the last there are none.
  if (phase === 'lifeline') return lifeline === null && season < LAST_SEASON;
  return phase !== 'over' || ending !== null;
}

function agrees(state: GameState): boolean {
  const { season, years, blocks } = state;
  if (season > LAST_SEASON || years.length !== yearOf(season) + 1 || years.some(({ year }, i) => year !== i)) return false;
  if (blocks.some(({ id, tree, stock, planted }, i) => id !== i || (tree === null) !== (stock === null) || (tree === null) !== (planted === null))) return false;
  return isBlockOrNone(state.start) && isBlockOrNone(state.ferris) && (state.phase === 'event') === (state.event !== null) && canLeave(state);
}

export const isRun: Check = (value) => isState(value) && agrees(value as GameState);
