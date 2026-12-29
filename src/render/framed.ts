/** How the baked pictures were cut, and where their own point lies. */
import { SEASONS, type Season } from '@game/content';
import { ageOf, isFound, isUntouched } from '@game/ground';
import type { Block, GameState } from '@game/state';
import frames from '../../design/art/frames.json';

/** What a trimmed picture lost: where it lay in its frame, and how big that frame was. */
export const FRAMES = frames as unknown as Readonly<Record<string, readonly [number, number, number, number]>>;

/** Pixels in a picture for one on the board, and the point that stands on the board's own. */
interface Kind { readonly fine: number; readonly x: number; readonly y: number }
const LAND: Kind = { fine: 2, x: 250, y: 236 }, TILE: Kind = { fine: 3, x: 46, y: 30 }, TREE: Kind = { fine: 3, x: 52, y: 82 }, HUNT: Kind = { fine: 3, x: 75, y: 150 };
export function kindOf(name: string): Kind {
  if (/^(land|fence|irrigation)/.test(name)) return LAND;
  if (/^(tile|brule)/.test(name)) return TILE;
  if (name.startsWith('gate')) return { fine: 3, x: 75, y: 84 };
  if (name.startsWith('roots')) return { fine: 4, x: 46, y: 38 };
  return name.startsWith('hunt') ? HUNT : TREE;
}

/** How big its trees are drawn: whips, bushes, young trees and full ones. */
export function sizeOf(block: Block, season: number): number {
  const age = ageOf(block, season) + (season % 4) / 4;
  return age < 1.2 ? 0 : age < 3.4 ? 1 : age < 6.2 ? 2 : 3;
}
/** How much of its picture's size a tree has, by its size and the years it has stood. Each size begins where the one before has got to, so that nothing ever shrinks. */
const GROWTH: readonly (readonly number[])[] = [[0.85, 0.9], [0.9, 0.9, 0.95, 1], [0.9, 0.9, 0.9, 0.9, 0.94, 0.97, 1], [0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.94, 0.975, 1.01, 1.045, 1.08]];
/**
 * The trees grow a little every spring, on top of their four sizes. That goes by their age and their place on the board alone, and tells nothing of what is under them.
 * Those that were found there are grown, and do so more slowly, from the day they are taken over.
 */
export function growthOf(block: Block, season: number): number {
  const age = ageOf(block, season), steps = GROWTH[sizeOf(block, season)] ?? [], own = 1 - ((block.id * 7) % 5) * 0.01;
  return own * (isFound(block) ? 0.94 + 0.014 * Math.min(10, age - ageOf(block, 0)) : steps[Math.min(age, steps.length - 1)] ?? 1);
}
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
