/** What is said of the beetles beside the sheet with the traps, as it is played. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lastSeasonOf, PLACES, type Goal } from '@game/content';
import { newGame } from '@game/newGame';
import type { Beetles, GameState } from '@game/state';
import * as WORDS from '../../story/teruel';
import { adviceFor } from '../advice';
import { stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { starSoFar, starWords } from '../words';
import { Sheets } from './Sheets';
import { AfterClean, CleanNow, CleanSoFar, dugWords, hasSurged, MoreJob, MoreTraps, SurgeCard, Warmth } from './Beetled';

vi.mock('../../story/apart', async () => ({ TRAPPED: await import('../../story/teruel') }));
beforeEach(stubMedia); afterEach(cleanup);
type Beetled = GameState & { beetles: Beetles };
type Board = Beetles['boards'][number];
const board = (year: number, sound: number, spoiled: number): Board => ({ year, traps: 4, sound, spoiled, nests: [], stood: Array<number>(20).fill(0), harm: Array<number>(20).fill(0) });
/** In the winter of the last of these. */
function after(...boards: readonly Board[]): Beetled { const state = newGame(3, undefined, 'teruel') as Beetled; state.beetles.boards.push(...boards); state.season = 4 * (boards.at(-1)?.year ?? 0) + 3; state.sold = true; return state; }
const gameOf = (state: GameState): Game => { const game = new Game({ read: () => null, write: () => true }); game.state = state; return game; };
const says = (state: Beetled): string => { cleanup(); render(<AfterClean game={gameOf(state)} state={state} />); return screen.getByTestId('after-clean').textContent.replace(WORDS.HERE.spring, ''); };

describe('the goal', () => {
  const goal: Goal = PLACES.teruel.goal;
  it('is counted in the header, also once there are more than it takes', () => {
    const show = (count: number): string => { cleanup(); render(<CleanSoFar state={after(...Array.from({ length: count }, (_, year) => board(year, 20, 1)))} />); return screen.getByTestId('clean').textContent; };
    expect([show(0), show(4), show(5)]).toEqual(['Clean winters 0 of 4', 'Clean winters 4 of 4', 'Clean winters 5']);
  });
  it('says what the winter lacked, and never a number that looks as if it were enough', () => {
    expect(says(after(board(0, 20, 2)))).toBe('20 kg sound, 9% spoiled. A clean winter: 1 of 4.');
    expect(says(after(board(0, 17.99, 1)))).toBe('17.9 kg sound, 5% spoiled. Not clean: it takes 18 kg of sound truffle.');
    expect(says(after(board(0, 20, 3.52)))).toContain('14% spoiled. A clean winter'); expect(says(after(board(1, 20, 3.54), board(2, 20, 3.54)))).toBe('20 kg sound, 15% spoiled. Not clean: it has to be under 15%.');
    expect(says(after(board(1, 2, 2), board(2, 2, 2)))).toBe('2 kg sound, 50% spoiled. Not clean: it takes 18 kg, and less than 15% spoiled.'); expect(says(after(board(0, 0, 0)))).toBe(WORDS.AFTER.none);
    expect(says(after(...[0, 1, 2, 3, 4].map((year) => board(year, 20, 1))))).toContain('four were enough'); expect(goal).toMatchObject({ kg: 18, share: 0.15, times: 4 });
  });
  it('says once, after the first winter, where the traps are and what becomes of a nest', () => {
    says(after(board(0, 20, 2))); expect(screen.getByTestId('shed')).toHaveTextContent(WORDS.HERE.spring); says(after(board(0, 20, 2), board(1, 20, 2))); expect(screen.queryByTestId('shed')).toBeNull();
  });
  it('tells in the evening which nests the last week cleared, as nobody is asked for the traps again', () => {
    const told = (last: boolean, ...cleared: readonly number[]): string | null => { const state = after(board(0, 20, 2)); Object.assign(state.beetles, { week: 3, last, counts: [{ block: 1, tally: 'many', week: 1, cleared: true }, ...[5, 7].map((block) => ({ block, tally: 'many', week: 2, cleared: cleared.includes(block) }))] }); says(state); return screen.queryByTestId('gone')?.textContent ?? null; };
    expect(told(true, 5)).toBe('In the last week the trap on B2 cleared a nest. It will not be there next winter.'); expect(told(true, 5, 7)).toBe('In the last week the traps on B2, B4 cleared nests. They will not be there next winter.'); expect(told(true)).toBeNull(); expect(told(false, 5)).toBeNull();
  });
  it('has Ms Okafor ask of the first winter that was spoiled, and of no other', () => {
    expect(says(after(board(0, 20, 9)))).toContain('What did the traps say?'); expect(says(after(board(0, 20, 9), board(1, 20, 9)))).not.toContain('What did the traps say?'); expect(says(after(board(0, 2, 0)))).not.toContain('What did the traps say?');
  });
  it('is told as it stands while the winter lasts', () => {
    const state = after(board(0, 0, 0)); state.sold = false; const { rerender } = render(<CleanNow state={state} />); expect(screen.getByTestId('clean-now')).toHaveTextContent(WORDS.GOAL.none);
    const later = after(board(0, 9.44, 1)); rerender(<CleanNow state={later} />); expect(screen.getByTestId('clean-now')).toHaveTextContent('9.4 of 18 kg sound, 9% spoiled. Under 15% is clean.');
  });
  it('leaves only the loan to talk of once it is met, and has its own words for the stars', () => {
    const state = after(...[0, 1, 2, 3].map((year) => board(year, 20, 1))); state.hunted = state.blocks.map(({ id }) => id); expect(adviceFor(state).line).toBe('The four clean winters are there. Now clear the loan: $105,000.');
    expect(starWords('teruel', 'full')).toBe('53 kg of sound truffle in one winter'); expect(starSoFar(state, 'full')).toBe('Best winter so far, 20 kg sound'); expect(starSoFar(after(board(0, 0, 0)), 'full')).toBe(WORDS.GOAL.nothing);
  });
});
it('says of a hunt what was sound and what was not, and whether a trap guarded the block', () => {
  const state = after(board(0, 0, 0)), of = (sound: number, spoiled: number, guarded = false): string | null => { state.beetles.dug = { block: 5, sound, spoiled, guarded }; return dugWords(state); };
  expect([of(1.2, 0.3), of(1.2, 0, true), of(0, 0.8), of(0, 0)]).toEqual(['B2: 1.2 kg sound, 0.3 kg spoiled. No trap guarded this block.', 'B2: 1.2 kg, and all of it sound. A trap guarded this block.', 'B2: All of it was spoiled, 0.8 kg. No trap guarded this block.', null]);
  // Never sound throughout where anything was weighed off, or where the hunt has shown a truffle with tunnels.
  expect([of(1.2, 0.02), of(0.02, 0.5)]).toEqual(['B2: 1.2 kg sound, under 0.1 kg spoiled. No trap guarded this block.', 'B2: under 0.1 kg sound, 0.5 kg spoiled. No trap guarded this block.']);
  const [now] = state.beetles.boards; if (now === undefined) throw new Error('no board'); now.harm[5] = 0.01; expect(of(0.1, 0)).toContain('0.1 kg sound, under 0.1 kg spoiled'); now.harm[5] = 0.009; expect(of(0.1, 0)).toContain('all of it sound');
});
describe('the beetle year', () => {
  const autumn = (outlook: 0 | 1 | 2 | null): Beetled => { const state = after(board(2, 20, 1)); state.season = 14; state.labour = 3; state.cash = 50_000; state.danger = { outlook, ready: false, struck: null }; return state; };
  it('is foretold in autumn, and two more traps can be ordered against it', () => {
    const state = autumn(2), game = gameOf(state); render(<><Warmth state={state} /><MoreJob game={game} state={state} /><MoreTraps game={game} state={state} /></>); expect(screen.getByTestId('warmth')).toHaveTextContent('As warm as September. Beetle year: 2 in 5.');
    expect(screen.getByText(WORDS.MORE.more)).toBeVisible(); act(() => { fireEvent.click(screen.getByTestId('more')); }); expect([state.danger?.ready, state.labour, state.cash]).toEqual([true, 2, 48_000]); cleanup(); render(<MoreJob game={game} state={state} />); expect(screen.getByTestId('job-more')).toBeDisabled(); expect(screen.getByTestId('job-more')).toHaveTextContent(WORDS.MORE.done);
  });
  it('is not spoken of where nothing is foretold, and Dr Pip brings it up only where it may come', () => {
    render(<><Warmth state={autumn(null)} /><MoreJob game={gameOf(autumn(null))} state={autumn(null)} /></>); expect(screen.queryByTestId('warmth')).toBeNull(); expect(screen.queryByTestId('job-more')).toBeNull();
    expect([adviceFor(autumn(1)).line, adviceFor(autumn(2)).line]).toEqual([WORDS.WARMTH.mild.pip, WORDS.WARMTH.warm.pip]); expect(adviceFor(autumn(0)).line).not.toBe(WORDS.WARMTH.cold.pip);
  });
  it('says the truth of a trap that is lent', () => { const state = autumn(1); state.beetles.lent = true; render(<MoreTraps game={gameOf(state)} state={state} />); expect(screen.getByText(/Five traps this winter, and not three/)).toBeVisible(); expect(adviceFor(state).more).toMatch(/^1 labour and \$2,000\. Five traps this winter, and not three/); expect(adviceFor(autumn(1)).more).toMatch(/Six traps this winter, and not four/); });
  it('speaks of no next winter in the last one', () => {
    const next = (season: number): boolean => { cleanup(); const state = after(board(0, 0, 0)); state.season = season; render(<SurgeCard state={state} still done={() => undefined} />); return screen.queryByText(WORDS.SURGE.next) !== null; };
    expect([next(lastSeasonOf('teruel') - 4), next(lastSeasonOf('teruel'))]).toEqual([true, false]);
  });
  it('comes before the traps are put out, and only in its own winter', () => {
    const state = after(board(3, 0, 0)), struck = { year: 3, outlook: 1, ready: true, near: 0, blocks: [] } as const; state.beetles.boards.splice(0, 1, { ...board(3, 0, 0), traps: 6 }); state.beetles.traps = [5, 7, 12, 14]; state.beetles.spare = 2; state.danger = { outlook: null, ready: true, struck: { ...struck, blocks: [] } }; expect(hasSurged(state)).toBe(true);
    const done = vi.fn(); render(<SurgeCard state={state} still done={done} />); expect(screen.getByText(/You have 6 traps to put out/)).toBeVisible(); fireEvent.click(screen.getByTestId('goon')); expect(done).toHaveBeenCalled();
    state.beetles.week = 1; expect(hasSurged(state)).toBe(false); state.beetles.week = 0; state.season += 4; expect(hasSurged(state)).toBe(false);
  });
});
it('lets the year be read before the board with the traps, however many were ordered', () => {
  const state = after(board(3, 0, 0)); state.phase = 'traps'; state.beetles.traps = [5, 7, 12, 14]; state.beetles.spare = 2; state.danger = { outlook: null, ready: true, struck: { year: 3, outlook: 1, ready: true, near: 0, blocks: [] } }; const game = gameOf(state);
  render(<Sheets game={game} state={state} />); expect(screen.getByRole('dialog')).toHaveAccessibleName(WORDS.SURGE.title); fireEvent.click(screen.getByTestId('goon')); expect(screen.getByRole('dialog')).toHaveAccessibleName(WORDS.TRAPS.top.open); expect(screen.getByTestId('spare')).toHaveTextContent('2 traps are not out yet.');
});
it('never speaks of a strip along a forest', () => { const state = after(board(3, 20, 1)); state.season = 16; state.danger = { outlook: null, ready: true, struck: null }; for (const block of state.blocks) { block.tended = true; block.known.roots = { lo: 30, hi: 40, at: 16 }; } expect(JSON.stringify(adviceFor(state))).not.toMatch(/strip/i); });
