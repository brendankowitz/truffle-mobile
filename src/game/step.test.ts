import { describe, expect, it } from 'vitest';
import { newDog } from './cards';
import { BLOCKS, COMPANIONS, type JobId, type Stock, type Tree } from './content';
import { expectedPh, readPh } from './ground';
import { kiloPrice } from './price';
import { quietGame as newGame } from './quiet.testkit';
import type { Block, Crop, GameState, Way } from './state';
import { isRun } from './saved';
import { apply, type Command } from './step';

/** A state that each of the commands below would change, were its number a real one. */
function ready(phase: 'work' | 'hunt'): GameState {
  const state = newGame(3);
  Object.assign(state, { season: 31, late: 0, phase, dog: newDog() });
  state.years = Array.from({ length: 8 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80, room: 90 });
  if (phase === 'hunt') Object.assign(state, { start: 0, hunted: [0] });
  if (phase === 'hunt') state.crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' };
  return state;
}
const unchanged = (phase: 'work' | 'hunt', command: Command): void => {
  const state = ready(phase), before: unknown = JSON.parse(JSON.stringify(state));
  apply(state, command);
  expect(state).toEqual(before);
};

describe('a command with a number that is not one', () => {
  it.each(['borrow', 'repay'] as const)('cannot %s', (type) => { unchanged('work', { type, amount: NaN }); });

  it.each([NaN, Infinity, -Infinity])('cannot give a lesson that went %s', (well) => { unchanged('work', { type: 'train', well }); });

  it.each([NaN, Infinity, 2.5, -1, BLOCKS])('cannot search block %s', (block) => { unchanged('work', { type: 'harvest', way: 'hire', block }); });

  const bad = (['found', 'of', 'quality'] as const).flatMap((field) => [NaN, Infinity, -1].map((value) => [field, value] as const));
  it.each(bad)('cannot end a morning with %s of %s', (field, value) => { unchanged('hunt', { type: 'hunted', result: { found: 3, of: 5, quality: 1, [field]: value } }); });

  it('can still borrow or repay as much as possible', () => {
    const state = ready('work'), { loan } = state;
    apply(state, { type: 'repay', amount: Infinity });
    expect(state.loan).toBe(0);
    apply(state, { type: 'borrow', amount: Infinity });
    expect(Number.isFinite(state.loan) && state.loan > 0 && state.loan !== loan).toBe(true);
  });

  it.each([0, BLOCKS - 1])('can still search block %i', (block) => {
    const state = ready('work');
    apply(state, { type: 'harvest', way: 'hire', block });
    expect([state.phase, state.start, state.hunted]).toEqual(['hunt', block, [block]]);
  });
});

const EVERY = Array.from({ length: BLOCKS }, (_, id) => id);
const at = (state: GameState, id: number): Block => {
  const block = state.blocks[id];
  if (block === undefined) throw new Error(`no block ${id}`);
  return block;
};
const job = (state: GameState, name: JobId, blocks: readonly number[] = [0], more: { tree?: Tree; stock?: Stock } = {}): void => { apply(state, { type: 'job', job: name, blocks, ...more }); };
/** Ends the season and takes a card that touches no money and no ground. */
const pass = (state: GameState): void => { apply(state, { type: 'end' }); state.cards = ['sleep']; apply(state, { type: 'card', pick: 0 }); };
const sown = (state: GameState, ...ids: number[]): void => { for (const id of ids) Object.assign(at(state, id), { tree: 'hazel', stock: 'certified', planted: 0, ph: 7.9, roots: 70, room: 90 }); };
/** What a command cost, in labour and in dollars. */
const spent = (state: GameState, act: () => void): [number, number] => { const { labour, cash } = state; act(); return [labour - state.labour, cash - state.cash]; };

describe('heavy lime', () => {
  it('goes on five blocks a labour at $65 each, and adds 0.6', () => {
    const state = newGame(1), before = at(state, 0).ph;
    expect(spent(state, () => { job(state, 'lime', EVERY); })).toEqual([4, 1_300]);
    expect(at(state, 0).ph - before).toBeCloseTo(0.6, 10);
  });

  it('is three dressings, a season apart', () => {
    const state = newGame(1), before = at(state, 0).ph;
    for (let dose = 0; dose < 3; dose += 1) {
      job(state, 'lime');
      expect(spent(state, () => { job(state, 'lime'); }), 'twice in a season').toEqual([0, 0]);
      pass(state);
    }
    expect(spent(state, () => { job(state, 'lime'); }), 'a fourth').toEqual([0, 0]);
    // Rain has washed 0.013 out at the end of each of the three seasons.
    expect(at(state, 0).ph - before).toBeCloseTo(1.8 - 0.039, 10);
  });

  it('cannot go on once the block is planted', () => {
    const state = newGame(1);
    sown(state, 0);
    expect(spent(state, () => { job(state, 'lime'); })).toEqual([0, 0]);
  });

  it('is half price with Trevor’s truck, and so is a top-up', () => {
    const state = newGame(1);
    sown(state, 10);
    state.perks.limeHalf = true;
    expect(spent(state, () => { job(state, 'lime', [0, 1]); })[1]).toBe(65);
    expect(spent(state, () => { job(state, 'top', [10]); })[1]).toBe(13);
  });
});

describe('a top-up', () => {
  it('goes on ten planted blocks a labour at $25 each, and adds 0.3', () => {
    const state = newGame(1);
    sown(state, ...EVERY);
    expect(spent(state, () => { job(state, 'top', EVERY); })).toEqual([2, 500]);
    expect(at(state, 0).ph).toBeCloseTo(8.2, 10);
  });

  it('is twice a year, and again the next spring', () => {
    const state = newGame(1), done = (): number => spent(state, () => { job(state, 'top'); })[1];
    sown(state, 0);
    expect(done()).toBe(25);
    expect(done(), 'twice in a season').toBe(0);
    pass(state);
    expect(done()).toBe(25);
    pass(state);
    expect(done(), 'a third in the year').toBe(0);
    pass(state);
    pass(state);
    expect(done(), 'next spring').toBe(25);
  });
});

describe('the pH that the player can go by', () => {
  const planted = (ph: number): { state: GameState; block: Block } => { const state = newGame(1); sown(state, 0); const block = at(state, 0); block.ph = ph; return { state, block }; };
  it('is the last test and the lime since, until the next test', () => {
    const { state, block } = planted(7.12), says = (): unknown => [block.known.ph?.added, expectedPh(block, state.season)];
    job(state, 'top');
    expect([block.known.ph, expectedPh(block, state.season)], 'nobody has tested').toEqual([null, null]);
    block.ph = 7.12; pass(state); job(state, 'soil');
    expect(says()).toEqual([0, 7.1]);
    job(state, 'top');
    expect(says()).toEqual([0.3, 7.4]);
    for (let season = 0; season < 3; season += 1) { pass(state); job(state, 'top'); }
    // The third of these is the first of a new year, and the one before it was one too many.
    expect(says()).toEqual([0.6, 7.7]);
    job(state, 'soil');
    expect(says()).toEqual([0, readPh(block.ph)]);
  });
  it('keeps to the ground through six years of too much lime, for which the cap is taken each time', () => {
    const { state, block } = planted(7.5);
    job(state, 'soil');
    for (let season = 0; season < 24; season += 1) {
      job(state, 'top');
      expect(expectedPh(block, state.season), `season ${season}`).toBe(readPh(Math.round(block.ph * 1_000) / 1_000));
      pass(state);
    }
    expect(block.topped).toBe(0);
    expect(block.ph).toBeGreaterThan(8.5);
  });
  it('counts each dressing before the trees', () => {
    const state = newGame(1), block = at(state, 0);
    block.ph = 6;
    job(state, 'soil');
    for (const ph of [6.6, 7.2, 7.8]) { job(state, 'lime'); expect(expectedPh(block, state.season)).toBe(ph); pass(state); }
  });
  it.each([[8.5, 8.6], [8.6, 8.6], [8.9, 8.9]])('goes from %f no higher than a top-up does, to %f', (ph, most) => {
    const { state, block } = planted(ph);
    job(state, 'soil'); job(state, 'top');
    expect(expectedPh(block, state.season)).toBe(most);
  });
  it.each([[7.2, [7.5, 7.4, 7.4, 7.4]], [7.3, [7.6, 7.6, 7.6, 7.6, 7.5, 7.5, 7.5, 7.5, 7.4]], [8.1, [8.4, 8.4, 8.4, 8.4, 8.4, 8.4, 8.4, 8.4, 8.3]]] as const)('counts the rain once lime was put on: read as %f and topped up', (read, seasons) => {
    const { state, block } = planted(read);
    job(state, 'soil'); job(state, 'top');
    expect(seasons.map((_, i) => expectedPh(block, state.season + i))).toEqual(seasons);
  });
  it.each([7.4, 7.5, 7.6, 8.3])('stays at the last test, %f, while nothing was added', (read) => {
    const { state, block } = planted(read);
    job(state, 'soil');
    for (let i = 0; i < 12; i += 1) expect(expectedPh(block, state.season + i)).toBe(read);
  });
  it.each([['lime', 6, 6.6], ['top', 7.2, 7.5], ['top', 8.5, 8.6]] as const)('takes no rain off for the seasons before the first lime, as the ground loses nothing then: %s at %f', (first, ph, then) => {
    const { state, block } = planted(ph);
    if (first === 'lime') job(state, 'clear');
    expect(block.doses).toBe(0);
    job(state, 'soil');
    for (let season = 0; season < 12; season += 1) pass(state);
    job(state, first);
    expect(expectedPh(block, state.season)).toBe(then);
    for (let season = 0; season < 12; season += 1) { expect(expectedPh(block, state.season), `${season} later`).toBe(readPh(Math.round(block.ph * 1_000) / 1_000)); pass(state); }
  });
  it('has no cap for a full dressing, as the ground has none', () => {
    const { state, block } = planted(8.6);
    job(state, 'soil'); job(state, 'clear');
    expect([block.tree, block.known.ph?.value]).toEqual([null, 8.6]);
    job(state, 'lime');
    expect([expectedPh(block, state.season), readPh(Math.round(block.ph * 1_000) / 1_000)]).toEqual([9.2, 9.2]);
  });
  it('does not move with what the player cannot see', () => {
    const { state, block } = planted(7.2);
    job(state, 'soil'); job(state, 'top');
    block.ph = 6.1;
    expect(expectedPh(block, state.season)).toBe(7.5);
  });
});

describe('the cap on lime', () => {
  const orchard = (ph: number): GameState => {
    const state = newGame(1);
    sown(state, 0);
    at(state, 0).ph = ph;
    return state;
  };

  it('is where many top-ups end', () => {
    const state = orchard(7.9);
    for (let season = 0; season < 8; season += 1) {
      job(state, 'top');
      expect(at(state, 0).ph).toBeLessThanOrEqual(8.6);
      pass(state);
    }
    at(state, 0).topped = 0;
    job(state, 'top');
    expect(at(state, 0).ph).toBe(8.6);
  });

  it('is where a top-up from just below lands', () => {
    const state = orchard(8.5);
    job(state, 'top');
    expect(at(state, 0).ph).toBe(8.6);
  });

  it.each([8.6, 8.9])('leaves a block at %f where it is, and is paid for all the same', (ph) => {
    const state = orchard(ph);
    expect(spent(state, () => { job(state, 'top'); })).toEqual([1, 25]);
    expect([at(state, 0).ph, at(state, 0).topped, at(state, 0).limed]).toEqual([ph, 1, true]);
  });
});

describe('planting', () => {
  it.each([['certified', 28_000, 4], ['bargain', 12_000, 4]] as const)('the whole hectare in %s trees costs $%i and %i labour', (stock, cash, labour) => {
    const state = newGame(1);
    expect(spent(state, () => { job(state, 'plant', EVERY, { stock }); })).toEqual([labour, cash]);
    expect(state.blocks.every((block) => block.tree === 'hazel' && block.stock === stock && block.planted === 0)).toBe(true);
  });

  it('does three blocks a labour when you roll your own spores', () => {
    const state = newGame(1);
    expect(spent(state, () => { job(state, 'plant', [0, 1, 2, 3], { stock: 'diy', tree: 'oak' }); })).toEqual([2, 4 * 20 * 14]);
  });

  it('is 15% off after the nursery’s open day', () => {
    const state = newGame(1);
    state.perks.treesOff = true;
    expect(spent(state, () => { job(state, 'plant', [0]); })[1]).toBe(1_190);
  });

  it('cannot be done in summer', () => {
    const state = newGame(1);
    pass(state);
    expect(spent(state, () => { job(state, 'plant'); })).toEqual([0, 0]);
    expect(at(state, 0).tree).toBeNull();
  });

  it.each([['certified', 60, 80, 0.03], ['bargain', 0, 70, 0.25], ['diy', 20, 50, 0.15]] as const)('gives %s trees roots of %i to %i, and winter truffle to a share of %f', (stock, lo, hi, share) => {
    const roots: number[] = [];
    let rivals = 0;
    for (let seed = 0; seed < 200; seed += 1) {
      const state = newGame(seed), ids = stock === 'diy' ? EVERY.slice(0, 15) : EVERY;
      job(state, 'plant', ids, { stock });
      for (const id of ids) { roots.push(at(state, id).roots); if (at(state, id).rival > 0) rivals += 1; }
    }
    expect(Math.min(...roots)).toBeGreaterThanOrEqual(lo);
    expect(Math.max(...roots)).toBeLessThanOrEqual(hi);
    // The whole of the range is used, not a corner of it.
    expect(Math.max(...roots) - Math.min(...roots)).toBeGreaterThan(0.95 * (hi - lo));
    expect(Math.abs(rivals / roots.length - share)).toBeLessThan(0.025);
  });

  it('starts the block’s story afresh', () => {
    const state = newGame(1), block = at(state, 0);
    block.hurt = 0.5; block.brule = true; block.notes = [{ at: 0, kind: 'pigs', value: 1 }];
    block.known.roots = { lo: 1, hi: 2, at: 0 }; block.known.rival = { lo: 1, hi: 2, at: 0 }; block.known.mating = { value: 70, at: 0 };
    job(state, 'plant');
    expect([block.hurt, block.brule, block.known.roots, block.known.rival, block.known.mating]).toEqual([0, false, null, null, null]);
    expect(block.notes.map(({ kind }) => kind)).not.toContain('pigs');
    expect(block.notes.map(({ kind }) => kind)).toContain('planted');
  });
});

describe('clearing', () => {
  it('takes out five blocks a labour at $50 each, and what was known of their roots', () => {
    const state = newGame(1);
    sown(state, ...EVERY);
    at(state, 0).known.roots = { lo: 60, hi: 80, at: 0 };
    expect(spent(state, () => { job(state, 'clear', [0, 1, 2, 3, 4, 5]); })).toEqual([2, 300]);
    expect([at(state, 0).tree, at(state, 0).stock, at(state, 0).planted, at(state, 0).roots, at(state, 0).known.roots]).toEqual([null, null, null, 0, null]);
  });
});

describe('a soil test', () => {
  it('says the pH and the water, ten blocks a labour at $25 each, once a season', () => {
    const state = newGame(1);
    Object.assign(at(state, 0), { ph: 6.43, water: 57.6 });
    expect(spent(state, () => { job(state, 'soil', EVERY); })).toEqual([2, 500]);
    expect(at(state, 0).known.ph).toEqual({ value: 6.4, at: 0, added: 0 });
    expect(at(state, 0).known.water).toEqual({ value: 58, at: 0 });
    expect(spent(state, () => { job(state, 'soil'); })).toEqual([0, 0]);
  });
});

describe('a root test', () => {
  const tested = (seed: number): { state: GameState; block: Block } => {
    const state = newGame(seed), block = at(state, 0);
    Object.assign(block, { tree: 'hazel', stock: 'bargain', planted: 0, roots: 45.5, room: 80, rival: 31.5, mating: 72.4 });
    return { state, block };
  };

  it('costs $90 a block', () => {
    const { state } = tested(1);
    expect(spent(state, () => { job(state, 'roots'); })).toEqual([1, 90]);
  });

  it('gives a span that holds the truth, and a narrower one when asked again', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const { state, block } = tested(seed), width: number[] = [];
      for (let time = 0; time < 2; time += 1) {
        job(state, 'roots');
        const { roots, rival, mating } = block.known;
        for (const [range, truth] of [[roots, block.roots], [rival, block.rival]] as const) {
          expect(range?.lo, `seed ${seed}`).toBeLessThanOrEqual(truth);
          expect(range?.hi, `seed ${seed}`).toBeGreaterThanOrEqual(truth);
          // Never a single number.
          expect((range?.hi ?? 0) - (range?.lo ?? 0), `seed ${seed}`).toBeGreaterThan(5);
        }
        expect(mating?.value).toBe(72);
        width.push((roots?.hi ?? 0) - (roots?.lo ?? 0));
        pass(state);
      }
      expect(width[1], `seed ${seed}`).toBeLessThan(width[0] ?? 0);
    }
  });

  it('says for certain that there is no winter truffle', () => {
    const { state, block } = tested(1);
    block.rival = 0;
    job(state, 'roots');
    expect(block.known.rival).toEqual({ lo: 0, hi: 0, at: 0 });
  });
});

describe('spore traps', () => {
  const trapped = (mating: number, seen = mating): { state: GameState; block: Block; cash: number } => {
    const state = newGame(1), block = at(state, 0);
    sown(state, 0);
    block.mating = mating; block.known.mating = { value: seen, at: 0 };
    return { state, block, cash: spent(state, () => { job(state, 'traps'); })[1] };
  };

  it.each([[80, 70], [20, 30], [57, 50]])('nudge a balance of %i to %i, for forty dollars', (from, to) => {
    const { block, cash } = trapped(from);
    expect([block.mating, block.known.mating?.value, cash]).toEqual([to, to, 40]);
  });

  it('are not laid where the balance looks even, or has never been tested', () => {
    expect(trapped(54).cash).toBe(0);
    const state = newGame(1);
    sown(state, 0);
    at(state, 0).mating = 90;
    expect(spent(state, () => { job(state, 'traps'); })).toEqual([0, 0]);
  });
});

describe('tending', () => {
  it('costs labour only, once a year', () => {
    const state = newGame(1);
    sown(state, 0, 1);
    expect(spent(state, () => { job(state, 'tend', [0, 1]); })).toEqual([1, 0]);
    pass(state);
    expect(spent(state, () => { job(state, 'tend'); })).toEqual([0, 0]);
    pass(state); pass(state); pass(state);
    expect(spent(state, () => { job(state, 'tend'); })).toEqual([1, 0]);
  });
});

describe('a job', () => {
  it('counts a block once however often it is named', () => {
    const state = newGame(1);
    expect(spent(state, () => { job(state, 'soil', [0, 0, 0]); })).toEqual([1, 25]);
  });

  it('is not begun without the labour or the money for the whole of it', () => {
    const state = newGame(1);
    state.labour = 3;
    expect(spent(state, () => { job(state, 'lime', EVERY); })).toEqual([0, 0]);
    state.cash = 64;
    expect(spent(state, () => { job(state, 'lime'); })).toEqual([0, 0]);
  });
});

describe('buying', () => {
  it.each([['fence', 6_000, 1], ['water', 5_000, 1], ['puppy', 2_500, 0]] as const)('a %s costs $%i and %i labour, and only once', (what, cash, labour) => {
    const state = newGame(1), buy = (): void => { apply(state, { type: 'buy', what }); };
    expect(spent(state, buy)).toEqual([labour, cash]);
    expect([state.fence, state.irrigation, state.dog !== null]).toEqual([what === 'fence', what === 'water', what === 'puppy']);
    expect(spent(state, buy)).toEqual([0, 0]);
  });

  it.each([['mudge', 'Mudge'], ['dachshund', 'Waldi'], ['cavalier', 'Duchess'], ['beagle', 'Waffles'], ['piglet', 'Piglet']] as const)('a %s costs what any other does, and is called %s in the ledger', (who, line) => {
    const state = newGame(1);
    expect(spent(state, () => { apply(state, { type: 'buy', what: 'puppy', who }); })).toEqual([0, 2_500]);
    expect([state.dog?.name, state.news]).toEqual([who, [{ what: `${line} comes home`, amount: -2_500 }]]);
    // One a run, whichever is asked for next.
    for (const other of COMPANIONS) expect(spent(state, () => { apply(state, { type: 'buy', what: 'puppy', who: other }); })).toEqual([0, 0]);
    expect(state.dog?.name).toBe(who);
  });

  it('takes the name that the player gives, then and later, for nothing', () => {
    const state = newGame(1); apply(state, { type: 'buy', what: 'puppy', who: 'beagle', called: ' Señor  Truffleworth ' }); expect([state.dog?.called, state.news]).toEqual(['Señor Truf', [{ what: 'Señor Truf comes home', amount: -2_500 }]]);
    const { cash, labour } = state; for (const [wanted, called] of [['Жук', 'Жук'], ['犬', '犬'], ['   ', 'Waffles'], ['', 'Waffles'], ['\u200D', 'Waffles'], ['a\nb', 'a b'], ['\u202Erex', 'rex'], ['👑'.repeat(12), '👑'.repeat(10)], ['ten chars x', 'ten chars']] as const) { apply(state, { type: 'rename', called: wanted }); expect(state.dog?.called).toBe(called); expect(isRun(state)).toBe(true); }
    expect([state.cash, state.labour]).toEqual([cash, labour]); apply(state, { type: 'rename', called: 7 as unknown as string }); expect(state.dog?.called).toBe('Waffles');
    for (const called of ['', ' Rex', 'Rex\n', 'eleven char', 7]) expect(isRun({ ...state, dog: { ...state.dog, called } }), String(called)).toBe(false);
    const alone = newGame(1); apply(alone, { type: 'rename', called: 'Rex' }); expect(alone.dog).toBeNull();
  });
  it('brings Mudge when nobody is named', () => {
    const [unsaid, said] = [{}, { who: 'mudge' }].map((who) => { const state = newGame(1); apply(state, { type: 'buy', what: 'puppy', ...who } as Command); return state; });
    expect(unsaid?.dog?.name).toBe('mudge');
    expect(unsaid).toEqual(said);
  });

  it.each(['ferret', 'toString', '__proto__', 'hire', '', null, 0])('brings no companion called %j, and takes no money', (who) => {
    const state = newGame(1);
    apply(state, { type: 'buy', what: 'puppy', who } as unknown as Command);
    expect(state).toEqual(newGame(1));
  });

  it('takes no notice of a companion named with a fence or with water', () => {
    for (const what of ['fence', 'water'] as const) {
      const [plain, named] = [{}, { who: 'ferret' }].map((who) => { const state = newGame(1); apply(state, { type: 'buy', what, ...who } as Command); return state; });
      expect(named).toEqual(plain);
      expect(named).not.toEqual(newGame(1));
    }
  });
});

describe('other work', () => {
  const work = (state: GameState, what: 'offFarm' | 'tour'): [number, number] => spent(state, () => { apply(state, { type: 'work', what }); });

  it('in town pays $150, twice a season', () => {
    const state = newGame(1);
    expect([work(state, 'offFarm'), work(state, 'offFarm'), work(state, 'offFarm')]).toEqual([[1, -150], [1, -150], [0, 0]]);
    pass(state);
    expect(work(state, 'offFarm')).toEqual([1, -150]);
  });

  it('showing people round waits for the first truffle, and then pays by your good name, twice a season', () => {
    const state = newGame(1);
    expect(work(state, 'tour')).toEqual([0, 0]);
    state.firstTruffle = 0;
    // $80, and $28 for each point of a reputation of three.
    expect([work(state, 'tour'), work(state, 'tour'), work(state, 'tour')]).toEqual([[1, -164], [1, -164], [0, 0]]);
  });
});

describe('a lesson for the dog', () => {
  it('takes one labour, and cannot be had with none left', () => {
    const state = Object.assign(newGame(1), { dog: newDog(), labour: 1 });
    const train = (): number => spent(state, () => { apply(state, { type: 'train', well: 1 }); })[0];
    expect(train()).toBe(1);
    const taught = { ...state.dog };
    expect([train(), state.labour, state.dog]).toEqual([0, 0, taught]);
  });
});

describe('playing with the dog', () => {
  it('is once a season, and again in the next', () => {
    const state = Object.assign(newGame(1), { dog: newDog() });
    const play = (): number => spent(state, () => { apply(state, { type: 'work', what: 'play' }); })[0];
    expect([play(), play()]).toEqual([1, 0]);
    pass(state);
    expect(play()).toBe(1);
  });
});

describe('paying off the loan', () => {
  it('adds up what was repaid over the year', () => {
    const state = newGame(1);
    apply(state, { type: 'repay', amount: 1_000 });
    pass(state);
    apply(state, { type: 'repay', amount: 500 });
    expect(state.years.at(-1)?.repaid).toBe(1_500);
  });
});

describe('the ledger', () => {
  it('adds up what was borrowed over the year, and only what the bank gave', () => {
    const state = Object.assign(newGame(1), { loan: 0 });
    apply(state, { type: 'borrow', amount: 1_000 });
    pass(state);
    apply(state, { type: 'borrow', amount: 1_000_000 });
    expect(state.years.at(-1)?.borrowed).toBe(state.loan);
    expect(state.loan).toBeGreaterThan(1_000);
    const before = state.loan;
    apply(state, { type: 'borrow', amount: 500 });
    expect([state.loan, state.years.at(-1)?.borrowed]).toEqual([before, before]);
  });

  it('counts what goes back to Ferris as repaid', () => {
    const state = Object.assign(newGame(1), { owed: 9_000 });
    apply(state, { type: 'repayFerris' });
    expect(state.years.at(-1)?.repaid).toBe(9_000);
  });
});

describe('the box by the road', () => {
  /** An evening with the box on the table, beside a card that anybody may take. */
  const evening = (): GameState => { const state = Object.assign(newGame(1), { season: 5 }); apply(state, { type: 'end' }); state.cards = ['sleep', 'puppy']; return state; };
  const play = (more: object, pick = 1): GameState => { const state = evening(); apply(state, { type: 'card', pick, ...more }); return state; };

  it.each(COMPANIONS)('brings the %s for $800, and all else goes on as with Mudge, down to the luck', (who) => {
    const state = play({ who }), plain = play({});
    expect([state.dog, state.cash, state.phase, state.season]).toEqual([newDog(who), evening().cash - 800, 'work', 6]);
    expect({ ...state, dog: null }).toEqual({ ...plain, dog: null });
  });
  it('takes the name that the player gives, then and later, for nothing', () => {
    const state = newGame(1); apply(state, { type: 'buy', what: 'puppy', who: 'beagle', called: ' Señor  Truffleworth ' }); expect([state.dog?.called, state.news]).toEqual(['Señor Truf', [{ what: 'Señor Truf comes home', amount: -2_500 }]]);
    const { cash, labour } = state; for (const [wanted, called] of [['Жук', 'Жук'], ['犬', '犬'], ['   ', 'Waffles'], ['', 'Waffles'], ['\u200D', 'Waffles'], ['a\nb', 'a b'], ['\u202Erex', 'rex'], ['👑'.repeat(12), '👑'.repeat(10)], ['ten chars x', 'ten chars']] as const) { apply(state, { type: 'rename', called: wanted }); expect(state.dog?.called).toBe(called); expect(isRun(state)).toBe(true); }
    expect([state.cash, state.labour]).toEqual([cash, labour]); apply(state, { type: 'rename', called: 7 as unknown as string }); expect(state.dog?.called).toBe('Waffles');
    for (const called of ['', ' Rex', 'Rex\n', 'eleven char', 7]) expect(isRun({ ...state, dog: { ...state.dog, called } }), String(called)).toBe(false);
    const alone = newGame(1); apply(alone, { type: 'rename', called: 'Rex' }); expect(alone.dog).toBeNull();
  });
  it('brings Mudge when nobody is named', () => { expect(play({}).dog).toEqual(newDog('mudge')); });
  it.each(['ferret', 'toString', '__proto__', 'hire', '', null, 0])('stays on the table when there is no companion called %j', (who) => { expect(play({ who })).toEqual(evening()); });
  it('is the only card that asks who', () => {
    for (const who of ['ferret', 'piglet']) expect(play({ who }, 0)).toEqual(play({}, 0));
    expect(play({}, 0)).not.toEqual(evening());
  });
});

describe('Ferris’s hunch', () => {
  it('is the best block 35 times in a hundred, and by luck one time in twenty of the rest', () => {
    const autumnal = ready('work');
    Object.assign(autumnal, { season: 30, dog: null });
    // One block stands well above the others, and stays there through the autumn.
    for (const block of autumnal.blocks) block.roots = block.id === 7 ? 90 : 40;
    apply(autumnal, { type: 'end' });
    autumnal.cards = ['honey'];
    let right = 0;
    for (let rng = 0; rng < 4_000; rng += 1) {
      const state = { ...JSON.parse(JSON.stringify(autumnal)) as GameState, rng };
      apply(state, { type: 'card', pick: 0 });
      if (state.ferris === 7) right += 1;
    }
    expect(Math.abs(right / 4_000 - (0.35 + 0.65 / BLOCKS))).toBeLessThan(0.03);
  });
});

describe('the end of a season', () => {
  const ended = (more: Partial<GameState>): Record<string, number> => {
    const state = Object.assign(newGame(1), more);
    apply(state, { type: 'end' });
    return Object.fromEntries(state.news.map(({ what, amount }) => [what, amount]));
  };

  it('books upkeep, a quarter year’s interest and the hay', () => {
    // 7.5% of $30,000 for a quarter is $562.50.
    expect(ended({})).toEqual({ Upkeep: -700, Interest: -563, 'Hay off the headlands': 250 });
  });

  it('feeds the dog, and pumps in summer only', () => {
    expect(ended({ dog: newDog() })['Biscuits']).toBe(-40);
    expect(ended({ irrigation: true })['Pumping']).toBeUndefined();
    expect(ended({ irrigation: true, season: 1 })['Pumping']).toBe(-100);
  });

  it('pays $5,000 for the one great storm, and $500 for any other', () => {
    expect(ended({ sky: 'storm', storm: 0 })['Storm repairs']).toBe(-5_000);
    expect(ended({ sky: 'storm', storm: null })['Storm repairs']).toBe(-500);
    expect(ended({ sky: 'fair', storm: null })['Storm repairs']).toBeUndefined();
  });

  it('charges a contract that was never harvested, at 40% of the price', () => {
    const state = newGame(1);
    Object.assign(state, { season: 3, signed: 5, reputation: 3 });
    apply(state, { type: 'end' });
    expect(state.news.find(({ what }) => what === 'Short on the contract')?.amount).toBe(-2_000);
    expect([state.signed, state.reputation, state.tale.includes('barren'), state.tale.includes('unharvested')]).toEqual([0, 2, true, false]);
  });
});

describe('a winter’s truffle price', () => {
  it.each([['fair', 750, 1_250], ['dry', 975, 1_625]] as const)('after a %s summer lies between $%i and $%i a kilo', (summer, lo, hi) => {
    const prices = Array.from({ length: 300 }, (_, seed) => {
      const state = newGame(seed);
      Object.assign(state, { season: 1, sky: summer });
      pass(state); pass(state);
      return kiloPrice(state);
    });
    expect(Math.min(...prices)).toBeGreaterThanOrEqual(lo);
    expect(Math.max(...prices)).toBeLessThanOrEqual(hi);
    expect(Math.max(...prices) - Math.min(...prices)).toBeGreaterThan(0.95 * (hi - lo));
  });
});

/** A morning in one block, from setting out to coming home. */
const hunt = (state: GameState, block: number, way: Way = 'hire', result = { found: 5, of: 5, quality: 1 }): void => {
  apply(state, { type: 'harvest', way, block });
  if (state.phase === 'hunt') apply(state, { type: 'hunted', result });
};
const basket = ({ crop }: GameState): Crop => {
  if (crop === null) throw new Error('no crop');
  return crop;
};

describe('a harvest', () => {
  const picked = (way: Way, result = { found: 5, of: 5, quality: 1 }): GameState => { const state = ready('work'); hunt(state, 0, way, result); return state; };

  it.each([['hire', 150], ['mudge', 0], ['rake', 0]] as const)('takes one labour for one block with %s, and $%i', (way, cash) => {
    const state = ready('work');
    expect(spent(state, () => { hunt(state, 0, way); })).toEqual([1, cash]);
    expect(spent(state, () => { hunt(state, 1, way); })).toEqual([1, cash]);
    expect(state.hunted).toEqual([0, 1]);
  });

  it('is of that block alone', () => {
    const state = picked('rake');
    expect(state.blocks.filter(({ given, hurt, notes }) => given > 0 || hurt > 0 || notes.length > 0).map(({ id }) => id)).toEqual([0]);
  });

  it('is had from a block once a winter, and from bare ground never', () => {
    const state = picked('hire');
    expect(spent(state, () => { hunt(state, 0); })).toEqual([0, 0]);
    at(state, 1).tree = null;
    expect(spent(state, () => { hunt(state, 1); })).toEqual([0, 0]);
    pass(state);
    Object.assign(state, { season: 35 });
    state.years.push({ year: 8, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
    expect(spent(state, () => { hunt(state, 0); })).toEqual([1, 150]);
  });

  it('can be raked for nothing by somebody with less than nothing', () => {
    const state = Object.assign(ready('work'), { cash: -500 });
    hunt(state, 0, 'rake');
    expect([state.hunted, state.cash]).toEqual([[0], -500]);
  });

  it('by rake brings up unripe truffle, fetches less and tears roots', () => {
    const rake = picked('rake'), hire = picked('hire');
    expect(basket(rake).unripe).toBeGreaterThan(0);
    expect(basket(hire).unripe).toBe(0);
    expect(basket(rake).quality).toBeLessThan(basket(hire).quality);
    expect(basket(rake).black).toBeLessThan(basket(hire).black);
    expect(at(rake, 0).hurt).toBeGreaterThan(0);
    expect(at(hire, 0).hurt).toBe(0);
  });

  it('brings less for a morning that found less', () => {
    expect(basket(picked('hire', { found: 1, of: 5, quality: 1 })).black).toBeLessThan(basket(picked('hire')).black);
  });

  it('is graded by how the truffles were lifted', () => {
    expect(basket(picked('hire', { found: 5, of: 5, quality: 1.2 })).quality).toBeGreaterThan(basket(picked('hire', { found: 5, of: 5, quality: 0.45 })).quality);
  });

  it('writes the year’s weight and the first truffle in the ledger, and goes back to the work', () => {
    const state = picked('hire');
    expect(state.years.at(-1)?.kg).toBeCloseTo(basket(state).black + basket(state).over, 10);
    expect([state.bestKg, state.firstTruffle, state.phase]).toEqual([state.years.at(-1)?.kg, 31, 'work']);
  });
});

describe('what a block tells of its last hunt', () => {
  const lastOf = (state: GameState, id = 0): Block['last'] => state.blocks[id]?.last ?? null;
  it.each(['mudge', 'hire', 'rake'] as const)('is when it was, how, and what came home of it: %s', (way) => {
    const state = ready('work');
    expect(state.blocks.every(({ last }) => last === null)).toBe(true);
    let before = 0;
    for (const id of [0, 1]) {
      hunt(state, id, way);
      const { black, over } = basket(state), kg = Math.round((black + over - before) * 100) / 100;
      expect(kg).toBeGreaterThan(0);
      expect(lastOf(state, id)).toEqual({ at: state.season, kg, way });
      before = black + over;
    }
    // Nobody has been anywhere else, and what comes after leaves it as it is.
    expect(state.blocks.filter(({ last }) => last !== null).map(({ id }) => id)).toEqual([0, 1]);
    const was = lastOf(state);
    apply(state, { type: 'sell' });
    expect(lastOf(state)).toEqual(was);
  });
  it('comes only once somebody is back, also with nothing', () => {
    const state = ready('work'), block = state.blocks[0] as Block;
    block.roots = 0;
    apply(state, { type: 'harvest', way: 'hire', block: 0 });
    expect([state.phase, lastOf(state)]).toEqual(['hunt', null]);
    apply(state, { type: 'hunted', result: { found: 0, of: 1, quality: 0 } });
    expect(lastOf(state)).toEqual({ at: state.season, kg: 0, way: 'hire' });
  });
  it('makes way for the next winter’s, and goes with the trees once this one is over', () => {
    const state = ready('work');
    hunt(state, 0);
    state.season += 4; state.hunted = []; state.labour = 6; state.crop = null;
    hunt(state, 0, 'rake');
    expect(lastOf(state)).toMatchObject({ at: state.season, way: 'rake' });
    state.cash = 50_000; state.labour = 6; state.phase = 'work';
    apply(state, { type: 'job', job: 'clear', blocks: [0] });
    expect([state.blocks[0]?.tree, lastOf(state)]).toMatchObject([null, { at: state.season, way: 'rake' }]);
    apply(state, { type: 'job', job: 'plant', blocks: [0], tree: 'hazel', stock: 'certified' });
    expect([state.blocks[0]?.tree, lastOf(state)]).toMatchObject(['hazel', { at: state.season, way: 'rake' }]);
    apply(state, { type: 'end' }); apply(state, { type: 'card', pick: 0 }); expect([state.season % 4, state.blocks[0]?.tree, lastOf(state)]).toEqual([0, 'hazel', null]);
    const older = ready('work'); hunt(older, 0); older.season += 2; older.hunted = []; older.crop = null; older.labour = 6; older.phase = 'work'; apply(older, { type: 'job', job: 'clear', blocks: [0] }); expect([older.blocks[0]?.tree, lastOf(older)]).toEqual([null, null]);
  });
});

describe('the basket', () => {
  it('fills over the winter, and its black truffle is graded by the weight of each morning', () => {
    const mornings: readonly (readonly [Way, number, number])[] = [['hire', 1.2, 1.12], ['rake', 1, 0.85], ['hire', 0.45, 0.67]], state = ready('work');
    let black = 0, worth = 0;
    mornings.forEach(([way, quality, grade], block) => {
      const before = state.crop?.black ?? 0;
      hunt(state, block, way, { found: 5, of: 5, quality });
      const more = basket(state).black - before;
      expect(more).toBeGreaterThan(0);
      black += more; worth += more * grade;
    });
    expect(state.years.at(-1)?.kg).toBeCloseTo(basket(state).black + basket(state).over, 10);
    expect(basket(state).quality).toBeCloseTo(worth / black, 10);
  });

  it('is not made worse by a morning that brought nothing', () => {
    const state = ready('work');
    hunt(state, 0, 'hire', { found: 5, of: 5, quality: 1.2 });
    const before = { ...basket(state) };
    at(state, 1).roots = 0;
    hunt(state, 1, 'hire', { found: 0, of: 1, quality: 0.45 });
    expect(state.crop).toEqual(before);
  });

  it('counts for the year only what was dug, though winter truffle was passed off as black', () => {
    const state = ready('work');
    at(state, 0).rival = 40;
    hunt(state, 0);
    const kg = state.years.at(-1)?.kg ?? NaN;
    // The dice of the first of these are kind.
    for (let rng = 0; basket(state).rival > 0 || state.event?.outcome === 'caught'; rng += 1) { Object.assign(state, { rng, phase: 'event', event: { id: 'wrong', step: 'ask', choice: -1, outcome: '', right: false } }); apply(state, { type: 'answer', choice: 2 }); }
    apply(state, { type: 'guess', label: 'true' }); apply(state, { type: 'goOn' });
    const before = basket(state).black + basket(state).over;
    expect(before).toBeGreaterThan(kg);
    hunt(state, 1);
    expect((state.years.at(-1)?.kg ?? NaN) - kg).toBeCloseTo(basket(state).black + basket(state).over - before, 10);
  });

  it('is sold once, and nobody goes looking after that', () => {
    const state = ready('work');
    hunt(state, 0);
    const { cash } = state;
    apply(state, { type: 'sell' });
    expect([state.crop, state.sold, state.phase, state.cash > cash]).toEqual([null, true, 'work', true]);
    const before = JSON.parse(JSON.stringify(state)) as GameState;
    hunt(state, 1); apply(state, { type: 'sell' });
    expect(state).toEqual(before);
  });

  it('that is not sold goes to market with the end of the season, for the same money and against the same promise', () => {
    const [sold, left] = [true, false].map((first) => { const state = Object.assign(ready('work'), { signed: 5 }); hunt(state, 0); if (first) apply(state, { type: 'sell' }); apply(state, { type: 'end' }); return state; });
    expect(left?.crop).toBeNull();
    expect(left).toEqual(sold);
    expect(left?.tale).not.toContain('unharvested');
  });

  it('that wins the game does so at the end of the season too, and leaves the season to be ended', () => {
    const state = Object.assign(ready('work'), { bestKg: 20, loan: 0 });
    hunt(state, 0); apply(state, { type: 'end' });
    expect([state.phase, state.won, state.crop, state.season]).toEqual(['won', true, null, 31]);
    apply(state, { type: 'stay' }); apply(state, { type: 'end' });
    expect(state.phase).toBe('evening');
  });

  it('is paid for when the book is closed on a win before the sale', () => {
    const state = Object.assign(ready('work'), { bestKg: 20, loan: 1_000 });
    hunt(state, 0); apply(state, { type: 'repay', amount: 1_000 });
    expect([state.phase, state.crop === null]).toEqual(['won', false]);
    const { cash } = state;
    apply(state, { type: 'finish' });
    expect([state.phase, state.crop, state.cash > cash]).toEqual(['over', null, true]);
  });

  it('leaves truffle in the ground only where nobody looked at all', () => {
    const state = Object.assign(ready('work'), { signed: 5 });
    apply(state, { type: 'end' });
    expect([state.tale.includes('unharvested'), state.signed]).toEqual([true, 0]);
  });
});
