import { describe, expect, it } from 'vitest';
import { CARDS, newDog } from './cards';
import { COMPANIONS, type Companion } from './content';
import { findRate, NATURE, playWith, stageOf, STAGES, teach } from './dog';
import { newGame } from './newGame';
import type { Dog, GameState, Way } from './state';
import { apply } from './step';

const trained = (schooling: number, bond = 3): Dog => ({ ...newDog(), schooling, bond });
const owner = (dog: Dog | null): GameState => ({ ...newGame(1), dog });

describe('a lesson', () => {
  it('is worth more when it went well', () => {
    const [badly, well] = [0, 1].map((how) => { const dog = newDog(); teach(dog, how); return dog.schooling; });
    expect(well).toBeGreaterThan(badly ?? Infinity);
  });

  it('is worth little the second time in a season, and costs trust', () => {
    const dog = newDog();
    teach(dog, 1);
    const first = dog.schooling;
    expect(dog.bond).toBe(3);
    teach(dog, 1);
    expect(dog.schooling - first).toBeLessThan(first);
    expect(dog.bond).toBe(2);
  });

  it('cannot take a dog past the end of school, nor its trust below none', () => {
    const dog = trained(4.9, 0);
    teach(dog, 1);
    teach(dog, 1);
    expect([dog.schooling, dog.bond]).toEqual([5, 0]);
  });

  // The design: raising a puppy takes four to six seasons.
  it.each([[1, 4], [0, 7]])('once a season, going %i well, finishes school in at most %i seasons', (well, seasons) => {
    const dog = newDog();
    let taken = 0;
    for (; dog.schooling < 5; taken += 1) { dog.lessons = 0; teach(dog, well); }
    expect(taken).toBeGreaterThanOrEqual(4);
    expect(taken).toBeLessThanOrEqual(Math.max(5, seasons));
  });

  it('passes through the four stages of training', () => {
    expect([0, 1.24, 1.25, 2.5, 3.75, 5].map((schooling) => STAGES[stageOf(trained(schooling))])).toEqual(['Imprint', 'Imprint', 'Buried targets', 'Mentor', 'Independent', 'Independent']);
  });
});

describe('play', () => {
  it('builds trust once a season, up to a limit', () => {
    const dog = newDog();
    playWith(dog);
    const after = dog.bond;
    expect(after).toBeGreaterThan(3);
    playWith(dog);
    expect(dog.bond).toBe(after);
    const close = trained(0, 9.8);
    playWith(close);
    expect(close.bond).toBe(10);
  });
});

describe('the share of ripe truffle found', () => {
  it('is 80% with a hired dog and 40% with a rake', () => {
    expect([findRate(owner(null), 'hire'), findRate(owner(null), 'rake')]).toEqual([0.8, 0.4]);
  });

  it('grows with a puppy’s schooling and trust to 95%, and no further', () => {
    const rate = (schooling: number, bond: number): number => findRate(owner(trained(schooling, bond)), 'mudge');
    expect(rate(0, 3)).toBeLessThan(0.6);
    expect(rate(5, 3)).toBeGreaterThan(0.8);
    expect(rate(5, 3)).toBeGreaterThan(rate(4, 3));
    expect(rate(3, 8)).toBeGreaterThan(rate(3, 3));
    expect(rate(5, 10)).toBe(0.95);
  });

  it('is nothing without a dog', () => { expect(findRate(owner(null), 'mudge')).toBe(0); });

  it('goes by the nose, for two that have learned and trust as much', () => {
    const rate = (name: Companion, schooling = 2, bond = 3): number => findRate(owner({ ...newDog(name), schooling, bond }), 'mudge');
    for (const one of COMPANIONS) {
      expect(Math.sign(rate(one) - rate('mudge')), one).toBe(Math.sign(NATURE[one].nose - NATURE.mudge.nose));
      expect(rate(one, 0, 0), one).toBeGreaterThan(0);
      expect(rate(one, 5, 10), one).toBeLessThanOrEqual(0.95);
    }
    expect(Math.max(...COMPANIONS.map((one) => rate(one)))).toBe(rate('piglet'));
  });
});

const others = COMPANIONS.filter((one) => one !== 'mudge');
describe('the natures of the five', () => {
  it('are ratings from 1 to 5, and those of Mudge and the hired dog are what they always were', () => {
    for (const one of COMPANIONS) for (const key of ['nose', 'drive', 'stamina', 'steadiness'] as const) expect([1, 2, 3, 4, 5], `${one} ${key}`).toContain(NATURE[one][key]);
    expect(NATURE.mudge).toMatchObject({ nose: 3, drive: 4, stamina: 5, steadiness: 4 });
    expect(NATURE.hire).toEqual({ drive: 4, steadiness: 3 });
  });

  it.each([['nose', 'piglet', 1], ['drive', 'dachshund', -1], ['steadiness', 'cavalier', 1], ['steadiness', 'piglet', -1], ['stamina', 'cavalier', -1], ['wander', 'beagle', 1], ['bite', 'piglet', 1], ['trust', 'mudge', 1], ['learns', 'piglet', 1], ['learns', 'beagle', -1], ['play', 'cavalier', 1]] as const)('put %s at its end with the %s alone', (key, who, way) => {
    for (const other of COMPANIONS) if (other !== who) expect((NATURE[who][key] - NATURE[other][key]) * way, other).toBeGreaterThan(0);
  });

  it('let the two quick learners through school first, and nobody in less than four seasons or more than six', () => {
    const seasons = (who: Companion, well: number): number => { const dog = newDog(who); let taken = 0; for (; dog.schooling < 5; taken += 1) { dog.lessons = 0; teach(dog, well); } return taken; };
    for (const who of COMPANIONS) expect([4, 5, 6], who).toContain(seasons(who, 0.7));
    for (const quick of ['dachshund', 'piglet'] as const) for (const other of ['mudge', 'cavalier', 'beagle'] as const) expect(seasons(quick, 0.7), `${quick}, ${other}`).toBeLessThan(seasons(other, 0.7));
    // The second lesson of a season is worth more to it as well.
    const [quick, slow] = (['dachshund', 'mudge'] as const).map((who) => { const dog = { ...newDog(who), lessons: 1 }; teach(dog, 1); return dog.schooling; });
    expect(quick).toBeGreaterThan(slow ?? Infinity);
  });

  it('have Mudge find least on the first day', () => {
    const first = (who: Companion): number => findRate(owner(newDog(who)), 'mudge');
    for (const other of others) expect(first(other), other).toBeGreaterThan(first('mudge'));
  });

  it('let only Mudge come to trust the player wholly, however it is won', () => {
    const ways: Record<string, (state: GameState) => void> = { play: ({ dog }) => { if (dog !== null) { dog.played = false; playWith(dog); } }, 'a day at the river': (state) => { CARDS.rest.play(state); } };
    for (const [name, more] of Object.entries(ways)) for (const who of COMPANIONS) {
      const state = owner(newDog(who));
      for (let i = 0; i < 20; i += 1) more(state);
      expect(state.dog?.bond, `${who}, by ${name}`).toBe(NATURE[who].trust);
    }
    expect(NATURE.mudge.trust).toBe(10);
    for (const who of COMPANIONS) expect(newGame(1, { cash: 0, reputation: 0, mudge: true, who }).dog?.bond, `${who}, carried over`).toBeLessThanOrEqual(NATURE[who].trust);
  });
});

describe('no companion is second to another in everything', () => {
  /** What comes home, of all that is ripe, in each season from the first: a lesson a season until school is done, and play after. */
  const path = (who: Companion, carried: boolean, well: number): number[] => {
    const dog = carried ? newGame(1, { cash: 0, reputation: 0, mudge: true, who }).dog : newDog(who);
    if (dog === null) throw new Error('no dog came along');
    return Array.from({ length: 24 }, () => {
      const home = findRate(owner(dog), 'mudge') * (1 - NATURE[who].eats);
      if (dog.schooling < 5) teach(dog, well); else playWith(dog);
      dog.lessons = 0; dog.played = false;
      return home;
    });
  };
  // The cavalier is left out as the first of a pair: its soft nose keeps it behind some of the others all the way. What it has instead is looked at below.
  const pairs = COMPANIONS.filter((one) => one !== 'cavalier').flatMap((one) => COMPANIONS.filter((other) => other !== one).map((other) => [one, other] as const));

  it.each(pairs)('the %s brings home more than the %s at some stage', (one, other) => {
    for (const carried of [false, true]) for (const well of [0, 0.25, 0.5, 0.75, 1]) {
      const [mine, theirs] = [path(one, carried, well), path(other, carried, well)];
      expect(mine.some((home, season) => home > (theirs[season] ?? 1) + 0.0005), `carried ${String(carried)}, lessons ${well}`).toBe(true);
    }
  });

  it('the cavalier has its patience instead: it waits longer to be told than any other, and is faster than the dachshund', () => {
    for (const other of COMPANIONS) if (other !== 'cavalier') expect(NATURE.cavalier.steadiness, other).toBeGreaterThan(NATURE[other].steadiness);
    expect(NATURE.cavalier.drive).toBeGreaterThan(NATURE.dachshund.drive);
  });
});

describe('the share that never comes home', () => {
  /** The basket after one winter's morning, with the same dice and a dog that finds the same. */
  const basket = (who: Companion, way: Way): number[] => {
    const state = owner({ ...newDog(who), schooling: 5, bond: 7 }), years = Array.from({ length: 11 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
    Object.assign(state, { season: 43, late: 0, years, phase: 'hunt', start: 0, hunted: [0], crop: { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way } });
    for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0, ph: 7.9, roots: 80, room: 90, mating: 50, rival: 30 });
    state.luck = 0.9 / findRate(state, way);
    apply(state, { type: 'hunted', result: null });
    return [state.crop?.black ?? 0, state.crop?.over ?? 0, state.crop?.rival ?? 0];
  };

  it('is about three in a hundred with a piglet, and nothing with the others', () => {
    const whole = basket('mudge', 'mudge'), eaten = basket('piglet', 'mudge');
    expect(whole.every((kg) => kg > 0)).toBe(true);
    whole.forEach((kg, i) => { expect(Math.abs((eaten[i] ?? 0) - kg * 0.97)).toBeLessThan(0.011); });
    for (const who of ['dachshund', 'cavalier', 'beagle'] as const) expect(basket(who, 'mudge'), who).toEqual(whole);
  });

  it('is the piglet’s own doing: a hired dog or a rake brings home as much with one at the farm', () => {
    for (const way of ['hire', 'rake'] as const) expect(basket('piglet', way)).toEqual(basket('mudge', way));
  });
});
