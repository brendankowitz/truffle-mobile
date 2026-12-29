/** What the small farm is worth, and that nobody needs it to win. */
import { expect, it } from 'vitest';
import { FARM, type Thing } from '@game/content';
import { mixSeed } from '@game/rng';
import { BAY } from './bay';
import { farms } from './farmers';
import { HANDS, shoots } from './hands';
import { CAREFUL, play, type Habits } from './players';

const N = 400, LEARNER: Habits = { ...CAREFUL, tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false };
const PAIRS: readonly (readonly Thing[])[] = [['hives', 'sheep'], ['hives', 'shelter'], ['sheep', 'shelter']];
// Four hundred runs tell a share of wins to about two points, so each limit here is two wider than the one that a thousand and more are held to.
it.each([['the learner', 'gisborne', () => LEARNER, 9], ['the careful player', 'gisborne', () => CAREFUL, 5], ['the learner', 'plenty', BAY.learner, 5], ['the tester', 'plenty', BAY.tester, 5]] as const)('helps %s at %s a little, whichever two things are there and with patient pictures too, and never harms much', (_, place, make, most) => {
  const wins = (things: readonly Thing[], pictures: boolean): number => { let won = 0; for (let i = 0; i < N; i += 1) won += Number(play(i * 977 + 5, (make as () => Habits)(), farms(things, true, pictures ? shoots(HANDS.patient) : undefined), place).state.won); return won / N * 100; }, none = wins([], false);
  for (const pair of PAIRS) { expect(wins(pair, false) - none, pair.join()).toBeGreaterThan(-4); expect(wins(pair, true) - none, pair.join()).toBeLessThan(most); }
}, 240_000);
it('brings back what hives cost, even when nobody looks after them', () => {
  let honey = 0; for (let i = 0; i < 300; i += 1) { let last = -1; const add = (news: readonly { what: string; amount: number }[]): void => { for (const { what, amount } of news) if (what === 'Honey') honey += amount; };
    play(i * 977 + 5, CAREFUL, farms(['hives'], false, (state) => { if (state.phase === 'evening' && state.season !== last) { last = state.season; add(state.news); } return false; })); }
  expect(honey / 300).toBeGreaterThan(FARM.price.hives);
});
it('pays more over three years for the ripe frames, five at most, than for all eight', () => {
  const year = (ripe: number, all: boolean): number => (all ? ripe + (FARM.frames - ripe) * FARM.open : Math.min(5, ripe)); let greedy = 0, wise = 0;
  // Whoever takes all has weak bees every year after.
  for (let i = 0; i < 3_000; i += 1) { const ripe = FARM.ripe[mixSeed(i, 5) % 3] ?? 0; wise += year(ripe, false); greedy += year(ripe, true) * (i % 3 === 0 ? 1 : FARM.weak); }
  expect(greedy).toBeLessThan(wise);
});
