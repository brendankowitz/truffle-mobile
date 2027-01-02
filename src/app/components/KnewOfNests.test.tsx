/** The last sheet at Teruel: what it shows of the nests, and that it says the same aloud. */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BLOCKS } from '@game/content';
import { newGame } from '@game/newGame';
import type { Board, GameState } from '@game/state';
import * as WORDS from '../../story/teruel';
import { KnewOfNests } from './KnewOfNests';

vi.mock('../../story/apart', async () => ({ TRAPPED: await import('../../story/teruel') }));
afterEach(cleanup);
const only = (at: Readonly<Record<number, number>>): number[] => Array.from({ length: BLOCKS }, (_, id) => at[id] ?? 0);
const winter = (year: number, more: Partial<Board> = {}): Board => ({ year, traps: 4, sound: 20, spoiled: 1, nests: [], stood: only({ 1: 3, 8: 3, 10: 3, 17: 3 }), harm: only({}), ...more });
/** A run that is over after these winters. */
function ended(boards: readonly Board[], more: Partial<GameState> = {}): GameState {
  const state = newGame(1, undefined, 'teruel'); if (state.beetles === null) throw new Error('no beetles');
  return { ...state, phase: 'over', season: 4 * boards.length - 1, sold: true, beetles: { ...state.beetles, boards: [...boards] }, ...more };
}
const show = (state: GameState, clean = 0): HTMLElement => render(<KnewOfNests state={state} clean={clean} asked={4} />).container;
const TWO = [winter(0, { nests: [{ block: 0, from: null, cleared: false }, { block: 9, from: null, cleared: true }], harm: only({ 0: 0.6, 1: 0.29 }) }), winter(1, { sound: 30, spoiled: 9, nests: [{ block: 0, from: 0, cleared: false }, { block: 1, from: 0, cleared: false }] })];

describe('the nests at the end', () => {
  it('have a small board for each winter, with a line from a nest that was left alone to the one that came of it', () => {
    const page = show(ended(TWO)), [first, second] = [...page.querySelectorAll('.boards svg')]; if (first === undefined || second === undefined) throw new Error('no boards');
    const marks = (of: Element): number[] => ['.ground', '.nest', '.nest.cleared', '.trap', '.spoiled', 'line'].map((mark) => of.querySelectorAll(mark).length);
    expect(marks(first)).toEqual([BLOCKS, 2, 1, 4, 1, 0]); expect(marks(second)).toEqual([BLOCKS, 2, 0, 4, 0, 1]);
    const line = second.querySelector('line'); expect(['x1', 'y1', 'x2', 'y2'].map((name) => line?.getAttribute(name))).toEqual(['5', '5', '15', '5']);
  });
  it('are told in words as well, with each block by its name', () => {
    show(ended(TWO)); const rows = [...screen.getByTestId('boards').querySelectorAll('.unseen')].map(({ textContent }) => textContent);
    expect(rows).toEqual(['The first winter. 2 nests, on A1, C2. One was cleared.', 'Winter of year 1. 2 nests, on A1, A2. None was cleared.']);
    cleanup(); show(ended([winter(0)])); expect(screen.getByTestId('boards')).toHaveTextContent('No nest at all.');
  });
  it('are counted once each, with what was missed and what could have been done', () => {
    show(ended(TWO), 1); const says = screen.getByTestId('knew-nests');
    for (const line of ['3 nests came in all these winters.', 'You cleared one of them.', 'One came from a nest that was left alone.', 'One winter had 18 kg and too much was spoiled.', 'You were 3 clean winters short of four.', WORDS.KNEW.still, WORDS.KNEW.could]) expect(says).toHaveTextContent(line);
    expect(says).not.toHaveTextContent(/[{}]/); expect(says).not.toHaveTextContent('less than 18 kg');
  });
  it('say to whoever won that it was enough, and give no advice', () => { show(ended(TWO), 4); const says = screen.getByTestId('knew-nests'); expect(says).toHaveTextContent(WORDS.KNEW.met); expect(says).not.toHaveTextContent('short of four'); expect(says).not.toHaveTextContent(WORDS.KNEW.could); });
  it('say what the autumn had said of a beetle year, and of bad luck only after a cold one', () => {
    const of = (outlook: 0 | 1 | 2, ready: boolean): string => { cleanup(); show(ended(TWO, { danger: { outlook: null, ready: false, struck: { year: 1, outlook, ready, near: 0, blocks: [] } } })); return screen.getByTestId('knew-surge').textContent; };
    expect(of(0, false)).toBe('The forecast in autumn was “cold early”: 1 in 50. You had no more traps than usual that winter. That was bad luck: one in fifty.');
    expect(of(2, false)).toContain(WORDS.KNEW.surge.could); expect(of(2, true)).toContain(WORDS.KNEW.surge.more); expect(of(2, true)).not.toContain(WORDS.KNEW.surge.could);
    cleanup(); show(ended(TWO)); expect(screen.queryByTestId('knew-surge')).toBeNull();
  });
  it('are not there before the run is over', () => { expect(show(ended(TWO, { phase: 'work' })).innerHTML).toBe(''); });
});
