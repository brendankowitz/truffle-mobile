import { describe, expect, it } from 'vitest';
import { FIELD, GENTLE, newHunt, praise, pull, resultOf, scentAt, stepHunt, type Hunt, type HuntEvent, type HuntSetup, type Truffle } from './hunt';

const SETUP: HuntSetup = { seed: 1, truffles: 4, skill: 0.8, drive: 4, steadiness: 4, patient: false };
const hunt = (more: Partial<HuntSetup> = {}): Hunt => newHunt({ ...SETUP, ...more });
const truffle = (of: Hunt, i = 0): Truffle => {
  const found = of.truffles[i];
  if (found === undefined) throw new Error(`no truffle ${i}`);
  return found;
};
/** Leads the dog towards a truffle until it sits, at that one or at one met on the way. */
function seek(of: Hunt, target = of.truffles.find(({ found }) => !found)): HuntEvent[] {
  for (let tick = 0; tick < 1_000 && target !== undefined; tick += 1) {
    const events = stepHunt(of, target);
    if (events.includes('sat')) return events;
  }
  throw new Error('the dog never sat');
}
/** Pulls gently, or as hard as is said, until the truffle is out. */
function lift(of: Hunt, by = GENTLE): HuntEvent[] {
  const events: HuntEvent[] = [];
  for (let tick = 0; tick < 100 && !events.includes('out'); tick += 1) events.push(...pull(of, by));
  return events;
}

describe('the field', () => {
  it('is the same for the same setup, and another for another seed', () => {
    expect(hunt()).toEqual(hunt());
    expect(hunt({ seed: 2 }).truffles).not.toEqual(hunt().truffles);
  });

  it('has its truffles apart from one another and inside it', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const { truffles } = hunt({ seed, truffles: 7 }), at = `seed ${seed}`;
      expect(truffles.length, at).toBeGreaterThan(0);
      expect(truffles.length, at).toBeLessThanOrEqual(7);
      truffles.forEach(({ x, y }, i) => {
        expect(x >= 0 && x <= FIELD.w && y >= 0 && y <= FIELD.h, at).toBe(true);
        for (const other of truffles.slice(i + 1)) expect((x - other.x) ** 2 + (y - other.y) ** 2, at).toBeGreaterThanOrEqual(19 ** 2);
      });
    }
  });

  it('carries scent further down the wind than up it', () => {
    const of = hunt({ truffles: 1 }), { x, y } = truffle(of), { wind } = of;
    expect(scentAt(of, x + wind.x * 15, y + wind.y * 15).strength).toBeGreaterThan(scentAt(of, x - wind.x * 15, y - wind.y * 15).strength);
  });
});

describe('a morning', () => {
  it('leads the dog to a truffle, where it smells something and then sits', () => {
    const of = hunt(), events: HuntEvent[] = [];
    for (let tick = 0; tick < 1_000 && !events.includes('sat'); tick += 1) events.push(...stepHunt(of, truffle(of)));
    expect(events).toContain('whiff');
    expect(of.dog.mood).toBe('sit');
    expect(of.at).not.toBeNull();
    expect((of.dog.x - (of.at?.x ?? 0)) ** 2 + (of.dog.y - (of.at?.y ?? 0)) ** 2).toBeLessThan(9 ** 2);
  });

  it('can only be praised while the dog sits, and only once', () => {
    const of = hunt();
    expect(praise(of)).toEqual([]);
    seek(of);
    expect([praise(of), praise(of)]).toEqual([['praised'], []]);
    expect(of.lift).toMatchObject({ nicks: 0, dug: false });
  });

  /** Ticks until a sitting dog digs by itself, or null if it waits all of five minutes. */
  const patience = (more: Partial<HuntSetup>): number | null => {
    const of = hunt(more);
    seek(of);
    for (let tick = 1; tick <= 9_000; tick += 1) if (stepHunt(of, null).includes('dug')) {
      // What the dog digs up itself is already torn, and it is too late to praise it.
      expect(of.lift).toMatchObject({ nicks: 1, dug: true });
      expect(praise(of)).toEqual([]);
      return tick;
    }
    return null;
  };

  it('is cut short by a dog that cannot wait, the sooner the less steady it is', () => {
    const steady = patience({ steadiness: 4 }), hasty = patience({ steadiness: 1 });
    expect(steady).not.toBeNull();
    expect(hasty).toBeLessThan(steady ?? 0);
    // At thirty ticks a second there are some seconds to answer in.
    expect(hasty).toBeGreaterThan(30 * 3);
  });

  it('is not hurried by a patient dog', () => { expect(patience({ patient: true, steadiness: 1 })).toBeNull(); });

  it('runs out as the dog is led about', () => {
    const of = hunt({ truffles: 0 });
    let ticks = 0;
    for (; ticks < 10_000 && !of.over; ticks += 1) stepHunt(of, { x: ticks % 400 < 200 ? 0 : FIELD.w, y: FIELD.h / 2 });
    expect([of.over, of.left]).toEqual([true, 0]);
    // Eighty seconds of being led, give or take the last tick.
    expect(Math.abs(ticks - 2_400)).toBeLessThanOrEqual(1);
    const still = { ...of.dog };
    expect(stepHunt(of, { x: 50, y: 50 })).toEqual([]);
    expect(of.dog).toEqual(still);
  });

  it('does not run while the dog is left standing', () => {
    const of = hunt({ truffles: 0 });
    for (let tick = 0; tick < 100; tick += 1) stepHunt(of, null);
    expect(of.left).toBe(1);
  });
});

describe('lifting', () => {
  const sat = (fine: number): Hunt => {
    const of = hunt({ truffles: 1 });
    of.truffles[0] = { ...truffle(of), fine };
    seek(of);
    praise(of);
    return of;
  };

  it('gently leaves no nick', () => {
    const of = sat(0.9);
    expect(lift(of)).not.toContain('nick');
  });

  it('in a rush tears the skin, but not again at once', () => {
    const of = sat(0.9);
    expect(pull(of, 1)).toEqual(['nick']);
    for (let tick = 0; tick < 11; tick += 1) expect(pull(of, 1)).toEqual([]);
    expect(pull(of, 1)).toEqual(['nick']);
    expect(of.lift?.nicks).toBe(2);
  });

  it('lifts no faster for pulling harder, and not at all without a pull', () => {
    const of = sat(0.9);
    pull(of, 1);
    expect(of.lift?.up).toBe(GENTLE);
    pull(of, 0);
    pull(of, -1);
    expect(of.lift?.up).toBe(GENTLE);
  });

  it.each([[0.9, 0, 'extra'], [0.3, 0, 'first'], [0.05, 0, 'second'], [0.9, 1, 'first'], [0.9, 2, 'second'], [0.05, 1, 'pieces'], [0.05, 2, 'pieces']])('a truffle as fine as %f with %i nicks grades %s', (fine, nicks, grade) => {
    const of = sat(fine);
    for (let nick = 0; nick < nicks; nick += 1) { for (let tick = 0; tick < 12; tick += 1) pull(of, 0); pull(of, 1); }
    lift(of);
    expect(of.grades).toEqual([grade]);
  });

  it('takes its scent out of the ground, and the last one ends the morning', () => {
    const of = hunt({ truffles: 2 });
    seek(of);
    const first = of.at;
    praise(of);
    expect(lift(of)).not.toContain('over');
    expect(first?.found).toBe(true);
    expect(scentAt(of, first?.x ?? 0, first?.y ?? 0).of).not.toBe(first);
    seek(of);
    praise(of);
    expect(lift(of).slice(-2)).toEqual(['out', 'over']);
    expect(scentAt(of, 50, 50)).toMatchObject({ strength: 0, of: null });
  });
});

describe('what came of a morning', () => {
  it('is nothing of the truffles there were, when none was lifted', () => {
    expect(resultOf(hunt({ truffles: 3 }))).toEqual({ found: 0, of: 3, quality: 0.9 });
  });

  it('is the mean worth of the grades, extra above first and pieces far below', () => {
    const of = hunt();
    of.grades.push('extra', 'first', 'second', 'pieces');
    expect(resultOf(of)).toEqual({ found: 4, of: 4, quality: (1.2 + 1 + 0.75 + 0.45) / 4 });
  });
});
