/** A second tap that comes at once belongs to the sheet that the first one closed. It must not reach what lay underneath. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { newProfile, openRun } from '@progress/profile';
import { answer, awake, comes, free, lead, lift, onScreen, placesOf, press, tab, tap } from './playing';
import { after, at, dig, EVERY_PAGE, goOn, kept, morningOf, walk } from './saves';

// Whatever goes wrong here now and then is a fault of the game. How slow the machine is makes no difference, as `slip` holds the clock.
test.describe.configure({ retries: 0 });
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

/** Notes when a click came in, when the last press after it did, as the browser dates them, and when the game listened again. */
async function watch(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const times = { closed: 0, pressed: -1, listens: 0 };
    (window as unknown as { times: typeof times }).times = times;
    window.addEventListener('click', () => { if (times.closed === 0) times.closed = performance.now(); }, true);
    for (const kind of ['pointerdown', 'keydown']) window.addEventListener(kind, (event) => { if (times.closed > 0 && !(event as KeyboardEvent).repeat) times.pressed = event.timeStamp; }, true);
    new MutationObserver(() => { if (times.closed > 0 && !document.documentElement.hasAttribute('data-settling')) times.listens = performance.now(); }).observe(document, { subtree: true, attributeFilter: ['data-settling'] });
  });
}
/** Counts from the next click on. */
const mark = (page: Page): Promise<void> => page.evaluate(() => { Object.assign((window as unknown as { times: object }).times, { closed: 0, pressed: -1, listens: 0 }); });
const since = (page: Page): Promise<{ pressed: number; listens: number }> => page.evaluate(() => { const { closed, pressed, listens } = (window as unknown as { times: { closed: number; pressed: number; listens: number } }).times; return { pressed: pressed - closed, listens: listens - closed }; });
/** Counts from the next click on, and holds the clock of the page. From here on time only passes by `pass`, however long the browser takes over a tap. */
async function hold(page: Page): Promise<void> {
  await mark(page);
  // The clock can only be stopped at a time to come. Where that has gone by before the page hears of it, the next try is for a clock that stands.
  await expect(async () => { await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100); }).toPass();
}
const pass = (page: Page, ms: number): Promise<void> => page.clock.runFor(ms);
/**
 * Does `act`, which holds the clock before its first tap, and then lets the clock go on. The taps are the browser's own
 * and find what lies there by then. Only the time between them is made up.
 */
async function slip(page: Page, act: () => Promise<void>): Promise<void> {
  await page.clock.install(); await watch(page);
  await act();
  const { pressed } = await since(page);
  expect(pressed, 'there was a second press, in time to be a slip').toBeGreaterThanOrEqual(0);
  expect(pressed, 'there was a second press, in time to be a slip').toBeLessThan(WINDOW);
  await page.clock.resume();
}
const middle = async (one: Locator): Promise<At> => { const box = await one.boundingBox(); if (box === null) throw new Error('It is not on the screen'); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
/** Until the land has heard of the height that the dock has now. While the clock is held, it is not drawn there yet. */
const fitted = (page: Page): Promise<void> => page.evaluate(() => new Promise((done) => { const dock = document.querySelector('.dock'); if (dock !== null) new ResizeObserver(() => { done(); }).observe(dock); }));
const rest = (page: Page, ms: number): Promise<void> => page.waitForTimeout(ms);

/** To the evening of the first season, with the tab open that is to lie under it. Returns where a card lies over a button there that costs or pays at one tap. */
async function evening(page: Page, name: 'Farm' | 'Bank', card = 0, large = false): Promise<At> {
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
    if (right - left > 8 && bottom - top > 8) return { x: (left + right) / 2, y: (top + bottom) / 2 };
  }
  throw new Error(`The card does not lie over any button of the ${name}`);
}
/** By then a tap has done whatever it does. */
const saved = async (page: Page): Promise<GameState | null> => { await comes(page, 'work'); await rest(page, 300); return openRun(await kept(page)); };

for (const size of SIZES) for (const name of ['Farm', 'Bank'] as const) for (const gap of [0, 120, 400]) {
  // On the tallest screen the cards only reach the buttons of the Bank when the text is larger.
  const large = name === 'Bank' && size.height === 844;
  test(`a card tapped twice does nothing on the ${name}, ${size.width}x${size.height}${large ? ' with larger text' : ''}, ${gap} ms`, async ({ page }) => {
    await page.setViewportSize(size);
    await slip(page, async () => {
      const { x, y } = await evening(page, name, 0, large);
      await hold(page);
      await page.touchscreen.tap(x, y);
      await pass(page, gap);
      await page.touchscreen.tap(x, y);
    });
    expect(await saved(page)).toMatchObject(only(0));
  });
}

test('nor does a mouse, clicked twice or held down until later', async ({ page }) => {
  await slip(page, async () => {
    const { x, y } = await evening(page, 'Farm', 1);
    await hold(page);
    await page.mouse.click(x, y);
    await pass(page, 60);
    await page.mouse.click(x, y);
    await page.mouse.down();
    await pass(page, 2 * WINDOW);
    await page.mouse.up();
  });
  expect(await saved(page)).toMatchObject(only(1));
});

for (const key of ['Enter', 'Space'] as const) test(`nor does ${key}, pressed twice or held down until later`, async ({ page }) => {
  await slip(page, async () => {
    await evening(page, 'Farm');
    await hold(page);
    await page.getByTestId('card-0').focus();
    await page.keyboard.press(key);
    // Whoever goes by keys has to get there first. A screen reader can be as quick as this.
    await page.getByTestId('fence').evaluate((button) => { button.focus(); });
    await page.keyboard.press(key);
    await page.keyboard.down(key);
    for (let i = 0; i < 17; i += 1) { await pass(page, 60); await page.keyboard.down(key); }
    await page.keyboard.up(key);
  });
  expect(await saved(page)).toMatchObject(only(0));
  await expect(page.getByTestId('fence')).toBeFocused();
});

test('the open advice, closed by two taps, spends nothing on what it lay over', async ({ page }) => {
  const run = { ...at('tested'), cash: 10_000 };
  await slip(page, async () => {
    await goOn(page, { ...run, irrigation: false }, EVERY_PAGE);
    await tab(page, 'Farm'); await tap(page, 'advice');
    const water = page.getByTestId('water'), { x, y } = await middle(water);
    await expect(water).toBeEnabled();
    expect(await page.evaluate(([left, top]) => document.elementFromPoint(left, top)?.closest('[data-testid]')?.getAttribute('data-testid'), [x, y] as const)).toBe('advice');
    await hold(page);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  });
  await expect(page.getByTestId('advice')).toHaveAttribute('aria-expanded', 'false');
  await rest(page, 300);
  expect(openRun(await kept(page))).toMatchObject({ irrigation: false, cash: run.cash });
});

test('the land does not take the second tap either', async ({ page }) => {
  let block: At = { x: 0, y: 0 };
  const pressed = page.locator('[data-testid^=block-][aria-pressed=true]');
  await slip(page, async () => {
    await goOn(page, at('tested'));
    [block = block] = await placesOf(page, [9]);
    await tap(page, 'cash');
    await awake(page);
    const close = await middle(page.getByRole('button', { name: 'Close' }));
    await hold(page);
    await page.touchscreen.tap(close.x, close.y);
    await page.touchscreen.tap(block.x, block.y);
  });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await rest(page, 300);
  await expect(pressed).toHaveCount(0);
  await awake(page);
  await page.touchscreen.tap(block.x, block.y);
  await expect(pressed).toHaveCount(1);
});

test('a sheet that follows a sheet does not take the second tap as its answer', async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, at('pigsComing'));
    await hold(page);
    await page.getByTestId('card-0').tap();
    const choice = await middle(page.locator('[data-testid^=choice-]:enabled').first());
    await page.touchscreen.tap(choice.x, choice.y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))?.event?.step).toBe('ask');
});

test('nor does the same sheet, when it goes on to the next question', async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, at('pigs'));
    await answer(page);
    await expect(page.getByTestId('guess-true')).toBeVisible();
    await awake(page); await hold(page);
    await page.getByTestId('guess-true').tap();
    const on = await middle(page.getByTestId('goon'));
    await page.touchscreen.tap(on.x, on.y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))?.event?.step).toBe('guessed');
});

test('nor does the evening, when the season is ended with two taps', async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, plain);
    await hold(page);
    await page.getByTestId('end').tap();
    const card = await middle(page.getByTestId('card-1'));
    await page.touchscreen.tap(card.x, card.y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))?.phase).toBe('evening');
});

test('a morning that is left to the dog does not end the season', async ({ page }) => {
  const run = at('untrained');
  await slip(page, async () => {
    await goOn(page, run);
    await tab(page, 'Kennel');
    const end = await middle(page.getByTestId('end'));
    await tap(page, 'train');
    await expect(page.getByTestId('skip')).toBeEnabled();
    await awake(page); await hold(page);
    await page.getByTestId('skip').tap();
    await page.touchscreen.tap(end.x, end.y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))).toMatchObject({ season: run.season, phase: 'work' });
});

for (const gap of [0, 250, 450]) test(`a job done with two taps does not end the season, ${gap} ms`, async ({ page }) => {
  await page.setViewportSize(SIZES[2]);
  let end: At = { x: 0, y: 0 };
  await slip(page, async () => {
    await goOn(page, plain);
    end = await middle(page.getByTestId('end'));
    await tap(page, 'job-lime'); await tap(page, 'all');
    const done = await page.getByTestId('do').boundingBox(), tabs = await page.locator('.tabs').boundingBox();
    // The tabs are away while blocks are picked, and come back right under the finger.
    expect(tabs).toBeNull();
    if (done === null) throw new Error('The job cannot be done');
    const x = Math.min(end.x, done.x + done.width - 8), y = Math.min(end.y, done.y + done.height - 5);
    await hold(page);
    await page.touchscreen.tap(x, y);
    await pass(page, gap);
    await page.touchscreen.tap(x, y);
  });
  await rest(page, 300);
  const run = openRun(await kept(page));
  expect(run?.blocks.filter(({ doses }) => doses > 0).length).toBeGreaterThan(0);
  expect([run?.season, run?.phase]).toEqual([0, 'work']);
});
test('blocks can be picked as fast as anybody taps', async ({ page }) => {
  await page.setViewportSize(SIZES[2]);
  await slip(page, async () => {
    await goOn(page, plain);
    await tap(page, 'job-lime');
    const places = await placesOf(page, [5, 6, 9, 10]);
    await press(page.getByRole('button', { name: 'Back', exact: true }));
    await awake(page); await hold(page);
    await page.getByTestId('job-lime').tap();
    // Nobody can aim at a block before the land is drawn where it lies now.
    await fitted(page); await pass(page, 100);
    for (const { x, y } of places) await page.touchscreen.tap(x, y);
  });
  await expect(page.locator('[data-testid^=block-][aria-pressed=true]')).toHaveCount(4);
});
test('a second tap finds the block that is drawn under it, also when the land is about to move', async ({ page }) => {
  await page.setViewportSize(SIZES[0]);
  await slip(page, async () => {
    await goOn(page, at('young'));
    await tab(page, 'Ground');
    const [first, second] = await placesOf(page, [0, 10]);
    if (first === undefined || second === undefined) throw new Error('There are no blocks');
    await hold(page);
    await page.touchscreen.tap(first.x, first.y);
    await fitted(page);
    await page.touchscreen.tap(second.x, second.y - second.up * 0.7);
  });
  await expect(page.locator('[data-testid^=block-][aria-pressed=true]')).toHaveAttribute('data-testid', 'block-10');
});

/** Where one tap brings another button under the finger, which costs something too. */
const MOVES = {
  'a part of the loan paid back does not pay the rest': ['Bank', { ...newGame(5), cash: 13_000, loan: 12_000 }, 'Repay $10,000', { loan: 2_000, cash: 3_000 }],
  'the caravan bought back does not pay the loan': ['Bank', { ...newGame(5), cash: 20_000, owed: 9_000 }, /^Buy back the caravan/, { owed: 0, loan: 30_000, cash: 11_000 }],
  'money borrowed is not paid back': ['Bank', { ...newGame(5), cash: 1_500, loan: 9_000 }, /^Borrow/, { loan: 11_000, cash: 3_500 }],
  'Mudge brought home does not start to learn': ['Kennel', newGame(5), /^Bring Mudge home/, { labour: newGame(5).labour, cash: 67_500 }],
  'somebody else brought home does not start to learn either': ['Kennel', newGame(5), /^Bring the piglet home/, { labour: newGame(5).labour, cash: 67_500 }],
} as const satisfies Record<string, readonly ['Bank' | 'Kennel', GameState, string | RegExp, Partial<GameState>]>;
for (const size of [SIZES[0], SIZES[2]]) for (const [name, [where, run, first, left]] of Object.entries(MOVES)) test(`${name}, ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  await slip(page, async () => {
    await goOn(page, run);
    await tab(page, where);
    if (String(first).includes('piglet')) await tap(page, 'who-piglet');
    // Low on the button: with fewer of them the rows move down.
    const box = await page.getByRole('button', { name: first }).boundingBox();
    if (box === null) throw new Error('There is no such button');
    const x = box.x + box.width / 2, y = box.y + box.height - 8;
    await hold(page);
    await page.touchscreen.tap(x, y);
    await pass(page, 120);
    await page.touchscreen.tap(x, y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))).toMatchObject(left);
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'work');
  await expect(page.getByTestId('home')).toHaveCount(0);
});

test('what cannot be undone takes no second tap that comes at once', async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, plain);
    await press(page.getByRole('button', { name: 'Menu' }));
    await press(page.getByRole('button', { name: 'Settings' }));
    const clear = await middle(page.getByRole('button', { name: 'Clear the save' }));
    await awake(page); await hold(page);
    await page.touchscreen.tap(clear.x, clear.y);
    await pass(page, 380);
    await page.touchscreen.tap(clear.x, clear.y);
  });
  await rest(page, 300);
  await expect(page.getByRole('button', { name: /^Forget everything/ })).toBeVisible();
  expect(openRun(await kept(page))).toEqual(plain);
});
test('nor does the Lifeline, which comes only once', async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, at('lifeline'));
    const way = page.getByTestId('way-share');
    await way.scrollIntoViewIfNeeded();
    const { x, y } = await middle(way);
    await hold(page);
    await page.touchscreen.tap(x, y);
    await pass(page, 380);
    await page.touchscreen.tap(x, y);
  });
  await rest(page, 300);
  expect(openRun(await kept(page))?.phase).toBe('lifeline');
});

for (const id of ['skip', 'home'] as const) test(`nor does a morning, which is walked only once: ${id}`, async ({ page }) => {
  await slip(page, async () => {
    await goOn(page, at('hunt'));
    await expect(page.getByTestId('skip')).toBeEnabled();
    const { x, y } = await middle(page.getByTestId(id));
    await hold(page);
    await page.touchscreen.tap(x, y);
    await pass(page, 380);
    await page.touchscreen.tap(x, y);
  });
  await rest(page, 300);
  await expect(page.getByTestId(id)).toHaveClass(/hot/);
  expect(openRun(await kept(page))?.phase).toBe('hunt');
  // Whoever goes on with it has answered.
  const { bottom, width } = await free(page);
  await page.mouse.move(width / 2, bottom - 20); await page.mouse.down(); await page.mouse.up();
  await expect(page.getByTestId(id)).not.toHaveClass(/hot/);
});

// The line that says nothing is saved comes by itself, and the rows of the settings move down under it.
for (const [size, large] of [[SIZES[0], false], [SIZES[2], true]] as const) test(`the line that comes over the settings takes no tap on what it moved, ${size.width}x${size.height}${large ? ' with larger text' : ''}`, async ({ page }) => {
  await page.setViewportSize(size);
  const row = (name: RegExp): Locator => page.getByRole('switch', { name }), patient = row(/^Patient animals/), larger = row(/^Larger text/);
  // By name, as a build with recordings has more of them.
  const states = async (): Promise<Record<string, string | null>> => Object.fromEntries(await page.getByRole('switch').evaluateAll((all) => all.map((one) => [one.querySelector('b')?.textContent ?? '', one.getAttribute('aria-checked')] as const)));
  let was: Record<string, string | null> = {};
  await slip(page, async () => {
    await goOn(page, plain, { settings: { ...newProfile().settings, large } });
    await press(page.getByRole('button', { name: 'Menu' }));
    await press(page.getByRole('button', { name: 'Settings' }));
    await awake(page);
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    was = await states();
    const first = await middle(patient), box = await larger.boundingBox();
    if (box === null) throw new Error('There is no such switch');
    const spot = { x: box.x + box.width / 2, y: box.y + 4 };
    await hold(page);
    await page.touchscreen.tap(first.x, first.y);
    await pass(page, 150);
    await expect(page.getByTestId('unsaved')).toHaveText(/^Nothing is saved/);
    // Or the tap would tell nothing: another row has come to where the finger goes, and it can be pressed.
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[role=switch]')?.querySelector('b')?.textContent, [spot.x, spot.y] as const)).toBe('Patient animals');
    await expect(patient).toBeEnabled();
    await page.touchscreen.tap(spot.x, spot.y);
  });
  await rest(page, 300);
  expect(await states()).toEqual({ ...was, 'Patient animals': 'true' });
  await awake(page);
  const now = await middle(larger);
  await page.touchscreen.tap(now.x, now.y);
  await expect(larger).toHaveAttribute('aria-checked', String(!large));
});

test('a finger put down as soon as a morning starts leads the dog', async ({ page }) => {
  const run = at('untrained'), twin = morningOf(run, { lesson: true });
  await slip(page, async () => {
    await goOn(page, run);
    await tab(page, 'Kennel');
    await hold(page);
    await page.getByTestId('train').tap();
    const { bottom, width } = await free(page);
    await page.mouse.move(width / 2, bottom - 20); await page.mouse.down();
  });
  await expect(page.getByTestId('skip')).toBeEnabled();
  const to = await onScreen(page, walk(twin));
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await expect(page.getByTestId('praise')).toBeVisible({ timeout: 40_000 });
  await page.mouse.up();
});

for (const [size, large] of [[SIZES[0], false], [SIZES[2], true]] as const) {
  const here = `${size.width}x${size.height}${large ? ' with larger text' : ''}`, patient = { settings: { ...newProfile().settings, patient: true, large } }, run = at('mudge');
  /** To a dog that sits and waits. Returns where the button is that praises it. */
  const sits = async (page: Page): Promise<At> => { await page.setViewportSize(size); await goOn(page, run, patient); await lead(page, walk(morningOf(run, { patient: true }))); await awake(page); return middle(page.getByTestId('praise')); };
  const lifted = (page: Page): Promise<string | null> => page.getByRole('meter', { name: 'Lifted' }).getAttribute('aria-valuenow');

  // It takes a second and a half, and whoever sees nothing happen taps again.
  for (const gap of [0, 650]) test(`tapping again to lift does not end the morning, ${here}, ${gap} ms after the lift`, async ({ page }) => {
    await sits(page);
    await tap(page, 'praise');
    await awake(page);
    const it = await middle(page.getByRole('button', { name: 'Lift it for me' }));
    await page.touchscreen.tap(it.x, it.y);
    await expect(page.getByTestId('lift')).toHaveCount(0);
    await rest(page, gap);
    await page.touchscreen.tap(it.x, it.y);
    await rest(page, 300);
    expect(openRun(await kept(page))?.phase).toBe('hunt');
    // The rows are free at once.
    await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
  });
  test(`praising twice does not lift, ${here}`, async ({ page }) => {
    let good: At = { x: 0, y: 0 };
    await slip(page, async () => {
      good = await sits(page);
      await hold(page);
      await page.touchscreen.tap(good.x, good.y);
      await pass(page, 250);
      await page.touchscreen.tap(good.x, good.y);
      const it = await middle(page.getByRole('button', { name: 'Lift it for me' }));
      await page.touchscreen.tap(it.x, it.y);
    });
    await rest(page, 400);
    expect(await lifted(page)).toBe('0');
  });
}
test('a pull right after the praise lifts, and a finger right after the lift leads', async ({ page }) => {
  const run = at('hunt'), twin = morningOf(run);
  await slip(page, async () => {
    await goOn(page, run);
    await lead(page, walk(morningOf(run))); await awake(page);
    await hold(page);
    await page.getByTestId('praise').tap();
    await page.mouse.move(200, 500); await page.mouse.down();
  });
  await page.mouse.move(200, 490);
  await expect.poll(async () => Number(await page.getByRole('meter', { name: 'Lifted' }).getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  await page.mouse.up();
  await lift(page);
  walk(twin); dig(twin);
  await lead(page, walk(twin));
});

test('a tap that is meant works as soon as the half second is over', async ({ page }) => {
  await watch(page);
  const { x, y } = await evening(page, 'Farm');
  await mark(page);
  await page.touchscreen.tap(x, y);
  await expect.poll(async () => (await since(page)).listens, { message: 'the game waited, and listens again' }).toBeGreaterThanOrEqual(WINDOW);
  // By the page's own clock, with room for one that is slow to redraw.
  expect((await since(page)).listens).toBeLessThan(2_000);
  await page.touchscreen.tap(x, y);
  await expect.poll(async () => openRun(await kept(page))?.labour).toBe((only(0).labour ?? 0) - 1);
});

test('a sheet can be scrolled at once', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test drag a finger');
  const finger = await page.context().newCDPSession(page);
  await slip(page, async () => {
    await goOn(page, at('tested'), EVERY_PAGE);
    await hold(page);
    await page.getByRole('button', { name: 'Almanac', exact: true }).tap();
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 500 }] });
    for (let y = 480; y >= 200; y -= 20) await finger.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y }] });
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  });
  await expect.poll(() => page.getByRole('dialog').evaluate((over) => Math.max(...[over, ...over.querySelectorAll('*')].map((one) => one.scrollTop)))).toBeGreaterThan(50);
});

test('a page that is loaded again at once comes back as it was, and listens', async ({ page }) => {
  await watch(page);
  const { x, y } = await evening(page, 'Farm');
  await page.touchscreen.tap(x, y);
  await comes(page, 'work');
  await page.reload();
  await tap(page, 'continue');
  expect(openRun(await kept(page))).toMatchObject(only(0));
  await tab(page, 'Farm'); await tap(page, 'fence');
  await expect.poll(async () => openRun(await kept(page))?.fence).toBe(true);
});
for (const size of [SIZES[0], SIZES[2]]) test(`a double tap on the box by the road brings nobody home, nor does one on the way back pick a card, ${size.width}x${size.height}`, async ({ page }) => {
  const run = at('roadside');
  await page.setViewportSize(size);
  await slip(page, async () => {
    await goOn(page, run);
    const card = page.getByTestId('card-1');
    await card.scrollIntoViewIfNeeded(); await awake(page);
    // Where the button will be, so that the second tap would press it.
    await press(card);
    const go = await middle(page.getByTestId('puppy')), back = await middle(page.getByTestId('cards'));
    await tap(page, 'cards');
    await card.scrollIntoViewIfNeeded(); await awake(page);
    const { x, y } = await middle(card);
    await hold(page);
    await page.touchscreen.tap(x, y);
    await pass(page, 120);
    await page.touchscreen.tap(go.x, go.y);
    await pass(page, WINDOW);
    await expect(page.getByTestId('puppy')).toBeVisible();
    await awake(page); await hold(page);
    await page.touchscreen.tap(back.x, back.y);
    await pass(page, 120);
    await page.touchscreen.tap(back.x, back.y);
  });
  await rest(page, 300);
  await expect(page.getByRole('dialog', { name: 'Evening' })).toBeVisible();
  expect(openRun(await kept(page))).toEqual(run);
});
