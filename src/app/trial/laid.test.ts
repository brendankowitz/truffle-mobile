import { afterEach, expect, it, vi } from 'vitest';
import { lastSeasonOf, PLACE_IDS, PLACES, seasonOf, type PlaceId } from '@game/content';
import { AWAY } from '@game/island';
import { isRun } from '@game/saved';
import { isOpen, isPainted, KEY, newProfile, parseProfile, type Profile } from '@progress/profile';
import { PAGE_IDS } from '../../story/almanac';
import { askedOf } from './asked';
import { grown } from './grown';
import { laid, runFor, stored, TRIAL_KEY, trialStore } from './laid';

const seeds = (from: number): (() => number) => { let seed = from; return () => (seed += 1); };
/** As the game reads it. */
const again = (profile: unknown): ReturnType<typeof parseProfile> => parseProfile(JSON.stringify(profile));
afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

/** What an address makes of a save, as when it is opened. */
const opens = (text: string | null, search: string, seed: () => number): Profile => { const asked = askedOf(search), profile = laid(text, asked.stop, runFor(asked, seed).run); if (profile === null) throw new Error('Not to be written over'); return profile; };

it('opens every place and every page, for a save that holds nothing, anything or rubbish', () => {
  for (const text of [null, '', '{', JSON.stringify(newProfile())]) {
    const profile = opens(text, '?test=all', seeds(1)), read = again(profile);
    expect(read.writable).toBe(true); expect(read.profile).toEqual(profile);
    for (const place of [...PLACE_IDS, AWAY] as const) expect(isOpen(read.profile, place), place).toBe(true);
    expect(isPainted(read.profile)).toBe(true); expect(read.profile.pages).toEqual([...PAGE_IDS]); expect(read.profile.runs).toEqual({});
  }
});

it('has nothing to write over a save from a newer version', () => { for (const search of ['?test=all', '?test=bay', '?test=island']) expect(() => opens(JSON.stringify({ ...newProfile(), version: newProfile().version + 1 }), search, seeds(1))).toThrow('Not to be written over'); });

it('begins a new orchard at the place that is asked for, and leaves those at the others', () => {
  const first = opens(null, '?test=bay', seeds(1)), second = opens(JSON.stringify(first), '?test=manjimup&money=500000', seeds(50)), third = opens(JSON.stringify(second), '?test=bay', seeds(90));
  expect(second).toMatchObject({ place: 'manjimup', runs: { manjimup: { season: 0, cash: 500_000 } } }); expect(second.runs.plenty).toEqual(first.runs.plenty);
  expect(third.runs.plenty?.seed).not.toBe(first.runs.plenty?.seed); expect(third.runs.manjimup).toEqual(second.runs.manjimup);
  // Everything open, and nothing begun anew.
  expect(opens(JSON.stringify(third), '?test', seeds(1)).runs).toEqual(third.runs);
});

// Those that wait for their day too, or a link to one would find nobody there once it opens.
it.each(Object.keys(PLACES) as PlaceId[])('comes by the rules to any season at %s, with an orchard that the game goes on with', (place) => {
  for (let season = 1; season <= lastSeasonOf(place); season += 1) {
    const run = grown(place, season, seeds(season * 1000));
    if (run === null) throw new Error(`Nobody came to season ${season}`);
    expect([run.season, run.phase, run.place]).toEqual([season, PLACES[place].beetles !== null && seasonOf(season) === 'winter' ? 'traps' : 'work', place]); expect(isRun(JSON.parse(JSON.stringify(run))), `season ${season}`).toBe(true);
    if (season > 12) { expect(run.blocks.some(({ tree }) => tree !== null)).toBe(true); expect(run.dog).not.toBeNull(); }
  }
}, 120_000);

it('reads the same again after a year, a season and money', () => {
  for (const place of PLACE_IDS) { const search = `?test=${place}&year=5&season=winter&money=10000000`, profile = opens(null, search, seeds(7)), read = again(profile); expect(runFor(askedOf(search), seeds(7)).wrong).toEqual([]); expect(read.profile).toEqual(profile); expect(read.profile.runs[place]).toMatchObject({ season: 23, cash: 10_000_000 }); }
});

it('has a store that neither reads nor writes the real save', () => {
  localStorage.setItem(KEY, 'real'); const get = vi.spyOn(Storage.prototype, 'getItem'), set = vi.spyOn(Storage.prototype, 'setItem');
  trialStore.write('test'); expect(trialStore.read()).toBe('test');
  expect(TRIAL_KEY).not.toBe(KEY); expect([...get.mock.calls, ...set.mock.calls].map(([key]) => key)).not.toContain(KEY); get.mockRestore(); expect(localStorage.getItem(KEY)).toBe('real');
});

it('goes on giving what the game began with where the phone keeps nothing, and what is there once it does', () => {
  const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  const store = stored('one'); expect(store.read()).toBe('one'); expect(store.write('two')).toBe(false); expect(store.read()).toBe('one');
  full.mockRestore(); expect(store.write('three')).toBe(true); expect(store.read()).toBe('three'); localStorage.setItem(TRIAL_KEY, 'of another window'); expect(store.read()).toBe('of another window');
});
