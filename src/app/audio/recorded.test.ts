import { existsSync, readdirSync, statSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';
import { PLACE_IDS } from '@game/content';
import { AWAY } from '@game/island';
import { VOICES } from '../../story/voices';
import { addressOf, has, PIECES, songOf } from './recorded';

afterEach(() => { document.head.innerHTML = ''; });
const list = (content: string): void => { document.head.innerHTML = `<meta name="sounds" content="${content}">`; };

it('knows only what the build has listed', () => {
  expect(addressOf('music-warm')).toBeNull();
  list('');
  expect([has('music'), has('voice')]).toEqual([false, false]);
  list('sound/music-warm.mp3?v=12 sound/voice-won.mp3?v=34');
  expect([addressOf('music-warm'), addressOf('music-won'), addressOf('voice-won')]).toEqual(['sound/music-warm.mp3?v=12', null, 'sound/voice-won.mp3?v=34']);
  expect([has('music'), has('voice')]).toEqual([true, true]);
});
it('has the song of a place that has one, and else that of Gisborne', () => {
  list('sound/music-title.mp3?v=1'); expect([songOf('gisborne'), songOf('plenty')]).toEqual(['title', 'title']);
  list('sound/music-title.mp3?v=1 sound/music-plenty.mp3?v=1'); expect([songOf('gisborne'), songOf('plenty')]).toEqual(['title', 'plenty']); expect(songOf('canterbury')).toBe('title');
  list('sound/music-title.mp3?v=1 sound/music-plenty.mp3?v=1 sound/music-canterbury.mp3?v=1'); expect([songOf('plenty'), songOf('canterbury')]).toEqual(['plenty', 'canterbury']);
  expect(songOf('manjimup')).toBe('title'); list('sound/music-title.mp3?v=1 sound/music-manjimup.mp3?v=1'); expect(songOf('manjimup')).toBe('manjimup'); list('sound/music-title.mp3?v=1 sound/music-quercy.mp3?v=1'); expect(songOf('quercy')).toBe('quercy');
  list('sound/music-title.mp3?v=1'); expect(songOf('cabbage')).toBe('title'); list('sound/voice-cabbage.mp3?v=1 sound/music-cabbage.mp3?v=1'); expect(songOf('cabbage')).toBe('cabbage');
});
it('finds a place for every file in the folder, and room on a phone for those of a new player and for those of each place', () => {
  const files = existsSync('public/sound') ? readdirSync('public/sound').filter((name) => name !== 'LICENSE.txt') : [];
  const known = [...PIECES.map((piece) => `music-${piece}.mp3`), ...Object.keys(VOICES).map((id) => `voice-${id}.mp3`)];
  expect(files.filter((name) => !known.includes(name))).toEqual([]);
  const size = (some: readonly string[]): number => some.reduce((all, name) => all + statSync(`public/sound/${name}`).size, 0), of = (place: string) => (name: string): boolean => name === `music-${place}.mp3` || name.startsWith(`voice-${place}-`);
  expect(size(files.filter((name) => ![...PLACE_IDS, AWAY].some((place) => of(place)(name))))).toBeLessThanOrEqual(3 * 1024 * 1024);
  for (const place of [...PLACE_IDS, AWAY]) expect(size(files.filter(of(place))), place).toBeLessThanOrEqual(1024 * 1024);
});
