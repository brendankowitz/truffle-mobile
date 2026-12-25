import { describe, expect, it } from 'vitest';
import { saleOf, sell } from './money';
import { newGame } from './newGame';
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
