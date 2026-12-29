/** How the baked pictures were cut, and where their own point lies. */
import { SEASONS, yearOf, type Season } from '@game/content';
import { ageOf, isFound, isUntouched } from '@game/ground';
import type { Block, GameState } from '@game/state';
import frames from '../../design/art/frames.json';

/** What a trimmed picture lost: where it lay in its frame, and how big that frame was. */
export const FRAMES = frames as unknown as Readonly<Record<string, readonly [number, number, number, number]>>;

/** Pixels in a picture for one on the board, and the point that stands on the board's own. */
interface Kind { readonly fine: number; readonly x: number; readonly y: number }
const LAND: Kind = { fine: 2, x: 250, y: 236 }, TILE: Kind = { fine: 3, x: 46, y: 30 }, TREE: Kind = { fine: 3, x: 52, y: 82 }, HUNT: Kind = { fine: 3, x: 75, y: 150 }, POND: Kind = { fine: 3, x: 46, y: 32 };
export function kindOf(name: string): Kind {
  if (/^(land|fence|irrigation)/.test(name)) return LAND;
  if (/^(tile|brule)/.test(name)) return TILE;
  if (name.startsWith('pond')) return POND;
  if (name.startsWith('gate')) return { fine: 3, x: 75, y: 84 };
  if (name.startsWith('roots')) return { fine: 4, x: 46, y: 38 };
  return name.startsWith('hunt') ? HUNT : TREE;
}

/** How big its trees are drawn: whips, bushes, young trees and full ones. */
export function sizeOf(block: Block, season: number): number {
  const age = ageOf(block, season) + (season % 4) / 4;
  return age < 1.2 ? 0 : age < 3.4 ? 1 : age < 6.2 ? 2 : 3;
}
/** How much of its picture a tree has grown into, by its size and then by its whole years up to the last of that size. No picture is ever drawn larger than it was made. */
const GROWTH: readonly { readonly from: number; readonly steps: readonly number[] }[] = [{ from: 0, steps: [0.76, 0.86] }, { from: 1, steps: [0.86, 0.93, 1] }, { from: 3, steps: [0.84, 0.9, 0.95, 1] }, { from: 6, steps: [0.86, 0.9, 0.93, 0.97, 1] }];
/**
 * The trees grow a little every spring, between the steps of their four sizes and never back. That goes by their age and their place on the board alone, and tells nothing
 * of what is under them. Those that were found there are old, and grow more slowly, from the day the orchard is taken over.
 */
export function growthOf(block: Block, season: number): number {
  const age = ageOf(block, season), { from, steps } = GROWTH[sizeOf(block, season)] ?? { from: 0, steps: [] }, own = 1 - ((block.id * 7) % 5) * 0.01;
  return own * (isFound(block) ? 0.88 + 0.012 * Math.min(10, age - ageOf(block, 0)) : steps[Math.min(age - from, steps.length - 1)] ?? 1);
}
/** Whether last summer left a block dry, where water is bought. It is to be seen until the next spring. */
export const isParched = ({ water, season }: Pick<GameState, 'water' | 'season'>, { tree, thirsty }: Block): boolean => water !== null && tree !== null && thirsty && water.summers.at(-1)?.year === yearOf(season);
/** What lies on a block where water is bought: straw, or earth that has cracked. */
export const coverOf = (state: Pick<GameState, 'water' | 'season'>, block: Block): string | null => (state.water?.straw.includes(block.id) === true && block.tree !== null ? 'tile-straw' : isParched(state, block) ? 'tile-dry' : null);
export function tileOf(block: Block, season: number): string | null {
  if (isUntouched(block)) return `tile-old-${SEASONS[season % 4] ?? 'spring'}`;
  if (block.tree !== null) return !block.tended && ageOf(block, season) >= 1 && season % 4 !== 0 && season % 4 !== 3 ? 'tile-weedy' : 'tile-planted';
  return block.doses > 0 ? `tile-lime${Math.min(3, block.doses)}` : null;
}
/** The tree on a block. Old ones that nobody has done anything for look gnarled, each in one of four ways. That goes by their age and their place, and tells nothing of what is under them. */
export function treeOf(block: Block, season: number): string | null {
  if (block.tree === null) return null;
  const now = SEASONS[season % 4] ?? 'spring';
  return isUntouched(block) ? `old-${block.tree}-${(block.id + ageOf(block, 0)) % 4}-${now}` : `${block.tree}-${sizeOf(block, season)}-${now}`;
}
/** Whether the land still looks as it was found: until more than half of the blocks have been worked on. */
export const isWild = ({ blocks }: Pick<GameState, 'blocks'>): boolean => blocks.filter(isUntouched).length * 2 >= blocks.length;
export const wildLand = (season: Season): string => `land-old-${season}`;
