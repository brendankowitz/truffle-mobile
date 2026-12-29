/** The way from one orchard to another, and back before its pictures are here. */
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { PlaceId } from '@game/content';

interface Loaded { readonly place: PlaceId; readonly close: Mock<() => Promise<void>> }
const { loads, orchards, destroyed } = vi.hoisted(() => ({ destroyed: vi.fn(), loads: [] as { art: Loaded; tell: (done: number) => void; come: () => void; fail: () => void }[], orchards: [] as { place: PlaceId; gone: boolean; surfaces: readonly unknown[] }[] }));
vi.mock('pixi.js/unsafe-eval', () => ({}));
vi.mock('pixi.js', () => ({
  loadTextures: {},
  Application: class {
    stage = { addChild: () => undefined, addChildAt: () => undefined }; renderer = { on: () => undefined }; screen = { width: 390, height: 844 }; canvas = document.createElement('canvas');
    ticker = { maxFPS: 0, start: () => undefined, stop: () => undefined, add: () => undefined }; init = (): Promise<void> => Promise.resolve(); destroy = destroyed;
  },
}));
vi.mock('./art', () => ({ Art: { load: (tell: (done: number) => void, __: unknown, place: PlaceId) => new Promise((come, fail) => { const art = { place, close: vi.fn<() => Promise<void>>(() => Promise.resolve()), hunt: () => Promise.resolve(), home: () => undefined }; loads.push({ art, tell, come: () => { come(art); }, fail: () => { fail(new Error('no net')); } }); }) } }));
vi.mock('./Orchard', () => ({ Orchard: class { readonly #one; view; still = false; constructor(art: Loaded) { const one = { place: art.place, gone: false, surfaces: [] as readonly unknown[] }; this.#one = one; orchards.push(this.#one); this.view = { visible: true, destroy: () => { one.gone = true; } }; } fit = (): void => undefined; get surfaces(): readonly unknown[] { return this.#one.surfaces; } set surfaces(surfaces) { this.#one.surfaces = surfaces; } } }));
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
it('waits for no old orchard to be gone, neither to show the new one nor to go back', async () => {
  const first = stage.go('plenty', null); await quiet(); loads[0]?.come(); expect(await over(first)).toBe(true);
  loads[0]?.art.close.mockImplementationOnce(() => new Promise<void>(() => undefined));
  for (const [i, place] of (['gisborne', 'plenty'] as const).entries()) { const go = stage.go(place, null); await quiet(); loads[i + 1]?.come(); expect(await over(go)).toBe(true); expect(up()).toEqual([place]); }
});
it('lets the rain fall on the same page at the next orchard', async () => {
  const page = [{ x: 0, y: 0, w: 390, h: 60, round: 0, airy: true }]; stage.surfaces(page); const go = stage.go('plenty', null); await quiet(); loads[0]?.come(); await over(go);
  expect([up(), orchards.at(-1)?.surfaces]).toEqual([['plenty'], page]);
});
describe('the first load of all', () => {
  const start = async (): Promise<{ readonly host: HTMLElement; readonly told: Mock; readonly end: () => unknown }> => {
    vi.useFakeTimers(); destroyed.mockClear(); const host = document.createElement('div'), told = vi.fn(); let end: unknown = 'none yet';
    Stage.create(host, told, null, true, 'plenty', 1000).then(({ place }) => { end = place; }, () => { end = 'failed'; });
    await vi.advanceTimersByTimeAsync(0); return { host, told, end: () => end };
  };
  it('fails when no picture has come for so long, leaves no canvas, and gives back what comes in later without a word', async () => {
    try {
      const { host, told, end } = await start(); loads[0]?.tell(0.5); await vi.advanceTimersByTimeAsync(999); expect(end()).toBe('none yet');
      await vi.advanceTimersByTimeAsync(1); expect([end(), host.childElementCount, destroyed.mock.calls.length]).toEqual(['failed', 0, 1]);
      loads[0]?.tell(1); loads[0]?.come(); await vi.advanceTimersByTimeAsync(5000);
      expect([told.mock.calls, host.childElementCount, up(), loads[0]?.art.close.mock.calls.length]).toEqual([[[0.5]], 0, ['gisborne'], 1]);
    } finally { vi.useRealTimers(); }
  });
  it('goes on for as long as pictures come, however slowly, and is not cut off once it is there', async () => {
    try {
      const { host, end } = await start(); for (let i = 1; i < 9; i += 1) { await vi.advanceTimersByTimeAsync(900); loads[0]?.tell(i / 9); }
      loads[0]?.come(); await vi.advanceTimersByTimeAsync(5000);
      expect([end(), host.childElementCount, up(), loads[0]?.art.close.mock.calls.length]).toEqual(['plenty', 1, ['gisborne', 'plenty'], 0]);
    } finally { vi.useRealTimers(); }
  });
  it('fails as before when they cannot be had', async () => {
    try { const { end } = await start(); loads[0]?.fail(); await vi.advanceTimersByTimeAsync(5000); expect([end(), destroyed.mock.calls.length]).toEqual(['failed', 1]); } finally { vi.useRealTimers(); }
  });
});
