import { describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import { BLOCKS, PLACE_IDS, seasonOf, STORY_IDS, TREES, WATER } from './content';
import { begin, happens } from './events';
import { bearsOf, thirstShare } from './ground';
import { goalMet } from './money';
import { newGame } from './newGame';
import { isRun } from './saved';
import type { Block, GameState, Offer, Outlook, Water } from './state';
import { apply, billOf, type Command } from './step';
import { randomRun } from './testing';
import { blocksALot, canBid, canCallTanker, canStraw, offerPrice, offerWins, reachOf, strawBill, usualPrice } from './water';

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** A spring in year 6 with hazel of the first winter, and money enough. */
function orchard(more: Partial<Water> = {}, rng = 1): GameState & { water: Water } {
  const state = newGame(7, undefined, 'canterbury'), water = state.water;
  if (water === null) throw new Error('no water');
  Object.assign(state, { season: 24, rng, cash: 60_000, years: Array.from({ length: 7 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })), seen: ['pigs', 'cabbage', 'neighbour', 'weeks', ...STORY_IDS], sky: 'fair' });
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, roots: 60, room: 90, unsoured: 60, ph: 7.9 });
  Object.assign(water, { summers: Array.from({ length: 6 }, (_, year) => ({ year, outlook: 0, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: false, watered: 0, straw: 0, thirsty: 0 })) }, more);
  return { ...state, water };
}
const block = (state: GameState, id: number): Block => { const one = state.blocks[id]; if (one === undefined) throw new Error('no block'); return one; };
/** On to the next season, with a card that touches none of this. */
function next(state: GameState): void { apply(state, { type: 'end' }); state.cards = ['rest', 'rest']; apply(state, { type: 'card', pick: 0 }); }
/** The end of this summer, with dice that make it dry, or not. */
function summer(state: GameState, dry: boolean): void {
  for (let rng = 1; rng < 500; rng += 1) { const probe = copy(state); probe.rng = rng; apply(probe, { type: 'end' }); if ((probe.sky === 'dry') === dry) { state.rng = rng; apply(state, { type: 'end' }); return; } }
  throw new Error('no such summer');
}

describe('water that is bought', () => {
  it('is there where it is bought, and the other places have none of it', () => {
    expect(newGame(4, undefined, 'canterbury').water).not.toBeNull();
    for (const place of PLACE_IDS.filter((one) => one !== 'canterbury')) {
      const state = newGame(4, undefined, place), before = copy(state);
      for (const command of [{ type: 'bid', lots: 1, offer: 2 }, { type: 'tanker' }, { type: 'straw', blocks: [0, 1] }, { type: 'buy', what: 'pond' }] satisfies Command[]) for (const season of [0, 1]) { state.season = season; apply(state, command); }
      state.season = 0; expect(state).toEqual(before);
    }
  });
});

describe('an offer for water', () => {
  it('costs what the plan says, and more when the river is low', () => {
    expect(([0, 1, 2] as const).map((outlook) => usualPrice({ outlook, dry: 0 }))).toEqual([800, 900, 1_100]);
    expect(([0, 1, 2] as const).map((offer) => offerPrice({ outlook: 1, dry: 0 }, offer))).toEqual([765, 990, 1_170]);
    // Two lots for six blocks, as on the card in the plan.
    expect([2 * offerPrice({ outlook: 2, dry: 1 }, 1), 2 * blocksALot({ dry: 1 })]).toEqual([3_388, 6]);
  });
  it.each([0, 1, 2] as const)('wins as often as its button says, and is paid only then: %d', (offer) => {
    let won = 0; const N = 4_000;
    for (let rng = 0; rng < N; rng += 1) { const state = orchard({ outlook: 2 }, rng * 7919), { cash } = state; apply(state, { type: 'bid', lots: 2, offer }); if (state.water.bid?.won === true) won += 1; expect([state.water.lots, cash - state.cash]).toEqual(state.water.bid?.won === true ? [2, 2 * offerPrice(state.water, offer)] : [0, 0]); }
    expect(Math.abs(won / N - offerWins(offer))).toBeLessThan(0.03); expect(offerWins(offer)).toBeCloseTo([0.25, 2 / 3, 1][offer] ?? NaN, 2);
  });
  it('is made once a spring, in whole lots up to three, and never on credit', () => {
    const state = orchard(); expect([0, 1, 3, 4, 1.5, NaN].map((lots) => canBid(state, lots, 1))).toEqual([false, true, true, false, false, false]); expect(canBid(state, 1, 3 as Offer)).toBe(false);
    expect(canBid({ ...state, cash: 900 }, 1, 2)).toBe(false); expect(canBid({ ...state, season: 25 }, 1, 1)).toBe(false);
    apply(state, { type: 'bid', lots: 1, offer: 0 }); expect(canBid(state, 1, 2)).toBe(false);
  });
  it('leaves nothing of what the neighbours bid', () => { const state = orchard(); apply(state, { type: 'bid', lots: 1, offer: 0 }); expect(Object.keys(state.water).sort()).toEqual(['bid', 'dry', 'full', 'lots', 'outlook', 'pond', 'straw', 'summers', 'tanker', 'watered']); expect(Object.keys(state.water.bid ?? {}).sort()).toEqual(['lots', 'offer', 'won']); });
});

describe('a summer', () => {
  it('is told by nothing before it is over', () => {
    const skies = new Set<string>();
    for (let rng = 0; rng < 60; rng += 1) { const state = orchard({ outlook: 2 }, rng * 101); next(state); expect([seasonOf(state.season), state.sky, state.perks.forecast]).toEqual(['summer', 'fair', null]); apply(state, { type: 'end' }); skies.add(state.sky); }
    expect([...skies].sort()).toEqual(['dry', 'fair', 'wet']);
  });
  it('runs the pipes to so many blocks, the best as far as is known, for one labour in ten blocks', () => {
    const state = orchard(); apply(state, { type: 'bid', lots: 3, offer: 2 });
    // One is known to be poor, and one is bare. What nobody has tested stays unknown to the pipes too.
    block(state, 0).known = { ...block(state, 0).known, roots: { lo: 5, hi: 15, at: 20 } }; Object.assign(block(state, 1), { tree: null, stock: null, planted: null }); block(state, 2).roots = 1;
    next(state); expect(state.water.watered).toHaveLength(15); expect(state.water.watered).not.toContain(0); expect(state.water.watered).not.toContain(1); expect(state.water.watered).toContain(2); expect(state.labour).toBe(3);
  });
  it('makes thirsty only what had no water, and takes less from blocks under straw', () => {
    const state = orchard({ pond: true, full: true }); next(state); const strawed = state.blocks.filter((one) => canStraw(state, one)).map(({ id }) => id).slice(0, 5), { labour, cash } = state;
    apply(state, { type: 'straw', blocks: strawed }); expect([labour - state.labour, cash - state.cash]).toEqual([1, 100]); expect(strawBill(6)).toEqual({ labour: 2, cash: 120 });
    const twin = copy(state); summer(state, true);
    for (const one of state.blocks) { const has = state.water.watered.includes(one.id), straw = strawed.includes(one.id); expect(one.thirsty).toBe(!has); expect(thirstShare(state, one)).toBe(has ? 1 : straw ? 0.55 : 0.25); }
    // Both lose roots before they grow, so what is missing is a little more than the points themselves.
    const [wet = 0, none = 0, some = 0] = [state.water.watered[0], state.blocks.find(({ id, thirsty }) => thirsty && !strawed.includes(id))?.id, strawed[0]].map((id) => block(state, id ?? -1).roots - block(twin, id ?? -1).roots);
    expect(wet).toBeGreaterThan(some); expect(some).toBeGreaterThan(none); expect(none).toBeLessThan(0);
    expect(state.water.summers.at(-1)).toMatchObject({ year: 6, dry: true, pond: true, watered: 10, straw: 5, thirsty: 10 }); expect([state.water.dry, state.water.full]).toEqual([1, false]);
  });
  it('keeps the straw until the winter is over', () => {
    const state = orchard(); next(state); apply(state, { type: 'straw', blocks: [0, 1, 2, 3, 4] }); summer(state, true);
    const one = block(state, 0); state.season = 27; expect(bearsOf(state, one).black).toBeCloseTo(bearsOf({ ...state, water: { ...state.water, straw: [] } }, one).black * (0.55 / 0.25), 6);
    state.cards = ['rest', 'rest']; state.season = 25; apply(state, { type: 'card', pick: 0 }); for (let guard = 0; state.season < 28 && guard < 40; guard += 1) { apply(state, { type: 'goOn' }); next(state); apply(state, { type: 'lifeline', way: 'share' }); } expect([state.season, state.water.straw]).toEqual([28, []]);
  });
  it('harms old oak half as much, and no tree that has water', () => {
    const lost = (tree: 'hazel' | 'oak', planted: number): number => { const state = orchard(); for (const one of state.blocks) Object.assign(one, { tree, planted }); next(state); const dry = copy(state); summer(dry, true); const fair = copy(state); summer(fair, false); return block(fair, 0).roots - block(dry, 0).roots; };
    const old = lost('oak', 3), young = lost('oak', 20), hazel = lost('hazel', 3); expect(young).toBeGreaterThan(old + 2); expect(Math.abs(young - hazel)).toBeLessThan(1.5);
  });
  it('leaves no block that had no water unharmed, for whoever counts on something else, and no card gives it any', () => {
    const state = orchard(); next(state); summer(state, true); expect(state.blocks.filter(({ tree, thirsty }) => tree !== null && !thirsty)).toEqual([]);
    // The rain tank of the other places would water all of it for nothing.
    for (const season of [0, 2, 3, 20, 22, 23]) { expect(CARDS.tank.when({ ...orchard(), season })).toBe(false); expect(CARDS.tank.when({ ...newGame(1), season })).toBe(true); }
  });
  it('takes a tanker only after an offer that failed, on the outlook alone', () => {
    const state = orchard({ bid: { lots: 1, offer: 0, won: false } }); next(state); expect(canCallTanker(state)).toBe(true); const { cash } = state; apply(state, { type: 'tanker' }); expect([cash - state.cash, state.water.watered.length, canCallTanker(state)]).toEqual([1_800, 3, false]);
    const other = orchard(); apply(other, { type: 'bid', lots: 1, offer: 2 }); next(other); expect(canCallTanker(other)).toBe(false);
    const quiet = orchard(); next(quiet); expect(canCallTanker(quiet)).toBe(false);
  });
  it.each([0, 1])('brings no tanker to whoever parted with the only lot, by answer %d', (choice) => {
    const state = orchard({ outlook: 2, dry: 1 }); apply(state, { type: 'bid', lots: 1, offer: 2 }); next(state); begin(state, 'neighbour'); apply(state, { type: 'answer', choice }); apply(state, { type: 'guess', label: 'true' }); apply(state, { type: 'goOn' });
    expect([state.phase, state.water.lots, canCallTanker(state)]).toEqual(['work', 0, false]); const { cash } = state; apply(state, { type: 'tanker' }); expect([state.cash, state.water.tanker, state.water.watered]).toEqual([cash, false, []]);
  });
  it('gives the water of a cleared block to the next one, for no labour, and the tanker still comes for whoever is dry', () => {
    // Fifteen blocks, ten with water from the pond, three from the tanker, and two with neither.
    const state = orchard({ outlook: 2, pond: true, full: true }); for (const one of state.blocks.slice(15)) one.tree = null;
    state.water.bid = { lots: 1, offer: 0, won: false }; next(state); state.season = 25; state.phase = 'work'; state.labour = 5; apply(state, { type: 'tanker' }); expect(state.water.watered).toHaveLength(13);
    apply(state, { type: 'straw', blocks: state.blocks.filter(({ id, tree }) => tree !== null && !state.water.watered.includes(id)).map(({ id }) => id) }); expect(state.water.straw).toHaveLength(2);
    const [gone, before] = [state.water.watered.slice(0, 5), state.labour]; apply(state, { type: 'job', job: 'clear', blocks: gone }); expect(before - state.labour).toBe(billOf(state, 'clear', 5).labour);
    const stand = state.blocks.filter(({ tree }) => tree !== null).map(({ id }) => id); expect(stand).toHaveLength(10); expect([...state.water.watered].sort((a, b) => a - b)).toEqual(stand); expect(state.water.straw).toEqual([]);
    summer(state, true); expect(state.water.summers.at(-1)).toMatchObject({ watered: 10, straw: 0, thirsty: 0 });
  });
  it('waters ten of eleven blocks from a pond, and all ten once one of them is cleared', () => {
    const state = orchard({ pond: true, full: true }); for (const one of state.blocks.slice(11)) one.tree = null; state.water.bid = { lots: 1, offer: 0, won: false }; next(state);
    const dry = state.blocks.find(({ id, tree }) => tree !== null && !state.water.watered.includes(id))?.id ?? NaN; expect(state.water.watered).toHaveLength(10);
    apply(state, { type: 'job', job: 'clear', blocks: state.water.watered.slice(0, 1) }); expect(state.water.watered).toHaveLength(10); expect(state.water.watered).toContain(dry);
  });
  it('takes straw off with the trees, and waters nothing after the summer is over', () => {
    const state = orchard({ pond: true, full: true }); next(state); const [first = NaN] = state.water.watered, straw = state.blocks.filter(({ id }) => !state.water.watered.includes(id)).slice(0, 5).map(({ id }) => id); apply(state, { type: 'straw', blocks: straw }); expect(state.water.straw).toEqual(straw);
    apply(state, { type: 'job', job: 'clear', blocks: straw.slice(0, 1) }); expect(state.water.straw).toEqual(straw.slice(1)); next(state); expect(state.season).toBe(26);
    apply(state, { type: 'job', job: 'clear', blocks: [first] }); expect(state.water.watered).toHaveLength(9); expect(state.water.watered).not.toContain(first);
  });
  it('fills a pond by rain or storm only, and empties it', () => {
    const state = orchard({ pond: true }); state.sky = 'fair'; next(state); expect(state.water.full).toBe(false);
    for (const sky of ['wet', 'storm'] as const) { const one = orchard({ pond: true }); one.sky = sky; next(one); expect([one.water.full, one.water.watered.length]).toEqual([true, 10]); apply(one, { type: 'end' }); expect(one.water.full).toBe(false); }
  });
  it('counts at other places as it did', () => { const state = newGame(3), one = { id: 0, tree: 'hazel', thirsty: true } as const; expect(thirstShare(state, one)).toBe(TREES.hazel.thirst); });
});

describe('the odds', () => {
  it('of each outlook are kept over many summers, and droughts run on', () => {
    const seen = [[0, 0], [0, 0], [0, 0]], after = [[0, 0, 0], [0, 0, 0]];
    for (let seed = 1; seed <= 900; seed += 1) { const state = newGame(seed, undefined, 'canterbury'); randomRun(seed, apply, state); state.water?.summers.forEach(({ outlook, dry, low }) => { const row = seen[outlook], from = after[low ? 1 : 0]; if (row !== undefined && from !== undefined) { row[0] = (row[0] ?? 0) + 1; row[1] = (row[1] ?? 0) + (dry ? 1 : 0); from[outlook] = (from[outlook] ?? 0) + 1; } }); }
    WATER.dry.forEach((chance, outlook) => { const [all = 0, dry = 0] = seen[outlook as Outlook] ?? []; expect(all).toBeGreaterThan(1_000); expect(Math.abs(dry / all - chance)).toBeLessThan(0.03); });
    WATER.outlook.forEach((row, low) => { const counts = after[low] ?? [], all = counts.reduce((a, b) => a + b, 0); row.forEach((chance, outlook) => { expect(Math.abs((counts[outlook] ?? 0) / all - chance)).toBeLessThan(0.03); }); });
  }, 120_000);
});

describe('the goal of two winters', () => {
  it('counts any two that came to 30 kg, with the loan cleared', () => {
    const state = orchard(), kgs = (...of: number[]): boolean => { state.years.forEach((year, i) => { year.kg = of[i] ?? 0; }); return goalMet(state); };
    state.loan = 0; state.bestKg = 80; expect([kgs(0, 0, 31), kgs(0, 30, 29.99, 0), kgs(0, 30, 0, 4, 45)]).toEqual([false, false, true]); state.loan = 1; expect(kgs(30, 30)).toBe(false);
  });
});

describe('its events and cards', () => {
  it('bring the farmer next door only after a dry summer, when another is likely and there is a lot to ask for', () => {
    const asks = (more: Partial<Water>, also: Partial<GameState> = {}): boolean => happens({ ...orchard({ outlook: 2, dry: 1, lots: 2, ...more }), season: 25, seen: ['pigs'], ...also }) === 'neighbour';
    expect([asks({}), asks({ dry: 0 }), asks({ outlook: 1 }), asks({ lots: 0 })]).toEqual([true, false, false, false]); expect(happens({ ...newGame(4), season: 25, lastEvent: 24 })).toBeNull();
    // The pigs of the coming autumn go first, and no two seasons running have an event.
    expect([asks({}, { seen: [] }), asks({}, { lastEvent: 24 }), asks({}, { lastEvent: 23 })]).toEqual([false, false, true]);
  });
  it.each([[0, 1, 1, 0], [1, 1, 0, 1_540], [2, 2, 0, 0]] as const)('do what the button says about the lot: %d', (choice, lots, name, money) => {
    const state = orchard({ outlook: 2, dry: 1 }); apply(state, { type: 'bid', lots: 2, offer: 2 }); next(state); expect(state.water.watered).toHaveLength(6); const { cash, reputation } = state;
    begin(state, 'neighbour'); apply(state, { type: 'answer', choice }); expect([state.water.lots, state.water.watered.length, state.reputation - reputation, state.cash - cash]).toEqual([lots, lots * 3, name, money]); expect(reachOf(state.water)).toBe(lots * 3); expect(isRun(JSON.parse(JSON.stringify(state)))).toBe(true);
  });
  it('sell no well and no forecast here', () => { const state = orchard(); expect([CARDS.bore.when(state), CARDS.almanac.when(state)]).toEqual([false, false]); });
});

describe('a save', () => {
  it('is sound after anything that is pressed', () => {
    for (let seed = 1; seed <= 25; seed += 1) randomRun(seed, (state, command) => { apply(state, command); if (state.phase !== 'over' && !isRun(JSON.parse(JSON.stringify(state)))) throw new Error(`seed ${seed}, season ${state.season}, after ${command.type}`); }, newGame(seed, undefined, 'canterbury'));
  });
  it.each<[string, (state: GameState & { water: Water }) => void]>([
    ['more lots than there are', ({ water }) => { water.lots = 4; water.bid = { lots: 4, offer: 1, won: true }; }], ['lots that nobody won', ({ water }) => { water.lots = 1; water.bid = { lots: 1, offer: 1, won: false }; }], ['a full pond that was never dug', ({ water }) => { water.full = true; }],
    ['a block with water and straw', ({ water }) => { water.watered = [3]; water.straw = [3]; }], ['a block that is not there', ({ water }) => { water.watered = [BLOCKS]; }], ['a summer too few', ({ water }) => { water.summers.pop(); }], ['more dry summers than summers', ({ water }) => { water.dry = 7; }], ['no known outlook', ({ water }) => { water.outlook = 3 as Outlook; }],
    ['no water where it is bought', (state) => { Object.assign(state, { water: null }); }], ['water where it is not', (state) => { Object.assign(state, { place: 'gisborne' }); }],
  ])('is turned away with %s', (_, damage) => { const state = orchard(); expect(isRun(JSON.parse(JSON.stringify(state)))).toBe(true); damage(state); expect(isRun(JSON.parse(JSON.stringify(state)))).toBe(false); });
});
