/**
 * What the rules make of Mudge and of a hired dog. The figures were taken again when the harvest came to go block by block, with shorter mornings, and three of them when cabbage day stopped coming straight after the pigs.
 * The player here is its own, so that nothing done to the other scripted players can move it. A number changed on purpose means new figures: a failure shows them.
 */
import { WISH_IDS } from './content';
import { expect, it } from 'vitest';
import { findRate, NATURE } from './dog';
import { FIELD, GENTLE, newHunt, praise, pull, resultOf, stepHunt } from './hunt';
import { quietGame as newGame } from './quiet.testkit';
import { createRng } from './rng';
import type { GameState } from './state';
import { apply } from './step';

const EVERY = Array.from({ length: 20 }, (_, id) => id);
/** Folds numbers into one, to the last bit of each. */
function digest(numbers: readonly number[]): number {
  let hash = 0x811c9dc5;
  for (const letter of numbers.join()) hash = Math.imul(hash ^ letter.charCodeAt(0), 0x01000193) >>> 0;
  return hash;
}

/** Plays a whole run, and tells of its end and of every step on the way. Mudge is bought, comes by the roadside card, or came along from an orchard before. */
function run(seed: number, way: 'mudge' | 'hire', from: 'bought' | 'card' | 'carried'): number[] {
  const state: GameState = newGame(seed, { cash: 0, reputation: 0, mudge: from === 'carried' }), dice = createRng(seed), seen: number[] = [];
  // They have a test of their own, and nobody here grants one on purpose.
  state.wishes = { open: [], done: [...WISH_IDS], gone: [], half: false };
  for (let guard = 0; state.phase !== 'over' && guard < 2_000; guard += 1) {
    const { phase, season } = state;
    if (phase === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 2 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (phase === 'hunt') apply(state, { type: 'hunted', result: { found: Math.floor(dice.next() * 6), of: 5, quality: 0.45 + dice.next() * 0.75 } });
    else if (phase === 'evening') { const wanted = state.cards.findIndex((card) => ['rest', 'oldDog', ...(from === 'card' ? ['puppy'] : [])].includes(card)), other = state.cards[0] === 'puppy' ? 1 : 0; apply(state, { type: 'card', pick: wanted >= 0 ? wanted : other }); }
    else if (phase === 'lifeline') apply(state, { type: 'lifeline', way: 'share' });
    else if (phase === 'won') apply(state, { type: 'stay' });
    else {
      if (season < 3) apply(state, { type: 'job', job: 'lime', blocks: EVERY });
      if (season === 3) apply(state, { type: 'job', job: 'plant', blocks: EVERY, tree: 'hazel', stock: 'certified' });
      if (season % 8 === 6) apply(state, { type: 'job', job: 'top', blocks: EVERY });
      if (season === 12 && from === 'bought') apply(state, { type: 'buy', what: 'puppy' });
      if (season % 4 !== 3) { if (dice.next() < 0.7) apply(state, { type: 'train', well: dice.next() }); if (dice.next() < 0.2) apply(state, { type: 'train', well: 1 }); }
      if (dice.next() < 0.6) apply(state, { type: 'work', what: 'play' });
      const { hunted: { length } } = state;
      apply(state, { type: 'harvest', way, block: length });
      if (state.hunted.length === length) { while (state.labour > 0 && state.worked < 2) apply(state, { type: 'work', what: 'offFarm' }); apply(state, { type: 'end' }); }
    }
    seen.push(state.season, state.rng, state.cash, state.loan, state.labour, state.dog?.schooling ?? -1, state.dog?.bond ?? -1, findRate(state, 'mudge'), state.crop?.black ?? -1, state.crop?.over ?? -1, state.crop?.quality ?? -1, state.years.at(-1)?.kg ?? -1);
  }
  return [state.season, state.rng, state.cash, state.bestKg, digest(seen)];
}

/** Leads a dog from place to place, and answers it sooner or later. */
function morning(seed: number, who: 'mudge' | 'hire'): number[] {
  const { drive, steadiness } = NATURE[who], hunt = newHunt({ seed, truffles: 3 + (seed % 5), skill: 0.5 + (seed % 5) / 10, drive, steadiness, patient: seed % 4 === 3 }), seen: number[] = [];
  for (let tick = 0; tick < 6_000 && !hunt.over; tick += 1) {
    if (hunt.lift !== null) pull(hunt, tick % 13 === 0 ? 0.1 : GENTLE);
    else if (hunt.dog.mood === 'sit' && hunt.waited > (seed % 3) * 170) praise(hunt);
    else stepHunt(hunt, { x: (Math.floor(tick / 60) * 37) % FIELD.w, y: (Math.floor(tick / 60) * 53) % FIELD.h });
    seen.push(hunt.dog.x, hunt.dog.y, hunt.scent, hunt.left, hunt.waited, hunt.lift?.nicks ?? -1);
  }
  const { found, quality } = resultOf(hunt);
  return [hunt.tick, found, quality, digest(seen)];
}

const RUNS = (['bought', 'card', 'carried'] as const).flatMap((from) => (['mudge', 'hire'] as const).flatMap((way) => (way === 'hire' ? [2, 3, 5] : [1, 2, 3]).map((seed) => [from, way, seed] as const)));
const MORNINGS = (['mudge', 'hire'] as const).flatMap((who) => [1, 2, 3, 4, 5, 6].map((seed) => [who, seed] as const));

it('has the same nature for Mudge as ever', () => {
  expect(NATURE.mudge).toEqual({ nose: 3, drive: 4, stamina: 5, steadiness: 4, bond: 3, play: 1.2, trust: 10, learns: 1, eats: 0, wander: 0, bite: 1 });
});

// The last season, the dice, the bank, the best harvest, and a digest of every step.
it('goes the same way as ever for a run with Mudge or a hired dog', () => {
  expect(RUNS.map(([from, way, seed]) => `${from} ${way} ${seed}: ${run(seed, way, from).join(' ')}`)).toEqual([
    'bought mudge 1: 43 891958197 4038 6.8 3255559865',
    'bought mudge 2: 43 3085986552 6659 7.91 924499713',
    'bought mudge 3: 43 101854174 9105 6.67 1094091737',
    'bought hire 2: 43 3717822222 391 5.13 2081127561',
    'bought hire 3: 43 541866253 1899 3.88 823172187',
    'bought hire 5: 43 447539097 14051 6.51 350889346',
    'card mudge 1: 43 1523793867 2292 6.4 3099335307',
    'card mudge 2: 43 2014138803 10713 8.58 734233590',
    'card mudge 3: 43 3764985800 5550 6.02 764313734',
    'card hire 2: 43 2014138803 5481 7.23 373963507',
    'card hire 3: 43 3764985800 1158 5.11 2392004744',
    'card hire 5: 43 2343046107 -4469 2.69 2083752423',
    'carried mudge 1: 43 2027747143 1541 7.72 1300124087',
    'carried mudge 2: 43 3085986552 7007 8.14 2636793728',
    'carried mudge 3: 43 1805537593 2983 5.6 819393793',
    'carried hire 2: 43 1254420739 1231 5.69 2626673355',
    'carried hire 3: 43 2501314460 -4408 0.79 2870051221',
    'carried hire 5: 43 887551176 9779 17.45 1808075676',
  ]);
});

// The ticks, the truffles found, their mean worth, and a digest of every step.
it('goes the same way as ever for a morning with Mudge or a hired dog', () => {
  expect(MORNINGS.map(([who, seed]) => `${who} ${seed}: ${morning(seed, who).join(' ')}`)).toEqual([
    'mudge 1: 1862 3 0.5499999999999999 4160088995',
    'mudge 2: 1629 1 0.45 3210222705',
    'mudge 3: 1302 2 0.6 3292501526',
    'mudge 4: 1986 4 0.6 3369537938',
    'mudge 5: 1606 1 0.45 977417144',
    'mudge 6: 1298 1 0.75 3842516653',
    'hire 1: 1862 3 0.5499999999999999 4160088995',
    'hire 2: 1812 2 0.45 255226930',
    'hire 3: 1302 2 0.6 3292501526',
    'hire 4: 1986 4 0.6 3369537938',
    'hire 5: 1517 1 0.45 470727625',
    'hire 6: 1298 1 0.75 3842516653',
  ]);
});
