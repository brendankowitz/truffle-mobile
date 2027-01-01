/** The button with what has been dug and not sold, and what a tap on it leads to. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Crop, GameState } from '@game/state';
import { BASKET } from '../../story/basket';
import { App } from '../App';
import { reach, store, stubMedia } from '../drive.testkit';
import { Game, type Tab } from '../Game';
import { filled, inBasket, onBox, onScales } from '../words';
import { heldIn } from './Basket';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const wait = (): void => { clock += 600; }, tap = (id: string): void => { wait(); fireEvent.click(screen.getByTestId(id)); wait(); };
const NONE = { black: 0, small: 0, over: 0 } as const;
const run = (crop: Partial<Crop> = {}): GameState => { const state = reach((s) => s.phase === 'work' && s.crop !== null && s.season > 26); state.wild.visit = null; state.crop = { black: 2.9, small: 0.8, over: 0.1, unripe: 0, rival: 0, quality: 0.95, way: 'hire', ...crop }; return state; };
const boxed = (kg: number, crop: Partial<Crop> = {}): GameState => { const state = reach((s) => s.phase === 'work' && s.crop !== null && s.box !== null, 120, 'manjimup'); if (state.box !== null) state.box.kg = kg; Object.assign(state.crop ?? {}, { black: 0, over: 0, unripe: 0, rival: 0, ...crop }); return state; };
async function at(state: GameState): Promise<{ readonly game: Game; readonly state: GameState }> { const game = new Game(store({ run: state })); render(<App game={game} />); fireEvent.click(await screen.findByTestId('continue')); wait(); if (game.state === null) throw new Error('no run'); return { game, state: game.state }; }

it.each(['ground', 'farm', 'kennel', 'bank'] as const satisfies readonly Tab[])('shows the weight on the tab %s, and leads to the sheet and back to the button', async (tab) => {
  const { game } = await at(run()); act(() => { game.go(tab); }); const button = screen.getByTestId('basket');
  expect(button).toHaveTextContent('3.0 kg'); expect(button).toHaveAccessibleName('Basket, 3.0 kg. Sell it or keep it');
  button.focus(); tap('basket'); expect(screen.getByRole('dialog', { name: 'Market' })).toBeVisible(); expect(button.closest('[inert]')).not.toBeNull();
  act(() => { screen.getByTestId('keep').focus(); }); tap('keep'); expect(screen.queryByRole('dialog')).toBeNull(); expect(game.tab).toBe(tab); expect(screen.getByTestId('basket')).toHaveFocus();
});
it('stays while blocks are picked, and the keys come back to it there too', async () => {
  const { game } = await at(run()); act(() => { game.go('kennel'); game.look('rake'); }); screen.getByTestId('basket').focus(); tap('basket'); act(() => { screen.getByTestId('keep').focus(); }); tap('keep');
  expect(game.way).toBe('rake'); expect(screen.getByTestId('basket')).toHaveFocus();
});
it('goes with the sale', async () => { const { state } = await at(run()); tap('basket'); tap('sell'); expect(state.sold).toBe(true); expect(screen.queryByTestId('basket')).toBeNull(); });
it('is not there before anything is dug', async () => { const state = run(); state.crop = null; await at(state); expect(screen.queryByTestId('basket')).toBeNull(); });
it.each([['unripe', { ...NONE, unripe: 0.4 }, BASKET.unripe], ['another truffle', { ...NONE, rival: 0.4 }, BASKET.wrong]] as const)('says it where all there is is %s, and never 0 kg', async (_, crop, { short, none }) => {
  await at(run(crop)); const button = screen.getByTestId('basket'); expect(button).toHaveTextContent(short); expect(button).toHaveAccessibleName(none); expect(button).not.toHaveTextContent('0 kg');
  tap('basket'); const sheet = screen.getByRole('dialog', { name: 'Market' }); expect(within(sheet).getByRole('heading', { level: 2 })).toHaveTextContent(short); expect(sheet).not.toHaveTextContent(/(^|[^.\d])0 kg/);
});
it('shows the box where truffle is flown out, with words of its own', async () => {
  const { state } = await at(boxed(2.4)); const button = screen.getByTestId('basket'), kg = onBox(state.box?.kg ?? 0); expect(button).toHaveTextContent(`${kg} kg`); expect(button).toHaveAccessibleName(filled(BASKET.box.holds, { kg }));
  tap('basket'); expect(screen.getByRole('dialog')).toHaveTextContent(`${kg} kg`); tap('keep'); expect(screen.getByTestId('basket')).toBeVisible();
  expect(heldIn(boxed(0, { over: 0.3 }))).toMatchObject({ shows: BASKET.box.short, name: BASKET.box.none }); expect(heldIn(boxed(0))).toBeNull();
});
it('says the weight on the button of the Kennel as well, but no nothing', async () => {
  const { game, state } = await at(run()); act(() => { game.go('kennel'); }); expect(screen.getByTestId('market')).toHaveTextContent(`Take the basket to market${inBasket(onScales(state.crop))}`); cleanup();
  const { game: other } = await at(run({ ...NONE, unripe: 0.4 })); act(() => { other.go('kennel'); }); expect(screen.getByTestId('market')).toHaveTextContent(/^Take the basket to market$/);
});
it('asks on the sheet what to do, and says what a sale ends only where there is more to dig', async () => {
  const { state } = await at(run()); state.labour = 3; tap('basket'); expect(screen.getByRole('dialog')).toHaveTextContent(BASKET.sheet.more); tap('keep'); state.labour = 0; tap('basket'); expect(screen.getByRole('dialog')).not.toHaveTextContent(BASKET.sheet.more); expect(screen.getByTestId('keep')).toHaveTextContent(BASKET.sheet.keep);
});
it('welcomes what was added, once and not for a save that is opened with it, nor with less movement', async () => {
  const { game, state } = await at(run()), moves = vi.fn(() => ({}) as Animation); act(() => { game.set({ calm: false }); }); screen.getByTestId('basket').animate = moves;
  const grow = (calm = false): void => { act(() => { if (state.crop !== null) state.crop.black += 1; if (calm) game.set({ calm: true }); else game.go(game.tab === 'bank' ? 'farm' : 'bank'); }); };
  expect(moves).not.toHaveBeenCalled(); grow(); expect(moves).toHaveBeenCalledTimes(1); act(() => { game.go('ground'); }); expect(moves).toHaveBeenCalledTimes(1); grow(true); expect(moves).toHaveBeenCalledTimes(1);
});
it('leads to the wishes from the Kennel too, as on a small screen it takes the place of their tag, but not to none', async () => {
  const some = run(); some.wishes = { open: [{ id: 'named', since: 0, count: 0 }], done: [], gone: [], half: false }; const { game } = await at(some); act(() => { game.go('kennel'); }); tap('wishlink'); expect(screen.getByRole('dialog', { name: 'One wish' })).toBeVisible(); cleanup();
  const none = run(); none.wishes = { ...none.wishes, open: [] }; const { game: other } = await at(none); act(() => { other.go('kennel'); }); expect(screen.queryByTestId('wishlink')).toBeNull();
});
