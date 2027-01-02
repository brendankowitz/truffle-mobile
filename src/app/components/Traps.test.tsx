/** The sheet with the traps: two taps move one, one a week, and it says what was learned without a picture. */
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { weekGoesBy } from '@game/beetles';
import { newGame } from '@game/newGame';
import type { Beetles, GameState } from '@game/state';
import { apply } from '@game/step';
import * as WORDS from '../../story/teruel';
import { stubMedia } from '../drive.testkit';
import { newProfile, withRun } from '@progress/profile';
import { Game } from '../Game';
import { treeName, treeWords } from '../words';
import { Kennel } from './Kennel';
import { TrapBoard } from './Traps';

vi.mock('../../story/apart', async () => ({ TRAPPED: await import('../../story/teruel') }));
beforeEach(stubMedia); afterEach(cleanup);
type Beetled = GameState & { beetles: Beetles };
const { TRAPS, COUNTS } = WORDS;
function opened(seed = 3): Beetled {
  const state = newGame(seed, undefined, 'teruel');
  for (let i = 0; i < 300 && state.phase !== 'traps'; i += 1) { const { phase, event } = state; apply(state, phase === 'event' ? (event?.step === 'ask' ? { type: 'answer', choice: 1 } : event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }) : phase === 'evening' ? { type: 'card', pick: 0 } : { type: 'end' }); }
  if (state.beetles === null || state.phase !== 'traps') throw new Error('no traps'); return state as Beetled;
}
/** After the first hunt of the first winter, with traps on B2, B4, D1 and D3. */
function later(): Beetled { const state = opened(); for (const to of [5, 7, 12, 14]) apply(state, { type: 'trap', from: null, to }); apply(state, { type: 'week' }); apply(state, { type: 'harvest', way: 'hire', block: 0 }); if (state.phase === 'hunt') apply(state, { type: 'hunted', result: null }); return state; }
/** Shows it, and again after each tap, as the game does. */
function show(state: Beetled): { readonly tap: (id: string) => void; readonly key: (name: string) => void } {
  const game = new Game({ read: () => null, write: () => true }); game.state = state; const page = render(<TrapBoard game={game} state={state} />), again = (): void => { page.rerender(<TrapBoard game={game} state={state} />); };
  return { tap: (id) => { act(() => { fireEvent.click(screen.getByTestId(id)); }); again(); }, key: (name) => { act(() => { fireEvent.keyDown(document.activeElement ?? document.body, { key: name }); }); again(); } };
}
const aloud = (id: number): string | null => screen.getByTestId(`patch-${String(id)}`).getAttribute('aria-label');
const learned = (): string | undefined => screen.queryByTestId('learned')?.textContent;

describe('as winter opens', () => {
  it('each trap goes where the finger is, and those that are left are counted', () => {
    const state = opened(), { tap } = show(state); expect(screen.getByRole('dialog')).toHaveAccessibleName(TRAPS.top.open); expect(screen.getByText(TRAPS.say.fresh)).toBeVisible(); expect(screen.getByText(TRAPS.first)).toBeVisible(); expect(screen.getByTestId('spare')).toHaveTextContent('4 traps are not out yet.');
    for (const id of [5, 7, 12]) tap(`patch-${String(id)}`); expect(screen.getByTestId('spare')).toHaveTextContent(TRAPS.left.one); tap('patch-14'); expect(screen.queryByTestId('spare')).toBeNull(); expect(state.beetles.traps).toEqual([5, 7, 12, 14]);
    expect(aloud(5)).toBe('Block B2, trap, guarded' + (state.blocks[5]?.flies === true ? ', flies' : '')); expect(aloud(19)).not.toContain('guarded');
  });
  it('any of them can be moved with two taps, put back, or laid beside the board again', () => {
    const state = opened(), { tap } = show(state); for (const id of [5, 7]) tap(`patch-${String(id)}`);
    tap('patch-5'); expect(screen.getByText(TRAPS.take)).toBeVisible(); tap('patch-7'); expect(learned()).toBe(TRAPS.taken); tap('patch-9'); expect(state.beetles.traps).toEqual([9, 7]);
    tap('patch-9'); tap('back'); expect(state.beetles.traps).toEqual([9, 7]); expect(screen.getByTestId('week')).toBeVisible(); tap('patch-9'); tap('spare'); expect([state.beetles.traps, state.beetles.spare]).toEqual([[7], 3]);
  });
  it('goes on with traps left beside the board, for whoever wants to, and says so where none is out', () => { const state = opened(), { tap } = show(state); expect(screen.getByTestId('week')).toHaveTextContent(TRAPS.go.none); tap('patch-5'); expect(screen.getByTestId('week')).toHaveTextContent(TRAPS.go.open); tap('week'); expect([state.phase, state.beetles.week]).toEqual(['work', 1]); });
});
describe('after a hunt', () => {
  it('says what the week has shown: on each block, in words, and which nest is gone', () => {
    const state = later(); show(state); expect(screen.getByRole('dialog')).toHaveAccessibleName('After hunt 1');
    for (const { block, tally } of state.beetles.counts) { expect(aloud(block)).toContain(`trap, ${COUNTS[tally].name}, guarded`); expect(screen.getByTestId(`patch-${String(block)}`)).toHaveTextContent(COUNTS[tally].name); }
    expect(state.beetles.counts.filter(({ cleared }) => cleared).map(({ block }) => block)).toEqual([12]); expect(learned()).toBe('The trap on D1 stood on a nest. The nest is gone.');
    expect(screen.getByTestId('means')).toHaveTextContent(TRAPS.sure);
  });
  it('moves one and no other, which may go on or back until the week goes by', () => {
    const state = later(), { tap } = show(state); expect(screen.getByTestId('week').textContent).toBe(TRAPS.go.stay);
    tap('patch-5'); expect(learned()).toBe(`Block B2: many. ${COUNTS.many.means}`); tap('patch-9'); expect(state.beetles.traps).toEqual([9, 7, 12, 14]); expect(screen.getByTestId('week').textContent).toBe(TRAPS.go.moved);
    expect(aloud(5)).toContain('many, a week ago'); tap('patch-7'); expect(learned()).toBe(TRAPS.one); expect(screen.queryByTestId('back')).toBeNull();
    tap('patch-9'); tap('patch-10'); expect(state.beetles.traps).toEqual([10, 7, 12, 14]); tap('patch-10'); tap('back'); expect(state.beetles.traps).toEqual([5, 7, 12, 14]); expect(screen.getByTestId('week').textContent).toBe(TRAPS.go.stay);
  });
  it('asks for one more move where nobody goes out any more, and then the season ends', () => {
    const state = later(); state.labour = 0; const { tap } = show(state); expect(screen.getByRole('dialog')).toHaveAccessibleName(TRAPS.top.last); expect(screen.getByTestId('week').textContent).toBe(TRAPS.go.last); const { season } = state; tap('week'); expect(state.beetles.last || state.season > season).toBe(true); expect(state.phase).not.toBe('traps');
  });
});
it('is one stop for the Tab key, goes by the arrows, and lets go with Escape', () => {
  const state = later(), { tap, key } = show(state), stops = (): string[] => [...document.querySelectorAll<HTMLElement>('.posts button')].filter(({ tabIndex }) => tabIndex === 0).map(({ dataset }) => dataset['testid'] ?? '');
  expect(stops()).toEqual(['patch-0']); act(() => { screen.getByTestId('patch-0').focus(); }); key('ArrowUp'); key('ArrowLeft'); expect(stops()).toEqual(['patch-0']); key('ArrowDown'); key('ArrowRight'); expect(stops()).toEqual(['patch-5']); expect(document.activeElement).toBe(screen.getByTestId('patch-5'));
  tap('patch-5'); expect(screen.getByText(TRAPS.take)).toBeVisible(); key('Escape'); expect(screen.queryByTestId('back')).toBeNull(); expect(state.beetles.traps).toEqual([5, 7, 12, 14]);
  for (let i = 0; i < 9; i += 1) { key('ArrowDown'); key('ArrowRight'); } expect(stops()).toEqual(['patch-19']);
});
it('has Ms Okafor point once at the block between two traps, and only to whoever never moved one', () => {
  const line = WORDS.REGULARS.find(({ when }) => when.startsWith('From the second'))?.said ?? '-', state = later(), [board] = state.beetles.boards; if (board === undefined) throw new Error('no board');
  const said = (change: (run: Beetled) => void): boolean => { cleanup(); const run = JSON.parse(JSON.stringify(state)) as Beetled; run.beetles.boards.unshift({ ...board, stood: [...board.stood], year: -1 }); run.beetles.traps = [5, 7, 12, 14]; run.beetles.counts = [5, 7].map((block) => ({ block, tally: 'many', week: 0, cleared: false })); change(run); show(run); return document.body.textContent.includes(line); };
  expect(said(() => undefined)).toBe(true); expect(said(({ beetles }) => { beetles.boards.shift(); })).toBe(false); expect(said(({ beetles }) => { beetles.hinted = true; })).toBe(false); expect(said(({ beetles }) => { beetles.boards[0]?.stood.fill(1); })).toBe(false);
  expect(said(({ beetles }) => { beetles.traps = [5, 7, 6, 14]; })).toBe(false); expect(said(({ beetles }) => { beetles.counts = [3, 5].map((block) => ({ block, tally: 'many', week: 0, cleared: false })); })).toBe(false);
  expect(said((run) => { weekGoesBy(run); expect(run.beetles.hinted).toBe(true); })).toBe(false);
});
it('has a picture for all that it shows, and for what is foretold', () => {
  const drawn = JSON.parse(readFileSync('design/art/frames.json', 'utf8')) as Readonly<Record<string, unknown>>;
  for (const name of ['trap-0', 'flag-1', 'flag-2', 'flag-3', 'truffle-spoiled', 'forecast-cold', 'forecast-mild', 'forecast-warm']) expect(drawn[`teruel-${name}`], name).toBeDefined();
});
it('calls the oaks there what they are, those that stand and those that are planted, and no others', () => {
  const state = opened(), home = newGame(3), block = state.blocks[0]; if (block === undefined) throw new Error('no block');
  expect([treeName(state, block), treeWords(state, 'oak').name, treeWords(state, 'hazel').name, treeWords(home, 'oak').name]).toEqual(['Holm oak', 'Holm oak', 'Hazel', 'English oak']);
});
it('says what the flags mean before the first hunt of a run, and not once there has been one, nor where nothing stands', () => {
  const said = (traps: readonly number[], hunt: boolean): boolean => {
    const state = opened(), game = new Game({ read: () => null, write: () => true }); game.state = state; game.way = 'hire'; for (const to of traps) apply(state, { type: 'trap', from: null, to }); apply(state, { type: 'week' });
    if (hunt) { apply(state, { type: 'harvest', way: 'hire', block: 0 }); if (state.phase === 'hunt') apply(state, { type: 'hunted', result: null }); apply(state, { type: 'week' }); }
    render(<Kennel game={game} state={state} still />); const is = screen.queryByTestId('flags')?.textContent === TRAPS.flags; cleanup(); return is;
  };
  expect([said([5, 7], false), said([5, 7], true), said([], false)]).toEqual([true, false, false]);
});
it('has the hunts under it when a game is opened again at the traps, as when the winter comes', () => {
  const state = opened(), game = new Game({ read: () => null, write: () => true }); Object.assign(game, { profile: withRun({ ...newProfile(), place: 'teruel' }, state), card: 'teruel', ground: 'teruel' }); game.goOn(); expect([game.state?.phase, game.tab]).toEqual(['traps', 'kennel']);
});
it('sizes the pictures of the traps alone, and not the marks of them on the boards at the end', () => { expect(readFileSync('src/app/components/traps.css', 'utf8')).not.toMatch(/^\.trap\b/m); });
it('styles nothing beyond its own sheets: each rule names a class that no other sheet has', () => {
  const rules = (name: string): string[] => [...readFileSync(name, 'utf8').replace(/\/\*.*?\*\//gs, '').matchAll(/([^{}]+)\{/g)].map(([, one = '']) => one.trim()).filter((one) => !one.startsWith('@')), names = (rule: string): string[] => [...rule.matchAll(/\.([a-z][\w-]*)/g)].map(([, one = '']) => one);
  const theirs = new Set(rules('src/app/app.css').flatMap(names)), own = ['knew', 'traps'].flatMap((name) => rules(`src/app/components/${name}.css`)).flatMap((rule) => rule.split(/,(?![^(]*\))/)); expect(own.length).toBeGreaterThan(40);
  expect(own.filter((rule) => !rule.includes('data-testid') && names(rule).every((one) => theirs.has(one)))).toEqual([]);
});
