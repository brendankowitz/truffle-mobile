/** The screens of an orchard that flies its truffle out and stands beside a forest. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fill, flownBy, keptOf, takesOf } from '@game/box';
import { PLACES, yearOf } from '@game/content';
import { cropOf } from '@game/ground';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply, canHunt } from '@game/step';
import { KEY } from '@progress/profile';
import { FLOWN } from '../../story/flown';
import * as WORDS from '../../story/manjimup';
import { adviceFor } from '../advice';
import { App } from '../App';
import { orchard, reach, StageStub, stubMedia, store } from '../drive.testkit';
import { Game } from '../Game';
import { dollars, filled, huntWhen, kilos, onBox, starSoFar } from '../words';
import { AfterWinter, scorchedWords } from './Flown';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { vi.restoreAllMocks(); });
const wait = (): void => { clock += 500; }, tap = (testid: string): void => { fireEvent.click(screen.getByTestId(testid)); wait(); };
const south = (wanted: (state: GameState) => boolean): GameState => reach(wanted, 120, 'manjimup');
async function at(run: GameState): Promise<{ game: Game; state: GameState }> {
  const game = new Game(store({ run })); render(<App game={game} />);
  fireEvent.click(await screen.findByTestId('continue')); wait();
  return { game, state: game.state as GameState };
}
const flights = ({ box }: GameState): number => (box?.winters ?? []).reduce((all, one) => all + one.flights, 0), asked = (s: GameState): boolean => s.phase === 'box' && (s.box?.kg ?? 0) > 1;
/** As if a fire had come in that year. */
function after({ danger }: GameState, near: number, ready: boolean, year: number): void { if (danger !== null) Object.assign(danger, { outlook: null, ready, struck: { year, outlook: 1, ready, near, blocks: Array.from({ length: Math.min(near, ready ? 3 : 10) }, (_, id) => id) } }); }
const sheet = (): HTMLElement => screen.getByRole('dialog');

it('names on both buttons of the box what the rules then do', async () => {
  const run = south((s) => asked(s) && takesOf(s, true).arrives > 0 && flights(s) > 0), { state } = await at(run), { arrives } = takesOf(state, true), cash = state.cash, kept = keptOf(state);
  expect(sheet()).toHaveTextContent(filled(WORDS.BOX.fill.does, { kg: kilos(kept) })); expect(screen.getByTestId('send')).toHaveTextContent(filled(WORDS.BOX.send.does, { money: dollars(arrives) }));
  // Whoever has sent one before is told how it works no more.
  expect(sheet()).not.toHaveTextContent('Ripe truffle goes into the box');
  tap('send');
  expect(state.cash - cash).toBe(arrives); expect(screen.queryByRole('dialog')).toBeNull(); expect(screen.getAllByText(filled(WORDS.BOX.goal, { kg: kilos(flownBy(state)) }))[0]).toBeVisible();
});
it.each([['the quarter', { lifeline: 'share' }, {}], ['the co-op', { lifeline: 'coop' }, {}], ['the tenth', {}, { tenth: true }], ['the quarter and a promise', { lifeline: 'share', signed: 10 }, { served: 8.4 }]] as const)('asks with the sum that the books then take, also with %s', async (_, more, inside) => {
  const run = south((s) => asked(s) && takesOf(s, true).arrives > 2_000 && flights(s) > 0); Object.assign(run, more); Object.assign(run.box ?? {}, inside);
  const { state } = await at(run), { cash } = state, told = /\$([\d,]+)/.exec(screen.getByTestId('send').textContent)?.[1]?.replaceAll(',', ''); tap('send'); expect(state.cash - cash).toBe(Number(told));
});
it('says that a flight costs more than the box brings, and keeps the box where it is filled on', async () => {
  const { state } = await at(south((s) => s.phase === 'box' && takesOf(s, true).arrives < 0)), { arrives } = takesOf(state, true), kg = state.box?.kg;
  expect(screen.getByTestId('send')).toHaveTextContent(filled(WORDS.BOX.send.loses, { money: dollars(-arrives) }));
  const { cash } = state; tap('fill');
  expect(state.phase).toBe('work'); expect(state.cash).toBe(cash); expect(state.box?.kg).toBe(kg); expect(screen.queryByRole('dialog')).toBeNull();
});
it('explains the box before the first choice, and lets the banker speak after the first flight only', async () => {
  const { state } = await at(south((s) => s.phase === 'box' && flights(s) === 0 && (s.box?.winters.every(({ home, lost }) => home + lost === 0) ?? false)));
  expect(sheet()).toHaveTextContent(filled(WORDS.BOX.first, { flight: '$1,000' })); tap('send');
  expect(flights(state)).toBe(1); expect(sheet()).toHaveTextContent('A thousand dollars, for a box I could carry.'); tap('goon'); expect(screen.queryByRole('dialog')).toBeNull();
});
it('says why a box went by itself, and whether it flew', async () => {
  // Raking with the last labour: nobody is asked, as there is no other morning.
  const ready = (s: GameState): boolean => s.phase === 'work' && s.labour === 1 && (s.box?.kg ?? 0) > 1 && s.season % 4 === 3 && !s.sold && s.blocks.some((block) => block.tree !== null && block.barren === 0 && !s.hunted.includes(block.id));
  const run = south(ready), block = run.blocks.find(({ id, tree, barren }) => tree !== null && barren === 0 && !run.hunted.includes(id))?.id ?? 0, { game, state } = await at(run);
  act(() => { game.do({ type: 'harvest', way: 'rake', block }); }); wait();
  const gone = state.box?.gone; expect(gone?.why).not.toBe('sent');
  const told = screen.getByTestId('gone'); expect(told).toHaveTextContent(gone?.why === 'goal' ? WORDS.BOX.alone.goal : WORDS.BOX.alone[gone?.why as 'labour']); expect(told).toHaveTextContent(gone?.flew === true ? 'have flown' : 'not worth a flight');
});
const waiting = (s: GameState): boolean => s.phase === 'work' && s.season % 4 === 3 && (s.box?.kg ?? 0) > 0 && s.labour > 1 && s.blocks.some((block) => canHunt(s, block));
it('can end the harvest wherever something waits in the box, also where nothing lies beside it', async () => {
  const { game, state } = await at(south((s) => waiting(s) && s.crop !== null && s.crop.over + s.crop.unripe + s.crop.rival === 0)), kennel = (): void => { fireEvent.click(screen.getByRole('button', { name: /^Kennel/ })); wait(); };
  kennel(); expect(screen.getByTestId('market')).toHaveTextContent(FLOWN.end.name); act(() => { game.look('rake'); }); expect(screen.getByTestId('market')).toBeVisible();
  // The labour can go elsewhere, and then the box still waits.
  Object.assign(state, { labour: 1 }); act(() => { game.do({ type: 'work', what: 'offFarm' }); }); kennel(); expect(state.labour).toBe(0); expect(state.box?.kg).toBeGreaterThan(0); expect(screen.getByRole('main')).toHaveTextContent(FLOWN.end.hint); expect(screen.getByTestId('end')).toBeVisible();
  tap('end'); expect(screen.getByTestId('end')).toHaveTextContent('Sell and end?'); tap('market'); tap('sell'); expect(state.box?.kg).toBe(0); expect(screen.queryByTestId('market')).toBeNull();
});
it('says of a harvest that is ended by hand that it is over, and not that the winter is', async () => {
  const { game, state } = await at(south(waiting)); act(() => { game.weigh(true); }); wait(); tap('sell');
  expect([state.phase, state.season % 4, state.labour > 0, state.box?.gone?.why]).toEqual(['work', 3, true, 'ended']); expect(screen.getByTestId('gone')).toHaveTextContent('The harvest is over.'); expect(sheet()).not.toHaveTextContent('winter is over');
});
it.each([['the box that has flown', 'gone', (s: GameState): boolean => s.phase === 'box' && flights(s) === 0, 'send'], ['the strip', 'strip', (s: GameState): boolean => s.phase === 'work' && s.danger?.outlook === 2 && !s.danger.ready && s.season % 4 === 0, 'job-strip']] as const)('leaves nothing covered in the next orchard when another window saves over %s', async (_, shown, wanted, press) => {
  const kept = store({ run: south(wanted) }), game = new Game(kept); render(<App game={game} />); fireEvent.click(await screen.findByTestId('continue')); wait(); tap(press); expect(screen.getByTestId(shown)).toBeVisible();
  kept.text = store({ run: reach((s) => s.phase === 'work' && s.season === 12) }).text; act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); }); expect([game.screen, game.boxGone, game.strip]).toEqual(['title', false, false]); wait();
  fireEvent.click(await screen.findByTestId('continue')); wait(); expect(game.state?.place).toBe('gisborne'); expect(document.querySelector('.head')).not.toHaveAttribute('inert'); expect(screen.queryByTestId(shown)).toBeNull();
});
it('stays with the harvest while it asks: in the Kennel after a reload, and with the pictures of the hunt', async () => {
  const run = south((s) => asked(s) && s.labour > 0), kept = store({ run }), game = new Game(kept); render(<App game={game} />); fireEvent.click(await screen.findByTestId('continue')); wait();
  const { freeHunt } = StageStub.last; freeHunt.mockClear(); act(() => { game.sound('tap'); game.write('x'); }); tap('fill'); expect(freeHunt).not.toHaveBeenCalled(); expect([game.state?.phase, game.tab]).toEqual(['work', 'kennel']);
});
it('takes a harvest to its end only when asked twice', async () => {
  const { game, state } = await at(south((s) => s.phase === 'work' && s.crop !== null && (s.box?.kg ?? 0) > 0 && s.labour > 0)), { cash } = state;
  act(() => { game.weigh(true); }); wait(); expect(sheet()).toHaveAccessibleName(FLOWN.end.name); tap('keep'); expect(state.cash).toBe(cash); expect(state.crop).not.toBeNull();
  act(() => { game.weigh(true); }); wait(); tap('sell'); expect(state.sold).toBe(true); expect(state.box?.kg).toBe(0);
});
it.each([
  ['a promise that no box has met', { signed: 5 }, { kg: 1.2, rate: 1 }], ['an empty box', { signed: 5 }, { kg: 0 }], ['a promise met in part', { signed: 5 }, { kg: 3, served: 1.3 }], ['a promise met by this box', { signed: 5 }, { kg: 6 }], ['no promise', { signed: 0 }, { kg: 4 }], ['next to nothing', { signed: 0 }, { kg: 0.1 }],
  ['a quarter that was sold', { signed: 10, lifeline: 'share' }, { kg: 3.3 }], ['the co-op', { signed: 10, lifeline: 'coop' }, { kg: 3.3 }], ['the tenth that was sold', { signed: 10 }, { kg: 3.3, tenth: true }],
] as const)('names before the end of a harvest all that the books then take, with %s', async (_, more, inside) => {
  const run = south((s) => s.phase === 'work' && s.crop !== null && s.crop.over > 0 && s.labour > 0); Object.assign(run, more); if (run.box !== null) Object.assign(run.box, { served: 0, rate: 1, grade: 1, tenth: false }, inside);
  const { game, state } = await at(run), { cash } = state, sumOf = (testid: string, minus: RegExp): number => { const text = screen.queryByTestId(testid)?.textContent ?? ''; return Number(/\$([\d,]+)/.exec(text)?.[1]?.replaceAll(',', '') ?? 0) * (minus.test(text) ? -1 : 1); };
  act(() => { game.weigh(true); }); wait();
  const told = sumOf('last', /costs you \$[\d,]+\. It counts/) + sumOf('beside', /costs/) + sumOf('short', /costs/), due = more.signed > ('served' in inside ? inside.served : 0) + inside.kg; expect(screen.queryByTestId('short') !== null).toBe(due);
  tap('sell'); expect(state.cash - cash).toBe(told);
});
it('says that a box flies only for the promise, where home would bring more', async () => {
  const run = south((s) => s.phase === 'work' && s.crop !== null && s.labour > 0); run.signed = 5; if (run.box !== null) Object.assign(run.box, { kg: 1.2, served: 0, rate: 0.9, grade: 1, tenth: false });
  const { game } = await at(run); act(() => { game.weigh(true); }); wait(); expect(screen.getByTestId('last')).toHaveTextContent('Sold at home, the broken promise would cost you $');
});
it('gives the same weight in the header and on the page of the evening', async () => {
  for (const kg of [1.36, 1.34, 9.96, 12.4]) { const run = south((s) => s.phase === 'evening' && s.season % 4 === 3 && s.box?.winters.length === 1); Object.assign(run.box?.winters[0] ?? {}, { flown: kg }); await at(run); expect(screen.getByTestId('winter')).toHaveTextContent(`Flown ${kilos(kg)} kg.`); expect(screen.getAllByTestId('flown').at(-1)).toHaveTextContent(`${kilos(kg)} of 100 kg flown`); cleanup(); }
});
it('tells after a winter where all of it went, and the parts make up the whole', async () => {
  await at(south((s) => s.phase === 'evening' && s.season % 4 === 3 && (s.box?.winters.at(-1)?.flights ?? 0) > 0 && (s.box?.winters.at(-1)?.lost ?? 0) > 0.1));
  const text = screen.getByTestId('winter').textContent, numbers = [...text.matchAll(/([\d.]+) kg/g)].map(([, kg]) => Number(kg)), [dug = 0, ...parts] = numbers.slice(-(text.split(/(?<=kg)\./).length - 1));
  expect(parts.length).toBeGreaterThan(1); expect(parts.reduce((all, kg) => all + kg, 0)).toBeCloseTo(dug, 6);
});
/** From an autumn to the evening of the winter after it, without a morning. */
function idle(run: GameState, kg: number, clear = false): GameState {
  if (kg > 0) apply(run, { type: 'sign', kg }); expect(run.signed).toBe(kg); apply(run, { type: 'end' }); apply(run, { type: 'card', pick: 0 });
  for (let i = 0; i < 9 && run.phase === 'event'; i += 1) apply(run, run.event?.step === 'ask' ? { type: 'answer', choice: i % 3 } : run.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
  if (clear) { run.cash = 9_000; run.labour = 6; apply(run, { type: 'job', job: 'clear', blocks: run.blocks.filter(({ tree }) => tree !== null).map(({ id }) => id) }); }
  expect([run.phase, run.season % 4, run.hunted.length]).toEqual(['work', 3, 0]); apply(run, { type: 'end' }); expect(run.phase).toBe('evening'); return run;
}
const before = { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 30, wins: 1 }, canterbury: { bestKg: 40, wins: 1 } };
it('says on the card of the place what flew in the best winter, and reads that star from it', async () => {
  const { full } = PLACES.manjimup.stars;
  for (const kg of [full, full - 0.1]) {
    const game = new Game(store({ place: 'manjimup', feats: { ...before, manjimup: { bestKg: kg, wins: 1 } } })); render(<App game={game} />); const card = await screen.findByTestId('place-manjimup');
    expect(card).toHaveTextContent(`Best winter, flown, ${kilos(kg)} kg. 1 win`); expect(screen.getByTestId('place-gisborne')).toHaveTextContent('Best winter 21 kg'); expect(game.profile.stars.manjimup).toEqual(kg === full ? ['full'] : undefined); cleanup();
  }
});
const autumn = (s: GameState): boolean => s.phase === 'work' && s.season === 22 && s.signed === 0, fined = ({ news }: GameState): number => -(news.find(({ what }) => what === 'Short on the contract')?.amount ?? 0);
it.each([['with fruit in the ground', 5, false, 'unharvested'], ['with nothing to dig', 5, true, 'barren'], ['and nothing promised', 0, false, null]] as const)('says after a winter without a morning that nothing flew, and what the promise cost, %s', async (_, kg, clear, tale) => {
  const { state } = await at(idle(south(autumn), kg, clear)), fine = fined(state); expect(state.box?.winters.at(-1)?.year).not.toBe(yearOf(state.season)); expect(state.tale.filter((id) => id === 'unharvested' || id === 'barren')).toEqual(tale === null ? [] : [tale]);
  expect(screen.getByTestId('winter')).toHaveTextContent(WORDS.AFTER.flights.none); expect(screen.getByTestId('winter')).not.toHaveTextContent('Dug'); expect(fine > 0).toBe(kg > 0);
  if (fine > 0) expect(screen.getByTestId('broken')).toHaveTextContent(filled(FLOWN.end.broken, { fine: dollars(fine) })); else expect(screen.queryByTestId('broken')).toBeNull();
});
it('says nothing of flights after a winter that had no fruit, unless a promise was broken in it', async () => {
  const early = (s: GameState): boolean => s.phase === 'work' && s.season === 2; for (const kg of [0, 5]) {
    const { state } = await at(idle(south(early), kg)); expect(state.ferris).toBeNull(); if (kg === 0) expect(screen.queryByTestId('winter')).toBeNull(); else { expect(screen.getByTestId('winter')).toHaveTextContent(WORDS.AFTER.flights.none); expect(screen.getByTestId('broken')).toBeVisible(); } cleanup();
  }
});
it('says nothing of flights on the evening of another season, nor where nothing is flown', async () => {
  await at(south((s) => s.phase === 'evening' && s.season === 22)); expect(screen.queryByTestId('winter')).toBeNull(); cleanup();
  await at(reach((s) => s.phase === 'evening' && s.season === 23)); expect(screen.queryByTestId('winter')).toBeNull();
});
it('tells on every evening of a winter how often something flew, and the fine to the dollar as it was booked', () => {
  const met = new Set<string>();
  for (let seed = 1; seed <= 12; seed += 1) for (const state of orchard(seed, 'manjimup')) {
    if (state.phase !== 'evening' || state.season % 4 !== 3) continue;
    render(<AfterWinter state={state} />); if (state.ferris === null && fined(state) === 0) { expect(screen.queryByTestId('winter')).toBeNull(); expect(state.box?.winters.at(-1)?.year).not.toBe(yearOf(state.season)); met.add('no fruit'); cleanup(); continue; }
    const own = state.box?.winters.find(({ year }) => year === yearOf(state.season)), flew = own?.flights ?? 0, fine = fined(state), { none, one, more } = WORDS.AFTER.flights;
    expect(screen.getByTestId('winter')).toHaveTextContent(filled(flew === 0 ? none : flew === 1 ? one : more, { count: flew, money: dollars(own?.money ?? 0) }));
    expect(screen.queryByTestId('broken')?.textContent ?? '').toBe(fine > 0 ? filled(FLOWN.end.broken, { fine: dollars(fine) }) : ''); met.add(`${own === undefined ? 'no morning' : flew === 0 ? 'no flight' : 'flown'}${fine > 0 ? ', fined' : ''}`); cleanup();
  }
  expect([...met].sort()).toEqual(expect.arrayContaining(['flown', 'flown, fined', 'no flight', 'no fruit']));
});
it('names the wrong truffle among what is sold beside the box, before and after', async () => {
  const run = south((s) => s.phase === 'work' && s.season % 4 === 3 && s.crop !== null && s.box !== null); Object.assign(run.crop ?? {}, { over: 0, unripe: 0, rival: 1.2 });
  const line = filled(WORDS.AFTER.beside, { kg: 1.2 }); expect(line).toContain('the wrong truffle'); const { game, state } = await at(run); act(() => { game.weigh(true); }); wait(); expect(screen.getByTestId('beside')).toHaveTextContent(line);
  tap('sell'); render(<AfterWinter state={state} />); expect(screen.getByTestId('winter')).toHaveTextContent(line);
});
it('gives the forecast from the third spring on, and a strip that is asked for twice', async () => {
  const { state } = await at(south((s) => s.phase === 'work' && s.danger?.outlook === 2 && !s.danger.ready && s.season % 4 === 0)), { cash, labour } = state;
  expect(screen.getByTestId('forest')).toHaveTextContent('Forest: fire weather. A fire this summer: 2 in 5.'); expect(screen.getByTestId('advice')).toHaveTextContent('I would clear the edge');
  tap('job-strip'); expect(state.cash).toBe(cash); tap('strip');
  expect(state.danger?.ready).toBe(true); expect(state.cash).toBe(cash - 1_000); expect(state.labour).toBe(labour - 1); expect(screen.getByTestId('job-strip')).toBeDisabled();
});
it('has nothing of a forest where none is near, nor before there is a forecast', async () => {
  await at(reach((s) => s.phase === 'work' && s.season === 12)); expect(screen.queryByTestId('forest')).toBeNull(); expect(screen.queryByTestId('job-strip')).toBeNull(); expect(screen.queryByTestId('flown')).toBeNull();
});
it('tells of the fire first, on a page without a joke, and only then of the season', async () => {
  const { state } = await at(south((s) => s.phase === 'evening' && s.danger?.struck?.year === yearOf(s.season) && s.season % 4 === 1 && !s.danger.struck.ready)), hit = state.danger?.struck?.blocks.length ?? 0;
  expect(sheet()).toHaveTextContent('Everybody is well, on two legs and on four.'); expect(sheet()).toHaveTextContent(filled(WORDS.FIRE.hit, { blocks: hit === 1 ? '1 block' : `${hit} blocks` })); expect(sheet()).toHaveTextContent('Repairs cost $8,000.'); expect(screen.queryByTestId('cards')).toBeNull();
  tap('goon'); expect(sheet()).toHaveTextContent(WORDS.TALE); expect(screen.getByTestId('card-0')).toBeVisible();
});
it.each([
  [0, false, WORDS.FIRE.bare, null], [0, true, WORDS.FIRE.bare, null], [1, false, 'It scorched 1 block on the side of the van.', null], [3, true, 'It scorched 3 blocks on the side of the van.', null],
  [4, true, 'It scorched 3 blocks on the side of the van.', 'The strip kept it from 1 more.'], [12, true, 'It scorched 3 blocks on the side of the van.', 'The strip kept it from 7 more.'], [12, false, 'It scorched 10 blocks on the side of the van.', null],
] as const)('says on the evening of a fire with %d blocks of trees near it, strip %s, only what is so', async (near, ready, told, kept) => {
  const run = south((s) => s.phase === 'evening' && s.season % 4 === 1 && yearOf(s.season) > 3); after(run, near, ready, yearOf(run.season)); await at(run);
  expect(sheet()).toHaveTextContent(told); if (kept === null) expect(sheet()).not.toHaveTextContent('The strip kept'); else expect(sheet()).toHaveTextContent(kept);
  if (near === 0) expect(sheet()).not.toHaveTextContent('A scorched block'); else expect(sheet()).toHaveTextContent(`${WORDS.FIRE.next} ${WORDS.FIRE.again}`);
});
it.each([[0, false, WORDS.KNEW.fire.few.none], [3, true, WORDS.KNEW.fire.few.strip], [4, true, 'There was a strip, and it saved 1 block.'], [4, false, 'There was no strip. One would have saved 1 block.'], [12, false, 'There was no strip. One would have saved 7 blocks.']] as const)('says the same at the end, with %d and strip %s', async (near, ready, told) => {
  const run = south((s) => s.phase === 'over' && s.ending !== 'won'); after(run, near, ready, 5); await at(run); tap('ground');
  const knew = screen.getByTestId('knew-fire'); expect(knew).toHaveTextContent('The forecast in spring was dry: 1 in 8.'); expect(knew).toHaveTextContent(told); if (ready) expect(knew).not.toHaveTextContent(WORDS.KNEW.fire.could); else expect(knew).toHaveTextContent(WORDS.KNEW.fire.could);
});
it('promises no winter after the last one, neither on the evening of the fire nor on a scorched block', async () => {
  const run = south((s) => s.phase === 'evening' && s.season === 9 * 4 + 1); after(run, 5, false, 9); await at(run); expect(sheet()).toHaveTextContent(WORDS.FIRE.next); expect(sheet()).not.toHaveTextContent('winter after');
  for (const tended of [true, false]) { expect(scorchedWords(run, { barren: 2, tended })).toEqual(['Scorched.', WORDS.SCORCHED.now]); expect(scorchedWords({ ...run, season: 33, danger: run.danger === null ? null : { ...run.danger, struck: { year: 8, outlook: 1, ready: false, near: 5, blocks: [] } } }, { barren: 2, tended })).toHaveLength(3); }
});
it('says nothing of a bare ring on a block that the fire has left with nothing, and says it again once it bears', async () => {
  const run = south((s) => s.phase === 'work' && s.season % 4 === 1 && s.season > 20 && s.danger?.struck != null && s.blocks.some(({ tree, barren }) => tree !== null && barren > 0)), { id } = run.blocks.find(({ tree, barren }) => tree !== null && barren > 0) ?? { id: -1 }; for (const block of run.blocks) block.brule = true;
  const { game, state } = await at(run), block = state.blocks[id]; if (block === undefined) throw new Error('no block'); const named = (): string => screen.getByTestId(`block-${String(id)}`).getAttribute('aria-label') ?? screen.getByTestId(`block-${String(id)}`).textContent;
  expect(named()).toContain('scorched'); expect(named()).not.toContain('bare ring'); act(() => { block.barren = 0; game.go('farm'); }); expect(named()).toContain('bare ring');
});
it('says on the evening what a broken promise cost, and why the last box flew', async () => {
  const run = south((s) => s.phase === 'work' && s.crop !== null && s.labour > 0 && (s.box?.winters.length ?? 0) > 1 && s.loan > 0); run.signed = 20; run.hunted = run.blocks.map(({ id }) => id);
  const { box } = run; if (box !== null) { Object.assign(box, { kg: 0.6, rate: 0.8, grade: 0.8, served: 20 }); const flown = flownBy(run); Object.assign(box.winters[0] ?? {}, { flown: (box.winters[0]?.flown ?? 0) + 99.4 - flown }); }
  const { game, state } = await at(run); if (state.box !== null) state.box.served = 19.4; state.signed = 20; const goal = structuredClone(state); act(() => { game.do({ type: 'end' }); }); wait();
  expect(state.box?.gone).toMatchObject({ flew: true, why: 'goal' }); expect(screen.getByTestId('winter')).toHaveTextContent(WORDS.BOX.alone.goal); expect(screen.queryByTestId('broken')).toBeNull(); cleanup();
  goal.signed = 25; if (goal.box !== null) goal.box.served = 0; const other = await at(goal); act(() => { other.game.do({ type: 'end' }); }); const fine = -(other.state.news.find(({ what }) => what === 'Short on the contract')?.amount ?? 0); expect(fine).toBeGreaterThan(0); expect(screen.getByTestId('broken')).toHaveTextContent(filled(FLOWN.end.broken, { fine: dollars(fine) }));
});
it('speaks of the box and of what flew, not of a basket', async () => {
  const run = south((s) => s.phase === 'work' && s.season % 4 === 3 && !s.sold && s.box !== null && s.box.winters.length === 1); run.hunted = run.blocks.map(({ id }) => id); expect(huntWhen(run).line).toBe('Nothing more to dig this winter. The box is empty.');
  Object.assign(run.box?.winters[0] ?? {}, { flown: 7.3 }); expect(starSoFar(run, 'full')).toBe('Best winter so far, flown, 7.3 kg'); Object.assign(run.box?.winters[0] ?? {}, { flown: 0 }); expect(starSoFar(run, 'full')).toBe('Nothing flown yet');
  const early = south((s) => s.phase === 'work' && s.season % 4 === 3 && s.labour > 1 && s.blocks.some((block) => canHunt(s, block) && cropOf(s, block).black > 0.2)), block = early.blocks.find((one) => canHunt(early, one) && cropOf(early, one).black > 0.2)?.id ?? 0; early.firstTruffle = null;
  const { game } = await at(early); act(() => { game.do({ type: 'harvest', way: 'rake', block }); }); expect(screen.getByTestId('first')).toHaveTextContent('Put it in the box');
});
it('says in the letter what is in hand and what of it is borrowed, as the books have it', async () => {
  const run = newGame(5, undefined, 'manjimup'); expect(WORDS.START).toContain(`${dollars(run.cash)} in hand`); expect(WORDS.START).toContain(`${dollars(run.loan)} is borrowed`);
  const { game } = await at(run); act(() => { game.letter = true; game.sound('tap'); game.write('x'); }); expect(screen.getByTestId('letter').closest('section, dialog, [role=dialog]')).toHaveTextContent(WORDS.START);
});
it('tells of a week in the box as the box has it, also where a tenth hangs on the rounding', async () => {
  const later = south(asked); if (later.box !== null) Object.assign(later.box, { kg: 1.06, was: 0 }); fill(later, 0, 0.8, 0); expect(later.box).toMatchObject({ was: 1.06, kg: 0.85 }); expect(onBox(1.06 * 0.8)).not.toBe(onBox(0.85));
  await at(later); expect(sheet()).toHaveTextContent(filled(WORDS.BOX.waited, { before: '1.1', after: onBox(0.85) })); expect(sheet()).toHaveTextContent(filled(WORDS.BOX.holds, { kg: onBox(0.85) }));
});
it('says of the chef’s card what it does where truffle is flown', async () => {
  const run = south((s) => s.phase === 'evening' && s.season % 4 !== 1); run.cards = ['chef', 'sleep']; await at(run); expect(screen.getByTestId('card-0')).toHaveTextContent('Every box you fly brings 5% more until winter is out'); expect(screen.getByTestId('card-0')).toHaveTextContent('A chef at the gate');
});
it('says on a scorched block what tending does, and says so on the list too', async () => {
  const { state } = await at(south((s) => s.phase === 'work' && s.season % 4 === 2 && s.danger?.struck?.year === yearOf(s.season) && s.blocks.some(({ barren, tended }) => barren > 0 && !tended))), burnt = state.blocks.find(({ barren, tended }) => barren > 0 && !tended)?.id ?? 0;
  expect(screen.getByTestId(`block-${burnt}`)).toHaveAccessibleName(/scorched/); tap(`block-${burnt}`);
  expect(screen.getByTestId('scorched')).toHaveTextContent(WORDS.SCORCHED.untended); expect(screen.getByTestId('scorched')).not.toHaveTextContent(WORDS.SCORCHED.tended);
});
it('speaks at the end of the box and of the fire, and of nothing that was not so', async () => {
  const { state } = await at(south((s) => s.phase === 'over' && s.danger?.struck != null && s.ending !== 'won')); tap('ground');
  const lost = state.box?.winters.reduce((all, one) => all + one.lost, 0) ?? 0; expect(screen.getByTestId('knew-box').textContent.includes(WORDS.KNEW.box.none)).toBe(lost === 0); expect(screen.getByTestId('knew-fire')).toHaveTextContent('The forecast in spring was');
});
it('fills in both sums of the man who buys waiting, under his own name', async () => {
  await at(south((s) => s.phase === 'event' && s.event?.id === 'ten' && s.event.step === 'ask'));
  expect(sheet()).toHaveTextContent('Sterling Vance'); expect(screen.getByTestId('choice-0')).toHaveTextContent('$8,000 now.'); expect(screen.getByTestId('choice-0')).toHaveTextContent('$13,000'); expect(sheet().textContent).not.toMatch(/[{}]/);
});
it('never says that the money has come back, or that the broker pays, where neither is so', () => {
  for (let seed = 1; seed <= 12; seed += 1) south((s) => { if (s.phase === 'work') { const { line, more } = adviceFor(s); expect(`${line} ${more}`).not.toMatch(/earned back|all come back|broker|[{}]/i); } return s.season === seed * 3; });
});
it('has neither a kind summer nor the sun over the summer of a fire, and has them where none came', async () => {
  const sky = (): string => document.querySelector<HTMLImageElement>('.sky')?.src ?? '', title = (): string | null => screen.getByRole('heading', { level: 2 }).textContent, run = south((s) => s.phase === 'evening' && s.season === 9 * 4 + 1); run.sky = 'fair';
  after(run, 5, false, 9); await at(run); tap('goon'); expect(title()).toBe(WORDS.FIRE.evening); expect(sky()).toContain('sky-summer-back'); cleanup();
  const calm = structuredClone(run); if (calm.danger !== null) calm.danger.struck = null; await at(calm); expect(title()).toBe('A kind summer'); expect(sky()).toContain('sky-summer'); expect(sky()).not.toContain('back');
});
