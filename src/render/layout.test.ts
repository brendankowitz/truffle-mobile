import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@game/content';
import { BACK_TO_FRONT, blockAt, BOARD, fitOf, goesUnder, HALF, leanOf, placeOf, SLAB, type Room } from './layout';

describe('blocks on the picture', () => {
  it('a tap anywhere well inside a block finds that block', () => {
    for (let id = 0; id < BLOCKS; id += 1) for (const [x, y] of [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45], [0.9, 0], [0, -0.9]] as const) {
      const at = placeOf(id);
      expect(blockAt({ x: at.x + x * HALF.w, y: at.y + y * HALF.h }) === id, `block ${id}`).toBe(true);
    }
  });
  it('a tap beside them all finds none', () => { for (const [x, y] of [[400, 0], [-400, 0], [0, 300], [0, -300]] as const) expect(blockAt({ x, y })).toBeNull(); });
  it('draws every block once, and nearer ones later', () => {
    expect([...BACK_TO_FRONT].sort((a, b) => a - b)).toEqual(Array.from({ length: BLOCKS }, (_, id) => id));
    const down = BACK_TO_FRONT.map((id) => placeOf(id).y);
    expect(down).toEqual([...down].sort((a, b) => a - b));
  });
});
describe('the land on the screen', () => {
  /** How much the header and the dock cover while blocks are picked: for one row of buttons, for planting with large text, and for that with a forecast in the header, which is the most. */
  const PICKING: readonly Room[] = [{ w: 360, h: 640, top: 90, bottom: 129 }, { w: 360, h: 640, top: 94, bottom: 309 }, { w: 360, h: 640, top: 113, bottom: 309 }, { w: 390, h: 844, top: 90, bottom: 203 }, { w: 390, h: 844, top: 94, bottom: 408 }].map((room) => ({ ...room, near: true }));
  it.each(PICKING)('a thumb hits every block, and nothing covers one: $w by $h with $bottom covered', (room) => {
    const { x, y, scale } = fitOf(room);
    for (let id = 0; id < BLOCKS; id += 1) {
      const at = placeOf(id), mid = { x: x + at.x * scale, y: y + at.y * scale }, wide = HALF.w * scale, high = HALF.h * scale;
      for (const [right, down] of [[21.9, 0], [-21.9, 0], [0, 21.9], [0, -21.9]] as const) expect(blockAt({ x: (mid.x + right - x) / scale, y: (mid.y + down - y) / scale }) === id, `block ${id}`).toBe(true);
      expect(Math.min(mid.x - wide, room.w - mid.x - wide, mid.y - high - room.top, room.h - room.bottom - mid.y - high), `block ${id}`).toBeGreaterThanOrEqual(0);
    }
  });
  it('gives the blocks all there is when that is too little', () => {
    for (const bottom of [350, 400, 450]) { const room = { w: 360, h: 640, top: 94, bottom, near: true }, { scale } = fitOf(room), free = 640 - 94 - bottom; expect(BOARD.h * scale).toBeLessThanOrEqual(free); expect(BOARD.h * scale).toBeGreaterThan(free - 10); }
  });
  it('shows all of the slab when no block is to be tapped', () => { for (const w of [360, 390]) expect(SLAB.w * fitOf({ w, h: 844, top: 90, bottom: 200, near: false }).scale).toBeLessThanOrEqual(w); });
});
it('a label that fits the screen stays on it, wherever its block is', () => {
  for (const w of [360, 390, 1000]) for (const wide of [40, 200, w]) for (let x = -20; x <= w + 20; x += 7) {
    const left = Math.max(0, Math.min(w, x)) - leanOf(x, w) * wide;
    expect(left).toBeGreaterThanOrEqual(-1e-9); expect(left + wide).toBeLessThanOrEqual(w + 1e-9);
  }
});
it('a label goes under its block rather than over the header, and over the button up there only when it must', () => {
  expect([10, 45, 46, 101, 102, 400].map((above) => goesUnder(above, 200))).toEqual([true, true, true, true, false, false]);
  expect([10, 45, 46, 101].map((above) => goesUnder(above, 10))).toEqual([true, true, false, false]);
});
