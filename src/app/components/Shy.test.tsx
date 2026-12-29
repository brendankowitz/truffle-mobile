/** An animal whose pictures are still under way, or cannot be had. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import { App } from '../App';
import { store, stubMedia } from '../drive.testkit';
import { Game } from '../Game';

const net = vi.hoisted(() => ({ asked: [] as string[], answer: { done: (): void => undefined, fail: (): void => undefined } }));
vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
vi.mock('../wild', async (load) => ({ ...await load<typeof import('../wild')>(), isPainted: () => true, anyPainted: () => true, fetchWild: (kind: string) => { net.asked.push(kind); return new Promise<void>((done, fail) => { net.answer = { done, fail: () => { fail(new Error(kind)); } }; }); } }));
beforeEach(() => { stubMedia(); net.asked = []; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function coming(): Promise<Game> {
  const run = newGame(5); run.season = 1; run.wild.visit = { kind: 'weka', seed: 3 };
  const game = new Game(store({ run })); render(<App game={game} />); await screen.findByTestId('start'); fireEvent.click(screen.getByTestId('continue')); return game;
}
const settle = async (how: 'done' | 'fail'): Promise<void> => { await act(async () => { net.answer[how](); await Promise.resolve(); await Promise.resolve(); }); };

it('shows itself once all its pictures are here, which are asked for once', async () => {
  const game = await coming(); expect(game.shown).toBe(false); expect(screen.queryByTestId('visitor')).toBeNull();
  await settle('done'); expect(screen.getByTestId('visitor')).toBeVisible(); expect(net.asked).toEqual(['weka']);
});
it('stays away for the season when one cannot be had, and nothing else changes', async () => {
  const game = await coming(), before = structuredClone(game.state);
  await settle('fail'); expect(game.shown).toBe(false); expect(screen.queryByTestId('visitor')).toBeNull(); expect(game.state).toEqual(before); expect(net.asked).toEqual(['weka']);
});
