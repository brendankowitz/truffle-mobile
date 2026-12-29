import { describe, expect, it } from 'vitest';
import { PHOTO } from '@game/content';
import { marksOf, momentsOf, scares } from '@game/photo';
import { Camera, GRACE, STAYS } from './camera';

const run = (camera: Camera, seconds: number): void => { for (let left = seconds; left > 1e-6; left -= 1 / 30) camera.tick(Math.min(left, 1 / 30)); }, SEEDS = Array.from({ length: 300 }, (_, i) => i * 31 + 7);
describe('the moments of a camera', () => {
  it('run by themselves, one after the other, until the last is over', () => {
    const camera = new Camera('weka', 7, false);
    for (let at = 0; at < PHOTO.moments; at += 1) { expect([camera.at, camera.late]).toEqual([at, false]); expect(camera.moment).toEqual(momentsOf(7)[at]); run(camera, STAYS); }
    expect(camera.late).toBe(true); expect(camera.tick(9)).toBe(false);
  });
  it('stand still until somebody waits, and run on from the one that is here', () => { const camera = new Camera('weka', 7, true); run(camera, 60); expect(camera.at).toBe(0); camera.wait(); expect(camera.at).toBe(1); camera.hold(false); run(camera, STAYS); expect(camera.at).toBe(2); camera.hold(true); run(camera, 60); expect(camera.at).toBe(2); });
  it('give the same marks for the same choices, whether they run or stand', () => {
    for (const seed of SEEDS) for (const [nearer, at] of [[null, 0], [null, 5], [2, 2], [1, 7], [4, 6]] as const) {
      const [runs, stands] = [false, true].map((still) => {
        const camera = new Camera('tui', seed, still), to = (goal: number): void => { while (camera.at < goal) if (still) camera.wait(); else run(camera, STAYS); if (!still) run(camera, GRACE + 0.1); };
        if (nearer !== null) { to(nearer); if (!camera.step()) return null; }
        to(at); return marksOf(seed, camera.shoot());
      });
      expect(runs).toEqual(stands); expect(runs).toEqual(marksOf(seed, { nearer, at }));
    }
  });
  it('lose no more than a quarter of a second to a page that hung', () => { const camera = new Camera('weka', 7, false); camera.tick(60); expect(camera.at).toBe(0); });
});
describe('a late thumb', () => {
  it('means the moment before, for a third of a second, and only when they run', () => {
    const camera = new Camera('weka', 7, false); run(camera, 0.1); expect(camera.meant).toBe(0); run(camera, STAYS - 0.1); run(camera, 0.2); expect([camera.at, camera.meant]).toEqual([1, 0]); expect(camera.shoot()).toEqual({ nearer: null, at: 0 }); run(camera, 0.2); expect(camera.meant).toBe(1);
    const stands = new Camera('weka', 7, true); stands.wait(); expect(stands.meant).toBe(1);
    // Let go again, it has been looked at long enough to be meant.
    stands.hold(false); expect(stands.meant).toBe(1);
  });
  it('loses nothing by a step where the moment before would have scared it and the one that is seen does not', () => {
    const seed = SEEDS.find((one) => scares(one, 0) && !scares(one, 1)) ?? 0, camera = new Camera('weka', seed, false); run(camera, STAYS + 0.1); expect([camera.at, camera.meant, camera.moment.wary]).toEqual([1, 0, false]);
    expect(camera.step()).toBe(true); expect(camera.nearer).toBe(1); expect(camera.shoot()).toEqual({ nearer: 1, at: 1 });
    const both = SEEDS.find((one) => scares(one, 0) && scares(one, 1)) ?? 0, wary = new Camera('weka', both, false); run(wary, STAYS + 0.1); expect(wary.step()).toBe(false);
  });
  it('is not held against a step nearer, and takes no picture from before that step', () => {
    const seed = SEEDS.find((one) => !scares(one, 0) && scares(one, 1)) ?? 0, camera = new Camera('weka', seed, false); run(camera, STAYS + 0.1); expect(camera.at).toBe(1); expect(camera.step()).toBe(true); expect(camera.nearer).toBe(0);
    const calm = SEEDS.find((one) => !scares(one, 1)) ?? 0, next = new Camera('weka', calm, false); run(next, STAYS + GRACE + 0.05); expect(next.step()).toBe(true); expect(next.nearer).toBe(1); run(next, STAYS); expect(next.shoot().at).toBeGreaterThanOrEqual(1);
    expect(next.step()).toBe(true); expect(next.nearer).toBe(1);
  });
});
