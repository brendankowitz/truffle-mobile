/** Which picture is on the canvas, whatever order the pictures of two mornings arrive in. */
import { beforeEach, expect, it, vi } from 'vitest';
import type { Hunt } from '@game/hunt';

/** The loads under way, oldest first, with the animal and how many mornings were up when it was asked for, the mornings made, and how many were up each time the pictures were let go of. */
const { loads, made, sent, shown, freed } = vi.hoisted(() => ({ loads: [] as { who: string; up: number; done: () => void; fail: (why: Error) => void }[], made: [] as { hunt: unknown; gone: boolean }[], sent: [] as number[], shown: new Set<unknown>(), freed: [] as number[] }));
vi.mock('pixi.js/unsafe-eval', () => ({}));
vi.mock('pixi.js', () => ({
  loadTextures: {},
  Application: class {
    stage = { addChild: (view: unknown) => { shown.add(view); } }; renderer = { on: () => undefined }; screen = { width: 390, height: 844 };
    canvas = document.createElement('canvas'); ticker = { maxFPS: 0, start: () => undefined, stop: () => undefined, add: () => undefined };
    init = (): Promise<void> => Promise.resolve();
  },
}));
vi.mock('./art', () => ({ Art: { load: () => Promise.resolve({ hunt: (who: string) => new Promise<void>((done, fail) => { loads.push({ who, up: made.filter(({ gone }) => !gone).length, done, fail }); }), home: () => { freed.push(made.filter(({ gone }) => !gone).length); } }) } }));
vi.mock('./Orchard', () => ({ Orchard: class { view = { visible: true }; fit = (): void => undefined; away = (): void => { sent.push(loads.length); }; home = (): void => { sent.length = 0; }; } }));
vi.mock('./Morning', () => ({
  Morning: class {
    still = false; readonly #one; view;
    constructor(_: unknown, hunt: unknown) { const one = { hunt, gone: false }, view = { destroy: () => { one.gone = true; shown.delete(view); } }; this.#one = one; this.view = view; made.push(this.#one); }
    fit = (): void => undefined;
  },
}));
/** The evenings elsewhere: which have come, and which were given back. */
const { evenings } = vi.hoisted(() => ({ evenings: [] as { who: string; done: () => void; closed: boolean }[] }));
import { Stage } from './Stage';

const place = { load: (who: string) => new Promise<never>((done: (island: never) => void) => {
  const view = {}, one = { who, closed: false, done: () => { done({ view, still: false, fit: () => undefined, close: () => { one.closed = true; shown.delete(view); return Promise.resolve(); } } as never); } };
  evenings.push(one);
}) };
const hunt = (name: string): Hunt => ({ name }) as unknown as Hunt, up = (): unknown[] => made.filter(({ gone }) => !gone).map((one) => one.hunt);
let stage: Stage;
beforeEach(async () => {
  loads.length = 0; made.length = 0; sent.length = 0; freed.length = 0; evenings.length = 0; shown.clear();
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => Promise.resolve([]) } });
  stage = await Stage.create(document.createElement('div'), () => undefined, null, true, 'gisborne');
});
const open = (of: Hunt): Promise<void> => stage.openHunt(of, 'hazel', 'mudge', true);

it.each([['the older', [0, 1]], ['the newer', [1, 0]]] as const)('shows the newer of two mornings, and only that, when %s arrives first', async (_, order) => {
  const older = hunt('older'), newer = hunt('newer'), waits = [open(older)];
  stage.closeHunt();
  waits.push(open(newer));
  for (const i of order) { loads[i]?.done(); await waits[i]; }
  expect(up()).toEqual([newer]);
  // The orchard and one morning.
  expect(shown.size).toBe(2);
});
it('shows no morning that was left before its pictures came', async () => {
  const wait = open(hunt('left'));
  stage.closeHunt();
  loads[0]?.done(); await wait;
  expect([up(), shown.size]).toEqual([[], 1]);
});
it('takes the morning that is up away before it asks for another animal, whose coming frees what that one draws from', async () => {
  const first = open(hunt('first'));
  loads[0]?.done(); await first;
  expect(up()).toHaveLength(1);
  const next = stage.openHunt(hunt('next'), 'hazel', 'biscotti', true);
  loads[1]?.done(); await next;
  expect(loads.map(({ who, up: left }) => [who, left])).toEqual([['mudge', 0], ['biscotti', 0]]);
});
it('sends the companion of the orchard home before it asks for the animal of a hunt, so that only one is held', () => { void open(hunt('one')); expect([sent, loads.length]).toEqual([[0], 1]); stage.closeHunt(); expect(sent).toEqual([]); });
it('shows an evening elsewhere in place of the orchard, and gives it back when it is over', async () => {
  const wait = stage.openEvening(place, 'mudge', true); await vi.waitFor(() => { expect(evenings).toHaveLength(1); });
  expect([sent.length, shown.size]).toEqual([1, 1]);
  evenings[0]?.done(); await wait; expect(shown.size).toBe(2);
  stage.closeHunt(); expect([evenings[0]?.closed, shown.size, sent.length]).toEqual([true, 1, 0]);
});
it('gives back an evening that was left before its pictures came, and shows the later of two', async () => {
  const first = stage.openEvening(place, 'mudge', true); await vi.waitFor(() => { expect(evenings).toHaveLength(1); });
  const second = stage.openEvening(place, 'piglet', true); await vi.waitFor(() => { expect(evenings).toHaveLength(2); });
  evenings[1]?.done(); await second; evenings[0]?.done(); await first;
  expect([evenings.map(({ closed }) => closed), shown.size]).toEqual([[true, false], 2]);
});
it('lets go of the pictures once the morning that draws from them is gone, however it ends', async () => {
  const wait = open(hunt('one'));
  loads[0]?.done(); await wait;
  freed.length = 0;
  stage.closeHunt();
  // Kept for the next block, until somebody says that there is none.
  expect([up(), freed]).toEqual([[], []]);
  stage.freeHunt();
  expect(freed).toEqual([0]);
});
it('says so when the pictures cannot be had', async () => {
  const wait = open(hunt('lost'));
  loads[0]?.fail(new Error('no net'));
  await expect(wait).rejects.toThrow('no net');
  expect(up()).toEqual([]);
});
