import { expect, it } from 'vitest';
import { FRAME, sheepAt, STEP } from './flock';
import { FRAMES } from './framed';

const TIMES = Array.from({ length: 6_000 }, (_, i) => i * (FRAME / 20));
it('has a picture for every moment', () => { for (const which of [0, 1] as const) for (const time of TIMES) expect(FRAMES).toHaveProperty(sheepAt(which, time).picture); });
it('goes one step with each picture of a walk, the way it looks, and not at all otherwise', () => {
  for (const which of [0, 1] as const) { let walked = 0; TIMES.slice(1).forEach((time, i) => {
    const was = sheepAt(which, TIMES[i] ?? 0), is = sheepAt(which, time), went = is.along - was.along; if (Math.abs(went) < 1e-9) return;
    walked += 1; expect(Math.abs(went)).toBeCloseTo(STEP); expect(was.picture).toContain(went > 0 ? 'walk-right' : 'walk-left');
  }); expect(walked).toBeGreaterThan(16); }
});
it('never lets one into the other, the trough or the stand', () => { for (const time of TIMES) { const [first, second] = [sheepAt(0, time).along, sheepAt(1, time).along]; expect(second - first).toBeGreaterThan(0.3); expect(first).toBeGreaterThan(-0.75); expect(second).toBeLessThan(-0.1); } });
