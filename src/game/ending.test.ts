import { describe, expect, it } from 'vitest';
import type { Lifeline } from './content';
import { quietGame as newGame } from './quiet.testkit';
import type { GameState } from './state';
import { apply } from './step';

/** The work of a winter whose harvest and sums are as given. */
function winter(year: number, more: Partial<GameState> = {}): GameState {
  const years = Array.from({ length: year + 1 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  return { ...newGame(1), season: year * 4 + 3, years, ...more };
}
/** Sees a year out with so much in the bank, far enough from nothing that the season's bills cannot matter. */
function close(state: GameState, year: number, cash: number): void {
  Object.assign(state, { season: year * 4 + 3, phase: 'work', cash });
  while (state.years.length <= year) state.years.push({ year: state.years.length, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
  apply(state, { type: 'end' });
  state.cards = ['sleep'];
  apply(state, { type: 'card', pick: 0 });
}
const broke = -100_000, sound = 100_000;

describe('winning', () => {
  const paying = (bestKg: number, loan: number, owed = 0): GameState => {
    const state = winter(8, { bestKg, loan, owed, cash: 50_000 });
    apply(state, { type: 'repay', amount: 1_000 });
    return state;
  };

  it('takes a winter of 20 kg and the loan cleared', () => {
    expect(paying(20, 1_000)).toMatchObject({ phase: 'won', won: true });
  });

  it.each([['19.99 kg', 19.99, 1_000, 0], ['a dollar of the loan', 20, 1_001, 0], ['a debt to Ferris', 20, 1_000, 9_000]])('is not had with %s', (_, kg, loan, owed) => {
    expect(paying(kg, loan, owed)).toMatchObject({ phase: 'work', won: false });
  });

  it('can come from paying Ferris back', () => {
    const state = winter(8, { bestKg: 20, loan: 0, owed: 9_000, cash: 9_000 });
    apply(state, { type: 'repayFerris' });
    expect([state.phase, state.owed, state.cash]).toEqual(['won', 0, 0]);
  });

  it('can come from the sale of the winter that does it', () => {
    const state = winter(8, { bestKg: 20, loan: 0, crop: { black: 20, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' } });
    apply(state, { type: 'sell' });
    expect(state.phase).toBe('won');
  });

  it('can be left there', () => {
    const state = paying(20, 1_000);
    apply(state, { type: 'finish' });
    expect([state.phase, state.ending]).toEqual(['over', 'won']);
  });

  it('is kept by somebody who stays, whatever comes after, and is not announced again', () => {
    const state = paying(20, 1_000);
    apply(state, { type: 'stay' });
    expect(state.phase).toBe('work');
    apply(state, { type: 'repay', amount: 1 });
    expect(state.phase).toBe('work');
    state.lifeline = 'share';
    close(state, 8, broke);
    close(state, 9, broke);
    expect([state.phase, state.ending]).toEqual(['over', 'won']);
  });
});

describe('two losing years', () => {
  const lost = (): GameState => {
    const state = winter(0);
    close(state, 0, broke);
    expect([state.phase, state.rating]).toEqual(['work', 'C']);
    close(state, 1, broke);
    return state;
  };

  it('running bring the Lifeline', () => {
    expect(lost()).toMatchObject({ phase: 'lifeline', rating: 'D', ending: null });
  });

  it('with a sound one between do not', () => {
    const state = winter(0);
    [broke, sound, broke].forEach((cash, year) => { close(state, year, cash); });
    expect([state.phase, state.lifeline]).toEqual(['work', null]);
  });

  it.each([['share', 20_000, 0], ['coop', 13_000, 0], ['caravan', 9_000, 9_000]] as const)('are met by the %s with $%i', (way: Lifeline, cash, owed) => {
    const state = lost(), before = state.cash;
    apply(state, { type: 'lifeline', way });
    expect([state.cash - before, state.owed, state.lifeline, state.strikes, state.phase, state.season]).toEqual([cash, owed, way, 0, 'work', 8]);
    expect(state.years[1]?.cash).toBe(state.cash);
  });

  it('twice over, after the Lifeline, leave the orchard fallow', () => {
    const state = lost();
    apply(state, { type: 'lifeline', way: 'share' });
    close(state, 2, broke);
    expect(state.phase).toBe('work');
    close(state, 3, broke);
    expect([state.phase, state.ending]).toEqual(['over', 'fallow']);
  });
});

describe('the last winter', () => {
  it.each([[sound], [broke]])('ends the run short of the goal, with $%i in the bank', (cash) => {
    const state = winter(10);
    close(state, 10, cash);
    expect([state.phase, state.ending, state.season]).toEqual(['over', 'short', 43]);
  });

  it('leaves the orchard fallow when it is a second bad year and the Lifeline is spent', () => {
    const state = winter(9, { lifeline: 'coop' });
    close(state, 9, broke);
    expect(state.phase).toBe('work');
    close(state, 10, broke);
    expect([state.phase, state.ending, state.season]).toEqual(['over', 'fallow', 43]);
  });

  // There is no season left for a Lifeline to help, and nobody takes the land from somebody who still has one.
  it('ends short of the goal when it is a second bad year with the Lifeline unused', () => {
    const state = winter(9);
    close(state, 9, broke);
    close(state, 10, broke);
    expect([state.phase, state.ending, state.strikes]).toEqual(['over', 'short', 2]);
  });

  it.each([[sound], [broke]])('ends a won run as won, with $%i in the bank and a bad year behind it', (cash) => {
    const state = winter(9, { won: true, lifeline: 'coop' });
    close(state, 9, broke);
    close(state, 10, cash);
    expect([state.phase, state.ending]).toEqual(['over', 'won']);
  });

  it('ends a won run as won', () => {
    const state = winter(10, { won: true });
    close(state, 10, sound);
    expect([state.phase, state.ending]).toEqual(['over', 'won']);
  });
});
