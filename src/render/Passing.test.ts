import { Container, Texture } from 'pixi.js';
import { expect, it } from 'vitest';
import type { Art } from './art';
import type { Moment } from './life';
import { Passing } from './Passing';

const AT = { x: 10, y: 10, turn: 0, size: 1, alpha: 1 };
const MOMENT = { clouds: [], walker: null, butterfly: { x: 5, y: 5, pose: 0, side: 1, alpha: 1 }, bits: [{ ...AT, kind: 'leaf' }, { ...AT, kind: 'petal' }, { ...AT, kind: 'snow' }] } as unknown as Moment;
const art = { texture: () => Texture.EMPTY, walks: { hold: () => undefined, frame: () => null } } as unknown as Art;

it('lets nothing fly over the land while somebody looks below it', () => {
  const passing = new Passing(art, new Container()), flying = (): number => passing.air.children.filter(({ visible }) => visible).length;
  passing.draw(MOMENT, null, false);
  expect(flying()).toBe(4);
  passing.draw(MOMENT, null, true);
  expect(flying()).toBe(0);
  passing.draw(MOMENT, null, false);
  expect(flying()).toBe(4);
});
