import { describe, expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { isWhole } from '@game/check';
import { COMPANIONS, GOAL, LAST_SEASON } from '@game/content';
import { yieldOf } from '@game/ground';
import { newGame, type Carry } from '@game/newGame';
import type { Block, GameState, Phase } from '@game/state';
import { apply } from '@game/step';
import { randomRun } from '@game/testing';
import save1 from './__fixtures__/save-1.json?raw';
import save2 from './__fixtures__/save-2.json?raw';
import { newProfile, parseProfile, runOf, type Profile } from './profile';

const carry: Carry = { cash: 4_000, reputation: 1, mudge: true };
const kept: Profile = { ...newProfile(), settings: { sound: false, music: false, voices: true, patient: true, large: true, calm: true }, pages: ['brule'], unread: ['brule'], note: 'Lime first.', orchards: 3, bestKg: 12, wins: 1, carry };
const reload = (run: unknown): Profile => parseProfile(JSON.stringify({ ...kept, run })).profile;

const year = (n: number): GameState['years'][number] => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 });
const event: GameState['event'] = { id: 'pigs', step: 'ask', choice: -1, outcome: '', right: false };
const block = (state: GameState, id: number, more: object): void => { Object.assign(state.blocks[id] ?? {}, more); };

/** The second winter, with a block that was searched in the first. */
const searched = (state: GameState, last: object, more: object = {}): void => { state.season = 7; state.years.push(year(1)); block(state, 0, { tree: 'hazel', stock: 'diy', planted: 0, last: { at: 3, kg: 0, way: 'rake', ...last }, ...more }); };
const CROP = { black: 1, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' } as const;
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
  'a lifeline after the last winter': (s) => { s.phase = 'lifeline'; s.season = LAST_SEASON; s.years = Array.from({ length: 11 }, (_, i) => year(i)); },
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
    expect(reload(state).run).toStrictEqual(state);
  }
});

/** A run with something in every field and list, so that none goes untried. */
function rich(): GameState {
  const state = newGame(5), reading = { value: 7, at: 0 }, range = { lo: 1, hi: 2, at: 0 };
  Object.assign(state, {
    season: 3, hunted: [0], phase: 'event', event: { ...event }, seen: ['pigs'], cards: ['honey'], dealt: ['sleep'], tale: ['storm'], news: [{ what: 'Upkeep', amount: -700 }], storm: 14, start: 0, ferris: 0, firstTruffle: 0, lifeline: 'coop', ending: 'short',
    dog: { name: 'mudge', schooling: 1, bond: 3, lessons: 0, played: false }, crop: { black: 1, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' },
  });
  state.perks.forecast = 'dry';
  block(state, 0, { tree: 'hazel', stock: 'certified', planted: 0, last: { at: 3, kg: 0.4, way: 'hire' }, known: { ph: { ...reading, added: 0.3 }, water: reading, roots: range, rival: range, mating: reading }, notes: [{ at: 0, kind: 'planted', value: 6 }] });
  return state;
}
/** The way to every value in it that holds no others. */
const leaves = (value: unknown, path: readonly string[] = []): (readonly string[])[] =>
  typeof value === 'object' && value !== null ? Object.entries(value).flatMap(([key, inner]) => leaves(inner, [...path, key])) : [path];

describe('a saved run', () => {
  it('is kept when sound', () => {
    expect(reload(newGame(5))).toEqual({ ...kept, run: newGame(5) });
  });

  it.each(Object.entries(DAMAGE))('is dropped alone when it has %s', (_, damage) => {
    const run = newGame(5);
    damage(run);
    expect(reload(run)).toEqual({ ...kept, run: null });
  });

  it('is dropped alone when any one field of it is of the wrong kind or missing', () => {
    expect(reload(rich())).toEqual({ ...kept, run: rich() });
    for (const path of leaves(rich())) {
      for (const how of ['wrong', 'missing'] as const) {
        const run = rich(), keys = [...path], last = keys.pop() ?? '';
        const holder = keys.reduce((inner, key) => inner[key] as Record<string, unknown>, run as unknown as Record<string, unknown>);
        if (how === 'missing') Reflect.deleteProperty(holder, last); else holder[last] = typeof holder[last] === 'string' ? 7 : 'x';
        expect(reload(run), `${path.join('.')} ${how}`).toEqual({ ...kept, run: null });
      }
    }
  });

  it('keeps a note of too much lime', () => {
    const run = rich();
    block(run, 0, { notes: [{ at: 8, kind: 'limed', value: 2 }] });
    expect(reload(run)).toEqual({ ...kept, run });
  });

  it.each(COMPANIONS)('keeps its %s', (name) => {
    const run = { ...rich(), dog: { name, schooling: 1, bond: 3, lessons: 0, played: false } };
    expect(reload(run)).toEqual({ ...kept, run });
  });

  it.each(['ferret', 'toString', 'hire', ''])('is dropped alone when its companion is called %j', (name) => {
    expect(reload({ ...rich(), dog: { name, schooling: 1, bond: 3, lessons: 0, played: false } })).toEqual({ ...kept, run: null });
  });

  it.each([[{}], [[]], ['x']])('is dropped alone when it is %j', (run) => {
    expect(reload(run)).toEqual({ ...kept, run: null });
  });

  it('comes back exactly as it was from every state met in whole runs of anything pressed', () => {
    const phases = new Set<Phase>();
    let steps = 0, last: Phase | null = null;
    const look = (seed: number, state: GameState): void => {
      const { run } = reload(state), where = `seed ${seed}, season ${state.season}, ${state.phase}`;
      if (run === null) expect.fail(`dropped: ${where}`);
      // Strictly, so that a field that JSON drops or changes shows. It is slow, so not at every step of the same phase.
      if (state.phase !== last || steps % 10 === 0) expect(run, where).toStrictEqual(state);
      phases.add(state.phase); last = state.phase; steps += 1;
    };
    for (let seed = 0; seed < 40; seed += 1) {
      // Few runs are ever won by chance, so every other seed begins with the crop that wins already seen.
      const from = Object.assign(newGame(seed), seed % 2 === 0 ? {} : { bestKg: GOAL.kg });
      look(seed, from);
      randomRun(seed, (state, command) => { apply(state, command); look(seed, state); }, from);
    }
    expect([...phases].sort()).toEqual(['evening', 'event', 'hunt', 'lifeline', 'over', 'won', 'work']);
  });
});

describe('the version of a save', () => {
  // Written by the release that knew only Mudge.
  const old = JSON.parse(save1) as Omit<Profile, 'version'> & { version: number; run: GameState };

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
    expect(parseProfile(save1)).toStrictEqual({ writable: true, profile: { ...old, version: 3, settings: { ...old.settings, music: true, voices: true }, run: { ...run, years, blocks, phase: 'work', labour: run.labour + 2, hunted: [], sold: false, start: null, crop: null } } });
  });

  it.each([['just past the limit', 8.31, 8.3, 8.4], ['just short of it', 7.47, 7.5, 7.4], ['well within', 7.93, 7.9, 7.9], ['older than the ground is now', 8.1, 8.3, 8.3]])('reads anew what it noted of ground %s', (_, ph, noted, read) => {
    const run = structuredClone(old.run);
    Object.assign(run.blocks[0] ?? {}, { ph, known: { ...run.blocks[0]?.known, ph: { value: noted, at: 30 } } });
    expect(parseProfile(JSON.stringify({ ...old, run })).profile.run?.blocks[0]?.known.ph).toEqual({ value: read, at: 30, added: 0 });
  });
  // Its season is 31. The rain takes 0.013 a season.
  it.each([
    ['nothing', 7.3, 27, 7.25, 3, 0], ['a top-up', 7.3, 27, 7.55, 3, 0.3], ['two of them', 7.3, 27, 7.85, 3, 0.6], ['a top-up in the season of the test, and after it', 7.3, 31, 7.6, 3, 0.3], ['one before it', 7.3, 31, 7.32, 3, 0],
    ['three dressings and as many top-ups, over many years', 6, 0, 8.3, 3, 2.7], ['less than a portion, up to the most that the ground takes', 8.4, 27, 8.59, 3, 0], ['nothing, on bare ground that never had any', 6, 0, 6.02, 0, 0], ['two cards, which are not worth a portion', 7.3, 27, 7.408, 3, 0], ['a top-up of ground that the test had rounded up', 7.3, 27, 7.498, 3, 0.3],
  ] as const)('goes on from the last soil test with the lime that was put on since: %s', (_, value, at, ph, doses, added) => {
    const run = structuredClone(old.run);
    expect(run.season).toBe(31);
    Object.assign(run.blocks[0] ?? {}, { ph, doses, known: { ...run.blocks[0]?.known, ph: { value, at } } });
    expect(parseProfile(JSON.stringify({ ...old, run })).profile.run?.blocks[0]?.known.ph).toEqual({ value, at, added });
  });
  it.each([['ph', (block: Block, bad: unknown) => { Object.assign(block, { ph: bad }); }], ['value', (block: Block, bad: unknown) => { Object.assign(block.known, { ph: { value: bad, at: 27 } }); }], ['season', (block: Block, bad: unknown) => { Object.assign(block.known, { ph: { value: 7.3, at: bad } }); }]] as const)('loses only the run when the %s of a soil test is damaged', (_, damage) => {
    for (const bad of [{ toString: null }, null, [], '7']) {
      const run = structuredClone(old.run);
      damage(run.blocks[0] as Block, bad);
      expect(parseProfile(JSON.stringify({ ...old, note: 'mine', run })).profile).toMatchObject({ note: 'mine', run: null });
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
      expect(parseProfile(JSON.stringify({ ...old, note: 'mine', run })).profile).toMatchObject({ note: 'mine', run: null });
    }
  });
  // Hazel of the first spring from the best stock, which adds 28 to its room, and 28 seasons to grow in at 0.4 or more each.
  it.each([[30, 85, 68.2], [80, 85, 80], [30, 90, 73.2]])('takes the least that trees with roots %i and room %i would have by now without the sour ground', (roots, room, unsoured) => {
    const run = structuredClone(old.run);
    Object.assign(run.blocks[0] ?? {}, { roots, room, notes: [{ at: 5, kind: 'sour', value: 7.2 }] });
    expect(parseProfile(JSON.stringify({ ...old, run })).profile.run?.blocks[0]?.unsoured).toBeCloseTo(unsoured, 9);
  });

  it('takes music and voices for wanted in a save from before there were any, and keeps its other settings', () => {
    const { music, voices, ...before } = kept.settings;
    expect([music, voices]).toEqual([false, true]);
    expect(parseProfile(JSON.stringify({ ...kept, settings: before })).profile.settings).toEqual({ ...before, music: true, voices: true });
    expect(reload(null).settings).toEqual(kept.settings);
  });
  it.each([[[]], [null], ['x'], [[null]], [[7]], [undefined]])('drops the run of a version 1 save whose ledger is %j, and only that', (years) => {
    expect(parseProfile(JSON.stringify({ ...old, run: { ...old.run, years } }))).toStrictEqual({ writable: true, profile: { ...old, version: 3, settings: { ...old.settings, music: true, voices: true }, run: null } });
  });

  describe('at the wrong truffle that was passed off', () => {
    /** As the first release left it: all that was passed off counts as black, whether or not anybody noticed. */
    const passed = (outcome: 'caught' | 'away', change: (state: GameState) => void = () => undefined): Profile['run'] => {
      const run = structuredClone(old.run);
      Object.assign(run, { phase: 'event', seen: [...run.seen, 'wrong'], event: { id: 'wrong', step: 'told', choice: 2, outcome, right: false }, crop: { black: 5.3, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' }, news: outcome === 'caught' ? [{ what: 'Money back, with an apology', amount: -1_500 }] : [] });
      Object.assign(run.years.at(-1) ?? {}, { kg: 4.1 });
      change(run);
      return parseProfile(JSON.stringify({ ...old, run })).profile.run;
    };
    const market = (state: GameState): void => { Object.assign(state, { phase: 'market' as Phase, event: null }); };

    it.each([['when it is told', () => undefined], ['at the market after it', market]])('takes out of the basket what was found out, %s', (_, change) => {
      expect(passed('caught', change)?.crop).toEqual({ black: 3.9, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' });
    });
    it.each([['when it is told', () => undefined], ['at the market after it', market]])('leaves in it what nobody noticed, %s', (_, change) => {
      expect(passed('away', change)?.crop?.black).toBe(5.3);
    });
    it('leaves alone a basket that has been sold', () => {
      expect(passed('caught', (state) => { Object.assign(state, { phase: 'work', event: null, crop: null }); })).toMatchObject({ phase: 'work', crop: null });
    });
    it('leaves alone a save of this version, which has put it right itself', () => {
      const run = { ...passed('caught'), crop: { black: 5.3, over: 0.2, unripe: 0, rival: 0, quality: 1, way: 'hire' } };
      expect(parseProfile(JSON.stringify({ ...old, version: 3, run })).profile.run?.crop?.black).toBe(5.3);
    });
  });

  describe('2, of the release in which one morning was the whole harvest', () => {
    // Written by that release: one orchard before a harvest and at each step of it.
    const { runs, ...rest } = JSON.parse(save2) as Omit<Profile, 'version' | 'run'> & { version: number; runs: Readonly<Record<'before' | 'hunt' | 'wrong' | 'market' | 'sold', GameState & { harvested?: boolean }>> };
    const taken = (run: object): GameState => { const { profile, writable } = parseProfile(JSON.stringify({ ...rest, run })); if (profile.run === null || !writable) throw new Error('dropped'); expect(profile.note).toBe('Lime first.'); return profile.run; };
    const now = ({ harvested, ...run }: GameState & { harvested?: boolean }, more: object): object => { expect(harvested).toBeTypeOf('boolean'); return { ...run, blocks: run.blocks.map((block) => ({ ...block, last: null })), ...more }; };
    const every = runs.before.blocks.map(({ id }) => id);

    it('goes on with a winter in which nobody has looked yet', () => { expect(taken(runs.before)).toStrictEqual(now(runs.before, { hunted: [], sold: false })); });
    it('is back before the morning that it was left on, with the labour and the money', () => { expect(taken(runs.hunt)).toStrictEqual(taken(runs.before)); });
    it('is asked about the wrong truffle, and keeps the basket', () => { expect(taken(runs.wrong)).toStrictEqual(now(runs.wrong, { hunted: every, sold: false })); });
    it('still has to sell what it took to market', () => {
      const run = taken(runs.market), { cash } = run;
      expect(run).toStrictEqual(now(runs.market, { phase: 'work', hunted: every, sold: false }));
      apply(run, { type: 'sell' });
      expect(run.cash - cash).toBe(runs.sold.cash - runs.market.cash);
      expect(run).toStrictEqual(taken(runs.sold));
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
      for (const run of Object.values(runs)) expect(parseProfile(JSON.stringify({ ...rest, run: { ...run, ...more } })).profile).toMatchObject({ run: null, note: 'Lime first.' });
    });
  });

  it('lets the run of a version 1 save be played to the end, and saved on the way', () => {
    const { profile } = parseProfile(save1);
    if (profile.run === null) expect.fail('dropped');
    let saves = 0;
    const end = randomRun(profile.run.seed, (state, command) => {
      apply(state, command);
      if (state.phase === 'over') return;
      const text = JSON.stringify({ ...profile, run: state });
      expect(JSON.parse(text)).toHaveProperty('version', 3);
      expect(parseProfile(text).profile.run).toStrictEqual(state);
      saves += 1;
    }, profile.run);
    expect(end.phase).toBe('over');
    expect(saves).toBeGreaterThan(0);
  });

  it.each(COMPANIONS)('is one the older release leaves alone, with a %s', (name) => {
    const run = { ...rich(), dog: { name, schooling: 1, bond: 3, lessons: 0, played: false } };
    const written = JSON.parse(JSON.stringify({ ...newProfile(), run })) as { version: unknown };
    expect(isWhole(written.version, 2)).toBe(true);
  });

  it('takes only version 1 for what the first release wrote, however many come after', () => {
    // A field that a later version lacks is for that version to fill. What it does know must stay as it is.
    const state = newGame(1); block(state, 0, { tree: 'hazel', stock: 'certified', planted: 0, roots: 20, room: 90, unsoured: 85, notes: [{ at: 0, kind: 'sour', value: 6 }] });
    const before = structuredClone(state);
    for (const version of [2, 3, 4]) expect(runOf(version, state)).toBe(state);
    expect(state).toEqual(before);
    for (const version of [1, 0, 1.5, '2', null, undefined]) expect((runOf(version, state) as GameState).blocks[0]?.unsoured).toBeLessThan(85);
  });
  it('leaves a save of a later version alone', () => {
    expect(parseProfile(JSON.stringify({ ...kept, version: 4 }))).toStrictEqual({ writable: false, profile: newProfile() });
  });
});
