import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GROUND, lastSeasonOf, WATER } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState, Summer } from '@game/state';
import { apply, fits } from '@game/step';
import { closeWater, offerPrice, openSummer, reachOf } from '@game/water';
import { newProfile, withRun } from '@progress/profile';
import { stubMedia } from '../drive.testkit';
import { Game } from '../Game';
import { chance, dollars, drinkOf, whyNot } from '../words';
import { CAUSES } from '../../story/endings';
import { DRY_CAUSES, SWEET_TOP } from '../../story/water';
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
    expect(state.cash).toBe(before - price); expect(text('answer')).toBe('The water is yours. 2 lots, enough for 10 blocks. Opening the pipes takes 1 labour in summer.');
    expect(screen.queryByTestId('bid')).toBeNull(); expect(screen.queryByRole('button', { name: 'Farm, water is for sale' })).toBeNull();
  });
  // With an offer that won: eight blocks, or twenty with one lot or three. The words name both sums only where the pond makes a difference.
  it.each([[8, 1, 'takes 1 labour in summer.'], [20, 1, 'takes 1 labour in summer, 2 if the pond fills.'], [20, 3, 'takes 2 labour in summer.'], [20, 0, 'If the pond fills, opening the pipes takes 1 labour in summer.']] as const)('says what the pipes take, also if an empty pond fills before summer: %d blocks, %d lots', (planted, lots, words) => {
    const state = dryLand(planted, (now) => { for (const block of now.blocks.slice(0, planted)) if (block.tree === null) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0 }); if (now.water !== null) Object.assign(now.water, { pond: true, lots, bid: { lots: Math.max(1, lots), offer: 1, won: lots > 0 } }); }); open(state); farm(); tap('water');
    const said = text('answer'), sums = [...said.matchAll(/takes (\d)|, (\d) if/g)].map(([, a, b]) => Number(a ?? b)); expect(said).toContain(words);
    for (const sky of ['fair', 'wet'] as const) {
      const after = structuredClone(state); after.sky = sky; closeWater(after); after.season = 1; after.labour = 5; openSummer(after);
      expect(5 - after.labour, sky).toBe(sky === 'wet' ? sums.at(-1) : said.includes('If the pond') ? 0 : sums[0]);
    }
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
    open(dryLand(8)); farm(); tap('water'); expect(document.querySelector('.water')?.textContent).toContain(`Only if it loses can a tanker come: ${WATER.tanker.blocks} blocks, ${dollars(WATER.tanker.cost)}.`); cleanup();
    open(dryLand(8, summer)); farm(); tap('water'); expect(screen.queryByTestId('tanker')).toBeNull();
  });
  it.each([[true, ['The pond is full: 8 blocks for 1 labour.', 'The pond is feeding the pipes.']], [false, ['The pond is empty.', 'The pond is empty.']]] as const)('says in words whether the pond is full, in spring and in summer: %s', (full, says) => {
    for (const season of [0, 1]) { open(dryLand(8, (one) => { one.season = season; if (one.water !== null) { one.water.pond = true; one.water.full = full; } })); farm(); tap('water'); expect(document.querySelector('.water')?.textContent).toContain(says[season]); expect(document.querySelector('.water')?.textContent.includes('The pond is empty')).toBe(!full); expect(screen.queryByTestId('pond')).toBeNull(); cleanup(); }
  });
  it.each([[1, true, 'The river is low.'], [0, true, null], [1, false, 'The river is low: a lot waters less and costs more.']] as const)('says why a lot waters less where the river is low, with a full pond too (%i, %s)', (low, full, says) => {
    open(dryLand(8, (one) => { one.season = 4; if (one.water !== null) Object.assign(one.water, { dry: low, pond: true, full }); })); farm(); tap('water'); const words = document.querySelector('.water')?.textContent ?? '';
    if (says === null) expect(words).not.toContain('river'); else expect(words).toContain(says);
  });
  it('spreads straw by the block like any other job, and not where water comes', () => {
    const state = dryLand(8, (one) => { summer(one); if (one.water !== null) one.water.watered = [one.blocks.findIndex(({ tree }) => tree !== null)]; }), before = state.cash, game = open(state);
    tap('job-straw'); expect(game.held?.job).toBe('straw'); expect(game.openBlocks).toHaveLength(7);
    const wet = state.water?.watered[0] ?? 0; game.tapBlock(wet); expect(game.refused).toBe('This block has water');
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
    expect([a, b, c].map((one) => drinkOf(state, one))).toEqual(['Has water', 'Straw', 'None, and no straw']);
    expect(whyNot(state, 'straw', b)).toBe('Straw lies here already');
    state.season = 2; b.thirsty = c.thirsty = true; water.summers = [{ year: 0, outlook: 1, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: true, watered: 1, straw: 1, thirsty: 2 }];
    expect([a, b, c].map((one) => drinkOf(state, one))).toEqual(['Had water last summer', 'Dry, under straw', 'Dry last summer']);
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

describe('the evening of a summer', () => {
  /** After a summer with a lot of water that was paid for, and straw on two blocks. */
  const after = (planted: number, sky: GameState['sky'], change: (state: GameState) => void = () => undefined): string => {
    const state = dryLand(planted, (one) => {
      summer(one); one.sky = sky; one.phase = 'evening'; const { water } = one, on = one.blocks.filter(({ tree }) => tree !== null); if (water === null) throw new Error('No water here');
      Object.assign(water, { outlook: 2, dry: 1, bid: { lots: 1, offer: 1, won: true }, lots: 1, watered: on.slice(0, 3).map(({ id }) => id), straw: on.slice(3, 5).map(({ id }) => id) });
      change(one);
      for (const block of on) block.thirsty = sky === 'dry' && !water.watered.includes(block.id);
      closeWater(one); one.tale = sky === 'dry' ? ['thirst'] : [];
    });
    open(state); return screen.getByRole('dialog').textContent;
  };
  const paid = dollars(offerPrice({ outlook: 2, dry: 1 }, 1));
  it('says who was dry, and what the water had cost', () => {
    const says = after(8, 'dry'); expect(says).toContain('Dry. 3 blocks had water, 2 had straw, 3 had neither. Without water some roots die, and any crop is smaller this winter.'); expect(says).toContain(`You paid ${paid} for the water in spring.`);
    expect(says).not.toContain('The trees went thirsty');
  });
  it('leaves out who there was none of', () => {
    expect(after(3, 'dry')).toMatch(/Dry\. 3 blocks had water\.You paid/); cleanup();
    expect(after(8, 'dry', ({ water }) => { if (water !== null) { water.watered = []; water.straw = []; } })).toContain('Dry. None of your 8 blocks had water or straw. Without');
  });
  it('says so when the water was not needed, and what it had cost all the same', () => { const says = after(8, 'fair'); expect(says).toContain('Not a dry summer. No block went thirsty.'); expect(says).toContain(`You paid ${paid}`); });
  it.each([['lost', { lots: 1, offer: 1, won: false } as const], ['never made', null]])('speaks of no money for an offer that was %s', (_, bid) => { expect(after(8, 'dry', ({ water }) => { if (water !== null) water.bid = bid; })).not.toContain('You paid'); });
  it('counts a lot that went next door, as it was paid for', () => { expect(after(8, 'dry', ({ water }) => { if (water !== null) { water.lots = 0; water.watered = []; } })).toContain(`You paid ${paid}`); });
  it('has nothing to say of bare land, and only of a summer', () => {
    expect(after(0, 'dry')).not.toContain('Dry.'); cleanup();
    const state = dryLand(8, (one) => { one.season = 2; one.phase = 'evening'; if (one.water !== null) one.water.summers = [{ year: 0, outlook: 1, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: true, watered: 0, straw: 0, thirsty: 8 }]; }); open(state);
    expect(screen.queryByTestId('summer')).toBeNull();
  });
});
it('marks the winters that count in the ledger, and says how many there were', () => {
  const state = dryLand(2), year = state.years[0]; if (year === undefined) throw new Error('No year');
  state.years = [{ ...year, kg: 30 }, { ...year, year: 1, kg: 29.9 }, { ...year, year: 2, kg: 41 }]; open(state); tap('cash');
  expect([...document.querySelectorAll('.years tbody tr')].map((row) => row.querySelector('i') !== null)).toEqual([true, false, true]); expect(text('winters')).toBe('2 of 2 winters of 30 kg or more.'); cleanup();
  const bay = newGame(1); bay.years = bay.years.map((one) => ({ ...one, kg: 50 })); open(bay); tap('cash'); expect(screen.queryByTestId('winters')).toBeNull(); expect(document.querySelector('.years i')).toBeNull();
});
describe('what the ground knew', () => {
  const SUMMER = { year: 1, outlook: 1, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: true, watered: 0, straw: 0, thirsty: 8 } as const;
  const over = (change: Partial<GameState['blocks'][number]>, summers: readonly Summer[] = []): string => { const state = dryLand(1, (one) => { one.season = 43; one.phase = 'over'; one.ending = 'short'; for (const block of one.blocks) if (block.tree !== null) Object.assign(block, { planted: 0, given: 1, roots: 80, rival: 0, mating: 50, ph: 7.8, ...change }); if (one.water !== null) one.water.summers = [...summers]; }); open(state); tap('ground'); return screen.getByRole('dialog').textContent; };
  it('says that the orchard is still partly the bank’s only while it is', () => {
    const ends = (loan: number, ending: 'short' | 'won', good = 1): string => { const state = dryLand(8, (one) => { one.phase = 'over'; one.ending = ending; one.loan = loan; one.owed = 500; one.years = Array.from({ length: good }, (_, at) => ({ year: at, kg: 30, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })); }); open(state); const says = document.querySelector('.sheet')?.textContent ?? ''; cleanup(); return says; };
    expect(ends(100, 'short')).toContain('still partly mine'); expect(ends(0, 'short')).toContain('You owe me nothing.'); expect(ends(0, 'short')).toContain('The loan is cleared, but the two good winters'); expect(ends(0, 'short')).not.toMatch(/partly mine|last of the loan/); expect(ends(0, 'won')).toContain('rain');
    // Both winters came, and what is owed is owed to Ferris: then it was not the winters.
    expect(ends(0, 'short', 2)).not.toMatch(/You owe me nothing|but the two good winters/);
  });
  it('says of dry ground what could be done about it here, and nothing of a pump', () => { const says = over({ thirsty: true }); expect(says).toContain(DRY_CAUSES.dry?.could); expect(says).not.toContain('Irrigation'); });
  it('does not say that lime had to come first where it had not', () => { const says = over({ planted: 40 }); expect(says).toContain(DRY_CAUSES.young?.could); expect(says).not.toContain('the lime had to'); });
  it('keeps the other causes as they are', () => { expect(over({ rival: 70 })).toContain(CAUSES.rival.could); });
  it('counts the dry summers', () => {
    expect(over({}, [SUMMER, { ...SUMMER, year: 2, dry: false, thirsty: 0 }, { ...SUMMER, year: 3, thirsty: 12 }])).toContain('2 of the 3 summers were dry. In the worst, 12 blocks went thirsty.'); cleanup();
    expect(over({}, [SUMMER, { ...SUMMER, year: 2, dry: false, thirsty: 0 }])).toContain('1 of the 2 summers was dry. In it, 8 blocks went thirsty.'); cleanup();
    expect(over({}, [SUMMER, { ...SUMMER, year: 2 }])).toContain('All 2 summers were dry. In the worst, 8 blocks went thirsty.'); cleanup();
    expect(over({}, [1, 2].map((year) => ({ ...SUMMER, year, dry: false, thirsty: 0 })))).toContain('None of the 2 summers was dry.');
  });
});
it('says of lime on top that this ground needs none, and only here', () => {
  const game = open(dryLand(2, (one) => { one.season = 2; })); game.hold('top'); expect(document.querySelector('.why')?.textContent).toBe(SWEET_TOP); expect(SWEET_TOP).toContain(String(GROUND.most)); cleanup();
  const bay = newGame(1); bay.season = 3; apply(bay, { type: 'job', job: 'plant', blocks: [0] }); bay.season = 6; bay.labour = 5; const there = open(bay); there.hold('top'); expect(there.held?.job).toBe('top'); expect(document.querySelector('.why')?.textContent).not.toBe(SWEET_TOP);
});
it('says of straw at the end what the rules make of it', () => { expect(DRY_CAUSES.dry?.could).toContain('about half of a thirsty crop, and nearly all of the roots'); expect(WATER.bears.hazel[1]).toBeCloseTo(0.55, 9); expect(WATER.straws).toBeLessThanOrEqual(0.1); });
it.each([['a pond that is full', 8, { pond: true, full: true, bid: { lots: 1, offer: 0, won: false } }, 1], ['more water than there are trees', 8, { lots: 3, bid: { lots: 3, offer: 2, won: true } }, 1], ['trees on every block', 20, { lots: 3, bid: { lots: 3, offer: 2, won: true } }, 2], ['no water at all', 8, { bid: { lots: 1, offer: 0, won: false } }, 0]] as const)('says in spring what labour the pipes will take, with %s, and summer takes it', (_, planted, water, labour) => {
  const state = dryLand(planted, (one) => { for (const block of one.blocks.slice(0, planted)) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0 }); Object.assign(one.water ?? {}, water); }); open(state); farm(); tap('water');
  if (labour === 0) expect(text('answer')).not.toContain('pipes'); else expect(text('answer')).toContain(`Opening the pipes takes ${labour} labour in summer.`);
  const before = 5; state.season = 1; state.labour = before; openSummer(state); expect(before - state.labour).toBe(labour);
});
it('sells nothing for a summer that does not come', () => {
  const last = lastSeasonOf('canterbury');
  for (const season of [last - 1, last]) { open(dryLand(8, (one) => { one.season = season; })); farm(); expect(text('water')).toContain('No more summers to water'); tap('water'); expect(text('outlook')).toBe('No more summers to water'); expect(screen.queryByTestId('pond')).toBeNull(); expect(document.querySelector('.water')?.textContent).not.toContain('Each spring'); cleanup(); }
  open(dryLand(8, (one) => { one.season = last - 2; })); farm(); tap('water'); expect(screen.queryByTestId('pond')).toBeNull(); expect(screen.getByTestId('straw')).toBeTruthy(); cleanup();
  open(dryLand(8, (one) => { one.season = 2; })); farm(); tap('water'); expect(text('outlook')).toBe('For sale again in spring'); expect(screen.getByTestId('pond')).toBeTruthy();
});
it('says in the first letter that both winters count by themselves, in a row or not', () => {
  const game = open(dryLand(0)); game.letter = true; cleanup(); render(<Play game={game} state={game.state ?? dryLand(0)} />);
  expect(document.querySelector('.goal')?.textContent).toBe('Two winters with 30 kg of black truffle in each, in a row or not, and the loan paid back.');
});
