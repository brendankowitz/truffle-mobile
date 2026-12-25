/** Mudge, and those who can be hired in their place. */
import type { Dog, GameState, Way } from './state';

export const SCHOOL = 5;
export const STAGES = ['Imprint', 'Buried targets', 'Mentor', 'Independent'] as const;
/** Which of the four stages a dog is in. */
export const stageOf = ({ schooling }: Dog): number => Math.min(3, Math.floor(schooling / 1.25));
/** The share of ripe truffle that a way of looking finds. */
export function findRate(state: GameState, way: Way): number {
  if (way === 'hire') return 0.8;
  if (way === 'rake') return 0.6;
  return state.dog === null ? 0 : Math.min(0.95, 0.3 + 0.5 * Math.min(1, state.dog.schooling / SCHOOL) + 0.018 * state.dog.bond);
}
/** A lesson: worth more when it went well, and little the second time in a season. */
export function teach(dog: Dog, well: number): void {
  if (dog.lessons === 0) dog.schooling = Math.min(SCHOOL, dog.schooling + 0.8 + 0.35 * well);
  else { dog.schooling = Math.min(SCHOOL, dog.schooling + 0.3); dog.bond = Math.max(0, dog.bond - 1); }
  dog.lessons += 1;
}
export function playWith(dog: Dog): void { if (!dog.played) { dog.bond = Math.min(10, dog.bond + 1.2); dog.played = true; } }
export const NATURE = { mudge: { drive: 4, steadiness: 4 }, hire: { drive: 4, steadiness: 3 } } as const;
