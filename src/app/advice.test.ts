import { expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { newGame } from '@game/newGame';
import { createRng } from '@game/rng';
import type { Block, GameState } from '@game/state';
import { hasFruit } from '@game/step';
import { PEOPLE } from '../story/people';
import { adviceFor, type Advice } from './advice';
import { orchard } from './drive.testkit';

/** A line that runs to more than two rows of a small phone's card is too long. */
const FITS = 80;
/** The same orchard to look at, with everything out of sight made otherwise. */
function otherwise(state: GameState, seed: number): GameState {
  const rng = createRng(seed), some = (most: number): number => rng.next() * most, other = structuredClone(state);
  for (const block of other.blocks) {
    Object.assign(block, { ph: 5 + some(4), water: some(100), thirsty: some(1) < 0.5, roots: 1 + some(99), room: some(95), rival: some(90), mating: some(100), hurt: some(0.8), given: some(9) } satisfies Partial<Block>);
    block.notes = [{ at: 0, kind: 'sour', value: 6 }];
  }
  Object.assign(other, { rng: Math.floor(some(1e9)), late: Math.floor(some(3)), storm: some(1) < 0.5 ? null : 19, luck: 0.5 + some(1), market: 0.5 + some(1), seed: Math.floor(some(1e9)) });
  return other;
}
const fits = ({ who, line, more }: Advice): void => { expect(Object.keys(PEOPLE)).toContain(who); expect(line.length, line).toBeLessThanOrEqual(FITS); expect(more).not.toBe(''); };

it('never goes by anything that is out of sight', () => {
  let tried = 0, compared = 0;
  const seasons = new Set<number>(), fruit = new Set<boolean>(), lines = new Set<string>();
  for (let seed = 1; seed <= 40; seed += 1) for (const state of orchard(seed)) {
    const advice = adviceFor(state), bears = hasFruit(state);
    fits(advice); lines.add(advice.line); tried += 1;
    const other = otherwise(state, tried);
    // Whether there is truffle to be had is told to the player, so it stays as it was.
    if (hasFruit(other) !== bears) continue;
    expect(adviceFor(other), `seed ${seed}, season ${state.season}`).toEqual(advice);
    compared += 1; seasons.add(state.season); fruit.add(bears);
  }
  expect(compared).toBeGreaterThan(tried * 0.8);
  expect(seasons.size).toBe(44);
  expect(fruit.size).toBe(2);
  expect(lines.size).toBeGreaterThan(15);
});

type Edit = (state: GameState) => void;
const each = (state: GameState, change: (block: Block) => void): void => { state.blocks.forEach(change); };
const planted: Edit = (s) => { s.season = 9; each(s, (b) => { Object.assign(b, { tree: 'oak', stock: 'certified', planted: 4, tended: true }); b.known.ph = { value: 7.8, at: 8 }; b.known.roots = { lo: 40, hi: 50, at: 8 }; }); };
const later = (season: number, more: Edit = () => undefined): Edit => (s) => { planted(s); s.season = season; each(s, (b) => { b.known.ph = { value: 7.8, at: season - 1 }; }); s.dog = { ...newDog(), lessons: 1 }; more(s); };
const BRANCHES: readonly (readonly [string, Edit, RegExp])[] = [
  ['overdrawn', (s) => { s.cash = -1; }, /overdrawn/],
  ['the first day', () => undefined, /The soil is sour/],
  ['after a dressing', (s) => { s.season = 1; each(s, (b) => { b.doses = 1; b.limed = true; }); }, /got a fence/],
  ['after a dressing, fenced', (s) => { s.season = 1; s.fence = true; each(s, (b) => { b.doses = 1; b.limed = true; }); }, /Same again/],
  ['another dressing due', (s) => { s.season = 1; each(s, (b) => { b.doses = 1; }); }, /Another dressing/],
  ['too hot to plant', (s) => { s.season = 5; }, /Too hot/],
  ['ready to plant', (s) => { s.season = 3; each(s, (b) => { b.doses = 3; }); }, /Time to plant/],
  ['sour but plantable', (s) => { s.season = 3; }, /still sour/],
  ['truffle to be had', later(31, (s) => { each(s, (b) => { b.roots = 80; b.ph = 7.8; }); }), /truffle down there/],
  ['money running out', later(21, (s) => { s.cash = 100; }), /money lasts 0 seasons/],
  ['the kilos are in', later(21, (s) => { s.bestKg = 20; }), /Now clear the loan/],
  ['restaurants signing', later(22, (s) => { s.bestKg = 3; }), /restaurants are signing/],
  ['sour under the trees', later(9, (s) => { (s.blocks[0] as Block).known.ph = { value: 7.2, at: 8 }; }), /1 block is below pH 7\.5\. Top it up/],
  ['an old soil test', later(17, (s) => { each(s, (b) => { b.known.ph = null; }); }), /test the soil/],
  ['bare blocks', later(8, (s) => { (s.blocks[0] as Block).tree = null; }), /1 block is still bare/],
  ['no dog yet', later(9, (s) => { s.dog = null; }), /won’t need a dog/],
  ['a lesson due', later(9, (s) => { s.dog = newDog(); }), /training tin/],
  ['weeds', later(9, (s) => { (s.blocks[0] as Block).tended = false; }), /Weeds/],
  ['roots untested', later(10, (s) => { (s.blocks[0] as Block).known.roots = null; }), /guessing about the roots/],
  ['the first rings', later(18, (s) => { (s.blocks[0] as Block).brule = true; }), /1 bare ring!/],
  ['no rings yet', later(18, (s) => { each(s, (b) => { b.tree = 'hazel'; }); }), /No rings yet/],
  ['a promise to keep', later(26, (s) => { s.signed = 5; }), /promised 5 kg/],
  ['nothing urgent', later(8), /Nothing urgent/],
  ['summer', later(25), /Look at the water/],
  ['autumn', later(10), /Leaves down/],
  ['winter', later(11), /lovely plan/],
];
it.each(BRANCHES)('speaks to %s', (_, edit, line) => {
  const state = newGame(3);
  edit(state);
  const advice = adviceFor(state);
  expect(advice.line).toMatch(line);
  fits(advice);
});
