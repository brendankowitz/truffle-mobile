/** The kitchen is a small choice each winter, and wins nobody the game. */
import { expect, it } from 'vitest';
import type { PlaceId } from '@game/content';
import { BAY } from './bay';
import { CANTERBURY } from './canterbury';
import { cooks, farms } from './farmers';
import { HANDS, shoots } from './hands';
import { CAREFUL, play, type Habits } from './players';
import { grants, tries } from './wishers';

const LEARNER: Habits = { ...CAREFUL, tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false };
/** The share that is small or torn is a guess: 40 in 100 for whoever is learning, and 15 for the others. */
const PEOPLE: readonly (readonly [string, PlaceId, (() => Habits | undefined) | undefined, number, number])[] = [
  ['the learner', 'gisborne', () => LEARNER, 0.4, 1_000], ['the careful player', 'gisborne', () => CAREFUL, 0.15, 1_000], ['the learner', 'plenty', BAY.learner, 0.4, 3_000], ['the tester', 'plenty', BAY.tester, 0.15, 1_000],
  ['the learner', 'canterbury', () => CANTERBURY['learner'], 0.4, 1_000], ['the learner with straw', 'canterbury', () => CANTERBURY['learnerStraw'], 0.4, 1_000], ['the reader', 'canterbury', () => CANTERBURY['reader'], 0.15, 1_000],
];
it.each(PEOPLE)('helps %s at %s by half a point at most, in the same orchards with the same events', (_, place, make, small, orchards) => {
  let more = 0, made = 0;
  for (let i = 0; i < orchards; i += 1) {
    const won = (cooking: boolean): number => {
      const base = (make as () => Habits)(), pictures = shoots(HANDS.patient); let waits = false;
      const also = (state: Parameters<typeof pictures>[0]): boolean => { if (cooking && !waits && state.farm.batch !== null) made += 1; waits = state.farm.batch !== null; return pictures(state); };
      return Number(play(i * 977 + 5, { ...base, small, spare: (state) => { base.spare?.(state); tries(state); }, ...(cooking ? { cooks } : {}) }, farms(['hives', 'sheep'], true, grants(base.way, also)), place).state.won);
    };
    more += won(true) - won(false);
  }
  expect((100 * more) / orchards).toBeLessThanOrEqual(0.5); expect((100 * more) / orchards).toBeGreaterThan(-0.5); expect(made / orchards).toBeGreaterThan(1);
}, 300_000);
