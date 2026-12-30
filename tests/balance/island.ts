/** Players for the island that smells of cabbage. They see what `seen` shows, and nothing else. */
import { BLOCKS } from '@game/content';
import { around, basketsOf, blown, dig, fieldOf, goOn, isDone, ISLAND, lookOf, newEvening, seen, sideOf, tear, wonBy, type Baskets, type Buried, type Evening, type Seen } from '@game/island';
import { createRng, mixSeed } from '@game/rng';

const ALL = Array.from({ length: BLOCKS }, (_, at) => at), same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((one, i) => one === b[i]);
const each = (of: readonly (number | null)[]): number[] => [...new Set(of.filter((at) => at !== null))].sort((a, b) => a - b);
/** How good a patch looks. The best is dug, and one of the best by chance. */
type Score = (at: number, now: Seen, field: number) => number;
const near = (at: number, { rings }: Seen): number => rings.filter((ring) => around(ring).includes(at)).length;
/** Flies that the wind may have brought from here. The usual way of the wind counts first. */
const windward = (at: number, { flies }: Seen, field: number): number => Math.max(0, ...(ISLAND.wind[field] ?? []).map((by) => (flies.includes(blown(at, by) ?? -1) ? 1 : 0)));
const looks = (at: number, { puffins }: Seen): number => (puffins !== null && sideOf(at) === puffins ? 1 : 0);
const ruled: Score = (at, now, field) => 4 * windward(at, now, field) + 3 * Math.min(1, near(at, now)) + 0.5 * Math.max(0, near(at, now) - 1);
const SCORES = {
  guesses: () => 0,
  /** Digs in the ring itself, or right under the flies. */
  hasty: (at, { rings, flies }) => (rings.includes(at) || flies.includes(at) ? 1 : 0),
  /** Knows what a ring says, and forgets the wind. */
  rings: near,
  /** Rings and wind, and never a look at the puffins. */
  wind: ruled,
  /** All three signs, by rule of thumb. */
  careful: (at, now, field) => ruled(at, now, field) + 0.8 * looks(at, now),
} as const satisfies Record<string, Score>;
export type IslandPlayer = keyof typeof SCORES | 'learns' | 'exact';
/** The best patch of those without a hole. */
function best(now: Seen, score: (at: number) => number, roll: () => number): number {
  const free = ALL.filter((at) => now.holes.every((hole) => hole.at !== at)), of = free.map(score), most = Math.max(...of), top = free.filter((_, i) => (of[i] ?? 0) >= most - 1e-9);
  return top[Math.floor(roll() * top.length)] as number;
}

/** One way in which everything may lie, and how likely it is against the others. */
export interface Way { readonly lies: readonly Buried[]; readonly weight: number }
/** Every way that gives just these signs. Taken at the start of a field, before anybody has dug. */
export function waysOf({ rings, flies, puffins }: Seen, field: number): readonly Way[] {
  const winds = ISLAND.wind[field] ?? [], single: Way[] = [];
  // The one the wind took farther may be over the sea like the one it did not, so both ways count for it.
  for (const at of ALL) for (const ring of around(at)) if (rings.includes(ring)) for (const by of winds) { const to = blown(at, by); if (to === null || flies.includes(to)) single.push({ lies: [{ at, ring, flies: to }], weight: 1 / around(at).length / winds.length }); }
  const ways: Way[] = [];
  for (const [i, a] of single.entries()) for (const [j, b] of single.entries()) if (j > i && b.lies[0]?.at !== a.lies[0]?.at) for (const c of single.slice(j + 1)) if (c.lies[0]?.at !== a.lies[0]?.at && c.lies[0]?.at !== b.lies[0]?.at) {
    const lies = [...a.lies, ...b.lies, ...c.lies];
    if (same(each(lies.map(({ ring }) => ring)), rings) && same(each(lies.map((one) => one.flies)), flies) && (puffins === null || lookOf(lies) === puffins)) ways.push({ lies, weight: a.weight * b.weight * c.weight });
  }
  return ways;
}
/** Those that still hold after what has been dug since. */
export const still = (ways: readonly Way[], { holes, flies, puffins }: Seen): readonly Way[] => ways.filter(({ lies }) => {
  const left = lies.filter(({ at }) => holes.every((hole) => hole.at !== at));
  return holes.every(({ at, truffle }) => lies.some((one) => one.at === at) === truffle) && same(each(left.map((one) => one.flies)), flies) && (puffins === null || lookOf(left) === puffins);
});
/** How likely a truffle still lies in a patch. */
export const chanceOf = (ways: readonly Way[], at: number): number => { let all = 0, there = 0; for (const { lies, weight } of ways) { all += weight; if (lies.some((one) => one.at === at)) there += weight; } return there / all; };

export interface Night extends Baskets { readonly by: 'you' | 'level' | 'ferris'; readonly digs: number; readonly evening: Evening }
/** A whole evening of a player who tears so many of a hundred truffles. */
export function evening(who: IslandPlayer, seed: number, tears = 0): Night {
  const rng = createRng(mixSeed(seed, 31337)), roll = (): number => rng.next(); let now = newEvening(seed), ways: readonly Way[] = [], digs = 0;
  while (!isDone(now)) {
    const sight = seen(now), field = fieldOf(now);
    if (sight.over) { now = goOn(now); continue; }
    let score: (at: number) => number;
    if (who === 'exact') { ways = sight.holes.length === 0 ? waysOf(sight, field) : still(ways, sight); score = (at) => chanceOf(ways, at); } else { const by = SCORES[who === 'learns' ? (field === 0 ? 'hasty' : 'wind') : who]; score = (at) => by(at, sight, field); }
    const had = basketsOf(now).you; now = dig(now, best(sight, score, roll)); digs += 1;
    if (basketsOf(now).you > had && roll() * 100 < tears) now = tear(now);
  }
  return { ...basketsOf(now), by: wonBy(now) ?? 'level', digs, evening: now };
}
