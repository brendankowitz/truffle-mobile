/** What moves by itself on the picture must leave nothing behind on the orchard that is played. */
import { expect, test } from '@playwright/test';
import { awake, begin, comes, endSeason, job, tap } from './playing';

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
