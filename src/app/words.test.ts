import { expect, it } from 'vitest';
import { PLACES } from '@game/content';
import { graze } from '@game/farm';
import { newBlock, newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { fits } from '@game/step';
import { inBasket, kilos, limedOutWords, limeLeft, markOf, whyNot } from './words';

it('weighs the basket to a tenth, as the blocks in it are', () => {
  expect([0, 0.03, 1, 0.9, 12.3, 19.96, 20].map(inBasket)).toEqual(['0 kg', 'Under 50 g', '1.0 kg', '0.9 kg', '12.3 kg', '19.9 kg', '20.0 kg']);
});

it('writes on a searched block what it gave in few signs, and nothing where that is not known', () => {
  expect([undefined, 0, 0.03, 0.4, 2.14, 12.3].map(markOf)).toEqual(['', '0', '<0.1', '0.4', '2.1', '12']);
});

it('says a weight as short as it can, but never as the goal before it is reached', () => {
  expect([0.04, 0.05, 9.94, 9.96, 10.4, 15.5, 19.49, 20, 20.4, 20.5].map(kilos)).toEqual(['0', '0.1', '9.9', '10', '10', '16', '19', '20', '20', '21']);
  expect([19.5, 19.55, 19.96, 19.99].map(kilos)).toEqual(['19.5', '19.5', '19.9', '19.9']);
  for (let hundredths = 0; hundredths <= 4000; hundredths += 1) { const kg = hundredths / 100; expect(Number(kilos(kg)) >= PLACES.gisborne.goal.kg, String(kg)).toBe(kg >= PLACES.gisborne.goal.kg); }
});

/** Trees on the first of these blocks, topped up so often this year, the last time this season or before. */
const topped = (season: number, ...of: readonly (readonly [topped: number, limed: boolean])[]): GameState => { const run = newGame(5); run.season = season; for (const [i, [topped, limed]] of of.entries()) Object.assign(run.blocks[i] ?? {}, { tree: 'hazel', topped, limed }); return run; };
it('says how many blocks cannot be topped up, and until when', () => {
  expect(limedOutWords(topped(5, [0, false], [1, false]))).toBe('');
  expect(limedOutWords(topped(6, [2, false], [2, true], [0, false]))).toBe('Limed already: 2 blocks wait for spring');
  expect(limedOutWords(topped(6, [1, true], [0, false]))).toBe('Limed this season: 1 block waits for the next');
  expect(limedOutWords(topped(6, [2, false], [1, true], [1, true]))).toBe('Limed already: 1 block waits for spring, 2 for next season');
  expect(limedOutWords(topped(7, [2, false], [1, true])), 'in winter').toBe('Limed already: 2 blocks wait for spring');
});
it('says why this block cannot be topped up, by the same rules as the game', () => {
  const run = topped(6, [2, false], [1, true], [1, false], [0, true]), why = (id: number, state = run): string | null => { const block = state.blocks[id]; return block === undefined || fits(state, 'top', block) ? null : whyNot(state, 'top', block); };
  expect([0, 1, 2, 3, 4].map((id) => why(id))).toEqual(['Topped up twice this year. Lime on top sinks in slowly. Again in spring', 'Limed this season. Lime on top sinks in slowly, so once a season', null, 'Limed this season. Again next season', 'Nothing is planted here']);
  expect(why(0, topped(7, [0, true])), 'planted over the lime, in winter').toBe('Limed this season. Again in spring');
});
it('says that a block has had all its lime from the third dressing on, also in the season of it', () => {
  const run = topped(2), why = (doses: number, limed: boolean): string => { const block = { ...newBlock(run, 0), doses, limed }; return fits(run, 'lime', block) ? '' : whyNot(run, 'lime', block); };
  expect([why(2, true), why(3, true), why(3, false), why(2, false)]).toEqual(['Limed this season. One dressing a season', 'This block has had all its lime', 'This block has had all its lime', '']);
});
it('promises no spring in the last year, for none comes', () => {
  const run = topped(42, [2, false], [1, true], [0, true]), last = topped(43, [2, false], [1, true], [0, true]), why = (state: GameState, id: number): string => { const block = state.blocks[id]; return block === undefined ? '' : whyNot(state, 'top', block); };
  expect([limedOutWords(run), limedOutWords(topped(42, [2, false])), limedOutWords(last)]).toEqual(['Limed already: 1 block is done, 2 wait for next season', 'Limed already: 1 block is done', 'Limed already: 3 blocks are done']);
  expect([0, 1, 2].map((id) => why(run, id))).toEqual(['Topped up twice this year. Lime on top sinks in slowly', 'Limed this season. Lime on top sinks in slowly, so once a season', 'Limed this season. Again next season']);
  expect([0, 1, 2].map((id) => why(last, id))).toEqual(['Topped up twice this year. Lime on top sinks in slowly', 'Limed this season. Lime on top sinks in slowly, so once a season', 'Limed this season']);
});
it('counts only the top-ups that there are seasons left for this year', () => {
  const left = (season: number): readonly string[] => { const run = topped(season, [0, false], [1, false], [2, false], [1, true]); return run.blocks.slice(0, 4).map((block) => limeLeft('top', block, season).slice(0, 6)); };
  expect(left(6)).toEqual(['2 of 2', '1 of 2', '0 of 2', '1 of 2']);
  expect(left(7)).toEqual(['1 of 2', '1 of 2', '0 of 2', '0 of 2']);
  const over = topped(6, [0, true]), [block] = over.blocks;
  expect([4, 5, 6, 7].map((season) => (block === undefined ? '' : limeLeft('top', block, season).slice(0, 6))), 'limed and planted over in one season').toEqual(['2 of 2', '2 of 2', '1 of 2', '0 of 2']);
});
it('tells of the lime that a block may still have what its pips show, and only for the job that is held', () => {
  const run = topped(6, [2, true], [1, false]), left = (job: 'lime' | 'top' | 'soil', id: number): string => { const block = run.blocks[id]; return block === undefined ? '' : limeLeft(job, block, run.season); };
  Object.assign(run.blocks[2] ?? {}, { doses: 1 });
  expect([0, 1, 2].map((id) => left('top', id))).toEqual(['0 of 2 top-ups left this year', '1 of 2 top-ups left this year', '']);
  expect([1, 2, 3].map((id) => left('lime', id))).toEqual(['', '2 of 3 dressings left', '3 of 3 dressings left']);
  expect([0, 2].map((id) => left('soil', id))).toEqual(['', '']);
});

it('says of a block that sheep have grazed that it is weeded, and not that anybody pruned it', () => {
  const run = topped(4, [0, false]), [block] = run.blocks; if (block === undefined) throw new Error('No block');
  run.farm.places[0] = { what: 'sheep', since: 0 }; expect(fits(run, 'tend', block)).toBe(true); graze(run, [block.id]);
  expect(fits(run, 'tend', block)).toBe(false); expect(whyNot(run, 'tend', block)).toBe('Weeded this year already');
});
