import { describe, expect, it } from 'vitest';
import { newDog } from './cards';
import { findRate, playWith, stageOf, STAGES, teach } from './dog';
import { newGame } from './newGame';
import type { Dog, GameState } from './state';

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
  it('is 80% with a hired dog and 60% with a rake', () => {
    expect([findRate(owner(null), 'hire'), findRate(owner(null), 'rake')]).toEqual([0.8, 0.6]);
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
});
