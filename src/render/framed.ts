/** How the baked pictures were cut, and where their own point lies. */
import { PLACES, SEASONS, seasonOf, type Place, type PlaceId, type Season } from '@game/content';
import { ageOf, isFound, isUntouched } from '@game/ground';
import { showsNow } from '@game/beetles';
import type { Block, GameState, Tally } from '@game/state';
import { isParched } from '@game/water';
import frames from '../../design/art/frames.json';

/** What a trimmed picture lost: where it lay in its frame, and how big that frame was. */
export const FRAMES = frames as unknown as Readonly<Record<string, readonly [number, number, number, number]>>;

/** Pixels in a picture for one on the board, and the point that stands on the board's own. */
export interface Kind { readonly fine: number; readonly x: number; readonly y: number }
const LAND: Kind = { fine: 2, x: 250, y: 236 }, TILE: Kind = { fine: 3, x: 46, y: 30 }, TREE: Kind = { fine: 3, x: 52, y: 82 }, HUNT: Kind = { fine: 3, x: 75, y: 150 }, POND: Kind = { fine: 3, x: 46, y: 32 }, CRATE: Kind = { fine: 3, x: 17, y: 24 }, TRAP: Kind = { fine: 3, x: 46, y: 39 };
export function kindOf(name: string): Kind {
  if (/^(land|fence|irrigation)/.test(name)) return LAND;
  if (/^(tile|brule)/.test(name)) return TILE;
  if (name.startsWith('pond')) return POND;
  if (name.startsWith('trap-')) return TRAP;
  if (name.startsWith('crate')) return CRATE;
  if (name.startsWith('gate')) return { fine: 3, x: 75, y: 84 };
  if (name.startsWith('roots')) return { fine: 4, x: 46, y: 38 };
  return name.startsWith('hunt') ? HUNT : TREE;
}

/** The trees of an orchard that was left to itself for so many years have a look of their own. Younger ones that were found there look like any others. */
const GNARLED = 6;
const isGnarled = (block: Block): boolean => isFound(block) && ageOf(block, 0) >= GNARLED, isNeglected = (block: Block): boolean => isGnarled(block) && isUntouched(block);
/** How big its trees are drawn: whips, bushes, young trees and full ones. */
export function sizeOf(block: Block, season: number): number {
  const age = ageOf(block, season) + (season % 4) / 4;
  return age < 1.2 ? 0 : age < 3.4 ? 1 : age < 6.2 ? 2 : 3;
}
/** How much of its picture a tree has grown into, by its size and then by its whole years up to the last of that size. No picture is ever drawn larger than it was made. */
const GROWTH: readonly { readonly from: number; readonly steps: readonly number[] }[] = [{ from: 0, steps: [0.76, 0.86] }, { from: 1, steps: [0.86, 0.93, 1] }, { from: 3, steps: [0.84, 0.9, 0.95, 1] }, { from: 6, steps: [0.86, 0.9, 0.93, 0.97, 1] }];
/**
 * The trees grow a little every spring, between the steps of their four sizes and never back. That goes by their age and their place on the board alone, and tells nothing
 * of what is under them. Old ones that were found there grow more slowly, from the day the orchard is taken over.
 */
export function growthOf(block: Block, season: number): number {
  const age = ageOf(block, season), { from, steps } = GROWTH[sizeOf(block, season)] ?? { from: 0, steps: [] }, own = 1 - ((block.id * 7) % 5) * 0.01;
  return own * (isGnarled(block) ? 0.88 + 0.012 * Math.min(10, age - ageOf(block, 0)) : steps[Math.min(age - from, steps.length - 1)] ?? 1);
}
/** What a fire has left on a block: scorched ground for as long as it bears nothing, and new green in old ash from then on, under the trees that stood there. */
function ashOf({ danger }: Pick<GameState, 'danger'>, { id, tree, planted, barren }: Block): string | null {
  if (tree === null || planted === null) return null;
  const struck = danger?.struck ?? null;
  return barren > 0 ? 'tile-scorched' : struck !== null && struck.blocks.includes(id) && planted < (struck.year + 1) * 4 - 2 ? 'tile-after' : null;
}
/** What lies on a block besides grass and weeds: what a fire has left, or, where water is bought, straw or earth that has cracked. */
export const coverOf = (state: Pick<GameState, 'water' | 'season' | 'danger'>, block: Block): string | null => ashOf(state, block) ?? (state.water?.straw.includes(block.id) === true && block.tree !== null ? 'tile-straw' : isParched(state, block) ? 'tile-dry' : null);
/** The trap on a block, which is out only in winter. By the cloth on its stick one sees what it showed last: no knot before it has counted there, and then one for none, two for a few and three for many. */
export function trapOf({ beetles, season }: Pick<GameState, 'beetles' | 'season'>, { id }: Pick<Block, 'id'>): string | null {
  if (beetles === null || seasonOf(season) !== 'winter' || !beetles.traps.includes(id)) return null;
  const now = beetles.counts.find((one) => one.block === id && showsNow(beetles, one));
  return `trap-${now === undefined ? 0 : KNOTS[now.tally]}`;
}
const KNOTS: Readonly<Record<Tally, number>> = { none: 1, few: 2, many: 3 };
export function tileOf(block: Block, season: number): string | null {
  if (isNeglected(block)) return `tile-old-${SEASONS[season % 4] ?? 'spring'}`;
  if (block.tree !== null) return !block.tended && ageOf(block, season) >= 1 && season % 4 !== 0 && season % 4 !== 3 ? 'tile-weedy' : 'tile-planted';
  return block.doses > 0 ? `tile-lime${Math.min(3, block.doses)}` : null;
}
/** The tree on a block. Scorched ones keep their brown leaves all year, and the smallest have no picture of that. Old ones that nobody has done anything for look gnarled, each in one of four ways. That goes by their age and their place, and tells nothing of what is under them. */
export function treeOf(block: Block, season: number): string | null {
  if (block.tree === null) return null;
  const now = SEASONS[season % 4] ?? 'spring';
  if (block.barren > 0 && sizeOf(block, season) > 0) return `${block.tree}-${sizeOf(block, season)}-scorched`;
  return isNeglected(block) ? `old-${block.tree}-${(block.id + ageOf(block, 0)) % 4}-${now}` : `${block.tree}-${sizeOf(block, season)}-${now}`;
}
/** Whether old oaks stand at a place, which bear and tire, or oaks over bare earth, as where the beetles are. Both have looks of their own, and were never left to themselves. */
const hasOld = (place: PlaceId): boolean => (PLACES[place] as Place).old !== null || hasBare(place);
const hasBare = (place: PlaceId): boolean => (PLACES[place] as Place).beetles !== null;
/**
 * Where old oaks stand: what lies on a block there, and what stands on it. One oak stands for the block, in one of three shapes that it keeps. It has dead wood in its crown
 * until it is pruned this year, props while they hold, and a limb on the ground for as long as it bears nothing after a gale. Its ring is on the ground with it.
 */
export function oldOf({ place, danger, season, sky }: Pick<GameState, 'place' | 'danger' | 'season' | 'sky'>, block: Block): { readonly tile: string | null; readonly tree: string | null } | null {
  if (!hasOld(place)) return null;
  const { barren, brule, id, tended, tree } = block, now = seasonOf(season), broken = tree !== null && barren > 0, mid = now === 'summer' || now === 'autumn', ground = tileOf(block, season);
  // Three round oaks over earth that is raked bare, with rime in it on a cold day, and weeds like anywhere where nobody has pulled them.
  if (hasBare(place)) {
    const bare = now === 'winter' && sky === 'frost' ? 'tile-frost' : 'tile-raked';
    return isFound(block) ? { tile: !tended && mid ? 'tile-weedy' : bare, tree: `oak-${now}` } : { tile: ground === 'tile-planted' ? bare : ground, tree: treeOf(block, season) };
  }
  const tile = broken ? 'tile-gale' : isFound(block) ? brule ? !tended && mid ? 'tile-weeds' : 'tile-ring' : !tended && mid ? 'tile-weedy' : 'tile-planted' : ground;
  if (!isFound(block)) return { tile, tree: treeOf({ ...block, barren: 0 }, season) };
  const look = broken ? 'gale' : danger?.ready === true && (now === 'autumn' || now === 'winter') ? 'prop' : tended ? 'kept' : 'old';
  return { tile, tree: `oak-${look}-${id % 3}-${now}` };
}
/** Whether the land still looks as it was found: until more than half of the blocks have been worked on. */
export const isWild = ({ blocks, place }: Pick<GameState, 'blocks' | 'place'>): boolean => !hasOld(place) && blocks.filter(isNeglected).length * 2 >= blocks.length;
export const wildLand = (season: Season): string => `land-old-${season}`;
/** The picture of the land in place of the season's own, or null: as it was found, or with the strip along the forest that a fire stops at. That is mown in spring, and grown over by autumn. Elsewhere being ready is another thing, and it lasts into the next year too. */
export const landOf = (state: Pick<GameState, 'blocks' | 'danger' | 'place'>, season: Season): string | null => (isWild(state) ? wildLand(season) : state.danger?.ready === true && (PLACES[state.place] as Place).danger?.kind === 'fire' && (season === 'spring' || season === 'summer') ? `land-mown-${season}` : null);
