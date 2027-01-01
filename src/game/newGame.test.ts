import { describe, expect, it } from 'vitest';
import { COMPANION_NAMES, COMPANIONS } from './content';
import { newGame } from './newGame';

describe('a new orchard', () => {
  const many = Array.from({ length: 4_000 }, (_, seed) => newGame(seed));

  it('has twenty bare blocks of sour ground, between pH 5.75 and 6.25', () => {
    const ph = many.flatMap(({ blocks }) => blocks.map((block) => block.ph));
    expect(many.every(({ blocks }) => blocks.length === 20 && blocks.every((block, id) => block.id === id && block.tree === null))).toBe(true);
    expect(Math.min(...ph)).toBeGreaterThanOrEqual(5.75);
    expect(Math.min(...ph)).toBeLessThan(5.76);
    expect(Math.max(...ph)).toBeLessThanOrEqual(6.25);
    expect(Math.max(...ph)).toBeGreaterThan(6.24);
  });

  it('starts with $40,000, the $30,000 loan in the bank, a B and no dog', () => {
    expect(newGame(1)).toMatchObject({ cash: 70_000, loan: 30_000, owed: 0, rating: 'B', reputation: 3, labour: 5, season: 0, phase: 'work', dog: null, fence: false, irrigation: false });
  });

  it('is slow to fruit about 38 times in a hundred, by one year or two', () => {
    const share = (late: number): number => many.filter((state) => state.late === late).length / many.length;
    expect(Math.abs(share(1) + share(2) - 0.38)).toBeLessThan(0.025);
    expect(share(2)).toBeGreaterThan(0.05);
    expect(share(1)).toBeGreaterThan(share(2));
  });

  it('has a great storm every other time, in year 3, 4 or 5 and never in summer', () => {
    const storms = many.flatMap(({ storm }) => (storm === null ? [] : [storm]));
    expect(Math.abs(storms.length / many.length - 0.5)).toBeLessThan(0.025);
    expect([...new Set(storms.map((season) => Math.floor(season / 4)))].sort()).toEqual([3, 4, 5]);
    expect(storms.every((season) => season % 4 !== 1)).toBe(true);
  });

  it('takes along money, a good name and Mudge, half schooled', () => {
    const state = newGame(1, { cash: 5_000, reputation: 2, mudge: true });
    expect(state).toMatchObject({ cash: 75_000, loan: 30_000, reputation: 5, dog: { name: 'mudge', schooling: 2.5, bond: 6 } });
    // The ground is dealt by the seed alone.
    expect(state.blocks).toEqual(newGame(1).blocks);
  });

  it.each(COMPANIONS)('takes along the %s that the player had, as far on as Mudge would be', (who) => {
    const state = newGame(1, { cash: 0, reputation: 0, mudge: true, who });
    // Somebody with a dog has it to play with, and so may be asked for that.
    expect(state).toEqual({ ...newGame(1), wishes: state.wishes, dog: { name: who, called: COMPANION_NAMES[who], schooling: 2.5, bond: 6, lessons: 0, played: false } });
    expect(newGame(1, { cash: 0, reputation: 0, mudge: true, who, called: 'Rex' }).dog).toMatchObject({ name: who, called: 'Rex' });
    expect(newGame(1, { cash: 0, reputation: 0, mudge: false, who }).dog).toBeNull();
  });
});

it('hands over the found trees of Manjimup on ground that has had its three doses of lime', () => { for (let seed = 1; seed <= 20; seed += 1) for (const { tree, doses } of newGame(seed, undefined, 'manjimup').blocks) expect([tree === null, doses]).toEqual([false, 3]); });
