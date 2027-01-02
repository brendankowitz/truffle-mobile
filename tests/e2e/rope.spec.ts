/** The market days and the gale in a browser. Nobody can come to the place yet, so this builds the game with every orchard open, as `ORCHARDS=all` makes it, and serves that. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { offerOf } from '@game/rope';
import type { GameState } from '@game/state';
import { newProfile } from '@progress/profile';
import { dollars } from '../../src/app/words';
import { EVENING, GASTON, MARKET, STREET, WHISTLE } from '../../src/story/quercy';
import { comes, press, tab, tap } from './playing';
import { blows, autumn, winter } from './roped';
import { after, goOn, kept } from './saves';
import { serve } from './server';

const test = base.extend<object, { readonly opened: string }>({
  opened: [async ({ browserName }, give) => {
    const dir = mkdtempSync(join(tmpdir(), `opened-${browserName}-`));
    execFileSync('npx', ['vite', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'error'], { env: { ...process.env, ORCHARDS: 'all' } });
    const site = await serve(dir); await give(site.url); site.close(); rmSync(dir, { recursive: true, force: true });
  }, { scope: 'worker', timeout: 240_000 }],
  baseURL: async ({ opened }, give) => { await give(opened); },
});
// One build does for all of it.
test.describe.configure({ mode: 'default' });

const quiet = { ...newProfile().settings, sound: false, calm: true }, open = async (page: Page, run: GameState, large = false): Promise<void> => { await goOn(page, run, { settings: { ...quiet, large } }); };
/** Where the rope of today will drop, by the rules. */
const dropsOf = (run: GameState): string => dollars(after(run, { type: 'rope', nod: false }).rope?.days.at(-1)?.rope ?? 0);

test('a first market day by touch, from the whistle to the rope, with a reload on the way', async ({ page }) => {
  const run = winter(), drops = dropsOf(run); await open(page, run); await expect(page.getByRole('dialog')).toContainText(WHISTLE.title); await expect(page.getByTestId('aim')).toContainText(MARKET.first); await tap(page, 'stand-by');
  const { today } = run.rope; if (today === null) throw new Error('No market day'); await expect(page.getByRole('heading', { name: STREET[today.street].today })).toBeFocused(); await expect(page.getByTestId('murmur')).toContainText(dollars(offerOf(run, today.offer)));
  expect(await page.content()).not.toContain(drops); expect(await page.locator('body').ariaSnapshot()).not.toContain(drops);
  await tap(page, 'wait'); await expect(page.getByRole('dialog')).toContainText(drops); await page.reload(); await tap(page, 'continue'); await expect(page.getByRole('dialog')).toContainText(drops); expect((await kept(page)).runs.quercy?.rope?.days).toHaveLength(1);
  await tap(page, 'onward'); await expect(page.getByRole('dialog')).toHaveCount(0); await comes(page, 'work');
});
test('the same by keys alone', async ({ page }) => {
  await open(page, winter({ days: 2 })); await expect(page.getByTestId('nod')).toBeVisible(); await page.keyboard.press('Tab'); await expect(page.getByTestId('nod')).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('wait')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByTestId('onward')).toBeVisible(); await expect(page.getByRole('dialog').getByRole('heading')).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('onward')).toBeFocused();
});
test('the last market day comes before the season ends, and then it ends', async ({ page }) => {
  await open(page, winter({ mornings: 1, days: 2 })); const end = page.getByTestId('end'); await press(end); await expect(end).toContainText(MARKET.ends.sure); await expect(async () => { if (await page.getByTestId('nod').count() === 0) await end.tap({ timeout: 1_000 }); await expect(page.getByTestId('nod')).toBeVisible({ timeout: 500 }); }).toPass();
  await tap(page, 'nod'); await expect(page.getByRole('dialog')).toContainText(MARKET.ends.after); await tap(page, 'onward'); await press(end); await comes(page, 'evening'); await expect(page.getByTestId('markets')).toBeVisible();
});
test('the gale: its forecast, the props, and the evening after it', async ({ page }) => {
  await open(page, autumn(2)); await expect(page.getByTestId('wind')).toContainText('gale warning'); await tab(page, 'Ground'); await tap(page, 'job-props'); await tap(page, 'props'); await expect(page.getByTestId('job-props')).toBeDisabled(); expect((await kept(page)).runs.quercy?.danger?.ready).toBe(true);
});
test('the evening after a gale tells of it first', async ({ page }) => { await open(page, blows()); await tap(page, 'end'); await expect(page.getByRole('dialog')).toContainText(EVENING.said); await tap(page, 'goon'); await expect(page.getByRole('dialog')).toContainText('Pick one'); });

for (const [width, height, large] of [[390, 844, false], [360, 640, true], [320, 568, false], [320, 568, true], [667, 375, true]] as const) test(`all of a market day is in reach at ${width} × ${height}${large ? ' with large text' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  const holds = async (...ids: readonly string[]): Promise<void> => {
    for (const id of ids) { const box = await page.getByTestId(id).boundingBox(); if (box === null) throw new Error(id); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width); expect(box.y + box.height).toBeLessThanOrEqual(height); }
    expect(await page.evaluate(() => [...document.querySelectorAll('.sheet, .sheet *')].filter((one) => one.getBoundingClientRect().right > innerWidth + 0.5).length)).toBe(0);
  };
  await open(page, winter(), large); await holds('stand-by'); await tap(page, 'stand-by'); await holds('nod', 'wait'); await expect(page.getByTestId('murmur')).toBeInViewport({ ratio: 1 });
  // Two buttons that look the same, so that neither is advice.
  const looks = async (id: string): Promise<string> => page.getByTestId(id).evaluate((one) => { const { backgroundColor, color, borderColor } = getComputedStyle(one); return [backgroundColor, color, borderColor].join(); }); expect(await looks('nod')).toBe(await looks('wait'));
  await tap(page, 'nod'); await holds('onward'); for (const price of await page.locator('.prices > div').all()) await expect(price).toBeInViewport({ ratio: 1 });
});
for (const [width, height, large] of [[320, 568, true], [320, 568, false], [667, 375, false], [667, 375, true]] as const) test(`the forecast and the button of the props are whole at ${width} × ${height}${large ? ' with large text' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); const run = autumn(2); if (run.danger !== null) run.danger.outlook = 1; await open(page, run, large); const wind = page.getByTestId('wind');
  const inside = await wind.evaluate((one) => { const range = document.createRange(); range.selectNodeContents(one); const head = one.closest('.head')?.getBoundingClientRect(); return (head?.right ?? 0) - range.getBoundingClientRect().right; }); expect(inside).toBeGreaterThan(4);
  await tab(page, 'Ground'); await tap(page, 'job-props'); await expect(page.getByTestId('props')).toBeInViewport({ ratio: 1 }); const end = await page.getByTestId('end').boundingBox(), props = await page.getByTestId('props').boundingBox(); expect((props?.y ?? 0) + (props?.height ?? 0)).toBeLessThanOrEqual(end?.y ?? 0);
});
test('the last day has a line more, and its price and buttons are still in sight on the smallest screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); const run = winter({ mornings: 1, days: 2 }); await open(page, after(run, { type: 'end' }), true); await expect(page.getByTestId('ends')).toBeInViewport({ ratio: 1 }); await expect(page.getByTestId('holds')).toContainText('not fit for the rope');
  const foot = await page.locator('.foot').boundingBox(), murmur = await page.getByTestId('murmur').boundingBox(); expect((murmur?.y ?? 0) + (murmur?.height ?? 0)).toBeLessThanOrEqual(foot?.y ?? 0); await tap(page, 'wait'); await expect(page.getByTestId('ended')).toBeInViewport({ ratio: 1 });
});
for (const [width, height] of [[320, 568], [360, 640], [390, 844]] as const) test(`the word of a regular after the first market day is in sight without scrolling at ${width} × ${height} with large text`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, winter(), true); await tap(page, 'stand-by'); await tap(page, 'nod'); const sheet = page.getByRole('dialog'), foot = await page.locator('.foot').boundingBox(), word = await sheet.locator('.says').boundingBox();
  expect((word?.y ?? 0) + (word?.height ?? Infinity)).toBeLessThanOrEqual(foot?.y ?? 0); expect(await page.evaluate(() => { const over = document.querySelector('.over'); return over === null ? -1 : over.scrollHeight - over.clientHeight; })).toBe(0);
});
for (const [width, height, large] of [[320, 568, true], [667, 375, false], [667, 375, true]] as const) test(`the way on from the evening of a gale is in sight at ${width} × ${height}${large ? ' with large text' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, blows(), large); await tap(page, 'end'); await expect(page.getByTestId('goon')).toBeInViewport({ ratio: 1 }); await tap(page, 'goon'); await expect(page.getByRole('dialog')).toContainText('Pick one'); await expect(page.getByRole('dialog')).toContainText(EVENING.season);
});
test('a basket with something in it that is not fit for the rope still has its price and buttons in sight on the smallest screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); const run = winter({ days: 2 }); if (run.crop !== null) run.crop.over = 0.4; await open(page, run, true); await expect(page.getByTestId('holds')).toContainText('0.40 kg');
  const foot = await page.locator('.foot').boundingBox(), murmur = await page.getByTestId('murmur').boundingBox(); expect((murmur?.y ?? 0) + (murmur?.height ?? 0)).toBeLessThanOrEqual(foot?.y ?? 0);
});
test('Gaston lies by the wall, says who he is at a tap, and is in nobody’s way', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const run = autumn(1); run.wild.visit = null; await open(page, run); const him = page.getByTestId('gaston'), is = page.getByTestId('gaston-is'); await expect(him).toBeVisible();
  const box = await him.boundingBox(); expect(box?.width).toBeGreaterThanOrEqual(44); expect(box?.height).toBeGreaterThanOrEqual(44); await tap(page, 'gaston'); await expect(is).toHaveText(GASTON.is);
  await tab(page, 'Farm'); await expect(is).toBeHidden(); await him.focus(); await page.keyboard.press('Enter'); await expect(is).toHaveText(GASTON.is);
  // The land and the jobs over it change with the window and with the tab, and he goes by both at once.
  const jobs = page.locator('.dock > :first-child'); await page.setViewportSize({ width: 320, height: 568 });
  await expect(async () => { const lies = await him.boundingBox(); expect((lies?.y ?? NaN) + (lies?.height ?? NaN)).toBeLessThanOrEqual((await jobs.boundingBox())?.y ?? 0); }).toPass({ timeout: 10_000 });
  await tab(page, 'Ground'); await expect(him).toHaveCount(0); await tab(page, 'Farm'); await expect(him).toBeVisible();
});
for (const [width, height, large] of [[320, 568, false], [320, 568, true], [360, 640, true], [375, 667, false], [375, 667, true], [390, 844, false], [390, 844, true], [667, 375, false]] as const) for (const ends of [false, true]) test(`what Gaston thinks of a basket never pushes the price away at ${width} by ${height}${large ? ', large' : ''}${ends ? ', on the last day' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, ends ? after(winter({ mornings: 1, days: 2 }), { type: 'end' }) : winter({ days: 2 }), large); await expect(page.getByTestId('nod')).toBeVisible();
  const room = await page.evaluate(() => { const at = (one: string): DOMRect => { const found = document.querySelector(one); if (found === null) throw new Error(one); return found.getBoundingClientRect(); }; return { free: at('.foot').top - at('[data-testid=murmur]').bottom, over: innerHeight - at('[data-testid=wait]').bottom }; });
  expect(room.free).toBeGreaterThanOrEqual(-1); expect(room.over).toBeGreaterThanOrEqual(0); if (height > 800 && !ends) await expect(page.getByTestId('nose')).toBeVisible();
});
test('the basket over the land leads to the last market day, with both ways on in sight on the smallest screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); const run = winter({ mornings: 1, days: 2 }); await open(page, run, true); await expect(page.getByTestId('basket')).toHaveText(`${(run.crop?.black ?? 0).toFixed(2)} kg`);
  await tap(page, 'basket'); for (const id of ['keep', 'sell']) await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
  await tap(page, 'sell'); await expect(page.getByTestId('nod')).toBeVisible();
});
