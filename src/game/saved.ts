/** Whether a saved run can be gone on with. Each field can be sound by itself and the parts still disagree. */
import { isCard } from './cards';
import { isWhole, type Check } from './check';
import { BLOCKS, FARM, LABOUR, lastSeasonOf, PLACES, nameFor, seasonOf, WISH, yearOf, type Place } from './content';
import { SCHOOL } from './dog';
import { has } from './farm';
import { isState, type GameState } from './state';

/** The most that one card takes from the next season, or gives for it, with the labour that comes back for a wish. */
const LESS_LABOUR = 2, MORE_LABOUR = 3;
const isBlockOrNone = (id: number | null): boolean => id === null || isWhole(id, 0, BLOCKS - 1);

/** Whether there is what the phase needs, so that the player has a way out of it. */
function canLeave({ phase, place, season, crop, start, hunted, cards, lifeline, ending }: GameState): boolean {
  if (phase === 'hunt') return crop !== null && start !== null && hunted.includes(start);
  if (phase === 'evening') return cards.some(isCard);
  // It is for the seasons after it, and after the last there are none.
  if (phase === 'lifeline') return lifeline === null && season < lastSeasonOf(place);
  return phase !== 'over' || ending !== null;
}

/** Whether the farm holds together: what belongs to the hives is there only with them, and nothing is newer than today. */
function farmAgrees(state: GameState): boolean {
  const { places, boxes, crowded, frames, taken } = state.farm, hives = has(state, 'hives');
  if (places.some((place) => place !== null && (place.since < FARM.from || place.since > state.season)) || hives !== boxes > 0) return false;
  // The frames are there until they are taken, and there are no more of them taken than there were.
  return hives ? taken === null || (frames === null && taken.ripe + taken.open <= FARM.frames) : !crowded && frames === null && taken === null;
}

function agrees(state: GameState): boolean {
  const { place, season, years, blocks, hunted, sold, crop } = state, old = (PLACES[place] as Place).found !== null;
  if (season > lastSeasonOf(place) || years.length !== yearOf(season) + 1 || years.some(({ year }, i) => year !== i)) return false;
  // Nobody knows where trees come from that were there before the player.
  if (blocks.some(({ id, tree, stock, planted }, i) => id !== i || (tree === null) !== (planted === null) || (planted !== null && planted < 0 ? stock !== null || !old : (tree === null) !== (stock === null)))) return false;
  // A block tells of a hunt that was: in a winter so far, under the trees that stand there, and this winter's only where somebody has been.
  if (blocks.some(({ id, planted, last }) => last !== null && (planted === null || last.at < planted || last.at > season || seasonOf(last.at) !== 'winter' || (last.at === season && !hunted.includes(id))))) return false;
  if (new Set(hunted).size !== hunted.length || !hunted.every((id) => isWhole(id, 0, BLOCKS - 1))) return false;
  // There is a basket in winter alone, and none once it is sold.
  if (crop !== null && (sold || seasonOf(season) !== 'winter')) return false;
  // Something is owed only from an event that has been, and each comes once.
  if (state.later.some(({ id, since }, i) => since > season || !state.seen.includes(id) || state.later.findIndex((one) => one.id === id) !== i) || (state.lastEvent !== null && state.lastEvent > season)) return false;
  // Each wish is there once, whether it is open or granted.
  const { open, done } = state.wishes, asked = [...open.map(({ id }) => id), ...done];
  if (open.length > WISH.open || new Set(asked).size !== asked.length || open.some(({ since }) => since > season)) return false;
  return isBlockOrNone(state.start) && isBlockOrNone(state.ferris) && (state.phase === 'event') === (state.event !== null) && farmAgrees(state) && canLeave(state);
}

/** What the screens draw one by one, or a morning hides one by one: a number that no play leads to could stop them for good. */
const isInBounds = ({ labour, perks, dog }: GameState): boolean => isWhole(labour, 0, LABOUR + MORE_LABOUR) && isWhole(perks.labour, -LESS_LABOUR, MORE_LABOUR) && (dog === null || (dog.called === nameFor(dog.name, dog.called) && dog.schooling >= 0 && dog.schooling <= SCHOOL));

export const isRun: Check = (value) => isState(value) && agrees(value as GameState) && isInBounds(value as GameState);
