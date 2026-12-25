import { describe, expect, it } from 'vitest';
import { newGame } from './newGame';
import { replayOf } from './replay';
import type { GameState, Note } from './state';

/** A run whose first block is the only planted one, and so the one looked back on. */
function orchard(season: number, late: number, notes: Note[], hurt = 0): GameState {
  const state: GameState = { ...newGame(1), season, late };
  Object.assign(state.blocks[0] ?? {}, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 90, mating: 50, hurt, notes });
  return state;
}
const note = (kind: Note['kind'], at: number): Note => ({ kind, at, value: 1 });

describe('when torn roots could have been caught', () => {
  it.each([
    ['raked', [note('planted', 3), note('raked', 23)], 23],
    ['rooted by pigs', [note('planted', 3), note('pigs', 22)], 22],
    ['raked and then rooted', [note('planted', 3), note('pigs', 30), note('raked', 23)], 23],
    ['rooted and then raked', [note('planted', 3), note('raked', 31), note('pigs', 22)], 22],
  ])('is the first harm: %s', (_, notes, caught) => {
    const replay = replayOf(orchard(43, 0, notes, 0.6));
    expect([replay?.cause, replay?.caught]).toEqual(['hurt', caught]);
  });
});

describe('a slow orchard', () => {
  // Hazel planted in season 3 is as old as the year. It first fruits at five, or at seven where the ground is two years slow.
  it.each([[4, 'young'], [5, 'late'], [6, 'late'], [7, 'late']])('calls trees of %i winters %s', (age, cause) => {
    expect(replayOf(orchard(age * 4 + 3, 2, []))?.cause).toBe(cause);
  });

  it.each([[4, 'young'], [5, 'fine']])('and an orchard on time calls trees of %i winters %s', (age, cause) => {
    expect(replayOf(orchard(age * 4 + 3, 0, []))?.cause).toBe(cause);
  });
});

describe('what the ground knew', () => {
  const sound = { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 90, rival: 0, mating: 50, hurt: 0, thirsty: false };
  const looked = (more: object, notes: Note[] = [], late = 0, season = 43): ReturnType<typeof replayOf> => {
    const state = orchard(season, late, notes);
    Object.assign(state.blocks[0] ?? {}, sound, { notes }, more);
    return replayOf(state);
  };

  it.each([
    ['sour', { ph: 6.5 }, 'sour'], ['thin on the roots', { roots: 30 }, 'thin'], ['full of winter truffle', { rival: 60 }, 'rival'], ['out of balance', { mating: 95 }, 'mating'], ['dry', { thirsty: true }, 'dry'], ['torn', { hurt: 0.6 }, 'raked'],
  ] as const)('says why a block that is %s did worst, and when that could have been seen', (_, more, kind) => {
    const replay = looked(more, [note('planted', 3), note(kind, 9), note(kind, 13)]);
    expect([replay?.cause, replay?.caught]).toEqual([kind === 'raked' ? 'hurt' : kind, 9]);
  });

  it('names the worst of several things', () => {
    expect(looked({ ph: 6.5, roots: 30, rival: 60 }, [note('sour', 5)])?.cause).toBe('sour');
  });

  it('finds nothing wrong with a good block on time, and only slowness in a slow one', () => {
    expect([looked({})?.cause, looked({}, [], 2)?.cause]).toEqual(['fine', 'late']);
    // With nothing that could have been seen, the planting is the moment.
    expect(looked({})?.caught).toBe(3);
  });

  it('looks at the planted block that gave least back', () => {
    const state = orchard(43, 0, []);
    Object.assign(state.blocks[0] ?? {}, { given: 9 });
    Object.assign(state.blocks[7] ?? {}, sound, { given: 2 });
    expect(replayOf(state)?.block).toBe(7);
  });

  it('has nothing to tell of an orchard never planted', () => { expect(replayOf(newGame(1))).toBeNull(); });
});
