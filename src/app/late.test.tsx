/** Strips that arrive in another order than they were asked for, with the game and the files as they are, and a net that the test holds back. */
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Kind } from '@game/content';
import { newGame } from '@game/newGame';
import { App } from './App';
import { store, stubMedia } from './drive.testkit';
import { Game } from './Game';
import type { Sitter } from './camera';
import { fetchMoving, movingOf, type Strip } from './moving';

vi.mock('@render/Stage', async () => ({ Stage: (await import('./drive.testkit')).StageStub }));
vi.mock('./wild', async (load) => ({ ...await load<typeof import('./wild')>(), fetchWild: () => Promise.resolve() }));
let waiting: { readonly url: string; readonly come: () => void }[] = [];
const kindOf = (url: string): string => /moving-([a-z]+)-/.exec(url)?.[1] ?? '';
/** Lets in all that has been asked for of an animal. */
const comes = async (kind: Sitter): Promise<void> => { const now = waiting.filter(({ url }) => kindOf(url) === kind); expect(now).not.toEqual([]); waiting = waiting.filter((one) => !now.includes(one)); await act(async () => { for (const { come } of now) come(); await new Promise((ready) => { setTimeout(ready, 0); }); }); };
beforeEach(async () => {
  // Another animal is at hand from before, as the last one stays from test to test.
  await fetchMoving('weka', () => Promise.resolve({} as CanvasImageSource), () => Promise.resolve(JSON.parse(readFileSync('design/art/moving-weka-strip.json', 'utf8')) as Strip));
  stubMedia(); waiting = [];
  vi.stubGlobal('Image', class { src = ''; decode(): Promise<void> { return new Promise((ready) => { waiting.push({ url: this.src, come: ready }); }); } });
  vi.stubGlobal('fetch', (url: string) => Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(readFileSync(`design/art/moving-${kindOf(url)}-strip.json`, 'utf8'))) }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect: () => undefined, drawImage: () => undefined } as never);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const moves = (): boolean => document.querySelector('canvas[data-frame]') !== null;
async function met(kind: Kind): Promise<Game> {
  const run = newGame(5); run.season = 1; run.wild.visit = { kind, seed: 21 };
  const game = new Game(store({ run, settings: { ...store().profile().settings, calm: false } })); render(<App game={game} />); await screen.findByTestId('start'); fireEvent.click(screen.getByTestId('continue')); return game;
}
const away = (game: Game): void => { game.evening = { on: { chosen: null, focused: null } } as never; void fetchMoving('puffin'); }, back = (game: Game): void => { game.evening = null; act(() => { game.go('ground'); }); };

it('leaves the puffin at hand when the animal of the orchard arrives after it, and has that one again after the evening', async () => {
  const game = await met('kereru'); away(game); await comes('puffin'); expect(movingOf('puffin')).not.toBeNull();
  await comes('kereru'); expect(movingOf('puffin')).not.toBeNull();
  back(game); await comes('kereru'); expect(movingOf('kereru')).not.toBeNull(); expect(moves()).toBe(true);
});
it('leaves the animal of the orchard at hand when the puffin arrives after the evening', async () => {
  const game = await met('tui'); await comes('tui'); expect(moves()).toBe(true); away(game); back(game);
  await comes('puffin'); expect(movingOf('tui')).not.toBeNull(); act(() => { game.go('farm'); }); expect(moves()).toBe(true); expect(waiting.filter(({ url }) => kindOf(url) !== '')).toEqual([]);
});
it('takes the animal that was on its way all evening, and not the puffin after it', async () => {
  const game = await met('pukeko'); away(game); back(game); await comes('pukeko'); expect(moves()).toBe(true); await comes('puffin'); expect(movingOf('pukeko')).not.toBeNull();
});
it('leaves the animal of this orchard at hand when that of the one before arrives after it', async () => {
  const game = await met('fantail'), state = game.state; if (state === null) throw new Error('No game');
  game.state = { ...state, wild: { ...state.wild, visit: { kind: 'shelduck', seed: 22 } } }; act(() => { game.go('ground'); });
  await comes('shelduck'); expect(moves()).toBe(true); await comes('fantail'); expect(movingOf('shelduck')).not.toBeNull(); expect(moves()).toBe(true);
});
