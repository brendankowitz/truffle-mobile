import { describe, expect, it } from 'vitest';
import { CARDS, isCard } from './cards';
import { newGame } from './newGame';
import { apply } from './step';

describe('the evening deal', () => {
  // Somebody who plants nothing has few cards that can turn up at all.
  it.each([false, true])('always offers an idle player two different cards (irrigation: %s)', (water) => {
    for (let seed = 0; seed < 300; seed += 1) {
      const state = newGame(seed);
      if (water) apply(state, { type: 'buy', what: 'water' });
      for (let guard = 0; state.phase !== 'over' && guard < 200; guard += 1) {
        if (state.phase === 'evening') {
          const at = `seed ${seed}, season ${state.season}, cards ${state.cards.join()}`;
          expect(state.cards.filter(isCard), at).toHaveLength(2);
          expect(new Set(state.cards).size, at).toBe(2);
          apply(state, { type: 'card', pick: (seed + state.season) % 2 });
        } else if (state.phase === 'lifeline') apply(state, { type: 'lifeline', way: 'share' });
        else apply(state, { type: 'end' });
      }
      expect(state.phase, `seed ${seed}`).toBe('over');
      expect(state.season, `seed ${seed}`).toBeLessThanOrEqual(43);
    }
  });

  // Pinned, so that mending the thin evenings leaves every other deal as it was.
  it.each([[1, ['nursery', 'tank'], 396495927], [2, ['holiday', 'tractor'], 446828784], [3, ['holiday', 'sleep'], 430051165]])('deals a full pool as before (seed %i)', (seed, cards, rng) => {
    const state = newGame(seed);
    apply(state, { type: 'end' });
    expect([state.cards, state.rng]).toEqual([cards, rng]);
  });
});

describe('oyster shells', () => {
  it('sweetens every block a little and never sours one', () => {
    const state = newGame(1), before = [6, 8.05, 8.1, 8.6];
    before.forEach((ph, id) => { const block = state.blocks[id]; if (block !== undefined) block.ph = ph; });
    CARDS.shells.play(state);
    [6.08, 8.1, 8.1, 8.6].forEach((ph, id) => { expect(state.blocks[id]?.ph, `block ${id}`).toBeCloseTo(ph, 10); });
  });
});

describe('a walk at dusk', () => {
  // Two planted blocks in a season when the card may turn up, and the rest left empty.
  const walking = (rings: readonly boolean[]): boolean => {
    const state = newGame(1);
    state.season = 12;
    rings.forEach((brule, id) => { const block = state.blocks[id]; if (block !== undefined) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 2, brule }); });
    return CARDS.walk.when(state);
  };

  it('is not dealt when every planted block has a ring', () => { expect(walking([true, true])).toBe(false); });
  it('is dealt when a planted block has none', () => { expect(walking([true, false])).toBe(true); });
});
