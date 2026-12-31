/** Test games as the page opens them, with the game itself. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import { newProfile, parseProfile, withRun, type Profile } from '@progress/profile';
import { App } from '../App';
import { stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import * as growing from './grown';
import { open } from './index';
import { TRIAL_KEY } from './laid';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
beforeEach(() => { stubMedia(); document.body.innerHTML = '<div id="root"></div>'; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); document.body.innerHTML = ''; });
const saved = (): Profile => parseProfile(localStorage.getItem(TRIAL_KEY)).profile;
function opens(search: string): Game { const started: Game[] = []; open(search, (store, key) => { const game = new Game(store, key); started.push(game); render(<App game={game} />, { container: document.getElementById('root') ?? document.body }); return game; }); const [game] = started; if (game === undefined) throw new Error('Nothing was started'); return game; }

it('keeps what another window has saved while an orchard was still growing', () => {
  const { grown } = growing, other = newGame(7, undefined, 'canterbury');
  vi.spyOn(growing, 'grown').mockImplementation((...all) => { const run = grown(...all); localStorage.setItem(TRIAL_KEY, JSON.stringify(withRun({ ...newProfile(), place: 'canterbury', note: 'from there' }, other))); return run; });
  opens('?test=bay&year=3'); expect(saved()).toMatchObject({ place: 'plenty', note: 'from there', runs: { canterbury: { seed: 7 }, plenty: { season: 12 } } });
});

it('leaves a test save from a newer version byte for byte, and says so on the title', async () => {
  const text = `${JSON.stringify({ ...newProfile(), version: newProfile().version + 1 })} `; localStorage.setItem(TRIAL_KEY, text);
  const game = opens('?test=bay&year=3'); await screen.findByTestId('start'); expect(screen.getByText(/newer version/)).toBeVisible(); expect([game.screen, game.saves]).toEqual(['title', false]);
  act(() => { game.set({ sound: false }); }); act(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); }); expect(localStorage.getItem(TRIAL_KEY)).toBe(text);
});

it.each([['full', ['setItem']], ['blocked', ['setItem', 'getItem']]] as const)('takes one action after another where the storage is %s, and gives none of them away', async (_, broken) => {
  for (const what of broken) vi.spyOn(Storage.prototype, what).mockImplementation(() => { throw new Error('no'); });
  const game = opens('?test=gisborne'); await waitFor(() => { expect(game.screen).toBe('play'); }); expect(game.saves).toBe(false);
  act(() => { game.letter = false; game.do({ type: 'job', job: 'lime', blocks: [0] }); }); act(() => { game.do({ type: 'job', job: 'lime', blocks: [1] }); }); act(() => { window.dispatchEvent(new Event('pageshow')); }); act(() => { game.do({ type: 'end' }); });
  expect(game.screen).toBe('play'); expect(game.state?.blocks.slice(0, 3).map(({ doses }) => doses)).toEqual([1, 1, 0]);
});
