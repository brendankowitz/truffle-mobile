import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@game/content';
import { BACK_TO_FRONT, blockAt, HALF, leanOf, placeOf } from './layout';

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
it('a label that fits the screen stays on it, wherever its block is', () => {
  for (const w of [360, 390, 1000]) for (const wide of [40, 200, w]) for (let x = -20; x <= w + 20; x += 7) {
    const left = Math.max(0, Math.min(w, x)) - leanOf(x, w) * wide;
    expect(left).toBeGreaterThanOrEqual(-1e-9); expect(left + wide).toBeLessThanOrEqual(w + 1e-9);
  }
});
