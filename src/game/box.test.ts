import { describe, expect, it } from 'vitest';
import { bestFlown, endsTheGoal, flownBy, go, isWorthFlying, keptOf, takesOf, waitingCosts, weigh } from './box';
import { BOX, COSTS, PLACE_IDS, PLACES, PRICE, STORY, type PlaceId } from './content';
import { begin, happens } from './events';
import { goalMet, saleOf } from './money';
import { newGame } from './newGame';
import { isRun } from './saved';
import { starsOf } from './stars';
import { roll, type Box, type EventId, type GameState } from './state';
import { apply, HUNT_LABOUR } from './step';
import { storyFor } from './stories';
import { randomRun } from './testing';

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
type Flying = GameState & { box: Box };
/** A winter in year 7 with trees in full bearing, and so many kilograms in the box from before. */
function orchard(kg = 0, more: Partial<GameState> = {}, season = 27): Flying {
  const state = newGame(7, undefined, 'manjimup'), { box } = state;
  if (box === null) throw new Error('no box');
  Object.assign(state, { season, cash: 60_000, labour: 6, years: Array.from({ length: Math.floor(season / 4) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })), seen: ['pigs', 'cabbage', 'neighbour', 'weeks', 'wrong'], lastEvent: season, sky: 'still', market: 1, firstTruffle: 11 }, more);
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: null, roots: 90, room: 95, unsoured: 90, rival: 0, ph: 7.9, water: 60 });
  box.kg = kg; if (kg > 0) state.crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' };
  return { ...state, box };
}
const cashOf = (state: GameState, does: () => void): number => { const { cash } = state; does(); return state.cash - cash; };
const dig = (state: GameState, block: number): void => { apply(state, { type: 'harvest', way: 'hire', block }); apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } }); };
/** A question about a box with so much in it. */
const asked = (kg: number, more: Partial<GameState> = {}): Flying => { const state = orchard(kg, { phase: 'box', ...more }); state.box.asks = true; return state; };

/** A fire of year 5, with a strip. */
const hit = (state: GameState, blocks: readonly number[], near = 12): void => { if (state.danger !== null) state.danger.struck = { year: 5, outlook: 2, ready: true, near, blocks }; };

describe('the box', () => {
  it('is there where truffle is flown out, and nowhere else', () => {
    for (const place of ['gisborne', 'plenty', 'canterbury'] as const) { const state = newGame(3, undefined, place), before = copy(state); expect(state.box).toBeNull(); apply(state, { type: 'fly', now: true }); expect(state).toEqual(before); expect(takesOf(state, true, 5).arrives).toBe(0); }
    expect(newGame(3, undefined, 'manjimup').box).toEqual({ kg: 0, grade: 1, rate: 1, asks: false, was: 0, served: 0, tenth: false, gone: null, winters: [] });
  });
  it('names the sums of the plan: so much a flight, a fifth lost by waiting, and less away from the restaurant and at home', () => {
    const state = orchard(5); expect(takesOf(state, true)).toMatchObject({ promised: 0, money: PRICE * 5 * 0.8, washing: 5 * COSTS.kilo, flight: 1_000, arrives: PRICE * 4 - 5 * COSTS.kilo - 1_000 });
    const out = takesOf(state, true), home = takesOf(state, false); expect(home.money).toBe(out.money / 2); expect(home.flight).toBe(0); expect(keptOf(state)).toBe(4);
    state.signed = 2; expect(takesOf(state, true).money / out.money).toBeCloseTo((2 + 3 * 0.8) / 4, 3); state.box.served = 2; expect(takesOf(state, true)).toEqual(out);
  });
  it('reckons by the dollar as the market does: the price of a kilogram, and what one costs to wash and carry', () => {
    for (const kg of [0.01, 0.1, 0.3, 4.37]) for (const market of [0.9034, 1.1477]) {
      const state = orchard(kg, { market, signed: 5 }), box = takesOf(state, true), sale = saleOf({ ...state, crop: { black: kg, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' } });
      expect([box.money, box.washing]).toEqual([sale.money, sale.freight]);
    }
  });
  it('gives a Lifeline the same share of a box as of the market, to the dollar', () => {
    // A quarter of 1,001.60 is 250.40, and one of the 1,002 that are paid would be 250.50.
    for (const lifeline of ['share', 'coop', 'caravan', null] as const) for (const quality of [1.0016, 0.8713, 1]) {
      const state = orchard(1, { signed: 1, lifeline }); state.box.grade = quality; const box = takesOf(state, true), sale = saleOf({ ...state, crop: { black: 1, small: 0, over: 0, unripe: 0, rival: 0, quality, way: 'hire' } });
      expect([box.money, box.quarter]).toEqual([sale.money, sale.lost]); if (quality === 1.0016) expect([box.money, box.quarter]).toEqual([lifeline === 'coop' ? 901 : 1_002, lifeline === 'share' ? 250 : 0]);
    }
    const sold = orchard(1, { signed: 1 }); Object.assign(sold.box, { tenth: true, grade: 1.0046 }); expect(takesOf(sold, true)).toMatchObject({ money: 1_005, tenth: 100 });
  });
  it.each<readonly [string, (state: Flying) => void]>([
    ['nothing else', () => undefined], ['a promise', (s) => { s.signed = 3; }], ['the Lifeline that takes a quarter', (s) => { s.lifeline = 'share'; }], ['the Lifeline that pays less', (s) => { s.lifeline = 'coop'; }], ['a tenth that is sold', (s) => { s.box.tenth = true; }],
    ['all of them, a card and a good day', (s) => { s.signed = 2; s.lifeline = 'share'; s.box.tenth = true; s.perks.chef = true; s.box.rate = 1.17; s.box.grade = 0.86; s.market = 1.2; }],
  ])('names exactly what arrives, with %s', (_, change) => {
    const state = asked(4.37); change(state); const { arrives } = takesOf(state, true), costs = waitingCosts(state), less = copy(state); less.box.kg = keptOf(state);
    expect(costs).toBe(arrives - takesOf(less, true).arrives); expect(costs).toBeGreaterThan(0);
    expect(cashOf(state, () => { apply(state, { type: 'fly', now: true }); })).toBe(arrives); expect(state.box.gone).toEqual({ flew: true, why: 'sent', kg: 4.37, arrives }); expect([state.phase, state.box.kg, state.box.asks]).toEqual(['work', 0, false]);
  });
  it('is asked about after a morning, before anything else, and changes nothing by staying', () => {
    const state = orchard(2); dig(state, 0); expect(state.phase).toBe('box'); expect(state.box.kg).toBeGreaterThan(1.6);
    const before = copy(state); for (const command of [{ type: 'end' }, { type: 'sell' }, { type: 'harvest', way: 'hire', block: 1 }, { type: 'borrow', amount: 5_000 }] as const) apply(state, command); expect(state).toEqual(before);
    expect(cashOf(state, () => { apply(state, { type: 'fly', now: false }); })).toBe(0); expect([state.phase, state.box.kg]).toEqual(['work', before.box.kg]); expect(isRun(copy(state))).toBe(true);
    const kept = keptOf(state); dig(state, 1); expect(state.box.kg).toBeGreaterThanOrEqual(kept); expect(state.box.winters.at(-1)?.lost).toBeCloseTo(0.4 + before.box.kg - kept, 1);
  });
  it('asks nothing while it is empty, and loses a fifth on a morning that finds nothing too', () => {
    const bare = (kg: number): Flying => { const state = orchard(kg); for (const block of state.blocks.slice(0, 19)) block.barren = 1; return state; };
    const empty = bare(0); dig(empty, 0); expect([empty.phase, empty.box.gone]).toEqual(['work', null]);
    const some = bare(5); dig(some, 0); expect([some.phase, some.box.kg]).toEqual(['box', 4]);
  });
  it('has a new rate each morning, a fifth to either side, which a flight does not move', () => {
    const rates = Array.from({ length: 400 }, (_, rng) => { const state = orchard(1, { rng: rng * 7_919 }); dig(state, 0); return state.box.rate; });
    expect(Math.min(...rates)).toBeGreaterThanOrEqual(1 - BOX.rate); expect(Math.max(...rates)).toBeLessThanOrEqual(1 + BOX.rate); expect(Math.min(...rates)).toBeLessThan(0.82); expect(Math.max(...rates)).toBeGreaterThan(1.18); expect(rates.reduce((a, b) => a + b, 0) / 400).toBeCloseTo(1, 1);
  });
  it('goes by itself where no morning can follow, and says why', () => {
    const last = orchard(5, { labour: HUNT_LABOUR }); dig(last, 0); expect([last.phase, last.box.gone?.why, last.box.gone?.flew]).toEqual(['work', 'labour', true]);
    const all = orchard(5, { hunted: Array.from({ length: 19 }, (_, id) => id) }); dig(all, 19); expect([all.phase, all.box.gone?.why]).toEqual(['work', 'last']);
    const hand = orchard(5, { hunted: [0] }); apply(hand, { type: 'end' }); expect([hand.box.gone?.why, hand.box.kg]).toEqual(['ended', 0]);
  });
  it('sells at home by itself what is not worth a flight, unless the goal still lacks it', () => {
    const state = orchard(0.5); expect(isWorthFlying(state)).toBe(false); expect(isWorthFlying(orchard(5))).toBe(true);
    state.hunted = [0]; expect(cashOf(state, () => { apply(state, { type: 'sell' }); })).toBe(takesOf(orchard(0.5), false).arrives); expect(state.box.gone).toMatchObject({ flew: false, kg: 0.5 }); expect(flownBy(state)).toBe(0);
    const near = orchard(0.5); near.box.winters.push({ year: 5, soft: 0, flown: 99.5, home: 0, lost: 0, beside: 0, flights: 9, money: 9 }); expect([isWorthFlying(near), endsTheGoal(near)]).toEqual([false, true]); const less = copy(near); less.box.kg = 0.49; expect(endsTheGoal(less)).toBe(false);
    // It says so, as home would have paid more. Where flying pays anyway, the reason is why nobody was asked.
    near.hunted = [0]; const rich = copy(near); rich.box.kg = 5; apply(near, { type: 'end' }); expect(near.box.gone).toMatchObject({ flew: true, why: 'goal', kg: 0.5 }); apply(rich, { type: 'end' }); expect(rich.box.gone).toMatchObject({ flew: true, why: 'ended', kg: 5 });
  });
  it('counts the takings of one winter only, over all its flights', () => {
    const state = orchard(0, { takings: 4_715 }); dig(state, 0); expect(state.takings).toBe(0); const sent = (): number => { const { money, quarter, tenth } = takesOf(state, true); apply(state, { type: 'fly', now: true }); return money - quarter - tenth; };
    const first = sent(); expect(first).toBeGreaterThan(0); expect(state.takings).toBe(first); dig(state, 1); expect(state.takings).toBe(first); const second = sent(); expect(state.takings).toBe(first + second);
  });
  it('counts a promise over all flights of a winter, and fines what is still short when it ends', () => {
    const state = asked(2, { signed: 5, hunted: [0] }); apply(state, { type: 'fly', now: true }); expect(state.box.served).toBe(2); expect(state.news.some(({ what }) => what === 'Short on the contract')).toBe(false);
    state.box.kg = 4; Object.assign(state, { phase: 'box' }); state.box.asks = true; apply(state, { type: 'fly', now: true }); expect(state.box.served).toBe(5); const full = copy(state); apply(full, { type: 'sell' }); expect(full.news.some(({ what }) => what === 'Short on the contract')).toBe(false);
    state.box.served = 4; apply(state, { type: 'sell' }); expect(state.news.find(({ what }) => what === 'Short on the contract')?.amount).toBeLessThan(0);
  });
  it('wins with the hundredth kilogram that flies, once both loans are paid, and the winter goes on', () => {
    const near = (more: Partial<GameState>): Flying => { const state = asked(3, { loan: 0, owed: 0, hunted: [0], ...more }); state.box.winters.push({ year: 5, soft: 0, flown: 97, home: 0, lost: 0, beside: 0, flights: 9, money: 9 }); return state; };
    const won = near({}); apply(won, { type: 'fly', now: true }); expect([won.phase, won.won, flownBy(won)]).toEqual(['won', true, 100]); apply(won, { type: 'stay' }); expect(won.phase).toBe('work'); dig(won, 1); expect(won.phase).toBe('box');
    for (const more of [{ loan: 1_000 }, { owed: 1_000 }]) { const state = near(more); apply(state, { type: 'fly', now: true }); expect([state.phase, goalMet(state)]).toEqual(['work', false]); }
    const home = near({}); home.box.winters.push({ year: 6, soft: 0, flown: 0, home: 50, lost: 0, beside: 0, flights: 0, money: 0 }); expect(goalMet(home)).toBe(false);
  });
  it('gives the star of a full basket for what flew in one winter', () => {
    const { full } = PLACES.manjimup.stars, state = orchard(0, { bestKg: full + 9 }); expect(starsOf(state)).not.toContain('full'); state.box.winters.push({ year: 5, soft: 0, flown: full, home: 0, lost: 0, beside: 0, flights: 9, money: 9 }); expect(bestFlown(state.box)).toBe(full); expect(starsOf(state)).toContain('full');
  });
  it('counts the wrong truffle that is passed off, once it has flown, by just what the box says', () => {
    const passed = (rng: number): Flying => { const state = orchard(1, { rng, hunted: [0] }); if (state.crop !== null) state.crop.rival = 2; begin(state, 'wrong'); apply(state, { type: 'answer', choice: 2 }); return state; }, runs = Array.from({ length: 60 }, (_, n) => passed(n * 7_919 + 1));
    const away = runs.find(({ event }) => event?.outcome === 'away'), caught = runs.find(({ event }) => event?.outcome === 'caught'); if (away === undefined || caught === undefined) expect.fail('only one of the two');
    expect([away.box.kg, away.crop?.rival, away.box.asks]).toEqual([3, 0, true]); expect([caught.box.kg, caught.crop?.rival]).toEqual([1, 0]);
    apply(away, { type: 'guess', label: 'true' }); apply(away, { type: 'goOn' }); expect(away.phase).toBe('box'); apply(away, { type: 'fly', now: true }); expect([flownBy(away), bestFlown(away.box)]).toEqual([3, 3]);
  });
  it('is graded by weight over all its mornings, not by the last', () => {
    const fresh = orchard(0), mixed = orchard(5); mixed.box.grade = 0.5; dig(fresh, 0); dig(mixed, 0); const { kg, grade } = fresh.box; expect(grade).toBeGreaterThan(0.9);
    expect(mixed.box.kg).toBeCloseTo(4 + kg, 6); expect(mixed.box.grade).toBeCloseTo((0.5 * 4 + grade * kg) / (4 + kg), 9);
  });
  it('flies by itself where only the fine that it saves is worth the flight', () => {
    const kg = 1_000 / (0.8 * PRICE), state = orchard(kg); expect(isWorthFlying(state)).toBe(false); state.signed = 2;
    expect(takesOf(state, true).arrives).toBeLessThan(takesOf(state, false).arrives); expect(isWorthFlying(state)).toBe(true); state.box.served = 2; expect(isWorthFlying(state)).toBe(false);
  });
  it('goes the way that leaves more once the fine is paid, to the dollar, by itself and whatever is promised', () => {
    const left = (state: Flying, flies: boolean): number => { const after = copy(state); go(after, flies, 'last'); apply(after, { type: 'sell' }); return after.cash; };
    const one = (kg: number, market: number, signed: number, rate: number, served: number): void => {
      const state = orchard(kg, { market, signed, hunted: [0] }); Object.assign(state.box, { rate, served }); const alone = copy(state), said = [kg, market, signed, rate, served].join(); apply(alone, { type: 'sell' });
      const [out, home] = [left(state, true), left(state, false)]; expect(alone.cash, said).toBe(Math.max(out, home)); expect(alone.box.gone?.flew, said).toBe(out >= home);
    };
    one(0.62, 1.6105, 5, 1, 0); for (let kg = 0.4; kg < 1.6; kg += 0.02) for (const market of [0.8, 1, 1.0371, 1.3, 1.6105]) for (const signed of [0, 1, 5]) for (const rate of [0.8, 1, 1.1337]) one(weigh(kg), market, signed, rate, signed > 1 ? 0.37 : 0);
  });
  it('loses only ripe truffle to the rot, and as much of it as is said', () => {
    const { loose, sorted } = STORY.soft, all = orchard(0, { sky: 'wet' }); dig(all, 0);
    for (const [choice, share] of [[0, loose], [1, sorted]] as const) { const state = orchard(0, { sky: 'wet' }); begin(state, 'soft'); apply(state, { type: 'answer', choice }); apply(state, { type: 'guess', label: 'true' }); apply(state, { type: 'goOn' }); state.rng = orchard(0).rng; dig(state, 0); expect(state.box.winters[0]?.soft).toBeCloseTo(all.box.kg * share, 1); expect(state.box.kg).toBeCloseTo(all.box.kg * (1 - share), 1); expect(state.crop?.over).toBe(all.crop?.over); expect(state.crop?.over).toBeGreaterThan(0); }
  });
  it('forgets the takings of a winter with the first morning of the next', () => {
    const state = orchard(0); dig(state, 0); apply(state, { type: 'fly', now: true }); const before = state.takings; expect(before).toBeGreaterThan(0);
    Object.assign(state, { season: state.season + 4, hunted: [], sold: false, crop: null, years: [...state.years, { ...state.years[0], year: 7 }] }); dig(state, 1); expect(state.takings).toBe(0);
    const { money } = takesOf(state, true); apply(state, { type: 'fly', now: true }); expect(state.takings).toBe(money);
  });
  it('can be saved and read at every step of a run, and leaves none that cannot end', () => {
    const phases = new Set<string>();
    for (let seed = 1; seed <= 60; seed += 1) { const end = randomRun(seed, (state, command) => { apply(state, command); phases.add(state.phase); if (!isRun(copy(state))) throw new Error(`${seed}: ${JSON.stringify(command)}`); }, newGame(seed, undefined, 'manjimup')); expect(end.phase).toBe('over'); }
    expect(phases.has('box')).toBe(true);
  });
  it.each<readonly [string, (state: Flying) => void]>([
    ['a question about nothing', (s) => { s.phase = 'box'; }], ['less than nothing in it', (s) => { s.box.kg = -1; }], ['a rate that no day has', (s) => { s.box.rate = 2; }], ['no box at all', (s) => { Object.assign(s, { box: null }); }], ['no danger at all', (s) => { s.danger = null; }], ['a block that bears nothing for ever', (s) => { Object.assign(s.blocks[0] ?? {}, { barren: 9 }); }],
    ['a forecast in winter', (s) => { if (s.danger !== null) s.danger.outlook = 1; }], ['more served than was promised', (s) => { s.signed = 2; s.box.served = 3; }], ['kilograms and no basket', (s) => { s.crop = null; }],
    ['a fire where none can come', (s) => { hit(s, [0, 1, 12]); }], ['a block that burnt twice', (s) => { hit(s, [0, 1, 1]); }], ['more hit than trees stood there', (s) => { hit(s, [0, 1, 2], 2); }], ['fewer hit than a fire takes', (s) => { hit(s, [0, 1], 9); }],
  ])('is no run with %s', (_, damage) => { const state = orchard(1); expect(isRun(copy(state))).toBe(true); damage(state); expect(isRun(copy(state))).toBe(false); });
  it('is a run with a fire that was', () => { const state = orchard(1); hit(state, [0, 2, 3]); expect(isRun(copy(state))).toBe(true); hit(state, [], 0); expect(isRun(copy(state))).toBe(true); });
});

describe('its three events', () => {
  const comes = (season: number, more: Partial<GameState> = {}): string | null => storyFor(orchard(0, { lastEvent: null, ...more }, season));
  it('come as soon as they fit, one after the other', () => {
    expect(comes(19)).toBe('labrador'); expect(comes(19, { firstTruffle: null })).not.toBe('labrador'); expect(comes(23, { seen: ['labrador'] })).toBe('soft'); expect(comes(20)).toBe('ten'); expect(comes(20, { lifeline: 'share' })).not.toBe('ten'); expect(comes(32)).not.toBe('ten');
  });
  it('does not lose one of them to Cabbage Day, which has other winters', () => {
    const last = (rng: number, seen: readonly EventId[], place: PlaceId = 'manjimup'): readonly [EventId | null, boolean] => { const state: GameState = orchard(0, { place, rng, lastEvent: 20, seen: [...seen] }); if (place !== 'manjimup') state.box = null; const id = happens(state); return [id, state.rng === rng]; }, all = Array.from({ length: 100 }, (_, i) => i * 7_919);
    for (const rng of all) { expect(last(rng, ['pigs', 'soft', 'ten'])).toEqual(['labrador', true]); expect(last(rng, ['pigs', 'labrador', 'ten'])).toEqual(['soft', true]); }
    const cabbages = all.filter((rng) => last(rng, ['pigs', 'labrador', 'soft', 'ten'])[0] === 'cabbage'); expect(cabbages.length).toBeGreaterThan(30); expect(cabbages.length).toBeLessThan(70);
    // Where nothing is sure the same roll as ever decides.
    for (const place of PLACE_IDS.filter((one) => PLACES[one].box === null)) expect(all.filter((rng) => last(rng, ['pigs', 'weeks'], place)[0] === 'cabbage')).toEqual(all.filter((rng) => roll(orchard(0, { rng })) < 0.5));
  });
  const answered = (id: 'soft' | 'labrador' | 'ten', choice: number, more: Partial<GameState> = {}): Flying => { const state = orchard(0, more); begin(state, id); apply(state, { type: 'answer', choice }); Object.assign(state, { phase: 'work', event: null }); return state; };
  it('the soft ones are few where the soil is loosened, and more and again where they are only sorted', () => {
    const share = (state: Flying): number => { dig(state, 3); const { soft } = state.box.winters.at(-1) ?? { soft: 0 }; return soft / (soft + state.box.kg); };
    expect(share(orchard())).toBe(0); expect(share(answered('soft', 0))).toBeCloseTo(STORY.soft.loose, 1); expect(share(answered('soft', 1))).toBeCloseTo(STORY.soft.sorted, 1); expect(answered('soft', 0).labour).toBe(6 - STORY.soft.labour);
    const next = (choice: number, sky: 'wet' | 'still'): number => { const state = answered('soft', choice); state.later = choice === 0 ? [] : state.later.map((owed) => ({ ...owed, since: owed.since - 4 })); return share(Object.assign(state, { sky })); };
    expect([next(0, 'wet'), next(1, 'still')]).toEqual([0, 0]); expect(next(1, 'wet')).toBeCloseTo(STORY.soft.wet, 1);
  });
  it('are told of again only as a later winter ends that was wet', () => {
    const told = (sky: 'wet' | 'still', later: boolean): boolean => { const state = answered('soft', 1); if (later) state.later = state.later.map((owed) => ({ ...owed, since: owed.since - 4 })); dig(state, 3); apply(state, { type: 'fly', now: true }); Object.assign(state, { sky }); apply(state, { type: 'end' }); expect(state.phase).toBe('evening'); return state.tale.includes('soft'); };
    expect([told('wet', true), told('still', true), told('wet', false)]).toEqual([true, false, false]);
  });
  it('the scales cost a labour, and do the good name good', () => { const state = answered('labrador', 0); expect([state.labour, state.cash]).toEqual([5, 60_000]); expect(state.reputation).toBeGreaterThan(orchard().reputation); });
  it('a tenth is paid for at once, taken of every flight before the flight itself, and all of it still counts', () => {
    const state = answered('ten', 0); expect([state.cash, state.box.tenth]).toEqual([60_000 + STORY.tenth, true]); state.crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' }; state.box.kg = 5; state.box.asks = true; state.phase = 'box';
    const { money, tenth, arrives } = takesOf(state, true); expect(tenth).toBe(Math.round(money / 10)); expect(cashOf(state, () => { apply(state, { type: 'fly', now: true }); })).toBe(arrives); expect(flownBy(state)).toBe(5);
    expect(answered('ten', 1).box.tenth).toBe(false); expect(takesOf(state, false, 5).tenth).toBe(0);
  });
});
