import { describe, expect, it } from 'vitest';
import { chancesOf, crownOf, dropAt, edgeAt, grassAt, KINDS, meet, specksOf, standing, type Drop, type Fall, type Shower, type Surface } from './rain';

const button: Surface = { x: 20, y: 600, w: 350, h: 60, round: 16, airy: false }, under: Surface = { ...button, y: 670 }, head: Surface = { ...button, y: 10, h: 90, airy: true };
const ground = { x: 195, y: 330, scale: 0.8, stands: () => standing('gisborne') }, shower: Shower = { w: 390, h: 844, kind: KINDS.storm, surfaces: [head, button, under], ground, wind: -1 };
/** Every drop of a storm, at many moments. */
const all = (of: Shower): readonly Drop[] => Array.from({ length: 400 }, (_, t) => Array.from({ length: of.kind.drops }, (__, i) => dropAt(i, t * 0.05, of))).flat();
const splashes = (of: Shower): readonly NonNullable<Drop['splash']>[] => all(of).flatMap(({ splash }) => (splash === null ? [] : [splash]));
/** On the header or the upper button, give or take what a slanted drop goes to the side along a round corner. */
const onEdge = (x: number, y: number): boolean => [head, button].some((one) => [x - 0.5, x, x + 0.5].some((by) => { const at = edgeAt(one, by); return at !== null && Math.abs(at - y) < 2; }));

describe('Where the rain lands', () => {
  it('falls the same each time it is asked', () => { expect(dropAt(7, 3.2, shower)).toEqual(dropAt(7, 3.2, shower)); });
  it('falls the same whether or not it is kept where it lands, and heeds what changes on the page', () => {
    const falls: Fall[] = [];
    for (const of of [shower, { ...shower, surfaces: [under] }]) for (let t = 0; t < 200; t += 1) for (let i = 0; i < 90; i += 1) expect(dropAt(i, t * 0.05, of, falls)).toEqual(dropAt(i, t * 0.05, of));
  });
  it('lands on the earth, on what stands on it, and on the edges of the page', () => { expect(new Set(splashes(shower).map(({ on }) => on))).toEqual(new Set(['earth', 'leaf', 'edge'])); });
  it('splashes on an edge only where the edge is, round its corners too', () => {
    for (const { x, y, on } of splashes(shower)) if (on === 'edge') expect(onEdge(x, y)).toBe(true);
  });
  it('leaves a button dry that stands close under another', () => { expect(splashes(shower).some(({ on, y }) => on === 'edge' && y > 660)).toBe(false); });
  it('wets the earth only on the grass, never on the cut side of the land', () => {
    for (const { x, y, on } of splashes(shower)) if (on === 'earth') { const grass = grassAt((x - ground.x) / ground.scale), at = (y - ground.y) / ground.scale; expect(grass !== null && at >= grass[0] - 0.01 && at <= grass[1] + 0.01).toBe(true); }
  });
  it('leaves nothing where the rain of the distance ends, and draws no drop past its end', () => {
    for (const { far, line, splash } of all(shower)) { if (far) expect(splash).toBeNull(); if (line !== null && splash !== null) expect(line.toy).toBeLessThanOrEqual(splash.y + 0.01); }
  });
  it('keeps the foot of a drop where it landed while the rest of the line comes in, as steep as before', () => {
    let late = 0;
    for (const wind of [1, -1] as const) for (const push of [0, 1]) for (let i = 0; i < 90; i += 1) for (let t = 0; t < 200; t += 1) {
      const falls: Fall[] = [], { line, splash } = dropAt(i, t * 0.02, { ...shower, wind }, falls, () => push);
      if (line === null || splash === null) continue;
      late += 1; expect(line.tox).toBeCloseTo(splash.x); expect((line.x - line.tox) * KINDS.storm.long).toBeCloseTo((line.toy - line.y) * (falls[i]?.lean ?? 0));
    }
    expect(late).toBeGreaterThan(100);
  });
  it('meets a tree where the wind has it when the drop lands, however early that is asked', () => {
    const box = { x: -50, y: -110, w: 100, h: 110 }, bent = (now: number): Shower => ({ ...shower, surfaces: [], ground: { ...ground, stands: (ahead) => [crownOf(box, 0.25 * Math.sin((now + ahead) * 1.9))] } });
    for (let i = 0; i < 90; i += 1) { const falls: Fall[] = [], ends = new Map<number, number>(); for (let t = 0; t < 100; t += 1) { dropAt(i, t * 0.05, bent(t * 0.05), falls); const { round, end } = falls[i] ?? { round: 0, end: 0 }; const first = ends.get(round); if (first === undefined) ends.set(round, end); else if (first < Infinity) expect(end).toBeCloseTo(first); } }
  });
  it('keeps to the page when the land is not to be seen', () => { expect(new Set(splashes({ ...shower, ground: null }).map(({ on }) => on))).toEqual(new Set(['edge'])); });
  it('is lighter without a storm: fewer drops that fall nearly straight, and still land on the ground and the edges', () => {
    const light = { ...shower, kind: KINDS.wet }, slant = (of: Shower): number => { const lines = all(of).flatMap(({ line }) => (line === null || line.toy - line.y < 1 ? [] : [(line.x - line.tox) / (line.toy - line.y)])); return Math.max(...lines); };
    expect(KINDS.wet.drops).toBeLessThan(KINDS.storm.drops / 2); expect(slant(light)).toBeLessThan(0.15); expect(slant(shower)).toBeGreaterThan(0.6);
    expect(new Set(splashes(light).map(({ on }) => on))).toEqual(new Set(['earth', 'leaf', 'edge'])); expect(splashes(light).length).toBeLessThan(splashes(shower).length / 2);
  });
  it.each([1, -1] as const)('falls the way that the wind blows, and lands there as well: %i', (wind) => {
    for (const kind of [KINDS.wet, KINDS.storm]) {
      const of = { ...shower, kind, wind }, drops = all(of);
      for (const { line } of drops) if (line !== null && line.toy - line.y > 1) expect((line.tox - line.x) * wind).toBeGreaterThan(0);
      expect(new Set(splashes(of).map(({ on }) => on))).toEqual(new Set(['earth', 'leaf', 'edge']));
      for (const { x, y, on } of splashes(of)) if (on === 'edge') expect(onEdge(x, y)).toBe(true);
    }
  });
  it('leaves no side of the screen dry, wherever the wind comes from and however hard it blows', () => {
    for (const wind of [1, -1] as const) for (const push of [0, 1]) for (const high of [0, 700]) {
      const lines = Array.from({ length: 400 }, (_, t) => Array.from({ length: 90 }, (__, i) => dropAt(i, t * 0.05, { ...shower, surfaces: [], ground: null, wind }, [], () => push))).flat().flatMap(({ line }) => (line !== null && line.y > high && line.y < high + 100 ? [line.tox] : []));
      expect(lines.some((x) => x < 12)).toBe(true); expect(lines.some((x) => x > 378)).toBe(true);
    }
  });
  it('leans further when a drop sets out in a gust, and keeps to it until it has landed', () => {
    const falls: Fall[] = [], lean = (time: number, push: number): number | undefined => { dropAt(0, time, shower, falls, () => push); return falls[0]?.lean; };
    expect(lean(0.1, 1)).toBeCloseTo(KINDS.storm.lean * 1.45); expect(lean(0.5, 0)).toBeCloseTo(KINDS.storm.lean * 1.45); expect(lean(2, 0)).toBeCloseTo(KINDS.storm.lean);
  });
  it('has nothing to splash on when there is nothing', () => { expect(splashes({ ...shower, ground: null, surfaces: [] })).toEqual([]); });
});

describe('What stands in the rain', () => {
  it('is hit on top, wherever on it a drop is aimed', () => {
    const crown = crownOf({ x: -20, y: -60, w: 40, h: 60 }), hit = meet({ x: 0, y: -20 }, [crown]);
    expect(hit).toMatchObject({ on: 'leaf' }); if (typeof hit !== 'string') expect(hit.y).toBeLessThanOrEqual(crown.low(0));
  });
  it('is hit where it leans to, and as before while it stands upright', () => {
    const box = { x: -50, y: -110, w: 100, h: 110 }, bend = 0.12, up = crownOf(box);
    expect([up.from, up.to, up.top(0), up.foot(0), up.top(30)].map((one) => Math.round(one * 100) / 100)).toEqual([-46, 46, -107.36, -22, -99.09]);
    // Each point of the upright oval, moved as the picture of the tree is.
    for (const way of [1, -1]) for (let a = 0.35; a < 2.8; a += 0.1) {
      const crown = crownOf(box, way * bend), y = -66 - 44 * Math.sin(a), x = 50 * Math.cos(a) + way * Math.tan(bend) * -y, low = -66 + 44 * Math.sin(a), under = 50 * Math.cos(a) + way * Math.tan(bend) * -low;
      expect(-66 - (-66 - crown.top(x)) / 0.94).toBeCloseTo(y); expect(crown.foot(under)).toBeCloseTo(low);
    }
  });
  it('is the sky above the land, and the front below it', () => { expect(meet({ x: 0, y: -400 }, [])).toBe('sky'); expect(meet({ x: 0, y: 200 }, [])).toBe('front'); expect(meet({ x: 0, y: 0 }, [])).toEqual({ x: 0, y: 0, on: 'earth' }); });
  it('has corners as round as the button', () => { expect(edgeAt(button, 195)).toBe(600); expect(edgeAt(button, 24)).toBeGreaterThan(604); expect(edgeAt(button, 22)).toBeNull(); expect(edgeAt(button, 10)).toBeNull(); });
  it('throws its specks up and lets them come down again', () => { for (const { y } of specksOf('edge', 0.5, chancesOf(0.3))) { expect(y).toBeLessThan(0); expect(y).toBeGreaterThan(-9); } for (const { y } of specksOf('edge', 1, chancesOf(0.3))) expect(y).toBeCloseTo(0); });
});
it('meets the van, the longer shed and the trees at Manjimup where they stand, and nothing where they are not', () => {
  const at = (x: number, y: number): string | number => { const hit = meet({ x, y }, standing('manjimup')); return typeof hit === 'string' ? hit : hit.on; };
  expect([at(165, -60), at(-30, -110), at(-100, -170), at(200, -170), at(90, -170)]).toEqual(['leaf', 'leaf', 'leaf', 'leaf', 'leaf']);
  expect([at(-52, -150), at(0, 0), at(-10, -60), at(130, -20)]).toEqual(['sky', 'earth', 'earth', 'earth']);
});
