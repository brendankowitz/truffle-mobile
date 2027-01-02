/** The sixteen smaller events: when they come, what they cost, and that everything owed comes. */
import { describe, expect, it } from 'vitest';
import { LABOUR, PLACE_IDS, seasonOf, STORY, STORY_IDS, yearOf, type PlaceId, type StoryId } from './content';
import { choicesOf, happens, isStory, LABELS } from './events';
import { cropOf } from './ground';
import { newGame } from './newGame';
import { isRun } from './saved';
import type { EventId, GameState, Tale } from './state';
import { apply } from './step';
import { STORIES, storiesEnd, storiesOpen, storyFor } from './stories';
import { inBay } from '../../tests/balance/bay';
import { CAREFUL, play, type Habits } from '../../tests/balance/players';

/** An orchard in bloom in the given season, with an event long ago. */
const orchard = (season: number, more: Partial<GameState> = {}): GameState => {
  const state: GameState = { ...newGame(1), season, late: 0, firstTruffle: season > 19 ? 19 : null, cash: 20_000, ...more };
  state.years = Array.from({ length: yearOf(season) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80 - block.id, room: 90 });
  return state;
};
/** Asks it, and gives the answer. */
const answered = (state: GameState, id: StoryId, choice: number): GameState => { Object.assign(state, { phase: 'event', event: { id, step: 'ask', choice: -1, outcome: '', right: false }, seen: [...state.seen, id], lastEvent: state.season }); apply(state, { type: 'answer', choice }); return state; };
/** Lets so many seasons go by at once, and then an evening. */
const later = (state: GameState, seasons: number, more: Partial<GameState> = {}): readonly Tale[] => { Object.assign(state, { season: state.season + seasons, tale: [], news: [] }, more); storiesEnd(state); return state.tale; };
const money = (state: GameState, does: () => void): number => { const { cash } = state; does(); return state.cash - cash; };
const good = (state: GameState, does: () => void): number => { const { reputation } = state; does(); return state.reputation - reputation; };

/** They come only where truffle is flown out, only behind the rope, or only where beetles are. See `box.test.ts`, `rope.test.ts` and `beetles.test.ts`. */
const ROPED: readonly StoryId[] = ['omelette', 'winter'], BOXED: readonly StoryId[] = ['soft', 'labrador', 'ten', ...ROPED, 'fair', 'shiny'];
interface Seen { readonly events: readonly { readonly id: EventId; readonly season: number }[]; readonly state: GameState; readonly tales: ReadonlyMap<number, readonly Tale[]> }
const played = (seed: number, more: Pick<Habits, 'stories'>, place: PlaceId): Seen => {
  const events: { id: EventId; season: number }[] = [], tales = new Map<number, readonly Tale[]>();
  const { state } = play(seed, place === 'plenty' ? { ...inBay({}), ...more } : { ...CAREFUL, ...more }, (now) => {
    if (now.event?.step === 'ask' && events.at(-1)?.id !== now.event.id) events.push({ id: now.event.id, season: now.season });
    if (now.phase === 'evening') tales.set(now.season, [...now.tale]);
    return false;
  }, place);
  return { events, state, tales };
};
/** Where nobody can come yet, the events are asked all the same. */
const RUNS = ([...PLACE_IDS, 'teruel'] as const).flatMap((place) => [undefined, [1, 0], [2, 1, 0]].flatMap((stories) => Array.from({ length: 40 }, (_, seed) => played(seed + 1, stories === undefined ? {} : { stories }, place))));

describe('the smaller events', () => {
  it('come once a run each, and none straight after another event', () => {
    const met = new Set<EventId>();
    for (const { events } of RUNS) {
      expect(new Set(events.map(({ id }) => id)).size).toBe(events.length);
      events.forEach(({ id, season }, i) => { met.add(id); const before = events[i - 1]; if (isStory(id) && before !== undefined) expect(season - before.season, `${before.id}, ${id}`).toBeGreaterThan(1); });
    }
    expect(STORY_IDS.filter((id) => !met.has(id))).toEqual([]);
  });
  it('are about ten in a run, and hardly two runs have the same', () => {
    const many = RUNS.map(({ events }) => events.filter(({ id }) => isStory(id)).length), mean = many.reduce((sum, one) => sum + one, 0) / many.length;
    expect(mean).toBeGreaterThan(9); expect(mean).toBeLessThan(12.5);
    const careful = RUNS.slice(0, 40); expect(new Set(careful.map(({ events }) => events.map(({ id }) => id).sort().join())).size).toBeGreaterThan(30);
  });
  it('leave nothing owed for longer than it should be', () => {
    /** The most seasons that each can take, but for what waits for a truffle, a storm or a wet winter. */
    const waits: Partial<Record<StoryId, number>> = { slip: 4, gaveUp: 8, survey: 8, load: 4, visitors: 4, broker: 4, promise: 0, bottle: 4, gaston: 4 };
    for (const { state } of RUNS) for (const { id, since } of state.later) expect(state.season - since, id).toBeLessThanOrEqual(waits[id] ?? Infinity);
  });
  it('leave out of North Canterbury what is not true there: a sliding bank, and lime for ground that stands on it', () => {
    const asked = (place: PlaceId): StoryId[] => STORY_IDS.filter((id) => [5, 6, 7, 21, 22, 23].some((season) => { const state = orchard(season, { place, sky: 'wet', tale: ['storm'], takings: 9_000, reputation: 6, firstTruffle: season > 7 ? 7 : null }); for (const block of state.blocks) block.ph = 7.5; return STORIES[id].when(state); }));
    const here = STORY_IDS.filter((id) => !BOXED.includes(id)); expect(asked('gisborne')).toEqual(here); expect(asked('canterbury')).toEqual(here.filter((id) => id !== 'slip' && id !== 'load'));
  });
  it('leave out where the beetles are what speaks of New Zealand: its survey, and its visitors by night', () => {
    for (const id of ['survey', 'visitors'] as const) expect((['gisborne', 'teruel'] as const).map((place) => { const { beetles } = newGame(1, undefined, place); return [6, 7].some((season) => STORIES[id].when(orchard(season, { place, beetles, takings: 9_000 }))); })).toEqual([true, false]);
  });
  it('ask for one labour at most, and all but two can be answered for nothing', () => {
    const paid: StoryId[] = [];
    for (const id of STORY_IDS) {
      const choices = choicesOf(newGame(1), id);
      for (const { labour = 0 } of choices) expect(labour).toBeLessThanOrEqual(1);
      expect(choices.length).toBeGreaterThan(1); if (!choices.some(({ labour, cash }) => labour === undefined && cash === undefined)) paid.push(id);
    }
    expect(paid).toEqual(['guests']);
  });
  it('never ask what nobody can answer', () => {
    for (const id of STORY_IDS) for (const cash of [-3_000, 0, STORY.guests.back - 1, STORY.guests.back]) for (let season = 1; season < 44; season += 1) {
      const state = orchard(season, { cash, labour: 0, sky: 'wet', tale: ['storm'], takings: 9_000, reputation: 6 });
      if (STORIES[id].when(state)) expect(choicesOf(state, id).some(({ labour = 0, cash: price = -Infinity }) => labour === 0 && price <= cash), `${id}, ${season}`).toBe(true);
    }
  });
  it('wait for one quiet season, come now and then after it, and for certain after three', () => {
    const share = (lastEvent: number): number => Array.from({ length: 400 }, (_, i) => storyFor(orchard(10, { lastEvent, rng: i * 7_919 }))).filter((id) => id !== null).length / 400;
    expect(share(9)).toBe(0); expect(share(8)).toBeCloseTo(STORY.chance, 1); expect(share(7)).toBeCloseTo(STORY.chance, 1); expect(share(6)).toBe(1);
  });
  it('take no luck from a season for which none of them fits', () => { const state = orchard(10, { lastEvent: 6, seen: [...STORY_IDS] }), { rng } = state; expect([storyFor(state), state.rng]).toEqual([null, rng]); });
  it('leave the summer before the pigs alone, and cabbage day keeps away from them', () => {
    for (let rng = 0; rng < 200; rng += 1) { const state = orchard(27, { rng, lastEvent: 26, seen: [...STORY_IDS] }); expect(happens(state)).toBeNull(); }
    // So long a quiet brings one for certain, but for the pigs that are on their way.
    for (let rng = 0; rng < 50; rng += 1) { const summer = (seen: readonly EventId[]): EventId | null => happens(orchard(25, { rng, lastEvent: 10, seen: [...seen] })); expect(summer([])).toBeNull(); expect(isStory(summer(['pigs']) ?? 'pigs')).toBe(true); }
  });
  it('earn no good name with a right guess, which the three older ones do', () => {
    const guess = (id: EventId): number => { const state = orchard(23, { reputation: 4 }); Object.assign(state, { phase: 'event', seen: [id], lastEvent: 23, event: { id, step: 'told', choice: 1, outcome: 'second', right: false } }); const up = good(state, () => { apply(state, { type: 'guess', label: LABELS[id] }); }); expect(state.event?.right).toBe(true); return up; };
    expect(STORY_IDS.map(guess).every((up) => up === 0)).toBe(true); expect(guess('cabbage')).toBe(0.5);
  });
});

describe('what comes of them', () => {
  it('friends pay for the next storm, up to a sum, and not for more than it cost', () => {
    const helped = answered(orchard(8, { tale: ['storm'], labour: LABOUR }), 'gale', 0); expect(helped.labour).toBe(LABOUR - 1); expect(later(helped, 1)).toEqual([]);
    for (const [bill, saved] of [[400, 400], [2_000, STORY.friends]] as const) { const state = JSON.parse(JSON.stringify(helped)) as GameState; expect(money(state, () => { expect(later(state, 4, { tale: ['storm'], news: [{ what: 'Storm repairs', amount: -bill }] })).toEqual(['storm', 'friends']); })).toBe(saved); expect(state.later).toEqual([]); }
  });
  it('the bank holds with poles, and comes down without, a year later', () => {
    const poles = orchard(8), left = orchard(8); expect(money(poles, () => { answered(poles, 'slip', 0); })).toBe(-STORY.poles); expect(money(left, () => { answered(left, 'slip', 1); })).toBe(0);
    expect([later(poles, 3), later(left, 3)]).toEqual([[], []]); expect(money(poles, () => { expect(later(poles, 1)).toEqual(['bankHeld']); })).toBe(0); expect(money(left, () => { expect(later(left, 1)).toEqual(['bankFell']); })).toBe(-STORY.slide);
  });
  it('an honest answer brings root tests where nobody has looked, and a better one is found out', () => {
    const state = answered(orchard(8), 'survey', 0); for (const block of state.blocks.slice(0, 5)) block.known.roots = { lo: 0, hi: 20, at: 7 }; expect(later(state, 7)).toEqual([]); expect(later(state, 1)).toEqual(['tests']);
    expect(state.blocks.filter(({ known }) => known.roots?.at === 16).map(({ id }) => id)).toEqual([5, 6, 7, 8]);
    const vain = orchard(8, { reputation: 4 }); expect(good(vain, () => { answered(vain, 'survey', 1); })).toBe(STORY.fame); expect(good(vain, () => { expect(later(vain, 8)).toEqual(['printed']); })).toBe(-STORY.fame);
  });
  it('the spare load sweetens the three sourest a little, and never past its limit', () => {
    const state = orchard(8); [6, 6.5, 7.55, 7.7].forEach((ph, i) => { Object.assign(state.blocks[i] ?? {}, { ph }); });
    expect(money(state, () => { answered(state, 'load', 0); })).toBe(-STORY.load.cost); expect(state.blocks.slice(0, 4).map(({ ph }) => Math.round(ph * 100) / 100)).toEqual([6.1, 6.6, 7.6, 7.7]); expect(money(state, () => { expect(later(state, 4)).toEqual(['favour']); })).toBe(-STORY.load.favour);
  });
  it('the tin waits for the first truffle', () => { const state = answered(orchard(8), 'tin', 0); expect(later(state, 8)).toEqual([]); expect(money(state, () => { expect(later(state, 3, { firstTruffle: 19 })).toEqual(['page']); })).toBe(STORY.tin.shut); });
  it('Ferris names the best block about four times in ten, and the luck of its first winter says whether he was right', () => {
    let best = 0, right = 0;
    for (let seed = 0; seed < 400; seed += 1) {
      const state = Object.assign(orchard(8, { rng: seed * 7_919 }), { seed }); for (const block of state.blocks.slice(1)) block.roots = 30; answered(state, 'roots', 0);
      const his = state.later[0]?.block ?? -1, [tale] = later(state, 15), crops = state.blocks.map((block) => cropOf(state, block).black), mean = crops.reduce((sum, one) => sum + one, 0) / crops.length;
      if (his === 0) best += 1; expect(tale).toBe((crops[his] ?? NaN) > 1.5 * mean ? 'heardRight' : 'heardWrong'); if (tale === 'heardRight') right += 1;
    }
    expect(best / 400).toBeGreaterThan(0.3); expect(best / 400).toBeLessThan(0.48); expect(right / 400).toBeGreaterThan(0.08); expect(right / 400).toBeLessThan(0.5);
  });
  it('night visitors take their share of the last winter four times in ten, this year and next, and lights keep them away', () => {
    let now = 0, next = 0;
    for (let rng = 0; rng < 600; rng += 1) {
      const state = orchard(26, { rng: rng * 7_919, takings: 10_000 }), lost = money(state, () => { answered(state, 'visitors', 1); }); if (state.event?.outcome === 'robbed') now += 1; expect(lost).toBe(state.event?.outcome === 'robbed' ? -800 : 0);
      if (later(state, 1).includes('robbed')) next += 1; expect(state.later).toEqual([]);
    }
    expect(now / 600).toBeCloseTo(STORY.raid.chance, 1); expect(next / 600).toBeCloseTo(STORY.raid.chance, 1); expect(answered(orchard(26, { takings: 10_000 }), 'visitors', 0).later).toEqual([]);
  });
  it.each([['by hand', [{ type: 'sell' }, { type: 'end' }]], ['with the season', [{ type: 'end' }]]] as const)('what is lost on a later winter evening is a share of the winter that was just sold: %s', (_, commands) => {
    for (const id of ['visitors', 'wet'] as const) {
      let lost = 0;
      for (let rng = 0; rng < 12; rng += 1) {
        const state = orchard(27, { rng: rng * 7_919, takings: 100_000, sky: 'wet', crop: { black: 4, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' }, start: 0, hunted: [0], seen: [id], lastEvent: 23, later: [{ id, choice: 1, since: 23, block: null }] });
        for (const command of commands) { apply(state, command); if (state.phase === 'won') apply(state, { type: 'stay' }); }
        if (state.phase === 'work') apply(state, { type: 'end' });
        const bill = state.news.find(({ what }) => what === (id === 'wet' ? 'Rotten truffles' : 'Night visitors')); expect(state.takings).toBeLessThan(20_000); expect(state.takings).toBeGreaterThan(0);
        if (id === 'wet') expect(bill).toBeDefined(); if (bill !== undefined) { lost += 1; expect(bill.amount).toBeCloseTo(-state.takings * (id === 'wet' ? STORY.wet.share : STORY.raid.share), -1); }
      }
      expect(lost).toBeGreaterThan(0);
    }
  });
  it('Gaston has eaten by the time that the winter opens, when he came in autumn', () => {
    const state = answered(orchard(26, { seen: ['pigs', 'cabbage'] }), 'gaston', 0), block = state.later[0]?.block; for (const command of [{ type: 'guess', label: 'tall' }, { type: 'goOn' }, { type: 'end' }] as const) apply(state, command);
    apply(state, { type: 'card', pick: 0 }); expect([state.season, state.hunted]).toEqual([27, [block]]);
  });
  it('the takings of a winter are what came home from the sale, less the share that somebody else has in it', () => {
    const sold = (lifeline: GameState['lifeline']): number => { const state = orchard(27, { takings: 9_000, lifeline, crop: { black: 4, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' }, start: 0, hunted: [0] }); apply(state, { type: 'sell' }); return state.takings; };
    expect(sold('share')).toBeCloseTo(sold(null) * 0.75, -1); expect(sold(null)).toBeGreaterThan(1_000);
  });
  it('nobody comes at night for a winter that brought nothing, and nothing rots', () => {
    for (const id of ['visitors', 'wet'] as const) for (let rng = 0; rng < 40; rng += 1) {
      const state = orchard(27, { rng: rng * 7_919, takings: 100_000, sky: 'wet', seen: [id], lastEvent: 23, later: [{ id, choice: 1, since: 23, block: null }] }), cash = state.cash;
      // No basket has come home, so last winter's takings no longer count.
      apply(state, { type: 'end' }); expect(state.takings).toBe(0); expect(state.tale).not.toContain('robbed'); expect(state.tale).not.toContain('rot'); if (id === 'visitors') expect(state.tale).toContain('spared');
      expect(cash).toBeGreaterThan(0); expect(state.news.some(({ what }) => what === 'Night visitors' || what === 'Rotten truffles')).toBe(false);
    }
  });
  it('a deal at dusk is heard of one time in two, and driving on does good', () => {
    const drove = orchard(27, { reputation: 4 }); answered(drove, 'broker', 0); expect(good(drove, () => { expect(later(drove, 4)).toEqual(['heard']); })).toBe(STORY.fame);
    const tales = Array.from({ length: 400 }, (_, i) => { const state = answered(orchard(27, { rng: i * 7_919 }), 'broker', 1); return later(state, 4)[0]; }); expect(tales.filter((tale) => tale === 'talked').length / 400).toBeCloseTo(0.5, 1); expect(new Set(tales)).toEqual(new Set(['talked', 'quiet']));
  });
  it('the big promise is told on the same evening, and is kept one time in five', () => {
    const paid = Array.from({ length: 600 }, (_, i) => { const state = answered(orchard(27, { rng: i * 7_919 }), 'promise', 1); return money(state, () => { expect(later(state, 0)).toHaveLength(1); }); });
    expect(paid.filter((sum) => sum === STORY.promise.kept).length / 600).toBeCloseTo(STORY.promise.chance, 1); expect(new Set(paid)).toEqual(new Set([STORY.promise.kept, STORY.promise.broken]));
  });
  it('without drains every wet winter takes its tenth, and with them none', () => {
    const wet = { takings: 6_000, sky: 'wet' } as const, state = orchard(27, wet); expect(money(state, () => { answered(state, 'wet', 1); })).toBe(-600);
    for (const [more, lost] of [[wet, -600], [{ ...wet, sky: 'frost' }, 0], [wet, -600]] as const) expect(money(state, () => { later(state, 4, more); })).toBe(lost);
    const dry = orchard(27, wet); expect(money(dry, () => { answered(dry, 'wet', 0); })).toBe(-STORY.wet.drains); expect(dry.later).toEqual([]);
  });
  it('somebody reads the label, which costs more than saying no brings', () => {
    const no = orchard(27, { reputation: 6 }), yes = orchard(27, { reputation: 6 }); answered(no, 'bottle', 0); answered(yes, 'bottle', 1);
    expect([good(no, () => { expect(later(no, 4)).toEqual(['noticed']); }), good(yes, () => { expect(later(yes, 4)).toEqual(['label']); })]).toEqual([STORY.fame, -2 * STORY.fame]);
  });
  it('Gaston shows a good block, and nobody can search it that winter, but the next', () => {
    const state = answered(orchard(26), 'gaston', 0), block = state.later[0]?.block ?? -1; expect(block).toBeLessThan(5); expect(state.blocks[block]?.known.roots?.at).toBe(26); expect(state.hunted).toEqual([]);
    state.season = 27; storiesOpen(state); storiesOpen(state); expect(state.hunted).toEqual([block]); expect(later(state, 0)).toEqual(['gaston']);
    Object.assign(state, { season: 31, hunted: [] }); storiesOpen(state); expect(state.hunted).toEqual([]);
    const winter = answered(orchard(27), 'gaston', 0); expect(winter.hunted).toEqual([winter.later[0]?.block]);
  });
});

it('a run with something owed is saved, and one that cannot be is dropped', () => {
  const state = answered(newGame(1), 'survey', 0); expect(isRun(JSON.parse(JSON.stringify(state)))).toBe(true); expect(state.later).toHaveLength(1);
  const [owed] = state.later; if (owed === undefined) throw new Error('nothing owed');
  for (const damage of [{ later: null }, { later: [{ ...owed, id: 'dragon' }] }, { later: [{ ...owed, since: 9 }] }, { later: [owed, owed] }, { later: [{ ...owed, block: 20 }] }, { later: [{ ...owed, choice: 'x' }] }, { later: [{ ...owed, choice: 7 }] }, { seen: [] }, { lastEvent: 9 }, { lastEvent: 'x' }, { takings: null }]) expect(isRun({ ...state, ...damage }), JSON.stringify(damage)).toBe(false);
  expect(seasonOf(state.season)).toBe('spring');
});
