/** "What the ground knew": which block did worst, why, and the first moment somebody could have seen it. */
import { STOCKS, TREES } from './content';
import { ageOf, matingShare, phShare } from './ground';
import type { Block, GameState, Note } from './state';

export type Cause = 'sour' | 'thin' | 'rival' | 'mating' | 'dry' | 'hurt' | 'late' | 'young' | 'fine' | 'empty';
export interface Replay { readonly block: number; readonly cause: Cause; readonly notes: readonly Note[]; /** The season in which it could have been caught. */ readonly caught: number | null; readonly given: number; readonly ph: number; readonly roots: number; readonly rival: number }

function whyOf(state: GameState, block: Block): Cause {
  if (block.tree === null) return 'empty';
  const had = (kind: Note['kind']): boolean => block.notes.some((note) => note.kind === kind);
  // What the trees came with is all that they can be blamed for, once sour ground has taken from it.
  const sour = had('sour'), first = Math.max(1, block.roots, block.stock === null ? 0 : block.room - STOCKS[block.stock].room);
  const shares: [Cause, number][] = [['sour', sour ? Math.min(phShare(block.ph), 0.55, Math.max(0.2, block.roots / first)) : 1], ['thin', (sour ? first : block.roots) / 100 + 0.1], ['rival', 1 - block.rival / 100], ['mating', matingShare(block.mating)], ['dry', block.thirsty ? TREES[block.tree].thirst : 1], ['hurt', 1 - block.hurt]];
  if (ageOf(block, state.season) < TREES[block.tree].first + state.late) return state.late > 0 ? 'late' : 'young';
  const [worst] = shares.sort((a, b) => a[1] - b[1]);
  return worst === undefined || worst[1] > 0.8 ? (state.late > 0 ? 'late' : 'fine') : worst[0];
}
export function replayOf(state: GameState): Replay | null {
  const worst = [...state.blocks].sort((a, b) => Number(a.tree === null) - Number(b.tree === null) || a.given - b.given)[0];
  if (worst === undefined || worst.tree === null) return null;
  const cause = whyOf(state, worst), kind = ({ sour: 'sour', thin: 'thin', rival: 'rival', mating: 'mating', dry: 'dry', hurt: 'pigs' } as Partial<Record<Cause, Note['kind']>>)[cause];
  return { block: worst.id, cause, notes: [...worst.notes].sort((a, b) => a.at - b.at), caught: worst.notes.find((note) => note.kind === kind)?.at ?? worst.planted, given: worst.given, ph: worst.ph, roots: worst.roots, rival: worst.rival };
}
