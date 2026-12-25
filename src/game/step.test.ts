import { describe, expect, it } from 'vitest';
import { newDog } from './cards';
import { BLOCKS } from './content';
import { newGame } from './newGame';
import type { GameState } from './state';
import { apply, type Command } from './step';

/** A state that each of the commands below would change, were its number a real one. */
function ready(phase: 'work' | 'hunt'): GameState {
  const state = newGame(3);
  Object.assign(state, { season: 31, late: 0, phase, dog: newDog() });
  state.years = Array.from({ length: 8 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80, room: 90 });
  if (phase === 'hunt') state.crop = { black: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' };
  return state;
}
const unchanged = (phase: 'work' | 'hunt', command: Command): void => {
  const state = ready(phase), before: unknown = JSON.parse(JSON.stringify(state));
  apply(state, command);
  expect(state).toEqual(before);
};

describe('a command with a number that is not one', () => {
  it.each(['borrow', 'repay'] as const)('cannot %s', (type) => { unchanged('work', { type, amount: NaN }); });

  it.each([NaN, Infinity, -Infinity])('cannot give a lesson that went %s', (well) => { unchanged('work', { type: 'train', well }); });

  it.each([NaN, Infinity, 2.5, -1, BLOCKS])('cannot start a harvest on block %s', (start) => { unchanged('work', { type: 'harvest', way: 'hire', start }); });

  const bad = (['found', 'of', 'quality'] as const).flatMap((field) => [NaN, Infinity, -1].map((value) => [field, value] as const));
  it.each(bad)('cannot end a morning with %s of %s', (field, value) => { unchanged('hunt', { type: 'hunted', result: { found: 3, of: 5, quality: 1, [field]: value } }); });

  it('can still borrow or repay as much as possible', () => {
    const state = ready('work'), { loan } = state;
    apply(state, { type: 'repay', amount: Infinity });
    expect(state.loan).toBe(0);
    apply(state, { type: 'borrow', amount: Infinity });
    expect(Number.isFinite(state.loan) && state.loan > 0 && state.loan !== loan).toBe(true);
  });

  it.each([0, BLOCKS - 1])('can still start a harvest on block %i', (start) => {
    const state = ready('work');
    apply(state, { type: 'harvest', way: 'hire', start });
    expect([state.phase, state.start]).toEqual(['hunt', start]);
  });
});
