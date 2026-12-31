import { afterEach, expect, it, vi } from 'vitest';
import { lastSeasonOf, PLACE_IDS } from '@game/content';
import { AWAY } from '@game/island';
import { isRun } from '@game/saved';
import { isOpen, isPainted, KEY, newProfile, parseProfile } from '@progress/profile';
import { PAGE_IDS } from '../../story/almanac';
import { askedOf } from './asked';
import { grown } from './grown';
import { laid, stored, TRIAL_KEY, trialStore } from './laid';

const seeds = (from: number): (() => number) => { let seed = from; return () => (seed += 1); };
/** As the game reads it. */
const again = (profile: unknown): ReturnType<typeof parseProfile> => parseProfile(JSON.stringify(profile));
afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

it('opens every place and every page, for a save that holds nothing, anything or rubbish', () => {
  for (const text of [null, '', '{', '{"version":999}', JSON.stringify(newProfile())]) {
    const { profile } = laid(text, askedOf('?test=all'), seeds(1)), read = again(profile);
    expect(read.writable).toBe(true); expect(read.profile).toEqual(profile);
    for (const place of [...PLACE_IDS, AWAY] as const) expect(isOpen(read.profile, place), place).toBe(true);
    expect(isPainted(read.profile)).toBe(true); expect(read.profile.pages).toEqual([...PAGE_IDS]); expect(read.profile.runs).toEqual({});
  }
});

it('begins a new orchard at the place that is asked for, and leaves those at the others', () => {
  const first = laid(null, askedOf('?test=bay'), seeds(1)).profile, second = laid(JSON.stringify(first), askedOf('?test=manjimup&money=500000'), seeds(50)).profile, third = laid(JSON.stringify(second), askedOf('?test=bay'), seeds(90)).profile;
  expect(second).toMatchObject({ place: 'manjimup', runs: { manjimup: { season: 0, cash: 500_000 } } }); expect(second.runs.plenty).toEqual(first.runs.plenty);
  expect(third.runs.plenty?.seed).not.toBe(first.runs.plenty?.seed); expect(third.runs.manjimup).toEqual(second.runs.manjimup);
  // Everything open, and nothing begun anew.
  expect(laid(JSON.stringify(third), askedOf('?test'), seeds(1)).profile.runs).toEqual(third.runs);
});

it.each(PLACE_IDS)('comes by the rules to any season at %s, with an orchard that the game goes on with', (place) => {
  for (let season = 1; season <= lastSeasonOf(place); season += 1) {
    const run = grown(place, season, seeds(season * 1000));
    if (run === null) throw new Error(`Nobody came to season ${season}`);
    expect([run.season, run.phase, run.place]).toEqual([season, 'work', place]); expect(isRun(JSON.parse(JSON.stringify(run))), `season ${season}`).toBe(true);
    if (season > 12) { expect(run.blocks.some(({ tree }) => tree !== null)).toBe(true); expect(run.dog).not.toBeNull(); }
  }
}, 120_000);

it('reads the same again after a year, a season and money', () => {
  for (const place of PLACE_IDS) { const { profile, wrong } = laid(null, askedOf(`?test=${place}&year=5&season=winter&money=10000000`), seeds(7)), read = again(profile); expect(wrong).toEqual([]); expect(read.profile).toEqual(profile); expect(read.profile.runs[place]).toMatchObject({ season: 23, cash: 10_000_000 }); }
});

it('has a store that neither reads nor writes the real save', () => {
  localStorage.setItem(KEY, 'real'); const get = vi.spyOn(Storage.prototype, 'getItem'), set = vi.spyOn(Storage.prototype, 'setItem');
  trialStore.write('test'); expect(trialStore.read()).toBe('test');
  expect(TRIAL_KEY).not.toBe(KEY); expect([...get.mock.calls, ...set.mock.calls].map(([key]) => key)).not.toContain(KEY); get.mockRestore(); expect(localStorage.getItem(KEY)).toBe('real');
});

it('remembers the test game where the phone keeps nothing, and says that it is not saved', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  const store = stored('one'); expect(store.read()).toBe('one'); expect(store.write('two')).toBe(false); expect(store.read()).toBe('two');
});
