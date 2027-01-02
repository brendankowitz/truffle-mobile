/** People who take on Quercy. They go by what the player can know: the baskets in the street, the offer, and the forecast. */
import { PLACES, seasonOf } from '@game/content';
import { wellSold } from '@game/rope';
import type { GameState, Outlook } from '@game/state';
import { apply } from '@game/step';
import { CAREFUL, raises, type Habits } from './players';

/** Props up the limbs from that outlook on, or never. */
const props = (from: Outlook | null) => (state: GameState): void => { if (seasonOf(state.season) === 'autumn' && from !== null && (state.danger?.outlook ?? -1) >= from) apply(state, { type: 'prepare' }); };
/** Whoever has the baskets keeps nothing back, if that clears the loan: it is all that is missing, and Ms Okafor says so then. Over five sets the learner wins 64.0% with this, and 60.3% by keeping $9,000 back as at the other places. */
const clears = (state: GameState): void => { if (seasonOf(state.season) === 'winter' && wellSold(state) >= PLACES.quercy.goal.times && state.cash >= state.loan + state.owed) { apply(state, { type: 'repayFerris' }); apply(state, { type: 'repay', amount: state.loan }); } };
type Nods = NonNullable<Habits['nods']>;
/** Many baskets, or some and a low offer: a high one comes from somebody who is afraid of the rope. */
const byBoth: Nods = ({ rope }) => rope?.today?.street === 'many' || (rope?.today?.street === 'some' && rope.today.offer === 'low');
const byStreet: Nods = ({ rope }) => rope?.today?.street === 'many', byOffer = (offer: 'low' | 'high'): Nods => ({ rope }) => rope?.today?.offer === offer, always: Nods = () => true, never: Nods = () => false;
/** A coin that falls the same way for the same orchard, season and morning. */
const coin: Nods = ({ season, hunted, seed }) => (7 * season + hunted.length + seed) % 2 === 0;
/** The omelette is stirred, and Sterling Vance is shown the street. */
const grower = (nods: Nods = byBoth, more: Partial<Habits> = {}, from: Outlook | null = 1): Habits => ({ ...CAREFUL, doses: 0, signs: 0, water: false, refuses: ['bore'], nods, rounds: (state) => { props(from)(state); clears(state); }, answers: { omelette: 0, winter: 1 }, ...more });
/** The learner of the other places: trains Mudge, hunts less well, and neither tests nor tends. */
const learner = (nods: Nods = byStreet, more: Partial<Habits> = {}, from: Outlook | null = 2): Habits => grower(nods, { tests: false, tends: false, well: 0.5, way: 'mudge', ...more }, from);
export const QUERCY = {
  careful: grower(),
  withDog: grower(byBoth, { ...raises('mudge'), refuses: ['bore', 'puppy'] }),
  streetOnly: grower(byStreet),
  nodsToLow: grower(byOffer('low')),
  alwaysNods: grower(always),
  alwaysWaits: grower(never),
  coin: grower(coin),
  nodsToHigh: grower(byOffer('high')),
  propsAlways: grower(byBoth, {}, 0),
  propsNever: grower(byBoth, {}, null),
  tendsNever: grower(byBoth, { tends: false }),
  learner: learner(),
  learnerWhoHeeds: learner((state) => (state.season >= 12 ? byBoth : byStreet)(state)),
  learnerWhoTends: learner(byStreet, { tends: true }),
  learnerPropsNever: learner(byStreet, {}, null),
  learnerCoin: learner(coin, {}, null),
  learnerNods: learner(always, {}, null),
  learnerWaits: learner(never, {}, null),
  nothing: grower(byBoth, { hunts: 0, works: false, fence: false, tests: false, tends: false, top: false }, null),
} as const satisfies Readonly<Record<string, Habits>>;
