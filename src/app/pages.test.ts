import { expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { GOODS, KITCHEN } from '@game/content';
import { canCook } from '@game/kitchen';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply } from '@game/step';
import { PAGE_IDS, type PageId } from '../story/almanac';
import { orchard } from './drive.testkit';
import { newPages } from './pages';

const event = (id: 'pigs', step: 'ask' | 'guessed'): GameState['event'] => ({ id, step, choice: 0, outcome: '', right: false });
const first = (state: GameState): GameState['blocks'][number] => state.blocks[0] as GameState['blocks'][number];
const told = { step: 'guessed', choice: 0, outcome: 'first', right: false } as const;
/** A winter with so many flights in it. */
function flew(state: GameState, flights: number): void { Object.assign(state, newGame(1, undefined, 'manjimup')); state.box?.winters.push({ year: 4, soft: 0, flown: flights, home: 1, lost: 0, beside: 0, flights, money: 0 }); }
/** Those that a run brings. That on the smell comes from the island, see `island/View.test.tsx`. */
const OURS = PAGE_IDS.filter((id) => id !== 'smell');
/** The least that brings each page. */
const BRINGS: Readonly<Record<Exclude<PageId, 'smell'>, (state: GameState) => void>> = {
  soil: (s) => { first(s).doses = 1; }, partners: (s) => { first(s).tree = 'hazel'; }, brule: (s) => { first(s).brule = true; }, water: (s) => { Object.assign(first(s), { tree: 'oak', thirsty: true }); },
  rivals: (s) => { first(s).known.rival = { lo: 0, hi: 9, at: 0 }; }, dogs: (s) => { s.dog = { ...newDog(), schooling: 1 }; }, pigs: (s) => { s.seen = ['pigs']; s.event = event('pigs', 'guessed'); }, ripe: (s) => { s.firstTruffle = 23; },
  spores: (s) => { first(s).known.mating = { value: 50, at: 0 }; }, cash: (s) => { s.season = 12; }, yields: (s) => { s.bestKg = 8; }, barren: (s) => { s.strikes = 1; }, price: (s) => { s.years = [{ year: 0, kg: 1, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }]; }, noses: (s) => { s.ferris = 0; },
  bees: (s) => { s.farm.places[0] = { what: 'hives', since: 4 }; }, flock: (s) => { s.farm.places[0] = { what: 'sheep', since: 4 }; }, lee: (s) => { s.farm.places[0] = { what: 'shelter', since: 4 }; }, ugly: (s) => { s.event = { ...told, id: 'chef' }; },
  salt: (s) => { s.farm.batch = { what: 'butter', ready: 20 }; }, jar: (s) => { s.farm.batch = { what: 'honey', ready: 20 }; }, dairy: (s) => { s.farm.batch = { what: 'cheese', ready: 22 }; },
  south: (s) => { Object.assign(s, newGame(1, undefined, 'manjimup')); }, box: (s) => { flew(s, 1); }, rot: (s) => { s.seen = ['soft']; s.event = { ...told, id: 'soft' }; },
  rope: (s) => { Object.assign(s, newGame(1, undefined, 'quercy')); s.rope?.days.push({ year: 1, street: 'some', offer: 'low', how: 'watch', kg: 0, price: 700, rope: 800, money: 0, well: false }); }, grove: (s) => { Object.assign(s, newGame(1, undefined, 'quercy')); }, prune: (s) => { Object.assign(s, newGame(1, undefined, 'quercy')); first(s).tended = true; }, gale: (s) => { Object.assign(s, newGame(1, undefined, 'quercy')); s.danger = { outlook: null, ready: false, struck: { year: 5, outlook: 1, ready: false, near: 0, blocks: [] } }; }, fire: (s) => { Object.assign(s, newGame(1, undefined, 'manjimup')); s.danger = { outlook: null, ready: false, struck: { year: 5, outlook: 1, ready: false, near: 0, blocks: [] } }; },
};

it('has nothing to say on the first day', () => { expect(newPages(newGame(1), [])).toEqual([]); });
it.each(OURS)('brings the page %s when its time comes, and only once', (id) => {
  const state = newGame(1);
  BRINGS[id](state);
  expect(newPages(state, [])).toContain(id);
  expect(newPages(state, [id])).not.toContain(id);
});
it('waits with the pigs until the story has been told', () => {
  const state = newGame(1);
  state.seen = ['pigs']; state.event = event('pigs', 'ask');
  expect(newPages(state, [])).not.toContain('pigs');
});
/** Just short of what brings each. */
const SHORT: readonly (readonly [PageId, (state: GameState) => void])[] = [
  ['cash', (s) => { s.season = 11; }], ['yields', (s) => { s.bestKg = 7.9; }], ['rivals', (s) => { first(s).known.rival = { lo: 0, hi: 0, at: 0 }; }], ['ugly', (s) => { s.event = { ...told, id: 'chef', choice: 1 }; }],
  ['south', () => undefined], ['box', (s) => { flew(s, 0); }], ['rot', (s) => { s.seen = ['soft']; s.event = { ...told, id: 'soft', step: 'told' }; }], ['fire', (s) => { s.danger = { outlook: 2, ready: true, struck: null }; }],
  ['rope', (s) => { Object.assign(s, newGame(1, undefined, 'quercy')); }], ['grove', () => undefined], ['prune', (s) => { first(s).tended = true; }], ['gale', (s) => { Object.assign(s, newGame(1, undefined, 'manjimup')); s.danger = { outlook: null, ready: false, struck: { year: 5, outlook: 1, ready: false, near: 0, blocks: [] } }; }],
];
it.each(SHORT)('holds back the page %s until there is enough for it', (id, almost) => {
  const state = newGame(1);
  almost(state);
  expect(newPages(state, [])).not.toContain(id);
});
it('can fill the whole Almanac through play, but for the page of the island', () => {
  const had: string[] = [];
  for (let seed = 1; seed <= 60 && had.length < OURS.length; seed += 1) for (const state of orchard(seed, seed % 3 === 0 ? 'manjimup' : seed % 3 === 1 ? 'quercy' : 'gisborne')) {
    // Every other orchard keeps something beside it, which is bought when it can be paid for.
    if (seed % 2 === 0 && state.phase === 'work') { apply(state, { type: 'place', at: 0, what: 'hives' }); apply(state, { type: 'place', at: 1, what: seed % 4 === 0 ? 'sheep' : 'shelter' }); apply(state, { type: 'shelf', keep: KITCHEN.jars }); }
    if (state.phase === 'work' && state.crop !== null) { const cook = GOODS.find((good) => canCook(state, good) && !had.includes({ butter: 'salt', honey: 'jar', cheese: 'dairy' }[good])); if (cook !== undefined) apply(state, { type: 'sell', cook }); }
    had.push(...newPages(state, had));
  }
  expect([...had].sort()).toEqual([...OURS].sort());
});
it('has no page on fire after a gale', () => { const state = newGame(1, undefined, 'quercy'); state.danger = { outlook: null, ready: false, struck: { year: 4, outlook: 1, ready: false, near: 0, blocks: [] } }; expect(newPages(state, [])).not.toContain('fire'); });
