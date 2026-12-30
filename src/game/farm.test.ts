import { beforeEach, describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import { BLOCKS, FARM, seasonOf, THINGS, type Thing } from './content';
import { asksOf, backAt, canGraze, costOf, farmEnds, has, isGrown, isSettled, jarsOf, NO_FARM, priceAt, stormBill, winterWorth } from './farm';
import { newGame } from './newGame';
import { marksOf, worthOf, type Marks } from './photo';
import { isRun } from './saved';
import { workedOn } from './stars';
import { isState, type GameState } from './state';
import { apply } from './step';
import { randomRun } from './testing';

let state: GameState;
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
/** On to the next season, whatever is asked. */
function next(run = state): void {
  const { season } = run;
  for (let i = 0; i < 40 && run.season === season; i += 1) switch (run.phase) {
    case 'work': apply(run, { type: 'end' }); break;
    case 'evening': apply(run, { type: 'card', pick: 0 }); break;
    case 'event': apply(run, run.event?.step === 'ask' ? { type: 'answer', choice: 0 } : run.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); break;
    case 'lifeline': apply(run, { type: 'lifeline', way: 'share' }); break;
    default: apply(run, { type: 'stay' });
  }
}
const calm = (run: GameState): void => { for (let i = 0; i < 9 && run.phase === 'event'; i += 1) apply(run, run.event?.step === 'ask' ? { type: 'answer', choice: 0 } : run.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); };
/** To the season with that number, with money enough. */
function to(season: number, run = state): void { while (run.season < season) { run.cash = 100_000; next(run); } calm(run); run.cash = 100_000; }
const put = (what: Thing | null, at = 0): void => { apply(state, { type: 'place', at, what }); };
beforeEach(() => { state = newGame(11); });

describe('a place beside the orchard', () => {
  it('is empty until the spring of year 1, and then takes each thing once, for its price and no labour', () => {
    to(3); put('hives'); expect(state.farm).toEqual(NO_FARM());
    to(4); const { labour, cash } = state; put('hives'); put('hives', 1); expect(state.farm.places).toEqual([{ what: 'hives', since: 4 }, null]);
    put('sheep', 1); expect([state.cash, state.labour]).toEqual([cash - 600, labour]); expect(state.farm.boxes).toBe(2); expect(isState(state)).toBe(true);
  });
  it('is not to be had without the money, nor for anything odd', () => {
    to(4); state.cash = 299; for (const what of THINGS) put(what); for (const at of [-1, 2, 0.5, NaN]) put('sheep', at); state.cash = 5_000; put('toString' as Thing); put(null);
    expect(state.farm).toEqual(NO_FARM()); expect(state.cash).toBe(5_000);
  });
  it('is changed only in a later spring, for half of what the old thing cost, and nothing for trees', () => {
    to(4); put('hives'); put('shelter', 1); expect(costOf(state, 0, 'sheep')).toBeNull(); to(5); expect(costOf(state, 0, 'sheep')).toBeNull(); to(8);
    expect([costOf(state, 0, 'sheep'), costOf(state, 0, null), costOf(state, 1, 'sheep'), costOf(state, 1, null)]).toEqual([150, -150, 300, 0]);
    expect([isSettled(state, 0), backAt(state, 0), backAt(state, 1)]).toEqual([false, 150, 0]); state.cash = 0; expect([costOf(state, 0, 'sheep'), priceAt(state, 0, 'sheep')]).toEqual([null, 150]); state.cash = 1000;
    const { cash } = state; put('sheep'); expect(state.cash).toBe(cash - 150); expect([has(state, 'hives'), state.farm.boxes, state.farm.crowded]).toEqual([false, 0, false]);
  });
  it('keeps away the cards of other people’s bees and sheep', () => {
    to(8); expect([CARDS.honey.when(state), CARDS.sheep.when(state)]).toEqual([true, state.blocks.some(({ tree }) => tree !== null)]);
    for (const block of state.blocks) block.tree = 'hazel'; expect(CARDS.sheep.when(state)).toBe(true); put('hives'); put('sheep', 1); expect([CARDS.honey.when(state), CARDS.sheep.when(state)]).toEqual([false, false]);
    // The neighbour's sheep come in among one's own there.
    expect(CARDS.sheep.when({ ...state, place: 'canterbury' })).toBe(true);
  });
});
describe('the hives', () => {
  beforeEach(() => { to(4); put('hives'); });
  /** The summer's question answered so, under such a sky. */
  const jars = (take: readonly number[] | null, sky: GameState['sky'] = 'fair', ripe = 5): number => { to(6 - 1); state.farm.frames = Array.from({ length: 8 }, (_, at) => at < ripe); state.farm.weak = false; if (take !== null) apply(state, { type: 'honey', take }); state.sky = sky; apply(state, { type: 'end' }); return state.farm.jars; };
  it('give seven jars a box for five ripe frames, half for open ones, and less in a dry or a wet summer', () => { expect(jars([0, 1, 2, 3, 4])).toBe(14); });
  it.each([['dry', 10], ['wet', 8]] as const)('give less when it is %s', (sky, of) => { expect(jars([0, 1, 2, 3, 4], sky)).toBe(of); });
  it('count an open frame half, and are weak next year if fewer than three are left', () => { expect(jars([0, 1, 2, 3, 4, 5, 6, 7])).toBe(18); expect(state.farm.tired).toBe(true); to(8); expect([state.farm.weak, state.farm.tired, state.farm.crowded]).toEqual([true, false, false]); });
  it('have three frames taken when nobody comes, and are none the worse for it', () => { expect(jars(null)).toBe(8); expect(state.farm.tired).toBe(false); });
  it('say nothing of the jars before the summer is over, and are asked once', () => { to(5); const { cash } = state; expect(state.farm.frames).toHaveLength(8); apply(state, { type: 'honey', take: [0, 0, 9] }); expect(state.farm.frames).not.toBeNull(); apply(state, { type: 'honey', take: [0] }); apply(state, { type: 'honey', take: [1, 2] }); expect([state.farm.frames, state.farm.jars, state.cash]).toEqual([null, 0, cash]); expect((state.farm.taken?.ripe ?? 0) + (state.farm.taken?.open ?? 0)).toBe(1); });
  it('have four, five or six ripe frames, in any of the eight', () => {
    const many = new Set<number>(), where = new Set<number>();
    for (let seed = 0; seed < 60; seed += 1) { state = newGame(seed); to(4); put('hives'); to(5); const { frames } = state.farm; expect(frames).toHaveLength(8); many.add(frames?.filter(Boolean).length ?? 0); frames?.forEach((ripe, at) => { if (ripe) where.add(at); }); }
    expect([...many].sort()).toEqual([...FARM.ripe]); expect(where.size).toBe(8);
  });
  it('sell now or in winter, and for less at a stand that nobody looks after', () => {
    jars([0, 1, 2, 3, 4]); next(); calm(state); const { cash } = state; expect([seasonOf(state.season), state.farm.jars]).toEqual(['autumn', 14]);
    apply(state, { type: 'shelf', keep: 15 }); expect(state.cash).toBe(cash); apply(state, { type: 'shelf', keep: 10 }); expect(state.cash).toBe(cash + 32); apply(state, { type: 'shelf', keep: 0 }); expect(state.farm.jars).toBe(10);
    next(); expect([seasonOf(state.season), state.farm.jars]).toEqual(['winter', 10]); const year = state.years.at(-1); if (year === undefined) throw new Error('no year'); year.kg = 7.9;
    apply(state, { type: 'end' }); expect(state.news).toContainEqual({ what: 'Honey', amount: 3 * 12 + 7 * 5 }); expect([state.farm.jars, state.farm.minded]).toEqual([0, false]);
  });
  it('go along with truffle in winter, one for every two kilos', () => {
    expect([[14, 0], [14, 1.99], [14, 2], [14, 27.9], [14, 28], [14, 500], [0, 50]].map(([many = 0, kg = 0]) => winterWorth(many, kg))).toEqual([70, 70, 77, 161, 168, 168, 0]);
    // Fourteen are worth keeping from twelve kilos on.
    expect(winterWorth(14, 11.9)).toBeLessThan(14 * FARM.honey); expect(winterWorth(14, 12)).toBeGreaterThanOrEqual(14 * FARM.honey);
  });
  it('that are over from the autumn sell for a fifth less in winter too, if nobody looks after them', () => { to(6); state.farm.jars = 30; apply(state, { type: 'end' }); expect(state.farm.jars).toBe(5); next(); apply(state, { type: 'end' }); expect(state.news).toContainEqual({ what: 'Honey', amount: 5 * 5 * 0.8 }); expect(state.farm.jars).toBe(0); });
  it('sell all at four fifths of the price when nobody comes, and leave none', () => { jars([0, 1, 2, 3, 4]); next(); calm(state); apply(state, { type: 'end' }); expect(state.news).toContainEqual({ what: 'Honey', amount: Math.round(14 * 8 * 0.8) }); expect(state.farm.jars).toBe(0); });
  it('need room when they are crowded, or half of them may leave', () => {
    to(8); state.farm.crowded = true; const { cash } = state; apply(state, { type: 'box' }); apply(state, { type: 'box' }); expect([state.cash, state.farm.boxes, state.farm.crowded]).toEqual([cash - 40, 3, false]);
    state.farm.crowded = true; apply(state, { type: 'box' }); expect(state.farm.boxes).toBe(3);
    let left = 0; for (let seed = 0; seed < 100; seed += 1) { const run = copy(state); run.rng = seed * 7_919; run.farm.crowded = true; apply(run, { type: 'end' }); expect(run.farm.crowded).toBe(false); left += Number(run.farm.weak); } expect(left).toBeGreaterThan(30); expect(left).toBeLessThan(70);
  });
});
describe('the sheep', () => {
  const plant = (): void => { for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, roots: 60, unsoured: 60, room: 90, ph: 7.9, tended: false }); };
  it('graze ten blocks in spring, which count as weeded and lose a little of their roots', () => {
    to(4); plant(); put('sheep'); const { labour, cash } = state; apply(state, { type: 'graze', blocks: Array.from({ length: 11 }, (_, id) => id) }); expect(state.farm.grazed).toBe(false);
    apply(state, { type: 'graze', blocks: [0, 1, 2, 2, 99] }); expect(state.blocks.filter(({ tended }) => tended).map(({ id }) => id)).toEqual([0, 1, 2]); expect(state.blocks[0]).toMatchObject({ roots: 60 - FARM.tread, unsoured: 60 - FARM.tread }); expect([state.labour, state.cash]).toEqual([labour, cash]);
    apply(state, { type: 'graze', blocks: [5] }); expect(state.blocks[5]?.tended).toBe(false);
  });
  it('choose ten themselves when nobody does, and stay off the orchard in every other season', () => {
    to(4); plant(); put('sheep'); apply(state, { type: 'end' }); expect(state.blocks.filter(({ tended }) => tended)).toHaveLength(10);
    for (const season of [5, 6, 7]) { to(season); state.farm.grazed = false; expect(canGraze(state)).toBe(false); const before = copy(state.blocks); apply(state, { type: 'graze', blocks: [0] }); expect(state.blocks).toEqual(before); }
  });
  it('keep to the same ten blocks when nobody says where, and leave chance alone', () => {
    to(4); plant(); put('sheep'); const went = (): readonly number[] => { const end = copy(state); farmEnds(end); expect(end.rng).toEqual(state.rng); return end.blocks.filter(({ roots }, id) => roots < (state.blocks[id]?.roots ?? 0)).map(({ id }) => id); };
    const first = went(); expect(first).toHaveLength(10); to(8); for (const block of state.blocks) if (block.tree !== null) block.roots = 50; expect(went()).toEqual(first);
  });
  it('left alone, go only where nobody has weeded, and nowhere once all is', () => {
    const went = (weeded: readonly number[]): readonly number[] => { state = newGame(11); to(4); plant(); put('sheep'); for (const id of weeded) { const block = state.blocks[id]; if (block) block.tended = true; } const before = copy(state.blocks); farmEnds(state); return state.blocks.filter(({ roots }, id) => roots < (before[id]?.roots ?? 0)).map(({ id }) => id); }, all = Array.from({ length: BLOCKS }, (_, id) => id);
    expect(went([0, 1, 5])).toEqual([2, 3, 4, 6, 7, 8, 9, 10, 11, 12]); expect(went(all.slice(0, 17))).toEqual([17, 18, 19]); expect(went(all)).toEqual([]);
    to(4); expect(asksOf(state)).not.toContain('graze'); apply(state, { type: 'graze', blocks: [0] }); expect(state.farm.grazed).toBe(false);
  });
  it('graze three blocks in dry country, by hand as by themselves', () => {
    state = newGame(11, undefined, 'canterbury'); to(4); plant(); put('sheep'); apply(state, { type: 'graze', blocks: [0, 1, 2, 3] }); expect(state.farm.grazed).toBe(false); const alone = copy(state); farmEnds(alone); expect(alone.blocks.filter(({ tended }) => tended)).toHaveLength(3);
    apply(state, { type: 'graze', blocks: [4, 5, 6] }); expect(state.blocks.filter(({ tended }) => tended).map(({ id }) => id)).toEqual([4, 5, 6]);
  });
  it('can still be sent by hand to a block that is weeded', () => { to(4); plant(); put('sheep'); const block = state.blocks[3]; if (block) block.tended = true; apply(state, { type: 'graze', blocks: [3, 4] }); expect(state.blocks[3]?.roots).toBe(60 - FARM.tread); });
  it('do not make a block of the old orchard one that was worked on', () => { state = newGame(11, undefined, 'plenty'); to(4); put('sheep'); apply(state, { type: 'graze', blocks: [0, 1, 2] }); expect(state.farm.grazed).toBe(true); expect(workedOn(state)).toBe(0); });
});
describe('the shelter trees', () => {
  it('halve the bill of a storm once they are grown, and never before', () => {
    to(4); put('shelter'); for (let season = 5; season <= 13; season += 1) { to(season); expect([isGrown(state), stormBill(state, 5_000), stormBill(state, 500)], String(season)).toEqual(season < 12 ? [false, 5_000, 500] : [true, 2_500, 250]); }
    state.sky = 'storm'; apply(state, { type: 'end' }); expect(state.news.find(({ what }) => what === 'Storm repairs')?.amount).toBe(state.storm === state.season ? -2_500 : -250);
  });
  it('bring the hives a quarter more', () => { to(4); put('hives'); const all = { ripe: 5, open: 0 }; state.sky = 'fair'; expect(jarsOf(state, all)).toBe(14); state.farm.places[1] = { what: 'shelter', since: 0 }; state.season = 8; expect(jarsOf(state, all)).toBe(18); });
});
describe('the farm as a whole', () => {
  it('asks chance for nothing that is not there', () => { const other = newGame(11); while (state.season < 30) { state.cash = other.cash = 100_000; next(); next(other); expect(state.rng).toBe(other.rng); expect(state.farm).toEqual(NO_FARM()); } });
  it('has one thing for the hands in a season: where there is honey, no animal comes', () => {
    let harvests = 0; for (let seed = 0; seed < 40; seed += 1) { state = newGame(seed); to(4); put('hives'); while (state.season < 30) { to(state.season + 1); if (state.farm.frames !== null) { harvests += 1; expect(state.wild.visit).toBeNull(); } } } expect(harvests).toBeGreaterThan(200);
  });
  it('sells postcards of a picture, once, for each thing that the paper pays for', () => { to(6); state.wild.visit = { kind: 'weka', seed: 3 }; const { cash } = state; let at = 0; while (marksOf(3, { nearer: null, at }) === null || worthOf(marksOf(3, { nearer: null, at }) as Marks) === 0) at += 1; apply(state, { type: 'photo', nearer: null, at }); const marks = state.wild.photos.weka?.marks ?? 0; expect(marks).toBeGreaterThan(0); expect(state.news).toContainEqual({ what: 'Postcards', amount: marks * 5 }); expect(state.cash).toBe(cash + marks * 45); });
  it('is looked at field by field in a save', () => {
    to(4); put('hives'); put('sheep', 1); expect(isState(state)).toBe(true); const { farm } = state, hives = { what: 'hives', since: 4 };
    for (const bad of [null, { ...farm, places: [null] }, { ...farm, places: [hives, hives] }, { ...farm, places: [{ what: 'hens', since: 4 }, null] }, { ...farm, boxes: 4 }, { ...farm, frames: [true] }, { ...farm, taken: { ripe: 9, open: 0 } }, { ...farm, jars: -1 }]) expect(isState({ ...state, farm: bad })).toBe(false);
  });
  it('is refused in a save where its parts cannot be together', () => {
    to(5); expect(isRun(state)).toBe(true); const none = NO_FARM(), hives = { ...none, places: [{ what: 'hives', since: 4 }, null], boxes: 2 }, frames = Array.from({ length: 8 }, () => true);
    for (const good of [none, hives, { ...hives, frames }, { ...hives, crowded: true }, { ...hives, taken: { ripe: 6, open: 2 } }, { ...none, jars: 9 }, { ...none, places: [{ what: 'sheep', since: 5 }, null] }]) expect(isRun({ ...state, farm: good })).toBe(true);
    for (const bad of [{ ...none, frames }, { ...none, crowded: true }, { ...none, taken: { ripe: 1, open: 0 } }, { ...none, boxes: 1 }, { ...hives, boxes: 0 }, { ...hives, taken: { ripe: 5, open: 4 } }, { ...hives, frames, taken: { ripe: 1, open: 0 } }, { ...none, places: [{ what: 'sheep', since: 6 }, null] }, { ...none, places: [null, { what: 'sheep', since: 3 }] }]) expect(isRun({ ...state, farm: bad })).toBe(false);
  });
  it('is never refused as anybody has played it', () => {
    let hives = 0, taken = 0; for (let seed = 0; seed < 150; seed += 1) for (const place of ['gisborne', 'plenty'] as const) randomRun(seed, (run, command) => {
      apply(run, command); hives += Number(run.farm.boxes > 0); taken += Number(run.farm.taken !== null);
      if (!isRun(run)) throw new Error(`${place} ${seed}, season ${run.season}, after ${JSON.stringify(command)}: ${JSON.stringify(run.farm)}`);
    }, newGame(seed, undefined, place));
    expect(hives).toBeGreaterThan(1_000); expect(taken).toBeGreaterThan(100);
  });
});
