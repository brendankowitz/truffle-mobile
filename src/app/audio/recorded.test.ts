import { existsSync, readdirSync, statSync } from 'node:fs';
import { afterEach, expect, it } from 'vitest';
import { VOICES } from '../../story/voices';
import { addressOf, has, PIECES } from './recorded';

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
it('finds a place for every file in the folder, and room for all of them on a phone', () => {
  const files = existsSync('public/sound') ? readdirSync('public/sound').filter((name) => name !== 'LICENSE.txt') : [];
  const known = [...PIECES.map((piece) => `music-${piece}.mp3`), ...Object.keys(VOICES).map((id) => `voice-${id}.mp3`)];
  expect(files.filter((name) => !known.includes(name))).toEqual([]);
  expect(files.reduce((all, name) => all + statSync(`public/sound/${name}`).size, 0)).toBeLessThanOrEqual(3 * 1024 * 1024);
});
