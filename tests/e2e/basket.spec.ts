/** What has been dug is seen on every tab with its weight, and a tap on it asks what to do with it. */
import { expect, test, type Page } from '@playwright/test';
import { isRun } from '@game/saved';
import type { GameState } from '@game/state';
import { newProfile } from '@progress/profile';
import { drawn, placesOf, tab, tap } from './playing';
import { at, goOn, kept } from './saves';
import { open as openSouth, reach } from './southern';

const SIZES = [[390, 844, false], [360, 640, false], [360, 640, true], [320, 568, true], [667, 375, false], [667, 375, true]] as const, TABS = ['Ground', 'Farm', 'Bank', 'Kennel'] as const;
interface Box { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
const meet = (one: Box, other: Box): boolean => one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height;
const laden = (visit: boolean): GameState => { const run = at('market'); run.cash = 128_400; run.wild.visit = visit ? { kind: 'pukeko', seed: 21 } : null; Object.assign(run.crop ?? {}, { black: 28.4, small: 0, over: 0.1, unripe: 0, rival: 0 }); expect(isRun(run)).toBe(true); return run; };
const open = async (page: Page, large: boolean, visit: boolean): Promise<void> => { await goOn(page, laden(visit), { settings: { ...newProfile().settings, large } }); };
/** That a finger gets at the basket, and that it lies over nothing else that takes a tap. */
async function free(page: Page, where: string): Promise<void> {
  await drawn(page); const box = await page.getByTestId('basket').boundingBox(); if (box === null) throw new Error(`No basket: ${where}`);
  expect(box.width, where).toBeGreaterThanOrEqual(44); expect(box.height, where).toBeGreaterThanOrEqual(44);
  const { over, inside } = await page.getByTestId('basket').evaluate((one) => { const { left, top, width, height } = one.getBoundingClientRect(); return { over: [[0.1, 0.1], [0.9, 0.1], [0.5, 0.5], [0.1, 0.9], [0.9, 0.9]].every(([x = 0, y = 0]) => one.contains(document.elementFromPoint(left + width * x, top + height * y))), inside: one.scrollWidth <= one.clientWidth + 1 }; }); expect([over, inside], where).toEqual([true, true]);
  for (const other of await page.locator('.head button, [data-testid=wishes], [data-testid=visitor], .corner .below:not([data-testid=basket])').all()) { const its = await other.boundingBox(); if (its !== null) expect(meet(box, its), `${where}: over ${await other.innerText()}`).toBe(false); }
  // The middle of each block. Where the land at rest is so small that no finger tells its blocks apart, they are picked on a larger one.
  const places = await placesOf(page, Array.from({ length: 20 }, (_, one) => one)); if ((places[0]?.up ?? 0) * 2 < 36) return;
  for (const [id, { x, y }] of places.entries()) expect(meet(box, { x, y, width: 0, height: 0 }), `${where}: over block ${id}`).toBe(false);
}
for (const [width, height, large] of SIZES) for (const visit of [false, true]) test(`the basket can be seen and tapped on every tab at ${width} by ${height}${large ? ' with large text' : ''}${visit ? ', beside an animal' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, large, visit);
  for (const name of TABS) { await tab(page, name); await free(page, name); await expect(page.getByTestId('basket')).toHaveText('28.5 kg'); await expect(page.locator('[data-testid=visitor], [data-testid=passing]')).toHaveCount(visit ? 1 : 0); if (height > width) await expect(page.getByRole('button', { name: 'Look below' })).toBeVisible(); }
  await tap(page, 'way-rake'); await free(page, 'while a block is picked');
});
for (const [width, height, large] of SIZES) test(`the basket is kept, and then sold, from another tab at ${width} by ${height}${large ? ' with large text' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, large, false); await tab(page, 'Bank');
  await tap(page, 'basket'); await expect(page.getByRole('dialog', { name: 'Market' })).toContainText('A sale ends this winter’s hunts.'); await tap(page, 'keep');
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Bank' })).toHaveAttribute('aria-current', 'page'); await expect(page.getByTestId('basket')).toBeVisible();
  await tap(page, 'basket'); await tap(page, 'sell'); await expect(page.getByTestId('basket')).toHaveCount(0); expect((await kept(page)).runs.gisborne).toMatchObject({ sold: true });
});
test('the basket is there as soon as a hunt is over', async ({ page }) => {
  const run = at('winter'); run.wild.visit = null; await goOn(page, run); await expect(page.getByTestId('basket')).toHaveCount(0);
  await tab(page, 'Kennel'); await tap(page, 'way-rake'); await page.getByTestId(`block-${run.blocks.findIndex(({ flies }) => flies)}`).dispatchEvent('click'); await tap(page, 'setout'); await expect(page.getByTestId('basket')).toBeVisible();
});
for (const [width, height, large] of SIZES) test(`the box of the fourth orchard is shown in the same place at ${width} by ${height}${large ? ' with large text' : ''}`, async ({ page }) => {
  const run = reach(({ phase, crop, box }) => phase === 'work' && crop !== null && (box?.kg ?? 0) > 1); run.wild.visit = null; await page.setViewportSize({ width, height }); await openSouth(page, run, large);
  for (const name of TABS) { await tab(page, name); await free(page, name); } await expect(page.getByTestId('basket')).toHaveAccessibleName(/^Box, [\d.]+ kg/);
  await tap(page, 'basket'); await expect(page.getByRole('dialog')).toBeVisible(); await tap(page, 'keep'); await expect(page.getByTestId('basket')).toBeVisible();
});
for (const [width, height, large] of [[375, 667, false], [360, 640, true], [320, 568, true], [390, 844, false]] as const) for (const visit of [false, true]) test(`a wish can still be opened while the basket waits at ${width} by ${height}${large ? ' with large text' : ''}${visit ? ', beside an animal' : ''}`, async ({ page }) => {
  const run = laden(visit); run.wishes = { open: [{ id: 'named', since: 0, count: 0 }, { id: 'three', since: 0, count: 1 }], done: [], gone: [], half: false }; expect(isRun(run)).toBe(true);
  await page.setViewportSize({ width, height }); await goOn(page, run, { settings: { ...newProfile().settings, large } }); await tab(page, 'Kennel'); await free(page, 'Kennel');
  // Just one way in: the tag over the land where it has room, or else the link.
  const way = page.locator('[data-testid=wishes]:visible, [data-testid=wishlink]:visible'); await expect(way).toHaveCount(1); const box = await way.boundingBox(); expect(box?.width).toBeGreaterThanOrEqual(44); expect(box?.height).toBeGreaterThanOrEqual(43.9);
  await way.tap(); await expect(page.getByRole('dialog', { name: 'Two wishes' })).toBeVisible(); await tap(page, 'farm-back'); await expect(page.getByTestId('basket')).toBeVisible();
});
for (const [width, height, large] of [[320, 568, true], [320, 568, false], [360, 640, true], [667, 375, false], [667, 375, true]] as const) for (const long of [false, true]) test(`without a kitchen nobody can sell before the sum is to be seen at ${width} by ${height}${large ? ' with large text' : ''}${long ? ', with a broken promise' : ''}`, async ({ page }) => {
  const run = laden(false); Object.assign(run.farm, { places: [null, null] }); if (long) { run.signed = 40; Object.assign(run.crop ?? {}, { small: 0.8, unripe: 0.4, rival: 0.3 }); } expect(isRun(run)).toBe(true);
  await page.setViewportSize({ width, height }); await goOn(page, run, { settings: { ...newProfile().settings, large } }); await tap(page, 'basket'); await expect(page.locator('.market')).toBeVisible(); await expect(page.locator('.market .tiles')).toHaveCount(0);
  await page.evaluate(async () => Promise.all(document.getAnimations().map(async (one) => one.finished.catch(() => undefined))));
  const sum = await page.locator('.market .sum').boundingBox(), sell = await page.getByTestId('sell').boundingBox(); if (sum === null || sell === null) throw new Error('No sum or no button');
  expect(sum.y + sum.height).toBeLessThanOrEqual(sell.y); if (!long) expect(sum.y + sum.height).toBeLessThanOrEqual(height);
  // And the sum is not broken in two.
  expect(sum.height).toBeLessThan(44);
});
test('an animal and the basket never lie over each other, however high the dock is', async ({ page }) => {
  await open(page, false, true); await page.setViewportSize({ width: 360, height: 640 }); let lines = 0, seen = 0;
  for (let high = 150; high <= 460; high += 10) {
    await page.addStyleTag({ content: `.dock { box-sizing: border-box; min-height: 0 !important; height: ${high}px !important; overflow: hidden; }` }); await drawn(page); await drawn(page);
    // All three at one moment, so that no slow machine can take them for missing.
    const [box, its, line] = await page.evaluate(() => ['basket', 'visitor', 'passing'].map((id) => { const one = document.querySelector(`[data-testid=${id}]`)?.getBoundingClientRect(); return one === undefined ? null : { x: one.x, y: one.y, width: one.width, height: one.height }; })); if (box == null) throw new Error('No basket');
    expect([its, line].filter((one) => one != null), `one animal beside a dock of ${high}`).toHaveLength(1);
    if (its == null) lines += 1; else { seen += 1; expect(meet(box, its), `a dock of ${high}`).toBe(false); }
  }
  expect([lines > 0, seen > 0]).toEqual([true, true]);
});
