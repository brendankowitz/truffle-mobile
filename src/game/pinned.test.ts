/**
 * What the rules make of Mudge and of a hired dog. The figures were taken again when the harvest came to go block by block, with shorter mornings.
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
    'bought mudge 1: 43 4115077744 5200 12.68 1740479691',
    'bought mudge 2: 43 1134114645 13300 14.87 587900930',
    'bought mudge 3: 43 173371671 28051 17.64 3066514004',
    'bought hire 2: 43 1134114645 7152 12.69 3857923231',
    'bought hire 3: 43 173371671 19676 15.2 61879265',
    'bought hire 5: 43 3926423432 17109 20.27 2756008203',
    'card mudge 1: 43 955899394 5291 8.52 2857936141',
    'card mudge 2: 43 2269903591 20994 16.44 2197253907',
    'card mudge 3: 43 4020750588 21654 15.06 1190682386',
    'card hire 2: 43 2269903591 13675 13.86 2413152063',
    'card hire 3: 43 4020750588 14868 12.67 3960199487',
    'card hire 5: 43 1150892264 23715 21.2 3557897583',
    'carried mudge 1: 43 3866889256 4081 7.12 981804756',
    'carried mudge 2: 43 310455384 20316 15.42 947715406',
    'carried mudge 3: 43 1500984208 13621 15.73 513145460',
    'carried hire 2: 43 2205962394 6248 12.2 433235692',
    'carried hire 3: 43 3140726430 675 4.18 623114004',
    'carried hire 5: 43 199350609 17213 17.66 3963569971',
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
