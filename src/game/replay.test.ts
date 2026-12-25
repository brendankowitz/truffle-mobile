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
