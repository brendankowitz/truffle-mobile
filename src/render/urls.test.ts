import { readdirSync, readFileSync } from 'node:fs';
import { Assets, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import { PLACE_IDS, PLACES, SEASONS, type PlaceId } from '@game/content';
import { Art } from './art';
import { Shelf } from './shelf';
import { boxOf, cardOf, HALF_FULL, pictureOf, urlOf } from './urls';
import { FRAMES } from './framed';

// No place has pictures of its own yet. A place that is called "sky" would have: its "summer" is `sky-summer`.
const SKY = 'sky' as PlaceId;
afterEach(() => { vi.restoreAllMocks(); });

it('takes a place’s own picture where there is one, and the shared one where there is none', () => {
  expect([pictureOf(SKY, 'summer'), pictureOf(SKY, 'gate-old'), pictureOf('gisborne', 'sky-summer')]).toEqual(['sky-summer', 'gate-old', 'sky-summer']);
});
it('fetches and frees it on the shelf by that address, and hands it out by the shared name', async () => {
  const load = vi.spyOn(Assets, 'load').mockResolvedValue(Texture.WHITE as never), unload = vi.spyOn(Assets, 'unload').mockResolvedValue(), shelf = new Shelf(SKY);
  await shelf.first(['summer', 'gate-old']);
  expect(load.mock.calls.map(([url]) => url)).toEqual([urlOf('sky-summer'), urlOf('gate-old')]);
  expect([shelf.get('summer'), shelf.get('sky-summer')]).toEqual([Texture.WHITE, null]);
  await shelf.first([]);
  expect(unload.mock.calls.flatMap(([url]) => url)).toEqual([urlOf('sky-summer'), urlOf('gate-old')]);
});
it('places it by what was trimmed off itself, not off the shared one', async () => {
  vi.spyOn(Assets, 'load').mockResolvedValue(Texture.WHITE as never);
  const shared = await Art.load(() => undefined), own = await Art.load(() => undefined, [], 'gate' as PlaceId);
  expect(own.frameOf('old')).toEqual(shared.frameOf('gate-old'));
  expect(own.frameOf('land-summer')).toEqual(shared.frameOf('land-summer'));
  expect(shared.frameOf('old')).toEqual({ left: 0, top: 0, w: 1, h: 1 });
});
/** What is drawn, as the files of `design`, whether the build takes them or not. */
const drawn = (folder: 'art' | 'cards'): readonly string[] => readdirSync(`design/${folder}`).filter((file) => file.endsWith('.webp')).map((file) => file.slice(0, -'.webp'.length));
it.each(PLACE_IDS)('has every picture of %s in the build, as somebody can come there', (place) => {
  expect(cardOf(place)).not.toBe('');
  // Gisborne is what everything else is called after.
  const own = drawn('art').filter((name) => name.startsWith(`${place}-`)); if (place !== 'gisborne') expect(own).toEqual(expect.arrayContaining(SEASONS.map((season) => `${place}-land-${season}`)));
  const wild = PLACES[place].wild.flatMap((kind) => ['face', 'face-doing', 'away', 'away-doing', 'wary'].map((pose) => `wild-${kind}-${pose}`));
  for (const name of [...own, ...SEASONS.map((season) => pictureOf(place, `land-${season}`)), `wild-back-${place}`, ...wild]) expect(urlOf(name), name).not.toBe('');
});

/** What `vite.config.ts` says of places that nobody can come to yet. */
const unopened = (/UNOPENED: readonly string\[\] = \[([^\]]*)\]/.exec(readFileSync('vite.config.ts', 'utf8'))?.[1] ?? '').split(',').map((name) => name.trim().slice(1, -1));
it('leaves out of the build whatever waits for a place that is not open, and nothing else', () => {
  const waits = (name: string): boolean => unopened.some((begins) => name === begins || name.startsWith(`${begins}-`)), all = drawn('art');
  for (const begins of unopened) expect(all.some((name) => name === begins || name.startsWith(`${begins}-`)), begins).toBe(true);
  expect(all.filter((name) => (urlOf(name) === '') !== waits(name))).toEqual([]);
  expect(all.filter((name) => (name in FRAMES) === waits(name))).toEqual([]);
  expect(drawn('cards').filter((place) => cardOf(place as PlaceId) !== '').sort()).toEqual([...PLACE_IDS].sort());
});
it('names no place in the game that nobody can come to', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((name) => /\.(ts|tsx|css)$/.test(name) && !/\.test\.|fixtures/.test(name) && !name.endsWith('urls.ts'));
  const read = (name: string): string => readFileSync(`src/${name}`, 'utf8'), waits = ['game/island.ts', 'render/Island.ts', ...['Evening.ts', 'Gate.tsx', 'View.tsx', 'index.ts', 'words.ts'].map((name) => `app/island/${name}`), 'story/island.ts', 'story/manjimup.ts'];
  // The island is there before anybody can go to it. Its rules, its picture, its words and how it is played may name it for as long as nothing in the game asks for them, but for their types. The save asks for the rules, to keep an evening, and it and the pictures name the bird: neither is read by a player. The words of Manjimup wait as well, and their own test holds that nothing asks for them.
  const keeps = ['progress/profile.ts'], names = [...waits, ...keeps, 'game/photo.ts'];
  expect(files).toEqual(expect.arrayContaining([...waits, ...names])); expect(files.filter((name) => ![...waits, ...keeps].includes(name) && /^(?:import|export) (?!type\b)[^;]*from '[^']*\/island'|import\('[^']*\/island'\)/im.test(read(name)))).toEqual([]);
  expect(read('app/apart.ts')).toMatch(/export const ISLAND: .* = null;/);
  // Its rules are there, and the tables that go by place have a row for it. No panel names it.
  const rows = ['game/content.ts', 'progress/profile.ts', 'render/rain.ts', 'render/stroll.ts', 'story/apart.ts', 'story/places.ts']; expect(files.filter((name) => !waits.includes(name) && /manjimup/i.test(read(name))).sort()).toEqual(rows);
  expect(files.length).toBeGreaterThan(60); expect(files.filter((name) => !waits.includes(name) && /karri|sterling vance|smells of cabbage/i.test(read(name)))).toEqual([]);
  // Its animals are kinds among the others, by name and by colour. What is told of them is not there.
  expect(files.filter((name) => !waits.includes(name) && /kangaroo|quenda/i.test(read(name))).sort()).toEqual(['app/components/Wild.tsx', 'game/content.ts', 'story/visits.ts']); expect(files.filter((name) => !names.includes(name) && /puffin/i.test(read(name)))).toEqual([]);
});
it('shows how full the box is, and shut once it has flown and nothing new is in it', () => {
  const gone = { flew: true, why: 'sent', kg: 5, arrives: 5 } as const;
  expect([0, 0.1, HALF_FULL, HALF_FULL + 0.1, 40].map((kg) => boxOf({ kg, gone: null }))).toEqual(['empty', 'half', 'half', 'full', 'full']);
  expect([boxOf({ kg: 0, gone }), boxOf({ kg: 1, gone }), boxOf({ kg: 0, gone: { ...gone, flew: false } })]).toEqual(['shut', 'half', 'empty']);
});
