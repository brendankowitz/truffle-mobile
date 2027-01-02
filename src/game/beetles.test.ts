/** The beetles and the traps: what a week does, what a count may be trusted for, and which winters are clean. */
import { describe, expect, it } from 'vitest';
import { bestSound, cleanWinters, harvestsOf, hasLastWeek, isGuarded, MOST, setTrap, spoiledOn, trapsOf, weekGoesBy } from './beetles';
import { ACROSS, BEETLE_YEAR, BEETLES, BLOCKS, PLACE_IDS, PLACES, seasonOf, yearOf } from './content';
import { foretellDanger, prepare, surges } from './disaster';
import { begin } from './events';
import { goalMet } from './money';
import { newGame } from './newGame';
import { nestsOf, replayOf } from './replay';
import { isRun } from './saved';
import { neighbours, type Beetles, type GameState } from './state';
import { apply } from './step';

type Beetled = GameState & { beetles: Beetles };
const beetled = (state: GameState): Beetled => { const { beetles } = state; if (beetles === null) throw new Error('no beetles'); return state as Beetled; };
const apart = (a: number, b: number): number => Math.abs((a % ACROSS) - (b % ACROSS)) + Math.abs(Math.floor(a / ACROSS) - Math.floor(b / ACROSS));
/** Goes on without a hand on anything but the traps, until that is so. */
function until(state: GameState, when: (state: GameState) => boolean, sets: (state: GameState) => void = () => undefined): Beetled {
  for (let i = 0; i < 2_000 && !when(state) && state.phase !== 'over'; i += 1) {
    const { phase, event } = state;
    if (phase === 'event') apply(state, event?.step === 'ask' ? { type: 'answer', choice: 1 } : event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (phase === 'traps') { sets(state); apply(state, { type: 'week' }); }
    else if (phase === 'evening') apply(state, { type: 'card', pick: 0 });
    else if (phase === 'lifeline') apply(state, { type: 'lifeline', way: 'share' });
    else if (phase === 'hunt') apply(state, { type: 'hunted', result: null });
    else if (phase === 'won') apply(state, { type: 'stay' });
    else if (seasonOf(state.season) === 'winter' && !state.sold && state.labour > 0) { const block = state.blocks.find(({ id }) => !state.hunted.includes(id))?.id ?? 0, { labour } = state; for (const way of ['hire', 'rake'] as const) if (state.labour === labour) apply(state, { type: 'harvest', way, block }); if (state.labour === labour) apply(state, { type: 'end' }); }
    else apply(state, { type: 'end' });
  }
  return beetled(state);
}
const atTraps = (state: GameState): boolean => state.phase === 'traps';
const opened = (seed: number): Beetled => until(newGame(seed, undefined, 'teruel'), atTraps);
const board = (state: Beetled): Beetles['boards'][number] => { const last = state.beetles.boards.at(-1); if (last === undefined) throw new Error('no board'); return last; };

describe('the traps', () => {
  it('are asked for as winter opens, before anything is dug, and lie beside the board at first', () => {
    const state = opened(5); expect([seasonOf(state.season), yearOf(state.season), state.hunted.length]).toEqual(['winter', 0, 0]); expect([state.beetles.traps, state.beetles.spare]).toEqual([[], BEETLES.traps]); expect(isRun(state)).toBe(true);
    apply(state, { type: 'harvest', way: 'hire', block: 0 }); expect(state.phase).toBe('traps');
  });
  it('go anywhere before the first week, one to a block, and back again', () => {
    const { beetles } = opened(5); setTrap(beetles, null, 3); setTrap(beetles, null, 3); setTrap(beetles, null, 7); expect([beetles.traps, beetles.spare]).toEqual([[3, 7], 2]);
    setTrap(beetles, 3, 7); setTrap(beetles, 4, 5); expect(beetles.traps).toEqual([3, 7]); setTrap(beetles, 3, 9); setTrap(beetles, 7, null); expect([beetles.traps, beetles.spare, beetles.moved]).toEqual([[9], 3, null]);
  });
  it('move one a week after that, which may be thought over until the week goes by', () => {
    const state = opened(5), { beetles } = state; for (const block of [0, 1, 2, 3]) apply(state, { type: 'trap', from: null, to: block });
    apply(state, { type: 'week' }); until(state, atTraps); expect(beetles.week).toBe(1);
    apply(state, { type: 'trap', from: 0, to: null }); expect(beetles.traps).toEqual([0, 1, 2, 3]);
    apply(state, { type: 'trap', from: 0, to: 9 }); apply(state, { type: 'trap', from: 1, to: 10 }); expect([beetles.traps, beetles.moved]).toEqual([[9, 1, 2, 3], { from: 0, to: 9 }]); expect(isRun(state)).toBe(true);
    apply(state, { type: 'trap', from: 9, to: 11 }); expect(beetles.moved).toEqual({ from: 0, to: 11 }); apply(state, { type: 'trap', from: 11, to: 0 }); expect(beetles.moved).toBeNull();
    apply(state, { type: 'trap', from: 1, to: 10 }); expect(beetles.traps).toEqual([0, 10, 2, 3]); apply(state, { type: 'week' }); expect(beetles.moved).toBeNull();
  });
  it('may be put out later where one was left beside the board, as the one move of that week', () => {
    const state = opened(5), { beetles } = state; apply(state, { type: 'trap', from: null, to: 0 }); apply(state, { type: 'week' }); until(state, atTraps);
    apply(state, { type: 'trap', from: null, to: 5 }); apply(state, { type: 'trap', from: null, to: 6 }); expect([beetles.traps, beetles.spare]).toEqual([[0, 5], 2]); expect(isRun(state)).toBe(true);
    apply(state, { type: 'trap', from: 5, to: null }); expect([beetles.traps, beetles.spare, beetles.moved]).toEqual([[0], 3, null]); apply(state, { type: 'trap', from: 0, to: 6 }); expect(beetles.traps).toEqual([6]);
  });
  it('are more by two for who ordered them, and fewer by one for who lent one', () => {
    for (const [ready, lent, many] of [[false, false, 4], [true, false, 6], [false, true, 3], [true, true, 5]] as const) {
      const state = until(newGame(5, undefined, 'teruel'), ({ season, phase }) => seasonOf(season) === 'autumn' && yearOf(season) === 3 && phase === 'work'); if (state.danger === null) throw new Error('no danger');
      Object.assign(state.danger, { ready }); state.beetles.lent = lent; expect(trapsOf(state, BEETLE_YEAR.traps)).toBe(many); until(state, atTraps); expect(state.beetles.traps.length + state.beetles.spare).toBe(many); expect(isRun(state)).toBe(true);
    }
  });
});

describe('a week', () => {
  it('goes by before every hunt, and once more at the end of a winter that another follows', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const state = opened(seed), weeks: number[] = [], hunts: number[] = []; let year = 0;
      until(state, ({ phase }) => phase === 'over', (at) => { const { beetles, hunted } = beetled(at); if (yearOf(at.season) !== year) { year = yearOf(at.season); } weeks[year] = beetles.week + 1; hunts[year] = hunted.length; expect(beetles.week).toBeGreaterThanOrEqual(hunted.length); });
      for (const [i, many] of weeks.entries()) expect(many - (hunts[i] ?? 0), `seed ${seed}, year ${i}`).toBe(1);
    }
  });
  it('leads on to the next season after the last one, and is not there in the last winter', () => {
    const state = until(newGame(7, undefined, 'teruel'), (s) => s.phase === 'traps' && hasLastWeek(s) && s.sold), { season } = state; apply(state, { type: 'week' }); expect(state.beetles.last).toBe(true); expect([state.phase === 'evening', state.season === season]).toEqual([true, true]); expect(state.beetles.week).toBeGreaterThan(1);
    const end = until(newGame(7, undefined, 'teruel'), (s) => yearOf(s.season) === PLACES.teruel.years - 1 && seasonOf(s.season) === 'winter'); expect(hasLastWeek(end)).toBe(false);
  });
  it('spoils what it says, less under guard, and no more than nine tenths', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const state = opened(seed); for (const block of [1, 8, 10, 17]) setTrap(state.beetles, null, block);
      const { nests } = board(state); weekGoesBy(state);
      for (let id = 0; id < BLOCKS; id += 1) { const all = Math.min(BEETLES.worst, nests.reduce((sum, { block }) => sum + (BEETLES.near[apart(block, id)] ?? 0), 0)); expect(spoiledOn(state, id)).toBeCloseTo(all * (isGuarded(state.beetles, id) ? BEETLES.guard : 1), 10); }
    }
  });
  it('shows none only where there is no nest within two blocks, and few hardly ever with one on the block or beside it', () => {
    const said = { none: [0, 0], few: [0, 0], many: [0, 0] };
    for (let seed = 1; seed <= 400; seed += 1) until(newGame(seed, undefined, 'teruel'), ({ season }) => yearOf(season) === 5, (at) => {
      const state = beetled(at), { beetles } = state; while (beetles.spare > 0) setTrap(beetles, null, (beetles.spare * 5 + seed) % BLOCKS);
      const nests = board(state).nests.filter(({ cleared }) => !cleared).map(({ block }) => block), trial = JSON.parse(JSON.stringify(state)) as Beetled; weekGoesBy(trial);
      for (const { block, tally, week, cleared } of trial.beetles.counts) if (week === beetles.week) {
        const near = Math.min(9, ...nests.map((nest) => apart(nest, block))); said[tally][1] = (said[tally][1] ?? 0) + 1; expect(cleared).toBe(near === 0);
        if (tally === 'none' ? near > 2 : tally === 'few' ? near > 1 : near < 2) said[tally][0] = (said[tally][0] ?? 0) + 1;
      }
    });
    const share = ([right = 0, all = 1]: readonly number[]): number => right / all; expect(said.none[1]).toBeGreaterThan(300); expect(share(said.none)).toBe(1); expect(share(said.few)).toBeGreaterThan(0.97); expect(share(said.many)).toBeGreaterThan(0.8);
  }, 120_000);
});

describe('the nests', () => {
  it('stay where they were left, and each has another beside it while there is room for one', () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const state = until(newGame(seed, undefined, 'teruel'), ({ phase }) => phase === 'over'), { boards } = state.beetles; expect(boards[0]?.nests).toHaveLength(BEETLES.start);
      for (const [i, { nests }] of boards.entries()) {
        const before = boards[i - 1], left = before?.nests.filter(({ cleared }) => !cleared).map(({ block }) => block) ?? [], year = state.danger?.struck?.year === i ? BEETLE_YEAR.nests : 0;
        expect(new Set(nests.map(({ block }) => block)).size).toBe(nests.length); for (const block of left) expect(nests.some((nest) => nest.block === block)).toBe(true);
        for (const { block, from } of nests) if (from !== null && block !== from) { expect(left).toContain(from); expect(neighbours(from)).toContain(block); }
        expect(nests.length).toBeLessThanOrEqual(MOST);
        // All the new ones come where there is room for one, and none where there is not.
        if (i > 0) { const spread = nests.filter(({ block, from }) => from !== null && !left.includes(block)).length, kept = left.length + spread, fresh = nests.filter(({ from }) => from === null).length; expect(fresh, `seed ${seed}, year ${i}`).toBe(Math.min(MOST - kept, (kept < BEETLES.most ? BEETLES.fresh : 0) + year)); }
      }
    }
  });
  it('and the forecast are the same wherever the traps stand', () => {
    for (let seed = 1; seed <= 150; seed += 1) {
      const runs = [(): void => undefined, (at: GameState) => { for (const block of [1, 8, 10, 17]) apply(at, { type: 'trap', from: null, to: block }); }, (at: GameState) => { const { beetles } = beetled(at); if (beetles.spare > 0) for (const block of [0, 5, 6, 12]) apply(at, { type: 'trap', from: null, to: block }); else apply(at, { type: 'trap', from: beetles.traps[0] ?? 0, to: (beetles.week * 7 + seed) % BLOCKS }); }]
        .map((sets) => { const state = newGame(seed, undefined, 'teruel'), told: (number | null)[] = []; until(state, ({ phase }) => phase === 'over', (at) => { sets(at); told[yearOf(at.season)] = at.danger?.struck?.year ?? null; }); return [told.length, state.danger?.struck?.year, state.danger?.struck?.outlook]; });
      const same = runs.filter(([years]) => years === 8); for (const run of same) expect(run, `seed ${seed}`).toEqual(same[0]);
    }
  });
});

describe('a beetle year', () => {
  it('is foretold by the odds that are said, never before its first year, and comes once', () => {
    const N = 12_000, told = [0, 0, 0], came = [0, 0, 0];
    for (let seed = 1; seed <= N; seed += 1) {
      const state = newGame(seed, undefined, 'teruel'); if (state.danger === null) throw new Error('no danger');
      state.season = 10; foretellDanger(state); expect(state.danger.outlook).toBeNull(); state.season = 14; foretellDanger(state); const { outlook } = state.danger; if (outlook === null) throw new Error('nothing foretold');
      told[outlook] = (told[outlook] ?? 0) + 1; state.season = 15; const more = surges(state); if (more > 0) came[outlook] = (came[outlook] ?? 0) + 1; expect([more, state.danger.outlook]).toEqual([state.danger.struck === null ? 0 : 3, null]);
      if (more > 0) { state.season = 18; foretellDanger(state); expect(state.danger.outlook).toBeNull(); }
    }
    for (const i of [0, 1, 2] as const) { expect(Math.abs((told[i] ?? 0) / N - BEETLE_YEAR.outlook[i])).toBeLessThan(0.03); expect(Math.abs((came[i] ?? 0) / (told[i] ?? 1) - BEETLE_YEAR.odds[i])).toBeLessThan(0.03); }
  });
  it('can be got ready for in autumn, once, for a labour and $2,000', () => {
    const state = until(newGame(3, undefined, 'teruel'), (s) => s.phase === 'work' && s.danger?.outlook != null && seasonOf(s.season) === 'autumn'); Object.assign(state, { cash: 9_000, labour: 4 }); const { cash, labour } = state; prepare(state); prepare(state); expect([cash - state.cash, labour - state.labour, state.danger?.ready]).toEqual([2_000, 1, true]);
  });
});

describe('a clean winter', () => {
  const played = (sound: number, spoiled: number): Beetled => { const state = opened(5); Object.assign(board(state), { sound, spoiled }); return state; };
  it('has 18 kg that are sound and less than 15% spoiled, to the ten grams', () => {
    for (const [sound, spoiled, clean] of [[18, 3.17, true], [17.99, 0, false], [85, 15, false], [85.01, 14.99, true], [0, 0, false]] as const) expect(harvestsOf(played(sound, spoiled))[0]?.clean, `${sound} and ${spoiled}`).toBe(clean);
  });
  it('counts once its harvest is sold or it is over, and not before', () => {
    const state = played(30, 0); expect(cleanWinters(state)).toBe(0); state.sold = true; expect(cleanWinters(state)).toBe(1); state.sold = false; state.season += 1; expect(cleanWinters(state)).toBe(1);
  });
  it('wins as the fourth, with the loan paid, and never in the middle of a harvest', () => {
    const state = opened(5); state.season = 15; state.beetles.boards.length = 0; for (let year = 0; year < 4; year += 1) state.beetles.boards.push({ year, traps: 4, sound: 20, spoiled: 1, nests: [], stood: Array<number>(BLOCKS).fill(0), harm: Array<number>(BLOCKS).fill(0) });
    Object.assign(state, { loan: 0, owed: 0, sold: false }); expect(goalMet(state)).toBe(false); state.sold = true; expect(goalMet(state)).toBe(true); state.loan = 1; expect(goalMet(state)).toBe(false); expect(bestSound(state.beetles)).toBe(20);
  });
  it('weighs all that was dug, and sells what is sound of it', () => {
    let met = 0; for (let seed = 1; seed <= 40; seed += 1) { const state = until(newGame(seed, undefined, 'teruel'), (s) => s.phase === 'work' && s.crop !== null && s.hunted.length === 3 && !s.sold); if (state.crop === null) continue; const { sound, spoiled } = board(state); expect(state.crop.black).toBeCloseTo(sound, 6); if (spoiled > 0) met += 1; } expect(met).toBeGreaterThan(20);
  });
});

describe('the two events of the place', () => {
  const asked = (id: 'fair' | 'shiny'): Beetled => until(newGame(5, undefined, 'teruel'), (state) => { if (state.phase !== 'work' || seasonOf(state.season) !== 'autumn') return false; begin(state, id); return true; });
  it('give a name for $200, and a trap for $3,000, for one winter', () => {
    const fair = asked('fair'); fair.cash = 5_000; const { reputation } = fair; apply(fair, { type: 'answer', choice: 0 }); expect([fair.cash, fair.reputation - reputation, fair.event?.outcome]).toEqual([4_800, 0.5, 'given']);
    const shiny = asked('shiny'), { cash } = shiny; apply(shiny, { type: 'answer', choice: 0 }); expect([shiny.cash - cash, shiny.beetles.lent, shiny.event?.outcome]).toEqual([3_000, true, 'lent']);
    until(shiny, atTraps); expect(shiny.beetles.spare + shiny.beetles.traps.length).toBe(BEETLES.traps - 1); until(shiny, ({ season }) => seasonOf(season) === 'spring'); expect(shiny.beetles.lent).toBe(false); until(shiny, atTraps); expect(shiny.beetles.spare + shiny.beetles.traps.length).toBe(BEETLES.traps);
  });
  it('cost nothing to whoever says no', () => { for (const id of ['fair', 'shiny'] as const) { const state = asked(id), { cash, labour } = state; apply(state, { type: 'answer', choice: 1 }); expect([state.cash, state.labour, state.beetles.lent]).toEqual([cash, labour, false]); } });
});

it('is at no place that anybody can come to yet', () => {
  expect(PLACE_IDS.filter((place) => newGame(1, undefined, place).beetles !== null)).toEqual([]); expect(Object.keys(PLACES)).toContain('teruel');
});
it('can be saved and gone on with at every step', () => { for (let seed = 1; seed <= 6; seed += 1) until(newGame(seed, undefined, 'teruel'), (state) => { expect(isRun(JSON.parse(JSON.stringify(state))), `seed ${seed}, season ${state.season}, ${state.phase}`).toBe(true); return false; }, (at) => { const { beetles } = beetled(at); if (beetles.spare > 0) apply(at, { type: 'trap', from: null, to: (seed * 3) % BLOCKS }); }); });

describe('what the ground knew of them', () => {
  const ended = (seed: number, sets?: (state: GameState) => void): Beetled => until(newGame(seed, undefined, 'teruel'), ({ phase }) => phase === 'over', sets);
  /** Four of them out at once, and after that nothing. */
  const out = (state: GameState): void => { for (const to of [1, 8, 10, 17]) if (state.beetles?.week === 0 && state.beetles.boards.length === 1) apply(state, { type: 'trap', from: null, to }); };
  it('is told of nobody\'s orchard before the run is over, nor where there are no beetles', () => {
    const state = opened(5); expect(nestsOf(state)).toBeNull();
    let told = 0; until(newGame(6, undefined, 'teruel'), (now) => { if (now.phase === 'over') told += 1; else expect(nestsOf(now)).toBeNull(); return now.phase === 'over'; }); expect(told).toBeGreaterThan(0);
    expect(nestsOf({ ...newGame(5), phase: 'over' })).toBeNull();
  });
  it('shows each winter with its nests, and counts a nest once however long it stays', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const state = ended(seed, out), told = nestsOf(state); if (told === null) throw new Error('nothing told');
      expect(told.winters).toHaveLength(state.beetles.boards.length);
      let all = 0, left: readonly number[] = [];
      for (const { nests, traps } of told.winters) {
        all += nests.filter(({ block }) => !left.includes(block)).length;
        // A line runs to the block beside, from a nest that was left alone.
        for (const { block, from } of nests) if (from !== null) { expect(left).toContain(from); expect(left).not.toContain(block); expect(apart(block, from)).toBe(1); }
        left = nests.filter(({ cleared }) => !cleared).map(({ block }) => block); expect(traps).toEqual([1, 8, 10, 17]);
      }
      expect(told.all).toBe(all); expect(told.cleared).toBe(told.winters.flatMap(({ nests }) => nests).filter(({ cleared }) => cleared).length); expect(told.spread).toBeLessThan(told.all); expect([told.still, told.bare]).toEqual([true, false]);
      expect(told.dirty + told.little + harvestsOf(state).filter(({ clean }) => clean).length).toBe(told.winters.length);
    }
  });
  it('knows who put none out, and who moved one after a hunt', () => {
    const bare = nestsOf(ended(3)), moved = nestsOf(ended(3, (state) => { out(state); if (state.beetles?.week === 1) { const { traps: [from = null] } = state.beetles; apply(state, { type: 'trap', from, to: [0, 2].find((id) => id !== from && !state.beetles?.traps.includes(id)) ?? 3 }); } }));
    expect([bare?.still, bare?.bare]).toEqual([false, true]); expect(bare?.winters.every(({ traps }) => traps.length === 0)).toBe(true); expect([moved?.still, moved?.bare]).toEqual([false, false]);
  });
  it('blames beetles for the poorest block only where they took a good part of it, and points at no day for that', () => {
    const of = (harm: number): ReturnType<typeof replayOf> => { const state = ended(4); for (const block of state.blocks) Object.assign(block, { given: 1, rival: 0, mating: 50, hurt: 0, barren: 0, ph: 7.9 }); for (const each of state.beetles.boards) each.harm.fill(harm); return replayOf(state); };
    expect(of(0.5)).toMatchObject({ cause: 'eaten', caught: null }); expect(of(0.5)?.spoiled).toBeCloseTo(0.5, 9); expect(of(0.19)?.cause).not.toBe('eaten');
  });
  it('leaves what has been dug out of it', () => {
    let near = 0;
    for (let seed = 1; seed <= 30; seed += 1) {
      const state = until(newGame(seed, undefined, 'teruel'), (now) => now.phase === 'traps' && now.hunted.length === 1), [dug = 0] = state.hunted, before = [...board(state).harm]; weekGoesBy(state);
      expect(board(state).harm[dug]).toBe(before[dug]); near += Number((before[dug] ?? 0) > 0);
    }
    expect(near).toBeGreaterThan(5);
  });
});
