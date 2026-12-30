/** What the page does round the game: when it cannot load all of it, and when somebody wants to see it larger. */
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { newProfile, openRun } from '@progress/profile';
import { awake, comes, ease, free, lead, placesOf, press, tap, tapBlock } from './playing';
import { at, goOn, kept, lay, morningOf, walk } from './saves';
import { listen, serve } from './server';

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
/** All that is fetched after the first piece, or nothing of the game could say what is wrong. And only what the second one asks for itself, once that is there. */
const PIECES = [['the pieces of the program that draw', /assets\/(?!index-)[^/]*\.js/], ['what those ask for themselves', /assets\/(?!index-|Stage-)[^/]*\.js/]] as const;
for (const [which, what] of PIECES) for (const [how, why] of [['drop', 'the net fails'], ['gone', 'there is no such file']] as const) test(`opens after a start at which ${why} for ${which}`, async ({ page }) => {
  const site = await serve('dist'), told = listen(page, /assets\/(?!index-)[^/]*\.js/); site.lacks = { what, how };
  try {
    await page.goto(site.url); const again = page.getByRole('button', { name: 'Try again' }), start = page.getByTestId('start'); await expect(page.getByRole('heading', { name: 'The game could not start' })).toBeVisible(); site.lacks = null;
    // The first try asks again from the same page, which not every browser does, and the second begins it anew.
    await press(again); await expect(start.or(again)).toBeVisible({ timeout: 60_000 }); if (!await start.isVisible()) { const anew = page.waitForEvent('load'); await press(again); await anew; await expect(start.or(again)).toBeVisible({ timeout: 60_000 }); }
    expect(await start.isVisible(), `Opened neither from the same page nor anew. The page: ${told.join('\n')}`).toBe(true);
  } finally { site.close(); }
});
test('turns to the next card also when a key comes before the page has said of its sizes', async ({ page }) => {
  // On a slow machine the first picture of the page takes so long. Here the key comes as soon as the row is watched.
  await page.addInitScript(() => {
    let pressed = false; const Watch = ResizeObserver;
    window.ResizeObserver = class extends Watch { override observe(one: Element): void { super.observe(one); if (pressed || !one.classList.contains('places')) return; pressed = true; queueMicrotask(() => { const card = one.querySelector<HTMLElement>('[aria-checked=true]'); card?.focus(); card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); }); } };
  });
  await page.goto('./'); await expect(page.getByTestId('place-plenty')).toBeFocused({ timeout: 60_000 }); await expect(page.getByTestId('place-plenty')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => { const card = await page.getByTestId('place-plenty').boundingBox(), wide = page.viewportSize()?.width ?? NaN; return Math.abs((card?.x ?? NaN) + ((card?.width ?? NaN) - wide) / 2); }).toBeLessThan(1.5);
});
test('goes one card on for each key, however quickly they come', async ({ page }) => {
  await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible({ timeout: 60_000 }); await page.getByTestId('place-gisborne').focus();
  for (let left = await page.getByRole('radio').count() - 1; left > 0; left -= 1) await page.keyboard.press('ArrowRight', { delay: 20 });
  await expect(page.getByTestId('place-cabbage')).toBeFocused(); await expect(page.getByTestId('place-cabbage')).toHaveAttribute('aria-checked', 'true');
});
test('shows the card that the button speaks of after another window has saved', async ({ page, context }) => {
  // Something that changes no size, as the row is put right by that anyway.
  await lay(page, null, { feats: { gisborne: { bestKg: 21, wins: 1 } } }); await page.goto('./'); await tap(page, 'place-plenty'); await expect(page.getByTestId('place-plenty')).toHaveAttribute('aria-checked', 'true');
  const other = await context.newPage(); await other.goto('./'); await press(other.getByRole('button', { name: 'Settings' })); await press(other.getByRole('switch', { name: /^Music/ }));
  await expect(page.getByTestId('place-gisborne')).toHaveAttribute('aria-checked', 'true');
  await expect.poll(async () => { const card = await page.getByTestId('place-gisborne').boundingBox(), wide = page.viewportSize()?.width ?? NaN; return Math.abs((card?.x ?? NaN) + ((card?.width ?? NaN) - wide) / 2); }).toBeLessThan(1.5);
});
test('goes away once the game and its styles are there after all', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeVisible();
  // As when something else goes wrong that the game gets over.
  await page.evaluate(() => { void Promise.reject(new Error('some picture')); });
  await expect(page.locator('#entry-failed')).not.toHaveAttribute('hidden');
  // Not by its size. It has none itself, only what is in it.
  await expect(page.locator('#entry-failed')).toHaveCSS('display', 'none');
  await expect(page.getByText('Could not load.')).toBeHidden();
});

const scale = (page: Page): Promise<number> => page.evaluate(() => visualViewport?.scale ?? NaN);
/** Two fingers that part, or close, round a place. The first may have come down alone, so much higher up, and slid there. */
async function pinch(page: Page, fingers: CDPSession, [x, y]: readonly [number, number], closing = false, slid = 0): Promise<void> {
  const points = (apart: number): { x: number; y: number; id: number }[] => [{ x: x - apart, y: y - apart / 3, id: 0 }, { x: x + apart, y: y + apart / 3, id: 1 }], steps = [20, 42, 64, 86, 108];
  if (closing) steps.reverse();
  const alone = (left: number): { x: number; y: number; id: number }[] => points(steps[0] ?? 0).slice(0, 1).map((one) => ({ ...one, y: one.y - left }));
  if (slid > 0) await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: alone(slid) });
  for (let left = slid - 10; left >= 0; left -= 10) await fingers.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: alone(left) });
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(steps[0] ?? 0) });
  for (const apart of steps) await fingers.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(apart) });
  await fingers.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(200);
}
/** Closes them until the page is as it was. Once more than that, on a morning, and the first finger would lead the dog. */
async function small(page: Page, fingers: CDPSession, on: readonly [number, number]): Promise<void> { for (let i = 0; i < 3 && await scale(page) > 1.01; i += 1) await pinch(page, fingers, on, true); expect(await scale(page)).toBeCloseTo(1, 1); }
const patient = { settings: { ...newProfile().settings, patient: true } };

test('nothing forbids two fingers to make the page larger', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /^(?!.*(maximum-scale|user-scalable|minimum-scale)).*width=device-width/);
});
test('a second finger is only let through where it does no harm', async ({ page }) => {
  const run = at('hunt'), rows = page.locator('.canvas canvas'), lets = (what: string): Promise<void> => expect(rows).toHaveCSS('touch-action', what);
  await lay(page, run, patient);
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeVisible();
  await lets('pinch-zoom');
  await tap(page, 'continue'); await comes(page, 'hunt');
  await lets('none');
  await lead(page, walk(morningOf(run, { patient: true })));
  await tap(page, 'praise');
  await expect(page.getByTestId('lift')).toHaveCSS('touch-action', 'none');
  await expect(page.locator('main')).toHaveCSS('touch-action', 'manipulation');
});
test.describe('two fingers', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium lets a test put down two fingers');
  test('make the title, the Almanac and the orchard larger, and small again', async ({ page }) => {
    const fingers = await page.context().newCDPSession(page);
    await lay(page, at('tested'));
    await page.goto('./');
    await press(page.getByRole('button', { name: 'Almanac' })); await awake(page);
    await pinch(page, fingers, [195, 400]);
    expect(await scale(page)).toBeGreaterThan(1.5);
    await small(page, fingers, [195, 400]);
    await press(page.getByRole('button', { name: 'Close' }));
    await tap(page, 'continue'); await awake(page);
    const before = openRun(await kept(page));
    await pinch(page, fingers, [195, 330]);
    expect(await scale(page)).toBeGreaterThan(1.5);
    await small(page, fingers, [195, 330]);
    expect(openRun(await kept(page))).toEqual(before);
  });
  test('leave the blocks as they are, marked or not, and choose none', async ({ page }) => {
    const fingers = await page.context().newCDPSession(page), run = at('young'), marked = page.locator('[data-testid^=block-][aria-pressed=true]');
    /** With the first finger on a block, and then away again. */
    const both = async (id: number): Promise<void> => { await awake(page); const [place] = await placesOf(page, [id]); if (place === undefined) throw new Error('There is no such block'); const on = [place.x + 20, place.y + 20 / 3] as const; await pinch(page, fingers, on); expect(await scale(page)).toBeGreaterThan(1.5); await small(page, fingers, on); };
    await goOn(page, run);
    await both(6);
    await expect(marked).toHaveCount(0);
    await expect(page.locator('.known')).toHaveCount(0);
    await tapBlock(page, 9);
    await both(9);
    await expect(marked).toHaveAttribute('data-testid', 'block-9');
    await both(6);
    await expect(marked).toHaveAttribute('data-testid', 'block-9');
    await press(page.getByRole('button', { name: 'Back', exact: true }));
    await tap(page, 'job-soil');
    await both(6);
    await expect(marked).toHaveCount(0);
    await tap(page, 'all');
    const all = await marked.count();
    expect(all).toBeGreaterThan(1);
    await both(6);
    await expect(marked).toHaveCount(all);
    expect(openRun(await kept(page))).toEqual(run);
  });
  for (const slid of [20, 40]) test(`leave the blocks as they are when the first has slid ${slid} px before the second is there`, async ({ page }) => {
    const fingers = await page.context().newCDPSession(page), run = at('young'), marked = page.locator('[data-testid^=block-][aria-pressed=true]');
    const both = async (): Promise<void> => { await awake(page); const [place] = await placesOf(page, [6]); if (place === undefined) throw new Error('There is no such block'); const on = [place.x + 20, place.y + slid + 20 / 3] as const; await pinch(page, fingers, on, false, slid); expect(await scale(page)).toBeGreaterThan(1.5); await small(page, fingers, on); };
    await goOn(page, run);
    await both();
    await expect(marked).toHaveCount(0);
    await expect(page.locator('.known')).toHaveCount(0);
    await tap(page, 'job-soil');
    await both();
    await expect(marked).toHaveCount(0);
    await tap(page, 'all');
    const all = await marked.count();
    await both();
    await expect(marked).toHaveCount(all);
    expect(openRun(await kept(page))).toEqual(run);
  });
  test('do not make a morning larger in the middle of it, nor the lift, nor do two quick taps', async ({ page }) => {
    const fingers = await page.context().newCDPSession(page), run = at('hunt');
    await goOn(page, run, patient);
    await expect(page.getByTestId('skip')).toBeEnabled();
    const { top, bottom } = await free(page), rows: readonly [number, number] = [195, (top + bottom) / 2], twice = async (x: number, y: number): Promise<void> => { await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); await page.waitForTimeout(400); };
    // A finger on the rows leads the dog for as long as it is there, on a slow machine to the first truffle. So it sits there from the start, and a patient dog stays.
    await lead(page, walk(morningOf(run, { patient: true })));
    await pinch(page, fingers, rows); await twice(...rows); await twice(195, bottom + 22);
    expect(await scale(page)).toBe(1);
    await tap(page, 'praise'); await awake(page);
    await pinch(page, fingers, [195, 400]); await twice(195, 400);
    expect(await scale(page)).toBe(1);
  });
  test('can make a morning small again that was opened larger, and the lift too', async ({ page }) => {
    const fingers = await page.context().newCDPSession(page), run = at('hunt');
    await lay(page, run, patient);
    await page.goto('./');
    await expect(page.getByTestId('start')).toBeVisible();
    await pinch(page, fingers, [195, 400]);
    expect(await scale(page)).toBeGreaterThan(1.5);
    await page.getByTestId('continue').dispatchEvent('click');
    await comes(page, 'hunt');
    await expect(page.getByTestId('skip')).toBeEnabled();
    await small(page, fingers, [195, 400]);
    await lead(page, walk(morningOf(run, { patient: true })));
    // A finger that comes down in the half second after the dog sat makes the click after it a slip too.
    await awake(page);
    // What the dog says is no part of the rows.
    await pinch(page, fingers, [195, (await free(page)).bottom + 30]);
    expect(await scale(page)).toBeGreaterThan(1.5);
    await page.getByTestId('praise').dispatchEvent('click'); await expect(page.getByTestId('lift')).toBeVisible(); await awake(page);
    await small(page, fingers, [195, 400]);
    // Two fingers are no pull at the truffle, though the second one goes up.
    await pinch(page, fingers, [195, 400], true);
    expect(await scale(page)).toBeCloseTo(1, 1);
    await expect(page.getByText('Draw it up slowly.')).toBeVisible();
    await ease(page);
  });
});
