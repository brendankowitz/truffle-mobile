/** Each wish by itself: what counts for it, what it brings, and that nothing hidden shows in it. */
import { describe, expect, it } from 'vitest';
import { newDog } from './cards';
import { lastSeasonOf, PLACE_IDS, WISH, WISH_IDS, type WishId } from './content';
import { newGame } from './newGame';
import { isRun } from './saved';
import type { Block, GameState } from './state';
import { apply, billOf, isLimeHalf } from './step';
import { haveOf, isMet, isSure, pagesFound, RULES, wishesEnd, wishesOpen } from './wishes';

const block = (state: GameState, id: number, change: Partial<Block> = {}): Block => { const one = state.blocks[id]; if (one === undefined) throw new Error('no such block'); return Object.assign(one, change); };
/** A grown orchard in which only this one is open. */
const asked = (id: WishId, season: number, change: Partial<GameState> = {}): GameState => { const state = Object.assign(newGame(5), { season, firstTruffle: 15, cash: 20_000, labour: 6, hunted: [], wishes: { open: [{ id, since: season - (season % 4), count: 0 }], done: [], gone: [], half: false } }, change); for (const one of state.blocks) Object.assign(one, { tree: 'hazel', stock: 'certified', planted: 0, roots: 60 }); return state; }
const have = (state: GameState): number => { const [wish] = state.wishes.open; return wish === undefined ? -1 : haveOf(state, wish); };
const ids = ({ wishes }: GameState): WishId[] => wishes.open.map(({ id }) => id);

describe('the two that are open', () => {
  it('are there from the first day, of two people, and never more than two, nor one twice', () => {
    for (let seed = 1; seed <= 150; seed += 1) {
      const state = newGame(seed); expect(state.wishes.open).toHaveLength(WISH.open); const [a, b] = ids(state); if (a === undefined || b === undefined) expect.fail('two'); expect(RULES[a].who).not.toBe(RULES[b].who);
      for (state.season = 1; state.season < 40; state.season += 1) { state.phase = 'work'; wishesEnd(state); wishesOpen(state); const all = [...ids(state), ...state.wishes.done]; expect(ids(state).length).toBeLessThanOrEqual(WISH.open); expect(new Set(all).size).toBe(all.length); }
    }
  });
  it('come from a chance of their own, so that a run goes as it would without them', () => {
    for (let seed = 1; seed <= 20; seed += 1) { const state = newGame(seed), { rng } = state; state.wishes = { open: [], done: [], gone: [], half: false }; wishesOpen(state); expect(state.rng).toBe(rng); }
  });
  it('wait for spring when one is granted, and make way at once when one cannot be done any more', () => {
    const state = asked('soil', 21); for (const id of [0, 1, 2]) block(state, id, { known: { ...block(state, id).known, ph: { value: 7.9, at: 21, added: 0 } } });
    wishesEnd(state); expect(state.wishes.done).toEqual(['soil']); state.season = 22; wishesOpen(state); expect(ids(state)).toEqual([]); state.season = 24; wishesOpen(state); expect(ids(state)).toHaveLength(1);
    const gone = asked('jar', 21); Object.assign(gone.farm, { places: [null, null] }); gone.farm.jars = 0; wishesOpen(gone); expect(ids(gone)).toHaveLength(1); expect(ids(gone)).not.toContain('jar'); expect([gone.wishes.done, gone.tale.filter((id) => id.startsWith('wish'))]).toEqual([[], []]);
  });
  it('are never one that is done already, nor one that nobody has the means for', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const state = newGame(seed); expect(ids(state)).not.toContain('jar'); expect(ids(state)).not.toContain('noLoan'); expect(ids(state)).not.toContain('best'); expect(ids(state)).not.toContain('play');
      expect(ids(newGame(seed, { cash: 0, reputation: 0, mudge: false }))).not.toContain('play');
      for (const wish of state.wishes.open) expect(haveOf(state, wish)).toBeLessThan(RULES[wish.id].of);
    }
  });
  it('do not begin every orchard alike, and none of the first comes true by itself', () => {
    for (const place of PLACE_IDS) {
      const pairs = new Map<string, number>(), first = new Set<WishId>();
      for (let seed = 1; seed <= 600; seed += 1) {
        const state = newGame(seed, undefined, place), two = ids(state), pair = [...two].sort().join(); pairs.set(pair, (pairs.get(pair) ?? 0) + 1); for (const id of two) first.add(id);
        if (seed > 60) continue;
        for (let step = 0; step < 60 && state.season < 4; step += 1) {
          for (const choice of [2, 1, 0]) apply(state, { type: 'answer', choice });
          for (const command of [{ type: 'guess', label: 'true' }, { type: 'goOn' }, { type: 'card', pick: 0 }] as const) apply(state, command);
          if (state.season < 4) apply(state, { type: 'end' });
        }
        expect(state.season).toBe(4); // The students' card may bring root tests, and that card was picked.
        expect(state.wishes.done.filter((id) => id !== 'roots')).toEqual([]);
      }
      // Behind the rope one of the two is always the town’s, and the other is one of three: each of those pairs comes about as often as the others.
      if (place === 'quercy') { expect([first.size, pairs.size]).toEqual([4, 3]); expect(Math.max(...pairs.values())).toBeLessThan(240); }
      else { expect(first.size).toBeGreaterThanOrEqual(4); expect(Math.max(...pairs.values())).toBeLessThan(180); }
    }
  });
  it('do not hang on anything that is hidden', () => {
    for (let seed = 1; seed <= 60; seed += 1) for (const season of [4, 16, 24, 27]) {
      const state = Object.assign(newGame(seed), { season, firstTruffle: 15, wishes: { open: [], done: [], gone: [], half: false } }), other = (JSON.parse(JSON.stringify(state)) as GameState);
      for (const one of other.blocks) Object.assign(one, { ph: 6, mating: 0, roots: 1, rival: 90, water: 3 });
      wishesOpen(state); wishesOpen(other); expect(other.wishes).toEqual(state.wishes);
    }
  });
});

describe('what counts, and what it brings', () => {
  it('soil: three blocks in one year, for the soil of the one that has waited longest', () => {
    const state = asked('soil', 22); for (const one of state.blocks) one.known.ph = one.id === 7 ? null : { value: 7.5, at: 12, added: 0 };
    apply(state, { type: 'job', job: 'soil', blocks: [0, 1] }); expect(have(state)).toBe(2); apply(state, { type: 'job', job: 'soil', blocks: [2] }); expect(have(state)).toBe(3);
    const [wish] = state.wishes.open; expect(wish !== undefined && isSure(state, wish)).toBe(true); const { cash } = state; wishesEnd(state);
    expect([block(state, 7).known.ph?.at, state.cash, state.tale.at(-1)]).toEqual([22, cash, 'wishSoil']);
    const late = asked('soil', 24); for (const one of late.blocks) one.known.ph = { value: 7.5, at: 23, added: 0 }; expect(have(late)).toBe(0);
  });
  it('roots: two blocks in one year, for the mating types of two more', () => {
    const state = asked('roots', 22); for (const one of state.blocks) one.known = { ...one.known, roots: null, mating: null }; apply(state, { type: 'job', job: 'roots', blocks: [3, 4] }); expect(have(state)).toBe(2);
    wishesEnd(state); expect(state.blocks.filter(({ known }) => known.mating !== null)).toHaveLength(4); expect(block(state, 0).known.roots).toBeNull();
  });
  it('lime: five blocks in one season, for one load at half price, whenever it comes', () => {
    const state = asked('lime', 22); for (const one of state.blocks) Object.assign(one, { ph: 7, doses: 0, limed: false }); apply(state, { type: 'job', job: 'top', blocks: [0, 1, 2] }); expect(have(state)).toBe(3); apply(state, { type: 'job', job: 'top', blocks: [3, 4] }); expect(have(state)).toBe(5);
    wishesEnd(state); expect(isLimeHalf(state)).toBe(true); Object.assign(state, { season: 24, labour: 6 }); for (const one of state.blocks) Object.assign(one, { ph: 7, doses: 0, limed: false });
    expect(billOf(state, 'top', 2).cash).toBe(25); apply(state, { type: 'job', job: 'top', blocks: [0, 1] }); expect(isLimeHalf(state)).toBe(false); expect(billOf(state, 'top', 2).cash).toBe(50);
    const slow = asked('lime', 22); for (const one of slow.wishes.open) one.count = 3; wishesEnd(slow); expect(have(slow)).toBe(0);
  });
  it('noLoan: a whole year from its spring, for next summer’s weather, or a good word where that is known', () => {
    for (const [since, borrowed, granted] of [[20, 0, true], [21, 0, false], [20, 5_000, false]] as const) { const state = asked('noLoan', 23, { loan: 30_000, years: [{ borrowed } as GameState['years'][number]] }); for (const wish of state.wishes.open) Object.assign(wish, { since }); wishesEnd(state); expect([state.perks.forecast !== null, state.wishes.done.length]).toEqual([granted, Number(granted)]); }
    const told = asked('noLoan', 23, { loan: 30_000, reputation: 5, years: [{ borrowed: 0 } as GameState['years'][number]] }); told.perks.forecast = 'wet'; wishesEnd(told); expect([told.perks.forecast, told.reputation, told.tale.at(-1)]).toEqual(['wet', 5 + WISH.fame, 'wishNoLoanKnown']);
    const dry = newGame(5, undefined, 'canterbury'); Object.assign(dry, { season: 23, reputation: 5, wishes: { open: [{ id: 'noLoan', since: 20, count: 0 }], done: [], gone: [], half: false } }); wishesEnd(dry); expect([dry.perks.forecast, dry.reputation, dry.tale.at(-1)]).toEqual([null, 5 + WISH.fame, 'wishNoLoanWord']);
    const last = asked('noLoan', 40, { loan: 30_000 }); wishesOpen(last); expect(ids(last)).not.toContain('noLoan');
    // Whoever pays back all of it in autumn has done it best of all.
    const free = asked('noLoan', 22, { loan: 30_000, cash: 60_000, years: [{ borrowed: 0 } as GameState['years'][number]] }); apply(free, { type: 'repay', amount: 30_000 }); expect(free.loan).toBe(0); wishesEnd(free); free.season = 23; wishesOpen(free); expect(ids(free)).toContain('noLoan'); wishesEnd(free); expect(free.wishes.done).toEqual(['noLoan']); expect(free.tale).toContain('wishNoLoan');
    const none = asked('noLoan', 24, { loan: 0 }); none.wishes = { open: [], done: [], gone: [], half: false }; for (none.season = 24; none.season < 40; none.season += 4) { wishesOpen(none); expect(ids(none)).not.toContain('noLoan'); none.wishes.open.length = 0; }
    expect(have(asked('noLoan', 22, { loan: 30_000, years: [{ borrowed: 0 } as GameState['years'][number]] }))).toBe(0);
  });
  it('savings: what is in the bank as the winter ends', () => {
    for (const [season, cash, granted] of [[23, 5_000, true], [23, 4_999, false], [22, 9_000, false]] as const) { const state = asked('savings', season, { cash, reputation: 5 }); wishesEnd(state); expect(state.reputation).toBe(granted ? 5 + WISH.fame : 5); }
    const top = asked('savings', 23, { reputation: 9.8 }); wishesEnd(top); expect(top.reputation).toBe(10);
  });
  it('town: two seasons of the same year, for a better name', () => {
    const state = asked('town', 20); state.worked = 1; expect(have(state)).toBe(1); wishesEnd(state); state.season = 21; state.worked = 0; expect(have(state)).toBe(1); state.worked = 2; expect(have(state)).toBe(2); const { reputation, perks: { labour } } = state; wishesEnd(state); expect([state.reputation, state.perks.labour, state.tale.at(-1)]).toEqual([reputation + WISH.fame, labour, 'wishTown']);
    const winter = asked('town', 23); winter.worked = 1; wishesEnd(winter); winter.season = 24; winter.worked = 0; expect(have(winter)).toBe(0);
  });
  it('both: one kind is not enough, and with no room for the other it makes way', () => {
    const state = asked('both', 20); expect(have(state)).toBe(1); expect(RULES.both.can(state, null)).toBe(false); block(state, 4, { tree: null }); expect(RULES.both.can(state, null)).toBe(true); block(state, 4, { tree: 'oak' }); expect(have(state)).toBe(2);
    wishesEnd(state); expect(state.blocks.filter(({ known }) => known.mating !== null).map(({ id }) => id)).toEqual([0, 4]);
  });
  it('again: a test since the last lime, and none where nobody has to lime', () => {
    const state = asked('again', 20); block(state, 2, { tree: null, ph: 6.5 }); apply(state, { type: 'job', job: 'soil', blocks: [2, 3] }); expect(have(state)).toBe(0); apply(state, { type: 'job', job: 'lime', blocks: [2] }); expect(have(state)).toBe(0); state.season = 21; apply(state, { type: 'job', job: 'soil', blocks: [2] }); expect(have(state)).toBe(1);
    wishesEnd(state); expect([pagesFound(state), state.tale.at(-1)]).toEqual([1, 'wishAgain']);
    // A test that Dr Pip gives as thanks is not the player's own.
    const both = asked('again', 20); both.wishes.open.push({ id: 'soil', since: 20, count: 0 }); for (const one of both.blocks) Object.assign(one, { doses: 1 }); for (const id of [0, 1, 2]) block(both, id, { doses: 0 }); apply(both, { type: 'job', job: 'soil', blocks: [0, 1, 2] }); for (const at of [20, 21]) { both.season = at; wishesEnd(both); expect(both.wishes.done).toEqual(['soil']); } expect(both.blocks.filter(({ doses, known: { ph } }) => doses > 0 && ph !== null)).toHaveLength(1);
  });
  it('jar: one of the jars, for $50', () => { const state = asked('jar', 21); state.farm.jars = 3; const { cash } = state; wishesEnd(state); expect([state.farm.jars, state.cash]).toEqual([2, cash + WISH.pays]); });
  it('named: he is right when nothing else that was searched gave more, and says so when he was not', () => {
    for (const [his, other, tale] of [[2, 1, 'wishNamed'], [1, 2, 'wishNamedWrong'], [0, 0, 'wishNamedWrong']] as const) {
      const state = asked('named', 23, { ferris: 6, hunted: [6, 2], reputation: 5 }); block(state, 6, { last: { at: 23, kg: his, way: 'mudge' } }); block(state, 2, { last: { at: 23, kg: other, way: 'mudge' } }); expect(have(state)).toBe(1);
      wishesEnd(state); expect([state.tale.at(-1), state.reputation]).toEqual([tale, tale === 'wishNamed' ? 5 + WISH.fame : 5]);
    }
    expect(have(asked('named', 23, { ferris: 6, hunted: [2] }))).toBe(0);
  });
  it('play: three seasons of the same year, and other words where there is no trust left to win', () => {
    for (const [bond, tale] of [[3, 'wishPlay'], [10, 'wishPlayFull']] as const) {
      const state = asked('play', 20, { dog: Object.assign(newDog('mudge'), { bond, played: true }) }); wishesEnd(state); state.season = 21; expect(have(state)).toBe(2); wishesEnd(state); state.season = 22; expect(have(state)).toBe(3); wishesEnd(state); expect([state.tale.at(-1), state.wishes.done]).toEqual([tale, ['play']]);
    }
    const state = asked('play', 23, { dog: newDog('mudge') }); for (const wish of state.wishes.open) wish.count = 2; wishesEnd(state); expect(have(state)).toBe(0);
  });
  it('noRake and three: a winter’s hunts, for a loose page each', () => {
    const state = asked('three', 23, { hunted: [1, 2, 3] }); state.wishes.open.push({ id: 'noRake', since: 20, count: 0 }); for (const id of [1, 2, 3]) block(state, id, { last: { at: 23, kg: 0.4, way: 'hire' } });
    const raked = (JSON.parse(JSON.stringify(state)) as GameState); block(raked, 2, { last: { at: 23, kg: 0.4, way: 'rake' } }); wishesEnd(raked); expect(raked.wishes.done).toEqual(['three']); wishesEnd(state); expect(pagesFound(state)).toBe(2);
    const idle = asked('noRake', 23); wishesEnd(idle); expect(idle.wishes.done).toEqual([]);
  });
});

describe('a winter that is told by its hunts', () => {
  /** A winter in which Ferris has named a block, with these as wishes. */
  const wintry = (wishes: readonly WishId[], change: Partial<GameState> = {}): GameState => { const state = asked('soil', 23, { ferris: 6, seen: ['wrong', 'gaston'], reputation: 5, years: Array.from({ length: 6 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })), ...change }); state.wishes.open = wishes.map((id) => ({ id, since: 20, count: 0 })); return state; };
  const hunt = (state: GameState, way: 'rake' | 'hire', ...blocks: readonly number[]): void => { for (const id of blocks) { apply(state, { type: 'harvest', way, block: id }); if (way === 'hire') apply(state, { type: 'hunted', result: { found: 1, of: 2, quality: 1 } }); } };
  it('is no hunt of the player’s where only Gaston was', () => {
    const state = wintry(['noRake', 'named'], { hunted: [6], later: [{ id: 'gaston', choice: 0, since: 22, block: 6 }] }); apply(state, { type: 'end' });
    expect(state.tale).toContain('gaston'); expect([state.phase, state.wishes.done, ids(state)]).toEqual(['evening', [], ['noRake', 'named']]);
  });
  it('remembers a rake in a block that was cleared after it', () => {
    const state = wintry(['noRake']); hunt(state, 'rake', 3); hunt(state, 'hire', 4); apply(state, { type: 'job', job: 'clear', blocks: [3] }); expect([block(state, 3).tree, state.hunted]).toEqual([null, [3, 4]]); expect(isRun(state)).toBe(true);
    apply(state, { type: 'end' }); expect(state.wishes.done).toEqual([]);
    const wrong = wintry(['noRake'], { seen: [] }); block(wrong, 3, { rival: 60 }); hunt(wrong, 'rake', 3); if (wrong.crop !== null) wrong.crop.rival = 1; hunt(wrong, 'hire', 4); expect(wrong.event?.id).toBe('wrong'); for (const command of [{ type: 'answer', choice: 1 }, { type: 'guess', label: 'true' }, { type: 'goOn' }] as const) apply(wrong, command); expect([wrong.phase, block(wrong, 3).tree]).toEqual(['work', null]);
    expect(isRun(wrong)).toBe(true); apply(wrong, { type: 'end' }); expect(wrong.wishes.done).toEqual([]);
  });
  it('counts what a block gave that was cleared after it, for three and for Ferris', () => {
    const state = wintry(['three', 'named']); hunt(state, 'hire', 1, 2, 6); expect(state.wishes.open.map((wish) => haveOf(state, wish))).toEqual([3, 1]); const best = [1, 2].find((id) => (block(state, id).last?.kg ?? 0) > 0) ?? -1;
    const last = block(state, best).last; if (last === null) expect.fail('no hunt'); block(state, best, { last: { ...last, kg: 90 } });
    apply(state, { type: 'job', job: 'clear', blocks: [best] }); expect(state.wishes.open.map((wish) => haveOf(state, wish))).toEqual([3, 1]); apply(state, { type: 'end' }); expect(state.wishes.done).toEqual(['three', 'named']); expect(state.tale).toContain('wishNamedWrong');
    // The spring after it knows nothing more of trees that are gone.
    apply(state, { type: 'card', pick: 0 }); expect([state.season, block(state, best).last, block(state, 6).last?.at]).toEqual([24, null, 23]); expect(isRun(state)).toBe(true);
  });
});
it('are done for certain only where nothing can undo them', () => {
  const sure = (state: GameState): readonly boolean[] => state.wishes.open.map((wish) => isSure(state, wish)), met = (state: GameState): readonly boolean[] => state.wishes.open.map((wish) => isMet(state, wish));
  const roots = asked('roots', 21); apply(roots, { type: 'job', job: 'roots', blocks: [3, 4] }); expect([met(roots), sure(roots)]).toEqual([[true], [false]]); apply(roots, { type: 'job', job: 'clear', blocks: [3] }); expect(met(roots)).toEqual([false]);
  const both = asked('both', 21); block(both, 4, { tree: 'oak' }); expect([met(both), sure(both)]).toEqual([[true], [false]]); apply(both, { type: 'job', job: 'clear', blocks: [4] }); expect(met(both)).toEqual([false]);
  const soil = asked('soil', 21); apply(soil, { type: 'job', job: 'soil', blocks: [1, 2, 3] }); expect(sure(soil)).toEqual([true]); apply(soil, { type: 'job', job: 'clear', blocks: [1, 2, 3] }); expect(sure(soil)).toEqual([true]);
  expect(met(asked('savings', 23))).toEqual([false]);
});
it('make way in the last years where no winter is left in which the trees could do it', () => {
  const LAST = lastSeasonOf('gisborne'), all = ['three', 'best', 'noRake', 'named'] as const, stays = (season: number, change: (state: GameState) => void): readonly WishId[] => all.filter((id) => { const state = asked(id, season); change(state); wishesOpen(state); return ids(state).includes(id); });
  const trees = (state: GameState, many: number, planted: number, tree: 'hazel' | 'oak' = 'hazel'): void => { for (const one of state.blocks) Object.assign(one, one.id < many ? { tree, planted } : { tree: null, stock: null, planted: null }); };
  // Planted in autumn, hazel bears a little four winters later, and oak six.
  for (const [tree, first] of [['hazel', 4], ['oak', 6]] as const) for (const late of [0, 1]) expect(stays(LAST - 3, (state) => { trees(state, 3, LAST - 1 - 4 * (first - late), tree); }), `${tree}, ${String(late)}`).toEqual(late === 0 ? all : []);
  expect(stays(LAST - 3, (state) => { trees(state, 2, 2); })).toEqual(['best', 'noRake', 'named']);
  // Bare ground will do while there is time to plant it.
  expect(stays(LAST - 17, (state) => { trees(state, 0, 0); })).toEqual(all); expect(stays(LAST - 13, (state) => { trees(state, 0, 0); })).toEqual([]);
  // In the last winter it is known which block Ferris names, and where Gaston was.
  expect(stays(LAST, (state) => { trees(state, 3, 2); state.ferris = 1; })).toEqual(all); expect(stays(LAST, (state) => { trees(state, 3, 2); state.ferris = 9; })).toEqual(['three', 'best', 'noRake']);
  expect(stays(LAST, (state) => { trees(state, 3, 2); state.ferris = 1; state.hunted = [1]; })).toEqual(['best', 'noRake']); expect(stays(LAST, (state) => { trees(state, 3, 2); state.ferris = null; })).toEqual([]);
  expect(stays(LAST - 4, (state) => { trees(state, 3, 2); state.ferris = 9; })).toEqual(all);
});
it('are asked for once in a run, also those that made way', () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const state = asked('jar', 4, { seed }); for (const one of state.blocks) one.tree = null; state.farm.jars = 0; wishesOpen(state); expect(state.wishes.gone).toEqual(['jar']);
    Object.assign(state.farm, { places: ['hives', null] });
    for (state.season = 5; state.season < 40; state.season += 1) { wishesOpen(state); expect(ids(state)).not.toContain('jar'); const [first] = state.wishes.open; if (first !== undefined) { state.wishes.open = state.wishes.open.slice(1); state.wishes.done.push(first.id); } expect(isRun({ ...newGame(3), season: 0, wishes: { ...state.wishes, open: [] } })).toBe(true); }
  }
});

it('bird and best: a picture, and a truffle of the best grade that was lifted', () => {
  const state = asked('bird', 22); state.wild.visit = { kind: 'tui', seed: 4 }; state.wild.last = 22; apply(state, { type: 'photo', nearer: null, at: null }); expect(have(state)).toBe(0);
  state.wild.visit = { kind: 'tui', seed: 4 }; apply(state, { type: 'photo', nearer: 0, at: 0 }); expect(have(state)).toBe(1); const { cash } = state; wishesEnd(state); expect(state.cash).toBe(cash + WISH.pays);
  for (const extra of [false, true, undefined]) { const hunt = asked('best', 23); apply(hunt, { type: 'harvest', way: 'hire', block: 0 }); expect(hunt.phase).toBe('hunt'); apply(hunt, { type: 'hunted', result: { found: 1, of: 2, quality: 1, ...(extra === undefined ? {} : { extra }) } }); expect(have(hunt)).toBe(Number(extra === true)); }
});
it('asks for nothing that costs more than $250 with what a block costs today', () => {
  for (const [id, job, blocks] of [['soil', 'soil', [0, 1, 2]], ['roots', 'roots', [0, 1]], ['again', 'soil', [0]], ['lime', 'top', [0, 1, 2, 3, 4]]] as const) { const state = asked(id, 22); for (const one of state.blocks) Object.assign(one, { ph: 7, doses: 0, limed: false }); expect(blocks).toHaveLength(RULES[id].of); expect(billOf(state, job, blocks.length).cash).toBeLessThanOrEqual(250); }
});
it('is not a save with a wish that is there twice, three that are open, or one from tomorrow', () => {
  const state = newGame(3), one = { id: 'soil', since: 0, count: 0 }; expect(isRun(state)).toBe(true);
  for (const wishes of [{ open: [one, one], done: [], gone: [], half: false }, { open: [one], done: ['soil'], gone: [], half: false }, { open: WISH_IDS.slice(0, 3).map((id) => ({ ...one, id })), done: [], gone: [], half: false }, { open: [{ ...one, since: 1 }], done: [], gone: [], half: false }, { open: [{ ...one, id: 'gold' }], done: [], gone: [], half: false }, { open: [one], done: [], half: false, gone: ['soil'] }, { open: [], done: ['soil'], half: false, gone: ['soil'] }, { open: [], done: [], half: false }]) expect(isRun({ ...state, wishes })).toBe(false);
});
