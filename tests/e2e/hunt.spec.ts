/** Mornings with a dog. The saves fix the ground, so a test knows where the truffles lie and leads the dog straight there. */
import { expect, test, type Page } from '@playwright/test';
import { resultOf, stepHunt } from '@game/hunt';
import { canHunt } from '@game/step';
import { nameOf } from '@render/layout';
import { newProfile, openRun } from '@progress/profile';
import { awake, comes, ease, free, lead, lift, onScreen, press, setOut, settle, sure, tab, tap, tapBlock, yank } from './playing';
import { after, at, dig, goOn, kept, morningOf, walk } from './saves';

const patient = { settings: { ...newProfile().settings, patient: true } };
const GRADES = { extra: { name: 'Extra grade', worth: 1.2 }, first: { name: 'First grade', worth: 1 }, second: { name: 'Second grade', worth: 0.75 }, pieces: { name: 'Pieces', worth: 0.45 } } as const;
const mood = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('status');
/** Lets the morning go on for so many seconds of its own time, which runs slower than a clock where pictures come slowly. */
const goesBy = async (page: Page, seconds: number): Promise<void> => page.evaluate(async (all) => {
  await new Promise<void>((done) => { let left = all, last = performance.now(); const frame = (now: number): void => { left -= Math.min(0.1, (now - last) / 1000); last = now; if (left > 0) requestAnimationFrame(frame); else done(); }; requestAnimationFrame(frame); });
}, seconds);

test('the dog sits where a truffle lies, waits for praise, and a slow hand lifts it whole', async ({ page }) => {
  const state = at('hunt'), twin = morningOf(state);
  await goOn(page, state);
  await expect(mood(page)).toContainText('Lead Biscotti with your finger');
  await lead(page, walk(twin));
  await expect(mood(page)).toContainText('Biscotti sits down on the spot.');
  await tap(page, 'praise');
  await expect(page.getByText('Draw it up slowly.')).toBeVisible();
  // Nothing behind the lift can be reached, by keys either.
  for (const behind of ['.head', '.dock']) await expect(page.locator(behind)).toHaveAttribute('inert');
  await lift(page);
  for (const behind of ['.head', '.dock']) await expect(page.locator(behind)).not.toHaveAttribute('inert');
  await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
  // Home early, with the one that was found.
  dig(twin);
  await sure(page, 'home');
  await comes(page, 'work');
  // The basket may hold another block's truffle too, so it is the one that node makes of the same morning.
  expect(openRun(await kept(page))?.crop).toEqual(after(state, { type: 'hunted', result: resultOf(twin) }).crop);
});

test('everything can be found, and a pull that is too fast shows in the basket', async ({ page }) => {
  test.slow();
  const state = at('hunt'), twin = morningOf(state), whole = morningOf(state), all = twin.truffles.length;
  await goOn(page, state);
  for (let one = 0; one < all; one += 1) {
    await lead(page, walk(twin));
    await tap(page, 'praise');
    if (one === 0) { await yank(page); await expect(page.getByText('Gently. The skin tears.')).toBeVisible(); }
    await lift(page);
    dig(twin, one === 0);
    walk(whole); dig(whole);
  }
  // The same basket as in node, where the first one is a grade worse than it could have been.
  expect(twin.grades).not.toEqual(whole.grades);
  const basket = page.getByRole('dialog', { name: 'The basket' });
  await expect(basket.getByRole('heading', { name: 'That was all of it' })).toBeVisible();
  for (const behind of ['.head', '.dock']) await expect(page.locator(behind)).toHaveAttribute('inert');
  await expect(basket.getByRole('listitem')).toHaveText(twin.grades.map((grade) => GRADES[grade].name));
  await tap(page, 'done');
  await comes(page, 'work');
  // Home in the Kennel, with what came of it.
  await expect(page.getByTestId('found')).toContainText('in the basket');
});

test('the dog can be left to it, and the harvest is sold all the same', async ({ page }) => {
  const state = at('hunt');
  await goOn(page, state);
  await sure(page, 'skip');
  await comes(page, 'work');
  const left = after(state, { type: 'hunted', result: null });
  expect(openRun(await kept(page))?.crop).toEqual(left.crop);
  await tap(page, 'market');
  await tap(page, 'sell');
  await comes(page, 'work');
  await expect.poll(async () => openRun(await kept(page))?.cash).toBe(after(left, { type: 'sell' }).cash);
});

test('the very first truffle is looked at before it is weighed', async ({ page }) => {
  await goOn(page, at('firstHunt'));
  await sure(page, 'skip');
  await expect(page.getByRole('dialog', { name: 'The first one' })).toBeVisible();
  await tap(page, 'first');
  await comes(page, 'work');
  await expect(page.getByTestId('market')).toBeVisible();
});

test('a morning starts in the Kennel, from the block that was tapped', async ({ page }) => {
  await goOn(page, at('winter'));
  await setOut(page, 'mudge', 6);
  await comes(page, 'hunt');
  await expect(mood(page)).toContainText('Lead Mudge with your finger');
  const run = openRun(await kept(page));
  expect(run?.start).toBe(6);
  expect(run?.crop?.way).toBe('mudge');
});

test('two blocks are searched in one winter, and the basket is sold', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const state = at('winter'), [first = 0, second = 0] = state.blocks.filter((block) => canHunt(state, block)).map(({ id }) => id);
  const twin = morningOf(after(state, { type: 'harvest', way: 'mudge', block: first }), { patient: true }), found = page.getByTestId('found');
  await goOn(page, state, patient);
  await setOut(page, 'mudge', first);
  await lead(page, walk(twin)); await tap(page, 'praise'); await ease(page);
  dig(twin);
  // With nothing left in the rows the basket comes up by itself.
  if (twin.over) await tap(page, 'done'); else await sure(page, 'home');
  await settle(page);
  // Back at the choice of a block, with the same one still going.
  await expect(found).toContainText(`${nameOf(first)} gave`);
  await expect(found).toContainText('in the basket');
  await expect(page.getByTestId(`block-${first}`)).toContainText('searched this winter');
  await expect(page.getByTestId('setout')).toBeDisabled();
  const { labour } = openRun(await kept(page)) ?? {};
  await tapBlock(page, first);
  await expect(page.getByText('Done for this winter.')).toBeVisible();
  await expect(page.getByTestId('setout')).toBeDisabled();
  await tapBlock(page, second);
  await tap(page, 'setout');
  await comes(page, 'hunt');
  await settle(page);
  await expect(found).toContainText(nameOf(second));
  expect(openRun(await kept(page))).toMatchObject({ hunted: [first, second], labour: (labour ?? 0) - 1, sold: false });
  await tap(page, 'market');
  await expect(page.getByRole('dialog', { name: 'Market' })).toContainText('there are no more hunts this winter');
  await tap(page, 'sell');
  await settle(page);
  await expect(page.getByTestId('hunts')).toHaveText(/The harvest is in/);
  expect(openRun(await kept(page))).toMatchObject({ crop: null, sold: true });
});

test('a lesson hides targets in the yard, and finding them teaches', async ({ page }) => {
  const state = at('untrained'), twin = morningOf(state, { lesson: true });
  await goOn(page, state);
  await tab(page, 'Kennel');
  await tap(page, 'train');
  await expect(page.getByText('A lesson', { exact: true })).toBeVisible();
  for (let one = 0; one < twin.truffles.length; one += 1) { await lead(page, walk(twin)); await tap(page, 'praise'); await lift(page); dig(twin); }
  await expect(page.getByRole('dialog', { name: 'The basket' })).toContainText('Well done');
  await tap(page, 'done');
  await expect(page.getByTestId('train')).toContainText('Tired');
  const dog = openRun(await kept(page))?.dog;
  expect(dog?.lessons).toBe(1);
  expect(dog?.schooling).toBeCloseTo((state.dog?.schooling ?? 0) + 1.15, 5);
});

test('a lesson that is left and started again while its pictures load still has its rows and its dog', async ({ page }) => {
  const state = at('untrained'), twin = morningOf(after(state, { type: 'train', well: 0 }), { lesson: true });
  // Long enough to leave and come back in, also where pictures come slowly.
  await page.route(/\/(hunt|dog)-[^/]*$/, async (route) => { await new Promise((go) => { setTimeout(go, 4_000); }); await route.continue(); });
  await goOn(page, state);
  await tab(page, 'Kennel');
  await tap(page, 'train');
  await expect(page.getByTestId('skip')).toBeDisabled();
  await tap(page, 'home');
  await tap(page, 'train');
  await expect(page.getByTestId('skip')).toBeDisabled();
  // Without a picture of the rows a finger leads nowhere, and the dog would never sit.
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 30_000 });
  await lead(page, walk(twin));
  await expect(mood(page)).toContainText('Mudge sits down on the spot.');
});

test('a dog that nobody praises digs by itself, and nicks the truffle', async ({ page }) => {
  const state = at('hunt'), twin = morningOf(state), whole = morningOf(state);
  await goOn(page, state);
  await lead(page, walk(twin));
  await expect(page.getByText('Biscotti could not wait, and has dug.')).toBeVisible({ timeout: 45_000 });
  // There for keys, but a finger neither sees it nor hits it.
  const unseen = page.getByRole('button', { name: 'Lift it for me' });
  await expect(unseen).toHaveCSS('opacity', '0');
  await expect(unseen).toHaveCSS('pointer-events', 'none');
  await lift(page);
  while (twin.lift === null) stepHunt(twin, null);
  dig(twin);
  walk(whole); dig(whole);
  expect(twin.grades).not.toEqual(whole.grades);
  await sure(page, 'home');
  await comes(page, 'work');
  expect(openRun(await kept(page))?.crop).toEqual(after(state, { type: 'hunted', result: resultOf(twin) }).crop);
});

test('whoever plays with keys can lift a truffle for any dog', async ({ page }) => {
  const state = at('hunt');
  await goOn(page, state);
  await lead(page, walk(morningOf(state)));
  await tap(page, 'praise');
  const button = page.getByRole('button', { name: 'Lift it for me' });
  await expect(button).toHaveCSS('opacity', '0');
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS('opacity', '1');
  await awake(page);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('lift')).toHaveCount(0);
  await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
});

test('a patient dog never digs by itself, and the truffle can be lifted with one tap', async ({ page }) => {
  const state = at('mudge');
  await goOn(page, state, patient);
  await lead(page, walk(morningOf(state, { patient: true })));
  // The steadiest of the others gives up after ten and a half.
  await goesBy(page, 13);
  await expect(page.getByTestId('lift')).toHaveCount(0);
  await expect(mood(page)).toContainText('Mudge sits down on the spot.');
  await tap(page, 'praise');
  await press(page.getByRole('button', { name: 'Lift it for me' }));
  await expect(page.getByTestId('lift')).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
});

test('a second finger that comes and goes ends neither the lead nor the pull of the first', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test use two fingers');
  const state = at('hunt'), fingers = await page.context().newCDPSession(page);
  await goOn(page, state, patient);
  await expect(page.getByTestId('skip')).toBeEnabled();
  const { top, bottom, width } = await free(page), to = await onScreen(page, walk(morningOf(state, { patient: true }))), first = { x: 60, y: bottom - 60, id: 0 }, second = { x: width - 60, y: top + 40, id: 1 };
  const touch = async (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: readonly (typeof first)[]): Promise<void> => { await fingers.send('Input.dispatchTouchEvent', { type, touchPoints: [...touchPoints] }); };
  const joined = async (): Promise<void> => { await touch('touchStart', first); await touch('touchStart', first, second); await touch('touchEnd', second); };
  await joined(); await touch('touchMove', { ...first, ...to });
  await expect(page.getByTestId('praise')).toBeVisible({ timeout: 15_000 });
  await touch('touchEnd');
  await tap(page, 'praise'); await awake(page);
  await joined();
  for (let up = 6; up < 60; up += 6) await touch('touchMove', { ...first, y: first.y - up });
  await expect.poll(async () => Number(await page.getByRole('meter', { name: 'Lifted' }).getAttribute('aria-valuenow'))).toBeGreaterThan(5);
  await touch('touchEnd');
});
