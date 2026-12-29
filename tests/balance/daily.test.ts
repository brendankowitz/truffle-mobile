import { expect, it } from 'vitest';
import { hunts, type DailyPlayer } from './daily';

const DAYS = 1_000;
/** The mean share over the first days, in rows so far apart. */
const mean = (who: DailyPlayer, gap: number): number => { let sum = 0; for (let day = 0; day < DAYS; day += 1) sum += hunts(who, day, gap).share; return sum / DAYS; };
// How a field is walked makes more than the signs do, so the two are held against each other in the same rows: narrow, middling and wide.
it.each([16, 24, 32])('pays whoever watches the dog on the hunt of a day, in rows %i apart', (gap) => {
  expect(mean('reads', gap) - mean('walks', gap)).toBeGreaterThan(3);
}, 60_000);
it('gives all of it to whoever knows where they lie, which is why a day counts once', () => {
  for (let day = 0; day < 200; day += 1) expect(hunts('knows', day)).toMatchObject({ finds: 15, share: 100 });
});
