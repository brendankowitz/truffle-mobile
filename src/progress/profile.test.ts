import { describe, expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { isWhole } from '@game/check';
import { BLOCKS, COMPANION_NAMES, COMPANIONS, PLACES, lastSeasonOf, PLACE_IDS, type PlaceId } from '@game/content';
import { yieldOf } from '@game/ground';
import { newGame, type Carry } from '@game/newGame';
import { NO_FARM } from '@game/farm';
import { NO_WISHES } from '@game/wishes';
import { AWAY, buriedIn, canDig, dig, goOn, isDone, lift, newEvening, NOWHERE, seen } from '@game/island';
import { NO_VISITS, visits } from '@game/photo';
import type { Block, GameState, Phase } from '@game/state';
import { apply } from '@game/step';
import { isRun } from '@game/saved';
import { randomRun } from '@game/testing';
import save1 from './__fixtures__/save-1.json?raw';
import save2 from './__fixtures__/save-2.json?raw';
import save3 from './__fixtures__/save-3.json?raw';
import { isOpen, isPainted, newProfile, openRun, parseProfile, runOf, withFeats, withPhotos, withPuffin, withRun, withStars, type Profile } from './profile';

const carry: Carry = { cash: 4_000, reputation: 1, mudge: true };
const kept: Profile = { ...newProfile(), settings: { sound: false, music: false, voices: true, patient: true, large: true, calm: true }, pages: ['brule'], unread: ['brule'], note: 'Lime first.', orchards: 3, bestKg: 12, wins: 1, feats: { gisborne: { bestKg: 12, wins: 1 } }, carry };
const reload = (run: unknown): Profile => parseProfile(JSON.stringify({ ...kept, runs: { gisborne: run } })).profile;
/** The run of a save of any version, once it is read. */
const readRun = (save: object): GameState | null => openRun(parseProfile(JSON.stringify(save)).profile);

/** What a run from before the smaller events holds of them. */
/** Until version 10 a companion was only called by what it is. */
const named = (run: { dog?: GameState['dog'] }): object => (run.dog == null ? {} : { dog: { ...run.dog, called: 'Mudge' } });
/** Until version 12 nothing was flown out and nothing had burnt. */
const unburnt = (run: { blocks: readonly object[]; crop?: object | null }): object => ({ ...run, ...(run.crop == null ? {} : { crop: { small: 0, ...run.crop } }), box: null, rope: null, beetles: null, danger: null, blocks: run.blocks.map((one) => ({ ...one, tired: 0, barren: 0 })) });
const NO_STORIES = { lastEvent: null, later: [], takings: 0 } as const;

const year = (n: number): GameState['years'][number] => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
const event: GameState['event'] = { id: 'pigs', step: 'ask', choice: -1, outcome: '', right: false };
const block = (state: GameState, id: number, more: object): void => { Object.assign(state.blocks[id] ?? {}, more); };

/** The second winter, with a block that was searched in the first. */
const searched = (state: GameState, last: object, more: object = {}): void => { state.season = 7; state.years.push(year(1)); block(state, 0, { tree: 'hazel', stock: 'diy', planted: 0, last: { at: 3, kg: 0, way: 'rake', ...last }, ...more }); };
const CROP = { black: 1, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' } as const;
/** Each leaves every field sound by itself, and a run that cannot be gone on with. */
const DAMAGE: Readonly<Record<string, (state: GameState) => void>> = {
  '19 blocks': (s) => { s.blocks.pop(); },
  'a season past the last': (s) => { s.season = 44; s.years = Array.from({ length: 12 }, (_, n) => year(n)); },
  'a year too few': (s) => { s.season = 4; },
  'a year too many': (s) => { s.years.push(year(1)); },
  'years out of step': (s) => { s.years = [year(1)]; },
  'blocks out of order': (s) => { s.blocks.reverse(); },
  'a block twice over': (s) => { block(s, 1, { id: 0 }); },
  'a tree from no stock': (s) => { block(s, 0, { tree: 'hazel', planted: 0 }); },
  'a tree never planted': (s) => { block(s, 0, { tree: 'hazel', stock: 'diy' }); },
  'a planting of no tree': (s) => { block(s, 0, { stock: 'diy', planted: 0 }); },
  'a note of no known kind': (s) => { block(s, 0, { notes: [{ at: 0, kind: 'frost' as 'dry', value: 1 }] }); },
  'a hunt of no block’s own': (s) => { searched(s, {}, { tree: null, stock: null, planted: null }); },
  'a hunt before the trees': (s) => { searched(s, {}, { planted: 4 }); },
  'a hunt still to come': (s) => { searched(s, { at: 11 }); },
  'a hunt in summer': (s) => { searched(s, { at: 5 }); },
  'a hunt this winter that nobody went on': (s) => { searched(s, { at: 7 }); },
  'a hunt that took from the basket': (s) => { searched(s, { kg: -0.1 }); },
  'a hunt with nobody known': (s) => { searched(s, { way: 'pig' }); },
  'lime taken back since a soil test': (s) => { block(s, 0, { known: { ph: { value: 7, at: 0, added: -0.3 }, water: null, roots: null, rival: null, mating: null } }); },
  'a start off the map': (s) => { s.start = 20; },
  'a hunch off the map': (s) => { s.ferris = 20; },
  'an event that is missing': (s) => { s.phase = 'event'; },
  'an event left over': (s) => { s.event = event; },
  'a hunt with no crop': (s) => { s.phase = 'hunt'; },
  'a hunt in no block': (s) => { s.phase = 'hunt'; s.season = 3; s.crop = { ...CROP }; },
  'a block searched twice': (s) => { s.hunted = [4, 4]; },
  'a search off the map': (s) => { s.hunted = [20]; },
  'a basket that has been sold': (s) => { s.season = 3; s.crop = { ...CROP }; s.sold = true; },
  'a basket in spring': (s) => { s.crop = { ...CROP }; },
  'an evening with no card': (s) => { s.phase = 'evening'; },
  'an evening with no known card': (s) => { s.phase = 'evening'; s.cards = ['nonsense']; },
  'a second lifeline': (s) => { s.phase = 'lifeline'; s.lifeline = 'share'; },
  'a tale that nobody can tell': (s) => { s.phase = 'evening'; s.cards = ['honey']; s.tale = ['__proto__' as 'storm']; },
  'an outcome that nobody can tell': (s) => { s.phase = 'event'; s.event = { ...event, step: 'told', outcome: '__proto__' as 'held' }; },
  'a lifeline after the last winter': (s) => { s.phase = 'lifeline'; s.season = lastSeasonOf('gisborne'); s.years = Array.from({ length: 11 }, (_, i) => year(i)); },
  'more labour than there ever is': (s) => { s.labour = 8; },
  'less labour than none': (s) => { s.labour = -1; },
  'more labour to come than any card gives': (s) => { s.perks.labour = 3; },
  'less labour to come than any card leaves': (s) => { s.perks.labour = -3; },
  'labour to come that is not whole': (s) => { s.perks.labour = 0.5; },
  'a dog with more schooling than there is': (s) => { s.dog = { ...newDog(), schooling: 1e9 }; },
  'an end with no ending': (s) => { s.phase = 'over'; },
};

it('keeps what a block tells of its last hunt, one that brought nothing and one of this winter included', () => {
  for (const [last, hunted] of [[{}, []], [{ at: 7, kg: 1.25, way: 'mudge' }, [0]]] as const) {
    const state = newGame(5);
    searched(state, last); state.hunted = [...hunted];
    expect(openRun(reload(state))).toStrictEqual(state);
  }
});

/** A run with something in every field and list, so that none goes untried. The frames of the hives hang there, or have been taken. */
function rich(taken = false): GameState {
  const state = newGame(5), reading = { value: 7, at: 0 }, range = { lo: 1, hi: 2, at: 0 };
  Object.assign(state, {
    season: 7, years: [0, 1].map((year) => ({ ...state.years[0], year })), hunted: [0], phase: 'event', event: { ...event }, seen: ['pigs'], cards: ['honey'], dealt: ['sleep'], tale: ['storm'], news: [{ what: 'Upkeep', amount: -700 }], storm: 14, start: 0, ferris: 0, firstTruffle: 0, lifeline: 'coop', ending: 'short',
    dog: { name: 'mudge', called: 'Rex', schooling: 1, bond: 3, lessons: 0, played: false }, crop: { black: 1, small: 0.4, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' },
  });
  state.perks.forecast = 'dry';
  Object.assign(state.farm, { places: [{ what: 'hives', since: 4 }, { what: 'sheep', since: 5 }], boxes: 2, frames: taken ? null : Array.from({ length: 8 }, (_, frame) => frame < 5), taken: taken ? { ripe: 3, open: 0 } : null, jars: 4, batch: { what: 'cheese', ready: 10 } });
  block(state, 0, { tree: 'hazel', stock: 'certified', planted: 0, last: { at: 3, kg: 0.4, way: 'hire' }, known: { ph: { ...reading, added: 0.3 }, water: reading, roots: range, rival: range, mating: reading }, notes: [{ at: 0, kind: 'planted', value: 6 }] });
  return state;
}
/** The way to every value in it that holds no others. */
const leaves = (value: unknown, path: readonly string[] = []): (readonly string[])[] =>
  typeof value === 'object' && value !== null ? Object.entries(value).flatMap(([key, inner]) => leaves(inner, [...path, key])) : [path];

describe('a saved run', () => {
  it('is kept when sound', () => {
    expect(reload(newGame(5))).toEqual(withRun(kept, newGame(5)));
  });

  it.each(Object.entries(DAMAGE))('is dropped alone when it has %s', (_, damage) => {
    const run = newGame(5);
    damage(run);
    expect(reload(run)).toEqual(kept);
  });

  it('is dropped alone when any one field of it is of the wrong kind or missing', () => {
    for (const taken of [false, true]) expect(reload(rich(taken))).toEqual(withRun(kept, rich(taken)));
    for (const taken of [false, true]) for (const path of leaves(rich(taken))) {
      for (const how of ['wrong', 'missing'] as const) {
        const run = rich(taken), keys = [...path], last = keys.pop() ?? '';
        const holder = keys.reduce((inner, key) => inner[key] as Record<string, unknown>, run as unknown as Record<string, unknown>);
        if (how === 'missing') Reflect.deleteProperty(holder, last); else holder[last] = typeof holder[last] === 'string' ? 7 : 'x';
        expect(reload(run), `${path.join('.')} ${how}`).toEqual(kept);
      }
    }
  });

  it('keeps a note of too much lime', () => {
    const run = rich();
    block(run, 0, { notes: [{ at: 8, kind: 'limed', value: 2 }] });
    expect(reload(run)).toEqual(withRun(kept, run));
  });

  it.each(COMPANIONS)('keeps its %s', (name) => {
    const run = { ...rich(), dog: { name, called: 'Señor 犬', schooling: 1, bond: 3, lessons: 0, played: false } };
    expect(reload(run)).toEqual(withRun(kept, run));
  });

  it.each(['ferret', 'toString', 'hire', ''])('is dropped alone when its companion is called %j', (name) => {
    expect(reload({ ...rich(), dog: { name, called: 'Señor 犬', schooling: 1, bond: 3, lessons: 0, played: false } })).toEqual(kept);
  });

  it.each([[{}], [[]], ['x']])('is dropped alone when it is %j', (run) => {
    expect(reload(run)).toEqual(kept);
  });

  it('comes back exactly as it was from every state met in whole runs of anything pressed', () => {
    const phases = new Set<Phase>();
    let steps = 0, last: Phase | null = null;
    const look = (seed: number, state: GameState): void => {
      const run = openRun(reload(state)), where = `seed ${seed}, season ${state.season}, ${state.phase}`;
      if (run === null) expect.fail(`dropped: ${where}`);
      // Strictly, so that a field that JSON drops or changes shows. It is slow, so not at every step of the same phase.
      if (state.phase !== last || steps % 10 === 0) expect(run, where).toStrictEqual(state);
      phases.add(state.phase); last = state.phase; steps += 1;
    };
    for (let seed = 0; seed < 40; seed += 1) {
      // Few runs are ever won by chance, so every other seed begins with the crop that wins already seen.
      const from = Object.assign(newGame(seed), seed % 2 === 0 ? {} : { bestKg: PLACES.gisborne.goal.kg });
      look(seed, from);
      randomRun(seed, (state, command) => { apply(state, command); look(seed, state); }, from);
    }
    expect([...phases].sort()).toEqual(['evening', 'event', 'hunt', 'lifeline', 'over', 'won', 'work']);
  });
});

describe('the version of a save', () => {
  // Written by the release that knew only Mudge.
  const old = JSON.parse(save1) as Omit<Profile, 'version'> & { version: number; run: GameState };
  /** What each save before version 4 is read as, with this run. */
  const read = (save: typeof old, run: object | null): object => { const { run: before, ...rest } = save; expect(before).toBeTypeOf('object'); return { ...rest, version: 18, painted: false, daily: null, island: NOWHERE, news: [], stars: {}, photos: {}, place: 'gisborne', runs: run === null ? {} : { gisborne: { wild: NO_VISITS(), farm: NO_FARM(), ...NO_STORIES, wishes: NO_WISHES(), ...unburnt(run as GameState), ...named(run), place: 'gisborne', water: null } }, feats: { gisborne: { bestKg: rest.bestKg, wins: rest.wins } } }; };

  it('takes over a version 1 save unchanged, but for the borrowing and the harm of sour ground that it did not keep', () => {
    expect(old.version).toBe(1);
    expect(old.run.years.length).toBeGreaterThan(1);
    expect(save1).not.toContain('borrowed');
    const years = old.run.years.map((one) => ({ ...one, borrowed: 0 })), blocks = old.run.blocks.map((one) => ({ ...one, unsoured: one.roots, last: null, known: { ...one.known, ph: { ...one.known.ph, added: 0 } } }));
    // Its ground was sweet before the trees came.
    expect(old.run.blocks.flatMap(({ notes }) => notes.filter(({ kind }) => kind === 'sour'))).toEqual([]);
    // It was left on a morning out, which starts anew, block by block.
    const { harvested, ...run } = old.run as GameState & { harvested?: boolean };
    expect([harvested, run.phase, run.crop?.way]).toEqual([true, 'hunt', 'mudge']);
    expect(parseProfile(save1)).toStrictEqual({ writable: true, profile: { ...read(old, { ...run, years, blocks, phase: 'work', labour: run.labour + 2, hunted: [], sold: false, start: null, crop: null }), settings: { ...old.settings, music: true, voices: true } } });
  });

  it.each([['just past the limit', 8.31, 8.3, 8.4], ['just short of it', 7.47, 7.5, 7.4], ['well within', 7.93, 7.9, 7.9], ['older than the ground is now', 8.1, 8.3, 8.3]])('reads anew what it noted of ground %s', (_, ph, noted, read) => {
    const run = structuredClone(old.run);
    Object.assign(run.blocks[0] ?? {}, { ph, known: { ...run.blocks[0]?.known, ph: { value: noted, at: 30 } } });
    expect(readRun({ ...old, run })?.blocks[0]?.known.ph).toEqual({ value: read, at: 30, added: 0 });
  });
  // Its season is 31. The rain takes 0.013 a season.
  it.each([
    ['nothing', 7.3, 27, 7.25, 3, 0], ['a top-up', 7.3, 27, 7.55, 3, 0.3], ['two of them', 7.3, 27, 7.85, 3, 0.6], ['a top-up in the season of the test, and after it', 7.3, 31, 7.6, 3, 0.3], ['one before it', 7.3, 31, 7.32, 3, 0],
    ['three dressings and as many top-ups, over many years', 6, 0, 8.3, 3, 2.7], ['less than a portion, up to the most that the ground takes', 8.4, 27, 8.59, 3, 0], ['nothing, on bare ground that never had any', 6, 0, 6.02, 0, 0], ['two cards, which are not worth a portion', 7.3, 27, 7.408, 3, 0], ['a top-up of ground that the test had rounded up', 7.3, 27, 7.498, 3, 0.3],
  ] as const)('goes on from the last soil test with the lime that was put on since: %s', (_, value, at, ph, doses, added) => {
    const run = structuredClone(old.run);
    expect(run.season).toBe(31);
    Object.assign(run.blocks[0] ?? {}, { ph, doses, known: { ...run.blocks[0]?.known, ph: { value, at } } });
    expect(readRun({ ...old, run })?.blocks[0]?.known.ph).toEqual({ value, at, added });
  });
  it.each([['ph', (block: Block, bad: unknown) => { Object.assign(block, { ph: bad }); }], ['value', (block: Block, bad: unknown) => { Object.assign(block.known, { ph: { value: bad, at: 27 } }); }], ['season', (block: Block, bad: unknown) => { Object.assign(block.known, { ph: { value: 7.3, at: bad } }); }]] as const)('loses only the run when the %s of a soil test is damaged', (_, damage) => {
    for (const bad of [{ toString: null }, null, [], '7']) {
      const run = structuredClone(old.run);
      damage(run.blocks[0] as Block, bad);
      expect(parseProfile(JSON.stringify({ ...old, note: 'mine', run })).profile).toMatchObject({ note: 'mine', runs: {} });
    }
  });
  it.each<readonly [string, (run: Record<string, unknown>, bad: unknown) => void]>([
    ['the season', (run, bad) => { run['season'] = bad; }], ['the roots', (run, bad) => { Object.assign((run['blocks'] as object[])[0] ?? {}, { roots: bad }); }],
    ['the room of ground that was sour', (run, bad) => { Object.assign((run['blocks'] as object[])[0] ?? {}, { room: bad, notes: [{ at: 5, kind: 'sour', value: 7.2 }] }); }],
    ['the season of planting', (run, bad) => { Object.assign((run['blocks'] as object[])[0] ?? {}, { planted: bad, notes: [{ at: 5, kind: 'sour', value: 7.2 }] }); }],
    ['what was dug', (run, bad) => { Object.assign((run['years'] as object[]).at(-1) ?? {}, { kg: bad }); Object.assign(run, { phase: 'market', crop: { black: 1, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' }, news: [{ what: 'Money back, with an apology', amount: -1_500 }] }); }],
    ['what was dug too late', (run, bad) => { Object.assign(run, { phase: 'market', crop: { black: 1, over: bad, unripe: 0, rival: 0, quality: 1, way: 'hire' }, news: [{ what: 'Money back, with an apology', amount: -1_500 }] }); }],
  ])('loses only the run when %s cannot even be made a number', (_, damage) => {
    for (const bad of [{ toString: null }, null, [], '3']) {
      const run = structuredClone(old.run) as unknown as Record<string, unknown>;
      damage(run, bad);
      expect(parseProfile(JSON.stringify({ ...old, note: 'mine', run })).profile).toMatchObject({ note: 'mine', runs: {} });
    }
  });
  // Hazel of the first spring from the best stock, which adds 28 to its room, and 28 seasons to grow in at 0.4 or more each.
  it.each([[30, 85, 68.2], [80, 85, 80], [30, 90, 73.2]])('takes the least that trees with roots %i and room %i would have by now without the sour ground', (roots, room, unsoured) => {
    const run = structuredClone(old.run);
    Object.assign(run.blocks[0] ?? {}, { roots, room, notes: [{ at: 5, kind: 'sour', value: 7.2 }] });
    expect(readRun({ ...old, run })?.blocks[0]?.unsoured).toBeCloseTo(unsoured, 9);
  });

  it('takes music and voices for wanted in a save from before there were any, and keeps its other settings', () => {
    const { music, voices, ...before } = kept.settings;
    expect([music, voices]).toEqual([false, true]);
    expect(parseProfile(JSON.stringify({ ...kept, settings: before })).profile.settings).toEqual({ ...before, music: true, voices: true });
    expect(reload(null).settings).toEqual(kept.settings);
  });
  it.each([[[]], [null], ['x'], [[null]], [[7]], [undefined]])('drops the run of a version 1 save whose ledger is %j, and only that', (years) => {
    expect(parseProfile(JSON.stringify({ ...old, run: { ...old.run, years } }))).toStrictEqual({ writable: true, profile: { ...read(old, null), settings: { ...old.settings, music: true, voices: true } } });
  });

  describe('at the wrong truffle that was passed off', () => {
    /** As the first release left it: all that was passed off counts as black, whether or not anybody noticed. */
    const passed = (outcome: 'caught' | 'away', change: (state: GameState) => void = () => undefined): GameState | null => {
      const run = structuredClone(old.run);
      Object.assign(run, { phase: 'event', seen: [...run.seen, 'wrong'], event: { id: 'wrong', step: 'told', choice: 2, outcome, right: false }, crop: { black: 5.3, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' }, news: outcome === 'caught' ? [{ what: 'Money back, with an apology', amount: -1_500 }] : [] });
      Object.assign(run.years.at(-1) ?? {}, { kg: 4.1 });
      change(run);
      return readRun({ ...old, run });
    };
    const market = (state: GameState): void => { Object.assign(state, { phase: 'market' as Phase, event: null }); };

    it.each([['when it is told', () => undefined], ['at the market after it', market]])('takes out of the basket what was found out, %s', (_, change) => {
      expect(passed('caught', change)?.crop).toEqual({ black: 3.9, small: 0, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' });
    });
    it.each([['when it is told', () => undefined], ['at the market after it', market]])('leaves in it what nobody noticed, %s', (_, change) => {
      expect(passed('away', change)?.crop?.black).toBe(5.3);
    });
    it('leaves alone a basket that has been sold', () => {
      expect(passed('caught', (state) => { Object.assign(state, { phase: 'work', event: null, crop: null }); })).toMatchObject({ phase: 'work', crop: null });
    });
    it('leaves alone a save of this version, which has put it right itself', () => {
      const run = { ...passed('caught'), crop: { black: 5.3, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' } };
      expect(readRun({ ...old, version: 3, run })?.crop?.black).toBe(5.3);
    });
  });

  describe('2, of the release in which one morning was the whole harvest', () => {
    // Written by that release: one orchard before a harvest and at each step of it.
    const { runs, ...rest } = JSON.parse(save2) as Omit<Profile, 'version' | 'runs'> & { version: number; runs: Readonly<Record<'before' | 'hunt' | 'wrong' | 'market' | 'sold', GameState & { harvested?: boolean }>> };
    const taken = (run: object): GameState => { const { profile, writable } = parseProfile(JSON.stringify({ ...rest, run })); const read = openRun(profile); if (read === null || !writable) throw new Error('dropped'); expect(profile.note).toBe('Lime first.'); return read; };
    const now = ({ harvested, ...run }: GameState & { harvested?: boolean }, more: object): object => { expect(harvested).toBeTypeOf('boolean'); return { ...run, wild: NO_VISITS(), farm: NO_FARM(), ...NO_STORIES, wishes: NO_WISHES(), ...named(run), lastEvent: run.event === null ? null : run.season, place: 'gisborne', ...unburnt({ crop: run.crop, blocks: run.blocks.map((block) => ({ ...block, last: null })) }), water: null, ...more }; };
    const every = runs.before.blocks.map(({ id }) => id);

    it('goes on with a winter in which nobody has looked yet', () => { expect(taken(runs.before)).toStrictEqual(now(runs.before, { hunted: [], sold: false })); });
    it('is back before the morning that it was left on, with the labour and the money', () => { expect(taken(runs.hunt)).toStrictEqual(taken(runs.before)); });
    it('is asked about the wrong truffle, and keeps the basket', () => { expect(taken(runs.wrong)).toStrictEqual(now(runs.wrong, { hunted: every, sold: false })); });
    it('still has to sell what it took to market', () => {
      const run = taken(runs.market), { cash } = run;
      expect(run).toStrictEqual(now(runs.market, { phase: 'work', hunted: every, sold: false }));
      apply(run, { type: 'sell' });
      expect(run.cash - cash).toBe(runs.sold.cash - runs.market.cash);
      expect(run.takings).toBeGreaterThan(0);
      expect({ ...run, takings: 0 }).toStrictEqual(taken(runs.sold));
    });
    it.each([['a day of work', 'before'], ['a morning out', 'hunt'], ['the market', 'market']] as const)('leaves the flies over the blocks that have a rich year, and over no other: %s', (_, when) => {
      const met = new Set<string>();
      for (let seed = 1; seed <= 20; seed += 1) {
        const run = { ...structuredClone(runs[when]), seed };
        run.blocks.forEach((block, id) => { block.flies = id % 5 !== 0; });
        for (const { id, flies } of taken(run).blocks) { const year = yieldOf(run, id); met.add(year); expect(flies, `seed ${seed}, block ${id}, ${year}`).toBe(id % 5 !== 0 && year === 'rich'); }
      }
      expect(met.size).toBe(3);
    });
    it('does not sell twice', () => { expect(taken(runs.sold)).toStrictEqual(now(runs.sold, { hunted: every, sold: true })); });
    it.each(['before', 'hunt', 'wrong', 'market', 'sold'] as const)('can be played to its end from %s', (when) => {
      const run = taken(runs[when]);
      expect(randomRun(run.seed, apply, run).phase).toBe('over');
    });
    it.each([['the ledger', { years: null }], ['the labour', { labour: 'x' }], ['the blocks', { blocks: null }], ['the news', { news: 7 }], ['the season', { season: 'x' }], ['the seed', { seed: null }]])('loses only the run when %s is damaged', (_, more) => {
      for (const run of Object.values(runs)) expect(parseProfile(JSON.stringify({ ...rest, run: { ...run, ...more } })).profile).toMatchObject({ runs: {}, note: 'Lime first.' });
    });
  });

  it('takes over a version 3 save unchanged, as one of the only place there was', () => {
    const third = JSON.parse(save3) as typeof old;
    expect([third.version, 'place' in third.run]).toEqual([3, false]);
    expect(parseProfile(save3)).toStrictEqual({ writable: true, profile: read(third, third.run) });
    const { gisborne } = parseProfile(save3).profile.runs;
    if (gisborne === undefined) expect.fail('dropped');
    expect(randomRun(gisborne.seed, apply, gisborne).phase).toBe('over');
  });
  it('does not hold a best winter against a place where nothing has been done', () => { expect(parseProfile(JSON.stringify({ ...old, run: null, bestKg: 0, wins: 0 })).profile).toMatchObject({ runs: {}, feats: {} }); });
  it.each<readonly [string, object]>([['at no known place', { place: 'nowhere' }], ['at a name that every table has', { place: 'toString' }], ['with no list of runs', { runs: 7 }], ['with a run under the name of no place', { runs: { nowhere: newGame(5) } }], ['with no list of what was done', { feats: [] }]])('of this one is mended where it is damaged: %s', (_, damage) => {
    const { profile, writable } = parseProfile(JSON.stringify({ ...withRun(kept, newGame(5)), ...damage }));
    expect(writable).toBe(true);
    expect(profile).toMatchObject({ place: 'gisborne', note: kept.note, bestKg: 12, wins: 1, runs: 'runs' in damage ? {} : { gisborne: { seed: 5 } } });
    expect(Object.keys(profile.runs)).toEqual('runs' in damage ? [] : ['gisborne']);
  });
  describe('knows of the stars', () => {
    const read = (more: object): Profile => parseProfile(JSON.stringify({ ...newProfile(), version: 5, stars: undefined, ...more })).profile;
    it.each([[50, ['full']], [49.9, undefined], [0, undefined]])('of older runs only what their best winter shows: %d kg', (bestKg, stars) => { expect(read({ feats: { gisborne: { bestKg, wins: 3 } } }).stars.gisborne).toEqual(stars); });
    it('of a run under way what it shows itself, and claims no other', () => {
      const run = newGame(5), won = (year: number, blocks: number): GameState => { const state = structuredClone(run); state.won = true; state.season = year * 4; state.years = Array.from({ length: year + 1 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })); for (const block of state.blocks.slice(0, blocks)) { block.tree = 'hazel'; block.stock = 'certified'; block.planted = 0; } return state; };
      expect([[8, 10], [9, 10], [8, 11], [9, 11]].map(([year = 0, blocks = 0]) => read({ runs: { gisborne: won(year, blocks) } }).stars)).toEqual([{ gisborne: ['early', 'small'] }, { gisborne: ['small'] }, { gisborne: ['early'] }, {}]);
      expect(read({ runs: { gisborne: { ...won(8, 5), won: false } } }).stars).toEqual({});
    });
    it('what was won, for good, and nothing that is no star', () => {
      const had = { ...kept, stars: { gisborne: ['early', 'small'], plenty: ['full'] } } as const; expect(parseProfile(JSON.stringify(had)).profile.stars).toEqual(had.stars);
      expect(withStars(had, { ...newGame(5), won: true, season: 36, bestKg: 60 }).stars).toEqual({ gisborne: ['early', 'full', 'small'], plenty: ['full'] }); expect(withStars(had, newGame(5))).toBe(had);
      for (const stars of [7, [], { gisborne: 'early' }, { gisborne: ['late', 3, null] }, { nowhere: ['early'] }]) expect(parseProfile(JSON.stringify({ ...kept, stars })).profile.stars).toEqual({});
    });
  });
  it.each([4, 5, 6])('puts nothing beside the orchard of a run of version %i', (version) => { const { farm, ...run } = newGame(5); expect(farm).toEqual(NO_FARM()); expect(parseProfile(JSON.stringify({ ...newProfile(), version, runs: { gisborne: run } })).profile.runs.gisborne).toStrictEqual(newGame(5)); });
  describe('knows of the animals', () => {
    it.each([4, 5])('nothing from a run of version %i, which goes on, and has them from its next season', (version) => {
      const { wild, ...run } = newGame(5), read = parseProfile(JSON.stringify({ ...newProfile(), version, runs: { gisborne: run } })).profile; expect(wild).toEqual(NO_VISITS()); expect(read.runs.gisborne).toStrictEqual(newGame(5)); expect(read.photos).toEqual({});
    });
    const photo = (marks: number, seed = 7) => ({ marks, seed, at: 3, close: true, place: 'gisborne' as const });
    it('the best picture of each kind, over all runs', () => {
      const run = (photos: GameState['wild']['photos']): GameState => { const state = newGame(5); state.wild = { ...state.wild, photos }; return state; }, once = withPhotos(newProfile(), run({ weka: photo(2), tui: photo(0) }));
      expect(once.photos).toEqual({ weka: photo(2), tui: photo(0) }); expect(withPhotos(once, run({ weka: photo(2, 9), tui: photo(0, 9) }))).toBe(once); expect(withPhotos(once, run({ weka: photo(3, 9) })).photos).toEqual({ weka: photo(3, 9), tui: photo(0) });
      expect(parseProfile(JSON.stringify(withRun(once, run({ weka: photo(4) })))).profile.photos).toEqual({ weka: photo(4), tui: photo(0) });
    });
    it.each([[7], [[]], [{ weka: 3 }], [{ weka: { ...photo(5) } }], [{ weka: { ...photo(2), at: 8 } }], [{ moa: photo(2) }]])('and drops what is no picture: %j', (photos) => { expect(parseProfile(JSON.stringify({ ...kept, photos })).profile).toMatchObject({ photos: {}, note: kept.note }); });
    it('and no run with an animal that there is not', () => {
      const run = newGame(5); while (run.wild.visit === null) { run.season += 1; visits(run); } run.season = 0; expect(reload(run).runs.gisborne).toEqual(run);
      for (const wild of [null, { ...run.wild, visit: { kind: 'moa', seed: 1 } }, { ...run.wild, empty: -1 }, { ...run.wild, photos: { weka: 1 } }]) expect(reload({ ...run, wild }).runs).toEqual({});
    });
  });
  it.each([9, 10, 11])('takes over a run of version %i, from which nothing was flown and where nothing had burnt', (version) => {
    for (const place of PLACE_IDS.filter((one) => one !== 'manjimup' && one !== 'quercy')) { const run = newGame(5, undefined, place), { box, danger, rope, beetles, ...older } = run, blocks = run.blocks.map(({ barren, tired, ...one }) => { expect([barren, tired]).toEqual([0, 0]); return one; }); expect([box, danger, rope, beetles]).toEqual([null, null, null, null]); expect(parseProfile(JSON.stringify({ ...newProfile(), version, place, runs: { [place]: { ...older, blocks } } })).profile.runs[place]).toStrictEqual(run); }
  });
  it('counts what a run came to for its place and in all', () => {
    const over = (more: object): GameState => ({ ...newGame(5), phase: 'over', ...more });
    const once = withFeats(newProfile(), over({ bestKg: 21, ending: 'won' })), twice = withFeats(once, over({ bestKg: 9, ending: 'short' }));
    expect(once).toEqual({ ...newProfile(), bestKg: 21, wins: 1, feats: { gisborne: { bestKg: 21, wins: 1 } } });
    expect(twice).toEqual(once);
  });
  it('counts as the best winter what has flown, where truffle is flown out', () => {
    const run = newGame(5, undefined, 'manjimup'), winter = { year: 5, soft: 0, flown: 0, home: 3, lost: 2, beside: 1, flights: 0, money: 0 }, over = (flown: number): GameState => ({ ...run, phase: 'over', ending: 'short', bestKg: 30, box: run.box === null ? null : { ...run.box, winters: [{ ...winter, flown, flights: 1 }, { ...winter, year: 6 }] } });
    expect(withFeats(newProfile(), over(12.5))).toMatchObject({ bestKg: 12.5, feats: { manjimup: { bestKg: 12.5, wins: 0 } } }); expect(withFeats(newProfile(), over(0))).toMatchObject({ bestKg: 0, feats: { manjimup: { bestKg: 0, wins: 0 } } });
  });

  it('opens the next place as soon as a run has won, whatever version saved it, and counts that run once', () => {
    const won = { ...newGame(5), won: true }, going = withRun(newProfile(), won); expect(isOpen(newProfile(), 'plenty')).toBe(false); expect(isOpen(withRun(newProfile(), newGame(5)), 'plenty')).toBe(false); expect(isOpen(going, 'plenty')).toBe(true);
    for (const [version, held] of [[3, { run: won }], [4, { runs: { gisborne: won }, feats: {} }]] as const) expect(isOpen(parseProfile(JSON.stringify({ ...old, version, bestKg: 0, wins: 0, ...held })).profile, 'plenty'), String(version)).toBe(true);
    const byBay = { ...newProfile(), feats: { gisborne: { bestKg: 40, wins: 3 } } }; expect(isOpen(byBay, 'canterbury')).toBe(false); expect(isOpen({ ...byBay, feats: { ...byBay.feats, plenty: { bestKg: 40, wins: 1 } } }, 'canterbury')).toBe(true);
    // Whoever had won the Bay before there was anything after it.
    const { painted, daily, ...before } = byBay, bay = { ...newGame(5, undefined, 'plenty'), won: true }; expect([painted, daily]).toEqual([false, null]);
    for (const version of [5, 6, 7, 8]) for (const held of [{ feats: { ...byBay.feats, plenty: { bestKg: 40, wins: 1 } } }, { place: 'plenty', runs: { plenty: bay } }]) expect(isOpen(parseProfile(JSON.stringify({ ...before, version, ...held })).profile, 'canterbury'), String(version)).toBe(true);
    expect(withFeats(going, { ...won, phase: 'over', ending: 'won' }).wins).toBe(1); expect(withFeats(going, won).wins).toBe(1);
  });
  it('opens Quercy to whoever has won at Manjimup, whether that run is over or goes on', () => {
    const mine = { bestKg: 40, wins: 1 }, over = { ...newProfile(), feats: { manjimup: mine } }, going = withRun({ ...newProfile(), place: 'manjimup' }, { ...newGame(5, undefined, 'manjimup'), won: true });
    expect([isOpen(newProfile(), 'quercy'), isOpen({ ...newProfile(), feats: { canterbury: mine } }, 'quercy'), isOpen(withRun({ ...newProfile(), place: 'manjimup' }, newGame(5, undefined, 'manjimup')), 'quercy')]).toEqual([false, false, false]);
    expect([isOpen(over, 'quercy'), isOpen(going, 'quercy')]).toEqual([true, true]);
  });
  describe('with a run at each of two places', () => {
    const won = { ...kept, feats: { gisborne: { bestKg: 21, wins: 1 } } }, there = newGame(9, undefined, 'plenty'), here = newGame(5), both = withRun({ ...withRun(won, here), place: 'plenty' }, there), again = (profile: Profile): Profile => parseProfile(JSON.stringify(profile)).profile;
    it('keeps both, and the place that was open', () => { expect(again(both)).toEqual(both); expect(openRun(again(both))).toEqual(there); expect(openRun({ ...again(both), place: 'gisborne' })).toEqual(here); });
    it('replaces and clears one, and leaves the other alone', () => {
      const next = newGame(11, undefined, 'plenty');
      expect(again(withRun(both, next)).runs).toEqual({ gisborne: here, plenty: next });
      expect(again(withRun(both, null)).runs).toEqual({ gisborne: here });
      expect(again(withRun({ ...both, place: 'gisborne' }, null)).runs).toEqual({ plenty: there });
    });
    it('counts a win where it was won', () => {
      const profile = again(withFeats(both, { ...there, phase: 'over', ending: 'won', bestKg: 14 }));
      expect(profile.feats).toEqual({ gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 14, wins: 1 } }); expect(profile.runs).toEqual(both.runs);
    });
    it('drops a run that lies under the name of another place, or is damaged, and keeps the good one', () => {
      expect(parseProfile(JSON.stringify({ ...both, runs: { gisborne: here, plenty: { ...there, blocks: [] } } })).profile.runs).toEqual({ gisborne: here });
      expect(parseProfile(JSON.stringify({ ...both, runs: { gisborne: there, plenty: there } })).profile.runs).toEqual({ plenty: there });
    });
  });

  it('lets the run of a version 1 save be played to the end, and saved on the way', () => {
    const { profile } = parseProfile(save1), first = openRun(profile);
    if (first === null) expect.fail('dropped');
    let saves = 0;
    const end = randomRun(first.seed, (state, command) => {
      apply(state, command);
      if (state.phase === 'over') return;
      const text = JSON.stringify(withRun(profile, state));
      expect(JSON.parse(text)).toHaveProperty('version', 18);
      expect(openRun(parseProfile(text).profile)).toStrictEqual(state);
      saves += 1;
    }, first);
    expect(end.phase).toBe('over');
    expect(saves).toBeGreaterThan(0);
  });

  it.each(COMPANIONS)('is one the older release leaves alone, with a %s', (name) => {
    const run = { ...rich(), dog: { name, called: 'Señor 犬', schooling: 1, bond: 3, lessons: 0, played: false } };
    const written = JSON.parse(JSON.stringify(withRun(newProfile(), run))) as { version: unknown };
    // The one before this reads up to 3.
    expect(isWhole(written.version, 4)).toBe(true);
  });

  it('takes only version 1 for what the first release wrote, however many come after', () => {
    // A field that a later version lacks is for that version to fill. What it does know must stay as it is.
    const state = newGame(1); block(state, 0, { tree: 'hazel', stock: 'certified', planted: 0, roots: 20, room: 90, unsoured: 85, notes: [{ at: 0, kind: 'sour', value: 6 }] });
    const before = structuredClone(state);
    for (const version of [2, 3]) expect(runOf(version, state)).toEqual(state);
    for (const version of [4, 5, 6, 7, 8]) expect(runOf(version, state)).toStrictEqual(state);
    expect(runOf(9, state)).toStrictEqual(state); expect(runOf(14, state)).toStrictEqual(state); expect(runOf(17, state)).toStrictEqual(state); expect(runOf(18, state)).toBe(state);
    expect(state).toEqual(before);
    for (const version of [1, 0, 1.5, '2', null, undefined]) expect((runOf(version, state) as GameState).blocks[0]?.unsoured).toBeLessThan(85);
  });
  it('takes a run of versions 5 to 8 for one with a pump, at both places that there were', () => {
    for (const version of [5, 6, 7, 8]) for (const place of ['gisborne', 'plenty'] as const) {
      const state = newGame(3, undefined, place), { water, ...before } = state; expect(water).toBeNull();
      const { painted, ...rest } = kept; expect(painted).toBe(false);
      expect(parseProfile(JSON.stringify({ ...rest, version, place, runs: { [place]: before } }))).toStrictEqual({ writable: true, profile: { ...kept, place, runs: { [place]: state } } });
    }
  });
  it('goes up with every new place, as an older release would drop the run there', () => {
    // Whoever opens a place puts it here, with the version that first knew it.
    const since: Readonly<Record<PlaceId, number>> = { gisborne: 1, plenty: 5, canterbury: 9, manjimup: 13, quercy: 17, teruel: 18 };
    expect(Object.keys(since)).toEqual(expect.arrayContaining([...PLACE_IDS])); expect(newProfile().version).toBeGreaterThanOrEqual(Math.max(...PLACE_IDS.map((place) => since[place])));
  });
  it('gives a run of version 9 the name to start with and no wish yet, and leaves it its water', () => {
    for (const name of COMPANIONS) {
      const state = newGame(3, undefined, 'canterbury'); apply(state, { type: 'bid', lots: 2, offer: 2 }); state.dog = { ...newDog(name), schooling: 2 };
      const { wishes, dog, ...before } = state, { called, ...unnamed } = dog; expect([wishes.open.length, called]).toEqual([2, COMPANION_NAMES[name]]); expect(before.water?.lots).toBe(2);
      const { profile } = parseProfile(JSON.stringify({ ...newProfile(), version: 9, place: 'canterbury', runs: { canterbury: { ...before, dog: unnamed } } }));
      expect(profile.runs.canterbury).toEqual({ ...state, wishes: NO_WISHES() });
    }
  });
  it('leaves a save of a later version alone', () => {
    expect(parseProfile(JSON.stringify({ ...kept, version: 19 }))).toStrictEqual({ writable: false, profile: newProfile() });
  });
});

describe('an evening away from the orchards', () => {
  const round = (island: unknown): unknown => parseProfile(JSON.stringify({ ...newProfile(), island })).profile.island, been = { best: 8, evenings: 3 };
  /** Evenings of many lengths, some of them left while a truffle was being lifted. */
  const evenings = Array.from({ length: 300 }, (_, seed) => { let now = newEvening(seed); for (let step = 0; step < seed % 40 && !isDone(now); step += 1) { const { over, lifting } = seen(now); now = over ? goOn(now) : lifting !== null ? lift(now, step % 3 === 0) : dig(now, Array.from({ length: BLOCKS }, (_, i) => (i * 7 + seed) % BLOCKS).find((at) => canDig(now, at)) ?? 0); } return now; });
  it('goes on as it was left, at any dig, also in the middle of a lift', () => {
    expect(evenings.some((one) => seen(one).lifting !== null)).toBe(true); expect(evenings.some(isDone)).toBe(true);
    for (const evening of evenings) expect(round({ evening, ...been })).toStrictEqual({ evening, ...been });
  });
  it('is dropped alone where it could not have gone like that', () => {
    const one = evenings.find((evening) => evening.digs.length === 2 && (evening.digs[0] ?? []).some(({ torn }) => torn === true) && (evening.digs[1]?.length ?? 0) > 1); if (one === undefined) expect.fail('no such evening');
    const first = [...one.digs[0] ?? []], second = [...one.digs[1] ?? []], found = first.findIndex(({ torn }) => torn === true), empty = first.findIndex(({ at }) => !buriedIn(one.seed, 0).some((lies) => lies.at === at)), his = seen(one, 0).holes.find(({ by }) => by === 'ferris')?.at ?? -1, change = (i: number, by: object): object[] => first.map((dug, n) => (n === i ? { ...dug, ...by } : dug));
    expect([found, empty, his].every((i) => i >= 0)).toBe(true);
    const bad: unknown[] = [{ ...one, seed: -1 }, { ...one, seed: 0.5 }, { ...one, digs: [] }, { ...one, digs: 3 }, { ...one, digs: [first, 3] }, { ...one, digs: [change(found, { torn: null }), second] }, { ...one, digs: [change(empty, { torn: true }), second] }, { ...one, digs: [change(empty, { torn: null }), second] }, { ...one, digs: [change(0, { torn: 'no' }), second] }, { ...one, digs: [change(0, { at: 20 }), second] }, { ...one, digs: [change(0, { at: '1' }), second] }, { ...one, digs: [[...first, first[0]], second] }, { ...one, digs: [[...first.slice(0, 1), { at: his, torn: false }], []] }, { ...one, digs: [first.slice(0, 1), second] }, { ...one, digs: [first, [], second] }, { ...one, digs: [[first[empty], first[empty]]] }, null, 'x', {}];
    for (const evening of bad) expect(round({ evening, ...been }), JSON.stringify(evening)).toStrictEqual({ evening: null, ...been });
    const run = newGame(3), { profile } = parseProfile(JSON.stringify({ ...withRun(newProfile(), run), island: { evening: bad[0], ...been } })); expect(openRun(profile)).toEqual(run);
  });
  it('was never there in an older save, and no number is kept that no evening leads to', () => {
    const { island, ...older } = newProfile(); expect(island).toEqual(NOWHERE); expect(parseProfile(JSON.stringify({ ...older, version: 10 })).profile).toStrictEqual(newProfile());
    for (const [best, times, kept] of [[10, 3, [0, 3]], [9, 1, [9, 1]], [4, 0, [0, 0]], [-1, 2, [0, 2]], [3, 1.5, [0, 0]]] as const) expect(round({ evening: null, best, evenings: times })).toEqual({ evening: null, best: kept[0], evenings: kept[1] });
    for (const none of [3, null, []]) expect(round(none)).toEqual(NOWHERE);
  });
  it('keeps the best picture of the bird there, which is of no orchard', () => {
    const photo = { marks: 2, seed: 5, at: 1, close: false, place: null } as const, had = withPuffin(newProfile(), photo); expect(had.photos).toEqual({ puffin: photo }); expect(parseProfile(JSON.stringify(had)).profile).toStrictEqual(had);
    expect(withPuffin(had, { ...photo, seed: 6 })).toBe(had); expect(withPuffin(had, { ...photo, marks: 3 }).photos.puffin?.marks).toBe(3);
    for (const photos of [{ puffin: { ...photo, place: 'gisborne' } }, { tui: photo }, { puffin: { ...photo, marks: 5 } }]) expect(parseProfile(JSON.stringify({ ...newProfile(), photos })).profile.photos).toEqual({});
    expect(isRun({ ...newGame(3), wild: { ...NO_VISITS(), photos: { puffin: photo } } })).toBe(false);
  });
});

describe('the sign at the gates', () => {
  const found = { ...newGame(5), firstTruffle: 19 };
  it('is painted once a truffle has been found, at any place', () => {
    expect(isPainted(newProfile())).toBe(false); expect(isPainted(withRun(newProfile(), newGame(5)))).toBe(false);
    expect(isPainted(withRun(newProfile(), found))).toBe(true); expect(isPainted({ ...newProfile(), bestKg: 0.4 })).toBe(true);
    const elsewhere: Profile = { ...withRun(newProfile(), found), place: 'plenty' }; expect(isPainted(elsewhere)).toBe(true);
  });
  it('stays painted when the run with that truffle is given up, and in the save after it', () => {
    for (const next of [null, newGame(6)]) {
      const after = withRun(withRun(newProfile(), found), next); expect([after.bestKg, isPainted(after)]).toEqual([0, true]);
      expect(isPainted(withRun(parseProfile(JSON.stringify(after)).profile, newGame(7)))).toBe(true);
    }
  });
});
it.each([11, 12, 13, 14])('goes on with an evening on the island and with a run beside it, from a save of version %i', (version) => {
  const run = newGame(3), { rope, beetles, ...unroped } = run, { box, danger, ...older } = unroped, island = { evening: newEvening(3), best: 8, evenings: 2 }; expect([box, danger, rope, beetles]).toEqual([null, null, null, null]);
  const saved = { ...(version >= 12 ? unroped : older), blocks: run.blocks.map(({ barren, tired, ...one }) => { expect([barren, tired]).toEqual([0, 0]); return version >= 12 ? { ...one, barren } : one; }) };
  const { profile, writable } = parseProfile(JSON.stringify({ ...newProfile(), version, island, runs: { gisborne: saved } })); expect([writable, profile.version]).toEqual([true, 18]); expect(profile.island).toStrictEqual(island); expect(openRun(profile)).toStrictEqual(run);
});
it('opens the island by the same rule as an orchard, also for an older save, and changes nothing else in it', () => {
  const won = { bestKg: 40, wins: 1 }, two = { gisborne: won, plenty: won }, dry = { ...newGame(5, undefined, 'canterbury'), won: true };
  expect(isOpen(newProfile(), AWAY)).toBe(false); expect(isOpen({ ...newProfile(), feats: { ...two, canterbury: { bestKg: 12, wins: 0 } } }, AWAY)).toBe(false); expect(isOpen({ ...newProfile(), feats: { canterbury: won } }, AWAY)).toBe(true); expect(isOpen(withRun({ ...newProfile(), place: 'canterbury' }, dry), AWAY)).toBe(true);
  const before = { ...newProfile(), island: undefined, version: 10, feats: { ...two, canterbury: won }, runs: { canterbury: dry }, orchards: 4, stars: {} } as unknown as Profile, read = parseProfile(JSON.stringify(before));
  expect(read.writable).toBe(true); expect(isOpen(read.profile, AWAY)).toBe(true); expect(read.profile.island).toEqual(NOWHERE); expect([read.profile.feats, read.profile.orchards, read.profile.runs.canterbury]).toEqual([before.feats, 4, dry]);
});
it.each([12, 13])('takes over a run of version %i, whose basket has nothing counted as small, with an empty kitchen, at every place', (version) => {
  for (const [place, laden] of [...PLACE_IDS.map((one) => [one, false] as const), ['gisborne', true], ['plenty', true]] as const) {
    const run = newGame(5, undefined, place); if (laden) Object.assign(run, { season: 7, years: [0, 1].map((year) => ({ ...run.years[0], year })), crop: { black: 3, small: 0, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' } });
    const { batch, ...farm } = run.farm, { small, ...crop } = run.crop ?? { small: 0 }; expect([batch, small]).toEqual([null, 0]);
    const { profile, writable } = parseProfile(JSON.stringify({ ...newProfile(), version, place, runs: { [place]: { ...run, farm, crop: run.crop === null ? null : crop } } })); expect(writable).toBe(true); expect(openRun(profile)).toStrictEqual(run);
  }
});
