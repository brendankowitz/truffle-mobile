/** The game without a finger: what the keys reach, and what they must not. */
import { expect, test, type Page } from '@playwright/test';
import { awake, comes, lead, tab } from './playing';
import { after, at, goOn, kept, morningOf, walk } from './saves';

/** Takes the picture away as a phone does that needs the memory, and gives it back. */
const graphics = (page: Page, lost: boolean): Promise<void> => page.evaluate((away) => {
  const scope = window as unknown as { gl?: WEBGL_lose_context | null }, canvas = document.querySelector('canvas');
  scope.gl ??= canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
  if (away) scope.gl?.loseContext(); else scope.gl?.restoreContext();
}, lost);
const gone = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('heading', { name: 'The picture is gone' });
const press = async (page: Page, ...keys: readonly string[]): Promise<void> => { for (const key of keys) await page.keyboard.press(key); };

test('nothing behind the word that the picture is gone can be reached by keys, and they go on where they were', async ({ page }) => {
  const run = at('young');
  await goOn(page, run);
  await tab(page, 'Bank');
  const borrow = page.getByRole('button', { name: /^Borrow/ });
  await borrow.focus();
  await graphics(page, true);
  await expect(gone(page)).toBeFocused();
  await awake(page);
  await press(page, 'Enter', 'Space');
  for (let i = 0; i < 6; i += 1) { await press(page, 'Tab'); expect(await page.evaluate(() => document.activeElement?.closest('main') === null || document.activeElement === document.body)).toBe(true); }
  expect((await kept(page)).run).toEqual(run);
  // It comes back just as somebody presses: neither that press nor its end is for the button behind it.
  await gone(page).focus();
  await page.keyboard.down('Space');
  await graphics(page, false);
  await expect(gone(page)).toHaveCount(0);
  await expect(borrow).toBeFocused();
  await page.keyboard.up('Space');
  await awake(page);
  expect((await kept(page)).run).toEqual(run);
  await press(page, 'Enter');
  await expect.poll(async () => (await kept(page)).run?.loan).toBe(after(run, { type: 'borrow', amount: 2_000 }).loan);
});
test('Enter pressed at the moment when the picture comes back spends nothing', async ({ page }) => {
  const run = at('young');
  await page.clock.install();
  await goOn(page, run);
  await tab(page, 'Bank');
  await page.getByRole('button', { name: /^Borrow/ }).focus();
  await graphics(page, true);
  await expect(gone(page)).toBeFocused();
  await awake(page);
  await expect(async () => { await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100); }).toPass();
  await graphics(page, false);
  await expect(page.getByRole('button', { name: /^Borrow/ })).toBeFocused();
  await press(page, 'Enter', 'Space');
  await page.clock.resume();
  await awake(page);
  expect((await kept(page)).run).toEqual(run);
});
test('the keys are on the lift that came up while the picture was gone', async ({ page }) => {
  const run = at('hunt');
  await goOn(page, run);
  await lead(page, walk(morningOf(run)));
  await page.getByTestId('praise').focus();
  await graphics(page, true);
  await expect(gone(page)).toBeFocused();
  await expect(page.getByTestId('lift')).toBeAttached({ timeout: 45_000 });
  await expect(gone(page)).toBeFocused();
  await graphics(page, false);
  await expect(page.getByTestId('lift')).toBeFocused();
});
test('a finger goes on as before once the picture is back', async ({ page }) => {
  await goOn(page, at('young'));
  await graphics(page, true);
  await expect(gone(page)).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Bring it back' })).toBeInViewport({ ratio: 1 });
  await graphics(page, false);
  await expect(gone(page)).toHaveCount(0);
  await tab(page, 'Farm');
  await comes(page, 'work');
  await expect(page.getByTestId('fence')).toBeVisible();
});
