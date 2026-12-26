import { expect, it, vi } from 'vitest';
import { CONTRACTS } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import type * as Step from '@game/step';
import { CAREFUL, NO_WATER, play, workAll } from './players';

const promises = vi.hoisted((): { kg: number; last: number }[] => []);
// Each promise is noted beside what the ledger showed when it was made: the harvest of the last year to close.
vi.mock('@game/step', async (original) => {
  const step = await original<typeof Step>();
  const apply: typeof Step.apply = (state, command) => { if (command.type === 'sign') promises.push({ kg: command.kg, last: state.years.at(-2)?.kg ?? 0 }); step.apply(state, command); };
  return { ...step, apply };
});

// The crop still in the ground is hidden from a player, so nobody who stands in for one may promise from it.
it.each([0.7, 0.5, 0.4])('promises a share of %f of last winter’s harvest, and nothing before a first one', (signs) => {
  for (let i = 0; i < 20; i += 1) {
    const seed = i * 977 + 5;
    promises.length = 0;
    play(seed, { ...CAREFUL, signs });
    const fromLedger = promises.map(({ last }) => ({ last, kg: [...CONTRACTS].reverse().find((kg) => kg <= last * signs) ?? 0 }));
    expect(promises.map(({ kg, last }) => ({ last, kg })), `seed ${String(seed)}`).toEqual(fromLedger);
    expect(promises.some(({ kg }) => kg > 0), `seed ${String(seed)} never promised anything`).toBe(true);
  }
});

it('never has irrigation when it goes without water, not even from the bore card', () => {
  for (let i = 0; i < 200; i += 1) {
    const seed = i * 977 + 5;
    expect(play(seed, { ...CAREFUL, ...NO_WATER }).state.irrigation, `seed ${String(seed)}`).toBe(false);
  }
});

/** An orchard with less than nothing in the bank, and every block planted. */
const owing = (): GameState => {
  const state = { ...newGame(1), cash: -500 };
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0 });
  return state;
};

it('does the work that is free with less than nothing in the bank', () => {
  const state = owing();
  workAll(state, 'tend');
  expect([state.blocks.every(({ tended }) => tended), state.cash]).toEqual([true, -500]);
});

it('does no work that costs money then', () => {
  const state = owing(), before = JSON.stringify(state);
  workAll(state, 'soil');
  expect(JSON.stringify(state)).toBe(before);
});
