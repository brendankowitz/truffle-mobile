/** What eats truffle under the trees, and the traps against it: the nests as winter opens, a week with the traps out, what each of them shows, and which winters were clean. The screens may ask for anything here but the nests. */
import { ACROSS, BEETLE_YEAR, BEETLES, BLOCKS, lastSeasonOf, PLACES, seasonOf, yearOf, type Goal, type Place, type PlaceId } from './content';
import { createRng, mixSeed, type Rng } from './rng';
import { neighbours, type Beetles, type Board, type Counted, type Danger, type GameState, type Tally } from './state';

export const newBeetles = (place: PlaceId): Beetles | null => ((PLACES[place] as Place).beetles === null ? null : { traps: [], spare: 0, moved: null, week: 0, last: false, counts: [], lent: false, hinted: false, warned: false, dug: null, boards: [] });
/** There are never more nests than that, whatever comes together. */
export const MOST = BEETLES.most + BEETLE_YEAR.nests;
/** How many blocks lie between two of them, along the edges. */
const apart = (one: number, other: number): number => Math.abs((one % ACROSS) - (other % ACROSS)) + Math.abs(Math.floor(one / ACROSS) - Math.floor(other / ACROSS));
/** Dice of its own for each year and each thing that is cast in it: 1 for the forecast, 2 for the nests, 3 for whether a beetle year comes true, and 10 and the week for the counts. Nothing that anybody does moves them, and they move nothing else. */
export function diceOf({ seed, season }: Pick<GameState, 'seed' | 'season'>, what: number): Rng { const rng = createRng(mixSeed(mixSeed(seed, 12_001 + yearOf(season)), what)); rng.next(); return rng; }
/** The winter that is on, or the last one. */
const boardOf = ({ beetles }: Pick<GameState, 'beetles'>): Board | undefined => beetles?.boards.at(-1);
const nestsOn = (board: Board): readonly number[] => board.nests.filter(({ cleared }) => !cleared).map(({ block }) => block);

/** The traps that there are this winter: two more if they were ordered, and one fewer if it was lent. */
/** How many nests were cleared in all the winters so far, which the player was told of each time. */
export const clearedOf = ({ boards }: Beetles): number => boards.reduce((all, { nests }) => all + nests.filter(({ cleared }) => cleared).length, 0);
export const trapsOf = ({ beetles, danger }: { readonly beetles: Beetles | null; readonly danger: Danger | null }, more: number): number => (beetles === null ? 0 : BEETLES.traps + (danger?.ready === true ? more : 0) - (beetles.lent ? 1 : 0));
/** As winter opens. What was left alone last winter stays, and has another beside it. Then a few new ones come anywhere, and a beetle year has `surge` more. The traps lie where they stood last. */
export function beetlesOpen(state: GameState, surge: number, more: number): void {
  const { beetles } = state;
  if (beetles === null) return;
  const was = boardOf(state), rng = diceOf(state, 2), nests: Board['nests'] = (was === undefined ? [] : nestsOn(was)).map((block) => ({ block, from: block, cleared: false }));
  const free = (id: number): boolean => !nests.some(({ block }) => block === id), some = (of: readonly number[]): number | undefined => of[Math.floor(rng.next() * of.length)];
  const anywhere = (many: number): void => { for (let i = 0; i < many; i += 1) { const block = some(Array.from({ length: BLOCKS }, (_, id) => id).filter(free)); if (block !== undefined) nests.push({ block, from: null, cleared: false }); } };
  if (was === undefined) anywhere(BEETLES.start);
  else {
    for (const { block: from } of [...nests]) { const block = nests.length < BEETLES.most ? some(neighbours(from).filter(free)) : undefined; if (block !== undefined) nests.push({ block, from, cleared: false }); }
    // All of them come or none, so that there can be a few more than `most` after them.
    if (nests.length < BEETLES.most) anywhere(Math.min(BEETLES.fresh, MOST - nests.length));
  }
  anywhere(Math.min(surge, MOST - nests.length));
  const traps = trapsOf(state, more);
  beetles.boards.push({ year: yearOf(state.season), traps, sound: 0, spoiled: 0, nests, stood: Array<number>(BLOCKS).fill(0), harm: Array<number>(BLOCKS).fill(0) });
  beetles.traps = beetles.traps.slice(0, traps); beetles.spare = traps - beetles.traps.length;
  Object.assign(beetles, { moved: null, week: 0, last: false, counts: [], dug: null });
}
/** As winter ends, the one that was lent comes back. */
export function beetlesEnd({ beetles }: GameState): void { if (beetles !== null) { beetles.lent = false; beetles.moved = null; } }

export const isGuarded = ({ traps }: Pick<Beetles, 'traps'>, block: number): boolean => traps.some((trap) => apart(trap, block) < 2);
/** What the nests do on each block in a week, with nobody guarding it. */
function harms(nests: readonly number[]): readonly number[] { return Array.from({ length: BLOCKS }, (_, id) => Math.min(BEETLES.worst, nests.reduce((sum, nest) => sum + (BEETLES.near[apart(nest, id)] ?? 0), 0))); }
/** A week with the traps where they are. Truffle is spoiled, each trap shows its count, and then those that stand on a nest have cleared it. */
export function weekGoesBy(state: GameState): void {
  const { beetles } = state, board = boardOf(state);
  if (beetles === null || board === undefined) return;
  if (between(state) !== null) beetles.hinted = true;
  const nests = nestsOn(board), harm = harms(nests), rng = diceOf(state, 10 + beetles.week), noise = harm.map(() => 1 - BEETLES.noise + 2 * BEETLES.noise * rng.next());
  // What has been dug is out of their reach.
  for (const [id, of] of harm.entries()) if (!state.hunted.includes(id)) { const had = board.harm[id] ?? 0; board.harm[id] = had + (1 - had) * of * (isGuarded(beetles, id) ? BEETLES.guard : 1); }
  for (const block of [...beetles.traps].sort((a, b) => a - b)) {
    const signs = [block, ...neighbours(block)].reduce((sum, id) => sum + (harm[id] ?? 0), 0) * (noise[block] ?? 1), tally: Tally = signs >= BEETLES.many ? 'many' : signs >= BEETLES.few ? 'few' : 'none';
    beetles.counts.push({ block, tally, week: beetles.week, cleared: nests.includes(block) }); board.stood[block] = (board.stood[block] ?? 0) + 1;
  }
  for (const nest of board.nests) if (beetles.traps.includes(nest.block)) nest.cleared = true;
  beetles.week += 1; beetles.moved = null;
}
/** What a trap showed last week, if it still stands there. */
export const showsNow = ({ week, traps }: Beetles, one: Counted | undefined): boolean => one !== undefined && one.week === week - 1 && traps.includes(one.block);
/** The block that lies in a straight line between two traps that have just shown many. */
export function amid({ counts, traps, week: now }: Beetles): number | null {
  const many = counts.filter(({ tally, week }) => tally === 'many' && week === now - 1).map(({ block }) => block);
  for (const one of many) for (const other of many) { const step = other - one, mid = one + step / 2; if (((step === 2 && one % ACROSS < ACROSS - 2) || step === 2 * ACROSS) && !traps.includes(mid)) return mid; }
  return null;
}
/** It is pointed out once, from the second winter on, and only to somebody who has never moved a trap after a hunt. */
export function between({ beetles }: Pick<GameState, 'beetles'>): number | null {
  if (beetles === null || beetles.hinted || beetles.moved !== null || beetles.boards.length < 2 || beetles.boards.some(({ stood, traps }) => stood.filter((weeks) => weeks > 0).length > traps)) return null;
  return amid(beetles);
}
/** The share of a block's truffle that is spoiled by now. */
export const spoiledOn = (state: GameState, block: number): number => boardOf(state)?.harm[block] ?? 0;
/** Writes down what a morning dug. */
export function dug(state: GameState, block: number, sound: number, spoiled: number): void {
  const { beetles } = state, board = boardOf(state);
  if (beetles !== null && board !== undefined) { beetles.dug = { block, sound, spoiled, guarded: isGuarded(beetles, block) }; board.sound = Math.round((board.sound + sound) * 100) / 100; board.spoiled = Math.round((board.spoiled + spoiled) * 100) / 100; }
}

/** Puts a trap somewhere else, or one that lies beside the board on a block: `null` is beside it. Before the first week any of them go anywhere, and after that one a week does, which can be put back or elsewhere until the week goes by. */
export function setTrap(beetles: Beetles, from: number | null, to: number | null): void {
  const { traps, moved } = beetles, at = from === null ? -1 : traps.indexOf(from);
  if (from === to || (from === null ? beetles.spare < 1 : at < 0) || (to !== null && traps.includes(to))) return;
  if (beetles.week > 0) {
    // Only the one that was moved since the last week may be moved on, and only it may go back beside the board.
    if (moved === null ? to === null : moved.to !== from) return;
    const first = moved === null ? from : moved.from;
    if (to === null && first !== null) return;
    beetles.moved = first === to || to === null ? null : { from: first, to };
  }
  if (from === null) beetles.spare -= 1; else traps.splice(at, 1);
  if (to === null) beetles.spare += 1; else if (from === null) traps.push(to); else traps.splice(at, 0, to);
}
/** Whether one more move and one more week come before this winter is over. After the last one there is no next winter to do it for. */
export const hasLastWeek = ({ beetles, season, place }: Pick<GameState, 'beetles' | 'season' | 'place'>): boolean => beetles !== null && !beetles.last && beetles.week > 0 && seasonOf(season) === 'winter' && season < lastSeasonOf(place);

/** What a winter brought, to be read: the kilograms that were dug, and how much of them was spoiled. */
export interface Harvest { readonly year: number; readonly sound: number; readonly spoiled: number; /** Between 0 and 1, and none where nothing was dug. */ readonly share: number; readonly clean: boolean }
const harvestOf = (place: PlaceId, { year, sound, spoiled }: Board): Harvest => {
  const goal: Goal = PLACES[place].goal, all = Math.round(100 * (sound + spoiled)), share = all === 0 ? 0 : Math.round(100 * spoiled) / all;
  return { year, sound, spoiled, share, clean: goal.kind === 'clean' && sound >= goal.kg && share < goal.share };
};
/** All winters so far. The one that is on is not judged yet. */
export const harvestsOf = ({ beetles, place }: Pick<GameState, 'beetles' | 'place'>): readonly Harvest[] => (beetles?.boards ?? []).map((board) => harvestOf(place, board));
/** The clean winters. One counts once its harvest is sold or the winter is over, as until then a later morning can still spoil it. */
export const cleanWinters = (state: Pick<GameState, 'beetles' | 'place' | 'season' | 'sold' | 'phase'>): number => harvestsOf(state).filter(({ year, clean }) => clean && (year < yearOf(state.season) || state.sold)).length;
/** The most sound truffle of one winter. */
export const bestSound = ({ boards }: Beetles): number => boards.reduce((best, { sound }) => Math.max(best, sound), 0);
