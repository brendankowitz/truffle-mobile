/** One morning with a dog. The player leads, the dog knows, and everything it says it says with its body. */
import { createRng } from './rng';

export const FIELD = { w: 100, h: 118 } as const;
export type Grade = 'extra' | 'first' | 'second' | 'pieces';
/** What each grade fetches, against first grade. */
export const GRADES: Readonly<Record<Grade, number>> = { extra: 1.2, first: 1, second: 0.75, pieces: 0.45 };
export interface Spot { readonly x: number; readonly y: number }
export interface Truffle extends Spot { readonly grams: number; readonly fine: number; found: boolean; /** What it came out as. */ grade?: Grade; /** Whether beetles have got into it, which shows as it comes up. */ tunnelled?: boolean }
/** What a truffle comes out as, by how fine it grew and how often it was nicked. */
export function gradeOf(fine: number, nicks = 0): Grade { const worth = (fine > 0.45 ? 3 : fine > 0.12 ? 2 : 1) - nicks; return worth >= 3 ? 'extra' : worth === 2 ? 'first' : worth === 1 ? 'second' : 'pieces'; }
export interface HuntSetup {
  readonly seed: number;
  readonly truffles: number;
  /** Between 0 and 1: how surely the dog knows. */ readonly skill: number;
  readonly drive: number; readonly steadiness: number;
  /** A dog that never digs on its own, for whoever wants no hurry. */ readonly patient: boolean;
  /** How long its morning is, from 1 to 5. A whole one if not said. */ readonly stamina?: number;
  /** How far it leans towards what it smells, against where it is led. Between 0 and 0.8, and not at all if not said. */ readonly wander?: number;
  /** How often it nicks what it digs up by itself. Once if not said. */ readonly bite?: number;
  /** How many of the truffles beetles have got into. None if not said. */ readonly tunnelled?: number;
}
export type Mood = 'trot' | 'sniff' | 'sit' | 'dig';
export interface Hunt {
  readonly setup: HuntSetup;
  readonly trees: readonly Spot[];
  readonly truffles: Truffle[];
  wind: Spot;
  dog: { x: number; y: number; dx: number; dy: number; mood: Mood };
  /** How strongly it smells something, 0 to 1. */
  scent: number;
  /** What is left of the morning, of 1. */
  left: number;
  /** Ticks since it sat down. */
  waited: number;
  near: number;
  at: Truffle | null;
  lift: (Lift & { readonly dug: boolean }) | null;
  readonly grades: Grade[];
  /** The truffles that have been lifted, in the order of their grades. */
  readonly lifted: Truffle[];
  over: boolean;
  tick: number;
}
export type HuntEvent = 'sat' | 'dug' | 'praised' | 'nick' | 'out' | 'over' | 'whiff';

const length = (x: number, y: number): number => Math.sqrt(x * x + y * y);
/** The ticks that a dog of full stamina can be led about, and how many fewer for each point less. */
const MORNING = 1200, TIRES = 100;

export function newHunt(setup: HuntSetup): Hunt {
  const rng = createRng(setup.seed), trees: Spot[] = [], truffles: Truffle[] = [];
  for (let row = 0; row < 4; row += 1) for (let i = 0; i < 3; i += 1) trees.push({ x: 18 + i * 32 + (rng.next() - 0.5) * 6, y: 18 + row * 28 + (rng.next() - 0.5) * 5 });
  // Each lies near a tree, and not beside another.
  for (let tries = 0; truffles.length < setup.truffles && tries < 400; tries += 1) {
    const tree = trees[Math.floor(rng.next() * trees.length)];
    if (tree === undefined) break;
    const spot = { x: tree.x + (rng.next() - 0.5) * 24, y: tree.y + 3 + (rng.next() - 0.35) * 16 };
    if (spot.x < 6 || spot.x > FIELD.w - 6 || spot.y < 10 || spot.y > FIELD.h - 8 || length(spot.x - tree.x, spot.y - tree.y) < 6 || truffles.some((other) => length(other.x - spot.x, other.y - spot.y) < 19)) continue;
    truffles.push({ ...spot, grams: Math.round(18 + rng.next() * rng.next() * 160), fine: rng.next(), found: false });
  }
  // Which of them are tunnelled is drawn apart, so that the field lies as it would without.
  const bad = createRng(~setup.seed), sound = [...truffles];
  for (let left = setup.tunnelled ?? 0; left > 0 && sound.length > 0; left -= 1) { const [one] = sound.splice(Math.floor(bad.next() * sound.length), 1); if (one !== undefined) one.tunnelled = true; }
  const winds: readonly Spot[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0.8, y: 0.6 }, { x: -0.8, y: 0.6 }];
  return { setup, trees, truffles, wind: winds[Math.floor(rng.next() * winds.length)] ?? { x: 1, y: 0 }, dog: { x: 50, y: FIELD.h - 6, dx: 0, dy: -1, mood: 'trot' }, scent: 0, left: 1, waited: 0, near: 0, at: null, lift: null, grades: [], lifted: [], over: false, tick: 0 };
}

/** Scent drifts with the wind: it reaches far downwind, and hardly at all upwind. */
export function scentAt({ truffles, wind }: Hunt, x: number, y: number): { readonly strength: number; readonly of: Truffle | null; readonly far: number } {
  let strength = 0, of: Truffle | null = null, far = Infinity;
  for (const truffle of truffles) {
    if (truffle.found) continue;
    const dx = x - truffle.x, dy = y - truffle.y, along = dx * wind.x + dy * wind.y, across = dx * wind.y - dy * wind.x, reach = along > 0 ? along * 0.42 : along * 1.35, s = 1 / (1 + (across * across * 1.3 + reach * reach) / 70);
    if (s > strength) { strength = s; of = truffle; far = length(dx, dy); }
  }
  return { strength, of, far };
}

/** One tick of a thirtieth of a second. `lead` is where the player's finger is, or null. */
export function stepHunt(hunt: Hunt, lead: Spot | null): HuntEvent[] {
  const events: HuntEvent[] = [], { dog, setup } = hunt;
  if (hunt.over || hunt.lift !== null) return events;
  hunt.tick += 1;
  if (dog.mood === 'sit') {
    hunt.waited += 1;
    // Some dogs cannot wait to be told.
    if (!setup.patient && hunt.waited > 130 + setup.steadiness * 45) { dog.mood = 'dig'; hunt.lift = { up: 0, nicks: setup.bite ?? 1, calm: 0, dug: true }; events.push('dug'); }
    return events;
  }
  const { strength, of, far } = scentAt(hunt, dog.x, dog.y), was = hunt.scent, notices = strength * (0.55 + 0.45 * setup.skill);
  hunt.scent = was + (notices - was) * 0.12;
  if (was < 0.3 && hunt.scent >= 0.3) events.push('whiff');
  dog.mood = hunt.scent > 0.3 ? 'sniff' : 'trot';
  if (of !== null && far < 4.5 + setup.skill * 4) {
    hunt.near += 1;
    if (hunt.near > 9) { dog.mood = 'sit'; hunt.at = of; hunt.waited = 0; hunt.near = 0; events.push('sat'); return events; }
  } else hunt.near = 0;
  if (lead === null) return events;
  const dx = lead.x - dog.x, dy = lead.y - dog.y, d = length(dx, dy);
  if (d < 1.2) return events;
  // It slows down by itself where there is something to smell. That is the best sign of all.
  const pace = (0.62 + setup.drive * 0.09) * (1 - 0.62 * Math.min(1, hunt.scent * 1.25)), step = Math.min(d, pace);
  dog.dx = dx / d; dog.dy = dy / d;
  if (setup.wander !== undefined && setup.wander > 0 && of !== null && far > 0) {
    // It leans less than it is led, so every step still brings it nearer to the finger, and there is nowhere that it cannot be taken.
    const lean = setup.wander * Math.min(1, hunt.scent), x = dog.dx + lean * (of.x - dog.x) / far, y = dog.dy + lean * (of.y - dog.y) / far, l = length(x, y);
    dog.dx = x / l; dog.dy = y / l;
  }
  dog.x = Math.max(3, Math.min(FIELD.w - 3, dog.x + dog.dx * step)); dog.y = Math.max(6, Math.min(FIELD.h - 3, dog.y + dog.dy * step));
  hunt.left = Math.max(0, hunt.left - 1 / (MORNING - TIRES * (5 - (setup.stamina ?? 5))));
  if (hunt.left === 0) { hunt.over = true; events.push('over'); }
  return events;
}

/** A tap while the dog sits. */
export function praise(hunt: Hunt): HuntEvent[] {
  if (hunt.dog.mood !== 'sit' || hunt.lift !== null) return [];
  hunt.lift = { up: 0, nicks: 0, calm: 0, dug: false };
  return ['praised'];
}
/** How far a finger may pull in a tick, of a whole lift, before the skin tears. */
export const GENTLE = 0.035;
/** A truffle on its way out of the ground: how far it is, of 1, how often it was nicked, and for how many ticks no other nick counts. */
export interface Lift { up: number; nicks: number; calm: number }
/** One tick of a pull, with a morning around it or without. */
export function raise(lift: Lift, by: number): ('nick' | 'out')[] {
  const events: ('nick' | 'out')[] = [];
  if (lift.calm > 0) lift.calm -= 1;
  if (by <= 0) return events;
  if (by > GENTLE && lift.calm === 0) { lift.nicks += 1; lift.calm = 12; events.push('nick'); }
  lift.up = Math.min(1, lift.up + Math.min(by, GENTLE));
  if (lift.up >= 1) events.push('out');
  return events;
}
export function pull(hunt: Hunt, by: number): HuntEvent[] {
  const { lift, at } = hunt;
  if (lift === null || at === null) return [];
  const events: HuntEvent[] = raise(lift, by);
  if (!events.includes('out')) return events;
  at.grade = gradeOf(at.fine, lift.nicks); hunt.grades.push(at.grade); hunt.lifted.push(at);
  at.found = true; hunt.lift = null; hunt.at = null; hunt.scent = 0; hunt.dog.mood = 'trot';
  if (hunt.truffles.every(({ found }) => found)) { hunt.over = true; events.push('over'); }
  return events;
}
export interface HuntResult { readonly found: number; readonly of: number; /** The mean worth of what was lifted. */ readonly quality: number; /** The share of them that came out as second grade or in pieces, unless nothing was lifted. */ readonly small?: number; /** Whether one of them was of the best grade. */ readonly extra?: boolean }
export const resultOf = ({ grades, truffles }: Hunt): HuntResult => ({ found: grades.length, of: truffles.length, quality: grades.length === 0 ? 0.9 : grades.reduce((sum, grade) => sum + GRADES[grade], 0) / grades.length, extra: grades.includes('extra'), ...(grades.length === 0 ? {} : { small: grades.filter((grade) => grade === 'second' || grade === 'pieces').length / grades.length }) });
