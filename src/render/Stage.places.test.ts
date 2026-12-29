/** The way from one orchard to another, and back before its pictures are here. */
import { beforeEach, expect, it, vi, type Mock } from 'vitest';
import type { PlaceId } from '@game/content';

interface Loaded { readonly place: PlaceId; readonly close: Mock<() => Promise<void>> }
const { loads, orchards } = vi.hoisted(() => ({ loads: [] as { art: Loaded; come: () => void; fail: () => void }[], orchards: [] as { place: PlaceId; gone: boolean }[] }));
vi.mock('pixi.js/unsafe-eval', () => ({}));
vi.mock('pixi.js', () => ({
  loadTextures: {},
  Application: class {
    stage = { addChild: () => undefined, addChildAt: () => undefined }; renderer = { on: () => undefined }; screen = { width: 390, height: 844 }; canvas = document.createElement('canvas');
    ticker = { maxFPS: 0, start: () => undefined, stop: () => undefined, add: () => undefined }; init = (): Promise<void> => Promise.resolve();
  },
}));
vi.mock('./art', () => ({ Art: { load: (_: unknown, __: unknown, place: PlaceId) => new Promise((come, fail) => { const art = { place, close: vi.fn<() => Promise<void>>(() => Promise.resolve()), hunt: () => Promise.resolve(), home: () => undefined }; loads.push({ art, come: () => { come(art); }, fail: () => { fail(new Error('no net')); } }); }) } }));
vi.mock('./Orchard', () => ({ Orchard: class { readonly #one; view; still = false; constructor(art: Loaded) { const one = { place: art.place, gone: false }; this.#one = one; orchards.push(this.#one); this.view = { visible: true, destroy: () => { one.gone = true; } }; } fit = (): void => undefined; } }));
import { Stage } from './Stage';

const up = (): PlaceId[] => orchards.filter(({ gone }) => !gone).map(({ place }) => place), quiet = (): Promise<void> => new Promise((done) => { setTimeout(done, 5); });
/** Whether it is over by now. */
const over = async (what: Promise<void>): Promise<boolean> => { let done = false; void what.then(() => { done = true; }, () => { done = true; }); await quiet(); return done; };
let stage: Stage;
beforeEach(async () => {
  loads.length = 0; orchards.length = 0;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => Promise.resolve([]) } });
  const made = Stage.create(document.createElement('div'), () => undefined, null, true, 'gisborne'); await quiet(); loads[0]?.come(); stage = await made; loads.length = 0;
});

it('is back at once at the orchard that is on, although the pictures of the other one never come', async () => {
  void stage.go('plenty', null); await quiet(); expect(loads).toHaveLength(1);
  expect(await over(stage.go('gisborne', null))).toBe(true); expect([stage.place, up()]).toEqual(['gisborne', ['gisborne']]);
});
it('gives back what comes in after all, and leaves the orchard as it is', async () => {
  const there = stage.go('plenty', null); await quiet(); await over(stage.go('gisborne', null));
  loads[0]?.come(); expect(await over(there)).toBe(true);
  expect([stage.place, up(), loads[0]?.art.close.mock.calls.length]).toEqual(['gisborne', ['gisborne'], 1]);
});
it('waits for the load that runs when it is sent there again, and begins no second one', async () => {
  void stage.go('plenty', null); await quiet(); void stage.go('gisborne', null); const again = stage.go('plenty', null); await quiet(); expect(loads).toHaveLength(1);
  loads[0]?.come(); expect(await over(again)).toBe(true); expect([stage.place, up(), loads.length, loads[0]?.art.close.mock.calls.length]).toEqual(['plenty', ['plenty'], 1, 0]);
});
it('begins anew when the load that ran has failed meanwhile', async () => {
  stage.go('plenty', null).catch(() => undefined); await quiet(); void stage.go('gisborne', null); const again = stage.go('plenty', null);
  loads[0]?.fail(); await quiet(); expect(loads).toHaveLength(2); loads[1]?.come(); expect(await over(again)).toBe(true); expect(stage.place).toBe('plenty');
});
it('is there as soon as it is shown, also while a picture of the old orchard has still to come before it can go, and only the next change waits for that', async () => {
  const first = stage.go('plenty', null); await quiet(); let closed: () => void = () => undefined;
  loads[0]?.come(); expect(await over(first)).toBe(true);
  loads[0]?.art.close.mockImplementationOnce(() => new Promise<void>((done) => { closed = done; }));
  const back = stage.go('gisborne', null); await quiet(); loads[1]?.come(); expect(await over(back)).toBe(true); expect(up()).toEqual(['gisborne']);
  void stage.go('plenty', null); await quiet(); expect(loads).toHaveLength(2);
  closed(); await quiet(); expect(loads).toHaveLength(3);
});
