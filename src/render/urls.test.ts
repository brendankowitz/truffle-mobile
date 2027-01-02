import { readdirSync, readFileSync } from 'node:fs';
import { Assets, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import { PLACE_IDS, PLACES, SEASONS, type PlaceId } from '@game/content';
import { AWAY } from '@game/island';
import { Art } from './art';
import { Shelf } from './shelf';
import { boxOf, cardOf, HALF_FULL, numbersOf, pictureOf, urlOf } from './urls';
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
/** What is drawn, as the files of `design`. */
const drawn = (folder: 'art' | 'cards'): readonly string[] => readdirSync(`design/${folder}`).filter((file) => file.endsWith('.webp') && !file.startsWith('moving-')).map((file) => file.slice(0, -'.webp'.length));
it.each(PLACE_IDS)('has every picture of %s in the build, as somebody can come there', (place) => {
  expect(cardOf(place)).not.toBe('');
  // Gisborne is what everything else is called after.
  const own = drawn('art').filter((name) => name.startsWith(`${place}-`)); if (place !== 'gisborne') expect(own).toEqual(expect.arrayContaining(SEASONS.map((season) => `${place}-land-${season}`)));
  const wild = PLACES[place].wild.flatMap((kind) => ['face', 'face-doing', 'away', 'away-doing', 'wary'].map((pose) => `wild-${kind}-${pose}`));
  for (const name of [...own, ...SEASONS.map((season) => pictureOf(place, `land-${season}`)), `wild-back-${place}`, ...wild]) expect(urlOf(name), name).not.toBe('');
});
it('has every picture of the island in the build, with those of its bird', () => {
  expect(cardOf(AWAY)).not.toBe(''); const all = drawn('art').filter((name) => /^(?:cabbage-|wild-puffin-|wild-back-cabbage$)/.test(name)); expect(all.length).toBeGreaterThan(25); expect(all.filter((name) => urlOf(name) === '')).toEqual([]);
});

/** What `vite.config.ts` says of places that nobody can come to yet. Not all of it need be drawn. */
const unopened = (/UNOPENED: readonly string\[\] = \[([^\]]*)\]/.exec(readFileSync('vite.config.ts', 'utf8'))?.[1] ?? '').split(',').map((name) => name.trim().slice(1, -1));
it('has every picture that is drawn in the build, with its frame, but for what waits for a place that is not open', () => {
  const waits = (name: string): boolean => unopened.some((begins) => name === begins || name.startsWith(`${begins}-`)), all = drawn('art'); expect(all.length).toBeGreaterThan(300);
  expect(all.filter((name) => (urlOf(name) === '') !== waits(name))).toEqual([]); expect(all.filter((name) => (name in FRAMES) === waits(name))).toEqual([]);
  // Both lists have to say the same before the first of them is drawn, and by more than its name if there will be more than one.
  const left = [...readFileSync('src/render/urls.ts', 'utf8').matchAll(/'!\.\.\/\.\.\/design\/art\/([^']*?)(?:-\*)?\.webp'/g)].map(([, name]) => name); expect(left).toEqual(unopened); expect(unopened.length).toBeGreaterThan(5);
  expect(drawn('cards').filter((place) => cardOf(place as PlaceId) !== '').sort()).toEqual([...PLACE_IDS, AWAY].sort());
});
it('has all three files of an animal that moves, or none of them where that waits for a place', () => {
  const all = readdirSync('design/art').filter((file) => file.startsWith('moving-')).sort(), kinds = [...new Set(all.map((file) => file.split('-')[1] ?? ''))]; expect(kinds.length).toBeGreaterThan(1);
  expect(all).toEqual(kinds.flatMap((kind) => [`moving-${kind}-ground.webp`, `moving-${kind}-strip.json`, `moving-${kind}-strip.webp`]));
  for (const kind of kinds) expect([urlOf(`moving-${kind}-strip`), urlOf(`moving-${kind}-ground`), numbersOf(`moving-${kind}-strip`)].map((url) => url !== ''), kind).toEqual(Array(3).fill(!unopened.includes(`moving-${kind}`)));
  // The numbers have a list of their own, which leaves out the same.
  expect([...readFileSync('src/render/urls.ts', 'utf8').matchAll(/'!\.\.\/\.\.\/design\/art\/([^']*?)-\*\.json'/g)].map(([, name]) => name)).toEqual(unopened.filter((name) => name.startsWith('moving-')));
});
it('names no place in the game that nobody can come to', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((name) => /\.(ts|tsx|css)$/.test(name) && !/\.test\.|fixtures/.test(name) && name !== 'render/urls.ts' && name !== 'story/quercy.ts' && name !== 'story/teruel.ts');
  // The rules of it are there, and the tables that go by place have a row for it. No panel names it, and the Almanac has a farm in that country.
  expect(files.length).toBeGreaterThan(60); expect(files.filter((name) => /quercy/i.test(readFileSync(`src/${name}`, 'utf8'))).sort()).toEqual(['app/trial/grown.ts', 'game/content.ts', 'game/stories.ts', 'progress/profile.ts', 'render/rain.ts', 'story/almanac.ts', 'story/apart.ts', 'story/places.ts']);
});
it('shows how full the box is, and shut once it has flown and nothing new is in it', () => {
  const gone = { flew: true, why: 'sent', kg: 5, arrives: 5 } as const;
  expect([0, 0.1, HALF_FULL, HALF_FULL + 0.1, 40].map((kg) => boxOf({ kg, gone: null }))).toEqual(['empty', 'half', 'half', 'full', 'full']);
  expect([boxOf({ kg: 0, gone }), boxOf({ kg: 1, gone }), boxOf({ kg: 0, gone: { ...gone, flew: false } })]).toEqual(['shut', 'half', 'empty']);
});
