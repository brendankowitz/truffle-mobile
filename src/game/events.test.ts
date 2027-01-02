import { describe, expect, it } from 'vitest';
import { answer, begin, canChoose, happens, LABELS } from './events';
import { quietGame as newGame } from './quiet.testkit';
import type { EventId, GameState } from './state';
import { apply } from './step';

/** Hazel in the given blocks, planted in the first winter, on ground that is good but not all alike. */
function orchard(season: number, blocks = 20): GameState {
  const state: GameState = { ...newGame(1), season, late: 0 };
  state.years = Array.from({ length: Math.floor(season / 4) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks.slice(0, blocks)) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80 - block.id, room: 90 });
  return state;
}
/** The autumn and winter of an orchard year. */
const autumn = (year: number): number => year * 4 + 2, winter = (year: number): number => year * 4 + 3;

describe('the neighbour’s pigs', () => {
  it('come in the first autumn before there is truffle to smell, and only then', () => {
    expect(happens(orchard(autumn(3)))).toBeNull();
    expect(happens(orchard(autumn(4)))).toBe('pigs');
    expect(happens(orchard(autumn(4) - 1))).toBeNull();
    expect(happens(orchard(autumn(4), 0))).toBeNull();
  });

  it('come once', () => {
    const state = orchard(autumn(4));
    begin(state, 'pigs');
    expect([state.phase, state.event?.step, happens(state)]).toEqual(['event', 'ask', null]);
  });

  it('are met as the season opens', () => {
    const state = orchard(autumn(4) - 1);
    apply(state, { type: 'end' });
    state.cards = ['honey'];
    apply(state, { type: 'card', pick: 0 });
    expect([state.phase, state.event?.id]).toEqual(['event', 'pigs']);
  });
});

describe('cabbage day', () => {
  const share = (state: GameState): number => Array.from({ length: 1_000 }, (_, rng) => happens({ ...state, rng })).filter((id) => id === 'cabbage').length / 1_000;

  it('comes to half the winters from year 6 that have truffle in them', () => {
    expect(share(orchard(winter(5)))).toBe(0);
    expect(Math.abs(share(orchard(winter(6))) - 0.5)).toBeLessThan(0.05);
    expect(share(orchard(winter(6), 0))).toBe(0);
  });

  it('comes once', () => { expect(share({ ...orchard(winter(6)), seen: ['cabbage'] })).toBe(0); });
});

/** Answers the event from many dice, and gathers what each outcome left behind. */
function answered(id: EventId, choice: number, ready: () => GameState): Map<string, { state: GameState; before: GameState; times: number }> {
  const seen = new Map<string, { state: GameState; before: GameState; times: number }>();
  for (let rng = 0; rng < 1_000; rng += 1) {
    const state = ready();
    state.rng = rng;
    begin(state, id);
    const before = JSON.parse(JSON.stringify(state)) as GameState, outcome = answer(state, choice), found = seen.get(outcome);
    if (found === undefined) seen.set(outcome, { state, before, times: 1 }); else found.times += 1;
  }
  return seen;
}
const hurt = ({ blocks }: GameState): number[] => blocks.filter((block) => block.hurt > 0).map(({ id }) => id);

describe('what comes of the pigs', () => {
  const open = (): GameState => orchard(autumn(4)), fenced = (): GameState => ({ ...orchard(autumn(4)), fence: true });
  const only = (outcomes: ReturnType<typeof answered>, name: string): { state: GameState; before: GameState } => {
    expect([...outcomes.keys()]).toEqual([name]);
    const found = outcomes.get(name);
    if (found === undefined) throw new Error(name);
    return found;
  };

  it('a fence in a hurry costs $6,000 and keeps them out', () => {
    const { state, before } = only(answered('pigs', 0, open), 'fenced');
    expect([state.fence, before.cash - state.cash, before.labour - state.labour, hurt(state)]).toEqual([true, 6_000, 0, []]);
  });

  it('walking a fence that stands takes one labour and no money', () => {
    const { state, before } = only(answered('pigs', 0, fenced), 'walked');
    expect([before.cash - state.cash, before.labour - state.labour, hurt(state)]).toEqual([0, 1, []]);
  });

  it('standing guard takes two labour, and now and then three blocks are turned over', () => {
    const outcomes = answered('pigs', 1, open);
    expect([...outcomes.keys()].sort()).toEqual(['guarded', 'guardedSome']);
    for (const { state, before } of outcomes.values()) expect(before.labour - state.labour).toBe(2);
    expect(hurt(outcomes.get('guarded')?.state ?? open())).toEqual([]);
    // The three with the most on their roots.
    expect(hurt(outcomes.get('guardedSome')?.state ?? open())).toEqual([0, 1, 2]);
    expect(outcomes.get('guardedSome')?.times).toBeLessThan(outcomes.get('guarded')?.times ?? 0);
  });

  it('hope behind a fence mostly holds, and otherwise costs three blocks', () => {
    const outcomes = answered('pigs', 2, fenced);
    expect([...outcomes.keys()].sort()).toEqual(['gap', 'held']);
    expect(hurt(outcomes.get('held')?.state ?? fenced())).toEqual([]);
    expect(hurt(outcomes.get('gap')?.state ?? fenced())).toEqual([0, 1, 2]);
    expect(outcomes.get('gap')?.times).toBeLessThan(outcomes.get('held')?.times ?? 0);
  });

  it('hope without one costs nine blocks, and nothing else', () => {
    const { state, before } = only(answered('pigs', 2, open), 'eaten');
    expect(hurt(state)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect([state.cash, state.labour]).toEqual([before.cash, before.labour]);
    expect(state.blocks[0]?.notes.map(({ kind }) => kind)).toEqual(['pigs']);
  });

  it('cannot be fenced without $6,000, nor guarded with one labour, but can always be left to hope', () => {
    const state = open();
    Object.assign(state, { cash: 5_999, labour: 1 });
    expect([0, 1, 2, 3].map((choice) => canChoose(state, 'pigs', choice))).toEqual([false, false, true, false]);
  });
});

describe('what comes of cabbage day', () => {
  const ready = (): GameState => orchard(winter(6));

  it('waiting takes one labour, and bribing the cook $150', () => {
    for (const [choice, name, labour, cash] of [[0, 'waited', 1, 0], [1, 'bribed', 0, 150]] as const) {
      const outcomes = answered('cabbage', choice, ready), found = outcomes.get(name);
      expect([...outcomes.keys()]).toEqual([name]);
      expect([(found?.before.labour ?? 0) - (found?.state.labour ?? 0), (found?.before.cash ?? 0) - (found?.state.cash ?? 0), found?.state.luck]).toEqual([labour, cash, 1]);
    }
  });

  it('Ferris is right about 35% of the time, and finds more when he is and much less when not', () => {
    const outcomes = answered('cabbage', 2, ready);
    expect([...outcomes.keys()].sort()).toEqual(['ferrisRight', 'ferrisWrong']);
    expect(Math.abs((outcomes.get('ferrisRight')?.times ?? 0) / 1_000 - 0.35)).toBeLessThan(0.05);
    // What is told and what is found have to agree on every throw, not only the first.
    for (let rng = 0; rng < 1_000; rng += 1) {
      const state = ready();
      state.rng = rng;
      begin(state, 'cabbage');
      if (answer(state, 2) === 'ferrisRight') expect(state.luck, `rng ${rng}`).toBeGreaterThan(1); else expect(state.luck, `rng ${rng}`).toBeLessThan(0.9);
    }
  });
});

describe('Ferris’s luck', () => {
  it.each([0.7, 1.1])('at %f brings that share of the usual harvest from the same morning', (luck) => {
    const picked = (share: number): number => {
      const state = Object.assign(orchard(winter(10)), { luck: share });
      for (let block = 0; block < 5; block += 1) { apply(state, { type: 'harvest', way: 'hire', block }); apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } }); }
      return state.crop?.black ?? 0;
    };
    // The basket is weighed to the nearest ten grams, five times.
    expect(picked(luck) / picked(1)).toBeCloseTo(luck, 2);
  });

  it('lasts for the season of cabbage day and no longer', () => {
    const state = orchard(winter(6));
    begin(state, 'cabbage');
    apply(state, { type: 'answer', choice: 2 });
    apply(state, { type: 'guess', label: 'tall' });
    apply(state, { type: 'goOn' });
    expect(state.luck).not.toBe(1);
    apply(state, { type: 'end' });
    state.cards = ['honey'];
    apply(state, { type: 'card', pick: 0 });
    expect([state.season, state.luck]).toEqual([winter(6) + 1, 1]);
  });
});

describe('the wrong truffle', () => {
  /** Winter truffle on the first two blocks, much of it on the first and a little on the second, and some in the basket. */
  const ready = (): GameState => {
    const state = orchard(winter(5));
    [50, 15].forEach((rival, id) => { Object.assign(state.blocks[id] ?? {}, { rival }); });
    return Object.assign(state, { crop: { black: 4, small: 0, over: 0, unripe: 0, rival: 2, quality: 1, way: 'hire' as const } });
  };
  const after = (choice: number, rng = 1): GameState => {
    const state = ready();
    state.rng = rng;
    begin(state, 'wrong');
    apply(state, { type: 'answer', choice });
    return state;
  };

  // 1.14 and 2.01 make 3.1499999999999995, which is paid as less than the 3.15 kg that the screen shows.
  it('leaves a weight to the gram in the basket where it is passed off', () => {
    let passed = 0;
    for (let rng = 1; rng <= 20; rng += 1) {
      const state = ready(); state.rng = rng;
      Object.assign(state.crop ?? {}, { black: 1.14, rival: 2.01 });
      begin(state, 'wrong'); apply(state, { type: 'answer', choice: 2 });
      if (state.event?.outcome !== 'caught') { passed += 1; expect(state.crop?.black).toBe(3.15); }
    }
    expect(passed).toBeGreaterThan(0);
  });

  it('is found out at the harvest that brings up enough of it, once', () => {
    const state = orchard(winter(7));
    for (const block of state.blocks) block.rival = 60;
    apply(state, { type: 'harvest', way: 'hire', block: 0 });
    apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } });
    expect([state.phase, state.event?.id, state.seen.at(-1), state.seen.filter((id) => id === 'wrong').length]).toEqual(['event', 'wrong', 'wrong', 1]);
  });

  /** The morning of a winter in which every block has plenty of it. */
  const morning = (state: GameState): void => {
    apply(state, { type: 'harvest', way: 'hire', block: 0 });
    apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } });
  };
  const heard = (state: GameState): void => {
    apply(state, { type: 'answer', choice: 0 });
    apply(state, { type: 'guess', label: 'true' });
    apply(state, { type: 'goOn' });
  };
  const riddled = (): GameState => {
    const state = orchard(winter(7));
    for (const block of state.blocks) block.rival = 60;
    morning(state);
    return state;
  };

  it('leads back to the work, with the crop still to be sold', () => {
    const state = riddled(), crop = { ...state.crop };
    heard(state);
    expect([state.phase, state.event, state.crop]).toEqual(['work', null, crop]);
  });

  it('comes once, whatever the next harvest brings up', () => {
    const state = riddled();
    heard(state);
    apply(state, { type: 'sell' });
    Object.assign(state, { season: winter(8), hunted: [], sold: false, labour: 5 });
    state.years.push({ year: 8, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
    morning(state);
    expect(state.crop?.rival).toBeGreaterThan(0.12);
    expect([state.phase, state.event]).toEqual(['work', null]);
  });

  it('sold as what it is does the name good', () => {
    const state = after(0);
    expect([state.event?.outcome, state.reputation, state.crop?.black, state.crop?.rival, state.blocks[0]?.tree]).toEqual(['honest', 4, 4, 2, 'hazel']);
  });

  it('pulling out clears the worst blocks and does the name good', () => {
    const state = after(1);
    expect([state.event?.outcome, state.reputation, state.blocks[0]?.tree, state.blocks[1]?.tree]).toEqual(['pulled', 4, null, 'hazel']);
  });

  it('passed off goes with the black truffle unless it is found out, and then earns nothing', () => {
    const runs = Array.from({ length: 1_000 }, (_, rng) => ({ state: after(2, rng), cash: ready().cash }));
    for (const [rng, { state }] of runs.entries()) expect([state.crop?.black, state.crop?.rival], `rng ${rng}`).toEqual([state.event?.outcome === 'caught' ? 4 : 6, 0]);
    const caught = runs.filter(({ state }) => state.event?.outcome === 'caught');
    expect(Math.abs(caught.length / 1_000 - 0.5)).toBeLessThan(0.05);
    for (const { state, cash } of runs) expect([state.event?.outcome, state.reputation, cash - state.cash]).toEqual(state.event?.outcome === 'caught' ? ['caught', 0, 1_500] : ['away', 3, 0]);
  });
});

describe('True or Truffle?', () => {
  const told = (id: EventId, label: 'true' | 'inspired' | 'tall', reputation = 3): number => {
    const state = orchard(autumn(4));
    begin(state, id);
    state.reputation = reputation;
    apply(state, { type: 'answer', choice: 2 });
    const before = state.reputation;
    apply(state, { type: 'guess', label });
    return state.reputation - before;
  };

  it('each has the label that its source allows', () => {
    expect(LABELS).toEqual({
      pigs: 'true', wrong: 'inspired', cabbage: 'tall', neighbour: 'inspired', weeks: 'true', gaveUp: 'true', load: 'tall', tin: 'tall', roots: 'tall', chef: 'tall', gaston: 'tall',
      gale: 'inspired', slip: 'inspired', survey: 'inspired', visitors: 'inspired', broker: 'inspired', promise: 'inspired', lunch: 'inspired', guests: 'inspired', wet: 'inspired', bottle: 'inspired',
      soft: 'inspired', labrador: 'true', ten: 'inspired', omelette: 'true', winter: 'inspired', fair: 'true', shiny: 'inspired',
    });
  });

  it('a right guess earns half a point, and a wrong one nothing', () => {
    expect([told('pigs', 'true'), told('pigs', 'tall'), told('cabbage', 'tall'), told('pigs', 'true', 9.8)].map((n) => Math.round(n * 10) / 10)).toEqual([0.5, 0, 0.5, 0.2]);
  });
});
