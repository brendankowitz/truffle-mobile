// @vitest-environment node
import { expect, it } from 'vitest';
import { PLACES } from '@game/content';
import { newProfile, parseProfile } from './profile';

it('reads the star of a full basket from the best winter that flew, as no game that was published kept another number there', () => {
  const { full } = PLACES.manjimup.stars, read = (bestKg: number): readonly string[] | undefined => parseProfile(JSON.stringify({ ...newProfile(), feats: { manjimup: { bestKg, wins: 1 } } })).profile.stars.manjimup;
  expect(read(full)).toEqual(['full']); expect(read(full - 0.1)).toBeUndefined();
});
