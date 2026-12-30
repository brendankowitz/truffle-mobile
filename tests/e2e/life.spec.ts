/** What moves by itself on the picture must leave nothing behind on the orchard that is played. */
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { COMPANIONS, type PlaceId } from '@game/content';
import { sitting, Stroll, type Walker } from '../../src/render/stroll';
import { awake, begin, comes, endSeason, job, tap } from './playing';

const FRAMES: unknown = JSON.parse(readFileSync('design/art/frames.json', 'utf8'));

test('whoever opens the gate at once sees the trees that they plant', async ({ page }) => {
  test.slow();
  // The show behind the title is in the middle of turning its trees when the gate is opened.
  await begin(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await job(page, 'lime')).toBe(true);
  for (let season = 0; season < 3; season += 1) await endSeason(page);
  expect(await job(page, 'plant', /Hazel/)).toBe(true);
  const look = async (): Promise<string> => { await awake(page); await page.waitForTimeout(1_000); return (await page.screenshot({ clip: { x: 40, y: 140, width: 230, height: 160 } })).toString('base64'); };
  const planted = await look();
  // Without the show the same orchard is drawn from nothing, and nothing moves on either picture.
  await page.reload();
  await tap(page, 'continue');
  await comes(page, 'work');
  expect(await look()).toBe(planted);
});

/** What stands on the land, as corners in the units and from the middle of the board, where `LAND` in `art.ts` puts its picture. Bake the land anew, and these must follow. The sign is a picture of its own. */
type Outlines = Readonly<Record<string, readonly (readonly [number, number])[]>>;
const TANK = [[-128, -73], [-123, -80], [-113, -82], [-102, -79], [-98, -73], [-98, -56], [-107, -49], [-117, -44], [-127, -52]] as const;
const GISBORNE: Outlines = {
  shed: [[-85, -102], [-73, -117], [-62, -116], [-36, -101], [-36, -84], [-55, -71], [-81, -87]],
  tank: TANK,
  caravan: [[143, -68], [158, -77], [185, -61], [185, -48], [172, -41], [150, -45], [143, -51]],
  hedges: [[-55, -127], [-45, -136], [-26, -139], [-26, -181], [64, -181], [64, -135], [85, -143], [102, -126], [107, -103], [122, -107], [142, -92], [140, -79], [40, -140], [-4, -123], [-53, -111]],
};
const MANJIMUP: Outlines = {
  shed: [[-86, -97], [-56, -115], [-50, -115], [-35, -124], [-17, -112], [-19, -98], [-36, -90], [-60, -73], [-81, -84]],
  tank: TANK,
  trunks: [[-117, -80], [-108, -80], [-90, -70], [-97, -70], [-97, -125], [-110, -140]],
  van: [[145, -60], [153, -70], [165, -71], [183, -60], [183, -46], [170, -40], [148, -50]],
  box: [[167, 6], [174, -8], [201, -4], [199, 10], [185, 16]],
};
for (const [place, stands] of [['gisborne', GISBORNE], ['manjimup', MANJIMUP]] as const satisfies readonly (readonly [PlaceId, Outlines])[]) test(`the companion never walks over what stands on the land: ${place}`, async ({ page }) => {
  test.slow();
  const file = (name: string): string => `data:image/webp;base64,${readFileSync(`design/art/${name}.webp`).toString('base64')}`;
  /** Where a picture is solid, row by row. Shadows are not. */
  const solid = (name: string): Promise<{ readonly w: number; readonly on: string }> => page.evaluate(async (src) => {
    const image = new Image(); image.src = src; await image.decode();
    const { width: w, height: h } = image, canvas = new OffscreenCanvas(w, h).getContext('2d'); if (canvas === null) throw new Error('no canvas');
    canvas.drawImage(image, 0, 0); let on = '';
    const { data } = canvas.getImageData(0, 0, w, h); for (let i = 3; i < data.length; i += 4) on += (data[i] ?? 0) > 200 ? '1' : '0';
    return { w, on };
  }, file(name));
  const inside = (corners: readonly (readonly [number, number])[], x: number, y: number): boolean => { let is = false; for (const [i, [x1, y1]] of corners.entries()) { const [x2, y2] = corners.at(i - 1) ?? [0, 0]; if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) is = !is; } return is; };
  const taken = new Map<string, string>(), key = (x: number, y: number): string => `${String(Math.round(x))},${String(Math.round(y))}`;
  for (const [name, corners] of Object.entries(stands)) for (let x = -250; x <= 250; x += 1) for (let y = -200; y <= 50; y += 1) if (inside(corners, x, y)) taken.set(key(x, y), name);
  // As `art.ts` and `Orchard.ts` place them.
  for (const name of ['gate-old', 'gate-new']) { const { w, on } = await solid(name), [left = 0, top = 0] = (FRAMES as Record<string, readonly number[]>)[name] ?? []; for (let i = 0; i < on.length; i += 1) if (on[i] === '1') taken.set(key(-24 + ((i % w) + left - 225) * (0.62 / 3), 166 + (Math.floor(i / w) + top - 252) * (0.62 / 3)), name); }
  const hit = new Map<string, number>(); let looked = 0;
  for (const who of COMPANIONS) {
    const { w, on } = await solid(`walk-${who}`), cells = new Map<string, readonly (readonly [number, number])[]>();
    const cell = (row: number, column: number): readonly (readonly [number, number])[] => {
      const name = `${String(row)}-${String(column)}`, known = cells.get(name); if (known !== undefined) return known;
      const points: (readonly [number, number])[] = []; for (let y = 0; y < 104; y += 2) for (let x = 0; x < 104; x += 2) if (on[(row * 104 + y) * w + column * 104 + x] === '1') points.push([(x - 52) / 2, (y - 72) / 2]);
      expect(points.length).toBeGreaterThan(50); cells.set(name, points); return points;
    };
    const see = ({ x, y, row, column }: Walker): void => { looked += 1; for (const [dx, dy] of cell(row, column)) { const over = taken.get(key(x + dx, y + dy)); if (over !== undefined) hit.set(`${who} over ${over}`, (hit.get(`${who} over ${over}`) ?? 0) + 1); } };
    see(sitting(who));
    for (let seed = 1; seed <= 12; seed += 1) { const stroll = new Stroll(seed, place); for (let i = 0; i < 16 * 600; i += 1) { const now = stroll.step(who, true, 1 / 16); if (now !== null) see(now); } }
  }
  expect(looked).toBeGreaterThan(50_000);
  expect([...hit]).toEqual([]);
});
