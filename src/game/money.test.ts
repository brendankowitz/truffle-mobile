import { describe, expect, it } from 'vitest';
import { closeYear, creditLeft, kiloPrice, saleOf, seasonCosts, sell, tourPays, worth } from './money';
import { newGame } from './newGame';
import type { Rating } from './content';
import type { Crop, GameState } from './state';

const winter = (crop: Partial<Crop>): GameState => ({ ...newGame(1), crop: { black: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire', ...crop } });

describe('washing, grading and freight', () => {
  it.each([false, true])('is on the sale sheet, and is what selling books (passed off: %s)', (passOff) => {
    const state = winter({ black: 4, over: 1, unripe: 2, rival: 3 }), sale = saleOf(state, passOff), before = state.cash;
    expect(sale.freight).toBe(250);
    sell(state, passOff);
    expect(state.news.find(({ what }) => what === 'Washing, grading, freight')?.amount).toBe(-sale.freight);
    expect(state.cash - before).toBe(sale.money - sale.lost - sale.fine - sale.freight);
  });

  // The books round a half towards zero on money going out: 0.1 kg costs 2 dollars, not 3.
  it.each([[0, 0], [0.01, 0], [0.1, 2], [0.3, 7]])('costs whole dollars as before for %s kg', (black, dollars) => {
    const state = winter({ black }), before = state.cash, { money, freight } = saleOf(state);
    expect(Object.is(freight, dollars)).toBe(true);
    sell(state);
    expect(state.cash - before).toBe(money - dollars);
  });

  it('is nothing when there is no crop', () => {
    expect(saleOf(newGame(1)).freight).toBe(0);
  });
});

describe('the co-op', () => {
  it.each(['black', 'over', 'unripe', 'rival'] as const)('keeps a tenth of what %s truffle sells for', (kind) => {
    const plain = winter({ [kind]: 10 }), member = winter({ [kind]: 10 });
    member.lifeline = 'coop';
    expect(saleOf(member).money).toBe(Math.round(saleOf(plain).money * 0.9));
  });

  it('keeps a tenth of the whole of a mixed crop', () => {
    const crop = { black: 10, over: 2, unripe: 4, rival: 2 }, plain = winter(crop), member = winter(crop);
    member.lifeline = 'coop';
    expect(saleOf(member).money).toBe(Math.round(saleOf(plain).money * 0.9));
  });
});

/** Certified trees in every block, with a fence and water: worth $55,300 to the bank. */
function planted(rating: Rating, loan: number): GameState {
  const state = { ...newGame(1), rating, loan, fence: true, irrigation: true };
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0 });
  return state;
}

describe('the bank', () => {
  it('counts the land, part of the trees and the fence and water, and the better of the last two harvests', () => {
    expect(worth(newGame(1))).toBe(40_000);
    expect(worth(planted('B', 0))).toBe(55_300);
    const state = newGame(1);
    state.years = [20, 10].map((kg, year) => ({ year, kg, income: 0, costs: 0, repaid: 0, cash: 0 }));
    expect(worth(state)).toBe(70_000);
  });

  it.each([['A', 25_000], ['B', 3_000], ['C', 0], ['D', 0]] as const)('at %s will lend $%i more against $30,000 owed', (rating, more) => {
    expect(creditLeft(planted(rating, 30_000))).toBe(more);
  });

  it.each([['A', 55_000], ['B', 33_000], ['C', 16_500], ['D', 0]] as const)('at %s lends up to $%i to somebody who owes nothing', (rating, most) => {
    expect(creditLeft(planted(rating, 0))).toBe(most);
  });

  it.each([['A', 450, 510], ['B', 563, 638], ['C', 750, 850], ['D', 1_050, 1_190]] as const)('at %s charges $%i a quarter on $30,000, and $%i with $4,000 overdrawn as well', (rating, plain, over) => {
    const state = planted(rating, 30_000);
    expect(seasonCosts(state).interest).toBe(plain);
    state.cash = -4_000;
    expect(seasonCosts(state).interest).toBe(over);
  });

  it('charges no interest for the season of Ms Okafor’s memo', () => {
    const state = newGame(1);
    state.perks.noInterest = true;
    expect(seasonCosts(state).interest).toBe(0);
  });
});

describe('the end of a year', () => {
  /** Closes one year after another, each with its cash at the end and whether it made a profit. */
  function years(rating: Rating, ...closed: readonly (readonly [cash: number, profit: boolean])[]): [Rating, boolean][] {
    const state = { ...newGame(1), rating };
    return closed.map(([cash, profit]) => {
      state.cash = cash;
      state.years = [{ year: 0, kg: 0, income: profit ? 2 : 1, costs: profit ? 1 : 2, repaid: 0, cash: 0 }];
      const lost = closeYear(state);
      expect(state.years[0]?.cash).toBe(cash);
      return [state.rating, lost];
    });
  }
  const bad = [-1, false] as const, good = [0, true] as const, flat = [0, false] as const;

  it.each(['A', 'B'] as const)('below zero takes a rating of %s to C, and a second in a row to D and a Lifeline', (rating) => {
    expect(years(rating, bad, bad)).toEqual([['C', false], ['D', true]]);
  });

  it('mends a C with one profitable year, and a B with two more', () => {
    expect(years('C', good, good, good)).toEqual([['B', false], ['B', false], ['A', false]]);
  });

  it('mends a D one step at a time', () => {
    expect(years('D', good)).toEqual([['C', false]]);
  });

  it('wants the two good years of a B in a row', () => {
    expect(years('B', good, flat, good)).toEqual([['B', false], ['B', false], ['B', false]]);
  });

  it('forgets a strike after a year that ends in the black, profitable or not', () => {
    expect(years('B', bad, flat, bad).map(([, lost]) => lost)).toEqual([false, false, false]);
  });
});

describe('what truffle fetches', () => {
  const sold = (crop: Partial<Crop>, more: Partial<GameState> = {}): ReturnType<typeof saleOf> => saleOf({ ...winter(crop), ...more });

  it('is $1,000 a kilo in an ordinary year', () => {
    expect(kiloPrice(newGame(1))).toBe(1_000);
    expect(kiloPrice({ ...newGame(1), market: 1.3 })).toBe(1_300);
  });

  it.each([['black', 7_000], ['over', 3_500], ['unripe', 1_400], ['rival', 1_750]] as const)('to the broker is 70%%, and less for %s truffle: ten kilos fetch $%i', (kind, money) => {
    expect(sold({ [kind]: 10 }).money).toBe(money);
  });

  it('is the full price from a restaurant for what was promised, and the broker takes the rest', () => {
    expect(sold({ black: 10 }, { signed: 5 })).toMatchObject({ restaurant: 5, broker: 5, missing: 0, money: 8_500, fine: 0 });
  });

  it('costs 40% of the price for each kilo short of the promise', () => {
    expect(sold({ black: 3 }, { signed: 5 })).toMatchObject({ restaurant: 3, missing: 2, money: 3_000, fine: 800 });
  });

  it('by the grade of the lifting changes what ripe truffle fetches', () => {
    expect(sold({ black: 10, quality: 1.2 }).money).toBe(8_400);
  });

  it('is 10% more from a restaurant while the chef is interested, and no more from the broker', () => {
    const perks = { ...newGame(1).perks, chef: true };
    expect(sold({ black: 10 }, { signed: 5, perks }).money).toBe(9_000);
  });

  it('is shared with whoever bought a quarter', () => {
    expect(sold({ black: 10 }, { lifeline: 'share' })).toMatchObject({ money: 7_000, lost: 1_750 });
  });

  it('includes winter truffle at full price only when it is passed off', () => {
    expect(saleOf(winter({ black: 2, rival: 2 }), true)).toMatchObject({ money: 2_800, rival: 0 });
  });

  it.each([[5, false, 4], [15, true, 2]])('for a contract of %i kg moves the good name (fined: %s)', (signed, fined, reputation) => {
    const state = { ...winter({ black: 10 }), signed, reputation: 3 };
    sell(state);
    expect(state.reputation).toBe(reputation);
    expect(state.news.some(({ what }) => what === 'Short on the contract')).toBe(fined);
    expect([state.signed, state.crop]).toEqual([0, null]);
  });
});

describe('a tour', () => {
  it('pays more with a better name, and $100 more while the Herald’s piece is fresh', () => {
    const state = newGame(1);
    expect(tourPays(state)).toBe(164);
    state.reputation = 5.5;
    expect(tourPays(state)).toBe(248);
    state.perks.tours = 1;
    expect(tourPays(state)).toBe(348);
  });
});
