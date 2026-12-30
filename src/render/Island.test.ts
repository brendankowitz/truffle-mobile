/** What is on the picture of the island: every clue that `seen` gives, and no more than that. Only the pictures from the net are made up. */
import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { beforeEach, expect, it, vi } from 'vitest';
import { answerOf, buriedIn, dig, lift, newEvening, seen, type Evening, type Seen } from '@game/island';
import { Island, type Sight } from './Island';
import { blockAt } from './layout';
import { pictures } from './store';

let refused = '', slow = '', comes = (): void => undefined;
class Picture {
  onload: () => void = () => undefined; onerror: (why: Error) => void = () => undefined; crossOrigin = ''; complete = false; width = 300; height = 200; #src = '';
  get src(): string { return this.#src; }
  set src(url: string) { this.#src = url; const done = (): void => { if (refused !== '' && url.includes(refused)) this.onerror(new Error('no net')); else this.onload(); }; if (slow !== '' && url.includes(slow)) comes = done; else queueMicrotask(done); }
}
vi.stubGlobal('Image', Picture);
beforeEach(() => { refused = ''; slow = ''; Assets.reset(); pictures.clear(); });

const ROOM = { w: 390, h: 844, top: 64, bottom: 200, near: true }, SEEN: Seen = { holes: [], rings: [], flies: [], puffins: null, left: 3, lifting: null, over: false };
const sight = (part: Partial<Seen>, more: Partial<Sight> = {}): Sight => ({ seen: { ...SEEN, ...part }, gust: false, answer: null, chosen: null, spoken: [], focused: null, ...more });
const all = (of: Container): readonly Container[] => [of, ...of.children.flatMap((one) => all(one))];
const named = (island: Island, label: string): Container => { const one = all(island.view).find((each) => each.label === label); if (one === undefined) throw new Error(label); return one; };
const nameOf = ({ source }: Texture): string => /([^/]*)\.webp/.exec(source.label)?.[1] ?? '';
const wears = (island: Island, label: string): string => { const one = named(island, label); return one instanceof Sprite && one.visible ? nameOf(one.texture) : ''; };
const shown = (island: Island, what: string): readonly number[] => Array.from({ length: 20 }, (_, id) => id).filter((id) => named(island, `${what}-${String(id)}`).visible);
/** Where everything stands, to the last gnat. */
const pose = (island: Island): string => all(island.view).map((one) => [one.x, one.y, one.scale.x, one.scale.y, one.skew.x, one.rotation].join()).join(';');
async function make(): Promise<Island> { const island = await Island.load('mudge'); island.fit(ROOM); return island; }

it('shows the rings, the flies, the holes and whose they are, where they are', async () => {
  const island = await make();
  island.draw(sight({ rings: [2, 10], flies: [13], holes: [{ at: 4, by: 'you', truffle: false, torn: false }, { at: 9, by: 'ferris', truffle: true, torn: false }] }), 0.1);
  expect([shown(island, 'ring'), shown(island, 'flies')]).toEqual([[2, 10], [13]]);
  expect([wears(island, 'plant-3'), wears(island, 'plant-4'), wears(island, 'plant-9')]).toEqual(['cabbage-patch-1', 'cabbage-hole-1', 'cabbage-spade-1']);
  island.draw(sight({}), 0.1);
  expect([shown(island, 'ring'), shown(island, 'flies'), wears(island, 'plant-4')]).toEqual([[], [], 'cabbage-patch-1']);
});
it('lights what the chosen patch speaks of, on the turf under the rings and the flies, and never the patch itself', async () => {
  const island = await make(); island.draw(sight({ rings: [9] }, { chosen: 9, spoken: [5, 8, 9, 10, 13] }), 0.1); expect(shown(island, 'spoken')).toEqual([5, 8, 10, 13]);
  const order = all(island.view).map(({ label }) => label); expect(order.indexOf('spoken-5')).toBeGreaterThan(order.indexOf('tile-19')); for (const over of ['ring-0', 'plant-0', 'mark-0', 'flies-0']) expect(order.indexOf('spoken-19')).toBeLessThan(order.indexOf(over));
  island.draw(sight({ rings: [9] }), 0.1); expect(shown(island, 'spoken')).toEqual([]);
});
it('lays a truffle beside its hole once it is out, and not while it is being lifted', async () => {
  const island = await make(), lies = (torn: boolean | null): number => { island.draw(sight({ holes: [{ at: 4, by: 'you', truffle: true, torn }] }), 0.1); const one = named(island, 'found-4'); return one instanceof Graphics ? one.context.instructions.length : -1; };
  expect(lies(null)).toBe(0); expect(lies(false)).toBeGreaterThan(0); expect(lies(true)).toBeGreaterThan(0);
});
it('lets the puffins look where they are said to look, and has none before they come', async () => {
  const island = await make(), look = (puffins: Seen['puffins']): string => { island.draw(sight({ puffins }), 0.1); return wears(island, 'puffins'); };
  expect([look(null), look('left'), look('middle'), look('right')]).toEqual(['', 'cabbage-puffins-left', 'cabbage-puffins-ahead', 'cabbage-puffins-right']);
});
it('shows by the steam whether the wind may carry farther', async () => {
  const island = await make();
  island.draw(sight({}), 0.1); expect(wears(island, 'steam')).toBe('cabbage-steam');
  island.draw(sight({}, { gust: true }), 0.1); expect(wears(island, 'steam')).toBe('cabbage-gust');
});
it('draws no line to the answer before a field is over, and then one for every truffle', async () => {
  const island = await make(), lines = (): number => { const one = named(island, 'lines'); return one instanceof Graphics ? one.context.instructions.length : -1; };
  let evening: Evening = newEvening(5);
  const draw = (): void => { island.draw({ ...sight({}), seen: seen(evening), answer: answerOf(evening) }, 0.1); };
  draw(); expect(lines()).toBe(0);
  for (const { at } of buriedIn(5, 0)) evening = lift(dig(evening, at), false);
  draw(); expect(seen(evening).over).toBe(true); expect(lines()).toBeGreaterThan(0);
  // The haze of a swarm would lie over the bow that ends in it.
  const hazes = (): readonly boolean[] => Array.from({ length: 20 }, (_, id) => named(island, `flies-${String(id)}`).children[0]?.visible === true); expect(hazes()).not.toContain(true); island.draw(sight({ flies: [13] }), 0.1); expect(hazes()).not.toContain(false); draw();
  // Whose smell went out to sea has no flies.
  expect(shown(island, 'flies')).toEqual([...new Set(buriedIn(5, 0).flatMap(({ flies }) => (flies === null ? [] : [flies])))].sort((a, b) => a - b));
});
it('stands quite still where nothing may move, with every clue on it', async () => {
  const island = await make(), clues = sight({ rings: [2], flies: [13], puffins: 'left' });
  island.still = true; island.draw(clues, 0.5); const before = pose(island);
  island.draw(clues, 3); expect(pose(island)).toBe(before);
  expect([shown(island, 'ring'), shown(island, 'flies'), wears(island, 'steam'), wears(island, 'puffins')]).toEqual([[2], [13], 'cabbage-steam', 'cabbage-puffins-left']);
  island.still = false; island.draw(clues, 3); expect(pose(island)).not.toBe(before);
});
it('moves only the flies, the steam and whoever lies there', async () => {
  const island = await make(), clues = sight({ rings: [2], flies: [13], puffins: 'left', holes: [{ at: 4, by: 'ferris', truffle: true, torn: false }] });
  island.draw(clues, 1); const at = (): readonly string[] => all(island.view).map((one) => [one.x, one.y, one.scale.x, one.scale.y, one.skew.x, one.rotation].join()), before = at();
  island.draw(clues, 1); const now = at(), may = new Set([named(island, 'steam'), named(island, 'companion'), ...named(island, 'flies-13').children]);
  expect(all(island.view).filter((one, i) => now[i] !== before[i] && !may.has(one))).toEqual([]);
  expect([...may].some((one) => now[all(island.view).indexOf(one)] !== before[all(island.view).indexOf(one)])).toBe(true);
});
it.each([[390, 844, 64, 200], [360, 640, 56, 170], [320, 568, 72, 210]])('finds every patch under the finger at %i by %i, all of them between the bars', async (w, h, top, bottom) => {
  const island = await Island.load('biscotti'); island.fit({ w, h, top, bottom, near: false });
  // The picture says where it is once it is drawn.
  all(island.view).forEach((one) => { one.onRender?.(undefined as never); });
  for (let id = 0; id < 20; id += 1) {
    const { x, y, up } = island.spotOf(id);
    expect(blockAt(island.toLand({ x, y }))).toBe(id);
    expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(w); expect(y - up).toBeGreaterThan(top); expect(y + up).toBeLessThan(h - bottom);
  }
  // All the puffins are on the screen, and so is the steam, but for its last faint wisp. The widest of their pictures reaches 38 to the right of its foot.
  const row = named(island, 'puffins'), right = row.x + 38, on = named(island, 'plant-0').parent?.parent; if (on == null) throw new Error('no land');
  expect(on.x + right * on.scale.x).toBeLessThanOrEqual(w); expect(on.y + (named(island, 'steam').y - 142) * on.scale.y).toBeGreaterThanOrEqual(top);
});
it('lays the ground under every ring, and a haze under the flies alone', async () => {
  const island = await make(); island.draw(sight({ rings: [2, 7], flies: [13] }), 0.1); const order = all(island.view), at = (label: string): number => order.indexOf(named(island, label));
  expect(shown(island, 'tile')).toHaveLength(20); expect(shown(island, 'haze')).toEqual([13]);
  for (let id = 0; id < 20; id += 1) for (const ring of [2, 7]) expect(at(`tile-${String(id)}`)).toBeLessThan(at(`ring-${String(ring)}`));
  expect(at('haze-13')).toBeLessThan(at('lines')); expect(at('lines')).toBeLessThan(at('flies-13')); expect(at('lines')).toBeLessThan(at('puffins'));
});
it('gives back all its pictures when it closes, and what came when one of them could not be had', async () => {
  const island = await make(); expect(pictures.size).toBeGreaterThan(10);
  await island.close(); expect(pictures.size).toBe(0);
  refused = 'cabbage-gust'; await expect(Island.load('mudge')).rejects.toThrow();
  await vi.waitFor(() => { expect(pictures.size).toBe(0); });
});
it('says at once that a picture could not be had, and gives back those that come later', async () => {
  refused = 'cabbage-gust'; slow = 'cabbage-land'; await expect(Island.load('mudge')).rejects.toThrow('gust');
  await vi.waitFor(() => { expect(pictures.size).toBe(1); }); comes(); await vi.waitFor(() => { expect(pictures.size).toBe(0); });
  // Whoever tries again at once shares the picture that is still on its way, and keeps it.
  await expect(Island.load('mudge')).rejects.toThrow('gust'); refused = ''; const again = Island.load('mudge'); comes(); const island = await again; await vi.waitFor(() => { expect(pictures.size).toBeGreaterThan(10); }); expect(wears(island, 'steam')).toBe(''); island.draw(sight({}), 0.1); expect(wears(island, 'steam')).toBe('cabbage-steam');
  const { size } = pictures; await new Promise((done) => { setTimeout(done, 20); }); expect(pictures.size).toBe(size); await island.close(); expect(pictures.size).toBe(0);
});
