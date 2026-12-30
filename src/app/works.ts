/** Whatever is done by tapping blocks: the jobs of every orchard, and straw where water is bought. */
import { fits, billOf, type Bill, type Command } from '@game/step';
import type { JobId, Stock, Tree } from '@game/content';
import type { Block, GameState } from '@game/state';
import { canStraw, strawBill } from '@game/water';

export type Work = JobId | 'straw';
export const canWork = (state: GameState, work: Work, block: Block): boolean => (work === 'straw' ? canStraw(state, block) : fits(state, work, block));
export const workBill = (state: GameState, work: Work, blocks: number, stock: Stock): Bill => (work === 'straw' ? strawBill(blocks) : billOf(state, work, blocks, stock));
export const commandOf = ({ job, blocks, tree, stock }: { readonly job: Work; readonly blocks: readonly number[]; readonly tree: Tree; readonly stock: Stock }): Command => (job === 'straw' ? { type: 'straw', blocks } : { type: 'job', job, blocks, tree, stock });
