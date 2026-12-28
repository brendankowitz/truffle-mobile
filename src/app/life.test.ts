import { expect, it } from 'vitest';
import { createRng } from '@game/rng';
import { adviser, chosen, LASTS, others, wordsOf, type Beat, type Has } from './life';

const LINE = 'The soil is sour, about pH 6. Truffle wants 7.5. Lime first, then plant.';
/** The first of what somebody does, by a chance that is the same each time. */
function first(count: number, seed: number, line = '', glad = false): Beat[] { const rng = createRng(seed), life = adviser(line, glad, () => rng.next(), () => true); return Array.from({ length: count }, () => life.next().value); }
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const within = (ms: number, [least, most]: readonly [number, number]): void => { expect(ms).toBeGreaterThanOrEqual(least); expect(ms).toBeLessThanOrEqual(most); };

it('talks with two shapes of the mouth and closes it between them, for about as long as the line takes, and then no more', () => {
  const shapes = new Set<string | null>();
  for (const seed of SEEDS) {
    const beats = first(200, seed, LINE), talk = beats.slice(0, wordsOf(LINE) * 2);
    for (const [i, { pose, ms }] of talk.entries()) { within(ms, LASTS.word); if (i % 2 === 0) expect(pose).toBeNull(); else { expect(['talk', 'talk2']).toContain(pose); shapes.add(pose); } }
    // It was 150 ms for each seventh of a line and 2.4 s at the most.
    within(talk.reduce((all, { ms }) => all + ms, 0), [1_300, 2_600]);
    expect(beats.slice(talk.length).filter(({ pose }) => pose?.startsWith('talk'))).toEqual([]);
  }
  expect(shapes.size).toBe(2);
  expect([wordsOf(''), wordsOf('Hot.'), wordsOf('x'.repeat(400))]).toEqual([0, 1, 8]);
});
it('does nothing for seconds between one thing and the next, and then one thing only', () => {
  for (const seed of SEEDS) {
    let act: (string | null)[] = [], acts = 0;
    for (const { pose, ms } of first(400, seed, '', true)) {
      if (pose === null && ms > LASTS.blink[1]) {
        within(ms, LASTS.rest);
        if (acts > 0) expect([['blink'], ['blink', null, 'blink'], ['blink', 'glance'], ['blink', 'smile']]).toContainEqual(act);
        act = []; acts += 1;
      } else { act.push(pose); if (pose !== null) within(ms, LASTS[pose as 'blink' | 'glance' | 'smile']); }
    }
    expect(acts).toBeGreaterThan(100);
  }
});
it('mostly blinks, and after a glance or a smile it does no more than that', () => {
  const poses = SEEDS.flatMap((seed) => first(400, seed, '', true).map(({ pose }) => pose)).filter((pose) => pose !== null), share = (one: string): number => poses.filter((pose) => pose === one).length / poses.length;
  expect(share('blink')).toBeGreaterThan(0.65);
  for (const one of ['glance', 'smile']) { expect(share(one)).toBeGreaterThan(0.08); expect(share(one)).toBeLessThan(0.25); }
  for (const seed of SEEDS) {
    const held = first(400, seed, '', true).filter(({ pose, ms }) => pose === null ? ms > LASTS.blink[1] : pose !== 'blink').map(({ pose }) => pose);
    for (const [i, pose] of held.entries()) if (pose !== null) expect(held.slice(i + 1, i + 3).filter((next) => next !== null)).toEqual([]);
  }
});
it('smiles at nothing that is not glad', () => { for (const seed of SEEDS) expect(first(400, seed, LINE).map(({ pose }) => pose)).not.toContain('smile'); });
it('keeps no beat, and does not do the same row again', () => {
  const rests = first(400, 7).filter(({ ms }) => ms > LASTS.glance[1]).map(({ ms }) => Math.round(ms / 50));
  expect(new Set(rests).size).toBeGreaterThan(40);
  const rows = SEEDS.map((seed) => first(40, seed).map(({ pose, ms }) => `${pose ?? '-'} ${Math.round(ms / 100)}`).join());
  expect(new Set(rows).size).toBe(rows.length);
});
it('does without what has not been made yet', () => {
  for (const seed of SEEDS) { const rng = createRng(seed), life = adviser(LINE, true, () => rng.next(), () => false); expect(new Set(Array.from({ length: 200 }, () => life.next().value.pose))).toEqual(new Set([null, 'talk', 'blink'])); }
});

const animal = (count: number, seed: number, picked = false, has: Has = () => true): Beat[] => { const rng = createRng(seed), life = chosen(picked, () => rng.next(), has); return Array.from({ length: count }, () => life.next().value); };
/** What it does between one long rest and the next, each written out. */
function actsOf(beats: readonly Beat[]): string[] {
  const acts: string[] = [];
  let act: string[] = [];
  for (const { pose, ms } of beats) if (pose === null && ms >= LASTS.pause[0]) { within(ms, LASTS.pause); if (act.length > 0) acts.push(act.join(' ')); act = []; } else act.push(pose ?? '-');
  return acts;
}
const WAG = /^((tail1|blink\+tail1) - tail2 - ?)+$/;
it('blinks, wags or tilts its head, one at a time with seconds between, and a tilt goes there, is held and comes back', () => {
  const met = { blink: 0, wag: 0, tilt: 0 };
  for (const seed of SEEDS) {
    const beats = animal(600, seed);
    expect(beats[0]?.pose).toBeNull(); within(beats[0]?.ms ?? 0, LASTS.pause);
    let last = '';
    for (const act of actsOf(beats)) {
      const kind = act === 'blink' ? 'blink' : act === 'tilt1 tilt2 tilt3' ? 'tilt' : 'wag';
      if (kind === 'wag') { expect(act).toMatch(WAG); expect(act.split(' ')).toHaveLength(8); }
      if (kind !== 'blink') expect(kind).not.toBe(last);
      met[kind] += 1; last = kind;
    }
    for (const { pose, ms } of beats) if (pose !== null) within(ms, pose === 'blink' ? LASTS.blink : pose === 'tilt2' ? LASTS.tilt : pose.startsWith('tilt') ? LASTS.turn : LASTS.wag);
  }
  const all = met.blink + met.wag + met.tilt;
  expect(met.blink / all).toBeGreaterThan(0.5);
  for (const some of [met.wag, met.tilt]) expect(some / all).toBeGreaterThan(0.12);
});
it('has no two at once but a blink with the tail', () => {
  const poses = new Set(SEEDS.flatMap((seed) => animal(600, seed, true).map(({ pose }) => pose)));
  expect([...poses].filter((pose) => pose?.includes('+'))).toEqual(['blink+tail1']);
});
it('wags when it is picked, once, and as soon as it has its tail', () => {
  for (const seed of SEEDS) {
    const [first = ''] = actsOf(animal(40, seed, true));
    expect(first).toMatch(WAG); expect(first.split(' ')).toHaveLength(12);
    let made = 0;
    const late = animal(40, seed, true, () => (made += 1) > 5), tail = late.findIndex(({ pose }) => pose?.endsWith('tail1'));
    expect(late.slice(0, tail).reduce((all, { ms }) => all + ms, 0)).toBe(500);
    // Without it, it is as if nobody had picked it.
    expect(animal(200, seed, true, (pose) => pose === 'blink').map(({ pose }) => pose)).not.toContain('tail1');
  }
});
it('begins nothing that it cannot end', () => {
  for (const seed of SEEDS) for (const [has, may] of [[['tail1', 'tilt1', 'tilt2'], [null]], [['blink', 'tail1', 'tail2'], [null, 'blink', 'tail1', 'tail2']]] as const) expect(may).toEqual(expect.arrayContaining([...new Set(animal(600, seed, false, (pose) => (has as readonly string[]).includes(pose)).map(({ pose }) => pose))]));
});
it.each(['tail1', 'tail2', 'tilt1', 'tilt2', 'tilt3'])('leaves a movement out altogether when %s of it is missing, and does the other one', (missing) => {
  const TAIL = ['tail1', 'tail2'], HEAD = ['tilt1', 'tilt2', 'tilt3'], [lost, kept] = TAIL.includes(missing) ? [TAIL, HEAD] : [HEAD, TAIL];
  for (const picked of [false, true]) {
    const met = new Set(SEEDS.flatMap((seed) => animal(400, seed, picked, (pose) => pose !== missing).map(({ pose }) => pose)));
    for (const pose of lost) expect([...met].filter((one) => one?.split('+').includes(pose))).toEqual([]);
    expect([...met]).toEqual(expect.arrayContaining(['blink', ...kept]));
  }
});
it.each([1, 2, 4, 5])('lets one of %i blink at a time, each at its own, and never one after another down the row', (count) => {
  for (const seed of SEEDS) {
    const rng = createRng(seed), life = others(count, () => rng.next()), beats = Array.from({ length: 800 }, () => life.next().value), row = beats.filter(({ pose }) => pose !== null).map(({ who = NaN }) => who);
    for (const [i, { pose, ms }] of beats.entries()) if (i % 2 === 0) { expect(pose).toBeNull(); within(ms, LASTS.gap); } else { expect(pose).toBe('blink'); within(ms, LASTS.blink); }
    expect(new Set(row).size).toBe(count);
    if (count >= 4) for (const [i, who] of row.entries()) { const [a = NaN, b = NaN] = row.slice(i + 1, i + 3); expect([who, a]).not.toContain(b); expect(a).not.toBe(who); expect(Math.abs(a - who) === 1 && b === a + a - who).toBe(false); }
  }
});
