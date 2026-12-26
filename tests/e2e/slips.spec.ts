/** A second tap that comes at once belongs to the sheet that the first one closed. It must not reach what lay underneath. */
import { expect, test, type Page } from '@playwright/test';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { newProfile } from '@progress/profile';
import { answer, awake, comes, placesOf, tab, tap } from './playing';
import { after, at, EVERY_PAGE, goOn, kept } from './saves';

// A busy machine can be too slow to tap again in time. `again` says so, and then the test is worth another try.
test.describe.configure({ retries: 2 });
const WINDOW = 500, SIZES = [{ width: 390, height: 844 }, { width: 390, height: 664 }, { width: 360, height: 640 }] as const;
interface At { readonly x: number; readonly y: number }

/** A first season whose end brings two cards, with nothing but work behind either of them. */
const plain = ((): GameState => {
  for (let seed = 1; seed < 200; seed += 1) {
    const state = newGame(seed), evening = after(state, { type: 'end' });
    if (evening.phase === 'evening' && evening.cards.length === 2 && [0, 1].every((pick) => after(evening, { type: 'card', pick }).phase === 'work')) return state;
  }
  throw new Error('No first season goes straight on to the next one');
})();
/** What the ends of the season and the card leave, and nothing else. */
const only = (pick: number): Partial<GameState> => { const { cash, labour, loan, fence, irrigation, worked } = after(plain, { type: 'end' }, { type: 'card', pick }); return { cash, labour, loan, fence, irrigation, worked }; };

/** Notes when a click came in, and when the press after it did, as the browser dates them. */
async function watch(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const times = { closed: 0, pressed: 0 };
    (window as unknown as { times: typeof times }).times = times;
    window.addEventListener('click', () => { if (times.closed === 0) times.closed = performance.now(); }, true);
    for (const kind of ['pointerdown', 'keydown']) window.addEventListener(kind, ({ timeStamp }) => { if (times.closed > 0 && times.pressed === 0) times.pressed = timeStamp; }, true);
  });
}
/** Counts from the next click on. */
const mark = (page: Page): Promise<void> => page.evaluate(() => { Object.assign((window as unknown as { times: object }).times, { closed: 0, pressed: 0 }); });
const again = async (page: Page): Promise<void> => { const { closed, pressed } = await page.evaluate(() => (window as unknown as { times: { closed: number; pressed: number } }).times); expect(pressed, 'there was a second press').toBeGreaterThan(0); expect(pressed - closed, 'the second press came in time to be a slip').toBeLessThan(WINDOW); };
const rest = (page: Page, ms: number): Promise<void> => page.waitForTimeout(ms);

/** To the evening of the first season, with the tab open that is to lie under it. Returns where a card lies over a button there that costs or pays at one tap. */
async function evening(page: Page, name: 'Farm' | 'Bank', card = 0, large = false): Promise<At> {
  await watch(page);
  await goOn(page, plain, { settings: { ...newProfile().settings, large } });
  await tab(page, name);
  const under = await page.locator('.panel button:enabled').evaluateAll((all) => all.map((one) => { const { left, right, top, bottom } = one.getBoundingClientRect(); return { left, right, top, bottom }; }));
  const dock = await page.locator('.tabs').boundingBox();
  await tap(page, 'end');
  const over = page.getByTestId(`card-${card}`);
  await over.scrollIntoViewIfNeeded();
  await awake(page);
  const box = await over.boundingBox();
  if (box === null || dock === null) throw new Error('There is no card');
  const floor = Math.min(dock.y, box.y + box.height);
  for (const one of under) {
    const left = Math.max(one.left, box.x), right = Math.min(one.right, box.x + box.width), top = Math.max(one.top, box.y), bottom = Math.min(one.bottom, floor);
    if (right - left > 8 && bottom - top > 8) { await mark(page); return { x: (left + right) / 2, y: (top + bottom) / 2 }; }
  }
  throw new Error(`The card does not lie over any button of the ${name}`);
}
/** By then a tap has done whatever it does. */
const saved = async (page: Page): Promise<GameState | null> => { await comes(page, 'work'); await rest(page, 300); return (await kept(page)).run; };

for (const size of SIZES) for (const name of ['Farm', 'Bank'] as const) for (const gap of [0, 120, 400]) {
  // On the tallest screen the cards only reach the buttons of the Bank when the text is larger.
  const large = name === 'Bank' && size.height === 844;
  test(`a card tapped twice does nothing on the ${name}, ${size.width}x${size.height}${large ? ' with larger text' : ''}, ${gap} ms`, async ({ page }) => {
    await page.setViewportSize(size);
    const { x, y } = await evening(page, name, 0, large);
    await page.touchscreen.tap(x, y);
    await rest(page, gap);
    await page.touchscreen.tap(x, y);
    const run = await saved(page);
    await again(page);
    expect(run).toMatchObject(only(0));
  });
}

test('nor does a mouse, clicked twice or held down until later', async ({ page }) => {
  const { x, y } = await evening(page, 'Farm', 1);
  await page.mouse.click(x, y);
  await rest(page, 60);
  await page.mouse.click(x, y);
  await page.mouse.down();
  await awake(page); await rest(page, WINDOW);
  await page.mouse.up();
  const run = await saved(page);
  await again(page);
  expect(run).toMatchObject(only(1));
});

for (const key of ['Enter', 'Space'] as const) test(`nor does ${key}, pressed twice or held down until later`, async ({ page }) => {
  await evening(page, 'Farm');
  await page.getByTestId('card-0').focus();
  await page.keyboard.press(key);
  // Whoever goes by keys has to get there first. A screen reader can be as quick as this.
  await page.getByTestId('fence').evaluate((button) => { button.focus(); });
  await page.keyboard.press(key);
  await page.keyboard.down(key);
  await awake(page);
  for (let i = 0; i < 8; i += 1) { await rest(page, 60); await page.keyboard.down(key); }
  await page.keyboard.up(key);
  const run = await saved(page);
  await again(page);
  expect(run).toMatchObject(only(0));
  await expect(page.getByTestId('fence')).toBeFocused();
});

test('the land does not take the second tap either', async ({ page }) => {
  await watch(page);
  await goOn(page, at('tested'));
  const [block] = await placesOf(page, [9]), pressed = page.locator('[data-testid^=block-][aria-pressed=true]');
  if (block === undefined) throw new Error('There is no such block');
  await tap(page, 'cash');
  await awake(page);
  const close = await page.getByRole('button', { name: 'Close' }).boundingBox();
  if (close === null) throw new Error('The ledger cannot be closed');
  await mark(page);
  await page.touchscreen.tap(close.x + close.width / 2, close.y + close.height / 2);
  await page.touchscreen.tap(block.x, block.y);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await rest(page, 300);
  await again(page);
  await expect(pressed).toHaveCount(0);
  await awake(page);
  await page.touchscreen.tap(block.x, block.y);
  await expect(pressed).toHaveCount(1);
});

test('a sheet that follows a sheet does not take the second tap as its answer', async ({ page }) => {
  await watch(page);
  await goOn(page, at('pigsComing'));
  await awake(page); await mark(page);
  await page.getByTestId('card-0').tap();
  const choice = await page.locator('[data-testid^=choice-]:enabled').first().boundingBox();
  if (choice === null) throw new Error('The event asks nothing');
  await page.touchscreen.tap(choice.x + choice.width / 2, choice.y + choice.height / 2);
  await rest(page, 300);
  await again(page);
  expect((await kept(page)).run?.event?.step).toBe('ask');
});

test('nor does the same sheet, when it goes on to the next question', async ({ page }) => {
  await watch(page);
  await goOn(page, at('pigs'));
  await answer(page);
  await expect(page.getByTestId('guess-true')).toBeVisible();
  await awake(page); await mark(page);
  await page.getByTestId('guess-true').tap();
  const on = await page.getByTestId('goon').boundingBox();
  if (on === null) throw new Error('The event does not end');
  await page.touchscreen.tap(on.x + on.width / 2, on.y + on.height / 2);
  await rest(page, 300);
  await again(page);
  expect((await kept(page)).run?.event?.step).toBe('guessed');
});

test('nor does the evening, when the season is ended with two taps', async ({ page }) => {
  await watch(page);
  await goOn(page, plain);
  await awake(page); await mark(page);
  await page.getByTestId('end').tap();
  const card = await page.getByTestId('card-1').boundingBox();
  if (card === null) throw new Error('There is no card');
  await page.touchscreen.tap(card.x + card.width / 2, card.y + 20);
  await rest(page, 300);
  await again(page);
  expect((await kept(page)).run?.phase).toBe('evening');
});

test('a morning that is left to the dog does not end the season', async ({ page }) => {
  const run = at('untrained');
  await watch(page);
  await goOn(page, run);
  await tab(page, 'Kennel');
  const end = await page.getByTestId('end').boundingBox();
  if (end === null) throw new Error('The season cannot be ended');
  await tap(page, 'train');
  await expect(page.getByTestId('skip')).toBeEnabled();
  await awake(page); await mark(page);
  await page.getByTestId('skip').tap();
  await page.touchscreen.tap(end.x + end.width / 2, end.y + end.height / 2);
  await rest(page, 300);
  await again(page);
  expect((await kept(page)).run).toMatchObject({ season: run.season, phase: 'work' });
});

test('a tap that is meant works as soon as the half second is over', async ({ page }) => {
  const { x, y } = await evening(page, 'Farm');
  await page.touchscreen.tap(x, y);
  await comes(page, 'work');
  await expect(page.locator('html'), 'the game says that it waits').toHaveAttribute('data-settling');
  await awake(page);
  await page.touchscreen.tap(x, y);
  await expect.poll(async () => (await kept(page)).run?.labour).toBe((only(0).labour ?? 0) - 1);
});

test('a sheet can be scrolled at once', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test drag a finger');
  await watch(page);
  await goOn(page, at('tested'), EVERY_PAGE);
  const finger = await page.context().newCDPSession(page);
  await awake(page); await mark(page);
  await page.getByRole('button', { name: 'Almanac', exact: true }).tap();
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 500 }] });
  for (let y = 480; y >= 200; y -= 20) await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y }] });
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await again(page);
  await expect.poll(() => page.getByRole('dialog').evaluate((over) => Math.max(...[over, ...over.querySelectorAll('*')].map((one) => one.scrollTop)))).toBeGreaterThan(50);
});

test('a page that is loaded again at once comes back as it was, and listens', async ({ page }) => {
  const { x, y } = await evening(page, 'Farm');
  await page.touchscreen.tap(x, y);
  await comes(page, 'work');
  await page.reload();
  await tap(page, 'continue');
  expect((await kept(page)).run).toMatchObject(only(0));
  await tab(page, 'Farm'); await tap(page, 'fence');
  await expect.poll(async () => (await kept(page)).run?.fence).toBe(true);
});
