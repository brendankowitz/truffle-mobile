/** The hunt of a day in the built game: with a finger, at the edges of the calendar, and on small screens. */
import { expect, test, type Page } from '@playwright/test';
import { dailyHunt, dayOf, type Daily, type FieldDone } from '../../src/game/daily';
import { newProfile } from '../../src/progress/profile';
import { free, lead, tap } from './playing';
import { at, dig, kept, lay, walk } from './saves';

const done = (grades: FieldDone['grades']): FieldDone => ({ grades, lay: 5, found: grades.length * 60, of: 440, worth: grades.length * 9_000, best: 50_000 });
const NOW = new Date('2027-03-13T19:30:00Z'), DAY = dayOf(2027, 2, 14), WHOLE: Daily = { day: DAY, kind: 1, fields: [done(['extra', 'first', 'first', 'second']), done(['extra', 'extra', 'first']), done(['first', 'second', 'pieces'])] };
const runs = async (page: Page): Promise<string> => JSON.stringify((await kept(page)).runs);
async function open(page: Page, daily: Daily | null = null, large = false): Promise<void> { await page.clock.install({ time: NOW }); await lay(page, at('winter'), { settings: { ...newProfile().settings, large }, daily }); await page.goto('./'); await expect(page.getByTestId('daily')).toBeVisible(); }

test.describe('in Auckland, where it is a day later than by UTC', () => {
  test.use({ timezoneId: 'Pacific/Auckland' });
  test('a field is hunted with a finger, and the orchard stays as it was', async ({ page }) => {
    await open(page); await page.getByTestId('daily').tap(); await expect(page.locator('.sheet.daily')).toContainText('14 March'); const before = await runs(page);
    await tap(page, 'set-out'); const hunt = dailyHunt(DAY, 0); await lead(page, walk(hunt)); await tap(page, 'praise');
    await expect(page.getByTestId('lift')).toBeVisible(); await page.getByRole('button', { name: 'Lift it for me' }).tap(); await expect(page.getByTestId('lift')).toBeHidden({ timeout: 15_000 }); dig(hunt);
    await expect(page.locator('.head.hunt')).toContainText('1 truffle'); await tap(page, 'home'); await tap(page, 'home'); await expect(page.getByRole('heading', { name: 'Field 1 is done' })).toBeVisible();
    const save = await kept(page); expect([save.daily?.day, save.daily?.fields.length, save.daily?.fields[0]?.grades.length]).toEqual([DAY, 1, 1]); expect(await runs(page)).toBe(before);
    await tap(page, 'leave'); await page.reload(); await expect(page.getByTestId('daily')).toHaveText('Today’s hunt: 1 of 3'); expect(await runs(page)).toBe(before);
  });
});
test.describe('in Pago Pago, a day behind at the same moment', () => {
  test.use({ timezoneId: 'Pacific/Pago_Pago' });
  test('it is still the day before', async ({ page }) => { await open(page); await page.getByTestId('daily').tap(); await expect(page.locator('.sheet.daily')).toContainText('13 March'); });
});

for (const large of [false, true]) for (const [width, height] of [[390, 844], [360, 640], [320, 568]] as const) test.describe(`${width}x${height}, ${large ? 'large' : 'plain'}`, () => {
  test.use({ timezoneId: 'Pacific/Auckland', viewport: { width, height } });
  test('the title keeps its land, and its buttons are whole', async ({ page }) => {
    for (const daily of [WHOLE]) {
      await open(page, daily, large); await expect(page.getByTestId('daily')).toHaveText(/^Today’s hunt: \d+%$/);
      expect((await page.locator('.place .scene').first().boundingBox())?.height).toBeGreaterThan(90);
      for (const one of await page.locator('.menu button').all()) { await expect(one).toBeInViewport({ ratio: 1 }); expect(await one.evaluate((button) => button.scrollWidth - button.clientWidth)).toBeLessThanOrEqual(0); expect((await one.boundingBox())?.height).toBeGreaterThanOrEqual(44); }
    }
  });
  for (const [name, daily] of [['before it', null], ['with one field done', { ...WHOLE, fields: WHOLE.fields.slice(0, 1) }], ['after it', WHOLE]] as const) test(`every button of its card is seen without scrolling: ${name}`, async ({ page }) => {
    await open(page, daily, large); await page.getByTestId('daily').tap();
    for (const one of await page.locator('.sheet.daily button').all()) await expect(one).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.sheet.daily').evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth)).toBeLessThanOrEqual(0);
  });
  test('its field has words that fit', async ({ page }) => {
    await open(page, null, large); await page.getByTestId('daily').tap(); await tap(page, 'set-out'); await expect(page.getByTestId('skip')).toBeEnabled(); await tap(page, 'home'); await expect(page.locator('.head.hunt .tag')).toBeInViewport({ ratio: 1 });
    expect((await free(page)).bottom - (await free(page)).top).toBeGreaterThan(250); await expect(page.getByTestId('skip')).toBeInViewport({ ratio: 1 });
  });
});
