/** What a player can change about the game, and that it is still so the next time. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { begin, tab, tap } from './playing';
import { at, goOn, kept, lay } from './saves';

type Name = 'Sound' | 'Patient dogs' | 'Larger text' | 'Less movement';
const flip = (page: Page, name: Name): Locator => page.getByRole('switch', { name: new RegExp(`^${name}`) });
const open = async (page: Page): Promise<void> => { await page.getByRole('button', { name: 'Settings' }).tap(); await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible(); };
const done = async (page: Page): Promise<void> => { await page.getByRole('button', { name: 'Done' }).tap(); };
/** From the title: flips one, and leaves again. */
async function set(page: Page, name: Name, on: boolean): Promise<void> {
  await open(page);
  await flip(page, name).tap();
  await expect(flip(page, name)).toHaveAttribute('aria-checked', String(on));
  await done(page);
}

/** Counts what makes a noise: every context, and every source that is started in one. */
async function listen(page: Page): Promise<() => Promise<{ contexts: number; sources: number }>> {
  await page.addInitScript(() => {
    const heard = { contexts: 0, sources: 0 }, scope = window as unknown as { heard: typeof heard; AudioContext?: typeof AudioContext };
    scope.heard = heard;
    if (scope.AudioContext === undefined) return;
    scope.AudioContext = class extends scope.AudioContext { constructor(options?: AudioContextOptions) { super(options); heard.contexts += 1; } };
    for (const Source of [OscillatorNode, AudioBufferSourceNode]) { const start = Reflect.get(Source.prototype, 'start') as (...args: unknown[]) => void; Reflect.set(Source.prototype, 'start', function (this: AudioNode, ...args: unknown[]) { heard.sources += 1; start.apply(this, args); }); }
  });
  return () => page.evaluate(() => (window as unknown as { heard: { contexts: number; sources: number } }).heard);
}

test('with the sound on, a tap is heard', async ({ page }) => {
  const heard = await listen(page);
  await page.goto('./');
  test.skip(!await page.evaluate(() => 'AudioContext' in window), 'This build of the browser has no Web Audio');
  await open(page);
  await done(page);
  expect((await heard()).contexts).toBe(1);
});

test('with the sound off nothing is, also after a reload', async ({ page }) => {
  const heard = await listen(page);
  await lay(page, null);
  await page.goto('./');
  await set(page, 'Sound', false);
  const before = await heard(), busy = async (): Promise<void> => { await tap(page, 'job-lime'); await tap(page, 'all'); await tap(page, 'do'); await tab(page, 'Bank'); await tap(page, 'end'); await tap(page, 'card-0'); };
  await tap(page, 'start'); await tap(page, 'letter');
  await busy();
  // The tap that turned it off may still have been heard.
  expect(await heard()).toEqual(before);
  await page.reload();
  await tap(page, 'continue');
  await tab(page, 'Farm'); await tab(page, 'Bank');
  expect(await heard()).toEqual({ contexts: 0, sources: 0 });
  await page.getByRole('button', { name: 'Menu' }).tap();
  await open(page);
  await expect(flip(page, 'Sound')).toHaveAttribute('aria-checked', 'false');
});

test('larger text is larger on every screen, and after a reload', async ({ page }) => {
  const size = (of: Locator): Promise<number> => of.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  await goOn(page, at('young'));
  const advice = page.getByTestId('advice').locator('b'), end = page.getByTestId('end').locator('b'), was = [await size(advice), await size(end)] as const;
  await page.getByRole('button', { name: 'Menu' }).tap();
  const title = await size(page.getByTestId('continue'));
  await set(page, 'Larger text', true);
  expect(await size(page.getByTestId('continue'))).toBeGreaterThan(title * 1.1);
  await page.reload();
  await tap(page, 'continue');
  expect(await size(advice)).toBeGreaterThan(was[0] * 1.1);
  expect(await size(end)).toBeGreaterThan(was[1] * 1.1);
});

/** Whether anything that is drawn by the page moves: a sheet that comes up, or a face that talks. */
async function moves(page: Page): Promise<{ readonly sheet: boolean; readonly face: boolean }> {
  const sheet = await page.getByRole('dialog').locator('h2').evaluate((heading) => { for (let at: Element | null = heading; at !== null; at = at.parentElement) if (getComputedStyle(at).animationName !== 'none') return true; return false; });
  // A face talks as soon as it is there, and shows another picture within a word.
  const face = await page.getByRole('dialog').evaluate(async (dialog) => {
    const shown = (): string => [...dialog.querySelectorAll('img')].filter((img) => getComputedStyle(img).visibility === 'visible').map(({ src }) => src).join(), first = shown();
    for (let frame = 0, until = performance.now() + 4_500; performance.now() < until || frame < 40; frame += 1) { await new Promise(requestAnimationFrame); if (shown() !== first) return true; }
    return false;
  });
  return { sheet, face };
}
test('sheets come up and faces talk', async ({ page }) => {
  await goOn(page, at('pigs'));
  expect(await moves(page)).toEqual({ sheet: true, face: true });
});
test('less movement keeps them still, also after a reload', async ({ page }) => {
  await lay(page, at('pigs'));
  await page.goto('./');
  await set(page, 'Less movement', true);
  await page.reload();
  await tap(page, 'continue');
  expect(await moves(page)).toEqual({ sheet: false, face: false });
});
test('a phone that asks for less movement gets it without being told twice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await goOn(page, at('pigs'));
  expect(await moves(page)).toEqual({ sheet: false, face: false });
  await page.reload();
  await open(page);
  await expect(flip(page, 'Less movement')).toHaveAttribute('aria-checked', 'true');
  expect((await kept(page)).settings.calm).toBe(false);
  // Changed its mind while the game is open.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(flip(page, 'Less movement')).toHaveAttribute('aria-checked', 'false');
});

test('patient dogs are asked for once, and stay patient', async ({ page }) => {
  await lay(page, at('hunt'));
  await page.goto('./');
  await set(page, 'Patient dogs', true);
  await page.reload();
  await open(page);
  await expect(flip(page, 'Patient dogs')).toHaveAttribute('aria-checked', 'true');
  await done(page);
  expect((await kept(page)).settings).toEqual({ sound: true, patient: true, large: false, calm: false });
});

test('clearing the save asks first, and then forgets everything', async ({ page }) => {
  await begin(page);
  await page.getByRole('button', { name: 'Menu' }).tap();
  await open(page);
  await page.getByRole('button', { name: 'Clear the save' }).tap();
  const sure = page.getByRole('button', { name: /^Forget everything/ });
  await expect(sure).toBeVisible();
  expect((await kept(page)).run).not.toBeNull();
  await expect(async () => { await sure.tap({ timeout: 1_000 }); await expect(sure).toHaveCount(0, { timeout: 500 }); }).toPass();
  await expect(page.getByTestId('start')).toContainText('Open the gate');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  expect((await kept(page)).run).toBeNull();
});
