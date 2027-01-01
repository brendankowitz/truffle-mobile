import { beforeEach, describe, expect, it, vi } from 'vitest';
import { momentsOf } from '@game/photo';
import { POSES, fetchWild, isPainted, poseOf } from './wild';

const files = vi.hoisted(() => new Set<string>());
vi.mock('@render/urls', () => ({ urlOf: (name: string) => (files.has(name) ? `/${name}.webp` : ''), cardOf: () => '', pictureOf: (_: string, name: string) => name }));
beforeEach(() => { files.clear(); });

describe('the pictures of a wild animal', () => {
  it('are five, and every moment has one', () => {
    const seen = new Set([...Array(300).keys()].flatMap((seed) => momentsOf(seed)).map(poseOf));
    expect([...seen].sort()).toEqual([...POSES].sort());
  });
  it('are used only when the build has all five', () => {
    for (const pose of POSES) { expect(isPainted('weka')).toBe(false); files.add(`wild-weka-${pose}`); }
    expect(isPainted('weka')).toBe(true); expect(isPainted('fantail')).toBe(false);
  });
  it('are asked for all together, and one that cannot be had spoils it', async () => {
    for (const pose of POSES) files.add(`wild-weka-${pose}`);
    const asked: string[] = [];
    await fetchWild('weka', (url) => { asked.push(url); return Promise.resolve(); }); expect(asked).toHaveLength(5);
    await expect(fetchWild('weka', (url) => (url.includes('wary') ? Promise.reject(new Error(url)) : Promise.resolve()))).rejects.toThrow('wary');
    await fetchWild('fantail', () => Promise.reject(new Error('nothing to fetch')));
  });
});
