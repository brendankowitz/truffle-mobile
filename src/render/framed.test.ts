/** Which picture a block and the land get, above all where trees stood before the player came. */
import { describe, expect, it } from 'vitest';
import { newGame } from '@game/newGame';
import { ageOf, isUntouched } from '@game/ground';
import type { Block, GameState } from '@game/state';
import { apply, type Command } from '@game/step';
import { FRAMES, isWild, kindOf, tileOf, treeOf } from './framed';

const found = (seed = 9): GameState => newGame(seed, undefined, 'plenty'), first = (state: GameState): Block => { const [block] = state.blocks; if (block === undefined) throw new Error('no block'); return block; };
describe('trees that were there before the player', () => {
  it('look old until something is done for them, and a test does nothing', () => {
    const state = found(), block = first(state);
    apply(state, { type: 'job', job: 'roots', blocks: [0] }); apply(state, { type: 'job', job: 'soil', blocks: [0] });
    expect([isUntouched(block), tileOf(block, 0)]).toEqual([true, 'tile-old-spring']); expect(treeOf(block, 0)).toMatch(/^old-(hazel|oak)-[0-3]-spring$/);
  });
  it.each<readonly [string, Command]>([['tending', { type: 'job', job: 'tend', blocks: [0] }], ['a top-up', { type: 'job', job: 'top', blocks: [0] }], ['spores', { type: 'job', job: 'traps', blocks: [0] }]])('come alive with %s, and stay so', (_, command) => {
    const state = found(), block = first(state);
    block.known.mating = { value: 5, at: 0 }; block.mating = 5; apply(state, command);
    expect(block.notes).toEqual([expect.objectContaining({ kind: 'rescued', at: 0 })]); expect(tileOf(block, 0)).toBe('tile-planted'); expect(treeOf(block, 0)).toBe(`${block.tree ?? ''}-3-spring`);
    block.tended = false; block.topped = 0; expect(treeOf(block, 4)).toBe(`${block.tree ?? ''}-3-spring`);
  });
  it('leave bare ground when they are cleared, and young trees come after them', () => {
    const state = found(), block = first(state);
    apply(state, { type: 'job', job: 'clear', blocks: [0] }); expect([tileOf(block, 0), treeOf(block, 0)]).toEqual([null, null]);
    apply(state, { type: 'job', job: 'plant', blocks: [0], tree: 'oak', stock: 'diy' }); expect(treeOf(block, 0)).toBe('oak-0-spring');
  });
  it('tell nothing by their looks of what is under them', () => {
    const kinds = new Map<string, Set<string>>();
    for (let seed = 1; seed <= 60; seed += 1) for (const block of found(seed).blocks) { const kind = block.rival > 0 ? 'taken over' : block.roots < 40 ? 'empty' : block.ph < 7 ? 'sour' : 'one-sided', looks = kinds.get(kind) ?? new Set(); looks.add(treeOf(block, 0) ?? ''); kinds.set(kind, looks); }
    expect([...kinds.values()].map((looks) => looks.size)).toEqual([8, 8, 8, 8]);
    const state = found(); for (const block of state.blocks) { const look = [tileOf(block, 0), treeOf(block, 0)]; Object.assign(block, { ph: 5, roots: 1, rival: 90, mating: 3, stock: null }); expect([tileOf(block, 0), treeOf(block, 0)]).toEqual(look); expect(ageOf(block, 0)).toBeGreaterThan(9); }
  });
  it('have every picture that is asked for, cut like the others', () => {
    for (const block of found().blocks) for (const season of [0, 1, 2, 3]) for (const name of [tileOf(block, season), treeOf(block, season)]) expect(FRAMES[`plenty-${name ?? ''}`], name ?? '').toBeDefined();
    for (const season of ['spring', 'summer', 'autumn', 'winter']) for (const name of [`land-old-${season}`, `tile-old-${season}`, ...['hazel', 'oak'].flatMap((tree) => [0, 1, 2, 3].map((n) => `old-${tree}-${String(n)}-${season}`))]) expect(FRAMES[`plenty-${name}`], name).toBeDefined();
    expect([kindOf('land-old-spring'), kindOf('tile-old-spring'), kindOf('old-oak-2-winter')]).toEqual([kindOf('land-spring'), kindOf('tile-planted'), kindOf('oak-2-winter')]);
  });
});
it('takes the land for wild until more than half of the blocks are worked on, and never in Gisborne', () => {
  const state = found(); expect(isWild(state)).toBe(true);
  for (const block of state.blocks.slice(0, 10)) block.notes.push({ at: 0, kind: 'rescued', value: 7 });
  expect(isWild(state)).toBe(true); state.blocks[10]?.notes.push({ at: 0, kind: 'rescued', value: 7 }); expect(isWild(state)).toBe(false);
  expect(isWild(newGame(9))).toBe(false);
});
