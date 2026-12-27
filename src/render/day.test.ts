import { describe, expect, it } from 'vitest';
import { LABOUR } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { Day, showSun, spentOf, sunOf, type Sun } from './day';

const at = (labour: number, more: Partial<GameState> = {}): GameState => ({ ...newGame(1), labour, ...more });
const extra = (labour: number): GameState['perks'] => ({ ...newGame(1).perks, labour });
/** How far apart two places of the sun are. */
const between = (one: Sun, other: Sun): number => Math.sqrt((one.x - other.x) ** 2 + (one.y - other.y) ** 2);

describe('the day of a season', () => {
  it('goes on with every labour, from a low sun that is up to one behind the hills', () => {
    const suns = [5, 4, 3, 2, 1, 0].map((labour) => sunOf(at(labour)));
    for (const [i, { x }] of suns.entries()) if (i > 0) expect(x).toBeLessThan(suns[i - 1]?.x ?? 0);
    expect(suns[0]?.y).toBeGreaterThan(0); expect(suns[0]?.y).toBeLessThan(0.3);
    expect(suns[5]?.y).toBeLessThan(0); expect(suns[5]?.y).toBeGreaterThan(-0.15);
    expect(Math.max(...suns.map(({ y }) => y))).toBeGreaterThan(0.7);
    expect(suns[2]?.warmth).toBe(0); expect(suns[2]?.tint).toBe(0xffffff); expect(suns[5]?.warmth).toBe(1);
  });
  it('begins in the morning whatever a card gave or took', () => {
    for (const card of [-2, -1, 0, 1, 2]) { expect(spentOf(at(LABOUR + card, { perks: extra(card) }))).toBe(0); expect(spentOf(at(0, { perks: extra(card) }))).toBe(1); }
  });
  it('is over once the season is, also with labour left', () => { for (const phase of ['evening', 'lifeline', 'over'] as const) expect(spentOf(at(3, { phase }))).toBe(1); });
  it('stays within the day for a number that no play leads to', () => { for (const labour of [-3, 0, 9, 400]) { const spent = spentOf(at(labour)); expect(spent).toBeGreaterThanOrEqual(0); expect(spent).toBeLessThanOrEqual(1); } });
  it('is lower in winter than in summer', () => { expect(sunOf(at(3, { season: 3 })).y).toBeLessThan(sunOf(at(3, { season: 1 })).y); });
});
describe('the sun as it is seen', () => {
  const FRAME = 1 / 32;
  /** Watches it for so many seconds, and says how far it went at once at the most. */
  function watch(day: Day, state: GameState, seconds: number): { readonly last: Sun; readonly jump: number; readonly lowest: number } {
    let last = day.pass(state, 0), jump = 0, lowest = last.y;
    for (let t = 0; t < seconds; t += FRAME) { const sun = day.pass(state, FRAME); jump = Math.max(jump, between(sun, last)); lowest = Math.min(lowest, sun.y); last = sun; }
    return { last, jump, lowest };
  }
  it('starts where it should be', () => { expect(new Day().pass(at(2), 0)).toEqual(sunOf(at(2))); });
  it('glides on, back when labour is given back, and through a night to the next season', () => {
    const day = new Day(); day.pass(at(5), 0);
    const steps = [at(2), at(3), at(3, { phase: 'evening' }), at(5, { season: 1 }), at(0, { season: 1 }), at(5, { season: 2 })].map((state) => ({ state, ...watch(day, state, 8) }));
    for (const { state, last, jump } of steps) { expect(jump).toBeLessThan(0.08); expect(between(last, sunOf(state))).toBeLessThan(0.01); }
    // Only a new season brings a night.
    expect(steps.map(({ lowest }) => lowest < -0.3)).toEqual([false, false, false, true, false, true]);
  });
  it('does not run through years to a far season, and never jumps after a long wait', () => {
    const day = new Day(); day.pass(at(4), 0);
    const { last, jump } = watch(day, at(4, { season: 37 }), 8);
    expect(jump).toBeLessThan(0.08); expect(between(last, sunOf(at(4, { season: 37 })))).toBeLessThan(0.01);
    const before = day.pass(at(4, { season: 37 }), 0);
    expect(between(day.pass(at(0, { season: 37 }), 0.25), before)).toBeLessThan(0.5);
  });
});
it('the day behind the title goes round without a jump, and ends golden', () => {
  let last = showSun(0.9999);
  for (let share = 0; share < 1; share += 0.0004) { const sun = showSun(share); expect(between(sun, last)).toBeLessThan(0.05); last = sun; }
  expect(showSun(0.96).warmth).toBeGreaterThan(0.6); expect(showSun(0.96).y).toBeGreaterThan(0);
});
