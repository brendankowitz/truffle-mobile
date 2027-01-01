import { describe, expect, it } from 'vitest';
import { BLOCKS, COMPANIONS } from '@game/content';
import { HALF, placeOf } from './layout';
import { IN_PLAY, ON_TITLE, sitting, Stroll, type Walker } from './stroll';

const FRAME = 1 / 32;
/** Beside the end wall of the shed. */
const SHED = { x: -10.5, y: -84.5 };
/** What is seen in so many seconds, picture by picture. */
const watch = (stroll: Stroll, seconds: number, habit = IN_PLAY, who: (typeof COMPANIONS)[number] = 'beagle'): readonly (Walker | null)[] => Array.from({ length: Math.round(seconds / FRAME) }, () => stroll.step(who, true, FRAME, habit));
const far = (one: { readonly x: number; readonly y: number }, other: { readonly x: number; readonly y: number }): number => Math.sqrt((one.x - other.x) ** 2 + (one.y - other.y) ** 2);
/** From the middle of a block: 1 is at its edge. */
const fromMiddle = ({ x, y }: Walker): number => Math.min(...Array.from({ length: BLOCKS }, (_, id) => { const at = placeOf(id); return Math.abs(x - at.x) / HALF.w + Math.abs(y - at.y) / HALF.h; }));
/** Where on the ground, in blocks from the middle. */
const groundOf = ({ x, y }: { readonly x: number; readonly y: number }): { readonly a: number; readonly b: number } => ({ a: (x / HALF.w + y / HALF.h) / 2, b: (x / HALF.w - y / HALF.h) / 2 });
/** The four lines of the fence as they are in the picture, and the opening in the one in front. */
const BACK = { a: -2.063, b: 2.563 }, FRONT = { a: 2.206, b: -2.706 }, OPENING = 0.35;
const isInside = ({ a, b }: { readonly a: number; readonly b: number }): boolean => a > BACK.a && a < FRONT.a && b < BACK.b && b > FRONT.b;
/** How far a place on the ground is from the nearest line. */
const fromFence = ({ a, b }: { readonly a: number; readonly b: number }): number => { const overA = Math.max(0, BACK.a - a, a - FRONT.a), overB = Math.max(0, FRONT.b - b, b - BACK.b); return Math.min(...[BACK.a, FRONT.a].map((at) => Math.hypot(a - at, overB)), ...[BACK.b, FRONT.b].map((at) => Math.hypot(b - at, overA))); };
/** Until it is out and well under way. */
function out(stroll: Stroll): Walker { for (let i = 0; i < 9999; i += 1) { const seen = stroll.step('beagle', true, FRAME); if (seen !== null && seen.alpha === 1) return seen; } throw new Error('it never came'); }

describe('a companion on its own', () => {
  it.each([1, 2, 3, 4])('comes soon after it is there, and is away more than it is there: seed %i', (seed) => {
    for (const habit of [IN_PLAY, ON_TITLE]) {
      const seen = watch(new Stroll(seed), 1800, habit), share = seen.filter((one) => one !== null).length / seen.length, first = seen.findIndex((one) => one !== null) * FRAME;
      expect(first).toBeCloseTo(habit.first, 0); expect(share).toBeGreaterThan(0.1); expect(share).toBeLessThan(0.45);
    }
  });
  it('never jumps, comes and goes at the shed, and keeps to the lanes', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      let last: Walker | null = null;
      for (const now of watch(new Stroll(seed), 1200)) {
        if (now !== null && last !== null) { expect(far(now, last)).toBeLessThan(2); expect(Math.abs(now.alpha - last.alpha)).toBeLessThan(0.15); const turned = (now.row - last.row + 16) % 16; expect(Math.min(turned, 16 - turned)).toBeLessThanOrEqual(2); }
        const end = (last === null) === (now === null) ? null : (now ?? last);
        if (end !== null) { expect(end.alpha).toBeLessThan(0.15); expect(far(end, SHED)).toBeLessThan(20); }
        if (now !== null) expect(fromMiddle(now)).toBeGreaterThan(0.9);
        last = now;
      }
    }
  });
  it('comes out clear of the wall where the shed is longer, and walks the same way from there', () => {
    const ends = [1, 2, 3].flatMap((seed) => { const seen = watch(new Stroll(seed, 'manjimup'), 1200); return seen.filter((one, i) => one !== null && (seen[i - 1] ?? null) === null); });
    expect(ends.length).toBeGreaterThan(9); for (const one of ends) expect(one?.x).toBeGreaterThan(-1);
    for (const now of watch(new Stroll(4, 'manjimup'), 1200)) if (now !== null) { expect(now.x < -1 && now.y < -75 && now.layer === 'trees').toBe(false); expect(fromMiddle(now)).toBeGreaterThan(0.9); }
  });
  it('sits only outside the fence, since in a hunt a dog that sits among the trees has found something', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const sits = watch(new Stroll(seed), 1800).filter((one) => one !== null && one.column >= 6);
      expect(sits.length).toBeGreaterThan(100); expect(new Set(sits.map((one) => one?.layer)).has('trees'), `seed ${String(seed)}`).toBe(false);
    }
  });
  it('stays where it is while it sits, and moves its legs while it does not', () => {
    const seen = watch(new Stroll(3), 1800), sits = seen.filter((one) => one !== null && one.column >= 6);
    expect(sits.length).toBeGreaterThan(100); expect(new Set(seen.flatMap((one) => (one === null ? [] : [one.column])))).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    for (const [i, now] of seen.entries()) { const last = seen[i - 1]; if (now != null && last != null && now.column >= 6 && last.column >= 6) expect(far(now, last)).toBe(0); }
  });
  it('has legs that match its pace, and short ones go round more often', () => {
    const rounds = (who: (typeof COMPANIONS)[number]): number => { const seen = watch(new Stroll(8), 600, IN_PLAY, who); return seen.filter((one, i) => one?.column === 0 && seen[i - 1]?.column === 5).length; };
    expect(rounds('dachshund')).toBeGreaterThan(rounds('mudge') * 1.4);
  });
  it('faces where it goes', () => {
    // Along the front to the lower right and back up at the side: the headings are those of the ground, not of the slanted picture.
    const seen = watch(new Stroll(5), 900); let checked = 0;
    for (let i = 20; i < seen.length; i += 1) { const now = seen[i], then = seen[i - 20]; if (now == null || then == null || now.column > 5 || then.row !== now.row || far(now, then) < 12) continue; const want = (Math.round((Math.atan2((now.y - then.y) * (HALF.w / HALF.h), now.x - then.x) / (2 * Math.PI)) * 16) + 16) % 16, off = (now.row - want + 16) % 16; expect(Math.min(off, 16 - off)).toBeLessThanOrEqual(1); checked += 1; }
    expect(checked).toBeGreaterThan(100);
  });
  it('is drawn between the trees that it walks between, and over the fence only in front of it', () => {
    for (const now of watch(new Stroll(2), 1800)) if (now !== null) {
      expect(now.over).toBe(Array.from({ length: BLOCKS }, (_, id) => placeOf(id).y).filter((y) => y <= now.y).length);
      const a = (now.x / HALF.w + now.y / HALF.h) / 2, b = (now.x / HALF.w - now.y / HALF.h) / 2;
      expect(now.layer).toBe(b <= -2.5 && a > -0.3 ? 'gate' : b < FRONT.b ? 'front' : a < BACK.a ? 'back' : 'trees');
    }
  });
});
describe('the gate', () => {
  it.each(COMPANIONS)('is the only way through the fence, stands open whenever the %s goes through, and is shut when it is far', (who) => {
    let through = 0, behind = 0; const wrong: string[] = [];
    for (const habit of [IN_PLAY, ON_TITLE]) for (let seed = 1; seed <= 40; seed += 1) {
      let last: Walker | null = null;
      for (const now of watch(new Stroll(seed), 400, habit, who)) {
        if (now !== null) {
          const { a, b } = groundOf(now), here = `seed ${String(seed)} at ${a.toFixed(2)}, ${b.toFixed(2)}`, beside = fromFence({ a, b });
          if (a < BACK.a) behind += 1;
          if (now.gate && Math.hypot(a, b - FRONT.b) > 0.8) wrong.push(`open for nobody: ${here}`);
          if (last !== null && isInside(groundOf(last)) !== isInside({ a, b })) { through += 1; if (Math.abs(a) > OPENING / 2 || Math.abs(b - FRONT.b) > 0.1) wrong.push(`through the fence: ${here}`); if (!last.gate || !now.gate) wrong.push(`through a shut gate: ${here}`); }
          // Its feet are nowhere near a post or a rail but between the two of the gate.
          if (Math.abs(a) > OPENING / 2 && beside < 0.2) wrong.push(`on the fence: ${here}`);
        }
        last = now;
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]); expect(through).toBeGreaterThan(400); expect(behind).toBeGreaterThan(1000);
  });
  it('opens before anybody is there, and once each time', () => {
    const seen = watch(new Stroll(6), 1800).filter((one) => one !== null);
    let opened = 0;
    for (const [i, now] of seen.entries()) { const last = seen[i - 1]; if (last === undefined || last.gate || !now.gate) continue; opened += 1; const { a, b } = groundOf(now); expect(Math.hypot(a, b - FRONT.b)).toBeGreaterThan(0.6); }
    const outside = seen.filter((one, i) => { const last = seen[i - 1]; return last !== undefined && isInside(groundOf(last)) !== isInside(groundOf(one)); }).length;
    expect(opened).toBe(outside); expect(outside).toBeGreaterThan(20);
  });
  it('is shut where nothing may move, with everybody outside and clear of it', () => { for (const who of COMPANIONS) { const at = sitting(who), { a } = groundOf(at); expect(at.gate).toBe(false); expect(at.layer).toBe('front'); expect(Math.abs(a)).toBeGreaterThan(OPENING + 0.5); } });
});
describe('when it may not be seen', () => {
  it('is gone within a quarter of a second, and comes back only much later, from the shed', () => {
    const stroll = new Stroll(4); out(stroll);
    for (let i = 0; i < 8; i += 1) stroll.step('beagle', false, FRAME);
    expect(stroll.step('beagle', false, FRAME)).toBeNull();
    const seen = watch(stroll, 120), first = seen.findIndex((one) => one !== null);
    expect(first * FRAME).toBeGreaterThan(IN_PLAY.least - 1); expect(far(seen[first] ?? { x: 0, y: 0 }, SHED)).toBeLessThan(20);
  });
  it('is not there at all as long as that lasts, nor without a companion', () => {
    const stroll = new Stroll(4);
    for (let i = 0; i < 9000; i += 1) { expect(stroll.step('beagle', false, FRAME)).toBeNull(); }
    const none = new Stroll(4); for (let i = 0; i < 9000; i += 1) expect(none.step(null, true, FRAME)).toBeNull();
  });
  it('makes way for another one without turning into it', () => {
    const stroll = new Stroll(4), old = out(stroll); let last: Walker | null = old;
    for (let i = 0; i < 600; i += 1) { const now = stroll.step('piglet', true, FRAME); if (now !== null && last !== null) expect(now.who).toBe(last.who); if (now?.who === 'beagle') expect(i).toBeLessThan(9); last = now; }
    expect(last?.who).toBe('piglet');
  });
  it('can be sent home at once, before a hunt', () => { const stroll = new Stroll(4); out(stroll); stroll.leave(); expect(stroll.step('beagle', true, FRAME)).toBeNull(); });
});
