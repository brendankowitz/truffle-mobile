/** The market behind the rope: when there is a day, what is paid, and that nothing gives away what the rope will bring. */
import { describe, expect, it } from 'vitest';
import { PLACE_IDS, PLACES, STREET, yearOf } from './content';
import { bestOf } from './box';
import { CARDS } from './cards';
import { goalMet } from './money';
import { newGame } from './newGame';
import { daysOf, fixedPrice, isEnough, morningsSince, offerOf, paysAt, wellSold } from './rope';
import { isRun } from './saved';
import type { GameState, Rope } from './state';
import { apply } from './step';
import { STORIES, storiesEnd } from './stories';
import { RULES } from './wishes';

type Roped = GameState & { rope: Rope };
/** A winter there with trees that bear, and hands enough for so many mornings. */
function winter(seed: number, labour = 5, year = 4): Roped {
  const state = newGame(seed, undefined, 'quercy'), { rope } = state; if (rope === null) throw new Error('no rope');
  Object.assign(state, { season: year * 4 + 3, phase: 'work', event: null, seen: ['wrong'], cash: 30_000, labour, years: Array.from({ length: year + 1 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) });
  for (const block of state.blocks) Object.assign(block, { tree: 'oak', stock: null, planted: -80, roots: 90, room: 95, unsoured: 90, rival: 0, ph: 7.9, water: 80, tired: 20 });
  return { ...state, rope };
}
const morning = (state: GameState, block: number): void => { apply(state, { type: 'harvest', way: 'hire', block }); if (state.phase === 'hunt') apply(state, { type: 'hunted', result: null }); };

describe('a market day', () => {
  it('comes after every second morning, and the last one after the last', () => {
    const state = winter(1); morning(state, 0); expect([state.phase, state.rope.today]).toEqual(['work', null]); expect(morningsSince(state)).toBe(1);
    morning(state, 1); expect(state.phase).toBe('rope'); expect(state.rope.today?.last).toBe(false); expect(isRun(state)).toBe(true); apply(state, { type: 'rope', nod: true }); expect([state.phase, state.sold, state.crop?.black, morningsSince(state)]).toEqual(['work', false, 0, 0]);
    morning(state, 2); morning(state, 3); expect(state.rope.today?.last).toBe(false); apply(state, { type: 'rope', nod: false });
    morning(state, 4); expect([state.phase, state.rope.today?.last]).toEqual(['rope', true]); apply(state, { type: 'rope', nod: true }); expect([state.phase, state.sold, state.crop]).toEqual(['work', true, null]); expect(daysOf(state)).toHaveLength(3); expect(isRun(state)).toBe(true);
  });
  it.each(['sell', 'end'] as const)('comes before the harvest is over by "%s", which has to be pressed again', (type) => {
    const state = winter(2); morning(state, 0); apply(state, { type }); expect([state.phase, state.season, state.rope.today?.last]).toEqual(['rope', 19, true]);
    apply(state, { type }); expect(state.phase).toBe('rope'); apply(state, { type: 'rope', nod: true }); expect([state.phase, state.season, state.sold]).toEqual(['work', 19, true]); apply(state, { type: 'end' }); expect(state.phase).not.toBe('rope');
  });
  it('pays the offer to who nods, and what the rope brings to who waits, whole and to the dollar', () => {
    for (let seed = 1; seed <= 60; seed += 1) for (const nod of [true, false]) {
      const state = winter(seed); morning(state, 0); morning(state, 1); const { today } = state.rope, kg = state.crop?.black ?? 0, enough = isEnough(state), offered = today === null ? 0 : offerOf(state, today.offer), paid = paysAt(state, offered), { cash } = state;
      apply(state, { type: 'rope', nod }); const [day] = state.rope.days; if (day === undefined) throw new Error('no day'); expect([day.how, day.kg, day.price]).toEqual([nod ? 'nod' : 'wait', kg, offered]);
      if (nod) { expect(state.cash - cash).toBe(paid.arrives); expect(day.money).toBe(paid.money); }
      expect(day.well).toBe(enough && (nod ? day.price >= day.rope : day.rope >= day.price)); expect(state.takings).toBe(day.money);
    }
  });
  it('is paid by the kilogram as it stands on the screen, with the grade of the basket in both prices', () => {
    for (let seed = 1; seed <= 40; seed += 1) for (const nod of [true, false]) {
      const state = winter(seed); morning(state, 0); morning(state, 1); if (state.crop === null || state.rope.today === null) throw new Error('no basket'); const { offer } = state.rope.today, best = winter(seed); morning(best, 0); morning(best, 1); if (best.crop === null) throw new Error('no basket'); best.crop.quality = 1; state.crop.quality = 0.6; expect(Math.abs(offerOf(state, offer) - 0.6 * offerOf(best, offer))).toBeLessThanOrEqual(1);
      for (const one of [state, best]) { apply(one, { type: 'rope', nod }); const [day] = one.rope.days; if (day === undefined) throw new Error('no day'); expect(day.money).toBe(Math.round((Math.round(day.kg * 100) * (nod ? day.price : day.rope)) / 100)); }
      expect(Math.abs((state.rope.days[0]?.rope ?? 0) - 0.6 * (best.rope.days[0]?.rope ?? 0))).toBeLessThanOrEqual(1);
    }
  });
  it('leaves nothing in the basket, and pays nothing for what was past its best', () => {
    const state = winter(1); morning(state, 0); morning(state, 1); if (state.crop === null) throw new Error('no basket'); Object.assign(state.crop, { over: 2, unripe: 3, rival: 0.1 }); apply(state, { type: 'rope', nod: true }); expect(state.crop).toMatchObject({ black: 0, over: 0, unripe: 0, rival: 0 });
    morning(state, 2); Object.assign(state.crop, { black: 0, over: 2, unripe: 3 }); const { cash } = state; apply(state, { type: 'sell' }); expect([state.phase, state.sold, state.cash, daysOf(state).length]).toEqual(['work', true, cash, 1]);
  });
  it('comes once more before the season ends only if there is truffle in the basket', () => {
    const state = winter(3); for (const block of state.blocks) block.roots = 0; morning(state, 0); apply(state, { type: 'end' }); expect(state.phase).not.toBe('rope'); expect(state.rope.days).toEqual([]);
  });
  it('goes by with an empty basket, and does not count', () => {
    const state = winter(3); for (const block of state.blocks.slice(0, 2)) block.roots = 0; morning(state, 0); morning(state, 1); expect(state.phase).toBe('rope'); const { cash } = state; apply(state, { type: 'rope', nod: true });
    expect(state.rope.days).toMatchObject([{ how: 'watch', kg: 0, money: 0, well: false }]); expect(state.cash).toBe(cash);
  });
  it('asks nobody in a winter that was sold beforehand, and pays the same on each', () => {
    const state = winter(4); state.rope.fixed = 4; const price = fixedPrice(state); expect(price / offerOf(state, 'high')).toBeCloseTo(STREET.winter / STREET.offer.high, 2);
    for (const block of [0, 1, 2, 3]) morning(state, block); expect([state.phase, state.rope.days.map(({ how }) => how)]).toEqual(['work', ['fixed', 'fixed']]); expect(new Set(state.rope.days.map((day) => day.price)).size).toBe(1);
    morning(state, 4); expect([state.sold, state.rope.days.length]).toEqual([true, 3]); expect(isRun(state)).toBe(true);
  });
  it('can be won with a morning unsold, and whoever stops there has it sold at the rope', () => {
    const state = winter(9); state.loan = 1_000; const day = { year: 3, street: 'few', offer: 'low', how: 'wait', kg: 1.5, price: 700, rope: 900, money: 1_350, well: true } as const; state.rope.days.push(...Array.from({ length: 12 }, (_, i) => ({ ...day, year: i < 6 ? 2 : 3 })));
    morning(state, 0); expect([state.phase, state.crop === null]).toEqual(['work', false]); apply(state, { type: 'repay', amount: 1_000 }); expect(state.phase).toBe('won'); apply(state, { type: 'finish' });
    expect([state.phase, state.ending, state.crop]).toEqual(['over', 'won', null]); expect(daysOf(state)).toMatchObject([{ how: 'left' }]); expect(isRun(state)).toBe(true); const [sold] = daysOf(state); expect(isRun({ ...state, rope: { ...state.rope, days: [...state.rope.days.slice(0, -1), { ...sold, well: !(sold?.well ?? false) }] } })).toBe(false);
  });
  it('counts towards the goal when it is well sold, and the best winter is what was sold in it', () => {
    const { goal } = PLACES.quercy, state = winter(5); expect(goal).toEqual({ kind: 'sold', times: 12 });
    const day = { year: 2, street: 'few', offer: 'low', how: 'wait', kg: 1.5, price: 700, rope: 900, money: 1_350, well: true } as const;
    state.loan = 0; state.rope.days.push(...Array.from({ length: 11 }, (_, i) => ({ ...day, year: i < 5 ? 2 : 3 }))); expect([wellSold(state), goalMet(state), bestOf(state)]).toEqual([11, false, 9]); state.rope.days.push({ ...day, year: 4 }, { ...day, year: 4, well: false }); expect([wellSold(state), goalMet(state)]).toEqual([12, true]);
  });
});

describe('what the rope will bring', () => {
  it('is in nothing that a screen is given before the choice', () => {
    // Two days that look the same and end otherwise: until the choice there is nothing that tells them apart.
    const seen = new Map<string, Set<boolean>>();
    for (let seed = 1; seed <= 200; seed += 1) { const state = winter(seed); morning(state, 0); morning(state, 1); expect(Object.keys(state.rope.today ?? {}).sort()).toEqual(['last', 'offer', 'street']); const look = `${state.rope.today?.street ?? ''} ${state.rope.today?.offer ?? ''}`; apply(state, { type: 'rope', nod: true }); const [day] = state.rope.days; if (day !== undefined) seen.set(look, (seen.get(look) ?? new Set()).add(day.rope > day.price)); }
    expect(seen.size).toBe(6); for (const [look, ends] of seen) expect(ends.size, look).toBe(2);
  });
  it('is the same whatever was chosen on the days before', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const [one, other] = [true, false].map((nod) => { const state = winter(seed); for (const block of [0, 1, 2, 3, 4]) { morning(state, block); if (state.phase === 'rope') apply(state, { type: 'rope', nod }); } return state.rope.days.map(({ street, offer, rope }) => [street, offer, rope]); }); expect(one).toHaveLength(3); expect(other).toEqual(one);
    }
  });
});

it('has old trees that get a year older each winter, unless they were tended in it, and new ones that do not', () => {
  const state = winter(6), [kept, left, planted] = state.blocks; if (kept === undefined || left === undefined || planted === undefined) throw new Error('no blocks'); kept.tended = true; Object.assign(planted, { stock: 'certified', planted: 3, tired: 0 });
  apply(state, { type: 'end' }); expect([kept.tired, left.tired, planted.tired]).toEqual([20, 21, 0]);
  for (const { tired, tree } of newGame(7, undefined, 'quercy').blocks) if (tree !== null) { expect(tired).toBeGreaterThanOrEqual(50); expect(tired).toBeLessThanOrEqual(70); } else expect(tired).toBe(0);
});
it('has its own events and wishes: none of a neighbour’s fence, of drains, of a spare load or of lime, and Sterling only after two market days', () => {
  const state = winter(1); Object.assign(state, { tale: ['storm', 'bigStorm'], takings: 9_000, sky: 'wet', lastEvent: null }); for (const block of state.blocks) { block.ph = 5; block.known.ph = { value: 5, at: 16, added: 0 }; }
  for (const season of [16, 17, 18, 19]) { state.season = season; for (const id of ['gale', 'wet', 'load', 'survey', 'visitors', 'gaston'] as const) expect(STORIES[id].when(state), id).toBe(false); }
  expect(RULES.lime.can(state, null)).toBe(false); expect(RULES.lime.can({ ...state, rope: null }, null)).toBe(true); state.season = 18; const day = { year: 3, street: 'few', offer: 'low', how: 'wait', kg: 1.5, price: 700, rope: 900, money: 1_350, well: true } as const;
  state.rope.days.push(day); expect(STORIES.winter.when(state)).toBe(false); state.rope.days.push(day); expect(STORIES.winter.when(state)).toBe(true);
});
it('sells no pipes and signs no restaurant there, and has no rope and no tired trees anywhere else', () => {
  const state = winter(7), { cash } = state; state.season = 18; apply(state, { type: 'buy', what: 'water' }); apply(state, { type: 'sign', kg: 5 }); expect([state.cash, state.irrigation, state.signed]).toEqual([cash, false, 0]);
  for (const place of PLACE_IDS.filter((one) => one !== 'quercy')) { const there = newGame(7, undefined, place); expect(there.rope).toBeNull(); expect(there.blocks.every(({ tired }) => tired === 0)).toBe(true); expect(isRun({ ...there, rope: { today: null, fixed: null, days: [] } })).toBe(false); }
});
it('is refused in a save that cannot be', () => {
  const state = winter(8); morning(state, 0); morning(state, 1); const { today } = state.rope, bad = (more: object): boolean => isRun({ ...state, ...more }); expect(bad({})).toBe(true);
  expect(bad({ phase: 'work' })).toBe(false); expect(bad({ rope: { ...state.rope, today: null } })).toBe(false); expect(bad({ signed: 5 })).toBe(false); expect(bad({ rope: null })).toBe(false); expect(bad({ rope: { ...state.rope, fixed: yearOf(state.season) + 1 } })).toBe(false);
  apply(state, { type: 'rope', nod: true }); const [day] = state.rope.days; if (day === undefined || today === null) throw new Error('no day');
  for (const wrong of [{ well: !day.well }, { year: 9 }, { street: 'none' }, { how: 'watch' }, { how: 'fixed' }]) expect(isRun({ ...state, rope: { ...state.rope, days: [{ ...day, ...wrong }] } }), JSON.stringify(wrong)).toBe(false);
});

it('pays for what the scales show, to the dollar, whatever the sum of decimals is', () => {
  const state = winter(1), half = (n: bigint, d: bigint): number => Number((2n * n + d) / (2n * d)), wrong: string[] = []; expect(paysAt(winterWith(4.1), 795).money).toBe(3_260);
  function winterWith(kg: number): GameState { return { ...state, crop: { way: 'hire', black: kg, over: 0, unripe: 0, rival: 0, small: 0, quality: 1 } }; }
  for (const lifeline of [null, 'coop', 'share'] as const) for (let grams = 1; grams <= 1_500; grams += 1) for (let price = 301; price <= 1_500; price += 17) {
    const run = winterWith(grams / 100); run.lifeline = lifeline; const { money, quarter, washing } = paysAt(run, price), worth = BigInt(grams * price), due = lifeline === 'coop' ? half(worth * 9n, 1_000n) : half(worth, 100n);
    // Money that goes out is rounded as the books do it, a half towards zero.
    if (money !== due || quarter !== (lifeline === 'share' ? half(worth, 400n) : 0) || washing !== Math.ceil((grams * 25 - 50) / 100)) wrong.push(`${lifeline ?? 'alone'} ${grams} x ${price}`);
  }
  expect(wrong).toEqual([]);
});
it('deals no lime there, where no ground needs any', () => { for (const season of [0, 1, 2, 6, 15]) { const state = winter(1); state.season = season; expect(CARDS.limeTruck.when(state)).toBe(false); } expect(CARDS.limeTruck.when(newGame(1, undefined, 'canterbury'))).toBe(true); });
it('has Ferris say nothing in a winter in which a gale has emptied his block', () => {
  const tales = (change: (block: GameState['blocks'][number]) => void): readonly string[] => { const state = winter(1); state.later = [{ id: 'roots', choice: 0, since: 10, block: 3 }]; const his = state.blocks[3]; if (his !== undefined) change(his); storiesEnd(state); expect(state.later).toEqual([]); return state.tale; };
  expect(tales(() => undefined)).toHaveLength(1); expect(tales((block) => { block.barren = 1; block.notes.push({ kind: 'broken', at: 18, value: 1 }); })).toEqual([]);
});
