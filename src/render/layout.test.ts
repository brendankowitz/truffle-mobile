import { describe, expect, it } from 'vitest';
import { BLOCKS } from '@game/content';
import { BACK_TO_FRONT, besideAt, BESIDE, blockAt, BOARD, DIP, dipOf, FENCE, fitOf, goesUnder, HALF, LAIR, lairOf, leanOf, FINGER, GRASS, PERCH, perchOf, POST, placeOf, sharesOf, SLAB, standFree, standsAt, TAIL, type Room } from './layout';

describe('blocks on the picture', () => {
  it('a tap anywhere well inside a block finds that block', () => {
    for (let id = 0; id < BLOCKS; id += 1) for (const [x, y] of [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45], [0.9, 0], [0, -0.9]] as const) {
      const at = placeOf(id);
      expect(blockAt({ x: at.x + x * HALF.w, y: at.y + y * HALF.h }) === id, `block ${id}`).toBe(true);
    }
  });
  it('a tap beside them all finds none', () => { for (const [x, y] of [[400, 0], [-400, 0], [0, 300], [0, -300]] as const) expect(blockAt({ x, y })).toBeNull(); });
  it('draws every block once, and nearer ones later', () => {
    expect([...BACK_TO_FRONT].sort((a, b) => a - b)).toEqual(Array.from({ length: BLOCKS }, (_, id) => id));
    const down = BACK_TO_FRONT.map((id) => placeOf(id).y);
    expect(down).toEqual([...down].sort((a, b) => a - b));
  });
});
describe('the land on the screen', () => {
  /** How much the header and the dock cover while blocks are picked: for one row of buttons, for planting with large text, and for that with a forecast in the header, which is the most. */
  const PICKING: readonly Room[] = [{ w: 360, h: 640, top: 90, bottom: 129 }, { w: 360, h: 640, top: 94, bottom: 309 }, { w: 360, h: 640, top: 113, bottom: 309 }, { w: 390, h: 844, top: 90, bottom: 203 }, { w: 390, h: 844, top: 94, bottom: 408 }].map((room) => ({ ...room, near: true }));
  it.each(PICKING)('a thumb hits every block, and nothing covers one: $w by $h with $bottom covered', (room) => {
    const { x, y, scale } = fitOf(room);
    for (let id = 0; id < BLOCKS; id += 1) {
      const at = placeOf(id), mid = { x: x + at.x * scale, y: y + at.y * scale }, wide = HALF.w * scale, high = HALF.h * scale;
      for (const [right, down] of [[21.9, 0], [-21.9, 0], [0, 21.9], [0, -21.9]] as const) expect(blockAt({ x: (mid.x + right - x) / scale, y: (mid.y + down - y) / scale }) === id, `block ${id}`).toBe(true);
      expect(Math.min(mid.x - wide, room.w - mid.x - wide, mid.y - high - room.top, room.h - room.bottom - mid.y - high), `block ${id}`).toBeGreaterThanOrEqual(0);
    }
  });
  it('gives the blocks all there is when that is too little', () => {
    for (const bottom of [350, 400, 450]) { const room = { w: 360, h: 640, top: 94, bottom, near: true }, { scale } = fitOf(room), free = 640 - 94 - bottom; expect(BOARD.h * scale).toBeLessThanOrEqual(free); expect(BOARD.h * scale).toBeGreaterThan(free - 10); }
  });
  it.each([[230, 150], [290, 187], [300, 400], [380, 330], [900, 200]])('shows the whole land in an opening of %i by %i, with its trees and its tip', (w, h) => {
    const { x, y, scale } = fitOf({ w: 390, h: 844, top: 0, bottom: 0, near: false, frame: { x: 40, y: 130, w, h } });
    // As far as the pictures of both places reach from their own point: measured on design/cards.
    expect([x - 245 * scale, y - 208 * scale, x + 246 * scale, y + 211 * scale].map((side, i) => (i < 2 ? side >= ([40, 130][i] ?? 0) : side <= ([40 + w, 130 + h][i - 2] ?? 0)))).toEqual([true, true, true, true]);
  });
  it('shows all of the slab when no block is to be tapped', () => { for (const w of [360, 390]) expect(SLAB.w * fitOf({ w, h: 844, top: 90, bottom: 200, near: false }).scale).toBeLessThanOrEqual(w); });
});
it('a label that fits the screen stays on it, wherever its block is', () => {
  for (const w of [360, 390, 1000]) for (const wide of [40, 200, w]) for (let x = -20; x <= w + 20; x += 7) {
    const left = Math.max(0, Math.min(w, x)) - leanOf(x, w) * wide;
    expect(left).toBeGreaterThanOrEqual(-1e-9); expect(left + wide).toBeLessThanOrEqual(w + 1e-9);
  }
});
it('a label goes under its block rather than over the header, and over the button up there only when it must', () => {
  expect([10, 45, 46, 101, 102, 400].map((above) => goesUnder(above, 200))).toEqual([true, true, true, true, false, false]);
  expect([10, 45, 46, 101].map((above) => goesUnder(above, 10))).toEqual([true, true, false, false]);
});
// On the smallest phone 94 and 339 are covered at most, which is the Farm in large text.
it.each([[360, 640], [390, 844], [430, 932], [806, 900], [820, 1180], [1000, 700], [1280, 900]].flatMap(([w = 0, h = 0]) => [90, 113, 135].flatMap((top) => [150, 230, 300, h === 640 ? 340 : 360].map((bottom) => ({ w, h, top, bottom, near: true })))))('an animal at $w by $h, $top and $bottom covered, is on the screen and lets every block be tapped', (room) => {
  const { x, y, named } = perchOf(room) ?? { x: NaN, y: NaN, named: false }, { x: midX, y: midY, scale } = fitOf(room);
  expect(x - PERCH.size / 2).toBeGreaterThanOrEqual(4); expect(y - PERCH.size - PERCH.name).toBeGreaterThanOrEqual(room.top); expect(named).toBe(true); expect(y).toBeLessThan(room.h - room.bottom);
  for (let across = 0; across <= PERCH.size; across += 2) for (let up = 0; up <= PERCH.size; up += 2) expect(blockAt({ x: (x - PERCH.size / 2 + across - midX) / scale, y: (y - up - midY) / scale })).toBeNull();
  // The post under a branch stands on the grass from top to bottom, and in front of no block. More is covered nowhere in the game than leaves 200 free.
  if (room.h - room.top - room.bottom < 180) return;
  const corners = GRASS.flatMap((along, i) => (i % 2 === 0 ? [{ x: along, y: GRASS[i + 1] ?? 0 }] : [])), onGrass = (at: { x: number; y: number }): boolean => corners.every((from, i) => { const to = corners[(i + 1) % corners.length] ?? from; return (to.x - from.x) * (at.y - from.y) - (to.y - from.y) * (at.x - from.x) > 0; });
  // Its outline in shares of its picture, which is round at the top.
  for (const [side, down] of [[0.5, 0], [0.2, 0.083], [0.8, 0.083], [0.13, 0.17], [0.87, 0.17], [0, 0.67], [1, 0.67], [0.2, 0.92], [0.8, 0.92], [0.5, 1]] as const) { const at = { x: (x + (side - 0.5) * POST.wide - midX) / scale, y: (y - POST.under + down * (POST.foot + POST.under) - midY) / scale }; expect(onGrass(at), `${side} ${down}`).toBe(true); expect(blockAt(at)).toBeNull(); }
});
it.each([[0, 0], [0, 844], [390, 0], [-1, 844]])('no animal has a place on a screen of %i by %i', (w, h) => {
  for (const near of [true, false]) expect(perchOf({ w, h, top: 90, bottom: 300, near })).toBeNull();
  expect(perchOf({ w: 390, h: 844, top: 90, bottom: 300, near: true, frame: { x: 0, y: 0, w: 0, h: 0 } })).toBeNull();
});
/** Where a picture ends below, as measured in `wild-<kind>-face.webp`: along the tail or the rump from its tip, with how far that may be over the edge, and both feet or the earth that is dug up before them. */
const LONG = { kangaroo: { back: [[1, 40, 5], [3, 41.2, 5], [6, 41.4, 3], [12, 42.3, 3]], feet: [[24, 45.1], [33, 44.1]] }, quenda: { back: [[12, 39.2, 4], [14, 40.7, 1.5], [16, 44, 0], [20, 45.1, 0]], feet: [[27, 45.3], [44, 45.6]] } } as const;
describe.each(['kangaroo', 'quenda'] as const)('the %s', (kind) => {
  it.each([[320, 568], [360, 640], [390, 844], [430, 932], [768, 1024]])('sits on the land, but for the tip of its back, and its feet are behind the fence, at %i by %i', (w, h) => {
    const room: Room = { w, h, top: 94, bottom: Math.round(h * 0.45), near: true }, at = perchOf(room), { x: midX, y: midY, scale } = fitOf(room), { right, down } = TAIL[kind], share = sharesOf(at?.scale ?? 1); if (at === null) throw new Error('no place');
    const [backX = 0, backY = 0] = GRASS, leftX = GRASS[6] ?? 0, leftY = GRASS[7] ?? 0, on = (x: number, y: number): { x: number; y: number } => ({ x: (at.x + PERCH.size / 2 + right - (PERCH.size - x) * share - midX) / scale, y: (at.y + down - (PERCH.size - y) * share - midY) / scale });
    for (const [x, y, over] of LONG[kind].back) { const it = on(x, y), edge = leftY + (backY - leftY) * (it.x - leftX) / (backX - leftX); expect((it.y - edge) * scale, `back at ${x}`).toBeGreaterThan(-over); }
    for (const [x, y] of LONG[kind].feet) { const it = on(x, y); expect(blockAt(it)).toBeNull(); expect(it.x / HALF.w + it.y / HALF.h, `foot at ${x}`).toBeLessThan(2 * FENCE.back.a); }
  });
});
it('where there is a rope, an animal is drawn lower the smaller the land is, and never so low that it would stand on the fence', () => {
  const at = (w: number, h: number): number => perchOf({ w, h, top: 94, bottom: 294, near: true })?.scale ?? NaN;
  expect(dipOf(at(320, 568))).toBeCloseTo(9, 0); expect(dipOf(at(390, 844))).toBeGreaterThan(0); expect(dipOf(at(390, 844))).toBeLessThan(4); expect(dipOf(at(768, 1024))).toBe(0); expect(dipOf(0.1)).toBe(10);
});
/** Where what stands furthest to the left on the ground is in each picture, as measured in `wild-<kind>-face.webp`: its foot, or a tuft beside it. */
const LEFT = { pukeko: [20, 43.4], kingfisher: [18, 43.5], shelduck: [13, 42.1], deer: [10, 43.4] } as const;
it.each([[320, 568], [375, 667], [390, 844], [430, 932]])('whoever stands on the ground has all of it on the land, and is not over a block, at %i by %i', (w, h) => {
  const room: Room = { w, h, top: 94, bottom: 294, near: true }, at = perchOf(room), mid = fitOf(room); if (at === null) throw new Error('no place');
  const [backX = 0, backY = 0] = GRASS, leftX = GRASS[6] ?? 0, leftY = GRASS[7] ?? 0, share = sharesOf(at.scale);
  for (const [place, kind] of [['gisborne', 'pukeko'], ['gisborne', 'kingfisher'], ['gisborne', 'shelduck'], ['manjimup', 'kingfisher'], ['quercy', 'deer']] as const) {
    const [x, y] = LEFT[kind], { right, down } = standsAt(place, kind, at.scale), on = { x: (at.x + PERCH.size / 2 + right - (PERCH.size - x) * share - mid.x) / at.scale, y: (at.y + down - (PERCH.size - y) * share - mid.y) / at.scale };
    // A foot may be on the line that is drawn along the edge.
    expect((on.y - leftY - (backY - leftY) * (on.x - leftX) / (backX - leftX)) * at.scale, `${kind} at ${place}`).toBeGreaterThan(-1.5); expect(blockAt(on)).toBeNull(); expect(blockAt({ ...on, y: (at.y + down - mid.y) / at.scale })).toBeNull();
  }
});
it('only Canterbury and the two with a long back are left as they were', () => { expect(standsAt('canterbury', 'harrier', 0.5)).toEqual({ right: 0, down: 0 }); expect(standsAt('manjimup', 'kangaroo', 0.5)).toEqual(TAIL.kangaroo); expect(standsAt('plenty', 'weka', 0.5)).toEqual({ right: 0, down: DIP }); expect(standsAt('manjimup', 'harrier', 0.5)).toEqual(standsAt('gisborne', 'pukeko', 0.5)); });
// The corner of the land of Quercy is drawn round, so this was measured in the game and not worked out from the grass: on the smallest phone in large text, where the land is at 0.46 of its size, the left end of the lizard's stone was 4 pixels past the edge. It is this far from the right of its picture.
it('the stone of the lizard is on the land where that is smallest, and nobody there is so small that it would be lost', () => {
  const stone = PERCH.size - 14.4, share = sharesOf(0.46); expect(stone * (1 - share)).toBeGreaterThan(4); expect(share).toBeGreaterThan(0.84);
});
it('whoever stands on the ground is drawn whole from a usual phone on', () => { expect([0.74, 0.86, 1.4].map(sharesOf)).toEqual([1, 1, 1]); });
// As measured in the game: the header, and the jobs with the advice.
it.each([[320, 568, 90, 294, 'name'], [320, 568, 94, 303, 'name'], [320, 568, 94, 386, 'none'], [360, 560, 90, 308, 'name'], [360, 560, 94, 335, 'animal'], [667, 375, 90, 291, 'none'], [844, 390, 94, 307, 'none']])('an animal at %i by %i, %i and %i covered, is shown as far as there is room under the header: %s', (w, h, top, bottom, shows) => {
  const at = perchOf({ w, h, top, bottom, near: true }); expect(at === null ? 'none' : at.named ? 'name' : 'animal').toBe(shows);
});
it('an animal whose feet would be under the jobs is not shown, however much room there is above it', () => {
  // The land is told by its frame, and the jobs lie over it.
  const room: Room = { w: 390, h: 844, top: 90, bottom: 300, near: true, frame: { x: 0, y: 90, w: 390, h: 454 } }, feet = perchOf(room)?.y ?? NaN;
  expect(feet).toBeGreaterThan(200); expect(perchOf({ ...room, bottom: 844 - Math.floor(feet) + 2 })).toBeNull(); expect(perchOf({ ...room, bottom: 844 - Math.ceil(feet) - 1 })?.y).toBe(feet);
});
it('an animal and its name are never under the header, nor its feet under the jobs, on any screen', () => {
  for (let w = 300; w <= 900; w += 60) for (let h = 360; h <= 900; h += 36) for (const top of [90, 94, 135]) for (let bottom = 150; bottom <= 400; bottom += 25) {
    const at = perchOf({ w, h, top, bottom, near: true }); if (at === null) continue;
    expect(at.y - PERCH.size).toBeGreaterThanOrEqual(top); expect(at.y).toBeLessThanOrEqual(h - bottom); expect(at.named).toBe(at.y - PERCH.size - PERCH.name >= top);
  }
});
describe('what stands beside the orchard', () => {
  it('stands clear of every block, and a tap on its foot or on its body finds it', () => { BESIDE.forEach(({ x, y }, at) => { expect(blockAt({ x, y })).toBeNull(); for (const up of [0, 9]) expect(besideAt({ x, y: y - up }), `${at} at ${up}`).toBe(at); }); });
  it('never takes a tap that is meant for a block', () => { for (let id = 0; id < BLOCKS; id += 1) for (const [x, y] of [[0, 0], [0.6, 0], [0, 0.6], [0, -0.95], [0, 0.95], [0.3, 0.3], [-0.45, -0.45]] as const) { const at = placeOf(id); expect(besideAt({ x: at.x + x * HALF.w, y: at.y + y * HALF.h })).toBeNull(); } });
  it('is only the stand before the places are there, and the corners of the blocks behind them are theirs', () => {
    expect(blockAt({ x: 55, y: 64 })).toBe(15); expect([besideAt({ x: 55, y: 64 }), besideAt({ x: 55, y: 64 }, 1)]).toEqual([1, null]);
    BESIDE.forEach(({ x, y }, at) => { expect(besideAt({ x, y }, 1)).toBe(at === 0 ? 0 : null); });
  });
  it('can be got at where nothing covers any of it', () => {
    const room = { w: 390, h: 844, top: 90, near: true };
    expect(standFree({ ...room, bottom: 380 })).toBe(true); expect(standFree({ w: 667, h: 375, top: 90, bottom: 290, near: true })).toBe(false); expect(standFree({ ...room, w: 0, bottom: 380 })).toBe(false);
    // Down to where its foot would go under the jobs, a finger finds it on every point of its middle.
    let last = NaN; for (let bottom = 300; bottom < 740; bottom += 1) if (standFree({ ...room, bottom })) last = bottom;
    const { x, y, scale } = fitOf({ ...room, bottom: last }), [stand] = BESIDE; if (stand === undefined) throw new Error('no stand');
    expect(last).toBeGreaterThan(380); expect(y + (stand.y + 8) * scale).toBeLessThanOrEqual(844 - last); expect(x + stand.x * scale).toBeGreaterThan(0);
  });
  it('can be got at only where a finger has 44 pixels each way to hit it, however high the dock is', () => {
    let free = 0, small = 0;
    for (const [w, h] of [[320, 568], [360, 560], [360, 640], [390, 844], [667, 375]] as const) for (let bottom = 100; bottom < h - 60; bottom += 7) for (const near of [false, true]) {
      const room = { w, h, top: 90, bottom, near }, { x, y, scale } = fitOf(room), hits = (px: number, py: number): boolean => py < h - bottom && besideAt({ x: (px - x) / scale, y: (py - y) / scale }) === 0;
      if (!standFree(room)) { small += 1; continue; }
      free += 1; const [stand] = BESIDE; if (stand === undefined) throw new Error('no stand');
      const midX = x + (stand.x + 8) * scale, midY = y + (stand.y - 4) * scale; const xs: number[] = [], ys: number[] = [];
      for (let dx = -60; dx <= 60; dx += 1) for (let dy = -60; dy <= 60; dy += 1) if (hits(midX + dx, midY + dy)) { xs.push(dx); ys.push(dy); }
      for (const along of [xs, ys]) expect(along.reduce((most, one) => Math.max(most, one), -99) - along.reduce((least, one) => Math.min(least, one), 99), JSON.stringify(room)).toBeGreaterThanOrEqual(43);
      // A thumb that comes down a few pixels off still has it.
      for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]] as const) expect(hits(midX + dx, midY + dy), JSON.stringify(room)).toBe(true);
    }
    expect(free).toBeGreaterThan(50); expect(small).toBeGreaterThan(50);
  });
  it('is judged alike with the tile that stands in for it and without', () => {
    for (let bottom = 100; bottom < 560; bottom += 1) for (const spare of [48, 71]) expect(standFree({ w: 360, h: 640, top: 94, bottom: bottom + spare, near: true, spare })).toBe(standFree({ w: 360, h: 640, top: 94, bottom, near: true }));
  });
  it('is one thing at a time, and nothing is far out on the grass', () => { for (const [x, y] of [[-150, 120], [0, -200], [239, -60]] as const) expect(besideAt({ x, y })).toBeNull(); });
});
/** The bush that `tools/models/quercy.py` plants at the right end of the wall: where its foot is, and how far it reaches to the sides and up. Measured in the picture of the land. The others stand further back. */
const BUSHES = [{ x: 209.5, y: -5, aside: 18, up: 43 }] as const;
it('whoever lies by the wall is on open grass, all of him: not on a block, a bush or the edge of the land', () => {
  const { x, y, w, h, filled } = LAIR, left = x + filled.left * w, right = x + filled.right * w, top = y - h + filled.top * h, foot = y - h + filled.bottom * h, [, , cornerX = 0, cornerY = 0, frontX = 0, frontY = 0] = GRASS;
  for (const across of [left, (left + right) / 2, right]) for (const down of [top, (top + foot) / 2, foot]) { expect(blockAt({ x: across, y: down })).toBeNull(); expect(down).toBeLessThan(cornerY + (frontY - cornerY) * (across - cornerX) / (frontX - cornerX)); }
  for (const bush of BUSHES) expect(right < bush.x - bush.aside || left > bush.x + bush.aside || top > bush.y || foot < bush.y - bush.up).toBe(true);
});
it('a tap on whoever lies by the wall takes none from a block or the farm, on any screen on which he is seen', () => {
  let seen = 0;
  for (let w = 300; w <= 900; w += 30) for (let h = 360; h <= 960; h += 40) for (const top of [90, 135]) for (const bottom of [150, 300, 420]) {
    const room: Room = { w, h, top, bottom, near: true }, lair = lairOf(room); if (lair === null) continue;
    seen += 1; const { x, y, scale } = fitOf(room), { at } = lair, { filled } = LAIR;
    expect(at.x + FINGER).toBeLessThanOrEqual(w); expect(at.y).toBeGreaterThanOrEqual(top); expect(at.y + FINGER).toBeLessThanOrEqual(h - bottom);
    expect(lair.left + filled.right * lair.w).toBeLessThanOrEqual(w);
    for (let across = 0; across <= FINGER; across += 2) for (let down = 0; down <= FINGER; down += 2) { const point = { x: (at.x + across - x) / scale, y: (at.y + down - y) / scale }; expect(blockAt(point)).toBeNull(); expect(besideAt(point)).toBeNull(); }
  }
  expect(seen).toBeGreaterThan(100); expect(lairOf({ w: 320, h: 568, top: 90, bottom: 300, near: true })).toBeNull(); expect(lairOf({ w: 390, h: 844, top: 90, bottom: 300, near: true, frame: { x: 0, y: 0, w: 0, h: 0 } })).toBeNull();
});
