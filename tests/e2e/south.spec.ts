/** The fourth orchard: what has to be seen at one glance, on the smallest screen with large text too, and by keys alone. */
import { expect, test } from '@playwright/test';
import type { GameState } from '@game/state';
import { awake, tap } from './playing';
import { open, PAINTED, painted, reach, saved } from './southern';

/** A question with all that it can have to say: the promise, the sums at their longest, and either how it works or what a week has cost. */
function fullest(first: boolean): GameState {
  const run = reach((s) => s.phase === 'box' && s.box !== null && (first ? s.box.winters.every(({ lost }) => lost === 0) : s.box.was > 0)), { box } = run;
  if (box !== null) { Object.assign(box, first ? { kg: 0.94, rate: 0.81 } : { kg: 10.94, was: 11.76, rate: 1.19 }); run.signed = 20; }
  return run;
}

for (const [width, height, large] of [[390, 844, false], [360, 640, true], [320, 568, true]] as const) test.describe(`at ${width}x${height}${large ? ' with large text' : ''}`, () => {
  test.use({ viewport: { width, height } });
  for (const first of [true, false]) test(`asks about the box without a need to scroll, ${first ? 'the first time' : 'after a week'}`, async ({ page }) => {
    await open(page, fullest(first), large); const over = page.locator('.over'); await expect(over).toBeVisible();
    expect(await over.evaluate((one) => one.scrollHeight - one.clientHeight)).toBeLessThanOrEqual(0); await expect(over).toContainText('restaurant');
    for (const id of ['send', 'fill']) { const at = await page.getByTestId(id).boundingBox(); expect(at?.height).toBeGreaterThanOrEqual(44); expect((at?.y ?? height) + (at?.height ?? 0)).toBeLessThanOrEqual(height); expect(await page.getByTestId(id).evaluate((one) => one.scrollWidth - one.clientWidth), id).toBeLessThanOrEqual(0); }
    // Nothing of the text lies under the picture.
    const box = await page.locator('.sheet .box').boundingBox(); for (const line of await page.locator('.sheet > p, .sheet > h2').all()) { const text = await line.evaluate((one) => { const range = document.createRange(); range.selectNodeContents(one); return [...range.getClientRects()].map(({ right, bottom, top }) => ({ right, bottom, top })); }); if (box !== null) for (const { right, bottom, top } of text) expect(right <= box.x + 1 || top >= box.y + box.height - 1 || bottom <= box.y).toBe(true); }
  });
  test('has the button of the strip in sight before any money goes out', async ({ page }) => {
    await open(page, reach((s) => s.phase === 'work' && s.danger?.outlook === 1 && s.season % 4 === 0 && s.cash > 1_000), large); await tap(page, 'job-strip');
    const strip = page.getByTestId('strip'), at = await strip.boundingBox(), tabs = await page.locator('.tabs').boundingBox(); expect((at?.y ?? height) + (at?.height ?? 0)).toBeLessThanOrEqual(tabs?.y ?? height); await tap(page, 'strip'); await expect.poll(async () => (await saved(page)).danger?.ready).toBe(true);
  });
});
test('is played by keys alone: the box is read out first, and the choice is one step away', async ({ page }) => {
  await open(page, fullest(false), false); await expect(page.getByRole('heading', { name: 'The box' })).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByTestId('send')).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('fill')).toBeFocused(); await page.waitForTimeout(600); await page.keyboard.press('Enter');
  await expect(page.locator('.over')).toHaveCount(0); expect((await saved(page)).phase).toBe('work'); expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});
test('has the strip mown by keys alone: into its card, out of it again, and on in the panel once the tile is off', async ({ page }) => {
  await open(page, reach((s) => s.phase === 'work' && s.danger?.outlook === 1 && s.season % 4 === 0 && s.cash > 1_000), false); const tile = page.getByTestId('job-strip'), card = page.locator('.strips'), back = card.getByRole('button', { name: 'Back' });
  for (const key of ['Enter', 'Escape']) { await tile.focus(); await page.keyboard.press('Enter'); await expect(back).toBeFocused(); await awake(page); await page.keyboard.press(key); await expect(card).toHaveCount(0); await expect(tile).toBeFocused(); await awake(page); }
  await page.keyboard.press('Enter'); await expect(back).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('strip')).toBeFocused(); await awake(page); await page.keyboard.press('Enter');
  await expect(card).toHaveCount(0); await expect(tile).toBeDisabled(); await expect(page.locator('.panel')).toBeFocused(); expect((await saved(page)).danger?.ready).toBe(true);
});
for (const [name, wanted, go, where, count] of PAINTED) test(`has its own pictures before any of them are kept: ${name}`, async ({ page }) => { await open(page, reach(wanted), false); await go(page); await painted(page, where, count); });
test('has an animal of the place come by, painted, with the land of that place behind it', async ({ page }) => {
  const run = reach((s) => s.phase === 'work' && s.wild.visit?.kind === 'wren'); await open(page, run, false); await tap(page, 'visitor'); await expect(page.locator('.over')).toContainText('fairy-wren'); await tap(page, 'aim');
  const drawn = page.locator('.view img.wild'); await expect(drawn).toBeVisible(); expect(await drawn.evaluate((one) => (one as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  expect(await page.locator('.view').evaluate((one) => (one as HTMLElement).style.getPropertyValue('--behind'))).toMatch(/wild-back-manjimup/);
});
