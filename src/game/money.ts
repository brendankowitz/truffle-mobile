/** Credit, costs and sales. */
import { COSTS, FENCE, goalKgOf, IRRIGATION, LAND, LIFELINES, PLACES, PRICE, RATINGS, SALE, STOCKS, TOUR, TREES_A_BLOCK, type Goal, type Good, type Rating } from './content';
import { endsTheGoal, flownBy, isWorthFlying, takesOf, weigh, type Takes } from './box';
import { cleanWinters } from './beetles';
import { wellSold } from './rope';
import { canCook, cook, without } from './kitchen';
import { fineOn, freightOf, kiloPrice, paidFor } from './price';
import { book, type GameState } from './state';

/** What the bank thinks the orchard is worth. It can count trees, fences and last year's harvest, and nothing else. */
export function worth(state: GameState): number {
  const trees = state.blocks.reduce((sum, { stock }) => sum + (stock === null ? 0 : STOCKS[stock].price * TREES_A_BLOCK * 0.35), 0);
  const last = state.years.at(-2)?.kg ?? 0, now = state.years.at(-1)?.kg ?? 0;
  return Math.round((LAND + trees + (state.fence ? FENCE * 0.5 : 0) + (state.irrigation ? IRRIGATION * 0.5 : 0) + Math.max(last, now) * PRICE * 1.5) / 100) * 100;
}
/** How much more can be borrowed. */
export const creditLeft = (state: GameState): number => Math.max(0, Math.floor((worth(state) * RATINGS[state.rating].line - state.loan) / 500) * 500);
/** What a season costs, whatever is done in it. */
export function seasonCosts(state: GameState): { readonly upkeep: number; readonly interest: number; readonly dog: number } {
  const { rate } = RATINGS[state.rating];
  return { upkeep: COSTS.upkeep, interest: state.perks.noInterest ? 0 : Math.round(((state.loan + Math.max(0, -state.cash)) * rate) / 4), dog: state.dog === null ? 0 : COSTS.dog };
}
/** The seasons that the money lasts if nothing comes in, or null when it lasts a good while. */
export function runway(state: GameState): number | null {
  const { upkeep, interest, dog } = seasonCosts(state), all = Math.floor(Math.max(0, state.cash) / (upkeep + interest + dog));
  return all <= 8 ? all : null;
}
export const tourPays = (state: GameState): number => TOUR.base + TOUR.each * Math.round(state.reputation) + (state.perks.tours > 0 ? 100 : 0);

export interface Sale { readonly restaurant: number; readonly broker: number; readonly rival: number; readonly missing: number; readonly money: number; readonly fine: number; readonly lost: number; /** Washing, grading and freight, in whole dollars. */ readonly freight: number }
/** What this winter's crop would bring, or what is left of it once the kitchen has had its share. The market sheet shows exactly what `sell` does. */
export function saleOf(state: GameState, good: Good | null = null): Sale {
  const crop = state.crop !== null && good !== null && canCook(state, good) ? without(state.crop) : state.crop, due = state.signed - (state.box?.served ?? 0), none = { restaurant: 0, broker: 0, rival: 0, missing: due, money: 0, fine: fineOn(state, due), lost: 0, freight: 0 };
  if (crop === null) return none;
  const kilo = kiloPrice(state), restaurant = Math.min(due, crop.black), broker = crop.black - restaurant, missing = due - restaurant;
  const chef = state.perks.chef ? 1.1 : 1;
  // A Lifeline has its share of everything sold, whatever the grade.
  const { money, quarter } = paidFor(state, kilo * crop.quality * (restaurant * SALE.restaurant * chef + broker * SALE.broker) + kilo * SALE.broker * (crop.over * SALE.over + crop.unripe * SALE.unripe + crop.rival * SALE.brumale));
  return { restaurant, broker, rival: crop.rival, missing, money, fine: fineOn(state, missing), lost: quarter, freight: freightOf(crop.black + crop.over + crop.unripe + crop.rival) };
}
const arrives = ({ money, lost, fine, freight }: Sale): number => money - lost - fine - freight;
/** What a sale brings less when the kitchen takes its share, whatever it makes of it. */
export const givesUp = (state: GameState): number => arrives(saleOf(state)) - arrives(saleOf(state, 'butter'));
/** What the end of a harvest brings where truffle is flown out: the box, which goes by itself, and then the market for all that never got into it, with the fine for what is short of the promise by then. `spares` is what a box that flies saves of that fine. */
export function lastOf(state: GameState): { readonly flies: boolean; readonly takes: Takes; readonly sale: Sale; readonly spares: number } {
  const { box } = state, flies = isWorthFlying(state) || endsTheGoal(state), takes = takesOf(state, flies);
  const sale = saleOf(box === null ? state : { ...state, box: { ...box, served: weigh(box.served + takes.promised) } });
  return { flies, takes, sale, spares: saleOf(state).fine - sale.fine };
}
export function sell(state: GameState, good: Good | null = null): void {
  const sale = saleOf(state, good);
  if (good !== null && canCook(state, good)) cook(state, good);
  if (sale.money > 0) book(state, 'Truffles sold', sale.money);
  if (sale.lost > 0) book(state, 'Aurum’s quarter', -sale.lost);
  if (sale.fine > 0) { book(state, 'Short on the contract', -sale.fine); state.reputation = Math.max(0, state.reputation - 1); }
  else if (state.signed > 0) state.reputation = Math.min(10, state.reputation + 1);
  book(state, 'Washing, grading, freight', -sale.freight);
  state.signed = 0;
  state.crop = null;
}

/** What the orchard has earned over all its years, less all that went into it. Money that was borrowed, or came from a Lifeline, is not earned. */
export const earned = ({ years, lifeline }: Pick<GameState, 'years' | 'lifeline'>): number => years.reduce((sum, { income, costs }) => sum + income - costs, lifeline === null ? 0 : -LIFELINES[lifeline].cash);
/** The winters so far that came to the kilograms that count at this place. */
export const goodWinters = ({ place, years }: Pick<GameState, 'place' | 'years'>): number => { const least = goalKgOf(place); return least === null ? 0 : years.filter(({ kg }) => kg >= least).length; };
/** An orchard that has to earn its money back is judged when a year closes, and any other as soon as it has what it needs. */
export function goalMet(state: GameState): boolean {
  const goal: Goal = PLACES[state.place].goal;
  return (goal.kind === 'winter' ? state.bestKg >= goal.kg : goal.kind === 'winters' ? goodWinters(state) >= goal.times : goal.kind === 'flown' ? flownBy(state) >= goal.kg : goal.kind === 'sold' ? wellSold(state) >= goal.times : goal.kind === 'clean' ? cleanWinters(state) >= goal.times : earned(state) >= 0) && state.loan <= 0 && state.owed <= 0;
}

// One losing year takes a rating no lower than C. D is for two in a row.
const DOWN: Readonly<Record<Rating, Rating>> = { A: 'C', B: 'C', C: 'C', D: 'D' }, UP: Readonly<Record<Rating, Rating>> = { D: 'C', C: 'B', B: 'A', A: 'A' };
/** Closes a year. Returns whether the bank has lost patience. */
export function closeYear(state: GameState): boolean {
  const year = state.years.at(-1);
  if (year === undefined) return false;
  year.cash = state.cash;
  if (state.cash < 0) {
    state.strikes += 1; state.goodYears = 0;
    state.rating = state.strikes >= 2 ? 'D' : DOWN[state.rating];
    return state.strikes >= 2;
  }
  state.strikes = 0;
  state.goodYears = year.income > year.costs ? state.goodYears + 1 : 0;
  // One good year mends a C. An A takes two.
  if (state.goodYears >= (state.rating === 'B' ? 2 : 1) && state.rating !== 'A') { state.rating = UP[state.rating]; state.goodYears = 0; }
  return false;
}
