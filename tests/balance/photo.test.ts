/** What pictures bring to people who take them, and that nobody wins by them. */
import { expect, it } from 'vitest';
import { FARM, KINDS, PHOTO, PLACES } from '@game/content';
import { marksOf, momentsOf, worthOf } from '@game/photo';
import { mixSeed } from '@game/rng';
import { momentWords } from '../../src/app/words';
import { BAY } from './bay';
import { HANDS, shoots, type Hand } from './hands';
import { CAREFUL, play, type Habits } from './players';

const N = 10_000, mean = (hand: Hand): number => { let all = 0; for (let i = 0; i < N; i += 1) { const seed = mixSeed(i, 3), marks = marksOf(seed, hand(seed)); all += marks === null ? 0 : worthOf(marks); } return all / N * PHOTO.mark; };
it('pays for patience at least half as much again as for any tap', () => {
  const [any, hasty, still, patient] = [HANDS.any, HANDS.hasty, HANDS.still, HANDS.patient].map(mean) as [number, number, number, number];
  expect(patient / any).toBeGreaterThan(1.5); expect(still).toBeGreaterThan(any * 1.3); expect(patient).toBeGreaterThan(still); expect(hasty).toBeLessThan(still);
});
const LEARNER: Habits = { ...CAREFUL, tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false };
it.each([['the learner', 'gisborne', () => LEARNER], ['the careful player', 'gisborne', () => CAREFUL], ['the learner', 'plenty', BAY.learner], ['the tester', 'plenty', BAY.tester]] as const)('brings %s at %s some money and no more than 3 points of wins', (_, place, make) => {
  const run = (hand: Hand | null): { readonly won: number; readonly money: number } => { let won = 0, money = 0; for (let i = 0; i < 400; i += 1) won += Number(play(i * 977 + 5, (make as () => Habits)(), hand === null ? undefined : shoots(hand, (paid) => { money += paid; }), place).state.won); return { won: won / 4, money: money / 400 }; };
  const none = run(null), any = run(HANDS.any), patient = run(HANDS.patient);
  for (const { won } of [any, patient]) expect(won - none.won).toBeLessThanOrEqual(3);
  expect(any.money).toBeGreaterThan(350); expect(any.money).toBeLessThan(600); expect(patient.money).toBeGreaterThan(750); expect(patient.money).toBeLessThan(PLACES[place].wild.length * 4 * (PHOTO.mark + FARM.card));
}, 120_000);
it('has words for every moment of every kind, and other words for other moments', () => {
  const all = new Map([...Array(500).keys()].flatMap((seed) => momentsOf(seed)).map((one) => [JSON.stringify(one), one] as const)); expect(all.size).toBe(10);
  const said = KINDS.map((kind) => new Set([...all.values()].map((one) => momentWords(kind, one)))); for (const lines of said) { expect(lines.size).toBe(10); for (const line of lines) expect(line).toMatch(/^(All|Half).*\.$/); }
});
