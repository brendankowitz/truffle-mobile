import { describe, expect, it } from 'vitest';
import { chancesOf, crownOf, dropAt, edgeAt, grassAt, KINDS, meet, specksOf, standing, type Drop, type Fall, type Shower, type Surface } from './rain';

const button: Surface = { x: 20, y: 600, w: 350, h: 60, round: 16, airy: false }, under: Surface = { ...button, y: 670 }, head: Surface = { ...button, y: 10, h: 90, airy: true };
const ground = { x: 195, y: 330, scale: 0.8, stands: standing('gisborne') }, shower: Shower = { w: 390, h: 844, kind: KINDS.storm, surfaces: [head, button, under], ground };
/** Every drop of a storm, at many moments. */
const all = (of: Shower): readonly Drop[] => Array.from({ length: 400 }, (_, t) => Array.from({ length: of.kind.drops }, (__, i) => dropAt(i, t * 0.05, of))).flat();
const splashes = (of: Shower): readonly NonNullable<Drop['splash']>[] => all(of).flatMap(({ splash }) => (splash === null ? [] : [splash]));

describe('Where the rain lands', () => {
  it('falls the same each time it is asked', () => { expect(dropAt(7, 3.2, shower)).toEqual(dropAt(7, 3.2, shower)); });
  it('falls the same whether or not it is kept where it lands, and heeds what changes on the page', () => {
    const falls: Fall[] = [];
    for (const of of [shower, { ...shower, surfaces: [under] }]) for (let t = 0; t < 200; t += 1) for (let i = 0; i < 90; i += 1) expect(dropAt(i, t * 0.05, of, falls)).toEqual(dropAt(i, t * 0.05, of));
  });
  it('lands on the earth, on what stands on it, and on the edges of the page', () => { expect(new Set(splashes(shower).map(({ on }) => on))).toEqual(new Set(['earth', 'leaf', 'edge'])); });
  it('splashes on an edge only where the edge is, round its corners too', () => {
    for (const { x, y, on } of splashes(shower)) if (on === 'edge') expect([head, button].some((one) => { const at = edgeAt(one, x); return at !== null && Math.abs(at - y) < 6; })).toBe(true);
  });
  it('leaves a button dry that stands close under another', () => { expect(splashes(shower).some(({ on, y }) => on === 'edge' && y > 660)).toBe(false); });
  it('wets the earth only on the grass, never on the cut side of the land', () => {
    for (const { x, y, on } of splashes(shower)) if (on === 'earth') { const grass = grassAt((x - ground.x) / ground.scale), at = (y - ground.y) / ground.scale; expect(grass !== null && at >= grass[0] - 0.01 && at <= grass[1] + 0.01).toBe(true); }
  });
  it('leaves nothing where the rain of the distance ends, and draws no drop past its end', () => {
    for (const { far, line, splash } of all(shower)) { if (far) expect(splash).toBeNull(); if (line !== null && splash !== null) expect(line.toy).toBeLessThanOrEqual(splash.y + 0.01); }
  });
  it('keeps to the page when the land is not to be seen', () => { expect(new Set(splashes({ ...shower, ground: null }).map(({ on }) => on))).toEqual(new Set(['edge'])); });
  it('is lighter without a storm: fewer drops that fall nearly straight, and still land on the ground and the edges', () => {
    const light = { ...shower, kind: KINDS.wet }, slant = (of: Shower): number => { const lines = all(of).flatMap(({ line }) => (line === null || line.toy - line.y < 1 ? [] : [(line.x - line.tox) / (line.toy - line.y)])); return Math.max(...lines); };
    expect(KINDS.wet.drops).toBeLessThan(KINDS.storm.drops / 2); expect(slant(light)).toBeLessThan(0.15); expect(slant(shower)).toBeGreaterThan(0.6);
    expect(new Set(splashes(light).map(({ on }) => on))).toEqual(new Set(['earth', 'leaf', 'edge'])); expect(splashes(light).length).toBeLessThan(splashes(shower).length / 2);
  });
  it('has nothing to splash on when there is nothing', () => { expect(splashes({ ...shower, ground: null, surfaces: [] })).toEqual([]); });
});

describe('What stands in the rain', () => {
  it('is hit on top, wherever on it a drop is aimed', () => {
    const crown = crownOf({ x: -20, y: -60, w: 40, h: 60 }), hit = meet({ x: 0, y: -20 }, [crown]);
    expect(hit).toMatchObject({ on: 'leaf' }); if (typeof hit !== 'string') expect(hit.y).toBeLessThanOrEqual(crown.low(0));
  });
  it('is the sky above the land, and the front below it', () => { expect(meet({ x: 0, y: -400 }, [])).toBe('sky'); expect(meet({ x: 0, y: 200 }, [])).toBe('front'); expect(meet({ x: 0, y: 0 }, [])).toEqual({ x: 0, y: 0, on: 'earth' }); });
  it('has corners as round as the button', () => { expect(edgeAt(button, 195)).toBe(600); expect(edgeAt(button, 22)).toBeGreaterThan(606); expect(edgeAt(button, 10)).toBeNull(); });
  it('throws its specks up and lets them come down again', () => { for (const { y } of specksOf('edge', 0.5, chancesOf(0.3))) { expect(y).toBeLessThan(0); expect(y).toBeGreaterThan(-9); } for (const { y } of specksOf('edge', 1, chancesOf(0.3))) expect(y).toBeCloseTo(0); });
});
