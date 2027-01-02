import { describe, expect, it } from 'vitest';
import { FIRE } from './content';
import { canPrepare, foretellDanger, oddsOf, prepare, savedBy, strikes } from './disaster';
import { cropOf, isRinged } from './ground';
import { newGame } from './newGame';
import type { Danger, GameState, Outlook } from './state';
import { apply } from './step';

type Exposed = GameState & { danger: Danger };
function orchard(seed: number, year: number, season = 0, place: 'manjimup' | 'quercy' = 'manjimup'): Exposed {
  const state = newGame(seed, undefined, place), { danger } = state; if (danger === null) throw new Error('no danger');
  Object.assign(state, { season: year * 4 + season, cash: 30_000, labour: 5, years: Array.from({ length: year + 1 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) });
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', roots: 90, room: 95, unsoured: 90, rival: 0, ph: 7.9, water: 60 });
  return { ...state, danger };
}
/** The end of a summer in which it comes, with a strip or without. */
function burnt(ready: boolean): Exposed { for (let seed = 1; ; seed += 1) { const state = orchard(seed, 5, 1); Object.assign(state.danger, { outlook: 2, ready }); strikes(state); if (state.danger.struck !== null) return state; } }

describe('a fire', () => {
  it('has a forecast that keeps its odds, and one that comes as often as the plan says', () => {
    const N = 30_000, told = [0, 0, 0], came = [0, 0, 0];
    for (let seed = 1; seed <= N; seed += 1) { const state = orchard(seed, 4); foretellDanger(state); const { outlook } = state.danger; if (outlook === null) expect.fail('nothing foretold'); state.season += 1; expect(oddsOf(state)).toBe(FIRE.odds[outlook]); told[outlook] = (told[outlook] ?? 0) + 1; strikes(state); if (state.danger.struck !== null) came[outlook] = (came[outlook] ?? 0) + 1; }
    for (const outlook of [0, 1, 2] as const) { expect(Math.abs((told[outlook] ?? 0) / N - FIRE.outlook[outlook])).toBeLessThan(0.01); expect(Math.abs((came[outlook] ?? 0) / (told[outlook] ?? 1) - FIRE.odds[outlook]), String(outlook)).toBeLessThan(0.03); }
  });
  it('is not foretold before its first year, nor after it has been, nor where there is none', () => {
    for (let year = 0; year < FIRE.from; year += 1) { const state = orchard(1, year); foretellDanger(state); expect(state.danger.outlook).toBeNull(); expect(oddsOf(state)).toBeNull(); strikes(state); expect(state.danger.struck).toBeNull(); }
    const after = burnt(false); after.season += 3; foretellDanger(after); expect(after.danger.outlook).toBeNull(); expect(newGame(1).danger).toBeNull();
  });
  it('is the same whatever anybody does, and moves no other dice', () => {
    for (let seed = 1; seed <= 200; seed += 1) { const one = orchard(seed, 5), other = orchard(seed, 5); other.rng = seed * 31; const { rng } = one; foretellDanger(one); foretellDanger(other); expect(other.danger.outlook).toBe(one.danger.outlook); strikes(one); prepare(other); strikes(other); expect(one.rng).toBe(rng); expect(other.danger.struck === null).toBe(one.danger.struck === null); }
  });
  it('is prepared for in spring, once, for a labour and its price, which nobody pays who has it not', () => {
    const state = orchard(1, 4); expect(canPrepare(state)).toBe(false); state.danger.outlook = 1; expect(canPrepare(state)).toBe(true);
    for (const more of [{ labour: 0 }, { cash: FIRE.prepare.cost - 1 }, { season: 17 }]) { const cannot = { ...state, ...more }; expect(canPrepare(cannot)).toBe(false); }
    apply(state, { type: 'prepare' }); expect([state.labour, state.cash, state.danger.ready]).toEqual([4, 30_000 - FIRE.prepare.cost, true]); const before = JSON.stringify(state); apply(state, { type: 'prepare' }); expect(JSON.stringify(state)).toBe(before);
  });
  it('takes the two rows along the forest, two blocks of the third and its whole bill, and with a strip three blocks of the first row', () => {
    const open = burnt(false), ready = burnt(true), bill = (state: GameState): number => 30_000 - state.cash;
    expect(open.danger.struck).toMatchObject({ year: 5, outlook: 2, ready: false }); expect(open.danger.struck?.blocks).toHaveLength(FIRE.blocks[0]); expect(open.danger.struck?.blocks.slice(0, 8)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(open.danger.struck?.blocks.slice(8).every((id) => id >= 8 && id < 12)).toBe(true); expect(bill(open)).toBe(FIRE.bill[0]);
    expect(ready.danger.struck?.blocks).toHaveLength(FIRE.blocks[1]); expect(ready.danger.struck?.blocks.every((id) => id < 4)).toBe(true); expect(bill(ready)).toBe(FIRE.bill[1]); expect(ready.tale).toContain('fire');
    for (const { id, roots, barren } of open.blocks) expect([roots, barren]).toEqual(open.danger.struck?.blocks.includes(id) === true ? [90 - FIRE.roots, 2] : [90, 0]);
  });
  it('blows along the windward side, and by lot into three blocks of the third column', () => {
    const met = new Set<number>(); let gales = 0;
    for (let seed = 1; gales < 60; seed += 1) { const state = Object.assign(newGame(seed, undefined, 'quercy'), { season: 18 }); if (state.danger === null) throw new Error('no danger'); state.danger.outlook = 2; strikes(state); const { struck } = state.danger; if (struck === null) continue; gales += 1; expect(struck.blocks.filter((id) => id % 4 < 2)).toHaveLength(10); const third = struck.blocks.filter((id) => id % 4 === 2); expect([third.length, struck.blocks.length]).toEqual([3, 13]); for (const id of third) met.add(id); }
    expect([...met].sort((a, b) => a - b)).toEqual([2, 6, 10, 14, 18]);
  });
  it('burns only where a tree stands, goes on into the next row for what is missing, and names what burnt', () => {
    const struck = (bare: readonly number[], ready: boolean): Exposed => { for (let seed = 1; ; seed += 1) { const state = orchard(seed, 5, 1); for (const id of bare) Object.assign(state.blocks[id] ?? {}, { tree: null, stock: null, planted: null, roots: 0, unsoured: 0, room: 0 }); Object.assign(state.danger, { outlook: 2, ready }); strikes(state); if (state.danger.struck !== null) return state; } };
    const hit = (state: Exposed): readonly number[] => { const all = state.blocks.filter(({ barren }) => barren > 0).map(({ id }) => id); expect(state.danger.struck?.blocks).toEqual(all); return all; };
    const one = struck([0], false); expect(hit(one)).toHaveLength(FIRE.blocks[0]); expect(hit(one).slice(0, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]); expect(one.blocks[0]).toMatchObject({ roots: 0, barren: 0, notes: [] });
    expect(hit(struck([0, 1, 2, 3, 4, 5], false))).toEqual([6, 7, 8, 9, 10, 11]); expect(hit(struck([0, 1], true)).slice(0, 2)).toEqual([2, 3]); expect(hit(struck([0, 1], true))).toHaveLength(FIRE.blocks[1]); expect(hit(struck(Array.from({ length: 12 }, (_, id) => id), false))).toEqual([]);
  });
  it.each([[0, 0, 0, 0], [1, 1, 1, 0], [3, 3, 3, 0], [4, 4, 3, 1], [12, 10, 3, 7]])('knows with %d blocks of trees there how many it hits, %d or with a strip %d, and that a strip saves %d', (trees, open, less, saved) => {
    for (const ready of [false, true]) for (let seed = 1, found = false; !found; seed += 1) {
      const state = orchard(seed, 5, 1); for (const block of state.blocks) if (block.id >= trees && block.id < 12) Object.assign(block, { tree: null, stock: null, planted: null, roots: 0, unsoured: 0, room: 0 });
      Object.assign(state.danger, { outlook: 2, ready }); strikes(state); if (state.danger.struck === null) continue;
      found = true; expect([state.danger.struck.near, state.danger.struck.blocks.length, savedBy(state)]).toEqual([trees, ready ? less : open, saved]);
      // What is cleared or planted later changes nothing of what was.
      for (const block of state.blocks) block.tree = block.tree === null ? 'oak' : null; expect(savedBy(state)).toBe(saved);
    }
    expect(savedBy(orchard(1, 5))).toBe(0); expect(savedBy(newGame(1))).toBe(0);
  });
  it('costs a block that was tended by the end of that year one winter, and any other two', () => {
    const state = burnt(false), scorched = state.blocks[0], other = state.blocks[1]; if (scorched === undefined || other === undefined) expect.fail('no block');
    state.season = 23; Object.assign(state, { years: Array.from({ length: 6 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) }); scorched.tended = true; expect([cropOf(state, scorched).black, cropOf(state, other).black]).toEqual([0, 0]);
    apply(state, { type: 'end' }); expect([scorched.barren, other.barren]).toEqual([0, 1]); expect(cropOf(state, scorched).black).toBeGreaterThan(0); expect(cropOf(state, other).black).toBe(0);
  });
  it('never comes twice in a run, nor before its first year', () => {
    let fires = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const state = orchard(seed, 0); let struck: Danger['struck'] = null;
      for (; state.season < 40; state.season += 1) {
        if (state.season % 4 === 0) foretellDanger(state);
        if (state.season % 4 === 1) strikes(state);
        if (struck !== null) expect(state.danger.struck).toBe(struck); else if (state.danger.struck !== null) { struck = state.danger.struck; fires += 1; expect(struck.year).toBeGreaterThanOrEqual(FIRE.from); }
      }
      expect(state.tale.filter((tale) => tale === 'fire').length).toBeLessThanOrEqual(1);
    }
    // About 11 in 100 a year, over seven years.
    expect(fires / 300).toBeGreaterThan(0.45); expect(fires / 300).toBeLessThan(0.66);
  });
  it('knows no outlook but three', () => { const all: readonly Outlook[] = [0, 1, 2]; expect(FIRE.odds).toHaveLength(all.length); expect(FIRE.outlook.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9); });
});

describe.each(['manjimup', 'quercy'] as const)('the bare rings at %s', (place) => {
  /** The season ends and the next one is there to be worked in, with nothing else in between. */
  const end = (state: GameState): readonly string[] => { apply(state, { type: 'end' }); const { tale } = state; expect(state.phase).toBe('evening'); Object.assign(state, { phase: 'work', season: state.season + 1, labour: 5, event: null, sky: 'fair' }); return tale.filter((one) => /ring/i.test(one)); };
  const shown = (state: GameState): number => state.blocks.filter(isRinged).length;
  it('are told of when they can first be seen, once, and not while the blocks bear nothing', () => {
    let hidden = 0;
    for (let seed = 1; seed <= 20; seed += 1) {
      const state = orchard(seed, 5, 0, place); state.danger.outlook = null; for (const block of state.blocks) Object.assign(block, { planted: 1, barren: 1, brule: false });
      for (let n = 0; n < 3; n += 1) { state.danger.outlook = null; expect([shown(state), end(state), shown(state)]).toEqual([0, [], 0]); }
      if (state.blocks.some(({ brule }) => brule)) { hidden += 1; expect([end(state), shown(state) > 0]).toEqual([['firstRing'], true]); }
      const had = shown(state), told = end(state); expect(told).toEqual(shown(state) > had ? [had > 0 ? 'rings' : 'firstRing'] : []);
    }
    expect(hidden).toBeGreaterThan(15);
  });
});
it('tells of no ring that came up in the summer of a fire under the trees that it took', () => {
  let fires = 0;
  for (let seed = 1; seed <= 300; seed += 1) {
    const state = orchard(seed, 5, 1); Object.assign(state.danger, { outlook: 2, ready: false }); for (const block of state.blocks) { block.planted = 1; if (block.id >= FIRE.blocks[0]) Object.assign(block, { tree: null, stock: null, planted: null, roots: 0, unsoured: 0, room: 0 }); }
    apply(state, { type: 'end' }); if (state.danger.struck === null) continue;
    fires += 1; expect(state.tale.some((one) => /ring/i.test(one))).toBe(state.blocks.some(isRinged));
  }
  expect(fires).toBeGreaterThan(10);
});
