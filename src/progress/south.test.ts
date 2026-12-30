// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { newProfile, parseProfile } from './profile';

vi.mock('@game/content', async (original) => { const all = await original<object & { PLACES: object }>(); return { ...all, PLACE_IDS: Object.keys(all.PLACES) }; });

it('gives no star of a full basket for the best winter of an older save where only what flew counts', () => {
  const feats = { gisborne: { bestKg: 500, wins: 1 }, manjimup: { bestKg: 500, wins: 1 } }, { stars } = parseProfile(JSON.stringify({ ...newProfile(), feats })).profile;
  expect(stars.gisborne).toEqual(['full']); expect(stars.manjimup).toBeUndefined();
});
