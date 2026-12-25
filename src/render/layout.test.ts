import { expect, it } from 'vitest';
import { BLOCKS } from '@game/content';
import { BACK_TO_FRONT, blockAt, HALF, nameOf, placeOf } from './layout';

const ids = Array.from({ length: BLOCKS }, (_, id) => id);
it('finds each block under its own middle and near its corners, and nothing beside them all', () => {
  for (const id of ids) {
    const { x, y } = placeOf(id);
    for (const [dx, dy] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]] as const) expect(nameOf(blockAt({ x: x + dx * HALF.w, y: y + dy * HALF.h }) ?? -1)).toBe(nameOf(id));
  }
  expect(blockAt({ x: 1000, y: 0 })).toBeNull();
  expect(blockAt({ x: 0, y: -1000 })).toBeNull();
});
it('draws from the back to the front', () => {
  const heights = BACK_TO_FRONT.map((id) => placeOf(id).y);
  expect([...BACK_TO_FRONT].sort((a, b) => a - b)).toEqual(ids);
  expect(heights).toEqual([...heights].sort((a, b) => a - b));
});
it('names the blocks by row and number', () => { expect([nameOf(0), nameOf(3), nameOf(4), nameOf(19)]).toEqual(['A1', 'A4', 'B1', 'E4']); });
