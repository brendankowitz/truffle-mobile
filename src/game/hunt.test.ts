import { describe, expect, it } from 'vitest';
import { newDog } from './cards';
import { COMPANIONS, type Companion } from './content';
import { findRate, NATURE, SCHOOL } from './dog';
import { FIELD, GENTLE, GRADES, newHunt, praise, pull, raise, resultOf, scentAt, stepHunt, type Hunt, type HuntEvent, type HuntSetup, type Lift, type Spot, type Truffle } from './hunt';
import { newGame } from './newGame';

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
    // Forty seconds of being led, give or take the last tick.
    expect(Math.abs(ticks - 1_200)).toBeLessThanOrEqual(1);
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

describe('a companion’s nature, on a morning', () => {
  /** Where a finger might be: somewhere in the field, moved every second and a half. */
  const wandering = (tick: number): Spot => ({ x: 10 + ((Math.floor(tick / 45) * 37) % 80), y: 12 + ((Math.floor(tick / 45) * 53) % 95) });
  const apart = (a: Spot, b: Spot): number => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

  it('changes nothing when nothing is said of it, or what is said is Mudge’s', () => {
    const { stamina, wander, bite } = NATURE.mudge;
    for (let seed = 0; seed < 60; seed += 1) {
      const plain = hunt({ seed }), said = hunt({ seed, stamina, wander, bite });
      for (let tick = 0; tick < 3_000; tick += 1) {
        for (const of of [plain, said]) if (of.lift === null) stepHunt(of, wandering(tick)); else pull(of, GENTLE);
        if (tick % 50 === 0) expect({ ...said, setup: null }, `seed ${seed}, tick ${tick}`).toEqual({ ...plain, setup: null });
      }
    }
  });

  it('makes the morning shorter for less stamina', () => {
    const ticks = (stamina: number): number => { const of = hunt({ truffles: 0, stamina }); let n = 0; for (; !of.over && n < 5_000; n += 1) stepHunt(of, { x: n % 400 < 200 ? 0 : FIELD.w, y: FIELD.h / 2 }); return n; };
    const lengths = [1, 2, 3, 4, 5].map(ticks);
    [800, 900, 1_000, 1_100, 1_200].forEach((expected, i) => { expect(Math.abs((lengths[i] ?? 0) - expected)).toBeLessThanOrEqual(1); });
  });

  it('takes the dachshund least far in the same time', () => {
    const gone = (who: Companion): number => { const of = hunt({ ...NATURE[who], truffles: 0 }), from = { ...of.dog }; for (let tick = 0; tick < 60; tick += 1) stepHunt(of, { x: 50, y: 10 }); return apart(from, of.dog); };
    for (const who of COMPANIONS) if (who !== 'dachshund') expect(gone('dachshund'), who).toBeLessThan(gone(who));
  });

  it('pulls the beagle off its line towards what it smells, and Mudge not at all', () => {
    // Led straight past a truffle that lies to the right of its way, level with it after a while.
    const passed = (who: Companion): number => {
      const of = hunt({ ...NATURE[who], truffles: 1 }); of.truffles[0] = { ...truffle(of), x: 59, y: 70 }; of.wind = { x: -1, y: 0 };
      for (let tick = 0; tick < 1_000 && of.dog.y > 74 && of.dog.mood !== 'sit'; tick += 1) stepHunt(of, { x: 50, y: 10 });
      return of.dog.x;
    };
    expect(passed('mudge')).toBe(50);
    expect(passed('beagle')).toBeGreaterThan(50.5);
  });

  it('never keeps a wanderer from where it is led, nor lets it out of the field', () => {
    const lost: string[] = [];
    for (const wander of [NATURE.beagle.wander, 0.8]) for (let seed = 0; seed < 100; seed += 1) {
      const of = hunt({ seed, truffles: 6, wander });
      for (let tick = 0; tick < 2_400 && !of.over; tick += 1) {
        if (of.lift !== null) { pull(of, GENTLE); continue; }
        const lead = wandering(tick), before = apart(of.dog, lead), { x, y } = of.dog;
        stepHunt(of, lead);
        const inside = of.dog.x >= 3 && of.dog.x <= FIELD.w - 3 && of.dog.y >= 6 && of.dog.y <= FIELD.h - 3, moved = of.dog.x !== x || of.dog.y !== y;
        if (!inside || (moved && apart(of.dog, lead) >= before)) lost.push(`seed ${seed}, tick ${tick}, wander ${wander}`);
        if (of.dog.mood === 'sit') praise(of);
      }
    }
    expect(lost).toEqual([]);
  });

  it.each(COMPANIONS)('leaves no truffle that the %s cannot be led to', (who) => {
    for (let seed = 0; seed < 100; seed += 1) {
      const of = hunt({ ...NATURE[who], seed, truffles: 7 });
      while (!of.over) { seek(of); praise(of); lift(of); }
      expect(resultOf(of).found, `seed ${seed}`).toBe(of.truffles.length);
    }
  });

  it('decides how long each waits to be told, the piglet least and the cavalier longest', () => {
    const waits = (who: Companion, patient = false): number => { const of = hunt({ ...NATURE[who], patient }); seek(of); let n = 0; while (n < 9_000 && of.lift === null) { stepHunt(of, null); n += 1; } return n; };
    for (const who of COMPANIONS) {
      if (who !== 'piglet') expect(waits('piglet'), who).toBeLessThan(waits(who));
      if (who !== 'cavalier') expect(waits('cavalier'), who).toBeGreaterThan(waits(who));
      expect(waits(who, true), `${who}, patient`).toBe(9_000);
    }
  });

  it('has the piglet tear what it digs up by itself worse, and nothing that it is praised for', () => {
    const lifted = (who: Companion, told: boolean): string | undefined => {
      const of = hunt({ ...NATURE[who], truffles: 1 }); of.truffles[0] = { ...truffle(of), fine: 0.9 };
      seek(of);
      if (told) praise(of); else while (of.lift === null) stepHunt(of, null);
      lift(of);
      return of.grades[0];
    };
    for (const who of COMPANIONS) expect([lifted(who, true), lifted(who, false)], who).toEqual(['extra', who === 'piglet' ? 'second' : 'first']);
  });

  /**
   * What the harvest makes of the mornings of somebody who walks the rows without knowing where anything lies, praises after so many seconds and lifts gently.
   * Each companion is trained and trusts as far as it will. A morning's worth is what the harvest is multiplied by, as in step.ts: the share found, by what the mean grade does to the price.
   */
  const walked = new Map<string, number>();
  const worth = (who: Companion, seconds: number): number => {
    const key = `${who} ${seconds}`, known = walked.get(key);
    if (known !== undefined) return known;
    const skill = findRate({ ...newGame(1), dog: { ...newDog(who), schooling: SCHOOL, bond: NATURE[who].trust } }, 'mudge');
    let sum = 0;
    for (let seed = 0; seed < 300; seed += 1) {
      const of = hunt({ ...NATURE[who], seed, truffles: 1 + (seed % 4), skill });
      let right = true, y = FIELD.h - 10;
      for (let tick = 0; tick < 20_000 && !of.over; tick += 1) {
        if (of.lift !== null) { pull(of, GENTLE); continue; }
        if (of.dog.mood === 'sit' && of.waited >= seconds * 30) { praise(of); continue; }
        if (apart(of.dog, { x: right ? FIELD.w - 8 : 8, y }) < 2) { right = !right; y = y > 32 ? y - 24 : FIELD.h - 10; }
        stepHunt(of, { x: right ? FIELD.w - 8 : 8, y });
      }
      const { found, of: all, quality } = resultOf(of);
      sum += (0.72 + 0.36 * Math.min(1, found / Math.max(1, all))) * (0.4 + 0.6 * Math.min(quality, GRADES.extra));
    }
    walked.set(key, sum / 300);
    return sum / 300;
  };

  // Measured over these 300 mornings: 1.088 with Mudge, 1.089 with the piglet, 1.075 with the cavalier, 1.073 with the dachshund and 1.108 with the beagle.
  // It is the same at 1 s and 3 s, since even the piglet waits nearly six. At 6 s the piglet makes 0.805 and the others what they did.
  it.each([1, 3])('makes no companion a poor choice for somebody who answers in %i s', (seconds) => {
    const mudge = worth('mudge', seconds);
    for (const who of COMPANIONS) expect(Math.abs(worth(who, seconds) / mudge - 1), who).toBeLessThan(0.1);
  });

  it('costs whoever is slower than the piglet can bear, and only with the piglet', () => {
    const quick = COMPANIONS.map((who) => worth(who, 1)), slow = COMPANIONS.map((who) => worth(who, 6));
    COMPANIONS.forEach((who, i) => { if (who === 'piglet') expect(slow[i], who).toBeLessThan((quick[i] ?? 0) * 0.8); else expect(slow[i], who).toBe(quick[i]); });
  });
});

describe('what came of a morning', () => {
  it('is nothing of the truffles there were, when none was lifted', () => {
    expect(resultOf(hunt({ truffles: 3 }))).toEqual({ found: 0, of: 3, quality: 0.9, extra: false });
  });

  it('is the mean worth of the grades, extra above first and pieces far below', () => {
    const of = hunt();
    of.grades.push('extra', 'first', 'second', 'pieces');
    expect(resultOf(of)).toEqual({ found: 4, of: 4, quality: (1.2 + 1 + 0.75 + 0.45) / 4, extra: true, small: 0.5 });
  });
});

it('a morning where nothing lies goes on to its end, with no sign of anything', () => {
  const hunt = newHunt({ seed: 4, truffles: 0, skill: 1, drive: 3, steadiness: 3, patient: false }), told = new Set<HuntEvent>();
  expect([hunt.truffles, hunt.over]).toEqual([[], false]);
  for (let tick = 0; !hunt.over && tick < 5_000; tick += 1) for (const event of stepHunt(hunt, { x: tick % 200 < 100 ? 8 : 92, y: 10 + (tick / 14) % 100 })) told.add(event);
  expect([hunt.over, [...told], praise(hunt), resultOf(hunt)]).toEqual([true, ['over'], [], { found: 0, of: 0, quality: 0.9, extra: false }]);
});
it('lifts a truffle outside of a morning as in one', () => {
  for (const pace of [0.02, GENTLE, 0.05, 1]) {
    const lone: Lift = { up: 0, nicks: 0, calm: 0 }, hunt = newHunt({ seed: 3, truffles: 2, skill: 0.5, drive: 3, steadiness: 3, patient: true }); hunt.at = hunt.truffles[0] ?? null; hunt.lift = { ...lone, dug: false };
    for (let tick = 0; hunt.grades.length === 0 && tick < 200; tick += 1) { const by = tick % 5 === 4 ? 0 : pace, { lift } = hunt; expect(raise(lone, by)).toEqual(pull(hunt, by)); expect({ ...lone, dug: false }).toEqual(lift); }
    expect(hunt.grades).toHaveLength(1); expect(lone.up).toBe(1); expect(lone.nicks > 0).toBe(pace > GENTLE);
  }
});
