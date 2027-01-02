/** How numbers and seasons are put. */
import { bestOf } from '@game/box';
import { canHunt } from '@game/step';
import { GROUND, PLACE_IDS, PLACES, seasonOf, TREES, yearOf, type Goal, type Place, type PlaceId, type Season, type Tree } from '@game/content';
import { ageOf, isFound } from '@game/ground';
import { PUFFIN, type Moment } from '@game/photo';
import { workedOn, type Star } from '@game/stars';
import type { Block, Crop, GameState } from '@game/state';
import { gastonsBlock, huntsOf } from '@game/stories';
import { isParched } from '@game/water';
import { limeOn } from '@render/layout';
import { PUFFIN as PUFFIN_WORDS } from '../story/away';
import * as ROPED from '../story/quercy';
import { TRAPPED } from '../story/apart';
import { FLOWN } from '../story/flown';
import * as SOUTH from '../story/manjimup';
import { KIND_WORDS, type KindWords } from '../story/visits';
import type { Sitter } from './camera';
import type { Work } from './works';
export const dollars = (amount: number): string => `${amount < 0 ? '−' : ''}$${Math.abs(Math.round(amount)).toLocaleString('en-NZ')}`;
/** Whether a weight that falls short of a goal would look as if it had reached it. */
const flatters = (kg: number, shown: number): boolean => PLACE_IDS.some((place) => { const goal: Goal = PLACES[place].goal; return ['kg' in goal ? goal.kg : null, PLACES[place].stars.full].some((mark) => mark !== null && kg < mark && shown >= mark); });
/** Whole from 10 on, but what falls short of a goal or a star is never rounded up to it. */
export const kilos = (kg: number): string => `${kg < 10 ? Math.round(kg * 10) / 10 : flatters(kg, Math.round(kg)) ? Math.floor(kg * 10) / 10 : Math.round(kg)}`;
/** A weight in the box, for a line that says the unit itself. What is there is never nothing, however little. */
export const onBox = (kg: number): string => (kg > 0 && kilos(kg) === '0' ? 'under 0.1' : kilos(kg));
/** A line with room for sums, once they are in it. */
export const filled = (line: string, sums: Readonly<Record<string, string | number>>): string => line.replace(/\{([a-z]+)\}/g, (gap, name: string) => `${sums[name] ?? gap}`);
/** A weight on the scales. What is there is never nothing, however little. */
export const weighed = (kg: number): string => (kg > 0 && kilos(kg) === '0' ? 'Under 50 g' : `${kilos(kg)} kg`);
/** What is written beside the tick on a searched block: no unit, for the room there is. */
export const markOf = (kg: number | undefined): string => (kg === undefined ? '' : kg > 0 && kilos(kg) === '0' ? '<0.1' : kilos(kg));
/** What the scales would show of the basket. */
export const onScales = (crop: Crop | null): number => Math.round(((crop?.black ?? 0) + (crop?.over ?? 0)) * 100) / 100;
/** The basket, always to a tenth: beside blocks of 0.3 kg, "1 kg" looks like a sum gone wrong. Never rounded up to the goal. */
export function inBasket(kg: number): string {
  const tenths = Math.round(kg * 10) / 10;
  if (kg === 0) return '0 kg';
  return tenths === 0 ? 'Under 50 g' : `${(flatters(kg, tenths) ? Math.floor(kg * 10) / 10 : tenths).toFixed(1)} kg`;
}
/** How high the row under the header is, with the gap above it and one below. */
export const ROW = 60;
/** Whether there is anything to sell, in the basket or in the box that is flown out. Behind the rope only ripe black truffle is bought. */
export const laden = ({ crop, box, rope }: Pick<GameState, 'crop' | 'box' | 'rope'>): boolean => crop !== null && (crop.black > 0 || (rope === null && crop.black + crop.over + crop.unripe + crop.rival + (box?.kg ?? 0) > 0));
/** Whether the Kennel is taken up by the hunt: a basket or a box to sell, or a block that can still be searched. Only then is the companion not there to be taught. */
export const huntOn = (state: GameState): boolean => laden(state) || state.blocks.some((block) => canHunt(state, block));
export const count = (n: number, one: string, more = `${one}s`): string => `${n} ${n === 1 ? one : more}`;
export const SEASON_NAMES: Readonly<Record<Season, string>> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
/** What the year of a season is called. The one before the count is for preparing bare ground, and in an orchard that was there before it is simply the first. */
export const yearNameOf = (season: number, place: PlaceId): string => (yearOf(season) > 0 ? `year ${yearOf(season)}` : PLACES[place].found === null ? 'prep year' : 'first year');
export const whenOf = (season: number, place: PlaceId): string => `${SEASON_NAMES[seasonOf(season)]}, ${yearNameOf(season, place)}`;
/** Odds, as a fraction that somebody would say. */
export function chance(of: number): string { if (of >= 1) return 'always'; const parts = [3, 4, 10].find((one) => Math.abs(of * one - Math.round(of * one)) < 1e-6) ?? 10; return `${Math.round(of * parts)} in ${parts}`; }
export const JOB_WORDS = {
  straw: { name: 'Straw', does: 'Keeps about half of a thirsty crop. Not needed where water comes' },
  lime: { name: 'Lime', does: 'pH up 0.6, before planting only' }, top: { name: 'Top up lime', does: 'pH up 0.3. Sinks in slowly, so twice a year. Past 8.3 is too much' }, plant: { name: 'Plant', does: 'Twenty trees a block' }, soil: { name: 'Soil test', does: 'pH and water. Best at pH 7.5 to 8.3' }, roots: { name: 'Root test', does: 'What lives on the roots' },
  tend: { name: 'Weed and prune', does: 'Roots spread faster this year' }, traps: { name: 'Spore traps', does: 'Mating balance towards even' }, clear: { name: 'Clear', does: 'Pulls the trees out' },
} as const;
export const STOCK_WORDS = {
  certified: { name: 'Certified', does: 'Good roots, hardly ever the wrong ones' }, bargain: { name: 'Bargain nursery', does: 'Roots by luck. One in four is wrong' }, diy: { name: 'Do it yourself', does: 'Plain trees and a jar of spores. Slow to plant' },
} as const;
const TREE_WORDS = { hazel: { name: 'Hazel', does: 'First fruit about year 5. Thirsty' }, oak: { name: 'English oak', does: 'First fruit about year 6. Bears drought' } } as const;
/** What a tree is called there, and what is said of it. Where the beetles are, the oaks are of another kind. */
export const treeWords = ({ place }: Pick<GameState, 'place'>, tree: Tree): { readonly name: string; readonly does: string } => (tree === 'oak' && TRAPPED !== null && (PLACES[place] as Place).beetles !== null ? { ...TREE_WORDS.oak, name: TRAPPED.OAK } : TREE_WORDS[tree]);
/** Whether these are the oaks of a place where they were old from the start. */
export const isOldOak = ({ place }: Pick<GameState, 'place'>, block: Block): boolean => (PLACES[place] as Place).old !== null && isFound(block);
/** What a block's trees are called. Old oaks go by what they are, and not by the kind that is planted today. */
export const treeName = (state: Pick<GameState, 'place'>, block: Block): string => (isOldOak(state, block) ? ROPED.OLD.name : block.tree === null ? '' : treeWords(state, block.tree).name);
/** Whether the ground has to be limed before truffle grows in it. */
export const isSour = ({ place }: Pick<GameState, 'place'>): boolean => PLACES[place].ground.ph < GROUND.full;
/** Whether trees are old enough to have truffle under them in that season. */
const oldEnough = (block: Block, season: number): boolean => block.tree !== null && ageOf(block, season) >= TREES[block.tree].first;
/** What a block gave when it was searched this winter. Unknown where only the search was saved, as by an older game. */
export const gaveNow = ({ last }: Block, season: number): number | undefined => (last?.at === season ? last.kg : undefined);
/** Whether it was searched this winter, or emptied by Gaston, so that there is nothing more to look for. An older game searched the whole orchard at once, and counted the bare blocks too. */
export const searchedNow = ({ id, tree }: Block, { season, hunted }: GameState): boolean => tree !== null && seasonOf(season) === 'winter' && hunted.includes(id);
/** Planted ground that has had its lime: for the `year`, or only for this season. In winter both wait for the same spring. */
export function limedOut({ blocks, season }: GameState): { readonly year: number; readonly now: number } {
  const planted = blocks.filter(({ tree }) => tree !== null), year = planted.filter(({ topped, limed }) => topped >= GROUND.topUps || (limed && seasonOf(season) === 'winter')).length;
  return { year, now: planted.filter(({ topped, limed }) => topped >= GROUND.topUps || limed).length - year };
}
/** Whether another spring comes in this run. */
export const springComes = ({ place, season }: Pick<GameState, 'place' | 'season'>): boolean => yearOf(season) < PLACES[place].years - 1;
/** Why some blocks cannot be topped up, or nothing where all can. */
export function limedOutWords(state: GameState): string {
  const { year, now } = limedOut(state), wait = (n: number): string => `${count(n, 'block')} ${n === 1 ? 'waits' : 'wait'}`;
  if (year === 0) return now === 0 ? '' : `Limed this season: ${wait(now)} for the next`;
  if (!springComes(state)) return `Limed already: ${count(year, 'block')} ${year === 1 ? 'is' : 'are'} done${now === 0 ? '' : `, ${now} ${now === 1 ? 'waits' : 'wait'} for next season`}`;
  return now === 0 ? `Limed already: ${wait(year)} for spring` : `Limed already: ${wait(year)} for spring, ${now} for next season`;
}
/** How much more of the lime that is held a block may have, as its pips show it. */
export function limeLeft(job: Work, block: Block, season: number): string {
  const { of, left } = job === 'lime' || job === 'top' ? limeOn(block, job, season) : { of: 0, left: 0 };
  return of === 0 ? '' : `${left} of ${of} ${job === 'top' ? 'top-ups left this year' : 'dressings left'}`;
}
/** Why a job cannot be done on a block. It goes by the same rules as `fits`, and says nothing that the player has not been told. */
export function whyNot({ place, season, water }: Pick<GameState, 'place' | 'season' | 'water'>, job: Work, { id, tree, doses, topped, known }: Block): string {
  if (tree === null && job !== 'lime' && job !== 'plant' && job !== 'soil') return 'Nothing is planted here';
  switch (job) {
    case 'lime': return tree !== null ? 'Planted already. Only top-ups from here on' : doses >= GROUND.doses ? 'This block has had all its lime' : 'Limed this season. One dressing a season';
    case 'top': return topped >= GROUND.topUps ? `Topped up twice this year. Lime on top sinks in slowly${springComes({ place, season }) ? '. Again in spring' : ''}` : `Limed this season${topped > 0 ? '. Lime on top sinks in slowly, so once a season' : seasonOf(season) !== 'winter' ? '. Again next season' : springComes({ place, season }) ? '. Again in spring' : ''}`;
    case 'plant': return tree !== null ? 'Trees stand here already' : 'Too hot to plant in summer';
    case 'straw': return water?.watered.includes(id) === true ? 'This block has water' : 'Straw lies here already';
    case 'soil': return 'Tested this season already';
    case 'roots': return 'Roots tested this season already';
    case 'tend': return 'Weeded this year already';
    case 'traps': return known.mating === null ? 'Test the roots here first' : 'The mating types are even enough here';
    case 'clear': return 'Nothing to clear here';
  }
}
/** For a block's card: when it was last searched and what came home. Nothing about what it may give: one winter does not tell the next. */
export function searchedWords(block: Block, state: GameState): string {
  const { last } = block, { place, season } = state, now = searchedNow(block, state), gave = (kg: number): string => (kg === 0 ? 'no black truffle' : weighed(kg).replace('Under', 'under'));
  const raked = (way: NonNullable<Block['last']>['way']): string => (way === 'rake' ? ' Raked, which tore roots.' : '');
  if (now && gastonsBlock(state) === block.id) return 'Gaston was here, and left nothing for this winter.';
  if (now) return `${last?.at === season ? `Searched this winter: ${gave(last.kg)}.${raked(last.way)}` : 'Searched this winter.'}${springComes({ place, season }) && oldEnough(block, season + 4) ? ' Again next winter.' : ''}`;
  if (last !== null) return `Last searched in ${yearOf(last.at) === 0 ? 'the ' : ''}${yearNameOf(last.at, place)}: ${gave(last.kg)}.${raked(last.way)}`;
  return oldEnough(block, season) ? 'No search noted yet.' : '';
}
/**
 * For the Kennel while it offers no hunt: when the next one comes. It says no more than the season and the basket show, and nothing of how often one can go out.
 * The `line` is short enough to stay on one with large text on the smallest screen. There is no room for `more` there.
 */
export function huntWhen(state: GameState): { readonly line: string; readonly more: string } {
  const { place, season, sold, firstTruffle, blocks } = state, winter = seasonOf(season) === 'winter', last = !springComes({ place, season }), never = firstTruffle === null ? (blocks.some(isFound) ? 'These trees are old enough. It is the roots that decide.' : 'Hazel from about year 4 or 5, oak later.') : '';
  // Another winter is promised only where a tree will be old enough for it: all may have been cleared and planted again since the sale.
  if (winter && sold) return { line: !last && blocks.some((block) => oldEnough(block, season + 4)) ? 'The harvest is in. Next one next winter.' : 'The harvest is in.', more: '' };
  if (winter && huntsOf(state).length > 0) return { line: `Nothing more to dig this winter. ${state.box === null ? 'The basket is empty.' : SOUTH.BOX.empty}`, more: '' };
  if (winter) return { line: 'Nothing to dig. End the season.', more: last ? '' : never };
  return { line: 'Hunts come in winter, once trees bear.', more: never };
}
/** What this summer's water or the last one's drought did to a block, where water is bought. */
export function drinkOf(state: Pick<GameState, 'water' | 'season'>, block: Block): string {
  const { water } = state;
  if (water === null || block.tree === null) return '';
  const straw = water.straw.includes(block.id);
  if (isParched(state, block)) return straw ? 'Dry, under straw' : 'Dry last summer';
  return water.watered.includes(block.id) ? seasonOf(state.season) === 'summer' ? 'Has water' : 'Had water last summer' : straw ? 'Straw' : seasonOf(state.season) === 'summer' ? 'None, and no straw' : '';
}
/** What a star is for, and all that counts for it. */
export function starWords(place: PlaceId, star: Star): string {
  const { found, goal, stars: { early, full, small } } = PLACES[place];
  if (goal.kind === 'flown') return filled(SOUTH.STARS[star], { year: early, kg: full, blocks: `${small} blocks` });
  if (goal.kind === 'sold') return filled(ROPED.STARS[star], { year: early, kg: full, blocks: `${small} blocks` });
  if (goal.kind === 'clean' && TRAPPED !== null) return filled(TRAPPED.STARS[star], { year: early, kg: full, blocks: `${small} blocks` });
  if (star === 'full') return `${full} kg of black truffle in one winter`;
  if (star === 'early') return `Won by the end of year ${early}`;
  return found === null ? `Won with no more than ${small} blocks planted by then` : `Won with no more than ${small} blocks limed, weeded, given spores or cleared by then`;
}
/** How a run stands with a star that it can still win. */
export function starSoFar(state: GameState, star: Star): string {
  const best = bestOf(state);
  if (star === 'full' && state.box !== null) return best > 0 ? filled(FLOWN.soFar, { kg: kilos(best) }) : FLOWN.nothing;
  if (star === 'full' && state.rope !== null) return best > 0 ? filled(ROPED.GOAL.soFar, { kg: kilos(best) }) : ROPED.GOAL.nothing;
  if (star === 'full' && state.beetles !== null && TRAPPED !== null) return best > 0 ? filled(TRAPPED.GOAL.soFar, { kg: kilos(best) }) : TRAPPED.GOAL.nothing;
  if (star === 'full') return best > 0 ? `Best winter so far ${kilos(best)} kg` : 'No truffle yet';
  if (star === 'early') return `It is ${yearNameOf(state.season, state.place).replace(/^(?=prep|first)/, 'the ')}`;
  return `${workedOn(state)} of ${PLACES[state.place].stars.small} blocks so far`;
}
/** What is said of whoever can be photographed. */
export const sitterWords = (kind: Sitter): KindWords => (kind === PUFFIN ? PUFFIN_WORDS : KIND_WORDS[kind]);
/** All that can be seen of an animal in a moment, for whoever hears it and does not see it. */
export const momentWords = (kind: Sitter, { whole, facing, doing, wary }: Moment): string => [whole ? 'All of it in the frame' : 'Half out of the frame', facing ? 'Facing you' : 'Its back to you', ...doing ? [sitterWords(kind).doing] : [], ...wary ? ['Looking up at you'] : []].map((one) => `${one}.`).join(' ');
