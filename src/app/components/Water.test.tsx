import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WATER } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply, fits } from '@game/step';
import { offerPrice, reachOf } from '@game/water';
import { newProfile, withRun } from '@progress/profile';
import { stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { chance, dollars, drinkOf, whyNot } from '../words';
import { Play } from './Play';

beforeEach(stubMedia);
afterEach(cleanup);

/** An orchard in North Canterbury with trees on the first so many blocks, taken to a season. */
function dryLand(planted: number, change: (state: GameState) => void = () => undefined, seed = 5): GameState {
  const state = newGame(seed, undefined, 'canterbury');
  apply(state, { type: 'job', job: 'plant', blocks: state.blocks.filter((block) => fits(state, 'plant', block)).slice(0, planted).map(({ id }) => id), tree: 'hazel', stock: 'certified' });
  change(state);
  return state;
}
/** The game with that run on the screen. A place that is closed is in no save, so the run is put there by hand. */
function open(state: GameState): Game {
  const game = new Game({ read: () => JSON.stringify(withRun(newProfile(), newGame(1))), write: () => true });
  game.state = state; game.screen = 'play';
  const view = render(<Play game={game} state={state} />);
  game.watch(() => { view.rerender(<Play game={game} state={state} />); });
  return game;
}
const tap = (id: string): void => { fireEvent.click(screen.getByTestId(id)); }, farm = (): void => { fireEvent.click(screen.getByRole('button', { name: /^Farm/ })); };
const text = (id: string): string => screen.getByTestId(id).textContent;
const summer = (state: GameState): void => { state.season = 1; state.labour = 5; };

describe('spring', () => {
  it('tells the outlook with its odds, and marks the tab while water is for sale', () => {
    const state = dryLand(8, ({ water }) => { if (water !== null) water.outlook = 2; }); open(state);
    expect(text('forecast')).toBe('Dry summer: likely'); expect(screen.getByRole('button', { name: 'Farm, water is for sale' })).toBeTruthy();
    farm(); tap('water'); expect(text('outlook')).toBe('Dry summer: likely, 3 in 4');
  });
  it('says each price before it is paid, and takes exactly that for an offer that wins', () => {
    const state = dryLand(8), before = state.cash, { water } = state; open(state); farm(); tap('water');
    if (water === null) throw new Error('No water here');
    tap('lots-2'); tap('offer-2');
    const price = 2 * offerPrice(water, 2);
    expect(text('bid')).toBe(`Offer ${dollars(price)}10 blocks`); expect(text('offer-2')).toBe(`High ${dollars(offerPrice(water, 2))}Always wins`); expect(text('offer-0')).toContain('Wins 1 in 4'); expect(text('offer-1')).toContain('Wins 2 in 3');
    tap('bid');
    expect(state.cash).toBe(before - price); expect(text('answer')).toBe('The water is yours. 2 lots, enough for 10 blocks.');
    expect(screen.queryByTestId('bid')).toBeNull(); expect(screen.queryByRole('button', { name: 'Farm, water is for sale' })).toBeNull();
  });
  it('takes nothing for an offer that loses, and says what is left to do', () => {
    // Which way it goes hangs on the seed alone, so one is looked for that loses.
    for (let seed = 1; seed < 60; seed += 1) {
      const state = dryLand(8, undefined, seed), before = state.cash; open(state); farm(); tap('water'); tap('offer-0'); tap('bid');
      if (state.water?.bid?.won === false) { expect(state.cash).toBe(before); expect(text('answer')).toContain(dollars(WATER.tanker.cost)); return; }
      cleanup();
    }
    throw new Error('Every low offer won');
  });
  it('counts fewer blocks to a lot while the river is low, and says why', () => {
    const state = dryLand(8, ({ water }) => { if (water !== null) water.dry = 1; }); open(state); farm(); tap('water');
    expect(text('lots-3')).toBe(`3 lots${3 * WATER.low.lot} blocks`); expect(document.querySelector('.water')?.textContent).toContain('The river is low');
  });
  it('makes no offer that cannot be paid', () => {
    const state = dryLand(2, (one) => { one.cash = 100; }); open(state); farm(); tap('water');
    expect(screen.getByTestId<HTMLButtonElement>('bid').disabled).toBe(true); expect(text('bid')).toContain('You have $100'); expect(screen.getByTestId<HTMLButtonElement>('pond').disabled).toBe(true);
  });
  it('digs a pond for what it says', () => {
    const state = dryLand(2), { cash, labour } = state; open(state); farm(); tap('water'); expect(text('pond')).toBe(`Dig a pond${dollars(WATER.pond.cost)}, 1 labour`); tap('pond');
    expect([state.cash, state.labour, state.water?.pond]).toEqual([cash - WATER.pond.cost, labour - 1, true]);
  });
});
describe('summer', () => {
  it('counts the blocks with water, with straw and with neither, and brings a tanker for what it says', () => {
    const state = dryLand(8, (one) => { summer(one); if (one.water !== null) one.water.bid = { lots: 1, offer: 0, won: false }; }), before = state.cash; open(state); farm(); tap('water');
    const counts = (): string[] => [...document.querySelectorAll('.drinks dd')].map(({ textContent }) => textContent);
    expect(counts()).toEqual(['0 blocks', '0 blocks', '8 blocks']);
    expect(text('tanker')).toBe(`Call a tanker${dollars(WATER.tanker.cost)}, ${WATER.tanker.blocks} blocks`); tap('tanker');
    expect(state.cash).toBe(before - WATER.tanker.cost); expect(counts()).toEqual(['3 blocks', '0 blocks', '5 blocks']); expect(screen.queryByTestId('tanker')).toBeNull();
  });
  it('has no tanker for whoever made no offer, and that was said in spring', () => {
    open(dryLand(8)); farm(); tap('water'); expect(document.querySelector('.water')?.textContent).toContain(`If it loses: a tanker in summer, ${dollars(WATER.tanker.cost)} for ${WATER.tanker.blocks} blocks.`); cleanup();
    open(dryLand(8, summer)); farm(); tap('water'); expect(screen.queryByTestId('tanker')).toBeNull();
  });
  it.each([[true, 'The pond is full: 10 blocks.'], [false, 'The pond is empty.']] as const)('says in words whether the pond is full, in spring and in summer: %s', (full, says) => {
    for (const season of [0, 1]) { open(dryLand(8, (one) => { one.season = season; if (one.water !== null) { one.water.pond = true; one.water.full = full; } })); farm(); tap('water'); expect(document.querySelector('.water')?.textContent).toContain(says); expect(screen.queryByTestId('pond')).toBeNull(); cleanup(); }
  });
  it('spreads straw by the block like any other job, and not where water comes', () => {
    const state = dryLand(8, (one) => { summer(one); if (one.water !== null) one.water.watered = [one.blocks.findIndex(({ tree }) => tree !== null)]; }), before = state.cash, game = open(state);
    tap('job-straw'); expect(game.held?.job).toBe('straw'); expect(game.openBlocks).toHaveLength(7);
    const wet = state.water?.watered[0] ?? 0; game.tapBlock(wet); expect(game.refused).toBe('The pipes bring water here');
    game.markAll(); expect(game.bill()).toEqual({ labour: 2, cash: 140 }); game.doHeld();
    expect([state.cash, state.labour, state.water?.straw.length]).toEqual([before - 140, 3, 7]);
  });
  it('gives nothing away of the sky before the summer is over', () => {
    const seen = new Set<string>();
    for (const sky of ['dry', 'fair', 'wet'] as const) { const state = dryLand(8, (one) => { summer(one); one.sky = sky; }); open(state); farm(); tap('water'); seen.add(document.body.innerHTML); cleanup(); }
    expect(seen.size).toBe(1);
  });
});
describe('a block', () => {
  it('says what it has, and what it went without', () => {
    const state = dryLand(4, summer), [a, b, c] = state.blocks.filter(({ tree }) => tree !== null), { water } = state;
    if (a === undefined || b === undefined || c === undefined || water === null) throw new Error('Too few');
    water.watered = [a.id]; water.straw = [b.id];
    expect([a, b, c].map((one) => drinkOf(state, one))).toEqual(['From the pipes', 'Straw', 'None, and no straw']);
    expect(whyNot(state, 'straw', b)).toBe('Straw lies here already');
    state.season = 2; b.thirsty = c.thirsty = true; water.summers = [{ year: 0, outlook: 1, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: true, watered: 1, straw: 1, thirsty: 2 }];
    expect([a, b, c].map((one) => drinkOf(state, one))).toEqual(['Had water last summer', 'Dry last summer, under straw', 'Dry last summer']);
    // By the next spring that is over.
    state.season = 4; expect(drinkOf(state, c)).toBe('');
  });
});
it('counts the good winters in the header, and not the best one', () => {
  const state = dryLand(2), year = state.years[0]; if (year === undefined) throw new Error('No year');
  state.bestKg = 45; state.years = [{ ...year, kg: 45 }, { ...year, year: 1, kg: 29.9 }]; open(state);
  expect(document.querySelector('.aim')?.textContent).toContain('30 kg winters 1 of 2');
});
it('offers no lime where the ground needs none, and leaves the other places as they were', () => {
  open(dryLand(2)); expect(screen.queryByTestId('job-lime')).toBeNull(); expect(screen.queryByTestId('job-straw')).toBeNull(); cleanup();
  open(newGame(1)); expect(screen.getByTestId('job-lime')).toBeTruthy(); farm(); expect(text('water')).toContain('Irrigation');
});
it('puts odds as somebody would say them', () => { expect([0.1, 0.4, 0.75, 0.25, 2 / 3, 1].map(chance)).toEqual(['1 in 10', '4 in 10', '3 in 4', '1 in 4', '2 in 3', 'always']); });
it('says how many blocks the water is enough for', () => { const { water } = dryLand(1); if (water === null) throw new Error('No water here'); water.lots = 2; water.full = true; expect(reachOf(water)).toBe(20); });
