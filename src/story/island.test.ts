/** What the island says of its signs is so in its rules. */
import { expect, it } from 'vitest';
import { ACROSS, ALONG, BLOCKS } from '@game/content';
import { answerOf, around, basketsOf, blown, buriedIn, dig, goOn, isDone, ISLAND, lift, newEvening, seen, sideOf, wonBy, type Evening, type Side } from '@game/island';
import { CARD } from './away';
import * as WORDS from './island';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 611 + 7), ALL = Array.from({ length: BLOCKS }, (_, at) => at), COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six'];
const how = (title: string): (typeof WORDS.HOW)[number] => WORDS.HOW.find((one) => one.title === title) ?? expect.fail(title);
/** Plays an evening to its end, digging where `pick` says, and hands over every stand of it. */
function play(seed: number, pick: (evening: Evening, free: readonly number[]) => number | undefined, torn = false, look: (evening: Evening) => void = () => undefined): Evening {
  let evening = newEvening(seed);
  for (let guard = 0; guard < 60; guard += 1) {
    look(evening); if (isDone(evening)) return evening;
    const { over, holes } = seen(evening); if (over) { evening = goOn(evening); continue; }
    // As `canDig` has it, which would play the field over again for each patch. A dig that the rules refuse changes nothing, and so would show.
    const free = ALL.filter((at) => holes.every((hole) => hole.at !== at)), dug = dig(evening, pick(evening, free) ?? free[0] ?? 0); if (dug === evening) expect.fail('refused'); evening = lift(dug, torn);
  }
  return expect.fail('no end');
}
const left = (evening: Evening): readonly number[] => { const field = evening.digs.length - 1, holes = seen(evening).holes.map(({ at }) => at); return buriedIn(evening.seed, field).map(({ at }) => at).filter((at) => !holes.includes(at)); };

it('gives the numbers of the rules', () => {
  expect(how('The evening').text).toContain(`${COUNT[ISLAND.fields] ?? ''} fields, with ${COUNT[ISLAND.truffles] ?? ''} truffles in each`); expect(how('The evening').text).toContain(`dug ${COUNT[ISLAND.digs] ?? ''} times`); expect(WORDS.GOAL).toContain(`up to ${COUNT[ISLAND.digs] ?? ''} times each`); expect(WORDS.GOAL).toContain(`after ${COUNT[ISLAND.fields] ?? ''} fields`);
  expect([WORDS.FIELDS.length, WORDS.FERRIS.fields.length, WORDS.LEFT.length]).toEqual([ISLAND.fields, ISLAND.fields, ISLAND.truffles + 1]); expect([WORDS.ROWS.length, WORDS.PATCHES.length]).toEqual([ALONG, ACROSS]);
  expect(CARD.best).toContain(`of ${String(ISLAND.fields * ISLAND.truffles)}`); expect(WORDS.TOP.field).toContain(`of ${String(ISLAND.fields)}`);
});
it('explains each sign from the field on which it is there, and the flies as they go on that field', () => {
  const on = (field: number): readonly string[] => WORDS.HOW.filter((one) => (one.field ?? 0) <= field && field <= (one.until ?? ISLAND.fields)).map(({ title }) => title);
  ISLAND.wind.forEach((wind, field) => { const gust = wind.length > 1; expect(wind).toEqual(gust ? [1, 2] : [1]); expect([on(field).includes('Flies'), on(field).includes('Flies in a gust'), on(field).includes('The puffins')]).toEqual([!gust, gust, field >= ISLAND.puffins]); });
  expect([/up and to the right/, /one patch down and to the left/].every((way) => way.test(WORDS.FIELDS[0]))).toBe(true); expect(blown(4, 1)).toBe(0);
  expect(WORDS.FIELDS.map((text) => /puffins/.test(text))).toEqual(WORDS.FIELDS.map((_, field) => field === ISLAND.puffins)); expect(WORDS.FIELDS.map((text) => /, or two/.test(text))).toEqual(ISLAND.wind.map((wind) => wind.length > 1));
});
it('says of rings, flies and holes what is so, at every moment of an evening', () => {
  expect(how('Holes').text).toContain('A hole without one never had any');
  for (const seed of SEEDS) play(seed, (_, free) => free[seed % free.length], false, (evening) => {
    const field = evening.digs.length - 1, now = seen(evening), lay = buriedIn(seed, field).map(({ at }) => at), lies = left(evening);
    // A ring: a truffle is, or was, there or next door. And each truffle has one there.
    for (const ring of now.rings) expect(around(ring).some((at) => lay.includes(at))).toBe(true);
    for (const at of lay) expect(around(at).some((one) => now.rings.includes(one))).toBe(true);
    // Flies: down and to the left is one row nearer in the same column, and what they speak of is still in the ground.
    for (const at of now.flies) expect((ISLAND.wind[field] ?? []).some((by) => lies.includes(at + by * ACROSS))).toBe(true);
    for (const hole of now.holes) if (!hole.truffle) expect(lay).not.toContain(hole.at);
    expect(new Set(now.holes.map(({ at }) => at)).size).toBe(now.holes.length); if (now.over) expect(answerOf(evening)).not.toBeNull();
  });
});
it('says when flies leave: with their truffle, and where two share them, with the second', () => {
  const shared = new Set<number>(), stayed = new Set<number>();
  for (const seed of SEEDS) play(seed, (evening, free) => left(evening)[0] ?? free[0], false, (evening) => {
    const field = evening.digs.length - 1, now = seen(evening), lies = left(evening), all = buriedIn(seed, field);
    for (const at of new Set(all.map(({ flies }) => flies))) {
      if (at === null) continue;
      const theirs = all.filter(({ flies }) => flies === at), still = theirs.filter((one) => lies.includes(one.at)).length; expect(now.flies.includes(at)).toBe(still > 0);
      if (theirs.length > 1) { shared.add(field); expect(theirs).toHaveLength(2); if (still === 1) stayed.add(field); }
    }
  });
  const gusts = ISLAND.wind.flatMap((wind, field) => (wind.length > 1 ? [field] : [])); expect([[...shared], [...stayed]]).toEqual([gusts, gusts]);
  expect([how('Flies').text, how('Flies in a gust').text].map((text) => /share the same flies, and those stay until both are out/.test(text))).toEqual([false, true]);
});
it('says of the puffins what is so', () => {
  const looks = new Set<Side>();
  for (const seed of SEEDS) play(seed, (_, free) => free[seed % free.length], false, (evening) => {
    const { puffins } = seen(evening); if (puffins === null) return;
    const on = (side: Side): number => left(evening).filter((at) => sideOf(at) === side).length, [l, m, r] = [on('left'), on('middle'), on('right')]; looks.add(puffins);
    if (puffins === 'middle') expect((m > l && m > r) || !(l > m && l > r) && !(r > m && r > l)).toBe(true); else expect(on(puffins)).toBeGreaterThan(Math.max(m, puffins === 'left' ? r : l));
  });
  expect([...looks].sort()).toEqual(Object.keys(WORDS.LOOKS).sort());
});
it('has an end for every evening, and tells of torn ones only where they decide it', () => {
  const came = new Set<string>();
  for (const seed of SEEDS) for (const torn of [false, true]) for (const finds of [0, 1, 2, 3, 9]) {
    const evening = play(seed, (now, free) => { const lies = left(now); return basketsOf(now).you < finds ? lies[0] : free.find((at) => !lies.includes(at)); }, torn), { you, ferris, torn: tore } = basketsOf(evening), won = wonBy(evening) ?? expect.fail('no end'), end = won === 'ferris' && you === ferris ? 'pieces' : won;
    came.add(end); expect(WORDS.ENDS[end].said).toMatch(/^“.*”$/);
    expect({ you: you > ferris, level: you === ferris && tore === 0, pieces: you === ferris && tore > 0, ferris: ferris > you }[end]).toBe(true);
  }
  expect([...came].sort()).toEqual(Object.keys(WORDS.ENDS).sort());
});
it('leaves nothing empty, and room only for a name and for numbers', () => {
  const all: string[] = [], walk = (of: unknown): void => { if (typeof of === 'string') all.push(of); else if (typeof of === 'object' && of !== null) Object.values(of).forEach(walk); }; walk(WORDS);
  expect(all.length).toBeGreaterThan(60); for (const text of all) { expect(text.trim()).toBe(text); expect(text).not.toBe(''); expect(text.replace(/\{(?:name|best|field|count)\}/g, '')).not.toMatch(/[{}]/); }
});
