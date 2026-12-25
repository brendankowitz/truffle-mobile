/** A phone may close the page at any moment. Whatever was going on then is still going on afterwards. */
import { expect, test, type Page } from '@playwright/test';
import { dollars } from '../../src/app/words';
import { answer, begin, comes, job, lead, pick, sure, tab, tap } from './playing';
import { at, goOn, kept, morningOf, walk, type Moment } from './saves';

/** Reloads, goes on from the title, and finds the same season, cash and phase. */
async function again(page: Page): Promise<void> {
  const { run: before } = await kept(page), shown = page.getByTestId('cash');
  expect(before).not.toBeNull();
  await page.reload();
  await tap(page, 'continue');
  await comes(page, before?.phase ?? '');
  expect((await kept(page)).run).toEqual(before);
  if (before?.phase !== 'hunt') await expect(shown).toContainText(dollars(before?.cash ?? NaN));
}

test('work, half done', async ({ page }) => {
  await begin(page);
  await job(page, 'lime');
  await tab(page, 'Farm');
  await tap(page, 'work');
  await expect(page.getByTestId('cash')).toContainText(dollars(70_000 - 20 * 65 + 150));
  await again(page);
  // The labour is spent, and stays so.
  await expect(page.getByLabel('0 labour left')).toBeVisible();
  await sure(page, 'end');
  await comes(page, 'evening');
});

for (const id of ['pigs', 'wrong', 'cabbage'] as const) {
  test(`an event at each of its steps: ${id}`, async ({ page }) => {
    await goOn(page, at(id));
    await again(page);
    await answer(page);
    await again(page);
    await tap(page, 'guess-tall');
    await again(page);
    await tap(page, 'goon');
    await comes(page, id === 'wrong' ? 'market' : 'work');
    await again(page);
  });
}

test('a morning that was cut short is walked again from its start', async ({ page }) => {
  const state = at('hunt');
  await goOn(page, state);
  await lead(page, walk(morningOf(state)));
  await tap(page, 'praise');
  await expect(page.getByTestId('lift')).toBeVisible();
  await again(page);
  await expect(page.getByRole('status')).toContainText('Lead Biscotti with your finger');
  await lead(page, walk(morningOf(state)));
  await tap(page, 'praise');
  await expect(page.getByTestId('lift')).toBeVisible();
});

const ON: readonly (readonly [Moment, string, (page: Page) => Promise<void>])[] = [
  ['market', 'work', (page) => tap(page, 'sell')], ['evening', 'work', (page) => pick(page)], ['lifeline', 'work', (page) => sure(page, 'way-coop')], ['won', 'over', (page) => tap(page, 'finish')],
];
for (const [moment, next, on] of ON) {
  test(`the ${moment} sheet comes back, and can be left`, async ({ page }) => {
    await goOn(page, at(moment));
    await again(page);
    await on(page);
    await comes(page, next);
  });
}

test('a run that is over stays over, and the title offers a new orchard', async ({ page }) => {
  await goOn(page, at('lastEvening'));
  await pick(page);
  await comes(page, 'over');
  const { carry } = await kept(page);
  await page.reload();
  await expect(page.getByTestId('start')).toContainText('A new orchard');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  expect((await kept(page)).carry).toEqual(carry);
  await tap(page, 'start');
  await expect(page.getByRole('dialog', { name: 'Trufflewick is yours' })).toBeVisible();
});

test('leaving for the title and coming back changes nothing either', async ({ page }) => {
  await goOn(page, at('tested'));
  const before = (await kept(page)).run;
  await page.getByRole('button', { name: 'Menu' }).tap();
  await tap(page, 'continue');
  await comes(page, 'work');
  expect((await kept(page)).run).toEqual(before);
});
