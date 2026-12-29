/** Neither the kind answers to the smaller events nor the quick ones are the right ones, and the events as a whole decide nothing. */
import { expect, it } from 'vitest';
import { BAY } from './bay';
import { CAREFUL, play, type Habits } from './players';

const N = 1_000, LEARNER: Habits = { ...CAREFUL, tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false };
// The aim is two points. A thousand runs tell a share of wins to nearly two themselves, so the limit is as much wider.
it.each([['the learner', 'gisborne', () => LEARNER], ['the careful player', 'gisborne', () => CAREFUL], ['the learner', 'plenty', BAY.learner], ['the tester', 'plenty', BAY.tester]] as const)('leave %s at %s with about as many wins, always kind, always quick, or without any', (_, place, make) => {
  const wins = (stories: 'none' | readonly number[]): number => { let won = 0; for (let i = 0; i < N; i += 1) won += Number(play(i * 977 + 5, { ...(make as () => Habits)(), stories }, undefined, place).state.won); return won / N * 100; };
  const none = wins('none'), kind = wins([0, 1, 2]), quick = wins([1, 2, 0]);
  expect(Math.abs(kind - quick), `kind ${String(kind)}, quick ${String(quick)}`).toBeLessThan(4);
  for (const share of [kind, quick]) expect(Math.abs(share - none), `${String(share)}, without ${String(none)}`).toBeLessThan(4);
}, 240_000);
