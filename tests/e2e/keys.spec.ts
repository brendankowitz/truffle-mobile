/** The game without a finger: what the keys reach, and what they must not. */
import { expect, test, type Page } from '@playwright/test';
import { newGame } from '@game/newGame';
import { newProfile, openRun } from '@progress/profile';
import { FIELD, stepHunt, type Hunt } from '@game/hunt';
import { awake, comes, graphics, lead, tab } from './playing';
import { after, at, dig, goOn, kept, morningOf, walk } from './saves';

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
  expect(openRun(await kept(page))).toEqual(run);
  // It comes back just as somebody presses: neither that press nor its end is for the button behind it.
  await gone(page).focus();
  await page.keyboard.down('Space');
  await graphics(page, false);
  await expect(gone(page)).toHaveCount(0);
  await expect(borrow).toBeFocused();
  await page.keyboard.up('Space');
  await awake(page);
  expect(openRun(await kept(page))).toEqual(run);
  await press(page, 'Enter');
  await expect.poll(async () => openRun(await kept(page))?.loan).toBe(after(run, { type: 'borrow', amount: 2_000 }).loan);
});
test('the block that the keys were on says so again once the picture is back', async ({ page }) => {
  await goOn(page, at('young'));
  const block = page.getByTestId('block-6'), label = page.locator('main > .tag');
  await block.focus();
  const says = await label.innerText();
  await graphics(page, true);
  await expect(gone(page)).toBeFocused();
  await expect(label).toHaveCount(0);
  await graphics(page, false);
  await expect(block).toBeFocused();
  await expect(label).toHaveText(says);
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
  expect(openRun(await kept(page))).toEqual(run);
});
test('no dog loses its patience while the picture is gone, and the keys are on the praise again afterwards', async ({ page }) => {
  const run = at('hunt');
  await goOn(page, run);
  await lead(page, walk(morningOf(run)));
  await page.getByTestId('praise').focus();
  await graphics(page, true);
  await expect(gone(page)).toBeFocused();
  // The dog waits for nine seconds at the most when somebody can see it.
  await page.waitForTimeout(10_000);
  await expect(page.getByTestId('lift')).toHaveCount(0);
  await graphics(page, false);
  await expect(page.getByTestId('praise')).toBeFocused();
  await awake(page);
  await press(page, 'Enter');
  await expect(page.getByTestId('lift')).toBeFocused();
  await expect(page.getByText('Draw it up slowly.')).toBeVisible();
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

/** Holds an arrow for as long as it takes by the clock of the page, which stands still otherwise. The twin goes along. */
async function hold(page: Page, twin: Hunt, key: 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown', there: () => boolean, more = 0): Promise<void> {
  const { dog } = twin, to = { ArrowLeft: { x: 3, y: dog.y }, ArrowRight: { x: FIELD.w - 3, y: dog.y }, ArrowUp: { x: dog.x, y: 6 }, ArrowDown: { x: dog.x, y: FIELD.h - 3 } }[key];
  let ticks = more;
  for (; !there() && dog.mood !== 'sit' && ticks < 600; ticks += 1) stepHunt(twin, to);
  await page.keyboard.down(key); await page.clock.runFor(Math.round(ticks * 1000 / 30)); await page.keyboard.up(key);
}
test('a whole morning goes by keys alone', async ({ page }) => {
  test.slow();
  const run = at('hunt'), twin = morningOf(run), { dog } = twin, rows = page.getByRole('application', { name: 'The rows. Lead Biscotti with the arrow keys' });
  await page.clock.install();
  await goOn(page, run);
  await expect(page.getByTestId('skip')).toBeEnabled();
  await expect(rows).toBeFocused();
  // It came up at a tap, and a finger has no use for it.
  await expect(page.getByText('Arrow keys lead Biscotti')).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Lead Biscotti with your finger.');
  await press(page, 'Shift+Tab', 'Tab');
  await expect(page.getByRole('status')).toContainText('Lead Biscotti with the arrow keys.');
  await expect(page.getByText('Arrow keys lead Biscotti')).toBeVisible();
  await expect(async () => { await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100); }).toPass();
  while (!twin.over) {
    const [to] = twin.truffles.filter(({ found }) => !found).sort((a, b) => (a.x - dog.x) ** 2 + (a.y - dog.y) ** 2 - (b.x - dog.x) ** 2 - (b.y - dog.y) ** 2);
    if (to === undefined) break;
    if (Math.abs(to.x - dog.x) > 1) await hold(page, twin, to.x < dog.x ? 'ArrowLeft' : 'ArrowRight', () => Math.abs(to.x - dog.x) < 1);
    await hold(page, twin, to.y < dog.y ? 'ArrowUp' : 'ArrowDown', () => false, 20);
    await expect(page.getByTestId('praise')).toBeVisible();
    await press(page, 'Tab');
    await expect(page.getByTestId('praise')).toBeFocused();
    await press(page, 'Enter');
    await expect(page.getByTestId('lift')).toBeFocused();
    await page.clock.runFor(600);
    await press(page, 'Tab', 'Enter');
    await page.clock.runFor(2_500);
    await expect(page.getByTestId('lift')).toHaveCount(0);
    dig(twin);
    if (twin.grades.length < twin.truffles.length) await expect(rows).toBeFocused();
  }
  expect(twin.grades).toHaveLength(3);
  await expect(page.getByRole('heading', { name: 'That was all of it' })).toBeFocused();
  expect(await page.evaluate(() => [scrollX, scrollY, document.querySelector('main')?.scrollTop])).toEqual([0, 0, 0]);
});
for (const large of [false, true]) for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) test(`what the keys do can be read, ${size.width}x${size.height}, ${large ? 'large' : 'plain'} text`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('hunt'), { settings: { ...newProfile().settings, calm: true, large } });
  await press(page, 'Shift+Tab', 'Tab');
  const hint = page.getByText('Arrow keys lead Biscotti'), box = await hint.boundingBox(), head = await page.locator('.head').boundingBox(), dock = await page.locator('.dock').boundingBox();
  if (box === null || head === null || dock === null) throw new Error('It is not on the screen');
  expect([box.x > 0, box.x + box.width < size.width, box.y >= head.y + head.height, box.y + box.height <= dock.y]).toEqual([true, true, true, true]);
});
test('an offer for water is put together by keys: Tab goes from one choice to the next, and the arrows choose', async ({ page }) => {
  await goOn(page, newGame(5, undefined, 'canterbury'), { feats: { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 21, wins: 1 } } });
  await tab(page, 'Farm'); const tile = page.getByTestId('water'), back = page.locator('.water').getByRole('button', { name: 'Back' });
  for (const key of ['Enter', 'Escape']) { await tile.focus(); await press(page, 'Enter'); await expect(back).toBeFocused(); await awake(page); await press(page, key); await expect(tile).toBeFocused(); await awake(page); }
  await press(page, 'Enter'); await expect(back).toBeFocused(); await page.getByTestId('lots-1').focus();
  await press(page, 'ArrowRight', 'ArrowRight'); await expect(page.getByTestId('lots-3')).toBeFocused(); await expect(page.getByTestId('lots-3')).toHaveAttribute('aria-checked', 'true');
  await press(page, 'Tab'); await expect(page.getByTestId('offer-1')).toBeFocused(); await press(page, 'ArrowRight'); await expect(page.getByTestId('offer-2')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('bid')).toContainText('15 blocks'); await press(page, 'Tab'); await expect(page.getByTestId('pond')).toBeFocused(); await press(page, 'Shift+Tab'); await expect(page.getByTestId('offer-2')).toBeFocused();
  // The button goes once the offer is made, and the answer takes its place.
  await page.getByTestId('bid').focus(); await awake(page); await press(page, 'Enter'); await expect(page.getByTestId('answer')).toBeVisible(); await expect(page.getByTestId('bid')).toHaveCount(0); await expect(back).toBeFocused();
});
