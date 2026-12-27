import { describe, expect, it } from 'vitest';
import { SEASONS } from '@game/content';
import type { Sky } from '@game/state';
import { airOf, bitsAt, butterflyAt, cloudsAt, leanAt, windOf } from './air';
import { BACK_TO_FRONT, placeOf } from './layout';

const SEEDS = [1, 2, 3, 77, 4_000_000_000], HOUR = 3600, FRAME = 1 / 32;
const SKIES: readonly Sky[] = ['fair', 'dry', 'wet', 'frost', 'storm', 'still'];
/** Every so many seconds of an hour. */
const hour = (step: number): readonly number[] => Array.from({ length: Math.floor(HOUR / step) }, (_, i) => i * step);
/** The moments in which something goes on, as stretches of it and of calm. */
function stretches(on: (time: number) => boolean, step = 0.25): { readonly share: number; readonly calm: readonly number[]; readonly times: number } {
  let share = 0, since = 0, times = 0; const calm: number[] = [];
  for (const time of hour(step)) if (on(time)) { share += step / HOUR; if (since > 0) { calm.push(since); times += 1; } since = 0; } else since += step;
  return { share, calm, times };
}
describe('clouds', () => {
  it.each(SEEDS)('come and go beyond the edges, with a faint shadow, never more than two: seed %i', (seed) => {
    let last = new Map(cloudsAt(seed, 0).map((cloud) => [cloud.key, cloud])), seen = 0;
    for (const time of hour(0.25).slice(1)) {
      const now = new Map(cloudsAt(seed, time).map((cloud) => [cloud.key, cloud]));
      expect(now.size).toBeLessThanOrEqual(2);
      for (const [key, { x, shadow }] of now) {
        const before = last.get(key);
        expect(shadow.alpha).toBeLessThanOrEqual(0.16);
        if (before === undefined) { seen += 1; expect(Math.abs(x - 0.5)).toBeGreaterThan(0.95); expect(shadow.alpha).toBeLessThan(0.01); } else { expect((x - before.x) * windOf(seed)).toBeGreaterThan(0); expect(Math.abs(x - before.x)).toBeLessThan(0.02); expect(Math.abs(shadow.alpha - before.shadow.alpha)).toBeLessThan(0.02); }
      }
      for (const [key, { x }] of last) if (!now.has(key)) expect(Math.abs(x - 0.5)).toBeGreaterThan(0.95);
      last = now;
    }
    expect(seen).toBeGreaterThan(15);
  });
});
describe('gusts', () => {
  const LEFT = 16, RIGHT = 3;
  it.each(SEEDS)('leave long calm stretches: seed %i', (seed) => {
    const { share, calm, times } = stretches((time) => BACK_TO_FRONT.some((id) => leanAt(seed, time, placeOf(id), 0) !== 0));
    expect(times).toBeGreaterThan(30); expect(share).toBeLessThan(0.15); expect(Math.max(...calm)).toBeGreaterThan(60); expect(Math.min(...calm)).toBeGreaterThan(5);
  });
  it('bend one tree after another, in the direction of the wind, whips the most, and never with a jerk', () => {
    for (const seed of SEEDS) {
      const wind = windOf(seed), first = new Map<number, number>(), most = [0, 0, 0, 0];
      for (const id of [LEFT, RIGHT]) { let last = 0; for (let time = 0; time < 400; time += FRAME) { const lean = leanAt(seed, time, placeOf(id), 0); if (lean !== 0 && !first.has(id)) first.set(id, time); expect(lean * wind).toBeGreaterThanOrEqual(0); expect(Math.abs(lean - last)).toBeLessThan(0.03); last = lean; } }
      const near = first.get(wind > 0 ? LEFT : RIGHT) ?? NaN, far = first.get(wind > 0 ? RIGHT : LEFT) ?? NaN;
      expect(far - near).toBeGreaterThan(1.5); expect(far - near).toBeLessThan(4);
      for (let time = 0; time < 400; time += 0.1) for (const size of [0, 1, 2, 3]) most[size] = Math.max(most[size] ?? 0, Math.abs(leanAt(seed, time, { x: 0, y: 0 }, size)));
      expect(most).toEqual([...most].sort((a, b) => b - a)); expect(most[0]).toBeGreaterThan(2 * (most[3] ?? 1)); expect(most[3]).toBeGreaterThan(0.02);
    }
  });
  it('blow both ways, on one visit or another', () => { expect(new Set(Array.from({ length: 30 }, (_, seed) => windOf(seed)))).toEqual(new Set([1, -1])); });
  it('carry something only while they last, with the wind, and nothing out of nowhere', () => {
    for (const seed of SEEDS) {
      let last = bitsAt(seed, 0, 'leaf'), some = 0;
      for (const time of hour(FRAME).slice(0, 12_000)) {
        const now = bitsAt(seed, time, 'leaf'); some += now.length > 0 ? 1 : 0;
        if (last.length === 0) for (const { alpha } of now) expect(alpha).toBeLessThan(0.05);
        if (now.length === 0) for (const { alpha } of last) expect(alpha).toBeLessThan(0.05);
        if (now.length === last.length) for (const [i, { x }] of now.entries()) expect((x - (last[i]?.x ?? x)) * windOf(seed)).toBeGreaterThanOrEqual(0);
        last = now;
      }
      expect(some).toBeGreaterThan(0); expect(some / 12_000).toBeLessThan(0.2);
    }
    expect(bitsAt(1, 20, null)).toEqual([]);
  });
});
describe('what the air tells', () => {
  it('is the same for every weather, until winter, when it is no secret', () => {
    for (const season of SEASONS) if (season !== 'winter') expect(new Set(SKIES.map((sky) => JSON.stringify(airOf(season, sky)))).size, season).toBe(1);
  });
  it('is no wind on a still winter day, and snow only where snow lies in the air', () => {
    expect(SKIES.filter((sky) => !airOf('winter', sky).gusts)).toEqual(['still']);
    expect(SKIES.filter((sky) => airOf('winter', sky).carries === 'snow')).toEqual(['frost']);
  });
});
it('a butterfly crosses in the warm seasons, now and then, and never settles', () => {
  for (const seed of SEEDS) {
    expect(hour(1).some((time) => butterflyAt(seed, time, 'autumn') !== null || butterflyAt(seed, time, 'winter') !== null)).toBe(false);
    const { share, times } = stretches((time) => butterflyAt(seed, time, 'spring') !== null);
    expect(times).toBeGreaterThan(10); expect(share).toBeLessThan(0.25);
    for (const time of hour(0.5)) { const one = butterflyAt(seed, time, 'summer'), next = butterflyAt(seed, time + 0.5, 'summer'); if (one !== null && next !== null) expect((next.x - one.x) * one.side).toBeGreaterThan(4); }
  }
});
