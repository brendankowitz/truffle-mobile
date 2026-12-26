import { describe, expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { COMPANIONS } from '@game/content';
import { newGame } from '@game/newGame';
import { carryFrom, newProfile, parseProfile } from './profile';

const finished = (cash: number, reputation: number, dog = false): ReturnType<typeof carryFrom> => carryFrom({ ...newGame(1), cash, reputation, dog: dog ? newDog() : null });

describe('what goes along to the next orchard', () => {
  it.each([[0, 0], [-20_000, 0], [400, 0], [500, 100], [82_000, 8_200], [120_000, 12_000], [500_000, 12_000]])('of $%i in the bank is $%i: a tenth, to the hundred, and never more than 12,000', (cash, carried) => {
    expect(finished(cash, 0).cash).toBe(carried);
  });

  it.each([[0, 0], [3.5, 0], [4, 1], [8, 2], [10, 2]])('of a reputation of %f is %i', (reputation, carried) => {
    expect(finished(0, reputation).reputation).toBe(carried);
  });

  it('includes Mudge only if Mudge came home', () => {
    expect([finished(0, 0).mudge, finished(0, 0, true).mudge]).toEqual([false, true]);
  });

  it.each(COMPANIONS)('brings back the %s that the player had, through a save', (who) => {
    const carry = carryFrom({ ...newGame(1), dog: newDog(who) }), { profile } = parseProfile(JSON.stringify({ ...newProfile(), carry }));
    expect(carry).toMatchObject({ mudge: true, who });
    expect(profile.carry).toEqual(carry);
    expect(newGame(2, profile.carry).dog?.name).toBe(who);
  });

  // The rules before there was a choice wrote no name, and a name that means nothing now is no reason to lose a friend.
  it.each([[undefined], ['ferret'], ['toString'], [null], [7], [['beagle']]])('means Mudge when the save names %j', (who) => {
    const { profile } = parseProfile(JSON.stringify({ ...newProfile(), carry: { cash: 4_000, reputation: 1, mudge: true, who } }));
    expect(profile.carry).toEqual({ cash: 4_000, reputation: 1, mudge: true });
    expect(newGame(2, profile.carry).dog).toMatchObject({ name: 'mudge', schooling: 2.5, bond: 6 });
  });

  it('comes through a save unchanged, and is what the next orchard starts with', () => {
    const carry = finished(500_000, 10, true), { profile } = parseProfile(JSON.stringify({ ...newProfile(), carry }));
    expect(profile.carry).toEqual(carry);
    expect(newGame(2, profile.carry)).toMatchObject({ cash: 82_000, reputation: 5, dog: { name: 'mudge' } });
  });
});
