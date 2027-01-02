/** People who take on Teruel. They go by what the player can know: the counts of this winter, flies and rings, and the forecast. */
import { ACROSS, BLOCKS, seasonOf } from '@game/content';
import { createRng, mixSeed } from '@game/rng';
import { neighbours, type Beetles, type Counted, type GameState, type Outlook } from '@game/state';
import { apply, canHunt } from '@game/step';
import { CAREFUL, raises, type Habits } from './players';

const ALL: readonly number[] = Array.from({ length: BLOCKS }, (_, id) => id);
type Weights = readonly number[];
type Sets = (state: GameState, beetles: Beetles) => void;
const apart = (one: number, other: number): number => Math.abs((one % ACROSS) - (other % ACROSS)) + Math.abs(Math.floor(one / ACROSS) - Math.floor(other / ACROSS));
/** What a block looks like it bears: flies, and then a ring. Nothing where it has been dug. */
const looks = (state: GameState, id: number): number => { const block = state.blocks[id]; return block !== undefined && canHunt(state, block) ? (block.flies ? 2.4 : 0.8) * (block.brule ? 1.15 : 1) : 0; };
const crop = (state: GameState): Weights => ALL.map((id) => looks(state, id)), same = (): Weights => ALL.map(() => 1);
/** What those traps guard. */
const GUARDS = ALL.map((trap) => [trap, ...neighbours(trap)]);
function cover(traps: readonly number[], worth: Weights): number {
  const done = new Set<number>(); let sum = 0;
  for (const trap of traps) for (const id of GUARDS[trap] ?? []) if (!done.has(id)) { done.add(id); sum += worth[id] ?? 0; }
  return sum;
}
const without = (traps: readonly number[], trap: number): readonly number[] => traps.filter((one) => one !== trap);
/** One trap after another, each where it guards the most that no other does. */
function bestSpots(many: number, worth: Weights): readonly number[] {
  const traps: number[] = [];
  for (let i = 0; i < many; i += 1) { const next = ALL.filter((id) => !traps.includes(id)).map((id) => ({ id, by: cover([...traps, id], worth) })).sort((a, b) => b.by - a.by)[0]; if (next !== undefined) traps.push(next.id); }
  return traps;
}
const move = (state: GameState, from: number | null, to: number): void => { apply(state, { type: 'trap', from, to }); };
/** Before the first week they go anywhere, and after it one of them does. */
const winter = (opens: (state: GameState, many: number) => readonly number[], then: Sets) => (state: GameState): void => {
  const { beetles } = state;
  if (beetles === null) return;
  if (beetles.week > 0) { then(state, beetles); return; }
  const spots = opens(state, beetles.traps.length + beetles.spare);
  for (const trap of [...beetles.traps]) if (!spots.includes(trap)) apply(state, { type: 'trap', from: trap, to: null });
  for (const spot of spots) if (!beetles.traps.includes(spot)) move(state, null, spot);
};
/** The one move that guards more than now, if there is one. */
function guardMore(state: GameState, { traps }: Beetles, worth: Weights): void {
  let best = cover(traps, worth) + 1e-6, move1: readonly [number, number] | null = null;
  for (const from of traps) for (const to of ALL) if (!traps.includes(to)) { const all = cover([...without(traps, from), to], worth); if (all > best) { best = all; move1 = [from, to]; } }
  if (move1 !== null) move(state, move1[0], move1[1]);
}
const lastWeek = ({ counts, week }: Beetles): readonly Counted[] => counts.filter((one) => one.week === week - 1);

/** How much speaks for a nest on each block. What a trap has cleared this winter is crossed out, and the points are those of the last week alone. */
function guesses(beetles: Beetles): ReadonlyMap<number, number> {
  const out = new Set<number>(), points = new Map<number, number>();
  for (const { block, tally } of beetles.counts) for (const id of ALL) if (apart(id, block) <= { none: 2, few: 1, many: 0 }[tally]) out.add(id);
  for (const { block, tally } of lastWeek(beetles)) for (const id of ALL) { const far = apart(id, block), by = tally === 'many' ? (far === 1 ? 1 : far === 2 ? 0.25 : 0) : tally === 'few' && far === 2 ? 0.5 : 0; if (by > 0 && !out.has(id)) points.set(id, (points.get(id) ?? 0) + by); }
  return points;
}
const likely = (beetles: Beetles): readonly number[] => [...guesses(beetles)].filter(([, points]) => points >= 1).map(([id]) => id);
/** What each remembers of the last winter once it is over, as its counts go when the next one opens. */
const MEMORY = new WeakMap<GameState, readonly number[]>();
const remembers = (state: GameState): void => { if (state.beetles !== null && seasonOf(state.season) === 'autumn') MEMORY.set(state, likely(state.beetles)); };
/** Goes after the likeliest nest, and guards where there is none to go after. `slips` is how often it leaves the traps where they are. */
const reads = (worth: (state: GameState) => Weights, slips = 0) => winter((state, many) => {
  const first = (MEMORY.get(state) ?? []).slice(0, 2); return [...first, ...bestSpots(many - first.length, worth(state).map((by, id) => (first.some((one) => apart(one, id) <= 1) ? 0 : by)))];
}, (state, beetles) => {
  if ((mixSeed(state.seed, 77 + beetles.week + 31 * beetles.boards.length) % 1000) / 1000 < slips) return;
  const { traps } = beetles, by = worth(state), quiet = new Set(lastWeek(beetles).filter(({ tally }) => tally === 'none').map(({ block }) => block)), left = (trap: number): number => cover(without(traps, trap), by) + (quiet.has(trap) ? 1 : 0);
  const [best] = [...guesses(beetles)].filter(([id, points]) => points >= 1 && !traps.includes(id)).sort(([a, one], [b, other]) => other + 0.2 * (by[b] ?? 0) - one - 0.2 * (by[a] ?? 0)), [spare] = [...traps].sort((a, b) => left(b) - left(a));
  if (best !== undefined && spare !== undefined) move(state, spare, best[0]); else guardMore(state, beetles, by);
});
/** The traps by the flies, and then one that shows none goes beside the first that shows many. */
const follows = winter((state, many) => bestSpots(many, crop(state)), (state, beetles) => {
  const shown = lastWeek(beetles), on = (tally: Counted['tally']): number | undefined => beetles.traps.find((trap) => shown.some((one) => one.block === trap && one.tally === tally)), loud = on('many'), idle = on('none');
  if (loud === undefined || idle === undefined) return;
  const free = neighbours(loud).filter((id) => !beetles.traps.includes(id)), to = free[(state.seed + beetles.week) % Math.max(1, free.length)]; if (to !== undefined) move(state, idle, to);
});
const stays: Sets = () => undefined;
/** Blocks 1, 8, 10 and 17, and two more where more traps were ordered. */
const fixed = winter((_, many) => [1, 8, 10, 17, 4, 14].slice(0, many), stays);
const ORDER = [6, 13, 1, 18, 8, 10, 4, 16, 12, 0, 19, 7, 14, 5, 2, 17, 9, 11, 3, 15] as const;
/** One trap a week, to wherever that says. */
const wanders = (next: (state: GameState, beetles: Beetles) => number): Sets => (state, beetles) => { const { traps, week, boards } = beetles, from = traps[(week + boards.length) % traps.length], to = next(state, beetles); if (from !== undefined && !traps.includes(to)) move(state, from, to); };
const nth = ({ boards }: Beetles, n: number): number => ORDER[((boards.length - 1) * 8 + n) % BLOCKS] ?? 0;
const round = winter(({ beetles }, many) => (beetles === null ? [] : Array.from({ length: many }, (_, n) => nth(beetles, n))), wanders((_, beetles) => nth(beetles, 3 + beetles.week)));
const any = (state: GameState, week: number, many: number): readonly number[] => { const chance = createRng(mixSeed(state.seed, 77 + state.season * 7 + week)), spots = new Set<number>(); chance.next(); while (spots.size < many) spots.add(Math.floor(chance.next() * BLOCKS)); return [...spots]; };
const anywhere = winter((state, many) => any(state, 0, many), wanders((state, { week }) => any(state, week, 1)[0] ?? 0));

/** The block that is worth most, and any among equals. */
const pick = (weighs: (state: GameState) => (id: number) => number) => (state: GameState): number | undefined => { const worth = weighs(state), chance = createRng(mixSeed(mixSeed(state.seed, state.season), state.hunted.length)); return state.blocks.filter((block) => canHunt(state, block)).map(({ id }) => ({ id, by: worth(id) + 0.1 * chance.next() })).sort((a, b) => b.by - a.by)[0]?.id; };
/** How much is likely to be spoiled there. */
const dangers = ({ beetles }: GameState): ((id: number) => number) => { const nests = beetles === null ? [] : likely(beetles), traps = beetles?.traps ?? []; return (id) => Math.min(0.7, nests.reduce((sum, nest) => sum + ([0.25, 0.12][apart(nest, id)] ?? 0), 0) * (traps.some((trap) => apart(trap, id) <= 1) ? 0.4 : 1)); };
const byCrop = pick((state) => (id) => looks(state, id)), wary = pick((state) => { const danger = dangers(state); return (id) => looks(state, id) * (1 - danger(id)); });
/** Orders two more traps from that outlook on, or never. */
const orders = (from: Outlook | null) => (state: GameState): void => { remembers(state); if (seasonOf(state.season) === 'autumn' && from !== null && (state.danger?.outlook ?? -1) >= from) apply(state, { type: 'prepare' }); };
/** No lime, no promise to the restaurant, no pipes. The gift stays at home, and so do the traps. */
const grower = (sets: NonNullable<Habits['sets']>, digs: NonNullable<Habits['digs']> = byCrop, from: Outlook | null = 1, more: Partial<Habits> = {}): Habits => ({ ...CAREFUL, doses: 0, signs: 0, water: false, refuses: ['bore'], answers: { fair: 1, shiny: 1 }, rounds: orders(from), sets, digs, ...more });
/** Trains Mudge, hunts less well, and neither tests nor tends. */
const learner = (sets: NonNullable<Habits['sets']> = follows, more: Partial<Habits> = {}, from: Outlook | null = 2): Habits => grower(sets, byCrop, from, { tests: false, tends: false, well: 0.5, way: 'mudge', ...more });
const none = (): void => undefined;
export const TERUEL = {
  careful: grower(reads(crop, 0.25), wary),
  sure: grower(reads(crop), wary),
  withDog: grower(reads(crop), wary, 1, { ...raises('mudge'), refuses: ['bore', 'puppy'] }),
  ordersAlways: grower(reads(crop), wary, 0),
  ordersNever: grower(reads(crop), wary, null),
  cropOnly: grower(winter((state, many) => bestSpots(many, crop(state)), (state, beetles) => { guardMore(state, beetles, crop(state)); })),
  cropNeverMoves: grower(winter((state, many) => bestSpots(many, crop(state)), stays)),
  countsOnly: grower(reads(same)),
  sameFour: grower(fixed),
  goesRound: grower(round),
  anywhere: grower(anywhere),
  noTraps: grower(none, byCrop, null),
  learner: learner(),
  learnerWhoReads: learner(reads(crop)),
  learnerSameFour: learner(fixed, {}, null),
  learnerNoTraps: learner(none, {}, null),
  nothing: grower(none, () => undefined, null, { hunts: 0, works: false, fence: false, tests: false, tends: false, top: false }),
} as const satisfies Readonly<Record<string, Habits>>;
