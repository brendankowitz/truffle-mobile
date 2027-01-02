import { expect, test } from '@playwright/test';
import { newProfile } from '@progress/profile';
import { NEWS, NEWS_WORDS } from '../../src/story/news';
import { awake, tap } from './playing';
import { kept, lay } from './saves';

test('what is new is told once, and a reload says nothing more', async ({ page }) => {
  await lay(page, null, { orchards: 1, news: [] });
  await page.goto('./');
  const sheet = page.getByRole('dialog', { name: NEWS_WORDS.title });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveCount(NEWS.length);
  await tap(page, 'news-close');
  await expect(sheet).toHaveCount(0);
  await expect.poll(async () => (await kept(page)).news.length).toBe(NEWS.length);
  await page.reload();
  await expect(page.getByTestId('start')).toBeEnabled();
  await expect(sheet).toHaveCount(0);
});

test('the three newest are in sight at once, and the button with them', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await lay(page, null, { orchards: 1, news: [] });
  await page.goto('./');
  await expect(page.getByTestId('news-close')).toBeInViewport({ ratio: 1 });
  for (const { title } of NEWS.slice(0, 3)) await expect(page.getByRole('heading', { name: title })).toBeInViewport({ ratio: 1 });
  await page.getByRole('heading', { name: NEWS.at(-1)?.title ?? '' }).scrollIntoViewIfNeeded();
  await expect(page.getByTestId('news-close')).toBeInViewport({ ratio: 1 });
});

test('the sheet that opens by itself has the focus on its heading, and draws no ring round it', async ({ page }) => {
  await lay(page, null, { orchards: 1, news: [] });
  await page.goto('./');
  const heading = page.getByRole('heading', { name: NEWS_WORDS.title });
  await expect(heading).toBeFocused();
  expect(await heading.evaluate((one) => getComputedStyle(one).outlineStyle)).toBe('none');
});

test('somebody new is told nothing, and can read it all from the settings', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeEnabled();
  const sheet = page.getByRole('dialog', { name: NEWS_WORDS.title });
  await expect(sheet).toHaveCount(0);
  await awake(page);
  await page.getByRole('button', { name: 'Settings' }).tap();
  await awake(page);
  await tap(page, 'news');
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveCount(NEWS.length);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
});

for (const [width, height] of [[320, 568], [667, 375]] as const) {
  test(`its button is in sight at ${width} × ${height} with large text`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await lay(page, null, { orchards: 1, news: [], settings: { ...newProfile().settings, large: true, calm: true } });
    await page.goto('./');
    await expect(page.getByTestId('news-close')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => { const sheet = document.querySelector('.sheet.news'); return sheet === null ? -1 : sheet.scrollWidth - sheet.clientWidth; })).toBe(0);
  });
}
