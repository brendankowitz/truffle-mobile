/** At Teruel somebody says once, before a second thing is bought for the farm, that it leaves little money. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { BEETLES, FARM, type PlaceId } from '@game/content';
import { leavesShort } from '@game/farm';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { SECOND } from '../../story/teruel';
import { stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { Farmyard } from './Farmyard';

vi.mock('../../story/apart', async () => ({ TRAPPED: await import('../../story/teruel') }));
beforeEach(stubMedia); afterEach(cleanup);
function spring(cash: number, change: (run: GameState) => void = () => undefined, place: PlaceId = 'teruel'): GameState { const run = newGame(3, undefined, place); run.season = FARM.from; run.cash = cash; run.farm.places[0] = { what: 'hives', since: FARM.from }; run.farm.boxes = 2; change(run); return run; }
function show(state: GameState): { readonly tap: (id: string) => void } {
  const game = new Game({ read: () => null, write: () => true }); game.state = state; game.beside = 1; const page = render(<Farmyard game={game} state={state} />);
  return { tap: (id) => { act(() => { fireEvent.click(screen.getByTestId(id)); }); page.rerender(<Farmyard game={game} state={state} />); } };
}
it('says it with the first tap, with what would be left, and the buy still open', () => {
  const state = spring(8_000), { tap } = show(state); expect(screen.queryByTestId('keep')).toBeNull(); tap('put-sheep');
  expect(state.farm.places[1]).toBeNull(); expect(screen.getByTestId('keep')).toHaveTextContent(SECOND.said); expect(screen.getByTestId('keep')).toHaveTextContent('It would leave $7,700'); expect(screen.getByTestId('put-sheep')).toBeEnabled();
  tap('put-shelter'); expect(screen.getByTestId('keep')).toHaveTextContent('It would leave $7,000');
});
it('says it once in a run, and again in another one', () => {
  const state = spring(8_000), game = new Game({ read: () => null, write: () => true }); game.beside = 1;
  const said = (run: GameState): boolean => { cleanup(); game.state = run; render(<Farmyard game={game} state={run} />); fireEvent.click(screen.getByTestId('put-sheep')); return screen.queryByTestId('keep') !== null; };
  expect([said(state), said(state), said(spring(8_000))]).toEqual([true, false, true]);
});
it('keeps in the save that it was said, and says it nowhere where it does not belong', () => {
  const kept: string[] = [], state = spring(8_000), game = new Game({ read: () => null, write: (text) => { kept.push(text); return true; } }); game.state = state; game.beside = 1;
  render(<Farmyard game={game} state={state} />); expect(state.beetles?.warned).toBe(false); fireEvent.click(screen.getByTestId('put-sheep')); expect(state.beetles?.warned).toBe(true); expect(kept.at(-1)).toContain('"warned":true');
  game.state = newGame(3); expect(game.saysKeep()).toBe(false);
});
it('says it only of a second thing, in the first year of the farm, where less than $10,000 is left, and nowhere but at Teruel', () => {
  const left = (...of: Parameters<typeof spring>): number | null => leavesShort(spring(...of), 1, 'sheep');
  expect(left(BEETLES.keep + 299)).toBe(BEETLES.keep - 1); expect(left(BEETLES.keep + 300)).toBeNull(); expect(left(8_000, (run) => { run.season += 3; })).toBe(7_700); expect(left(8_000, (run) => { run.season += 4; })).toBeNull();
  expect(left(8_000, (run) => { run.farm.places[0] = null; })).toBeNull(); expect(left(8_000, (run) => { run.farm.places[1] = { what: 'shelter', since: 4 }; })).toBeNull(); expect(left(8_000, undefined, 'quercy')).toBeNull();
});
