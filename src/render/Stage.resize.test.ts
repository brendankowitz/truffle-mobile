/** Where a tap lands while the canvas changes its size: on the land as it is on the screen. */
import { beforeEach, expect, it, vi } from 'vitest';
import type { Container } from 'pixi.js';
import { newGame } from '@game/newGame';

/** As Pixi does it: a canvas of another size is drawn at once, and otherwise when the ticker says so. */
const { app } = vi.hoisted(() => ({ app: {} as { render: () => void; resize: (width: number, height: number) => void } }));
vi.mock('pixi.js/unsafe-eval', () => ({}));
vi.mock('pixi.js', async (real) => {
  const pixi = await real<typeof import('pixi.js')>();
  const drawn = (one: Container): void => { (one.onRender as (() => void) | null)?.(); one.children.forEach(drawn); };
  return {
    ...pixi,
    Text: class extends pixi.Container { text = ''; anchor = { set: () => undefined }; },
    Application: class {
      stage = new pixi.Container(); screen = { width: 390, height: 844 }; #fit = (): void => undefined;
      renderer = { on: (_: string, fit: () => void) => { this.#fit = fit; } };
      canvas = document.createElement('canvas'); ticker = { maxFPS: 0, start: () => undefined, stop: () => undefined, add: () => undefined };
      init = (): Promise<void> => { app.render = () => { drawn(this.stage); }; app.resize = (width, height) => { Object.assign(this.screen, { width, height }); this.#fit(); app.render(); }; return Promise.resolve(); };
    },
  };
});
vi.mock('./art', async () => { const { Sprite, Texture } = await import('pixi.js'); return { Art: { load: () => Promise.resolve({ sprite: () => new Sprite(), texture: () => Texture.EMPTY, dress: () => undefined, lands: { hold: () => undefined, has: () => false }, skies: { has: () => false, hold: () => undefined }, walks: { frame: () => null, hold: () => undefined } }) } }; });
import { PLAIN } from './Orchard';
import { Stage } from './Stage';

const state = newGame(5), all = state.blocks.map(({ id }) => id);
let stage: Stage;
const tick = (): void => { stage.drawOrchard(state, PLAIN, 0.03); app.render(); }, places = (): { x: number; y: number }[] => all.map((id) => stage.spotOf(id)), hits = (at = places()): (number | null)[] => at.map((spot) => stage.blockAt(spot));
beforeEach(async () => {
  Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => Promise.resolve([]) } });
  stage = await Stage.create(document.createElement('div'), () => undefined, null, true, 'gisborne');
  stage.room(92, 260, true); tick();
});

it('goes by the new place at once after a turn, also after there was no room at all', () => {
  expect(hits()).toEqual(all);
  app.resize(844, 390);
  expect(hits()).toEqual(all);
  app.resize(0, 0); app.resize(390, 844);
  expect(hits()).toEqual(all);
});
it('goes by the old place when only the panels have changed, until the land is drawn at the new one', () => {
  const old = places();
  stage.room(92, 420, true);
  expect(places()).not.toEqual(old);
  expect(hits(old)).toEqual(all);
  tick();
  expect(hits()).toEqual(all);
});
