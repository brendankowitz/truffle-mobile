/** The player's companion, and those who can be hired in its place. */
import type { Companion } from './content';
import type { Dog, GameState, Way } from './state';

export interface Nature {
  /** From 1 to 5. The nose tells how much is found, drive how fast it goes, stamina how long its morning is, and steadiness how long it waits before it digs. */
  readonly nose: number; readonly drive: number; readonly stamina: number; readonly steadiness: number;
  /** Trust on the first day, trust for each season's play, and the most that it will ever give, of 10. */
  readonly bond: number; readonly play: number; readonly trust: number;
  /** What a lesson is worth to it, against one for Mudge. */ readonly learns: number;
  /** The share of what it finds that never comes home. */ readonly eats: number;
  /** How far it leans towards what it smells, and how often it nicks what it digs up by itself. As in HuntSetup. */ readonly wander: number; readonly bite: number;
}
/** Mudge is the measure. The rules are written so that these numbers for Mudge change nothing.
 * The others are of more use on the first day. When there is no more to teach and no more trust to win, none finds more than Mudge, and each has a shorter morning and trusts the player less. */
export const NATURE = {
  // Slow to start, and the deepest trust of them all.
  mudge: { nose: 3, drive: 4, stamina: 5, steadiness: 4, bond: 3, play: 1.2, trust: 10, learns: 1, eats: 0, wander: 0, bite: 1 },
  // Short legs and a mind of its own, but quick to learn.
  dachshund: { nose: 3, drive: 2, stamina: 4, steadiness: 2, bond: 4, play: 1.2, trust: 8, learns: 1.2, eats: 0, wander: 0, bite: 1 },
  // Loves everybody at once. The nose is soft and the morning short.
  cavalier: { nose: 2, drive: 3, stamina: 3, steadiness: 5, bond: 5, play: 1.8, trust: 9, learns: 1, eats: 0, wander: 0, bite: 1 },
  // Follows its nose wherever it is led, and so is slow to learn.
  beagle: { nose: 4, drive: 4, stamina: 4, steadiness: 2, bond: 4, play: 1.2, trust: 8, learns: 0.85, eats: 0, wander: 0.5, bite: 1 },
  // Needs the least teaching, and would rather eat it.
  piglet: { nose: 5, drive: 3, stamina: 4, steadiness: 1, bond: 3, play: 1.2, trust: 7, learns: 1.25, eats: 0.03, wander: 0, bite: 2 },
  hire: { drive: 4, steadiness: 3 },
} as const satisfies Record<Companion, Nature> & Record<'hire', Pick<Nature, 'drive' | 'steadiness'>>;
/** What a point of nose above or below Mudge's adds to the share found. */
const NOSE = 0.02;

export const SCHOOL = 5;
export const STAGES = ['Imprint', 'Buried targets', 'Mentor', 'Independent'] as const;
/** Which of the four stages a dog is in. */
export const stageOf = ({ schooling }: Dog): number => Math.min(3, Math.floor(schooling / 1.25));
/** The share of ripe truffle that a way of looking finds. */
export function findRate(state: GameState, way: Way): number {
  if (way === 'hire') return 0.8;
  if (way === 'rake') return 0.4;
  return state.dog === null ? 0 : Math.min(0.95, 0.3 + 0.5 * Math.min(1, state.dog.schooling / SCHOOL) + 0.018 * state.dog.bond + NOSE * (NATURE[state.dog.name].nose - NATURE.mudge.nose));
}
/** A lesson: worth more when it went well, and little the second time in a season. */
export function teach(dog: Dog, well: number): void {
  const { learns } = NATURE[dog.name];
  if (dog.lessons === 0) dog.schooling = Math.min(SCHOOL, dog.schooling + 0.8 * learns + 0.35 * learns * well);
  else { dog.schooling = Math.min(SCHOOL, dog.schooling + 0.3 * learns); dog.bond = Math.max(0, dog.bond - 1); }
  dog.lessons += 1;
}
/** Trust grows no further than its nature lets it. */
export function befriend(dog: Dog, by: number): void { dog.bond = Math.min(NATURE[dog.name].trust, dog.bond + by); }
export function playWith(dog: Dog): void { if (!dog.played) { befriend(dog, NATURE[dog.name].play); dog.played = true; } }
