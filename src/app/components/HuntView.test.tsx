/** A morning with a dog by its buttons: what ends it, and what it says of that. */
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newDog } from '@game/cards';
import { newHunt, resultOf, type Grade, type Hunt } from '@game/hunt';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply, truffleCount } from '@game/step';
import { App } from '../App';
import { reach, StageStub, store, stubMedia, tapMade } from '../drive.testkit';
import { Game, type Outing } from '../Game';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { vi.restoreAllMocks(); });

const tap = (id: string): void => { tapMade(screen.getByTestId(id), clock); };
const wait = (): void => { clock += 500; };
const frame = (seconds: number): void => { act(() => { (StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void)(seconds); }); };
/** Out in the rows, on a morning or in a lesson, with more than one truffle to find. */
async function out(lesson = false): Promise<{ game: Game; state: GameState; hunt: Hunt }> {
  const game = new Game(store({ run: lesson ? { ...newGame(5), dog: { ...newDog(), schooling: 4 } } : reach((s) => s.phase === 'hunt' && s.crop?.way === 'hire') }));
  render(<App game={game} />);
  await screen.findByTestId('continue');
  tap('continue'); wait();
  if (lesson) act(() => { game.train(); });
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  act(() => { game.seeFresh(); }); wait();
  return { game, state: game.state as GameState, hunt: (game.outing as Outing).hunt };
}
const sit = (hunt: Hunt): void => { Object.assign(hunt, { at: hunt.truffles[0], waited: 0 }); hunt.dog.mood = 'sit'; };

/** What the winter comes to when so many are lifted, all of one grade, or when it is left to the dog. */
function comesTo(from: GameState, found: number | null, grade: Grade = 'first', of = 5): { readonly kg: number; readonly worth: number } {
  const state = structuredClone(from), hunt = newHunt({ seed: 3, truffles: of, skill: 1, drive: 1, steadiness: 1, patient: true });
  expect(hunt.truffles).toHaveLength(of);
  if (found !== null) hunt.grades.push(...Array.from({ length: found }, () => grade));
  apply(state, { type: 'hunted', result: found === null ? null : resultOf(hunt) });
  const { black, quality } = state.crop ?? { black: NaN, quality: NaN };
  return { kg: black, worth: black * quality };
}
it('is worth more when it is left to the dog early, and less later on, so no word of it speaks of a loss', () => {
  // A basket is weighed to ten grams, so a small one would hide the difference, and so would a dog that misses next to nothing either way.
  const state = reach((s) => s.phase === 'hunt' && s.luck === 1 && s.season > 28 && comesTo(s, null).kg > 0.4 && comesTo(s, 5).kg > comesTo(s, null).kg * 1.16), left = comesTo(state, null), more = (grade: Grade): number[] => [0, 1, 2, 3, 4, 5].filter((found) => comesTo(state, found, grade).worth > left.worth);
  // From how many of five on it pays to have gone on: the finest from the first, good ones from the third, torn ones never.
  expect({ extra: more('extra'), first: more('first'), second: more('second'), pieces: more('pieces') }).toEqual({ extra: [1, 2, 3, 4, 5], first: [3, 4, 5], second: [5], pieces: [] });
  // By weight the dog finds less than a good morning, and more than one that is broken off.
  expect([0, 1, 2, 3, 4, 5].filter((found) => comesTo(state, found).kg > left.kg)).toEqual([3, 4, 5]);
  // Where hardly anything grows there is one to find, and whoever finds it has had a good morning too.
  expect([truffleCount({ black: 0.005, rival: 0 }), truffleCount({ black: 0, rival: 0 })]).toEqual([1, 0]);
  expect(comesTo(state, 1, 'first', 1).kg).toBeGreaterThan(left.kg);
  expect(comesTo(state, 0, 'first', 1).kg).toBeLessThan(left.kg);
});

it.each([['skip', "Leave it to Biscotti?Biscotti's basket counts, not yours", null], ['home', 'Go home?What stays in the ground is lost this winter', { found: 0 }]] as const)('asks twice before it ends the morning: %s', async (id, says, result) => {
  const { game, state } = await out(), does = vi.spyOn(game, 'do'), was = screen.getByTestId(id).textContent;
  tap(id);
  expect(screen.getByTestId(id)).toHaveTextContent(says);
  expect(screen.getByTestId(id)).toHaveClass('hot');
  expect(was).not.toBe(says);
  clock += 499; tap(id);
  expect(state.phase).toBe('hunt');
  clock += 1; tap(id);
  expect(state.phase).not.toBe('hunt');
  expect(does.mock.calls[0]?.[0]).toMatchObject({ type: 'hunted', result });
});
it.each([['mudge', "Leave it to Mudge?Mudge's basket counts, not yours"], ['dachshund', "Leave it to the dachshund?The dachshund's basket counts, not yours"], ['piglet', "Leave it to the piglet?The piglet's basket counts, not yours"]] as const)('asks by the name of whoever is out: %s', async (who, says) => {
  const run = reach((s) => s.phase === 'hunt' && s.crop?.way === 'hire'), game = new Game(store({ run: { ...run, dog: { ...newDog(who), schooling: 4 }, crop: run.crop && { ...run.crop, way: 'mudge' } } }));
  render(<App game={game} />);
  await screen.findByTestId('continue');
  tap('continue'); wait();
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); }); wait();
  tap('skip');
  expect(screen.getByTestId('skip')).toHaveTextContent(says);
});
it.each(['skip', 'home'])('asks nothing in a lesson: %s', async (id) => {
  const { game } = await out(true);
  tap(id);
  expect(game.outing).toBeNull();
});
it('asks nothing at the basket, when the morning is over', async () => {
  const { game, state, hunt } = await out();
  act(() => { hunt.over = true; game.seeFresh(); }); wait();
  tap('done');
  expect(state.phase).not.toBe('hunt');
});
it('has one question open at a time', async () => {
  const { state } = await out();
  tap('skip'); wait(); tap('home'); wait();
  expect([screen.getByTestId('skip').className.includes('hot'), screen.getByTestId('home').className.includes('hot')]).toEqual([false, true]);
  tap('skip');
  expect(state.phase).toBe('hunt');
});
const GOES_ON: readonly (readonly [string, (game: Game, hunt: Hunt) => void])[] = [
  ['a finger leads', (game) => { act(() => { game.press(10, 20); game.release(); }); }],
  ['a key leads', () => { fireEvent.keyDown(screen.getByRole('application'), { key: 'ArrowUp' }); }],
  ['the dog is praised', (game, hunt) => { sit(hunt); act(() => { game.seeFresh(); }); wait(); tap('praise'); act(() => { hunt.lift = null; hunt.dog.mood = 'trot'; game.seeFresh(); }); }],
  ['the dog digs by itself', (game, hunt) => { sit(hunt); for (let i = 0; i < 300 && hunt.lift === null; i += 1) frame(0.2); act(() => { hunt.lift = null; hunt.dog.mood = 'trot'; game.seeFresh(); }); }],
];
it.each(GOES_ON)('takes the question back when %s', async (_, goOn) => {
  const { game, state, hunt } = await out();
  for (const id of ['skip', 'home']) {
    tap(id); wait();
    expect(screen.getByTestId(id)).toHaveClass('hot');
    goOn(game, hunt); wait();
    expect(screen.getByTestId(id)).not.toHaveClass('hot');
    tap(id); wait();
    expect(state.phase).toBe('hunt');
    act(() => { game.press(10, 20); game.release(); });
  }
});
it('lets no tap pass from leaving it to the dog to the praise that takes its place', async () => {
  const { game, hunt } = await out(), skip = screen.getByTestId('skip');
  tap('skip'); wait();
  act(() => { skip.focus(); });
  sit(hunt); act(() => { game.seeFresh(); });
  // Another button, so that a finger that is still down on the old one lets go of nothing. The keys go along.
  expect(skip).not.toBeInTheDocument();
  expect(screen.getByTestId('praise')).toHaveFocus();
  clock += 499; tap('praise');
  expect(hunt.lift).toBeNull();
  clock += 1; tap('praise');
  expect(hunt.lift).not.toBeNull();
  expect(screen.getByTestId('lift')).toHaveFocus();
});
it('forgets a finger that was pulling when the picture went', async () => {
  const { game, hunt } = await out(), pull = vi.spyOn(game, 'pull'), lost = StageStub.last.onGraphics.mock.calls[0]?.[0] as (is: boolean) => void;
  Object.assign(hunt, { at: hunt.truffles[0], lift: { up: 0.1, nicks: 0, calm: 0, dug: false } }); act(() => { game.seeFresh(); }); wait();
  const lift = screen.getByTestId('lift'), send = (type: string, clientY: number): void => { const event = new MouseEvent(type, { bubbles: true, clientY }); Object.defineProperty(event, 'isPrimary', { value: true }); fireEvent(lift, event); };
  lift.setPointerCapture = () => undefined;
  send('pointerdown', 400); send('pointermove', 390);
  expect(pull).toHaveBeenCalledTimes(1);
  act(() => { lost(true); }); act(() => { lost(false); }); wait();
  send('pointermove', 200);
  expect(pull).toHaveBeenCalledTimes(1);
  send('pointerdown', 200); send('pointermove', 190);
  expect(pull).toHaveBeenCalledTimes(2);
});
it('names the arrow keys to whoever goes by keys, and the finger to everybody else, and says so once each time', async () => {
  const { hunt } = await out(), says = screen.getByRole('status'), heard: (string | null)[] = [], FINGER = 'Lead Biscotti with your finger. Watch how fast the dog goes.', KEYS = 'Lead Biscotti with the arrow keys. Watch how fast the dog goes.';
  const watch = new MutationObserver(() => { heard.push(says.textContent); }); watch.observe(says, { subtree: true, childList: true, characterData: true });
  const told = async (): Promise<(string | null)[]> => { await Promise.resolve(); return heard.splice(0); }, rows = screen.getByRole('application'), key = (name: string, more: object = {}): void => { fireEvent.keyDown(rows, { key: name, ...more }); fireEvent.keyUp(rows, { key: name, ...more }); };
  expect(says).toHaveTextContent(FINGER);
  // Louder, a picture of the screen, another window: none of that plays the game.
  for (const name of ['Shift', 'AudioVolumeUp', 'PrintScreen', 'Escape', 'a']) key(name);
  key('Tab', { altKey: true }); key('ArrowLeft', { metaKey: true });
  expect(await told()).toEqual([]);
  hunt.truffles.splice(0);
  for (const name of ['Tab', 'ArrowUp', 'ArrowUp', 'ArrowLeft', 'Enter', ' ', 'Tab']) { key(name); frame(0.2); }
  expect(await told()).toEqual([KEYS]);
  for (let i = 0; i < 3; i += 1) { fireEvent.pointerDown(screen.getByTestId('board')); fireEvent.pointerUp(screen.getByTestId('board')); frame(0.2); }
  expect(await told()).toEqual([FINGER]);
  watch.disconnect();
});
it('names the arrow keys from the start to whoever came by keys', async () => {
  const game = new Game(store({ run: reach((s) => s.phase === 'hunt') }));
  render(<App game={game} />);
  const on = await screen.findByTestId('continue');
  // A press on a button that has the keys comes as both.
  fireEvent.keyDown(on, { key: 'Enter' }); fireEvent.click(on);
  await vi.waitFor(() => { expect(screen.getByRole('status')).toHaveTextContent('with the arrow keys'); });
});
it.each(['skip', 'home', 'done'])('has no truffle to lift in a block with nothing under it, and brings nothing home: %s', async (id) => {
  const run = reach((s) => s.phase === 'hunt' && s.crop?.way === 'hire' && s.hunted.length === 1), start = run.start ?? 0;
  Object.assign(run.blocks[start] ?? {}, { roots: 0, rival: 0 });
  const game = new Game(store({ run }));
  render(<App game={game} />);
  await screen.findByTestId('continue');
  tap('continue'); wait();
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); }); wait();
  expect(game.outing?.hunt.truffles).toEqual([]);
  if (id === 'done') {
    // To its very end, up and down the rows, as no time goes by for a dog that stands still.
    for (let i = 0; i < 4_000 && game.outing?.hunt.over !== true; i += 1) { if (i % 60 === 0) act(() => { game.steer(i % 120 === 0 ? -1 : 1, 0); }); frame(1 / 30); }
    wait();
    expect(screen.getByRole('dialog', { name: 'The basket' })).toHaveTextContent(/^The morning is over/);
    tap(id);
  } else { tap(id); wait(); tap(id); }
  expect(game.state).toMatchObject({ phase: 'work', crop: { black: 0, over: 0, unripe: 0, rival: 0 } });
  expect(game.state?.blocks[start]?.last?.kg).toBe(0);
});
