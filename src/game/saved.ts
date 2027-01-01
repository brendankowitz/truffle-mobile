/** Whether a saved run can be gone on with. Each field can be sound by itself and the parts still disagree. */
import { isCard } from './cards';
import { isWhole, type Check } from './check';
import { BLOCKS, FARM, KITCHEN, LABOUR, lastSeasonOf, PLACES, nameFor, SEASONS, seasonOf, WATER, WISH, yearOf, type Place } from './content';
import { SCHOOL } from './dog';
import { has } from './farm';
import { isState, type GameState } from './state';

/** The most that one card gives for the next season, or takes from it. */
const MOST_LABOUR = 2;
const isBlockOrNone = (id: number | null): boolean => id === null || isWhole(id, 0, BLOCKS - 1);

/** Whether there is what the phase needs, so that the player has a way out of it. */
function canLeave({ phase, place, season, crop, start, hunted, cards, lifeline, ending, box, rope }: GameState): boolean {
  if (phase === 'hunt') return crop !== null && start !== null && hunted.includes(start);
  if (phase === 'evening') return cards.some(isCard);
  // The question about the box stands for as long as it is not answered, and is asked again after an event.
  if (box?.asks === true ? phase !== 'box' && phase !== 'event' : phase === 'box') return false;
  // It is for the seasons after it, and after the last there are none.
  if ((rope?.today != null) !== (phase === 'rope')) return false;
  if (phase === 'lifeline') return lifeline === null && season < lastSeasonOf(place);
  return phase !== 'over' || ending !== null;
}

/** Whether the farm holds together: what belongs to the hives is there only with them, and nothing is newer than today. */
function farmAgrees(state: GameState): boolean {
  const { places, boxes, crowded, frames, taken, batch } = state.farm, hives = has(state, 'hives');
  if (places.some((place) => place !== null && (place.since < FARM.from || place.since > state.season)) || hives !== boxes > 0) return false;
  // A batch is made in winter, before the last one, and waits until its season.
  if (batch !== null && (state.box !== null || state.rope !== null || batch.ready < state.season || batch.ready > lastSeasonOf(state.place) || batch.ready - KITCHEN.waits[batch.what] > state.season || seasonOf(batch.ready - KITCHEN.waits[batch.what]) !== 'winter')) return false;
  // The frames are there until they are taken, and there are no more of them taken than there were.
  return hives ? taken === null || (frames === null && taken.ripe + taken.open <= FARM.frames) : !crowded && frames === null && taken === null;
}

/** Water where it is bought and nowhere else: no more of it than there can be, each block once, and a line for every summer that is over. */
function hasWater({ place, season, water }: GameState): boolean {
  if (water === null || (PLACES[place] as Place).water === null) return water === null && (PLACES[place] as Place).water === null;
  const { bid, lots, watered, straw, summers, dry, full, pond } = water, blocks = [...watered, ...straw], over = yearOf(season) + (season % 4 > 1 ? 1 : 0);
  if (lots > WATER.most || (lots > 0 && bid?.won !== true) || (bid !== null && (bid.lots < 1 || bid.lots > WATER.most || lots > bid.lots)) || (full && !pond)) return false;
  // An evening in summer has that summer in its notes already.
  if (summers.some(({ year }, i) => year !== i) || (summers.length !== over && !(season % 4 === 1 && summers.length === over + 1)) || dry > summers.length) return false;
  return new Set(blocks).size === blocks.length && blocks.every((id) => isWhole(id, 0, BLOCKS - 1));
}
/** The rope where it is and nowhere else: its days in the order of their winters, each sold as it says, and no more of them than mornings allow. Trees are tired only where old ones stand. */
function hasRope({ place, season, signed, crop, rope, blocks }: GameState): boolean {
  const { rope: rules, old } = PLACES[place] as Place;
  if ((rope === null) !== (rules === null) || (old === null && blocks.some(({ tired }) => tired > 0))) return false;
  if (rope === null || rules === null) return true;
  const { today, fixed, days } = rope;
  if (signed !== 0 || (fixed !== null && fixed > yearOf(season)) || (today !== null && (crop === null || seasonOf(season) !== 'winter'))) return false;
  return days.every(({ year, how, kg, price, rope: drops, well }, i) => year <= yearOf(season) && year >= (days[i - 1]?.year ?? 0) && (how === 'watch') === (kg === 0) && (how !== 'fixed' || year === fixed) && well === (kg >= rules.least && (how === 'wait' || how === 'left' ? drops >= price : price >= drops)) && days.filter((day) => day.year === year).length <= BLOCKS / rules.every);
}
/** The box and what can befall a place, where they are and nowhere else: a line for each winter with a morning in it, and only blocks that it can reach. */
function hasBox({ place, season, signed, crop, box, danger, blocks }: GameState): boolean {
  const { box: rules, danger: comes } = PLACES[place] as Place;
  if ((box === null) !== (rules === null) || (danger === null) !== (comes === null)) return false;
  if (box !== null && (box.winters.some(({ year }, i) => year > yearOf(season) || year <= (box.winters[i - 1]?.year ?? -1)) || box.served > signed || (box.asks && box.kg <= 0) || Math.abs(box.rate - 1) > (rules?.rate ?? 0) + 1e-9 || (box.kg > 0 && crop === null))) return false;
  if (danger === null || comes === null) return blocks.every(({ barren }) => barren === 0);
  if (danger.outlook !== null && (danger.struck !== null || yearOf(season) < comes.from || season % 4 < SEASONS.indexOf(comes.told) || season % 4 > SEASONS.indexOf(comes.comes))) return false;
  const { struck } = danger;
  if (struck === null) return blocks.every(({ barren }) => barren === 0);
  const edge: readonly number[] = comes.edge.flat();
  return struck.year >= comes.from && struck.year <= yearOf(season) && struck.near <= edge.length && new Set(struck.blocks).size === struck.blocks.length && struck.blocks.every((id) => edge.includes(id)) && struck.blocks.length === Math.min(struck.near, comes.blocks[struck.ready ? 1 : 0]);
}
function agrees(state: GameState): boolean {
  const { place, season, years, blocks, hunted, sold, crop } = state, old = (PLACES[place] as Place).found !== null;
  if (season > lastSeasonOf(place) || years.length !== yearOf(season) + 1 || years.some(({ year }, i) => year !== i)) return false;
  // Nobody knows where trees come from that were there before the player.
  if (blocks.some(({ id, tree, stock, planted }, i) => id !== i || (tree === null) !== (planted === null) || (planted !== null && planted < 0 ? stock !== null || !old : (tree === null) !== (stock === null)))) return false;
  // A block tells of a hunt that was: in a winter so far, under the trees that stand there, and this winter's only where somebody has been.
  if (blocks.some(({ id, planted, last }) => last !== null && ((last.at !== season && (planted === null || last.at < planted)) || last.at > season || seasonOf(last.at) !== 'winter' || (last.at === season && !hunted.includes(id))))) return false;
  if (new Set(hunted).size !== hunted.length || !hunted.every((id) => isWhole(id, 0, BLOCKS - 1))) return false;
  // There is a basket in winter alone, and none once it is sold.
  if (crop !== null && (sold || seasonOf(season) !== 'winter' || crop.small > (state.box === null ? crop.black + 1e-9 : 0))) return false;
  // Something is owed only from an event that has been, and each comes once.
  if (state.later.some(({ id, since }, i) => since > season || !state.seen.includes(id) || state.later.findIndex((one) => one.id === id) !== i) || (state.lastEvent !== null && state.lastEvent > season)) return false;
  // Each wish is there once, whether it is open, granted or gone.
  const { open, done, gone } = state.wishes, asked = [...open.map(({ id }) => id), ...done, ...gone];
  if (open.length > WISH.open || new Set(asked).size !== asked.length || open.some(({ since }) => since > season)) return false;
  return isBlockOrNone(state.start) && isBlockOrNone(state.ferris) && (state.phase === 'event') === (state.event !== null) && farmAgrees(state) && hasWater(state) && hasBox(state) && hasRope(state) && canLeave(state);
}

/** What the screens draw one by one, or a morning hides one by one: a number that no play leads to could stop them for good. */
const isInBounds = ({ labour, perks, dog }: GameState): boolean => isWhole(labour, 0, LABOUR + MOST_LABOUR) && isWhole(perks.labour, -MOST_LABOUR, MOST_LABOUR) && (dog === null || (dog.called === nameFor(dog.name, dog.called) && dog.schooling >= 0 && dog.schooling <= SCHOOL));

export const isRun: Check = (value) => isState(value) && agrees(value as GameState) && isInBounds(value as GameState);
