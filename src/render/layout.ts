/** Where the blocks lie on the picture of the land. Kept apart from Pixi, so that it can be tested. */
import { ACROSS, ALONG, BLOCKS } from '@game/content';

export interface Point { readonly x: number; readonly y: number }
/** Half a block on the board, in pixels of the picture. */
export const HALF = { w: 42, h: 26 } as const;
export const SLAB = { w: 486, h: 440 } as const;

export function placeOf(id: number): Point {
  const x = (id % ACROSS) - (ACROSS - 1) / 2, y = (ALONG - 1) / 2 - Math.floor(id / ACROSS);
  return { x: (x + y) * HALF.w, y: (x - y) * HALF.h };
}
/** The block under a point of the picture, or null beside them all. */
export function blockAt({ x, y }: Point): number | null {
  const a = x / HALF.w, b = y / HALF.h, across = Math.round((a + b) / 2 + (ACROSS - 1) / 2), along = Math.round((ALONG - 1) / 2 - (a - b) / 2);
  if (across < 0 || across >= ACROSS || along < 0 || along >= ALONG) return null;
  return along * ACROSS + across;
}
/** Where a label for a point goes on a screen `w` wide: this much of its own width to the left of it. At the edges it leans inwards, so it never leaves the screen. */
export const leanOf = (x: number, w: number): number => Math.max(0, Math.min(1, x / w));
/** The three pictures of roots are white. This is which one, and in what colour, for a share of black truffle in percent. */
export const rootsOf = (share: number): { readonly name: string; readonly tint: number } => (share < 34 ? { name: 'roots-0', tint: 0xd9b98a } : share < 62 ? { name: 'roots-1', tint: 0xc7cf7a } : { name: 'roots-2', tint: 0x9fd27a });
/** From the back to the front, so that nearer trees are drawn over those behind. */
export const BACK_TO_FRONT: readonly number[] = Array.from({ length: BLOCKS }, (_, id) => id).sort((a, b) => placeOf(a).y - placeOf(b).y);
/** Names as on Dr Pip's map: a letter for the row and a number along it. */
export const nameOf = (id: number): string => `${'ABCDE'[Math.floor(id / ACROSS)] ?? '?'}${(id % ACROSS) + 1}`;
