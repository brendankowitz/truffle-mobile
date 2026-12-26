/**
 * What the rules made of Mudge and of a hired dog before there were other companions to choose from. The figures were written by those rules, not by these.
 * The player here is its own, so that nothing done to the other scripted players can move it. A number changed on purpose means new figures: a failure shows them.
 */
import { expect, it } from 'vitest';
import { findRate, NATURE } from './dog';
import { FIELD, GENTLE, newHunt, praise, pull, resultOf, stepHunt } from './hunt';
import { newGame } from './newGame';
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
  for (let guard = 0; state.phase !== 'over' && guard < 2_000; guard += 1) {
    const { phase, season } = state;
    if (phase === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 2 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (phase === 'hunt') apply(state, { type: 'hunted', result: { found: Math.floor(dice.next() * 6), of: 5, quality: 0.45 + dice.next() * 0.75 } });
    else if (phase === 'market') apply(state, { type: 'sell' });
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
      apply(state, { type: 'harvest', way, start: 0 });
      if (state.phase === 'work') { while (state.labour > 0 && state.worked < 2) apply(state, { type: 'work', what: 'offFarm' }); apply(state, { type: 'end' }); }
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

const RUNS = (['bought', 'card', 'carried'] as const).flatMap((from) => (['mudge', 'hire'] as const).flatMap((way) => [1, 2, 3].map((seed) => [from, way, seed] as const)));
const MORNINGS = (['mudge', 'hire'] as const).flatMap((who) => [1, 2, 3, 4, 5, 6].map((seed) => [who, seed] as const));

it('has the same nature for Mudge as ever', () => {
  expect(NATURE.mudge).toEqual({ nose: 3, drive: 4, stamina: 5, steadiness: 4, bond: 3, play: 1.2, trust: 10, learns: 1, eats: 0, wander: 0, bite: 1 });
});

// The last season, the dice, the bank, the best harvest, and a digest of every step.
it('goes the same way as ever for a run with Mudge or a hired dog', () => {
  expect(RUNS.map(([from, way, seed]) => `${from} ${way} ${seed}: ${run(seed, way, from).join(' ')}`)).toEqual([
    'bought mudge 1: 43 1140146685 9675 15.36 3132914700',
    'bought mudge 2: 43 3582363528 45074 31.55 2909576971',
    'bought mudge 3: 43 1925843687 27841 19.66 938596675',
    'bought hire 1: 43 3355359680 20449 18.44 3669116176',
    'bought hire 2: 43 3582363528 33446 26.57 3674309674',
    'bought hire 3: 43 1925843687 19728 17.34 489899269',
    'card mudge 1: 43 3795371759 15973 14.2 152205964',
    'card mudge 2: 43 3398116237 57178 33.74 378920962',
    'card mudge 3: 43 3885291894 37473 21.08 3013967239',
    'card hire 1: 43 3795371759 9362 11.96 494695307',
    'card hire 2: 43 3398116237 43929 28.41 1621386260',
    'card hire 3: 43 3885291894 28690 17.76 1117757796',
    'carried mudge 1: 43 316487424 12776 16.93 969740650',
    'carried mudge 2: 43 3902069513 50475 35.28 4063314432',
    'carried mudge 3: 43 222160268 22285 19.73 1976821497',
    'carried hire 1: 43 316487424 6123 14.25 578691525',
    'carried hire 2: 43 1878680109 36467 29.03 2682436464',
    'carried hire 3: 43 2877385342 17064 15.68 2633596829',
  ]);
});

// The ticks, the truffles found, their mean worth, and a digest of every step.
it('goes the same way as ever for a morning with Mudge or a hired dog', () => {
  expect(MORNINGS.map(([who, seed]) => `${who} ${seed}: ${morning(seed, who).join(' ')}`)).toEqual([
    'mudge 1: 3179 3 0.5499999999999999 3490252029',
    'mudge 2: 3246 2 0.45 4204339110',
    'mudge 3: 2608 3 0.5499999999999999 3275692410',
    'mudge 4: 3298 4 0.6 1041475217',
    'mudge 5: 2873 1 0.45 1991172076',
    'mudge 6: 2583 1 0.75 1178896078',
    'hire 1: 3179 3 0.5499999999999999 3490252029',
    'hire 2: 3404 3 0.45 298617634',
    'hire 3: 2608 3 0.5499999999999999 3275692410',
    'hire 4: 3298 4 0.6 1041475217',
    'hire 5: 2805 1 0.45 3981349122',
    'hire 6: 2583 1 0.75 1178896078',
  ]);
});
