/** The box that truffle is flown out in: what is in it, what it brings today, and what a morning of waiting costs. The screens show these sums and the rules pay by them. */
import { PLACES, yearOf, type Goal, type Place, type PlaceId } from './content';
import { bestSound } from './beetles';
import { fineOn, freightOf, kiloPrice, paidFor } from './price';
import { book, roll, type Box, type GameState, type Rope, type Winter } from './state';

export const newBox = (place: PlaceId): Box | null => ((PLACES[place] as Place).box === null ? null : { kg: 0, grade: 1, rate: 1, asks: false, was: 0, served: 0, tenth: false, gone: null, winters: [] });
/** To the ten grams that the scales show. */
export const weigh = (kg: number): number => Math.round(kg * 100) / 100;
/** What has flown so far, over all winters. */
export const flownBy = ({ box }: Pick<GameState, 'box'>): number => weigh((box?.winters ?? []).reduce((sum, { flown }) => sum + flown, 0));
/** The most that has flown in one winter. */
export const bestFlown = ({ winters }: Box): number => winters.reduce((best, { flown }) => Math.max(best, flown), 0);
/** The most that was sold behind the rope in one winter. */
const bestSold = ({ days }: Rope): number => days.reduce((best, { year }) => Math.max(best, weigh(days.reduce((sum, day) => sum + (day.year === year ? day.kg : 0), 0))), 0);
/** The best winter by what counts at the place: what has flown where truffle is flown out, what was sold behind the rope where there is one, what was sound where beetles are, and what was dug anywhere else. */
export const bestOf = ({ box, rope, beetles, bestKg }: Pick<GameState, 'box' | 'rope' | 'beetles' | 'bestKg'>): number => (box !== null ? bestFlown(box) : rope !== null ? bestSold(rope) : beetles !== null ? bestSound(beetles) : bestKg);
const rulesOf = (place: PlaceId): Place['box'] => (PLACES[place] as Place).box;
const NEW = (year: number): Winter => ({ year, soft: 0, flown: 0, home: 0, lost: 0, beside: 0, flights: 0, money: 0 });
/** What this winter has brought so far, to be read: nothing at all before its first morning, or without one. */
export const winterNow = ({ box, season }: Pick<GameState, 'box' | 'season'>): Readonly<Winter> => { const year = yearOf(season), last = box?.winters.at(-1); return last?.year === year ? last : NEW(year); };
/** The line of this winter, which begins with its first morning. */
function winterOf(state: GameState, box: Box): Winter {
  const year = yearOf(state.season), last = box.winters.at(-1);
  if (last?.year === year) return last;
  const next = NEW(year);
  box.winters.push(next);
  return next;
}

export interface Takes { /** Kilograms for the restaurant. */ readonly promised: number; readonly money: number; /** What a Lifeline takes of it, and the tenth that was sold. */ readonly quarter: number; readonly tenth: number; readonly washing: number; readonly flight: number; /** What is left of all that. */ readonly arrives: number }
/** What so many kilograms from the box bring today, flown out or sold at home. */
export function takesOf(state: GameState, flies: boolean, kg: number = state.box?.kg ?? 0): Takes {
  const { box, place, signed, perks } = state, rules = rulesOf(place);
  if (box === null || rules === null) return { promised: 0, money: 0, quarter: 0, tenth: 0, washing: 0, flight: 0, arrives: 0 };
  const promised = flies ? Math.min(kg, Math.max(0, signed - box.served)) : 0, share = flies ? promised * rules.promised + (kg - promised) * rules.abroad : kg * rules.abroad * rules.home;
  const { money, quarter, tenth } = paidFor(state, kiloPrice(state) * box.rate * box.grade * share * (flies && perks.chef ? rules.chef : 1), flies && box.tenth ? rules.tenth : 0), washing = freightOf(kg), flight = flies ? rules.flight : 0;
  return { promised, money, quarter, tenth, washing, flight, arrives: money - quarter - tenth - washing - flight };
}
/** What is left of the box when another morning comes in, or of any other weight. */
export const keptOf = ({ box, place }: GameState, kg = box?.kg ?? 0): number => weigh(kg * (1 - (rulesOf(place)?.waits ?? 0)));
/** What the box brings less today for what it loses until the next morning. A flight costs the same whenever it goes, so that is what this is held against. */
export const waitingCosts = (state: GameState): number => takesOf(state, true).arrives - takesOf(state, true, keptOf(state)).arrives;

/** Another morning: what was in the box has shrunk, what was dug comes on top, and there is a new rate. Nobody is asked about an empty box. */
export function fill(state: GameState, kg: number, quality: number, soft: number): void {
  const { box } = state, rules = rulesOf(state.place);
  if (box === null || rules === null) return;
  // The first morning of a winter: what the last one brought no longer counts.
  if (box.winters.at(-1)?.year !== yearOf(state.season)) state.takings = 0;
  const winter = winterOf(state, box), kept = keptOf(state);
  box.was = box.kg; winter.lost = weigh(winter.lost + box.kg - kept); winter.soft = weigh(winter.soft + soft);
  if (kept + kg > 0) box.grade = (box.grade * kept + quality * kg) / (kept + kg);
  box.kg = weigh(kept + kg); box.rate = 1 - rules.rate + 2 * rules.rate * roll(state); box.asks = box.kg > 0;
}
/** Whether flying it leaves no less than selling it at home, once what is still short of the promise has been fined, to the dollar as the market does it. */
export function isWorthFlying(state: GameState): boolean {
  const { box, signed } = state, out = takesOf(state, true);
  return box !== null && out.arrives - fineOn(state, signed - weigh(box.served + out.promised)) >= takesOf(state, false).arrives - fineOn(state, signed - box.served);
}
/** Whether it holds what the goal still lacks. */
export function endsTheGoal(state: GameState): boolean {
  const goal: Goal = PLACES[state.place].goal, flown = flownBy(state);
  return state.box !== null && goal.kind === 'flown' && flown < goal.kg && weigh(flown + state.box.kg) >= goal.kg;
}
/** What never got into a box goes to the market here, as the harvest ends. */
export function sellsBeside(state: GameState): void {
  const { box, crop } = state;
  if (box !== null && crop !== null) { const winter = winterOf(state, box); winter.beside = weigh(winter.beside + crop.over + crop.unripe + crop.rival); }
}
/** It can wait no longer, and nobody is asked. It goes where it brings more, but always flies if it ends the goal, and then says so if home would have paid more. */
export function goAlone(state: GameState, why: 'labour' | 'last' | 'ended'): void {
  const pays = isWorthFlying(state), ends = endsTheGoal(state);
  go(state, pays || ends, ends && !pays ? 'goal' : why);
}
/** The box goes, and an empty one takes its place. */
export function go(state: GameState, flies: boolean, why: NonNullable<Box['gone']>['why']): void {
  const { box } = state;
  if (box === null || box.kg <= 0) return;
  const { kg } = box, takes = takesOf(state, flies), winter = winterOf(state, box);
  book(state, 'Truffles sold', takes.money); book(state, 'Aurum’s quarter', -takes.quarter); book(state, 'The tenth that was sold', -takes.tenth); book(state, 'Flights', -takes.flight); book(state, 'Washing, grading, freight', -takes.washing);
  if (flies) { winter.flown = weigh(winter.flown + kg); winter.flights += 1; winter.money += takes.money; box.served = weigh(box.served + takes.promised); } else winter.home = weigh(winter.home + kg);
  state.takings += takes.money - takes.quarter - takes.tenth;
  box.kg = 0; box.was = 0; box.grade = 1; box.asks = false; box.gone = { flew: flies, why, kg, arrives: takes.arrives };
}
