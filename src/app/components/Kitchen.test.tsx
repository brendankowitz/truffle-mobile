import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GOODS, KITCHEN, lastSeasonOf } from '@game/content';
import { givesUp, saleOf } from '@game/money';
import type { Crop, GameState } from '@game/state';
import { apply } from '@game/step';
import { GOODS as WORDS } from '../../story/kitchen';
import { App } from '../App';
import { reach, store, stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { dollars } from '../words';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const tap = (id: string): void => { clock += 600; fireEvent.click(screen.getByTestId(id)); };
/** At the scales with 3 kg, 0.8 of them small, and hives with 14 jars. */
async function weigh(crop: Partial<Crop> = {}, set: (run: GameState) => void = () => undefined): Promise<{ readonly game: Game; readonly run: () => GameState; readonly sheet: HTMLElement }> {
  const run = reach((s) => s.phase === 'work' && s.crop !== null && s.season > 26); run.wild.visit = null;
  Object.assign(run, { signed: 0, crop: { black: 3, small: 0.8, over: 0, unripe: 0, rival: 0, quality: 0.95, way: 'hire', ...crop } }); Object.assign(run.years.at(-1) ?? {}, { kg: run.crop?.black }); run.bestKg = Math.max(run.bestKg, run.crop?.black ?? 0); Object.assign(run.farm, { places: [{ what: 'hives', since: 4 }, null], boxes: 2, weak: false, tired: false, crowded: false, frames: null, taken: null, jars: 14, batch: null }); set(run);
  const game = new Game(store({ run })); render(<App game={game} />); await screen.findByTestId('start'); tap('continue'); act(() => { game.weigh(true); }); clock += 600;
  return { game, run: () => { if (game.state === null) throw new Error('no run'); return game.state; }, sheet: screen.getByRole('dialog', { name: 'Market' }) };
}
const row = (name: string): string => screen.getByRole('rowheader', { name }).closest('tr')?.querySelector('td')?.textContent ?? '';
const tiles = (): readonly string[] => GOODS.filter((good) => screen.queryByTestId(`cook-${good}`) !== null);

it('says what the 300 g would bring, and what each good brings and when', async () => {
  const { run } = await weigh(); expect(row('Small and torn')).toBe('0.8 kg'); expect(screen.getByTestId('gives')).toHaveTextContent(dollars(givesUp(run()))); expect(tiles()).toEqual(['butter', 'honey', 'cheese']);
  for (const good of GOODS) { const tile = screen.getByTestId(`cook-${good}`); expect(tile).toBeEnabled(); expect(tile).toHaveAttribute('aria-pressed', 'false'); expect(tile).toHaveTextContent(`${WORDS[good].name}${dollars(KITCHEN.pays[good])} at the stand`); expect(tile.querySelector('img')?.src).toContain(`kitchen-${good}`); }
});
it('chooses by a tap and lets go by another, and nothing happens until the rest is sold', async () => {
  const { run, sheet } = await weigh(), before = structuredClone(run()), rows = within(sheet).getAllByRole('row').length, all = row('Sold for'); expect(screen.getByTestId('sell')).toHaveTextContent(/^Sell$/);
  tap('cook-cheese'); expect(screen.getByTestId('cook-cheese')).toHaveAttribute('aria-pressed', 'true'); expect(screen.getByTestId('sell')).toHaveTextContent('Sell the rest'); expect(row('Sold for')).not.toBe(all); expect(row('Sold for')).toBe(dollars(saleOf(run(), 'cheese').money - saleOf(run(), 'cheese').lost)); expect(within(sheet).getAllByRole('row')).toHaveLength(rows);
  tap('cook-butter'); expect(screen.getByTestId('cook-cheese')).toHaveAttribute('aria-pressed', 'false'); tap('cook-butter'); expect(row('Sold for')).toBe(all); expect(screen.getByTestId('sell')).toHaveTextContent(/^Sell$/); expect(run()).toStrictEqual(before);
  // Whoever goes away without selling has chosen nothing.
  tap('cook-butter'); tap('keep'); expect(run()).toStrictEqual(before);
});
it.each([null, ...GOODS])('sells what it shows, with %s', async (good) => {
  const { run } = await weigh(), twin = structuredClone(run()); if (good !== null) tap(`cook-${good}`);
  const shown = ['Sold for', 'Washing, grading, freight'].reduce((sum, name) => sum + (row(name).startsWith('−') ? -1 : 1) * Number(row(name).replace(/\D/g, '')), 0), { cash } = run(); tap('sell'); apply(twin, good === null ? { type: 'sell' } : { type: 'sell', cook: good });
  expect(run().cash - cash).toBe(shown); expect(run().farm).toEqual(twin.farm); expect(run().farm.batch?.what ?? null).toBe(good); expect(screen.queryByRole('dialog', { name: 'Market' })).toBeNull();
});
it('keeps every row where it is when all that the broker had goes to the kitchen', async () => {
  const { sheet } = await weigh({ black: 0.3, small: 0.3 }), rows = within(sheet).getAllByRole('row').length; tap('cook-butter'); expect(within(sheet).getAllByRole('row')).toHaveLength(rows); expect([row('To the broker'), row('Sold for'), row('Washing, grading, freight')]).toEqual(['None', '$0', '$0']);
});
it.each<readonly [string, Partial<Crop>, (run: GameState) => void, string]>([
  ['with less than 300 g, and never says that it looks like 300', { small: 0.29 }, () => undefined, '0.2 kg'], ['in the last winter', {}, (run) => { const last = lastSeasonOf('gisborne'), years = run.years.at(-1); while (run.season < last) { run.season += 4; if (years !== undefined) run.years.push({ ...years, year: Math.floor(run.season / 4) }); } }, '0.8 kg'],
])('has no tiles %s', async (_, crop, set, shown) => { await weigh(crop, set); expect(tiles()).toEqual([]); expect(screen.queryByTestId('gives')).toBeNull(); expect(screen.queryByTestId('promised')).toBeNull(); expect(row('Small and torn')).toBe(shown); });
it('has not even the row for a basket from an older save', async () => { await weigh({ small: 0 }); expect(tiles()).toEqual([]); expect(screen.queryByRole('rowheader', { name: 'Small and torn' })).toBeNull(); });
it('has a line in place of the tiles when all of it is promised', async () => { await weigh({}, (run) => { run.signed = 3; }); expect(tiles()).toEqual([]); expect(screen.getByTestId('promised')).toBeVisible(); });
it.each([[4, 'you have four'], [9, 'you have nine'], [0, 'you have none']] as const)('greys the honey out with %i jars, and has none without hives', async (jars, says) => {
  await weigh({}, (run) => { run.farm.jars = jars; }); expect(screen.getByTestId('cook-honey')).toBeDisabled(); expect(screen.getByTestId('cook-honey')).toHaveTextContent(says); cleanup();
  await weigh({}, (run) => { run.farm.jars = jars; run.farm.places[0] = null; run.farm.boxes = 0; }); expect(tiles()).toEqual(['butter', 'cheese']);
});
it('books a batch under the name that the shelf has for it', () => {
  for (const good of GOODS) { const run = reach((s) => s.phase === 'work' && s.season % 4 === 0 && s.season > 4); run.farm.batch = { what: good, ready: run.season }; run.wild.visit = null; apply(run, { type: 'end' }); expect(run.news.find(({ what }) => what === WORDS[good].book)?.amount).toBe(KITCHEN.pays[good]); }
});
it('has what waits on the shelf of the stand', async () => {
  const { game, run } = await weigh({}, (state) => { state.farm.jars = 10; Object.assign(state.wild, { photos: {} }); }); tap('cook-honey'); tap('sell'); while (run().phase === 'event') act(() => { game.do(run().event?.step === 'ask' ? { type: 'answer', choice: 1 } : run().event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); });
  expect(run().phase).toBe('work'); act(() => { game.openFarm('all'); }); expect(screen.getByTestId('goods')).toHaveTextContent(/^Truffle honey, sold as spring ends\.$/);
});
