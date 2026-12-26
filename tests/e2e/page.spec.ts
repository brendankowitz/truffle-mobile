/** What the page does round the game: when it cannot load all of it, and when somebody wants to see it larger. */
import { expect, test } from '@playwright/test';
import { press } from './playing';

test('says so when the styles do not arrive though the game does, and can be tried again', async ({ page }) => {
  const failed = page.getByText('Could not load.');
  await page.route(/\.css$/, (route) => route.abort());
  await page.goto('./');
  await expect(page.locator('#root button').first()).toBeAttached();
  await expect(failed).toBeVisible();
  await page.unroute(/\.css$/);
  await press(page.getByRole('button', { name: 'Try again' }));
  await expect(page.getByTestId('start')).toBeInViewport();
  await expect(failed).toBeHidden();
});
test('goes away once the game and its styles are there after all', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeVisible();
  // As when something else goes wrong that the game gets over.
  await page.evaluate(() => { void Promise.reject(new Error('some picture')); });
  await expect(page.locator('#entry-failed')).not.toHaveAttribute('hidden');
  await expect(page.locator('#entry-failed')).toBeHidden();
});
