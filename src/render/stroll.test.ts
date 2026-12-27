import { describe, expect, it } from 'vitest';
import { BLOCKS, COMPANIONS } from '@game/content';
import { HALF, placeOf } from './layout';
import { IN_PLAY, ON_TITLE, Stroll, type Walker } from './stroll';

const FRAME = 1 / 32;
/** Beside the end wall of the shed. */
const SHED = { x: -10.5, y: -84.5 };
/** What is seen in so many seconds, picture by picture. */
const watch = (stroll: Stroll, seconds: number, habit = IN_PLAY, who: (typeof COMPANIONS)[number] = 'beagle'): readonly (Walker | null)[] => Array.from({ length: Math.round(seconds / FRAME) }, () => stroll.step(who, true, FRAME, habit));
const far = (one: { readonly x: number; readonly y: number }, other: { readonly x: number; readonly y: number }): number => Math.sqrt((one.x - other.x) ** 2 + (one.y - other.y) ** 2);
/** From the middle of a block: 1 is at its edge. */
const fromMiddle = ({ x, y }: Walker): number => Math.min(...Array.from({ length: BLOCKS }, (_, id) => { const at = placeOf(id); return Math.abs(x - at.x) / HALF.w + Math.abs(y - at.y) / HALF.h; }));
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
      expect(now.layer).toBe(b < -2.64 ? 'front' : a < -2.14 ? 'back' : 'trees');
    }
  });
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
