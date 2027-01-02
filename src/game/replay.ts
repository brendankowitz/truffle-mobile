/** "What the ground knew": which block was the poorest ground, or which was left unpicked, why, and the first moment somebody could have seen it. */
import { harvestsOf } from './beetles';
import { GROUND, PLACES, STOCKS, TREES, yearOf, type Goal, type Place } from './content';
import { ageOf, bearsOf, cropOf, isFound, matingShare, phShare, rivalShare, thirstShare } from './ground';
import { newGame } from './newGame';
import type { Block, GameState, Note } from './state';

export type Cause = 'sour' | 'thin' | 'rival' | 'mating' | 'dry' | 'hurt' | 'limed' | 'late' | 'young' | 'fine' | 'empty' | 'left' | 'burnt' | 'broken' | 'eaten';
export interface Replay { readonly block: number; readonly cause: Cause; readonly notes: readonly Note[]; /** The season in which it could have been caught. */ readonly caught: number | null; readonly given: number; readonly ph: number; readonly roots: number; readonly rival: number; /** The share that beetles spoiled there, over all winters. */ readonly spoiled: number }

/** From how many points on that is worth a word. Where nobody tends, a year adds one. */
const LEFT_ALONE = 3;
const isOld = (state: GameState, block: Block): boolean => (PLACES[state.place] as Place).old !== null && isFound(block);
/** What has become of old trees since the first day, which the seed still knows: the points by which they are more tired, and how much they still bear of what they would without those, or with the roots that they had. */
function wornOf(state: GameState, block: Block): { readonly points: number; readonly share: number } {
  const first = newGame(state.seed, undefined, state.place).blocks[block.id], tired = first?.tired ?? 0, points = Math.max(0, block.tired - tired);
  return { points, share: Math.min(1 - points / (100 - tired), block.roots / Math.max(1, first?.roots ?? 0)) };
}
/** What beetles took of a block, in an average winter. */
const eatenOf = ({ beetles }: GameState, { id }: Block): number => (beetles === null || beetles.boards.length === 0 ? 0 : beetles.boards.reduce((sum, { harm }) => sum + (harm[id] ?? 0), 0) / beetles.boards.length);
function whyOf(state: GameState, block: Block): Cause {
  if (block.tree === null) return 'empty';
  const had = (kind: Note['kind']): boolean => block.notes.some((note) => note.kind === kind);
  // Rain brings the pH down again, so what the lime cost over the years counts as well as where the block ended.
  const cost = block.notes.find(({ kind }) => kind === 'limed')?.value ?? 0, limed = block.ph > GROUND.most ? phShare(GROUND.cap) : cost > 0 ? block.given / (block.given + cost) : 1;
  // What the trees came with is all that they can be blamed for, once sour ground has taken from it, and not even that when it was worth having.
  const wasSour = had('sour'), came = block.stock === null ? 0 : block.room - STOCKS[block.stock].room, first = Math.max(1, block.roots, came), thin = !wasSour ? block.roots : came < 40 ? first : 100;
  // Lime and tending mend it, so sour ground answers for what is still wrong: the pH now, and the roots that there would be without it.
  const sour = wasSour ? Math.min(block.ph < GROUND.full ? phShare(block.ph) : 1, Math.max(0.2, block.roots / Math.max(first, block.unsoured))) : 1;
  // That old trees bear less and came with few roots is nobody's fault, so only what has become worse since counts.
  const worn = isOld(state, block) ? wornOf(state, block) : null;
  const shares: [Cause, number][] = [['sour', sour], ['thin', worn === null ? thin / 100 + 0.1 : worn.share], ['rival', rivalShare(block.rival)], ['mating', matingShare(block.mating)], ['dry', thirstShare(state, block)], ['hurt', 1 - block.hurt], ['limed', limed], ['eaten', 1 - eatenOf(state, block)]];
  // Trees too young to fruit anywhere are young, however slow the ground.
  if (ageOf(block, state.season) < TREES[block.tree].first) return 'young';
  // Roots that have filled their room again are no longer the fire's, however little room there is.
  if (had('burnt') && (block.barren > 0 || (block.roots < block.room && shares.every(([cause, share]) => cause === 'thin' || share >= thin / 100 + 0.1)))) return 'burnt';
  // A gale takes no roots, so it answers only for a winter in which nothing could grow. That is the one of its year, even if the block has been tended since, and the next one where it has not.
  if (block.notes.some(({ kind, at, value }) => kind === 'broken' && (block.barren > 0 || yearOf(at) === yearOf(state.season) || (value === 2 && yearOf(at) === yearOf(state.season) - 1)))) return 'broken';
  // Slowness is named only when nothing else is much wrong, since its words say so.
  const [worst] = shares.sort((a, b) => a[1] - b[1]);
  // Where water is bought a dry summer takes roots too, so trees that came with good ones are not blamed for having few.
  if (state.water !== null && worst?.[0] === 'thin' && worst[1] <= 0.8 && came >= 40 && had('dry')) return 'dry';
  if (worst !== undefined && worst[1] <= 0.8) return worst[0];
  // Old trees came into their age long ago, so no ground is slow for them. Years of neglect take less than all of the above, and are named where there is nothing else.
  if (worn !== null) return worn.points >= LEFT_ALONE ? 'thin' : 'fine';
  return state.late > 0 ? 'late' : 'fine';
}
export function replayOf(state: GameState): Replay | null {
  // A run that never brought anything home is shown the most that was there to find, whatever else was wrong.
  const under = (block: Block): number => cropOf(state, block).black;
  const left = state.blocks.some((block) => block.given > 0) ? undefined : state.blocks.filter((block) => under(block) > 0.004).sort((a, b) => under(b) - under(a))[0];
  // What a block gave goes by how often somebody looked there, so it is the ground itself that is compared, without the luck of its last year.
  const bears = (block: Block): number => bearsOf(state, block).black;
  const worst = left ?? [...state.blocks].sort((a, b) => Number(a.tree === null) - Number(b.tree === null) || bears(a) - bears(b) || a.given - b.given)[0];
  if (worst === undefined || worst.tree === null) return null;
  // Roots can be torn by a rake or by pigs, and whichever came first was the moment to see it.
  const cause = left === undefined ? whyOf(state, worst) : 'left', kinds = ({ sour: ['sour'], thin: ['thin'], rival: ['rival'], mating: ['mating'], dry: ['dry'], hurt: ['pigs', 'raked'], limed: ['limed'], left: ['brule'], burnt: ['burnt'], broken: ['broken'] } as Partial<Record<Cause, readonly Note['kind'][]>>)[cause] ?? [], notes = [...worst.notes].sort((a, b) => a.at - b.at);
  // No note tells of beetles, as nothing could be seen of them but what the traps showed.
  return { block: worst.id, cause, notes, caught: cause === 'eaten' ? null : notes.find((note) => kinds.includes(note.kind))?.at ?? (worst.planted === null ? null : Math.max(0, worst.planted)), given: worst.given, ph: worst.ph, roots: worst.roots, rival: worst.rival, spoiled: eatenOf(state, worst) };
}

/** From which share on a block is shown as one where much was spoiled. */
const MUCH = 0.3;
/** A winter with its nests. `from` is the block of the nest that was left alone the winter before and sent this one, and null for one that came from anywhere or has been there since. */
export interface Nesting { readonly year: number; readonly nests: readonly { readonly block: number; readonly from: number | null; readonly cleared: boolean }[]; /** Where the traps stood longest. */ readonly traps: readonly number[]; readonly spoiled: readonly number[] }
/** The nests of a whole run. It counts each once, however many winters it stayed. `still` is for whoever put traps out and never moved one after a hunt, and `bare` for whoever put none out. */
export interface Nests { readonly winters: readonly Nesting[]; readonly all: number; readonly cleared: number; readonly spread: number; readonly dirty: number; readonly little: number; readonly still: boolean; readonly bare: boolean }
/** The one place where the nests are ever told, and only once the run is over. */
export function nestsOf(state: GameState): Nests | null {
  const { beetles, phase } = state;
  if (beetles === null || beetles.boards.length === 0 || phase !== 'over') return null;
  const winters = beetles.boards.map(({ year, nests, traps, stood, harm }): Nesting => ({
    year, nests: nests.map(({ block, from, cleared }) => ({ block, from: from === block ? null : from, cleared })),
    traps: [...stood.entries()].filter(([, weeks]) => weeks > 0).sort(([a, one], [b, other]) => other - one || a - b).slice(0, traps).map(([block]) => block).sort((a, b) => a - b),
    spoiled: [...harm.entries()].filter(([, share]) => share >= MUCH).map(([block]) => block),
  })), all = beetles.boards.flatMap(({ nests }) => nests), came = all.filter(({ block, from }) => from !== block), places = beetles.boards.map(({ stood }) => stood.filter((weeks) => weeks > 0).length), missed = harvestsOf(state).filter(({ clean }) => !clean), goal: Goal = PLACES[state.place].goal, dirty = missed.filter(({ sound }) => goal.kind === 'clean' && sound >= goal.kg).length, bare = places.every((one) => one === 0);
  return { winters, all: came.length, cleared: all.filter(({ cleared }) => cleared).length, spread: came.filter(({ from }) => from !== null).length, dirty, little: missed.length - dirty, still: !bare && places.every((one, i) => one <= (beetles.boards[i]?.traps ?? 0)), bare };
}
