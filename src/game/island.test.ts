import { describe, expect, it } from 'vitest';
import { ACROSS, BLOCKS } from './content';
import { answerOf, around, basketsOf, blown, buriedIn, canDig, dig, fieldOf, goOn, isDone, ISLAND, lift, lookOf, newEvening, NOWHERE, putAway, seen, sideOf, wasThere, wonBy, type Evening, spokenOf } from './island';

const SEEDS = Array.from({ length: 200 }, (_, i) => i * 977 + 3), ALL = Array.from({ length: BLOCKS }, (_, at) => at);
const copy = <T>(of: T): T => JSON.parse(JSON.stringify(of)) as T;
/** A patch without a hole: one with a truffle, or one without. */
const pick = (evening: Evening, truffle: boolean): number | undefined => { const field = fieldOf(evening), lies = buriedIn(evening.seed, field).map(({ at }) => at); return ALL.find((at) => canDig(evening, at) && lies.includes(at) === truffle); };
/** Digs, and lifts whole what is there. */
const takes = (evening: Evening, at: number, torn = false): Evening => lift(dig(evening, at), torn);
/** A whole evening in which the first digs of each field find something, as far as Ferris leaves them, and the others do not. */
function plays(seed: number, finds: readonly number[], tears = false): Evening {
  let evening = newEvening(seed);
  for (let guard = 0; !isDone(evening) && guard < 40; guard += 1) {
    if (seen(evening).over) { evening = goOn(evening); continue; }
    const field = fieldOf(evening), had = seen(evening).holes.filter(({ by, truffle }) => by === 'you' && truffle).length;
    evening = takes(evening, pick(evening, had < (finds[field] ?? 0)) ?? pick(evening, true) ?? 0, tears);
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
  it('speak of the patches that the words name, and the truffle is always among them', () => {
    const signs = { rings: [0, 9], flies: [9, 15] };
    expect([0, 1, 9].map((at) => spokenOf(signs, at, 0))).toEqual([[0, 1, 4], [], [5, 8, 9, 10, 13]]); expect([0, 1, 2].map((field) => spokenOf(signs, 15, field))).toEqual([[19], [19], [19]]); expect(spokenOf({ rings: [], flies: [2] }, 2, 1)).toEqual([6]); expect(spokenOf({ rings: [], flies: [2] }, 2, 2)).toEqual([6, 10]);
    for (const seed of SEEDS.slice(0, 500)) for (let field = 0; field < ISLAND.fields; field += 1) {
      const lies = buriedIn(seed, field), shown = { rings: lies.map(({ ring }) => ring), flies: lies.flatMap(({ flies }) => flies ?? []) };
      for (const { at, ring, flies } of lies) { expect(spokenOf(shown, ring, field)).toContain(at); if (flies !== null) expect(spokenOf(shown, flies, field)).toContain(at); }
    }
  });
  it('go with their truffle, but for the ring, which stays in the grass', () => {
    for (const seed of SEEDS) {
      const evening = takes(newEvening(seed), pick(newEvening(seed), true) ?? 0), now = seen(evening), gone = now.holes.filter(({ truffle }) => truffle).map(({ at }) => at), left = buriedIn(seed, 0).filter(({ at }) => !gone.includes(at));
      expect(now.rings).toEqual(seen(newEvening(seed)).rings); expect(now.flies).toEqual([...new Set(left.flatMap(({ flies }) => (flies === null ? [] : [flies])))].sort((a, b) => a - b)); expect(now.left).toBe(left.length);
    }
  });
  it('are not to be had of a field that is not begun', () => { for (const seed of SEEDS) for (const field of [1, 2, 3, -1]) { expect(seen(newEvening(seed), field)).toMatchObject({ holes: [], rings: [], flies: [], puffins: null, over: false }); expect(answerOf(newEvening(seed), field)).toBeNull(); } });
  it('are all that is shown before the field is over', () => { const evening = newEvening(3); expect(answerOf(evening)).toBeNull(); expect(Object.keys(seen(evening)).sort()).toEqual(['flies', 'holes', 'left', 'lifting', 'over', 'puffins', 'rings']); expect(answerOf(plays(3, [3, 3, 3]), 0)).toEqual(buriedIn(3, 0)); });
});

describe('a turn', () => {
  it('has Ferris dig once after each dig, never where there is a hole, and not once nothing is left', () => {
    for (const seed of SEEDS) {
      const evening = plays(seed, [1, 2, 3]);
      evening.digs.forEach((mine, field) => { const { holes, left } = seen(evening, field), his = holes.filter(({ by }) => by === 'ferris').length; expect(new Set(holes.map(({ at }) => at)).size).toBe(holes.length); expect([mine.length, mine.length - 1]).toContain(his); if (left > 0) expect(his).toBe(mine.length); else expect(holes.at(-1)?.truffle).toBe(true); expect(mine.length).toBeLessThanOrEqual(ISLAND.digs); });
    }
  });
  it('can be seen before Ferris has dug: the same field without his last hole, and with what he took still in the ground', () => {
    for (const seed of SEEDS) for (const at of [0, 9, 14]) { const after = dig(newEvening(seed), at); if (seen(after).lifting !== null) continue; const { holes, left, over } = seen(after), before = seen(after, 0, true); expect(before.holes).toEqual(holes.slice(0, 1)); expect(before.left).toBe(left + Number(holes[1]?.truffle)); expect(over || before.over).toBe(false); expect(before.flies).toEqual(seen(newEvening(seed)).flies); }
  });
  it('is not taken by a patch that has a hole, is no patch, or comes after the end', () => {
    const evening = dig(newEvening(3), 9), [, his] = seen(evening).holes;
    for (const at of [9, his?.at ?? 9, -1, BLOCKS, 1.5, NaN]) expect(dig(evening, at)).toBe(evening);
    expect(goOn(evening)).toBe(evening); const done = plays(3, [0, 0, 0]); for (const at of ALL) expect(dig(done, at)).toBe(done); expect(goOn(done)).toBe(done);
  });
  it('goes on after a reload at the same dig, with the same holes, and Ferris digs as he would have', () => {
    for (const seed of SEEDS) {
      let there = newEvening(seed), back = newEvening(seed);
      for (let guard = 0; !isDone(there) && guard < 80; guard += 1) { const step = (one: Evening): Evening => (seen(one).over ? goOn(one) : seen(one).lifting !== null ? lift(one, guard % 2 === 0) : dig(one, pick(one, guard % 3 === 0) ?? pick(one, true) ?? 0)); there = step(there); back = copy(step(back)); expect(seen(back)).toEqual(seen(there)); expect(wonBy(back)).toBe(wonBy(there)); }
    }
  });
  it('keeps nothing but the seed and the digs, and changes no evening that was handed in', () => {
    const evening = newEvening(3), was = copy(evening), next = takes(evening, pick(evening, true) ?? 0, true); expect(evening).toEqual(was); expect(Object.keys(next)).toEqual(['seed', 'digs']); expect(next.digs).toEqual([[{ at: pick(evening, true), torn: true }]]);
  });
});

describe('a truffle that is being lifted', () => {
  it('is still in the ground: no turn for Ferris, no dig, no way on, and it is in no basket', () => {
    for (const seed of SEEDS) {
      const before = newEvening(seed), at = pick(before, true) ?? 0, on = dig(before, at), now = seen(on), was = seen(before);
      expect(now).toEqual({ ...was, holes: [{ at, by: 'you', truffle: true, torn: null }], lifting: at }); expect(basketsOf(on)).toEqual({ you: 0, ferris: 0, torn: 0 });
      for (const other of ALL) expect(dig(on, other)).toBe(on);
      expect(goOn(on)).toBe(on); expect(seen(lift(on, false)).holes.map(({ by }) => by)).toEqual(['you', 'ferris']); expect(seen(lift(on, false)).lifting).toBeNull();
    }
  });
  it('has to be lifted again by whoever left, and nothing is told before that, not even at the last dig of all', () => {
    let ends = 0;
    for (const seed of SEEDS) {
      // Nothing is found until the last dig of the last field.
      let evening = newEvening(seed); while (fieldOf(evening) < ISLAND.fields - 1 || (evening.digs.at(-1)?.length ?? 0) < ISLAND.digs - 1) { if (seen(evening).over) { if (fieldOf(evening) === ISLAND.fields - 1) break; evening = goOn(evening); } else evening = dig(evening, pick(evening, false) ?? 0); }
      if (seen(evening).over) continue;
      ends += 1; const on = copy(dig(evening, pick(evening, true) ?? 0)), kept = { ...NOWHERE, evening: on };
      expect([seen(on).over, isDone(on), wonBy(on), answerOf(on)]).toEqual([false, false, null, null]); expect(putAway(kept)).toBe(kept);
      const torn = lift(on, true), whole = lift(on, false); expect([isDone(torn), isDone(whole), basketsOf(torn).torn, basketsOf(whole).torn]).toEqual([true, true, 1, 0]); expect(wonBy(whole)).not.toBeNull(); expect(answerOf(whole)).not.toBeNull();
      expect(seen(torn).holes.map(({ at }) => at)).toEqual(seen(whole).holes.map(({ at }) => at));
    }
    expect(ends).toBeGreaterThan(50);
  });
});

describe('the baskets', () => {
  it('count a torn truffle, and what is out stays as it came out', () => {
    const found = dig(newEvening(3), pick(newEvening(3), true) ?? 0), torn = lift(found, true); expect(basketsOf(torn)).toEqual({ ...basketsOf(lift(found, false)), torn: 1 }); expect(lift(torn, false)).toBe(torn);
    const empty = dig(newEvening(3), pick(newEvening(3), false) ?? 0); expect(empty.digs).toEqual([[{ at: pick(newEvening(3), false), torn: false }]]); expect(lift(empty, true)).toBe(empty); const none = newEvening(3); expect(lift(none, true)).toBe(none);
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
  expect(seen(takes(takes(newEvening(3), 9), 14)).holes.map(({ at, by }) => [at, by])).toEqual([[9, 'you'], [17, 'ferris'], [14, 'you'], [1, 'ferris']]);
});
