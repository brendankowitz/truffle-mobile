/** How the baked pictures were cut, and where their own point lies. */
import { ageOf } from '@game/ground';
import type { Block } from '@game/state';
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
export function tileOf(block: Block, season: number): string | null {
  if (block.tree !== null) return !block.tended && ageOf(block, season) >= 1 && season % 4 !== 0 && season % 4 !== 3 ? 'tile-weedy' : 'tile-planted';
  return block.doses > 0 ? `tile-lime${Math.min(3, block.doses)}` : null;
}
