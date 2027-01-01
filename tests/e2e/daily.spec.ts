/** The hunt of a day in the built game: with a finger, at the edges of the calendar, and on small screens. */
import { expect, test, type Page } from '@playwright/test';
import { dailyHunt, dayOf, type Daily, type FieldDone } from '../../src/game/daily';
import { newProfile } from '../../src/progress/profile';
import { ease, free, lead, tap } from './playing';
import { PAGE_IDS } from '../../src/story/almanac';
import { at, dig, kept, lay, walk } from './saves';

const done = (grades: FieldDone['grades']): FieldDone => ({ grades, lay: 5, found: grades.length * 60, of: 440, worth: grades.length * 9_000, best: 50_000 });
const NOW = new Date('2027-03-13T19:30:00Z'), DAY = dayOf(2027, 2, 14), WHOLE: Daily = { day: DAY, kind: 1, fields: [done(['extra', 'first', 'first', 'second']), done(['extra', 'extra', 'first']), done(['first', 'second', 'pieces'])] };
const runs = async (page: Page): Promise<string> => JSON.stringify((await kept(page)).runs);
async function open(page: Page, daily: Daily | null = null, large = false): Promise<void> { await page.clock.install({ time: NOW }); await lay(page, at('winter'), { settings: { ...newProfile().settings, large }, daily, pages: PAGE_IDS, unread: PAGE_IDS.slice(0, 12) }); await page.goto('./'); await expect(page.getByTestId('daily')).toBeVisible(); }

/** Says that a field is done. It asks first, and a second tap that comes at once is a slip. */
async function leaveField(page: Page): Promise<void> {
  await tap(page, 'home'); await expect(page.locator('[data-testid=home].hot')).toBeVisible();
  await expect(async () => { if (await page.locator('.head.hunt').isVisible()) await page.getByTestId('home').tap({ timeout: 2_000 }); await expect(page.locator('.sheet.daily')).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 20_000 });
}

test.describe('in Auckland, where it is a day later than by UTC', () => {
  test.use({ timezoneId: 'Pacific/Auckland' });
  test('a field is hunted with a finger, and the orchard stays as it was', async ({ page }) => {
    await open(page); await page.getByTestId('daily').tap(); await expect(page.locator('.sheet.daily')).toContainText('14 March'); const before = await runs(page);
    await tap(page, 'set-out'); const hunt = dailyHunt(DAY, 0); await lead(page, walk(hunt)); await tap(page, 'praise');
    await ease(page); dig(hunt);
    await expect(page.locator('.head.hunt')).toContainText('1 truffle'); await leaveField(page); await expect(page.getByRole('heading', { name: 'Field 1 is done' })).toBeVisible();
    const save = await kept(page); expect([save.daily?.day, save.daily?.fields.length, save.daily?.fields[0]?.grades.length]).toEqual([DAY, 1, 1]); expect(await runs(page)).toBe(before);
    await tap(page, 'leave'); await page.reload(); await expect(page.getByTestId('daily')).toHaveText('Today’s hunt: 1 of 3'); expect(await runs(page)).toBe(before);
    // The other two are left as they are, and the day is done.
    await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await leaveField(page); await tap(page, 'set-out'); await leaveField(page);
    await expect(page.getByRole('heading', { name: 'The day’s hunt' })).toBeVisible(); await tap(page, 'leave'); await expect(page.getByTestId('daily')).toHaveText(/^Today’s hunt: \d+%$/); expect(await runs(page)).toBe(before);
    await tap(page, 'continue'); await expect(page.locator('main')).toHaveAttribute('data-phase', 'work'); expect(await runs(page)).toBe(before);
  });
});
test('the stars of an orchard that was won stand in one line beside its name', async ({ page }) => {
  await lay(page, at('winter'), { feats: { gisborne: { bestKg: 21, wins: 1 } }, stars: { gisborne: ['early'] } }); await page.goto('./'); await expect(page.getByTestId('daily')).toBeVisible();
  const tops = await page.locator('.tells .marks').first().locator('.star').evaluateAll((all) => all.map((star) => Math.round(star.getBoundingClientRect().top))); expect(tops).toHaveLength(3); expect(new Set(tops).size).toBe(1);
});
test('nobody sets out while another place is on its way, and the field is there once it has come', async ({ page }) => {
  const errors: string[] = [], waiting: (() => void)[] = []; page.on('pageerror', (error) => errors.push(error.message)); await page.route(/\/assets\/plenty-/, async (route) => { await new Promise<void>((go) => { waiting.push(go); }); await route.continue(); });
  await lay(page, at('winter'), { feats: { gisborne: { bestKg: 21, wins: 1 } } }); await page.goto('./'); const daily = page.getByTestId('daily'); await expect(daily).toBeEnabled(); const was = await daily.boundingBox();
  await tap(page, 'place-plenty'); await expect.poll(() => waiting.length).toBeGreaterThan(0); await expect(daily).toBeDisabled(); const now = await daily.boundingBox(); expect([now?.width, now?.height]).toEqual([was?.width, was?.height]);
  await page.unrouteAll({ behavior: 'ignoreErrors' }); for (const go of waiting) go(); await expect(daily).toBeEnabled({ timeout: 20_000 });
  await daily.tap(); await tap(page, 'set-out'); await expect(page.getByTestId('home')).toBeEnabled({ timeout: 20_000 }); await lead(page, walk(dailyHunt(dayOf(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()), 0))); await tap(page, 'praise'); await ease(page); await expect(page.locator('.head.hunt')).toContainText('1 truffle'); expect(errors).toEqual([]);
});
test('a place that did not come keeps nobody from the hunt', async ({ page }) => {
  await page.route(/\/assets\/plenty-/, (route) => route.abort()); await lay(page, at('winter'), { feats: { gisborne: { bestKg: 21, wins: 1 } } }); await page.goto('./'); await expect(page.getByTestId('daily')).toBeEnabled();
  await tap(page, 'place-plenty'); await expect(page.getByTestId('again')).toBeVisible({ timeout: 20_000 }); await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await expect(page.getByTestId('home')).toBeEnabled({ timeout: 20_000 });
});
test('a field whose pictures are still coming cannot be counted, and can be left', async ({ page }) => {
  const waiting: (() => void)[] = []; await page.route(/\/(hunt|dog)-[^/]*$/, async (route) => { if (!/hunt-hazel/.test(route.request().url())) await new Promise<void>((go) => { waiting.push(go); }); await route.continue(); });
  await open(page); await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await expect(page.getByTestId('home')).toBeDisabled(); await tap(page, 'skip'); await expect(page.locator('[data-testid=skip].hot')).toBeVisible();
  await expect(async () => { if (await page.getByTestId('skip').isVisible()) await page.getByTestId('skip').tap({ timeout: 2_000 }); await expect(page.getByTestId('daily')).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 20_000 });
  for (const go of waiting) go(); expect((await kept(page)).daily).toBeNull(); await expect(page.getByTestId('daily')).toHaveText('Today’s hunt');
});
for (const [width, height, large] of [[320, 568, false], [360, 640, true], [360, 640, false]] as const) test(`the widest name fits on the card: ${width}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  const run = at('winter'); if (run.dog === null) throw new Error('Nobody is home'); run.dog.called = 'WWWWWWWWWW';
  await page.setViewportSize({ width, height }); await lay(page, run, { settings: { ...newProfile().settings, large }, pages: PAGE_IDS }); await page.goto('./'); await page.getByTestId('daily').tap(); await expect(page.locator('.gatekeeper')).toHaveText('WWWWWWWWWW minds the gate.');
  await expect(page.locator('.gatekeeper')).toBeInViewport({ ratio: 1 }); expect(await page.locator('.sheet.daily').evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth)).toBeLessThanOrEqual(0); for (const one of await page.locator('.sheet.daily button').all()) await expect(one).toBeInViewport({ ratio: 1 });
});
test.describe('in Pago Pago, a day behind at the same moment', () => {
  test.use({ timezoneId: 'Pacific/Pago_Pago' });
  test('it is still the day before', async ({ page }) => { await open(page); await page.getByTestId('daily').tap(); await expect(page.locator('.sheet.daily')).toContainText('13 March'); });
});

for (const large of [false, true]) for (const [width, height] of [[390, 844], [360, 640], [320, 568]] as const) test.describe(`${width}x${height}, ${large ? 'large' : 'plain'}`, () => {
  test.use({ timezoneId: 'Pacific/Auckland', viewport: { width, height } });
  test('the title keeps its land, and its buttons are whole', async ({ page }) => {
    await open(page, WHOLE, large); await expect(page.getByTestId('daily')).toHaveText(/^Today’s hunt: \d+%$/);
    expect((await page.locator('.place .scene').first().boundingBox())?.height).toBeGreaterThan(90);
    for (const one of await page.locator('.menu button').all()) { await expect(one).toBeInViewport({ ratio: 1 }); expect(await one.evaluate((button) => button.scrollWidth - button.clientWidth)).toBeLessThanOrEqual(0); expect((await one.boundingBox())?.height).toBeGreaterThanOrEqual(44); }
  });
  for (const [name, daily] of [['before it', null], ['with one field done', { ...WHOLE, fields: WHOLE.fields.slice(0, 1) }], ['after it', WHOLE]] as const) test(`every button of its card is seen without scrolling: ${name}`, async ({ page }) => {
    await open(page, daily, large); await page.getByTestId('daily').tap();
    for (const one of await page.locator('.sheet.daily button').all()) await expect(one).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.sheet.daily').evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth)).toBeLessThanOrEqual(0);
  });
  test('its words fit after midnight too', async ({ page }) => {
    await open(page, { ...WHOLE, fields: WHOLE.fields.slice(0, 1) }, large); await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await expect(page.getByTestId('skip')).toBeEnabled(); await page.clock.fastForward('24:00:00');
    await expect(page.getByTestId('skip')).toContainText('its hunt ends here'); await expect(page.getByTestId('skip')).toBeInViewport({ ratio: 1 }); expect((await free(page)).bottom - (await free(page)).top).toBeGreaterThan(250);
    await leaveField(page); await expect(page.getByTestId('leave')).toContainText('its hunt ends here'); for (const one of await page.locator('.sheet.daily button').all()) await expect(one).toBeInViewport({ ratio: 1 });
  });
  test('the cards say that nothing is saved, and still fit', async ({ page }) => {
    await open(page, { ...WHOLE, fields: WHOLE.fields.slice(0, 1) }, large); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await page.getByTestId('daily').tap(); for (const card of ['Field 2 is done', 'The day’s hunt']) {
      await tap(page, 'set-out'); await expect(page.getByTestId('home')).toBeEnabled(); await leaveField(page); await expect(page.getByRole('heading', { name: card })).toBeVisible(); await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved'); await expect(page.getByTestId('unsaved')).toBeInViewport({ ratio: 1 });
      for (const one of await page.locator('.sheet.daily button').all()) await expect(one).toBeInViewport({ ratio: 1 });
    }
  });
  test('its field has words that fit', async ({ page }) => {
    await open(page, null, large); await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await expect(page.getByTestId('skip')).toBeEnabled(); await tap(page, 'home'); await expect(page.locator('.head.hunt .tag')).toBeInViewport({ ratio: 1 });
    expect((await free(page)).bottom - (await free(page)).top).toBeGreaterThan(250); await expect(page.getByTestId('skip')).toBeInViewport({ ratio: 1 });
  });
});
