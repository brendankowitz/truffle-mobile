import { expect, it } from 'vitest';
import { createRng } from '@game/rng';
import { adviser, LASTS, wordsOf, type Beat } from './life';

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
