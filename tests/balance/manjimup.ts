/** People who take on Manjimup. They go by what the player can know: the sum about the box, the day's rate, and the forecast for the forest. */
import { takesOf, waitingCosts } from '@game/box';
import { BOX, seasonOf, yearOf } from '@game/content';
import type { GameState, Outlook } from '@game/state';
import { apply } from '@game/step';
import { huntsOf } from '@game/stories';
import { CAREFUL, raises, workAll, type Habits } from './players';

/** Gets a strip ready from that outlook on, or never. */
const mows = (from: Outlook | null) => (state: GameState): void => { if (seasonOf(state.season) === 'spring' && from !== null && (state.danger?.outlook ?? -1) >= from) apply(state, { type: 'prepare' }); };
/** Tends what the fire scorched, in the autumn after it. */
const nurses = (state: GameState): void => { const struck = state.danger?.struck; mows(2)(state); if (struck?.year === yearOf(state.season) && seasonOf(state.season) === 'autumn') workAll(state, 'tend', {}, (id) => struck.blocks.includes(id)); };
type Sends = NonNullable<Habits['sends']>;
/** Goes only by the sum on the screen. */
const bySum: Sends = (state) => waitingCosts(state) >= BOX.flight;
/** Knows as well that after a good day's rate an ordinary one is to be expected. */
const byRate: Sends = (state) => { const rate = state.box?.rate ?? 1, now = takesOf(state, true).arrives + BOX.flight; return bySum(state) || now - (now - waitingCosts(state)) / rate >= BOX.flight; };
/** Gaston's block was searched by nobody, and is no morning. */
const second: Sends = (state) => huntsOf(state).length % 2 === 0, never: Sends = () => false;
const grower = (more: Partial<Habits> = {}, from: Outlook | null = 1): Habits => ({ ...CAREFUL, doses: 0, sends: byRate, rounds: mows(from), answers: { ten: 1 }, ...more });
/** The learner of the other places: trains Mudge, hunts less well, and neither tests nor tends. */
const LEARNER: Partial<Habits> = { tests: false, tends: false, well: 0.5, signs: 0.5, way: 'mudge', sends: second };
export const MANJIMUP: Readonly<Record<string, Habits>> = {
  careful: grower(),
  bySum: grower({ sends: bySum }),
  withDog: grower(raises('mudge')),
  everyMorning: grower({ sends: () => true }),
  everySecond: grower({ sends: second }),
  onceAWinter: grower({ sends: never }),
  mowsAlways: grower({}, 0),
  mowsInFireWeather: grower({}, 2),
  mowsNever: grower({}, null),
  learnerWhoTendsScorched: grower({ ...LEARNER, rounds: nurses }),
  neitherTestsNorTends: grower({ tests: false, tends: false }),
  noPipes: grower({ water: false, refuses: ['bore'] }),
  learner: grower(LEARNER, 2),
  learnerOnce: grower({ ...LEARNER, sends: never }, null),
  worksOnFive: grower({ plants: 5 }),
  goesOutThrice: grower({ hunts: 3 }),
  nothing: grower({ hunts: 0, works: false, signs: 0, fence: false, water: false, tests: false, tends: false, top: false }, null),
};
