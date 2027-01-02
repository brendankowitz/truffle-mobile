import { expect, it } from 'vitest';
import { PLACE_IDS, PLACES, SEASONS } from '@game/content';
import { askedOf, MOST } from './asked';

it.each([
  ['gisborne', 'gisborne'], ['Gisborne', 'gisborne'], ['bay', 'plenty'], ['plenty', 'plenty'], ['bay-of-plenty', 'plenty'], ['Bay of Plenty', 'plenty'], ['BAY_OF_PLENTY', 'plenty'], ['north-canterbury', 'canterbury'], ['northcanterbury', 'canterbury'], ['canterbury', 'canterbury'],
  ['Manjimup', 'manjimup'], ['island', 'cabbage'], ['cabbage', 'cabbage'], [' bay ', 'plenty'],
])('takes %s for %s', (typed, stop) => { expect(askedOf(`?test=${encodeURIComponent(typed)}`)).toEqual({ stop, season: null, cash: null, wrong: [] }); });

it.each(['?test', '?test=', '?test=all', '?test=ALL', '?test=%20'])('opens everything for %s, and has nothing to say', (search) => { expect(askedOf(search)).toEqual({ stop: null, season: null, cash: null, wrong: [] }); });

it('says which words there are for one that it does not know, and each word that it tells leads somewhere', () => {
  for (const typed of ['tasmania', 'nowhere', '<b>', '1']) {
    const { stop, season, cash, wrong } = askedOf(`?test=${encodeURIComponent(typed)}&year=5&money=9`), said = wrong.join(' ');
    expect([stop, season, cash]).toEqual([null, null, null]); expect(said).toContain(`“${typed}”`);
    const words = (/The words are: (.*)\.$/.exec(said)?.[1] ?? '').split(', ');
    // Each word that is told does what it says, and between them they lead to every place there is.
    expect(new Set(words.map((word) => askedOf(`?test=${word}`).stop))).toEqual(new Set([null, ...PLACE_IDS, 'cabbage'])); expect(words.flatMap((word) => askedOf(`?test=${word}`).wrong)).toEqual([]);
  }
  expect(askedOf(`?test=${'x'.repeat(500)}`).wrong.join('').length).toBeLessThan(140);
});

it('counts the years as the game does, from the one before the first', () => {
  expect(askedOf('?test=bay&year=5&season=Winter').season).toBe(23); expect(askedOf('?test=bay&year=5').season).toBe(20); expect(askedOf('?test=bay&season=fall').season).toBe(2);
  // The very first spring is simply a new game.
  expect(askedOf('?test=bay&year=0&season=spring').season).toBeNull();
  for (const place of PLACE_IDS) { const last = PLACES[place].years - 1; expect(askedOf(`?test=${place}&year=${last}&season=winter`)).toMatchObject({ season: PLACES[place].years * 4 - 1, wrong: [] }); expect(askedOf(`?test=${place}&year=${last + 1}`).wrong).toHaveLength(1); }
  for (const [i, season] of SEASONS.entries()) expect(askedOf(`?test=bay&year=2&season=${season}`).season).toBe(8 + i);
});

it('takes money that is a whole number, and no more than there is room for', () => {
  expect(askedOf('?test=bay&money=500000')).toMatchObject({ cash: 500_000, wrong: [] }); expect(askedOf('?test=bay&money=0')).toMatchObject({ cash: 0, wrong: [] });
  for (const money of ['-5', '1.5', 'lots', '1e9', String(MOST + 1)]) expect(askedOf(`?test=bay&money=${money}`)).toMatchObject({ cash: null, wrong: [expect.stringContaining('whole number')] });
});

it('says so where a year or money has no orchard beside it, and leaves out only what it did not understand', () => {
  for (const search of ['?test=all&year=5', '?test=island&money=5', '?test&season=winter']) expect(askedOf(search).wrong).toHaveLength(1);
  expect(askedOf('?test=bay&year=99&season=wet&money=100')).toMatchObject({ stop: 'plenty', season: null, cash: 100 }); expect(askedOf('?test=bay&year=99&season=wet&money=100').wrong).toHaveLength(2);
});
