import { describe, expect, it } from 'vitest';
import { GOODS, KITCHEN, lastSeasonOf, PLACE_IDS, SALE, seasonOf, type Good, type PlaceId } from './content';
import { canCook, kitchenOf, without } from './kitchen';
import { givesUp, saleOf } from './money';
import { newGame } from './newGame';
import { isRun } from './saved';
import type { Crop, GameState } from './state';
import { apply } from './step';
import { randomRun } from './testing';
import { asksOf } from './farm';
import { cropOf } from './ground';

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** A winter day with a full basket. */
function laden(crop: Partial<Crop> = {}, more: Partial<GameState> = {}, place: PlaceId = 'gisborne'): GameState {
  const state = newGame(3, undefined, place), season = more.season ?? 19;
  Object.assign(state, { season, years: Array.from({ length: Math.floor(season / 4) + 1 }, (_, year) => ({ ...state.years[0], year })), crop: { black: 3, small: 0.8, over: 0.2, unripe: 0, rival: 0, quality: 0.95, way: 'hire', ...crop }, ...more });
  return state;
}
const sold = (state: GameState, cook?: Good): GameState => { const after = copy(state); apply(after, cook === undefined ? { type: 'sell' } : { type: 'sell', cook }); return after; };
/** To the end of that season, by whatever way. */
function through(state: GameState, season: number): void {
  for (let i = 0; i < 99 && (state.season < season || (state.season === season && state.phase !== 'evening')); i += 1) switch (state.phase) {
    case 'work': state.cash = 50_000; apply(state, { type: 'end' }); break;
    case 'evening': apply(state, { type: 'card', pick: 0 }); break;
    case 'event': apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 0 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); break;
    default: apply(state, { type: 'stay' });
  }
}
const booked = ({ news }: GameState, what: string): number => news.find((entry) => entry.what === what)?.amount ?? 0;

describe('what goes to the kitchen', () => {
  it('costs to the dollar what is said, whatever else hangs on the sale', () => {
    let tried = 0;
    for (const signed of [0, 1, 2]) for (const chef of [false, true]) for (const lifeline of [null, 'share', 'coop'] as const) for (const market of [0.75, 0.9137, 1, 1.625]) for (const quality of [0.67, 0.85, 1.12]) for (const black of [0.31, 1.27, 2.3, 7.77]) {
      const state = laden({ black, small: 0.3, quality }, { signed, lifeline, market, perks: { ...newGame(3).perks, chef } });
      if (kitchenOf(state) !== 'open') continue;
      tried += 1; const all = sold(state); for (const good of ['butter', 'cheese'] as const) { const less = sold(state, good); expect(all.cash - less.cash, `${signed} ${black} ${quality}`).toBe(givesUp(state)); expect(givesUp(state)).toBeGreaterThan(0); }
    }
    expect(tried).toBeGreaterThan(400);
  });
  it('leaves the rest of the basket better, and never worth less than nothing', () => {
    const crop = (black: number, quality: number): Crop => ({ black, small: 0.3, over: 0, unripe: 0, rival: 0, quality, way: 'hire' });
    const rest = without(crop(1, 0.95)); expect(rest).toMatchObject({ black: 0.7, small: 0 }); expect(rest.quality * 0.7 + KITCHEN.small * 0.3).toBeCloseTo(0.95, 12);
    // Second grade counts 0.85 in a basket and pieces 0.67, so of nothing but pieces the rest would come out below nothing.
    for (const quality of [0.4, 0.67, 0.75, 0.85, 1.12]) for (const black of [0.3, 0.31, 0.32, 0.4, 0.5, 3]) { const one = without(crop(black, quality)); expect(one.quality).toBeGreaterThanOrEqual(0); expect(one.quality).toBeLessThan(Infinity); const state = laden({ ...crop(black, quality) }), sale = saleOf(state, 'butter'); expect(sale.money).toBeGreaterThanOrEqual(0); expect(givesUp(state)).toBeGreaterThanOrEqual(0); expect(givesUp(state)).toBe(sold(state).cash - sold(state, 'butter').cash); }
    expect(without(crop(0.31, 0.67)).quality).toBe(0);
  });
  it('is about $157 less what it costs to carry, in an ordinary year', () => { expect(givesUp(laden({ over: 0 }))).toBe(Math.round(1_000 * SALE.broker * KITCHEN.small * KITCHEN.takes) - 8); });
  it('changes nothing for whoever does not cook', () => {
    const state = laden({}, { signed: 2 }), plain = sold(state); expect(plain.farm.batch).toBeNull(); const uncounted = copy(state); if (uncounted.crop !== null) uncounted.crop.small = 0; expect(sold(uncounted)).toStrictEqual(plain);
    const { money, lost, fine, freight } = saleOf(state); expect(plain.cash - state.cash).toBe(money - lost - fine - freight);
  });
});

describe('the kitchen is shut', () => {
  const plain = laden();
  it.each<readonly [string, GameState]>([
    ['with less than 300 g of small ones', laden({ small: 0.29 })], ['without a basket', { ...plain, crop: null }], ['in the last winter', laden({}, { season: lastSeasonOf('gisborne') })], ['while something waits at the stand', { ...plain, farm: { ...plain.farm, batch: { what: 'cheese', ready: 22 } } }],
  ])('%s', (_, state) => { expect(kitchenOf(state)).toBe('shut'); for (const good of GOODS) { expect(canCook(state, good)).toBe(false); expect(sold(state, good)).toStrictEqual(sold(state)); } });
  it('where truffle is flown out, whatever there is', () => { const state = laden({ black: 0, small: 0 }, {}, 'manjimup'); expect(kitchenOf(state)).toBe('shut'); if (state.crop !== null) Object.assign(state.crop, { black: 5, small: 5 }); expect(kitchenOf(state)).toBe('shut'); });
  it('to what is promised, so that it never breaks a promise', () => {
    for (const [black, signed, how] of [[2.3, 2, 'open'], [2.29, 2, 'promised'], [2, 2, 'promised'], [1.5, 2, 'promised'], [0.3, 0, 'open']] as const) {
      const state = laden({ black, small: 0.3 }, { signed }); expect(kitchenOf(state), String(black)).toBe(how);
      for (const good of GOODS) { const [before, after] = [sold(state), sold(state, good)]; expect(after.reputation).toBe(before.reputation); expect(booked(after, 'Short on the contract')).toBe(booked(before, 'Short on the contract')); }
    }
  });
  it('for honey without ten jars, and takes those ten and no more', () => {
    const state = laden(); state.farm.jars = 9; expect(canCook(state, 'honey')).toBe(false); expect(sold(state, 'honey')).toStrictEqual(sold(state)); expect(canCook(state, 'butter')).toBe(true);
    state.farm.jars = 14; expect(sold(state, 'honey').farm).toMatchObject({ jars: 4, batch: { what: 'honey', ready: 20 } }); expect(sold(state, 'butter').farm.jars).toBe(14);
  });
  it('to anything that it does not make', () => { for (const bad of ['oil', 'constructor', 7, {}]) { const state = laden(); apply(state, { type: 'sell', cook: bad as Good }); expect(state).toStrictEqual(sold(laden())); } });
  it('when a basket is sold as the winter ends, and at the end of a run', () => { const state = laden(); apply(state, { type: 'end' }); expect(state.farm.batch).toBeNull(); });
});

describe('a batch', () => {
  it.each([['butter', 20, 'Truffle butter and salt'], ['honey', 20, 'Truffle honey'], ['cheese', 22, 'Truffle cheese']] as const)('of %s is sold once, in its season, and asks nobody for anything', (good, season, what) => {
    const state = laden(); state.farm.jars = 10; apply(state, { type: 'sell', cook: good }); expect([state.farm.batch, state.sold]).toEqual([{ what: good, ready: season }, true]);
    const { labour } = state; expect(labour).toBe(laden().labour);
    while (state.season < season || state.phase !== 'evening') { expect(state.farm.batch).not.toBeNull(); expect(booked(state, what)).toBe(0); expect(asksOf(state)).toEqual([]); const { phase, season: now } = state; if (phase === 'work') { state.cash = 50_000; apply(state, { type: 'end' }); } else if (phase === 'evening') { through(state, now); apply(state, { type: 'card', pick: 0 }); } else through(state, now); }
    expect(booked(state, what)).toBe(KITCHEN.pays[good]); expect(state.farm.batch).toBeNull(); through(state, season + 2); expect(booked(state, what)).toBe(0);
  });
  it('is paid once to whoever has won and goes, and stays with whoever stays', () => {
    const won = laden({}, { bestKg: 30, loan: 0 }); apply(won, { type: 'sell', cook: 'butter' }); expect(won.phase).toBe('won'); expect(won.farm.batch).not.toBeNull();
    const again = JSON.parse(JSON.stringify(won)) as GameState, stays = copy(won), { cash } = won; expect(isRun(again)).toBe(true);
    for (const state of [won, again]) { apply(state, { type: 'finish' }); expect([state.phase, state.cash, state.farm.batch]).toEqual(['over', cash + KITCHEN.pays.butter, null]); const after = copy(state); expect(isRun(state)).toBe(true); apply(state, { type: 'finish' }); apply(state, { type: 'stay' }); expect(state).toStrictEqual(after); }
    apply(stays, { type: 'stay' }); expect([stays.phase, stays.cash]).toEqual(['work', cash]); expect(stays.farm.batch).toEqual({ what: 'butter', ready: 20 });
  });
  it('is looked at in a save', () => {
    const state = laden(); expect(isRun(state)).toBe(true); const cooked = sold(state, 'cheese'); expect(isRun(cooked)).toBe(true);
    for (const batch of [{ what: 'oil', ready: 20 }, { what: 'butter', ready: 21 }, { what: 'butter', ready: 24 }, { what: 'cheese', ready: 20 }, { what: 'cheese', ready: 18.5 }, { what: 'butter', ready: 16 }, { what: 'butter' }, 7]) expect(isRun({ ...cooked, farm: { ...cooked.farm, batch } }), JSON.stringify(batch)).toBe(false);
    for (const small of [-0.1, 3.01, 'x', null]) expect(isRun({ ...state, crop: { ...state.crop, small } }), String(small)).toBe(false);
    const south = newGame(3, undefined, 'manjimup'); Object.assign(south, { season: 4, years: [0, 1].map((year) => ({ ...south.years[0], year })) }); expect(isRun({ ...south, farm: { ...south.farm, batch: { what: 'butter', ready: 4 } } })).toBe(false);
  });
});

describe('the small ones in a basket', () => {
  const digging = (): GameState => { const state = laden({}, { crop: null, season: 35 }); for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0, ph: 7.9, water: 60, roots: 80, unsoured: 80, room: 90 }); state.cash = 20_000; return state; };
  it('are weighed morning by morning, by what came of each', () => {
    const state = digging(), best = [...state.blocks].sort((a, b) => cropOf(state, b).black - cropOf(state, a).black).map(({ id }) => id); let small = 0, black = 0;
    const morning = (id: number, share: number, result: { found: number; of: number; quality: number; small?: number } | null, way: 'hire' | 'rake' = 'hire'): void => { apply(state, { type: 'harvest', way, block: best[id] ?? 0 }); if (way === 'hire') apply(state, { type: 'hunted', result }); const crop = state.crop as Crop, more = crop.black - black; expect(more).toBeGreaterThan(0.05); expect(crop.small - small).toBeCloseTo(more * share, 1); ({ small, black } = crop); state.labour = 5; if (state.phase === 'event') { state.phase = 'work'; state.event = null; } };
    morning(0, 0.5, { found: 4, of: 4, quality: 0.8, small: 0.5 }); morning(1, 0, { found: 4, of: 4, quality: 1, small: 0 }); morning(2, KITCHEN.usual, null); morning(3, KITCHEN.usual, { found: 0, of: 4, quality: 0.9 }); morning(4, KITCHEN.raked, null, 'rake'); morning(5, 1, { found: 4, of: 4, quality: 0.45, small: 7 }); expect(small).toBeLessThanOrEqual(black);
  });
  it('and are not told by nonsense', () => { const state = digging(); apply(state, { type: 'harvest', way: 'hire', block: 0 }); const before = copy(state); for (const small of [NaN, -1, Infinity]) { apply(state, { type: 'hunted', result: { found: 1, of: 1, quality: 1, small } }); expect(state).toStrictEqual(before); } });
});

it('never loses a batch, has never two, and is never refused in a save, whatever anybody does', () => {
  let made = 0, paid = 0, left = 0;
  for (const place of PLACE_IDS) for (let seed = 0; seed < 120; seed += 1) {
    const end = randomRun(seed, (state, command) => {
      const before = state.farm.batch, cash = GOODS.reduce((sum, good) => sum + booked(state, { butter: 'Truffle butter and salt', honey: 'Truffle honey', cheese: 'Truffle cheese' }[good]), 0); apply(state, command); const now = state.farm.batch;
      if (now !== null && before === null) { made += 1; expect(command.type).toBe('sell'); expect(seasonOf(state.season)).toBe('winter'); expect(place).not.toBe('manjimup'); } else if (now !== null) expect(now).toBe(before);
      if (before !== null && now === null) { paid += 1; expect(GOODS.reduce((sum, good) => sum + booked(state, { butter: 'Truffle butter and salt', honey: 'Truffle honey', cheese: 'Truffle cheese' }[good]), 0) - cash).toBe(KITCHEN.pays[before.what]); }
      if (!isRun(state)) throw new Error(`${place} ${seed}, season ${state.season}, after ${JSON.stringify(command)}`);
    }, newGame(seed, undefined, place));
    // The bank has sold the land, and what stood there goes with it.
    if (end.farm.batch !== null) { left += 1; expect(end.ending).toBe('fallow'); }
  }
  expect(made).toBeGreaterThan(100); expect(paid + left).toBe(made);
});
