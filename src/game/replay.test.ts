/** What a run says of itself at its end has to be what happened under the grass. */
import { describe, expect, it } from 'vitest';
import { BLOCKS, lastSeasonOf, seasonOf, TREES, type JobId, type Stock } from './content';
import { begin } from './events';
import { ageOf, growGround, tire } from './ground';
import { newGame } from './newGame';
import { replayOf, type Cause } from './replay';
import type { Block, GameState, Note } from './state';
import { isRun } from './saved';
import { apply, billOf, fits } from './step';

/** A run whose first block is the only planted one, and so the one looked back on. Something came home from it once. */
function orchard(season: number, late: number, notes: Note[], hurt = 0): GameState {
  const state: GameState = { ...newGame(1), season, late };
  Object.assign(state.blocks[0] ?? {}, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 90, mating: 50, hurt, notes, given: 1 });
  return state;
}
const note = (kind: Note['kind'], at: number): Note => ({ kind, at, value: 1 });

it('blames the fire where it took the roots, or the crop, and not where something else is worse', () => {
  const of = (more: Partial<Block>): Cause | undefined => { const run = orchard(43, 0, [note('planted', 3), { at: 25, kind: 'burnt', value: 25 }]); Object.assign(run.blocks[0] ?? {}, { room: 95, ...more }); return replayOf(run)?.cause; };
  expect(of({ roots: 40 })).toBe('burnt'); expect(of({ barren: 1 })).toBe('burnt'); expect(of({ roots: 40, hurt: 0.8 })).toBe('hurt');
  // Trees with little room are poor for that, once what the fire took has grown back.
  expect([39.9, 40].map((roots) => of({ stock: 'bargain', roots, room: 40 }))).toEqual(['burnt', 'thin']); expect(of({ stock: 'bargain', roots: 40, room: 40, barren: 1 })).toBe('burnt');
});

it('blames a gale for the winter of its year, tended since or not, and for the next one only where nothing could grow in it', () => {
  const of = (at: number, more: Partial<Block> = {}): Cause | undefined => { const run = orchard(27, 0, [note('planted', 3), note('broken', at)]); Object.assign(run.blocks[0] ?? {}, { planted: -80, tree: 'oak', stock: null, room: 95, ...more }); return replayOf(run)?.cause; };
  expect(of(26, { tended: true })).toBe('broken'); expect(of(26, { barren: 1 })).toBe('broken'); expect(of(22, { barren: 1 })).toBe('broken'); expect(of(22)).not.toBe('broken');
});

/** One block of oaks that a gale breaks in the last year but one, and the run played from there to its end. */
function broken(tended: boolean): GameState {
  for (let seed = 1; ; seed += 1) {
    const state = newGame(seed, undefined, 'quercy'), [block] = state.blocks;
    Object.assign(state, { season: lastSeasonOf('quercy') - 5, cash: 900_000, years: Array.from({ length: 6 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) });
    for (const other of state.blocks) Object.assign(other, { tree: null, stock: null, planted: null });
    Object.assign(block ?? {}, { tree: 'oak', stock: null, planted: -80, roots: 90, room: 95, unsoured: 90, ph: 7.9, mating: 50, given: 1 });
    if (state.danger !== null) state.danger.outlook = 2;
    apply(state, { type: 'end' });
    if (state.danger === null || state.danger.struck === null || block === undefined) continue;
    block.tended = tended;
    for (let step = 0; step < 40 && state.phase !== 'over'; step += 1) {
      const { phase, event } = state;
      apply(state, phase === 'evening' ? { type: 'card', pick: 0 } : phase === 'won' ? { type: 'finish' } : phase === 'lifeline' ? { type: 'lifeline', way: 'caravan' } : phase !== 'event' ? { type: 'end' } : event?.step === 'ask' ? { type: 'answer', choice: 0 } : event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    }
    return state;
  }
}
it('still blames the gale at the end of a run whose last winter bore nothing for it, and not where tending had saved that winter', () => {
  const bare = broken(false), saved = broken(true);
  expect([bare.phase, bare.season, saved.phase, saved.season]).toEqual(['over', lastSeasonOf('quercy'), 'over', lastSeasonOf('quercy')]);
  expect(replayOf(bare)?.cause).toBe('broken'); expect(replayOf(saved)?.cause).not.toBe('broken');
  expect(isRun(bare)).toBe(true);
});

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

  it.each([['the mating types', 80, 'mating'], ['the winter truffle', 75, 'rival']])('weighs winter truffle by what it takes from the crop, and so names %s', (_, mating, cause) => {
    // It has 60% of the roots, and costs 42% of the crop.
    expect(looked({ rival: 60, mating })?.cause).toBe(cause);
  });

  it('finds nothing much wrong with a good block on time, and only slowness in a slow one', () => {
    expect([looked({})?.cause, looked({}, [], 2)?.cause]).toEqual(['fine', 'late']);
    // With nothing that could have been seen, the planting is the moment.
    expect(looked({})?.caught).toBe(3);
  });

  it.each([
    ['nothing, once lime and tending have mended it', {}, 0, 'fine'], ['only slowness, once it is mended', {}, 2, 'late'],
    ['the mating types, once it is mended', { mating: 75 }, 0, 'mating'], ['the summer, once it is mended', { thirsty: true }, 0, 'dry'], ['the lime that then went too far', { ph: 8.5 }, 0, 'limed'],
    ['the sour ground while it is sour, though the roots are full', { ph: 7.4 }, 0, 'sour'],
    ['the sour ground, and not good trees, while the roots are far from what they would be without it', { roots: 62, unsoured: 90 }, 0, 'sour'],
    ['nothing, where hardly any roots are missing for it', { roots: 75, unsoured: 77 }, 0, 'fine'],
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
  it.each([[0.3, 60, 'limed'], [0.2, 50, 'fine'], [0.3, 75, 'mating']])('weighs past lime by the kilograms that it cost: %f beside each one given, with mating types at %i, is %s', (value, mating, cause) => {
    expect(looked({ ph: 8.2, mating }, [{ kind: 'limed', at: 9, value }])?.cause).toBe(cause);
  });

  it('says nothing of lime that came down again before any harvest', () => {
    expect(looked({ ph: 8.2 }, [{ kind: 'limed', at: 9, value: 0 }])?.cause).toBe('fine');
  });

  it('looks at the planted block with the poorest ground, and not at the one where nobody happened to look', () => {
    const state = orchard(43, 0, []);
    Object.assign(state.blocks[0] ?? {}, sound, { roots: 50, given: 9 });
    Object.assign(state.blocks[7] ?? {}, sound, { given: 0 });
    expect(replayOf(state)?.block).toBe(0);
  });

  it('looks among equals at the one that gave least back', () => {
    const state = orchard(43, 0, []);
    Object.assign(state.blocks[0] ?? {}, sound, { given: 9 });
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
    expect(replayOf(unpicked({ roots: 0.02 }))?.cause).toBe('young');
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
  Object.assign(state, { season: state.season + 4, phase: 'work', labour: 5, hunted: [], sold: false, event: null, crop: null });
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
    ['raked', () => planted(39), (state) => { apply(state, { type: 'harvest', way: 'rake', block: 0 }); }],
    ['pigs', () => planted(18), (state) => { begin(state, 'pigs'); apply(state, { type: 'answer', choice: 2 }); }],
  ])('notes %s with its season, the first time only', (kind, ready, happen) => {
    const { state, block } = ready(), first = state.season;
    happen(state, block);
    yearOn(state);
    happen(state, block);
    expect(block.notes.filter((one) => one.kind === kind).map(({ at }) => at)).toEqual([first]);
  });

  it('notes too much lime in the season the ground first goes past it, once, with nothing yet lost', () => {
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
    apply(state, { type: 'harvest', way: 'rake', block: 0 });
    return block.notes.filter((one) => one.kind === 'limed');
  };

  it('adds up what too much lime cost, and takes the note at the first harvest if there is none', () => {
    const { state, block } = planted(39, { ph: 8.4, given: 0 });
    // Every seven tenths that came up would have been a whole.
    const cost = (): number => (block.given * 0.3) / 0.7;
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: expect.closeTo(cost(), 9) as number }]);
    yearOn(state);
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: expect.closeTo(cost(), 9) as number }]);
    const all = cost(), before = block.given;
    yearOn(state);
    block.ph = 8.3;
    expect(lift(state, block)).toEqual([{ at: 39, kind: 'limed', value: expect.closeTo(all, 9) as number }]);
    expect(block.given).toBeGreaterThan(before);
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
      apply(state, { type: 'harvest', way: 'hire', block: 0 });
      apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1 } });
      lifted.push((state.crop?.black ?? 0) + (state.crop?.over ?? 0));
      expect(block.given - before).toBeGreaterThan(0);
      yearOn(state);
    }
    // The crop is weighed to the nearest ten grams, and the ground keeps count more finely.
    expect(Math.abs(block.given - (lifted[0] ?? 0) - (lifted[1] ?? 0))).toBeLessThan(0.03);
  });
});

/** Dressings before the trees, and top-ups in how many springs after them. */
interface Plan { readonly stock: Stock; readonly limes: number; readonly tops: number; readonly topFrom?: number; readonly tended?: boolean }
/** One orchard to its end by the rules, with money enough: only the ground is of interest here. */
function played(seed: number, { stock, limes, tops, topFrom = 1, tended = true }: Plan): { readonly state: GameState; readonly first: readonly number[] } {
  const first: number[] = [];
  const state = Object.assign(newGame(seed), { cash: 1_000_000, fence: true, irrigation: true }), now = (): GameState['phase'] => state.phase;
  const all = (job: JobId): void => {
    const ids = state.blocks.filter((block) => fits(state, job, block)).map(({ id }) => id);
    while (ids.length > 0 && billOf(state, job, ids.length, stock).labour > state.labour) ids.pop();
    if (ids.length > 0) apply(state, { type: 'job', job, blocks: ids, stock, tree: 'hazel' });
    if (job === 'plant') for (const id of ids) first[id] = state.blocks[id]?.roots ?? NaN;
  };
  while (now() !== 'over') {
    const { season } = state, year = Math.floor(season / 4);
    if (now() === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 0 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (now() === 'evening') apply(state, { type: 'card', pick: state.cards[0] === 'sheep' ? 1 : 0 });
    else if (now() === 'hunt') apply(state, { type: 'hunted', result: null });
    else if (now() === 'won') apply(state, { type: 'stay' });
    else {
      if (season < limes) all('lime');
      if (season >= 3 && season < 8) all('plant');
      if (seasonOf(season) === 'spring' && year >= topFrom && year < topFrom + tops) all('top');
      if (tended && seasonOf(season) === 'summer') all('tend');
      const { labour } = state;
      apply(state, { type: 'harvest', way: 'hire', block: (year * 5 + state.hunted.length) % BLOCKS });
      if (state.labour === labour) apply(state, { type: 'end' });
    }
  }
  expect(state.season).toBe(lastSeasonOf('gisborne'));
  return { state, first };
}
const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
/** The cause that is named in each orchard, and what black truffle had of that block's roots on the first day. */
const named = (plan: Plan): readonly { readonly cause: Cause; readonly first: number }[] => SEEDS.map((seed) => {
  const { first, state } = played(seed, plan), replay = replayOf(state);
  if (replay === null) throw new Error('Nothing was planted');
  return { cause: replay.cause, first: first[replay.block] ?? NaN };
});
const share = (all: readonly { readonly cause: Cause }[], wanted: Cause): number => all.filter(({ cause }) => cause === wanted).length / all.length;

describe('the cause that is named', () => {
  it.each([['no lime at all', 0, 0, 1], ['one dressing', 1, 0, 1], ['two dressings', 2, 0, 1], ['lime only once the trees were in for years', 0, 9, 4]] as const)('is the sour ground where it took good roots: %s', (_, limes, tops, topFrom) => {
    const all = named({ stock: 'certified', limes, tops, topFrom });
    expect(Math.min(...all.map(({ first }) => first))).toBeGreaterThanOrEqual(60);
    expect(share(all, 'sour')).toBe(1);
  });
  it('is never the trees where they came with roots worth having', () => {
    for (const stock of ['certified', 'bargain', 'diy'] as const) for (const limes of [0, 2, 3]) for (const { cause, first } of named({ stock, limes, tops: 0 })) if (cause === 'thin') expect(first, `${stock}, limed ${limes} times`).toBeLessThan(40);
  });
  it('is never the trees where they came with roots worth having, though the ground was only mended after them and nobody tended it', () => {
    for (const stock of ['certified', 'bargain', 'diy'] as const) for (const [limes, tops] of [[1, 9], [2, 3], [2, 9]] as const) for (const { cause, first } of named({ stock, limes, tops, tended: false })) if (cause === 'thin') expect(first, `${stock}, limed ${limes} times`).toBeLessThan(40);
  });
  it('is still the trees where there was hardly anything on them, in sweet ground and in sour', () => {
    expect(share(named({ stock: 'bargain', limes: 3, tops: 9 }), 'thin')).toBeGreaterThan(0.8);
    const sour = named({ stock: 'bargain', limes: 0, tops: 0 }).filter(({ first }) => first < 9);
    expect(sour.length).toBeGreaterThan(0);
    expect(share(sour, 'thin')).toBe(1);
  });
  it('is the sour ground, and not a slow one, when the trees were old enough but the orchard ended before their first fruit', () => {
    const slow = SEEDS.map((seed) => Object.assign(newGame(seed), { season: 3, cash: 1_000_000 })).filter(({ late }) => late > 0);
    expect(slow.length).toBeGreaterThan(20);
    for (const state of slow) {
      apply(state, { type: 'job', job: 'plant', blocks: [5], stock: 'certified', tree: 'hazel' });
      const block = state.blocks[5] as GameState['blocks'][number], { first } = TREES.hazel;
      for (state.season += 1; ageOf(block, state.season) < first; state.season += 1) { growGround(state); expect(replayOf(state)?.cause, `seed ${state.seed}, ${ageOf(block, state.season)} years`).toBe('young'); }
      for (; ageOf(block, state.season) < first + state.late; state.season += 1) { growGround(state); expect(replayOf(state)?.cause, `seed ${state.seed}, ${ageOf(block, state.season)} years`).toBe('sour'); }
    }
  });
});

describe('what sour ground took from the roots', () => {
  /** A block of good trees after so many seasons, the first of them sour. Only its roots are looked at, so nothing else grows. */
  const grown = (sour: number, sweet: number, tended: boolean): { state: GameState; block: Block } => {
    const { state, block } = planted(43, { ph: 6.5, roots: 60, unsoured: 60, room: 88, tended, given: 1 });
    for (let season = 0; season < sour + sweet; season += 1) { block.ph = season < sour ? 6.5 : 7.9; growGround(state); }
    return { state, block };
  };
  it('is counted against what they would be in sweet ground, tended as they were', () => {
    const { state, block } = grown(1, 20, false);
    expect([block.roots, block.unsoured]).toEqual([expect.closeTo(64, 9), expect.closeTo(68.4, 9)]);
    expect(replayOf(state)?.cause).not.toBe('sour');
  });
  it('is nothing any more once they have filled their room', () => {
    const { block } = grown(3, 40, true);
    expect([block.roots, block.unsoured]).toEqual([88, 88]);
  });
  it('is named where it took most of them', () => { expect(replayOf(grown(10, 5, false).state)?.cause).toBe('sour'); });
  it('is nothing in ground that never was sour', () => {
    const { block } = grown(0, 20, false);
    expect(block.unsoured).toBe(block.roots);
  });
});

describe('roots that a drought took where water is bought', () => {
  const caused = (place: 'gisborne' | 'canterbury', more: object, notes: Note[]): unknown => { const state: GameState = { ...newGame(1, undefined, place), season: 43 }; Object.assign(state.blocks[0] ?? {}, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.8, roots: 28, room: 90, rival: 0, mating: 50, hurt: 0, given: 1, notes, ...more }); const replay = replayOf(state); return [replay?.cause, replay?.caught]; };
  const dry = note('dry', 25), thin = note('thin', 30);
  it('are put down to the first dry summer, and not to the trees', () => { expect(caused('canterbury', {}, [dry, thin])).toEqual(['dry', 25]); });
  it('are the fault of the trees where these came with next to nothing, or where no summer was dry', () => { expect(caused('canterbury', { room: 40 }, [dry, thin])).toEqual(['thin', 30]); expect(caused('canterbury', {}, [thin])).toEqual(['thin', 30]); });
  it('are the fault of the trees where thirst takes no roots', () => { expect(caused('gisborne', {}, [dry, thin])).toEqual(['thin', 30]); });
  it('are not named when something else is worse', () => { expect(caused('canterbury', { mating: 95 }, [dry, thin])).toEqual(['mating', 3]); });
});

describe('old oaks', () => {
  /** A grove at its end in which nothing is wrong, but for what is done to all of it. */
  const ended = (seed: number, change: (block: Block) => void, late = 0): GameState => { const state = newGame(seed, undefined, 'quercy'); Object.assign(state, { season: lastSeasonOf('quercy'), late }); for (const block of state.blocks) { Object.assign(block, { given: 1, ph: 7.9, roots: 90, room: 95, unsoured: 90, mating: 50 }); change(block); } return state; };
  const caused = (...of: Parameters<typeof ended>): Cause | undefined => replayOf(ended(...of))?.cause;
  it('are not blamed for what they were on the first day, and nobody is told there that the ground is slow', () => { for (let seed = 1; seed <= 60; seed += 1) for (const late of [0, 2]) expect(caused(seed, () => undefined, late), `seed ${seed}`).toBe('fine'); });
  it('are not blamed for the few roots that they came with, but for those that were lost since', () => {
    for (let seed = 1; seed <= 60; seed += 1) for (const [left, cause] of [[1, 'fine'], [0.9, 'fine'], [0.7, 'thin']] as const) {
      const first = newGame(seed, undefined, 'quercy').blocks; expect(caused(seed, (block) => { const roots = (first[block.id]?.roots ?? 0) * left; Object.assign(block, { roots, unsoured: roots, room: (first[block.id]?.room ?? 0) }); }), `seed ${seed}, ${left} left`).toBe(cause);
    }
  });
  it('are tired where they were left alone for years, but not after one or two', () => { for (let seed = 1; seed <= 60; seed += 1) for (const [years, cause] of [[2, 'fine'], [3, 'thin'], [7, 'thin']] as const) expect(caused(seed, (block) => { block.tired += years; }, 2), `seed ${seed}, ${years} years`).toBe(cause); });
  it('say that the ground was limed until it was too sweet, however long they were left alone', () => { for (let seed = 1; seed <= 60; seed += 1) for (const years of [0, 7]) expect(caused(seed, (block) => { block.tired += years; block.ph = 8.5; }), `seed ${seed}, ${years} years`).toBe('limed'); });
  it('say so too where they were limed and left alone in play', () => {
    const state = newGame(3, undefined, 'quercy'), { tired } = state.blocks[0] ?? { tired: 0 }; let left = 0;
    for (const block of state.blocks) block.roots = 90;
    while (state.season < lastSeasonOf('quercy')) { const was = state.blocks[0]?.tired ?? 0; growGround(state); if (seasonOf(state.season) === 'winter') { tire(state); left += 1; expect(state.blocks[0]?.tired).toBe(was + 1); } state.season += 1; }
    expect(state.blocks[0]?.tired).toBe(tired + left); for (const block of state.blocks) Object.assign(block, { given: 1, roots: 90, room: 95, unsoured: 90, mating: 50, notes: [], thirsty: false }); expect(replayOf(state)?.cause).toBe('thin');
    for (const block of state.blocks) block.ph = 8.5; expect(replayOf(state)?.cause).toBe('limed');
  });
  it('give way to what is worse', () => { expect(replayOf(ended(1, (block) => { block.tired += 7; if (block.id === 0) block.hurt = 0.9; }))).toMatchObject({ block: 0, cause: 'hurt' }); });
});
