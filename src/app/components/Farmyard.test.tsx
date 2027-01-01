import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FARM, lastSeasonOf, type PlaceId } from '@game/content';
import { quietGame as newGame } from '@game/quiet.testkit';
import type { GameState } from '@game/state';
import { apply } from '@game/step';
import { FRAME_WORDS } from '../../story/farm';
import { STAND } from '../../story/kitchen';
import { App } from '../App';
import { StageStub, store, stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { grazed } from './Farmyard';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const RIPE = [true, false, true, true, false, true, true, false];
async function at(season: number, set: (run: GameState) => void = () => undefined, place: PlaceId = 'gisborne'): Promise<{ readonly game: Game; readonly run: () => GameState }> {
  const run = newGame(5, undefined, place);
  for (let guard = 0; (run.season < season || run.phase !== 'work') && guard < 90; guard += 1) for (const command of [{ type: 'end' }, { type: 'card', pick: 0 }, { type: 'answer', choice: 2 }, { type: 'answer', choice: 1 }, { type: 'guess', label: 'true' }, { type: 'goOn' }] as const) if (run.season < season || run.phase !== 'work') apply(run, command);
  run.wild.visit = null; set(run);
  const game = new Game(store({ run, feats: { plenty: { bestKg: 40, wins: 1 }, gisborne: { bestKg: 40, wins: 1 } } })); render(<App game={game} />); await screen.findByTestId('start'); tap('continue');
  return { game, run: () => { if (game.state === null) throw new Error('no run'); return game.state; } };
}
const tap = (id: string): void => { clock += 600; fireEvent.click(screen.getByTestId(id)); };
const hives = (run: GameState): void => { run.farm.places[0] = { what: 'hives', since: 4 }; run.farm.boxes = 2; };
const land = (blockId: number | null, beside: number | null, game: Game): void => { StageStub.last.blockAt.mockReturnValue(blockId); StageStub.last.besideAt.mockReturnValue(beside); act(() => { game.press(10, 10); }); };

it('has a tile in the Farm tab wherever the stand on the land takes no tap', async () => {
  const { game } = await at(8); act(() => { game.standFree = true; game.go('farm'); });
  for (const below of [false, true, false]) {
    if (game.below !== below) act(() => { game.lift(); });
    expect(screen.getByTestId('yard').classList.contains('spare')).toBe(!below);
    land(null, 0, game); expect(game.beside).toBe(below ? null : 'all'); act(() => { game.leaveFarm(); });
  }
});
it('buys a thing by the second tap only, and never before the spring of year 1', async () => {
  const early = await at(3); act(() => { early.game.openFarm('all'); }); expect(screen.getByTestId('place-0')).toBeDisabled(); cleanup();
  const { game, run } = await at(4), { cash } = run(); act(() => { game.openFarm(0); });
  tap('put-sheep'); expect(run().cash).toBe(cash); expect(run().farm.places[0]).toBeNull(); expect(screen.getByTestId('put-sheep')).toHaveTextContent('Buy sheep?');
  tap('put-sheep'); expect(run().cash).toBe(cash - FARM.price.sheep); expect(run().farm.places[0]?.what).toBe('sheep');
  expect(screen.queryByTestId('put-none')).toBeNull(); expect(screen.getByRole('dialog', { name: 'Sheep' })).toBeVisible();
});
it('says what comes back, and that is what the book says', async () => {
  const { game, run } = await at(8, hives), { cash } = run(); act(() => { game.openFarm(0); });
  expect(screen.getByTestId('put-sheep')).toHaveTextContent('$150'); tap('put-none'); expect(run().farm.places[0]?.what).toBe('hives'); tap('put-none');
  expect(run().farm.places[0]).toBeNull(); expect(run().cash).toBe(cash + 150);
});
it('opens by a tap on the land, but not while blocks are picked or the grass is off', async () => {
  const { game } = await at(4); land(null, 2, game); expect(game.beside).toBe(1); tap('farm-back');
  land(null, 0, game); expect(screen.getByRole('dialog', { name: 'The farm stand' })).toBeVisible(); tap('farm-back');
  land(3, null, game); expect(game.beside).toBeNull(); expect(game.chosen).toBe(3); land(3, 1, game); expect(game.beside).toBe(0); expect(game.chosen).toBeNull(); tap('farm-back');
  tap('job-lime'); land(3, 1, game); expect(game.beside).toBeNull(); expect(game.held?.blocks).toEqual([3]); act(() => { game.release(); game.go('ground'); }); act(() => { game.lift(); }); land(null, 1, game); expect(game.beside).toBeNull();
});
it('has only the stand under a finger until the places are there', async () => {
  const { game } = await at(3); land(15, null, game); expect(StageStub.last.besideAt).toHaveBeenLastCalledWith({ x: 10, y: 10 }, false); expect(game.chosen).toBe(15); cleanup();
  const later = await at(4); land(null, 1, later.game); expect(StageStub.last.besideAt).toHaveBeenLastCalledWith({ x: 10, y: 10 }, true);
});
it('puts one question above the jobs, which can wait and never holds the season up', async () => {
  const { game, run } = await at(4, (state) => { hives(state); state.farm.crowded = true; });
  tap('asks'); tap('farm-back'); expect(screen.queryByTestId('asks')).toBeNull(); expect(screen.getByTestId('advice')).toBeVisible();
  act(() => { game.go('farm'); }); tap('yard'); tap('ask-crowded'); const { cash } = run(); tap('box'); expect(run().cash).toBe(cash); tap('box');
  expect(run().farm).toMatchObject({ boxes: 3, crowded: false }); expect(run().cash).toBe(cash - FARM.box); expect(game.beside).toBeNull();
});
it('asks again in another run, and puts nothing off that was answered', async () => {
  const { game, run } = await at(8, (state) => { hives(state); state.farm.crowded = true; }); expect(game.asks).toBe('crowded'); act(() => { game.openFarm('crowded'); }); act(() => { game.leaveFarm(); }); expect(game.asks).toBeNull();
  const { seed } = run(); vi.spyOn(crypto, 'getRandomValues').mockImplementation((into) => { if (into instanceof Uint32Array) into[0] = seed; return into; });
  act(() => { game.title(); }); act(() => { game.begin(); }); game.letter = false; const next = game.state; if (next === null) throw new Error('no run');
  Object.assign(next, { season: 8 }); hives(next); next.farm.crowded = true; expect(game.asks).toBe('crowded');
  act(() => { game.openFarm('crowded'); game.do({ type: 'box' }); game.leaveFarm(); }); expect(next.farm.crowded).toBe(false); next.farm.crowded = true; expect(game.asks).toBe('crowded');
});
it('gives the focus back to what opened it, however far somebody went in, and to the advice where the question is answered', async () => {
  const { game } = await at(8, (state) => { hives(state); state.farm.crowded = true; }), by = (id: string): void => { screen.getByTestId(id).focus(); tap(id); };
  for (const id of ['stand', 'beside-0', 'asks']) { by(id); expect(screen.getByRole('heading', { level: 2 })).toHaveFocus(); tap('farm-back'); expect(id === 'asks' ? screen.getByTestId('advice') : screen.getByTestId(id), id).toHaveFocus(); }
  act(() => { game.go('farm'); }); by('yard'); by('ask-crowded'); tap('farm-back'); expect(screen.getByTestId('yard')).toHaveFocus();
  by('yard'); by('place-1'); tap('farm-back'); expect(screen.getByTestId('yard')).toHaveFocus();
});
it('has a picture of its own for every question and everything that stands there', async () => {
  const shown = (id: string): string => /farm-[^./]*/.exec(screen.getByTestId(id).querySelector('img')?.src ?? '')?.[0] ?? '';
  const { game, run } = await at(5, (state) => { hives(state); state.farm.boxes = 3; state.farm.frames = [...RIPE]; }); expect(shown('asks')).toBe('farm-hive-3');
  act(() => { game.go('farm'); }); expect(shown('yard')).toBe('farm-hive-3'); act(() => { run().farm.frames = null; run().farm.jars = 4; game.openFarm('all'); });
  expect([shown('yard'), shown('place-0'), shown('place-1')]).toEqual(['farm-stand-goods', 'farm-hive-3', '']); expect(screen.getByTestId('place-1').querySelector('svg')).toBeInTheDocument();
  tap('place-1'); expect([shown('put-sheep'), shown('put-shelter')]).toEqual(['farm-sheep-stand-right', 'farm-shelter-young']);
});
it('ends a season whatever is asked', async () => { const { run } = await at(5, (state) => { hives(state); state.farm.frames = [...RIPE]; }); expect(screen.getByTestId('asks')).toBeVisible(); tap('end'); expect(run().phase).not.toBe('work'); });
it('shows and says of every frame whether it is ripe, and takes what was taken', async () => {
  const { run } = await at(5, (state) => { hives(state); state.farm.frames = [...RIPE]; }); tap('asks');
  RIPE.forEach((ripe, i) => {
    tap(`frame-${i}`); expect(screen.getByTestId('frame-says')).toHaveTextContent(FRAME_WORDS[ripe ? 'ripe' : 'open']);
    const open = [...screen.getByTestId('lifted').querySelectorAll('circle')].filter((cell) => cell.getAttribute('fill') === '#7a3d12').length; expect(open / 60 < 0.2).toBe(ripe);
    tap(ripe ? 'frame-take' : 'frame-leave');
  });
  expect(run().farm.taken).toBeNull(); tap('harvest'); expect(run().farm.taken).toEqual({ ripe: 5, open: 0 }); expect(screen.getByTestId('taken')).toHaveTextContent('5 ripe frames');
  tap('farm-back'); expect(screen.queryByRole('dialog')).toBeNull();
});
it('closes with all eight left to the bees, by a second tap, and says so', async () => {
  const { run } = await at(5, (state) => { hives(state); state.farm.frames = [...RIPE]; }); tap('asks'); const button = screen.getByTestId('harvest');
  expect(button).toBeEnabled(); expect(button).toHaveTextContent('0 frames for you, 8 for the bees'); tap('harvest'); expect(run().farm.taken).toBeNull(); expect(button).toHaveTextContent('No honey this year?');
  tap('harvest'); expect(run().farm.taken).toEqual({ ripe: 0, open: 0 }); expect(screen.getByTestId('taken')).toHaveTextContent('left all of it to the bees'); tap('farm-back');
  tap('end'); expect(run().farm).toMatchObject({ jars: 0, tired: false });
});
it('takes by a stroke upwards, leaves by one downwards, and asks before the bees go short', async () => {
  const { run } = await at(5, (state) => { hives(state); state.farm.frames = [...RIPE]; }); tap('asks');
  const stroke = (id: number, by: number): void => { tap(`frame-${id}`); const held = vi.fn(), on = Object.assign(screen.getByTestId('lifted'), { setPointerCapture: held }); fireEvent.pointerDown(on, { clientY: 100 }); expect(held).toHaveBeenCalledOnce(); fireEvent.pointerUp(on, { clientY: 100 + by }); };
  stroke(0, -10); expect(screen.getByTestId('frame-0')).toHaveAttribute('aria-pressed', 'true'); stroke(0, -60); expect(screen.getByTestId('frame-0')).toHaveTextContent('taken'); stroke(0, 60); expect(screen.getByTestId('frame-0')).toHaveTextContent('left');
  for (let i = 0; i < 6; i += 1) stroke(i, -60);
  tap('harvest'); expect(run().farm.taken).toBeNull(); expect(screen.getByTestId('harvest')).toHaveTextContent('Half the honey next year?'); tap('harvest'); expect(run().farm.taken).toEqual({ ripe: 4, open: 2 });
});
it('lets ten blocks be grazed, which are marked to begin with', async () => {
  const { game, run } = await at(8, (state) => { state.farm.places[1] = { what: 'sheep', since: 4 }; });
  for (const block of run().blocks.slice(0, 14)) { block.tree = 'hazel'; block.tended = block.id < 2; if (block.id === 9) block.known.roots = { lo: 40, hi: 60, at: 6 }; }
  for (const { id } of run().blocks.slice(4, 14)) { const block = run().blocks[id]; if (block) block.tended = true; } expect(grazed(run()), 'only what nobody has weeded').toEqual([2, 3]); for (const block of run().blocks.slice(4, 14)) block.tended = false;
  expect(grazed(run())[0]).toBe(9); expect(grazed(run())).not.toContain(0); act(() => { game.openFarm('graze'); });
  const plots = within(within(screen.getByRole('dialog')).getByRole('group', { name: 'Blocks' })).getAllByRole('button'); expect(plots.filter((plot) => plot.getAttribute('aria-pressed') === 'true')).toHaveLength(10);
  expect(screen.getByTestId('graze-13')).toBeDisabled(); expect(screen.getByTestId('graze-19')).toBeDisabled(); tap('graze-2'); tap('graze-13'); tap('graze');
  expect(run().farm.grazed).toBe(true); expect(run().blocks[2]?.tended).toBe(false); expect(run().blocks[13]?.tended).toBe(true);
});
it('lets three blocks be grazed in dry country, and says so everywhere', async () => {
  const { game, run } = await at(8, (state) => { state.cash = 9_000; }, 'canterbury'), says = /up to three blocks/i, dialog = (): HTMLElement => screen.getByRole('dialog');
  act(() => { game.openFarm(1); }); expect(screen.getByTestId('put-sheep')).toHaveTextContent(/up to three blocks each spring.*Grass is short in dry country/);
  tap('put-sheep'); tap('put-sheep'); expect(run().farm.places[1]?.what).toBe('sheep'); act(() => { game.leaveFarm(); }); act(() => { game.openFarm(1); }); expect(dialog()).toHaveTextContent(says); for (const block of run().blocks) block.tree = 'hazel';
  act(() => { game.openFarm('graze'); }); expect(dialog()).toHaveTextContent(says); expect(dialog()).toHaveTextContent('3 of 3 marked'); expect(screen.getByTestId('farm-back')).toHaveTextContent('up to three that'); expect(dialog()).not.toHaveTextContent(/\bten\b/);
});
it.each([[14, 'sell-now', 112, 0], [14, 'keep-jars', 0, 14], [40, 'sell-now', 200, 15], [40, 'keep-jars', 120, 25]] as const)('sells or keeps %d jars by %s, for the sum on the button', async (jars, by, now, left) => {
  const { run } = await at(6, (state) => { hives(state); state.farm.jars = jars; }), { cash } = run(); tap('asks');
  expect(screen.getByTestId(by)).toHaveTextContent([now > 0 ? `$${now} now` : '', left > 0 ? `$${left * 5} to $${left * 12} in winter` : ''].filter((one) => one !== '').join(', '));
  tap(by); expect(run().cash).toBe(cash + now); expect(run().farm.jars).toBe(left);
});
it('names the kitchen where there is one, and nowhere else', async () => {
  const empty = async (place: PlaceId): Promise<string> => { const { game } = await at(8, (run) => { Object.assign(run.wild, { photos: {} }); }, place); act(() => { game.openFarm('all'); }); const says = screen.getByTestId('goods').textContent; cleanup(); return says; };
  for (const place of ['gisborne', 'plenty', 'canterbury'] as const) expect(await empty(place)).toBe(STAND.empty); expect(await empty('manjimup')).toBe('The shelf is empty. It sells honey, and postcards of the animals you photograph.');
});
it('says of ten jars for the kitchen only where it hangs on the answer, and a winter with a kitchen comes', async () => {
  for (const [jars, season, place, says] of [[9, 6, 'gisborne', false], [10, 6, 'gisborne', true], [34, 6, 'gisborne', true], [35, 6, 'gisborne', false], [14, 6, 'manjimup', false], [14, lastSeasonOf('gisborne') - 1, 'gisborne', false]] as const) {
    const { game } = await at(season, (run) => { hives(run); run.farm.jars = jars; run.farm.minded = false; }, place); act(() => { game.openFarm('shelf'); }); expect(screen.getByTestId('keep-jars')).toBeVisible(); expect(screen.queryByText(STAND.keep) !== null, `${jars} ${season} ${place}`).toBe(says); cleanup();
  }
});
