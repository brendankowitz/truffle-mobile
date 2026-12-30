import { describe, expect, it } from 'vitest';
import { ACROSS, BLOCKS } from './content';
import { answerOf, around, basketsOf, blown, buriedIn, canDig, dig, fieldOf, goOn, isDone, ISLAND, lookOf, newEvening, NOWHERE, putAway, seen, sideOf, tear, wasThere, wonBy, type Evening } from './island';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 977 + 3), ALL = Array.from({ length: BLOCKS }, (_, at) => at);
const copy = <T>(of: T): T => JSON.parse(JSON.stringify(of)) as T;
/** A patch without a hole: one with a truffle, or one without. */
const pick = (evening: Evening, truffle: boolean): number | undefined => { const field = fieldOf(evening), lies = buriedIn(evening.seed, field).map(({ at }) => at); return ALL.find((at) => canDig(evening, at) && lies.includes(at) === truffle); };
/** A whole evening in which the first digs of each field find something, as far as Ferris leaves them, and the others do not. */
function plays(seed: number, finds: readonly number[], tears = false): Evening {
  let evening = newEvening(seed);
  for (let guard = 0; !isDone(evening) && guard < 40; guard += 1) {
    if (seen(evening).over) { evening = goOn(evening); continue; }
    const before = basketsOf(evening).you, field = fieldOf(evening), had = seen(evening).holes.filter(({ by, truffle }) => by === 'you' && truffle).length;
    evening = dig(evening, pick(evening, had < (finds[field] ?? 0)) ?? pick(evening, true) ?? 0);
    if (tears && basketsOf(evening).you > before) evening = tear(evening);
  }
  expect(isDone(evening)).toBe(true); return evening;
}

describe('the signs', () => {
  it('are true on ten thousand fields: a ring within one step, flies where the wind goes or over the sea, and none without a truffle', () => {
    for (let seed = 0; seed < 3_334; seed += 1) for (let field = 0; field < ISLAND.fields; field += 1) {
      const lies = buriedIn(seed, field), now = seen({ seed, digs: Array.from({ length: field + 1 }, () => []) });
      expect(new Set(lies.map(({ at }) => at)).size).toBe(ISLAND.truffles);
      for (const { at, ring, flies } of lies) { expect(around(at)).toContain(ring); expect((ISLAND.wind[field] ?? []).map((by) => blown(at, by))).toContain(flies); }
      expect(now.rings).toEqual([...new Set(lies.map(({ ring }) => ring))].sort((a, b) => a - b));
      expect(now.flies).toEqual([...new Set(lies.flatMap(({ flies }) => (flies === null ? [] : [flies])))].sort((a, b) => a - b));
      expect(now.puffins).toBe(field < ISLAND.puffins ? null : lookOf(lies));
    }
  });
  it('have four neighbours at the most, and the wind goes up and to the right', () => {
    expect([around(0), around(5), around(19)].map((of) => [...of].sort((a, b) => a - b))).toEqual([[0, 1, 4], [1, 4, 5, 6, 9], [15, 18, 19]]);
    expect([blown(9, 1), blown(9, 2), blown(3, 1), blown(4, 2)]).toEqual([5, 1, null, null]); expect(ACROSS).toBe(4);
  });
  it('divide the field into a left, a middle and a right, as it stands on the screen', () => {
    const on = (side: string): number[] => ALL.filter((at) => sideOf(at) === side); expect([on('left'), on('middle'), on('right')]).toEqual([[8, 12, 13, 16, 17, 18], [0, 4, 5, 9, 10, 14, 15, 19], [1, 2, 3, 6, 7, 11]]);
  });
  it('have the puffins look to where the most lie, and straight ahead where no side has the most', () => {
    const look = (...of: number[]): string => lookOf(of.map((at) => ({ at }))); expect([look(8, 12, 3), look(1, 2, 0), look(0, 4, 3), look(8, 0, 1), look(8, 1), look(16), look()]).toEqual(['left', 'right', 'middle', 'middle', 'middle', 'left', 'middle']);
  });
  it('go with their truffle, but for the ring, which stays in the grass', () => {
    for (const seed of SEEDS) {
      const evening = dig(newEvening(seed), pick(newEvening(seed), true) ?? 0), now = seen(evening), gone = now.holes.filter(({ truffle }) => truffle).map(({ at }) => at), left = buriedIn(seed, 0).filter(({ at }) => !gone.includes(at));
      expect(now.rings).toEqual(seen(newEvening(seed)).rings); expect(now.flies).toEqual([...new Set(left.flatMap(({ flies }) => (flies === null ? [] : [flies])))].sort((a, b) => a - b)); expect(now.left).toBe(left.length);
    }
  });
  it('are all that is shown before the field is over', () => { const evening = newEvening(3); expect(answerOf(evening)).toBeNull(); expect(Object.keys(seen(evening)).sort()).toEqual(['flies', 'holes', 'left', 'over', 'puffins', 'rings']); expect(answerOf(plays(3, [3, 3, 3]), 0)).toEqual(buriedIn(3, 0)); });
});

describe('a turn', () => {
  it('has Ferris dig once after each dig, never where there is a hole, and not once nothing is left', () => {
    for (const seed of SEEDS) {
      const evening = plays(seed, [1, 2, 3]);
      evening.digs.forEach((mine, field) => { const { holes, left } = seen(evening, field), his = holes.filter(({ by }) => by === 'ferris').length; expect(new Set(holes.map(({ at }) => at)).size).toBe(holes.length); expect([mine.length, mine.length - 1]).toContain(his); if (left > 0) expect(his).toBe(mine.length); else expect(holes.at(-1)?.truffle).toBe(true); expect(mine.length).toBeLessThanOrEqual(ISLAND.digs); });
    }
  });
  it('is not taken by a patch that has a hole, is no patch, or comes after the end', () => {
    const evening = dig(newEvening(3), 9), [, his] = seen(evening).holes;
    for (const at of [9, his?.at ?? 9, -1, BLOCKS, 1.5, NaN]) expect(dig(evening, at)).toBe(evening);
    expect(goOn(evening)).toBe(evening); const done = plays(3, [0, 0, 0]); for (const at of ALL) expect(dig(done, at)).toBe(done); expect(goOn(done)).toBe(done);
  });
  it('goes on after a reload at the same dig, with the same holes, and Ferris digs as he would have', () => {
    for (const seed of SEEDS) {
      let there = newEvening(seed), back = newEvening(seed);
      for (let guard = 0; !isDone(there) && guard < 40; guard += 1) { const step = (one: Evening): Evening => (seen(one).over ? goOn(one) : dig(one, pick(one, guard % 3 === 0) ?? pick(one, true) ?? 0)); there = step(there); back = copy(step(back)); expect(seen(back)).toEqual(seen(there)); expect(wonBy(back)).toBe(wonBy(there)); }
    }
  });
  it('keeps nothing but the seed and the digs, and changes no evening that was handed in', () => {
    const evening = newEvening(3), was = copy(evening), next = tear(dig(evening, pick(evening, true) ?? 0)); expect(evening).toEqual(was); expect(Object.keys(next)).toEqual(['seed', 'digs']); expect(next.digs).toEqual([[{ at: pick(evening, true), torn: true }]]);
  });
});

describe('the baskets', () => {
  it('count a torn truffle, and only the last dig can tear, and only once, where something was found', () => {
    const found = dig(newEvening(3), pick(newEvening(3), true) ?? 0), torn = tear(found); expect(basketsOf(torn)).toEqual({ ...basketsOf(found), torn: 1 }); expect(tear(torn)).toBe(torn);
    const empty = dig(newEvening(3), pick(newEvening(3), false) ?? 0); expect(tear(empty)).toBe(empty); expect(tear(newEvening(3))).toEqual(newEvening(3));
  });
  it('have a torn truffle turn a level evening, and no other', () => {
    const ways = new Set<string>();
    for (const seed of SEEDS) for (const finds of [[0, 0, 0], [1, 1, 0], [1, 1, 1], [3, 3, 3]]) {
      const whole = plays(seed, finds), torn = plays(seed, finds, true), { you, ferris } = basketsOf(whole); expect(basketsOf(torn)).toMatchObject({ you, ferris, torn: you });
      expect(wonBy(whole)).toBe(you > ferris ? 'you' : you < ferris ? 'ferris' : 'level'); expect(wonBy(torn)).toBe(you === ferris && you > 0 ? 'ferris' : wonBy(whole)); ways.add(`${String(wonBy(whole))} ${String(wonBy(torn))}`);
    }
    expect([...ways].sort()).toEqual(expect.arrayContaining(['ferris ferris', 'level ferris', 'you you'])); expect(wonBy(newEvening(3))).toBeNull();
  });
});

it('keeps the page and the picture for whoever was there, whoever won, and the best of all evenings', () => {
  const went = (seed: number, finds: readonly number[], from = NOWHERE) => putAway({ ...from, evening: plays(seed, finds) }); expect(wasThere(NOWHERE)).toBe(false);
  const lost = SEEDS.find((seed) => wonBy(plays(seed, [0, 0, 0])) === 'ferris') ?? -1, first = went(lost, [0, 0, 0]); expect(first).toEqual({ evening: null, best: 0, evenings: 1 }); expect(wasThere(first)).toBe(true);
  const good = went(3, [3, 3, 3], first), { you } = basketsOf(plays(3, [3, 3, 3])); expect(good).toEqual({ evening: null, best: you, evenings: 2 }); expect(went(lost, [0, 0, 0], good).best).toBe(you);
  const on = { ...NOWHERE, evening: dig(newEvening(3), 0) }; expect(putAway(on)).toBe(on); expect(putAway(NOWHERE)).toBe(NOWHERE);
});
// What somebody has begun has to go on as it was after an update. If these figures change, evenings that were saved have to begin again.
it('is the same field for the same seed', () => {
  expect([0, 1, 2].map((field) => buriedIn(3, field).map(({ at, ring, flies }) => [at, ring, flies]))).toEqual([[[8, 12, 4], [6, 6, 2], [15, 19, 11]], [[5, 9, 1], [8, 9, 4], [11, 11, 7]], [[0, 0, null], [16, 12, 8], [19, 15, 15]]]);
  expect(seen(dig(dig(newEvening(3), 9), 14)).holes.map(({ at, by }) => [at, by])).toEqual([[9, 'you'], [17, 'ferris'], [14, 'you'], [1, 'ferris']]);
});
