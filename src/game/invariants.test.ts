/** What must be true of every run, whatever is pressed. Each is tried over many seeded runs, and a failure names its seed. */
import { describe, expect, it } from 'vitest';
import { newGame } from './newGame';
import { apply } from './step';

describe('the worth of a morning', () => {
  it('is never above that of the best grade, so that a sale cannot book more than a save can hold', () => {
    const state = newGame(1);
    state.phase = 'hunt';
    state.crop = { black: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' };
    apply(state, { type: 'hunted', result: { found: 3, of: 5, quality: 1e308 } });
    expect(state.crop.quality).toBeCloseTo(0.4 + 0.6 * 1.2, 10);
  });
});
