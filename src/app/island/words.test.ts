import { expect, it } from 'vitest';
import { BLOCKS } from '@game/content';
import { basketsOf, dig, goOn, isDone, ISLAND, lift, newEvening, seen, type Evening, type Hole, type Seen } from '@game/island';
import { FERRIS, LEFT, LINES } from '../../story/island';
import { filled } from '../words';
import { endOf, heard, patchOf, placeOf, rulesOn, toldOf } from './words';

const NONE: Seen = { holes: [], rings: [9], flies: [9, 3], puffins: null, left: 3, lifting: null, over: false };
const hole = (at: number, by: Hole['by'], truffle: boolean, torn = false): Hole => ({ at, by, truffle, torn });
it('says of a patch its row, its place in the row, what is seen there and who has dug', () => {
  expect(heard(NONE, 9, 0)).toBe('Third row, second patch. A bare ring, and flies.'); expect(heard(NONE, 3, 0)).toBe('First row, fourth patch. Flies.'); expect(heard(NONE, 19, 0)).toBe('Fifth row, fourth patch. No ring and no flies.');
  const now = { ...NONE, holes: [hole(9, 'you', true, true), hole(0, 'ferris', false), hole(4, 'you', false), hole(5, 'ferris', true), hole(6, 'you', true)] };
  expect([9, 0, 4, 5, 6].map((at) => patchOf(now, at, 0).signs)).toEqual(['A bare ring, and flies. You found a truffle here, and it broke.', 'Ferris dug here: a cabbage.', 'You dug here: a cabbage.', 'Ferris found a truffle here.', 'You found a truffle here.']);
  expect(new Set(Array.from({ length: BLOCKS }, (_, at) => placeOf(at))).size).toBe(BLOCKS);
});
it('says of each patch what lay there once the field is over, with the flies where the picture has them', () => {
  const now = { ...NONE, flies: [3], left: 1, over: true, holes: [hole(0, 'ferris', false), hole(4, 'you', true), hole(5, 'ferris', true)] }, answer = [{ at: 4, ring: 4, flies: 1 }, { at: 5, ring: 9, flies: null }, { at: 6, ring: 9, flies: 3 }];
  expect([0, 4, 5, 6, 7, 1, 9, 3].map((at) => patchOf(now, at, 0, answer).signs)).toEqual(['Ferris dug here: a cabbage.', 'You found a truffle here.', 'Ferris found a truffle here.', 'A truffle was left here.', 'Nothing lay here.', 'Flies. Nothing lay here.', 'A bare ring. Nothing lay here.', 'Flies. Nothing lay here.']);
  expect(heard(now, 6, 0)).toBe('Second row, third patch. No ring and no flies.');
});
it('says what a sign means on this field, and nothing where there is none', () => {
  expect(patchOf(NONE, 19, 0).means).toBe(''); expect(patchOf(NONE, 3, 0).means).toMatch(/one patch down and to the left/); expect(patchOf(NONE, 3, 2).means).toMatch(/one patch away or two/); expect(patchOf(NONE, 9, 0).means).toMatch(/shares an edge.*down and to the left/);
});
it('tells of a dig, then of Ferris’s, and of the end of a field only once he has dug', () => {
  const mine = hole(4, 'you', false), his = hole(5, 'ferris', true), now = { ...NONE, holes: [mine] };
  const told = (what: Omit<Parameters<typeof toldOf>[0], 'field'>, field = 0): ReturnType<typeof toldOf> => toldOf({ ...what, field });
  expect(told({ mine: null, his: null, waiting: false, now: NONE }).first).toBe(''); expect(told({ mine, his: null, waiting: true, now })).toEqual({ first: 'A cabbage.', then: FERRIS.turn, ferris: '' });
  const after = { ...now, holes: [mine, his], left: 2 }; expect(told({ mine, his, waiting: false, now: after })).toEqual({ first: 'Ferris has found a truffle.', then: 'Second row, second patch.', ferris: '“Naturally.”' });
  expect(told({ mine, his, waiting: false, now: { ...after, over: true } }).then).toBe(`Second row, second patch. ${LEFT[2]} ${LINES}`); expect(told({ mine: null, his: null, waiting: false, now: { ...after, left: 0, over: true } })).toEqual({ first: LEFT[0], then: LINES, ferris: '' });
  expect(told({ mine: hole(4, 'you', true, true), his: null, waiting: true, now }).first).toMatch(/^In pieces/); expect(told({ mine: hole(4, 'you', true), his: null, waiting: false, now: { ...now, left: 0, over: true } }).then).toBe(`${LEFT[0]} ${LINES}`);
  const says = (field: number): readonly string[] => [1, 2, 3, 4].map((n) => told({ mine, his: hole(5, 'ferris', false), waiting: false, now: { ...now, holes: Array.from({ length: n }, (_, at) => hole(at, 'ferris', false)) } }, field).ferris);
  expect(new Set(says(0)).size).toBe(4); expect(new Set([0, 1, 2].map((field) => says(field)[0])).size).toBe(3);
});
it('has behind the question mark what is so on that field', () => {
  expect([0, 1, 2].map((field) => rulesOn(field).map(({ title }) => title).filter((title) => /Flies|puffins/.test(title)))).toEqual([['Flies'], ['Flies', 'The puffins'], ['Flies in a gust', 'The puffins']]);
});
it('ends in pieces only where both have as many', () => {
  const seenEnds = new Set<string | null>();
  for (let seed = 0; seed < 400; seed += 1) {
    let evening: Evening = newEvening(seed); expect(endOf(evening)).toBeNull();
    for (let turn = seed; !isDone(evening); turn += 1) { const { over, lifting, holes } = seen(evening); evening = over ? goOn(evening) : lifting !== null ? lift(evening, seed % 2 === 0) : dig(evening, Array.from({ length: BLOCKS }, (_, i) => (i + turn) % BLOCKS).find((at) => holes.every((one) => one.at !== at)) ?? 0); }
    const { you, ferris, torn } = basketsOf(evening), end = endOf(evening); seenEnds.add(end); expect(end).toBe(you > ferris ? 'you' : you < ferris ? 'ferris' : torn > 0 ? 'pieces' : 'level');
  }
  expect(seenEnds.size).toBe(4); expect(ISLAND.fields).toBe(3);
});
it('puts numbers into a line, and leaves alone what it does not know', () => { expect(filled('Field {field} of 3, {name}', { field: 2 })).toBe('Field 2 of 3, {name}'); });
