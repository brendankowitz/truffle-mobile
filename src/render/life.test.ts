import { describe, expect, it } from 'vitest';
import { COMPANIONS, type Companion } from '@game/content';
import { newDog } from '@game/cards';
import { newGame } from '@game/newGame';
import type { GameState, Sky } from '@game/state';
import { Life, stillOf, type Moment, type Scene } from './life';
import { ROUND, showAt, STILL } from './show';

const FRAME = 1 / 32;
function grown(season: number, who: Companion | null = 'cavalier', sky: Sky = 'fair'): GameState {
  const state = newGame(7); state.season = season; state.sky = sky; state.dog = who === null ? null : newDog(who);
  for (const block of state.blocks) { block.tree = 'hazel'; block.stock = 'certified'; block.planted = 3; block.roots = 60; block.room = 90; }
  return state;
}
/** Two orchards that look the same to the player, and are not. */
function secretly(state: GameState): GameState {
  const other: GameState = { ...structuredClone(state), rng: 12345, late: 2, storm: 15 };
  other.luck = 0.7; other.market = 1.3; other.dryYear = true;
  for (const block of other.blocks) { block.ph = 5 + (block.id % 7) / 2; block.roots = block.id * 4; block.rival = block.id * 3; block.mating = block.id * 5; block.water = block.id; block.hurt = 0.5; block.thirsty = true; block.notes = [{ at: 3, kind: 'rival', value: 1 }]; }
  return other;
}
const PLACES = [{ x: -105, y: 0 }, { x: 0, y: 0 }, { x: 105, y: 0 }];
/** All but the wind, which only rain and what moves can show. */
const told = (moment: Moment): string => JSON.stringify([moment, PLACES.map((at) => moment.lean(at, 1))]);
const scene = (run: GameState | null, more: Partial<Scene> = {}): Scene => ({ run, title: run === null, free: true, storm: false, ...more });
/** What is to be seen in so many seconds. */
const watch = (life: Life, of: Scene, seconds: number, each = FRAME): readonly string[] => Array.from({ length: Math.round(seconds / each) }, () => told(life.pass(of, each, false)));

describe('life in the orchard', () => {
  it('never touches the run', () => {
    const state = grown(18), before = structuredClone(state); watch(new Life(3), scene(state), 200, 0.1); stillOf(scene(state)); expect(state).toEqual(before);
  });
  it('is the same whatever is in the ground', () => {
    for (const season of [16, 17, 18, 19]) { const state = grown(season); expect(watch(new Life(3), scene(state), 200, 0.1)).toEqual(watch(new Life(3), scene(secretly(state)), 200, 0.1)); }
  });
  it('is the same whatever the weather of a season will turn out to have been', () => {
    for (const season of [16, 17, 18]) { const [first, ...others] = (['fair', 'dry', 'wet', 'storm'] as const).map((sky) => { const state = grown(season, 'beagle', sky); state.perks.forecast = sky === 'storm' ? null : sky; return watch(new Life(3), scene(state), 200, 0.1); }); for (const other of others) expect(other).toEqual(first); }
  });
  it('shows only the companion that there is, and none without one', () => {
    const seen = (who: Companion | null): Set<string> => { const life = new Life(5), state = grown(17, who), all = new Set<string>(); for (let i = 0; i < 3000; i += 1) { const { walker, show } = life.pass(scene(state, { title: true }), 0.1, false); expect(show).toBeNull(); if (walker !== null) all.add(walker.who); } return all; };
    for (const who of COMPANIONS) expect(seen(who)).toEqual(new Set([who]));
    expect(seen(null)).toEqual(new Set());
  });
  it('has the sun of the run at once when another is opened', () => {
    const life = new Life(1), noon = { ...grown(17), labour: 2 }, other: GameState = { ...noon, seed: 99, labour: 5 };
    life.pass(scene(noon), FRAME, false);
    expect(life.pass(scene(other), FRAME, false).sun).toEqual(stillOf(scene(other)).sun);
  });
});
describe('a storm that is to be seen', () => {
  const run = grown(19, 'beagle', 'storm'), at = { x: 0, y: 0 };
  it('bends the trees the way that its rain falls, little by little, and lets them stand up again', () => {
    const winds = new Set<number>();
    for (let seed = 1; seed <= 12; seed += 1) {
      const life = new Life(seed); let last = life.pass(scene(run), FRAME, false).lean(at, 0);
      const pass = (storm: boolean, seconds: number): Moment => { let moment = life.pass(scene(run, { storm }), FRAME, false); for (let time = 0; time < seconds; time += FRAME) { const lean = moment.lean(at, 0); expect(Math.abs(lean - last)).toBeLessThan(0.035); last = lean; moment = life.pass(scene(run, { storm }), FRAME, false); } return moment; };
      const { wind, lean, squall } = pass(true, 4); winds.add(wind); for (const size of [0, 1, 2, 3]) expect(lean(at, size) * wind).toBeGreaterThan(0.02);
      expect(Math.max(...Array.from({ length: 60 }, (_, ago) => squall(ago)))).toBeGreaterThan(0.3);
      const after = pass(false, 4); expect(Array.from({ length: 60 }, (_, ago) => after.squall(ago)).every((push) => push === 0)).toBe(true);
      let calm = Infinity; for (let time = 0; time < 40; time += FRAME) calm = Math.min(calm, Math.abs(life.pass(scene(run), FRAME, false).lean(at, 0))); expect(calm).toBe(0);
    }
    expect(winds).toEqual(new Set([1, -1]));
  });
  it('tells beforehand how a tree will stand, while a storm comes up and while it goes', () => {
    for (let seed = 1; seed <= 4; seed += 1) for (const first of [true, false]) {
      const life = new Life(seed), pass = (storm: boolean, frames: number): Moment => { let moment = life.pass(scene(run, { storm }), FRAME, false); for (let i = 1; i < frames; i += 1) moment = life.pass(scene(run, { storm }), FRAME, false); return moment; };
      if (!first) pass(true, 5 / FRAME);
      const told = pass(first, 16), said = [0, 1, 2, 3].map((size) => told.lean(at, size, 1)), then = pass(first, 1 / FRAME); said.forEach((lean, size) => { expect(lean).toBeCloseTo(then.lean(at, size), 9); });
    }
  });
  it('stands still with less movement, and its rain falls to the same side on every visit', () => {
    const stills = Array.from({ length: 30 }, (_, seed) => new Life(seed).pass(scene(run, { storm: true }), FRAME, true)); expect(new Set(stills.map(({ wind }) => wind)).size).toBe(1);
    for (const still of stills) expect([still.lean(at, 0), still.squall(1)]).toEqual([0, 0]);
  });
});
describe('where nothing may move', () => {
  it('the same state always gives the same picture, whatever the visit, the time and what was there before', () => {
    for (const of of [scene(grown(17)), scene(grown(19, 'piglet', 'still')), scene(grown(18, null)), scene(null)]) {
      const pictures = new Set<string>([told(stillOf(of))]);
      for (const seed of [1, 2, 3]) { const life = new Life(seed); watch(life, scene(null), 40 * seed, 0.1); for (const seconds of [0, FRAME, 0.25, 0.25]) pictures.add(told(life.pass(of, seconds, true))); }
      expect(pictures.size).toBe(1);
    }
  });
  it('the animal sits before the fence in front, in one place, but not while blocks are picked', () => {
    const at = COMPANIONS.map((who) => stillOf(scene(grown(17, who))).walker);
    expect(at.map((one) => one?.who)).toEqual([...COMPANIONS]); expect(new Set(at.map((one) => JSON.stringify({ ...one, who: '' }))).size).toBe(1); expect(at[0]?.column).toBe(6); expect(at[0]?.layer).toBe('front');
    expect(stillOf(scene(grown(17), { free: false })).walker).toBeNull(); expect(stillOf(scene(grown(17, null))).walker).toBeNull();
  });
  it('the sun still tells how much labour is left', () => { const state = grown(17); expect(stillOf(scene({ ...state, labour: 1 })).sun).not.toEqual(stillOf(scene(state)).sun); });
  it('the animal does not turn up in the middle of a walk when things may move again', () => {
    const life = new Life(2), of = scene(grown(17)); let out = false;
    for (let i = 0; i < 9999 && !out; i += 1) out = (life.pass(of, FRAME, false).walker?.alpha ?? 0) === 1;
    expect(out).toBe(true); life.pass(of, FRAME, true); expect(life.pass(of, FRAME, false).walker).toBeNull();
  });
});
describe('the orchard behind the title', () => {
  it('goes round without a cut: every picture turns into the next from what was there', () => {
    let last = showAt(0);
    for (let time = FRAME; time < ROUND * 2.1; time += FRAME) {
      const now = showAt(time);
      for (const [i, tree] of now.trees.entries()) { const before = last.trees[i]; if (before === undefined) throw new Error('a block is gone'); if (tree.now === before.now && tree.was === before.was) expect(tree.turn - before.turn).toBeLessThan(0.05); else { expect(before.turn).toBe(1); expect(tree.was).toBe(before.now); expect(tree.turn).toBeLessThan(0.05); } }
      if (now.season.now !== last.season.now) { expect(last.season.turn).toBe(1); expect(now.season.was).toBe(last.season.now); expect(now.season.turn).toBeLessThan(0.05); }
      last = now;
    }
  });
  it('clears the ground in the dark, after a golden evening with full trees', () => {
    for (let time = 0; time < ROUND; time += FRAME) { const { trees, sun } = showAt(time); if (trees.some(({ was, now, turn }) => was !== null && now === null && turn > 0 && turn < 1)) expect(sun.y).toBeLessThan(0); }
    const { trees, sun } = showAt(STILL);
    expect(trees.every(({ now, turn }) => turn === 1 && now !== null && /-3-autumn$/.test(now))).toBe(true); expect(sun.warmth).toBeGreaterThan(0.6); expect(sun.y).toBeGreaterThan(0);
  });
  it('goes through all sizes and seasons, and shows each animal in turn', () => {
    const seen = new Set<string>(), who = new Set<string>();
    for (let time = 0; time < ROUND * 5; time += 1) { const show = showAt(time); who.add(show.who); for (const { now } of show.trees) if (now !== null) seen.add(now); }
    expect(who).toEqual(new Set(COMPANIONS)); for (const size of [0, 1, 2, 3]) expect([...seen].some((name) => name.includes(`-${String(size)}-`))).toBe(true); for (const season of ['spring', 'summer', 'autumn', 'winter']) expect([...seen].some((name) => name.endsWith(season))).toBe(true);
  });
  it('gives no advice: it has trees, a season and light, and nothing else', () => { expect(Object.keys(showAt(50)).sort()).toEqual(['season', 'size', 'sky', 'sun', 'trees', 'who']); });
});
