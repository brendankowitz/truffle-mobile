/** What the small farm is worth, and that nobody needs it to win. */
import { expect, it } from 'vitest';
import { FARM, type Thing } from '@game/content';
import { mixSeed } from '@game/rng';
import { BAY } from './bay';
import { CANTERBURY } from './canterbury';
import { farms } from './farmers';
import { MANJIMUP } from './manjimup';
import { HANDS, shoots } from './hands';
import { CAREFUL, play, type Habits } from './players';
import { QUERCY } from './quercy';
import { TERUEL } from './teruel';

const N = 1_000, LEARNER: Habits = { ...CAREFUL, tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false };
const PAIRS: readonly (readonly Thing[])[] = [['hives', 'sheep'], ['hives', 'shelter'], ['sheep', 'shelter']];
// A thousand runs tell a share of wins to a little over one point, so each limit here is one wider than the one that ten thousand are held to.
// At Teruel the first winters are short of money, and whoever spends it on sheep and trees has less for the harvest and loses three wins in a hundred by it. A careful grower waits until there is plenty.
it.each([['the learner', 'gisborne', () => LEARNER, 8], ['the careful player', 'gisborne', () => CAREFUL, 4], ['the learner', 'plenty', BAY.learner, 4], ['the tester', 'plenty', BAY.tester, 4],
  ['the learner', 'canterbury', () => CANTERBURY['learner'], 8], ['the learner with straw', 'canterbury', () => CANTERBURY['learnerStraw'], 8], ['the reader', 'canterbury', () => CANTERBURY['reader'], 4],
  ['the learner', 'manjimup', () => MANJIMUP['learner'], 8], ['the careful grower', 'manjimup', () => MANJIMUP['careful'], 4],
  ['the learner', 'quercy', () => QUERCY.learner, 8], ['the careful grower', 'quercy', () => QUERCY.careful, 4],
  ['the learner', 'teruel', () => TERUEL.learner, 8], ['the careful grower', 'teruel', () => TERUEL.careful, 4, 10_000]] as const)('helps %s at %s a little, whichever two things are there and with patient pictures too, and never harms much', (_, place, make, most, keeps: number = 1_500) => {
  const wins = (things: readonly Thing[], pictures: boolean): number => { let won = 0; for (let i = 0; i < N; i += 1) won += Number(play(i * 977 + 5, (make as () => Habits)(), farms(things, true, pictures ? shoots(HANDS.patient) : undefined, keeps), place).state.won); return won / N * 100; }, none = wins([], false);
  for (const pair of PAIRS) { expect(wins(pair, false) - none, pair.join()).toBeGreaterThan(-3); expect(wins(pair, true) - none, pair.join()).toBeLessThan(most); }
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
