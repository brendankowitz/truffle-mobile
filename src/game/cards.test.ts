import { describe, expect, it } from 'vitest';
import { BOX, CARDS, deal, isCard, newDog, type CardId } from './cards';
import { COMPANION_NAMES, COMPANIONS } from './content';
import { NATURE, playWith, teach } from './dog';
import { quietGame as newGame } from './quiet.testkit';
import type { GameState } from './state';
import { apply, billOf } from './step';
import { randomRun } from './testing';

describe('the evening deal', () => {
  // Somebody who plants nothing has few cards that can turn up at all.
  it.each([false, true])('always offers an idle player two different cards (irrigation: %s)', (water) => {
    for (let seed = 0; seed < 300; seed += 1) {
      const state = newGame(seed);
      if (water) apply(state, { type: 'buy', what: 'water' });
      for (let guard = 0; state.phase !== 'over' && guard < 200; guard += 1) {
        if (state.phase === 'evening') {
          const at = `seed ${seed}, season ${state.season}, cards ${state.cards.join()}`;
          expect(state.cards.filter(isCard), at).toHaveLength(2);
          expect(new Set(state.cards).size, at).toBe(2);
          apply(state, { type: 'card', pick: (seed + state.season) % 2 });
        } else if (state.phase === 'lifeline') apply(state, { type: 'lifeline', way: 'share' });
        else apply(state, { type: 'end' });
      }
      expect(state.phase, `seed ${seed}`).toBe('over');
      expect(state.season, `seed ${seed}`).toBeLessThanOrEqual(43);
    }
  });

  // Pinned, so that mending the thin evenings leaves every other deal as it was. These are spring evenings, so the nursery is not in the pool.
  it.each([[1, ['almanac', 'tank'], 396495927], [2, ['holiday', 'tractor'], 446828784], [3, ['holiday', 'sleep'], 430051165]])('deals a full pool as before (seed %i)', (seed, cards, rng) => {
    const state = newGame(seed);
    apply(state, { type: 'end' });
    expect([state.cards, state.rng]).toEqual([cards, rng]);
  });
});

describe('what was dealt before', () => {
  it('is not dealt again the next evening while there is plenty else', () => {
    for (let rng = 0; rng < 200; rng += 1) {
      const state = newGame(1);
      state.rng = rng;
      deal(state);
      const before = state.cards;
      deal(state);
      expect(state.cards.filter((id) => before.includes(id)), `rng ${rng}`).toEqual([]);
    }
  });

  it('is forgotten oldest first when there is little else', () => {
    const state = newGame(1), turnsUp = (Object.keys(CARDS) as CardId[]).filter((id) => CARDS[id].when(state));
    // The newest first, as they are kept.
    state.dealt = [...turnsUp];
    deal(state);
    expect([...state.cards].sort()).toEqual(turnsUp.slice(-2).sort());
  });
});

describe('a day at the river', () => {
  it.each(COMPANIONS)('is dealt while the %s can still trust more, and then not', (name) => {
    const { trust } = NATURE[name], state = newGame(1), offered = (bond: number): boolean => CARDS.rest.when({ ...state, dog: { ...newDog(name), bond } });
    expect([offered(0), offered(trust - 0.1), offered(trust)]).toEqual([true, true, false]);
    expect(CARDS.rest.when(state), 'with nobody there').toBe(false);
  });
  it('is not dealt when rounding alone keeps a carried Mudge short of all its trust', () => {
    const dog = { ...newDog(), bond: 6 };
    for (const twice of [false, false, false, true, true]) {
      Object.assign(dog, { lessons: 0, played: false });
      if (twice) { teach(dog, 1); teach(dog, 1); }
      playWith(dog);
    }
    expect(dog.bond).toBeLessThan(10);
    expect(dog.bond).toBeCloseTo(10, 10);
    expect(CARDS.rest.when({ ...newGame(1), dog })).toBe(false);
  });
  it('is dealt while a tenth can still be won', () => {
    expect(CARDS.rest.when({ ...newGame(1), dog: { ...newDog('dachshund'), bond: 7.9 } })).toBe(true);
  });
  it.each(COMPANIONS)('can still be taken when a save holds it, however much the %s trusts', (name) => {
    const { trust } = NATURE[name], state = newGame(1);
    apply(state, { type: 'end' });
    Object.assign(state, { cards: ['rest', 'sleep'], dog: { ...newDog(name), bond: trust } });
    const { season } = state;
    apply(state, { type: 'card', pick: 0 });
    expect([state.season, state.phase, state.cards, state.dog?.bond]).toEqual([season + 1, 'work', [], trust]);
  });
  it('leaves two cards for every evening, whoever is there and with all its trust', () => {
    let deals = 0;
    for (let seed = 0; seed < 60; seed += 1) randomRun(seed, (run, command) => {
      apply(run, command);
      if (run.phase !== 'evening') return;
      for (const name of COMPANIONS) for (const schooling of [0, 5]) {
        const state = JSON.parse(JSON.stringify(run)) as GameState;
        state.dog = { ...newDog(name), bond: NATURE[name].trust, schooling };
        for (let evening = 0; evening < 4; evening += 1) {
          deal(state); deals += 1;
          expect([state.cards.filter(isCard).length, new Set(state.cards).size, state.cards.includes('rest')], `seed ${seed}, season ${state.season}, ${name}: ${state.cards.join()}`).toEqual([2, 2, false]);
        }
      }
    });
    expect(deals).toBeGreaterThan(5_000);
  });
});

describe('oyster shells', () => {
  it('sweetens every block a little and never sours one', () => {
    const state = newGame(1), before = [6, 8.05, 8.1, 8.6];
    before.forEach((ph, id) => { const block = state.blocks[id]; if (block !== undefined) block.ph = ph; });
    CARDS.shells.play(state);
    [6.08, 8.1, 8.1, 8.6].forEach((ph, id) => { expect(state.blocks[id]?.ph, `block ${id}`).toBeCloseTo(ph, 10); });
  });
});

describe('a walk at dusk', () => {
  // Two planted blocks in a season when the card may turn up, and the rest left empty.
  const walking = (rings: readonly boolean[]): boolean => {
    const state = newGame(1);
    state.season = 12;
    rings.forEach((brule, id) => { const block = state.blocks[id]; if (block !== undefined) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 2, brule }); });
    return CARDS.walk.when(state);
  };

  it('is not dealt when every planted block has a ring', () => { expect(walking([true, true])).toBe(false); });
  it('is dealt when a planted block has none', () => { expect(walking([true, false])).toBe(true); });
});

describe('the nursery’s open day', () => {
  // The discount is for the next season, and nothing can be planted in summer.
  it.each([['spring', 0, false], ['summer', 1, true], ['autumn', 2, true], ['winter', 3, true], ['spring', 4, false]])('held in %s (season %i) is offered: %s', (_, season, offered) => {
    expect(CARDS.nursery.when({ ...newGame(1), season })).toBe(offered);
  });
});

/** An orchard with two planted blocks, the second of them the better, and nothing owed to anybody's memory. */
function orchard(more: Partial<GameState> = {}): GameState {
  const state = { ...newGame(1), ...more };
  [40, 60].forEach((roots, id) => { Object.assign(state.blocks[id] ?? {}, { tree: 'hazel', stock: 'certified', planted: 0, roots, room: 90, mating: 80, ph: 7 }); });
  return state;
}
const played = (id: CardId, more: Partial<GameState> = {}): { state: GameState; money: number } => {
  const state = orchard(more), { cash } = state;
  CARDS[id].play(state);
  return { state, money: state.cash - cash };
};

// One row for every card: a new card does not get past without saying here what it does.
const DOES: Readonly<Record<CardId, () => void>> = {
  bore: () => { const { state, money } = played('bore'); expect([state.irrigation, money]).toEqual([true, -2_500]); },
  puppy: () => { const { state, money } = played('puppy'); expect([state.dog?.name, money]).toEqual(['mudge', -800]); for (const who of COMPANIONS) { const other = orchard(); CARDS.puppy.play(other, who); expect([other.dog?.name, other.news]).toEqual([who, [{ what: `${COMPANION_NAMES[who]} comes home`, amount: -BOX }]]); } },
  limeTruck: () => { const { state } = played('limeTruck'); expect(billOf(state, 'lime', 5).cash).toBe(163); expect(billOf(state, 'top', 10).cash).toBe(125); },
  shells: () => { const { state } = played('shells'); expect(state.blocks[0]?.ph).toBeGreaterThan(7); expect(state.perks.labour).toBe(-1); },
  sheep: () => { const { state, money } = played('sheep'); expect(money).toBe(400); expect(state.blocks[0]?.roots).toBeLessThan(40); expect(state.blocks[1]?.roots).toBeLessThan(60); expect(state.blocks[2]?.roots).toBe(0); },
  volunteers: () => { expect(played('volunteers').state.perks.labour).toBe(2); },
  tractor: () => { const { state, money } = played('tractor'); expect([money, state.perks.labour]).toEqual([300, -1]); },
  tank: () => { expect(played('tank').state.perks.rain).toBeGreaterThan(0); },
  almanac: () => { expect(['dry', 'fair', 'wet']).toContain(played('almanac').state.perks.forecast); },
  nursery: () => { expect(billOf(played('nursery').state, 'plant', 20).cash).toBe(23_800); },
  students: () => {
    const state = orchard();
    for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0 });
    const cash = state.cash;
    CARDS.students.play(state);
    expect([state.blocks.filter(({ known }) => known.roots !== null).length, state.cash]).toEqual([4, cash]);
  },
  walk: () => {
    const state = orchard();
    Object.assign(state.blocks[2] ?? {}, { tree: 'hazel', stock: 'certified', planted: 0, roots: 20 });
    Object.assign(state.blocks[3] ?? {}, { tree: 'hazel', stock: 'certified', planted: 0, roots: 80, brule: true });
    CARDS.walk.play(state);
    expect(state.blocks.filter(({ known }) => known.roots !== null).map(({ id }) => id)).toEqual([0, 1]);
  },
  spores: () => { const { state } = played('spores'); expect(state.blocks[0]?.mating).toBe(76); expect(state.blocks[2]?.mating).toBe(50); },
  school: () => { const { state } = played('school'); expect([state.reputation, state.perks.labour]).toEqual([4, -1]); },
  paper: () => { expect(played('paper').state.perks.tours).toBe(4); },
  butter: () => { expect(played('butter', { reputation: 8 }).money).toBeGreaterThan(played('butter', { reputation: 2 }).money); expect(played('butter', { reputation: 0 }).money).toBeGreaterThan(0); },
  chef: () => { expect(played('chef').state.perks.chef).toBe(true); },
  holiday: () => { expect(played('holiday').state.perks.noInterest).toBe(true); },
  grant: () => { const { state, money } = played('grant'); expect([money, state.perks.labour]).toEqual([1_500, -2]); },
  rest: () => { expect(played('rest', { dog: newDog() }).state.dog?.bond).toBeGreaterThan(3); },
  oldDog: () => { expect(played('oldDog', { dog: newDog() }).state.dog?.schooling).toBe(0.5); },
  honey: () => { expect(played('honey').money).toBe(160); },
  sleep: () => { expect(played('sleep').state.perks.labour).toBe(1); },
};

describe('a Season Card', () => {
  it('has a row for each in the table', () => { expect(Object.keys(DOES).sort()).toEqual(Object.keys(CARDS).sort()); });
  it.each(Object.entries(DOES))('%s does what it says', (_, check) => { check(); });
});

/** Ends the season and takes the named card. */
function evening(state: GameState, card: CardId = 'honey'): void {
  apply(state, { type: 'end' });
  state.cards = [card];
  apply(state, { type: 'card', pick: 0 });
}
const fresh = (season = 0): GameState => {
  const state = newGame(1);
  state.season = season;
  state.years = Array.from({ length: Math.floor(season / 4) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  return state;
};

describe('how long a card lasts', () => {
  it.each([['sleep', 6], ['volunteers', 7], ['tractor', 4], ['school', 4], ['shells', 4], ['grant', 3]] as const)('%s gives %i labour next season, and five again after', (card, labour) => {
    const state = fresh();
    evening(state, card);
    expect(state.labour).toBe(labour);
    evening(state);
    expect(state.labour).toBe(5);
  });

  it.each(['limeTruck', 'nursery'] as const)('the discount of %s is gone after the next season', (card) => {
    const state = fresh(), perk = (): boolean => state.perks.limeHalf || state.perks.treesOff;
    evening(state, card);
    expect(perk()).toBe(true);
    evening(state);
    expect(perk()).toBe(false);
  });

  it('the memo takes the interest off one season', () => {
    const state = fresh(), interest = (): number | undefined => state.news.find(({ what }) => what === 'Interest')?.amount;
    evening(state, 'holiday');
    apply(state, { type: 'end' });
    expect(interest()).toBeUndefined();
    state.cards = ['honey'];
    apply(state, { type: 'card', pick: 0 });
    apply(state, { type: 'end' });
    expect(interest()).toBeLessThan(0);
  });

  it('the chef stays until winter is out', () => {
    const state = fresh(1);
    evening(state, 'chef');
    evening(state);
    expect([state.season, state.perks.chef]).toEqual([3, true]);
    evening(state);
    expect(state.perks.chef).toBe(false);
  });

  it('the tank lasts until the next summer is over', () => {
    const state = fresh(2);
    evening(state, 'tank');
    evening(state);
    evening(state);
    expect([state.season, state.perks.rain > 0]).toEqual([5, true]);
    evening(state);
    expect(state.perks.rain).toBe(0);
  });

  it('the forecast is what the next summer brings, and is then forgotten', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const state = fresh();
      state.rng = seed;
      apply(state, { type: 'end' });
      CARDS.almanac.play(state);
      const said = state.perks.forecast;
      state.cards = ['honey'];
      apply(state, { type: 'card', pick: 0 });
      expect(state.sky, `rng ${seed}`).toBe(said);
      evening(state);
      expect(state.perks.forecast, `rng ${seed}`).toBeNull();
    }
  });

  it('the piece in the Herald lasts four seasons', () => {
    const state = fresh();
    evening(state, 'paper');
    const fresher: boolean[] = [];
    for (let i = 0; i < 5; i += 1) { fresher.push(state.perks.tours > 0); evening(state); }
    expect(fresher).toEqual([true, true, true, true, false]);
  });
});

describe('a card that costs money', () => {
  it.each([['bore', 2_500], ['puppy', 800]] as const)('%s is not offered to somebody who cannot pay', (card, price) => {
    const state = fresh(8);
    state.cash = price - 1;
    expect(CARDS[card].when(state)).toBe(false);
  });

  it('is not offered twice over: no bore with water, no puppy with a dog', () => {
    const state = fresh(8);
    state.irrigation = true;
    state.dog = newDog();
    expect([CARDS.bore.when(state), CARDS.puppy.when(state), CARDS.tank.when(state)]).toEqual([false, false, false]);
    for (let rng = 0; rng < 200; rng += 1) {
      state.rng = rng;
      deal(state);
      expect(state.cards.filter((id) => ['bore', 'puppy', 'tank'].includes(id))).toEqual([]);
    }
  });
});
