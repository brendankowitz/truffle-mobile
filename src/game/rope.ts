/** The market behind the rope: when there is one, what can be seen and heard before it, and what is paid. The screens show these sums and the rules pay by them. */
import { COSTS, PLACES, STREET, yearOf, type PlaceId } from './content';
import { weigh } from './box';
import { kiloPrice, paidFor } from './price';
import { createRng, mixSeed } from './rng';
import { huntsOf } from './stories';
import { book, type Day, type GameState, type Murmur, type Rope, type Street } from './state';

export const newRope = (place: PlaceId): Rope | null => (PLACES[place].rope === null ? null : { today: null, fixed: null, days: [] });
/** The baskets that count towards the goal. */
export const wellSold = ({ rope }: Pick<GameState, 'rope'>): number => (rope?.days ?? []).filter(({ well }) => well).length;
/** The market days of a winter that are over, and of this one if no year is named. */
export const daysOf = ({ rope, season }: Pick<GameState, 'rope' | 'season'>, year = yearOf(season)): readonly Day[] => (rope?.days ?? []).filter((day) => day.year === year);
/** The mornings since the last market day of this winter. */
export const morningsSince = (state: GameState): number => huntsOf(state).length - STREET.every * daysOf(state).length;

/** Dice of its own for each market day, by the winter and the number of the day in it. Nothing that anybody does moves them, and they move nothing else. */
function diceOf({ seed, season }: GameState, day: number): { readonly street: Street; readonly many: boolean; readonly offer: Murmur; readonly noise: number } {
  const rng = createRng(mixSeed(mixSeed(seed, 9_001 + season), day));
  // The first number of neighbouring days is too much alike.
  rng.next();
  const baskets = rng.next(), [few, some] = STREET.baskets, many = rng.next() < STREET.buyers, honest = rng.next() < STREET.honest;
  return { street: baskets < few ? 'few' : baskets < few + some ? 'some' : 'many', many, offer: many === honest ? 'high' : 'low', noise: 2 * rng.next() - 1 };
}
/** What a kilogram of what lies in the basket is worth this winter. Its grade is in every price that is named, so that the sum can be checked by eye. */
const fetches = (state: GameState): number => kiloPrice(state) * (isEmpty(state) ? 1 : state.crop?.quality ?? 1);
/** What the rope brings for a kilogram. Nobody outside this file can ask for it: a screen is told once the day is over. */
function dropsAt(state: GameState, street: Street, day: number): number {
  const { many, noise } = diceOf(state, day);
  return Math.round(fetches(state) * STREET.rope[street][many ? 1 : 0] * (1 + STREET.noise * noise));
}
/** What is offered for a kilogram of the basket today, or what was agreed for the winter. */
export const offerOf = (state: GameState, offer: Murmur): number => Math.round(fetches(state) * STREET.offer[offer]);
export const fixedPrice = (state: GameState): number => Math.round(fetches(state) * STREET.winter);
export interface Paid { readonly money: number; /** What a Lifeline takes of it. */ readonly quarter: number; readonly washing: number; /** What is left of all that. */ readonly arrives: number }
/** What the basket brings at such a price for a kilogram. It is reckoned in the ten grams that the scales show, as sums of decimals are a hair off, and a hair decides about half a dollar. */
export function paysAt(state: GameState, price: number): Paid {
  const tens = Math.round((state.crop?.black ?? 0) * 100), { money, quarter } = paidFor(state, (price * tens) / 100), washing = -Math.round((-tens * COSTS.kilo) / 100);
  return { money, quarter, washing, arrives: money - quarter - washing };
}
/** Nobody buys anything but ripe black truffle here. */
const isEmpty = ({ crop }: Pick<GameState, 'crop'>): boolean => (crop?.black ?? 0) <= 0;
/** Whether there is truffle from a morning since the last market day, which has one more before the harvest can be over. */
export const hasDayLeft = (state: GameState): boolean => state.rope !== null && !state.sold && !isEmpty(state) && morningsSince(state) > 0;
/** What was past its best or unripe is gone with the market day, as nobody there buys it. */
export function leaveRest({ rope, crop }: GameState): void { if (rope !== null && crop !== null) { crop.over = 0; crop.unripe = 0; crop.rival = 0; } }
/** Whether what lies in the basket is enough to count, if it is well sold. */
export const isEnough = ({ crop }: Pick<GameState, 'crop'>): boolean => (crop?.black ?? 0) >= STREET.least;

/** The baskets are out. True where somebody has to nod or wait. Where the winter was sold beforehand nobody is asked, and the day is over at once. */
export function openDay(state: GameState, last: boolean): boolean {
  const { rope } = state;
  if (rope === null) return false;
  const { street, offer } = diceOf(state, daysOf(state).length + 1);
  rope.today = { street, offer, last };
  if (rope.fixed === yearOf(state.season)) { closeDay(state, false); return false; }
  state.phase = 'rope'; return true;
}
/** The rope drops. The basket is sold whole, at the one price or the other, and the day says what both of them were. `nods` is null where nobody was there to choose, and it goes at the rope. */
export function closeDay(state: GameState, nods: boolean | null): void {
  const { rope, crop, season } = state;
  if (rope?.today == null || crop === null) return;
  const { street, offer } = rope.today, year = yearOf(season), kg = crop.black, fixed = rope.fixed === year, how = kg <= 0 ? 'watch' : fixed ? 'fixed' : nods === null ? 'left' : nods ? 'nod' : 'wait';
  const price = fixed ? fixedPrice(state) : offerOf(state, offer), drops = dropsAt(state, street, daysOf(state).length + 1), waits = how === 'wait' || how === 'left', { money, quarter, washing } = paysAt(state, waits ? drops : price);
  book(state, 'Truffles sold', money); book(state, 'Aurum’s quarter', -quarter); book(state, 'Washing, grading, freight', -washing);
  state.takings += money - quarter;
  // The same to the dollar is well sold, whatever was chosen.
  rope.days.push({ year, street, offer, how, kg: weigh(kg), price, rope: drops, money, well: isEnough(state) && (waits ? drops >= price : price >= drops) });
  rope.today = null; crop.black = 0; crop.small = 0; crop.quality = 1; leaveRest(state);
}
