import { describe, expect, it } from 'vitest';
import { begin } from './events';
import { growGround } from './ground';
import { newGame } from './newGame';
import { replayOf } from './replay';
import type { Block, GameState, Note } from './state';
import { apply } from './step';

/** A run whose first block is the only planted one, and so the one looked back on. Something came home from it once. */
function orchard(season: number, late: number, notes: Note[], hurt = 0): GameState {
  const state: GameState = { ...newGame(1), season, late };
  Object.assign(state.blocks[0] ?? {}, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 90, mating: 50, hurt, notes, given: 1 });
  return state;
}
const note = (kind: Note['kind'], at: number): Note => ({ kind, at, value: 1 });

describe('when torn roots could have been caught', () => {
  it.each([
    ['raked', [note('planted', 3), note('raked', 23)], 23],
    ['rooted by pigs', [note('planted', 3), note('pigs', 22)], 22],
    ['raked and then rooted', [note('planted', 3), note('pigs', 30), note('raked', 23)], 23],
    ['rooted and then raked', [note('planted', 3), note('raked', 31), note('pigs', 22)], 22],
  ])('is the first harm: %s', (_, notes, caught) => {
    const replay = replayOf(orchard(43, 0, notes, 0.6));
    expect([replay?.cause, replay?.caught]).toEqual(['hurt', caught]);
  });
});

describe('a slow orchard', () => {
  // Hazel planted in season 3 is as old as the year. It first fruits at five, or at seven where the ground is two years slow.
  it.each([[4, 'young'], [5, 'late'], [6, 'late'], [7, 'late']])('calls trees of %i winters %s', (age, cause) => {
    expect(replayOf(orchard(age * 4 + 3, 2, []))?.cause).toBe(cause);
  });

  // Six winters is inside the two years for which a slow orchard of hazel waits.
  it.each([['sour', { ph: 6.5 }, 'sour'], ['thin on the roots', { roots: 30 }, 'thin'], ['full of winter truffle', { rival: 60 }, 'rival'], ['torn', { hurt: 0.6 }, 'hurt'], ['only a little torn', { hurt: 0.1 }, 'late'], ['torn by a quarter', { hurt: 0.25 }, 'hurt']])('still says what was wrong with a block that is %s while it waits', (_, more, cause) => {
    const state = orchard(6 * 4 + 3, 2, cause === 'sour' ? [note('sour', 9)] : []);
    Object.assign(state.blocks[0] ?? {}, more);
    expect(replayOf(state)?.cause).toBe(cause);
  });

  it.each([[4, 'young'], [5, 'fine']])('and an orchard on time calls trees of %i winters %s', (age, cause) => {
    expect(replayOf(orchard(age * 4 + 3, 0, []))?.cause).toBe(cause);
  });
});

describe('what the ground knew', () => {
  const sound = { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 90, rival: 0, mating: 50, hurt: 0, thirsty: false };
  const looked = (more: object, notes: Note[] = [], late = 0, season = 43): ReturnType<typeof replayOf> => {
    const state = orchard(season, late, notes);
    Object.assign(state.blocks[0] ?? {}, sound, { notes }, more);
    return replayOf(state);
  };

  it.each([
    ['sour', { ph: 6.5 }, 'sour'], ['thin on the roots', { roots: 30 }, 'thin'], ['full of winter truffle', { rival: 60 }, 'rival'], ['out of balance', { mating: 95 }, 'mating'], ['dry', { thirsty: true }, 'dry'], ['torn', { hurt: 0.6 }, 'raked'],
  ] as const)('says why a block that is %s did worst, and when that could have been seen', (_, more, kind) => {
    const replay = looked(more, [note('planted', 3), note(kind, 9), note(kind, 13)]);
    expect([replay?.cause, replay?.caught]).toEqual([kind === 'raked' ? 'hurt' : kind, 9]);
  });

  it('names the worst of several things', () => {
    expect(looked({ ph: 6.5, roots: 30, rival: 60 }, [note('sour', 5)])?.cause).toBe('sour');
  });

  it('finds nothing wrong with a good block on time, and only slowness in a slow one', () => {
    expect([looked({})?.cause, looked({}, [], 2)?.cause]).toEqual(['fine', 'late']);
    // With nothing that could have been seen, the planting is the moment.
    expect(looked({})?.caught).toBe(3);
  });

  it.each([
    ['nothing, once lime and tending have mended it', {}, 0, 'fine'], ['only slowness, once it is mended', {}, 2, 'late'],
    ['the mating types, once it is mended', { mating: 75 }, 0, 'mating'], ['the summer, once it is mended', { thirsty: true }, 0, 'dry'], ['the lime that then went too far', { ph: 8.5 }, 0, 'limed'],
    ['the sour ground while it is sour, though the roots are full', { ph: 7.4 }, 0, 'sour'],
    ['the sour ground, and not good trees, while the roots are far from filling their room', { roots: 62 }, 0, 'sour'],
    ['the trees that came with next to nothing', { stock: 'bargain', roots: 13, room: 13 }, 0, 'thin'],
  ] as const)('blames %s, where ground was once too sour', (_, more, late, cause) => {
    expect(looked({ room: 90, ...more }, [note('sour', 5)], late)?.cause).toBe(cause);
  });

  it.each([[0], [2]])('names too much lime in a sound block of an orchard %i years slow', (late) => {
    expect(looked({ ph: 8.4 }, [], late)?.cause).toBe('limed');
  });

  it('says nothing of lime in ground that is only as sweet as it may be', () => {
    expect([looked({ ph: 8.3 })?.cause, looked({ ph: 8.3 }, [], 2)?.cause]).toEqual(['fine', 'late']);
  });

  it.each([['full of winter truffle', { rival: 60 }, 'rival'], ['thin on the roots', { roots: 30 }, 'thin'], ['torn', { hurt: 0.6 }, 'hurt']])('names what is worse than too much lime first: %s', (_, more, cause) => {
    expect(looked({ ph: 8.4, ...more })?.cause).toBe(cause);
  });

  it('names lime that cost a harvest, though rain has since brought the pH down', () => {
    expect(looked({ ph: 8.2 }, [{ kind: 'limed', at: 9, value: 1 }])?.cause).toBe('limed');
  });

  it('says nothing of lime that came down again before any harvest', () => {
    expect(looked({ ph: 8.2 }, [{ kind: 'limed', at: 9, value: 0 }])?.cause).toBe('fine');
  });

  it('looks at the planted block that gave least back', () => {
    const state = orchard(43, 0, []);
    Object.assign(state.blocks[0] ?? {}, { given: 9 });
    Object.assign(state.blocks[7] ?? {}, sound, { given: 2 });
    expect(replayOf(state)?.block).toBe(7);
  });

  it('has nothing to tell of an orchard never planted', () => { expect(replayOf(newGame(1))).toBeNull(); });
});

/** A run that brought nothing home: trees too young to bear in the first block, and older ones, bearing, in the eighth. */
function unpicked(more: Partial<Block> = {}, notes: Note[] = []): GameState {
  const state = orchard(43, 0, []);
  Object.assign(state.blocks[7] ?? {}, state.blocks[0], { id: 7, given: 0, notes }, more);
  Object.assign(state.blocks[0] ?? {}, { planted: 35, given: 0 });
  return state;
}

describe('a run that never harvested', () => {
  it.each([['sound', {}], ['sour', { ph: 6.5 }], ['torn', { hurt: 0.6 }]])('is shown the block that bore and was left, though it is %s', (_, more) => {
    const state = unpicked(more), before = JSON.parse(JSON.stringify(state)) as GameState, replay = replayOf(state);
    expect([replay?.block, replay?.cause]).toEqual([7, 'left']);
    // Looking back changes nothing, the dice included.
    expect(state).toEqual(before);
  });

  it('is shown the block with the most under it', () => {
    const state = unpicked();
    Object.assign(state.blocks[3] ?? {}, state.blocks[7], { id: 3, roots: 40 });
    expect(replayOf(state)?.block).toBe(7);
  });

  it.each([
    ['the ring', [note('planted', 3), note('sour', 9), note('brule', 20)], 20],
    ['the planting, where no ring came', [note('planted', 3), note('sour', 9)], 3],
  ])('could have been caught at %s', (_, notes, caught) => {
    expect(replayOf(unpicked({ ph: 6.5 }, notes))?.caught).toBe(caught);
  });

  it('is not said of an orchard harvested once, from any block', () => {
    const state = unpicked();
    Object.assign(state.blocks[12] ?? {}, { given: 2 });
    const replay = replayOf(state);
    expect([replay?.block, replay?.cause]).toEqual([0, 'young']);
  });

  it('is not said of a trace too small to find', () => {
    expect(replayOf(unpicked({ roots: 0.05 }))?.cause).toBe('young');
  });

  it('is not said of a block with only winter truffle under it', () => {
    expect(replayOf(unpicked({ roots: 0, rival: 60 }))?.cause).not.toBe('left');
  });

  // Hazel has a little under it at four winters, a year before the age at which it is said to fruit.
  it.each([[3, 'young'], [4, 'left']])('calls an unpicked orchard of %i winters %s', (age, cause) => {
    const state = orchard(age * 4 + 3, 0, []);
    Object.assign(state.blocks[0] ?? {}, { given: 0 });
    expect(replayOf(state)?.cause).toBe(cause);
  });
});

/** An orchard whose first block alone is planted, and sound, in the given season. */
function planted(season: number, more: Partial<Block> = {}): { state: GameState; block: Block } {
  const state: GameState = { ...newGame(1), season, late: 0 }, block = state.blocks[0];
  if (block === undefined) throw new Error('no block');
  state.years = Array.from({ length: Math.floor(season / 4) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0, ph: 7.9, roots: 80, room: 90, mating: 50, ...more });
  return { state, block };
}
/** The same season a year on, with its work still to do. */
function yearOn(state: GameState): void {
  Object.assign(state, { season: state.season + 4, phase: 'work', labour: 5, harvested: false, event: null, crop: null });
  state.years.push({ year: state.years.length, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
}
const plant = (state: GameState): void => { apply(state, { type: 'job', job: 'plant', blocks: [0], stock: 'bargain' }); };
/** Bare ground in autumn, from the first dice that give bargain trees winter truffle. */
function infected(): { state: GameState; block: Block } {
  for (let seed = 0; seed < 100; seed += 1) {
    const state = { ...newGame(seed), season: 2 }, trial = JSON.parse(JSON.stringify(state)) as GameState, block = state.blocks[0];
    plant(trial);
    if ((trial.blocks[0]?.rival ?? 0) > 0 && block !== undefined) return { state, block };
  }
  throw new Error('no winter truffle from any seed');
}
const bare = (): { state: GameState; block: Block } => {
  const state = { ...newGame(1), season: 2 }, block = state.blocks[0];
  if (block === undefined) throw new Error('no block');
  return { state, block };
};

describe('what is written down as it happens', () => {
  // Ground is planted once, so these two cannot happen to it again.
  it.each([['planted', bare], ['rival', infected]] as const)('notes %s with its season', (kind, ready) => {
    const { state, block } = ready(), first = state.season;
    plant(state);
    expect(block.notes.filter((one) => one.kind === kind).map(({ at }) => at)).toEqual([first]);
  });

  it.each<[Note['kind'], () => { state: GameState; block: Block }, (state: GameState, block: Block) => void]>([
    ['sour', () => planted(8, { ph: 7.2 }), growGround],
    ['thin', () => planted(8, { roots: 20 }), growGround],
    ['mating', () => planted(8, { mating: 90 }), growGround],
    ['dry', () => planted(9), (state) => { state.sky = 'dry'; growGround(state); }],
    ['brule', () => planted(40), (state, block) => { block.brule = false; for (let i = 0; i < 50 && !(block.brule as boolean); i += 1) growGround(state); }],
    ['raked', () => planted(39), (state) => { apply(state, { type: 'harvest', way: 'rake', start: 0 }); }],
    ['pigs', () => planted(18), (state) => { begin(state, 'pigs'); apply(state, { type: 'answer', choice: 2 }); }],
  ])('notes %s with its season, the first time only', (kind, ready, happen) => {
    const { state, block } = ready(), first = state.season;
    happen(state, block);
    yearOn(state);
    happen(state, block);
    expect(block.notes.filter((one) => one.kind === kind).map(({ at }) => at)).toEqual([first]);
  });

  it('notes too much lime in the season the ground first goes past it, once, with no harvest yet counted', () => {
    const { state, block } = planted(32, { ph: 8.3, given: 1 });
    growGround(state);
    expect(block.notes.filter((one) => one.kind === 'limed')).toEqual([]);
    for (const ph of [8.4, 8.6]) {
      yearOn(state);
      block.ph = ph;
      growGround(state);
    }
    expect(block.notes.filter((one) => one.kind === 'limed')).toEqual([{ at: 36, kind: 'limed', value: 0 }]);
    const replay = replayOf(state);
    expect([replay?.cause, replay?.caught]).toEqual(['limed', 36]);
  });

  /** Lifts what is under an orchard's only block, and says what its lime note then holds. */
  const lift = (state: GameState, block: Block): Note[] => {
    apply(state, { type: 'harvest', way: 'rake', start: 0 });
    return block.notes.filter((one) => one.kind === 'limed');
  };

  it('counts each harvest that too much lime cost, and takes the note at the first if there is none', () => {
    const { state, block } = planted(39, { ph: 8.4 });
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: 1 }]);
    yearOn(state);
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: 2 }]);
    yearOn(state);
    block.ph = 8.3;
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: 2 }]);
  });

  it('counts no harvest without black truffle under the block', () => {
    const { state, block } = planted(39, { ph: 8.4, roots: 0, rival: 60 });
    expect(lift(state, block)).toEqual([]);
    expect(block.given).toBe(0);
    expect(state.crop?.rival).toBeGreaterThan(0);
  });

  it('notes nothing of lime on bare ground', () => {
    const { state, block } = bare();
    block.ph = 8.6;
    growGround(state);
    expect(block.notes).toEqual([]);
  });

  it('adds what each harvest lifts to what the block has given back', () => {
    const { state, block } = planted(39), lifted: number[] = [];
    for (let winter = 0; winter < 2; winter += 1) {
      const before = block.given;
      apply(state, { type: 'harvest', way: 'hire', start: 0 });
      apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } });
      lifted.push((state.crop?.black ?? 0) + (state.crop?.over ?? 0));
      expect(block.given - before).toBeGreaterThan(0);
      yearOn(state);
    }
    // The crop is weighed to the nearest ten grams, and the ground keeps count more finely.
    expect(Math.abs(block.given - (lifted[0] ?? 0) - (lifted[1] ?? 0))).toBeLessThan(0.03);
  });
});
