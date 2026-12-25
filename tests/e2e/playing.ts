/** Plays the game the way a thumb does, for the tests and for the pictures in the README. */
import type { Page } from '@playwright/test';

export const tap = async (page: Page, id: string): Promise<void> => { await page.getByTestId(id).click(); };
export const phase = async (page: Page): Promise<string | null> => page.locator('main').getAttribute('data-phase');
export const tab = async (page: Page, name: 'Ground' | 'Farm' | 'Kennel' | 'Bank'): Promise<void> => { await page.locator('.tabs').getByRole('button', { name, exact: true }).click(); };

/** Opens the gate and puts the letter away. */
export async function begin(page: Page): Promise<void> { await page.goto('./'); await tap(page, 'start'); await tap(page, 'letter'); }
/** A job on every block there is labour and money for. */
export async function job(page: Page, name: string, tree?: RegExp): Promise<boolean> {
  await tab(page, 'Ground');
  const button = page.getByTestId(`job-${name}`);
  if (await button.count() === 0 || await button.isDisabled()) return false;
  await button.click();
  if (tree !== undefined) await page.getByRole('radio', { name: tree }).click();
  await tap(page, 'all');
  if (await page.getByTestId('do').isDisabled()) { await page.getByRole('button', { name: 'Back', exact: true }).click(); return false; }
  await tap(page, 'do');
  return true;
}
/** Answers whatever lies over the orchard, until there is work again. */
export async function settle(page: Page): Promise<void> {
  for (let i = 0; i < 8; i += 1) {
    if (await page.getByTestId('first').isVisible()) { await tap(page, 'first'); continue; }
    const now = await phase(page);
    if (now === 'evening') await tap(page, 'card-0');
    else if (now === 'event') { const id = await page.getByTestId('choice-0').isVisible() ? ['choice-0', 'choice-1', 'choice-2'] : await page.getByTestId('guess-true').isVisible() ? ['guess-true'] : ['goon']; for (const one of id) if (await page.getByTestId(one).isEnabled()) { await tap(page, one); break; } }
    else if (now === 'market') await tap(page, 'sell');
    else return;
  }
}
export async function endSeason(page: Page): Promise<void> { await tap(page, 'end'); await settle(page); }

/** Draws the truffle out as slowly as it wants. */
export async function lift(page: Page): Promise<void> {
  const lifting = page.getByTestId('lift'), { width, height } = page.viewportSize() ?? { width: 390, height: 844 };
  for (let pull = 0; pull < 6 && await lifting.isVisible(); pull += 1) {
    await page.mouse.move(width / 2, height * 0.8); await page.mouse.down();
    for (let y = height * 0.8; y > height * 0.3 && await lifting.isVisible(); y -= 5) { await page.mouse.move(width / 2, y); await page.waitForTimeout(25); }
    await page.mouse.up();
  }
}
/** Leads the dog up and down the rows until it sits. Returns whether it did. */
export async function lead(page: Page): Promise<boolean> {
  const board = await page.getByTestId('board').boundingBox(), top = await page.locator('.head').boundingBox(), dock = await page.locator('.dock').boundingBox();
  if (board === null || top === null || dock === null) return false;
  const from = top.y + top.height + 40, to = dock.y - 30, praise = page.getByTestId('praise'), stop = page.getByTestId('done');
  await page.mouse.move(board.width / 2, to); await page.mouse.down();
  try {
    for (let row = 0; row < 14; row += 1) {
      const y = to - ((to - from) * (row % 7)) / 6, x = row % 2 === 0 ? board.width * 0.9 : board.width * 0.1;
      await page.mouse.move(x, y, { steps: 3 });
      for (let i = 0; i < 24; i += 1) { if (await praise.isVisible() || await page.getByTestId('lift').isVisible()) return true; if (await stop.isVisible()) return false; await page.waitForTimeout(90); }
    }
  } finally { await page.mouse.up(); }
  return false;
}
