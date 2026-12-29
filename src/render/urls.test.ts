import { Assets, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import type { PlaceId } from '@game/content';
import { Art } from './art';
import { Shelf } from './shelf';
import { pictureOf, urlOf } from './urls';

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
