/** What a player can change about the game, and that it is still so the next time. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { newProfile, openRun } from '@progress/profile';
import { awake, begin, free, press, tab, tap } from './playing';
import { at, goOn, kept, lay, type Moment } from './saves';

type Name = 'Sound' | 'Patient animals' | 'Larger text' | 'Less movement';
const flip = (page: Page, name: Name): Locator => page.getByRole('switch', { name: new RegExp(`^${name}`) });
const open = async (page: Page): Promise<void> => { await press(page.getByRole('button', { name: 'Settings' })); await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible(); };
const done = async (page: Page): Promise<void> => { await press(page.getByRole('button', { name: 'Done' })); };
/** From the title: flips one, and leaves again. */
async function set(page: Page, name: Name, on: boolean): Promise<void> {
  await open(page);
  await press(flip(page, name));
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
  await begin(page);
  expect((await heard()).contexts).toBe(1);
  // A context needs a moment to wake, and what is tapped before that is not heard.
  await expect(async () => { await tab(page, 'Farm'); await tab(page, 'Bank'); expect((await heard()).sources).toBeGreaterThan(0); }).toPass();
  // On a busy machine the clock of the sound may stand still from one tap to the next, and the second is then taken for the same one and not heard. So it is tapped until one is.
  const { sources } = await heard();
  await expect(async () => { await tab(page, 'Farm'); await tab(page, 'Ground'); expect((await heard()).sources).toBeGreaterThan(sources); }).toPass();
});

for (const key of ['Enter', 'Space'] as const) test(`with the sound on, ${key} is heard`, async ({ page }) => {
  const heard = await listen(page);
  await page.goto('./');
  test.skip(!await page.evaluate(() => 'AudioContext' in window), 'This build of the browser has no Web Audio');
  await page.getByTestId('start').focus();
  await page.keyboard.press(key);
  await page.getByTestId('letter').focus(); await awake(page);
  await page.keyboard.press(key);
  await page.getByRole('navigation').getByRole('button', { name: 'Farm' }).focus();
  await expect(async () => { await page.keyboard.press(key); expect((await heard()).sources).toBeGreaterThan(0); }).toPass();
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
  await press(page.getByRole('button', { name: 'Menu' }));
  await open(page);
  await expect(flip(page, 'Sound')).toHaveAttribute('aria-checked', 'false');
});

test('larger text is larger on every screen, and after a reload', async ({ page }) => {
  const size = (of: Locator): Promise<number> => of.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  await goOn(page, at('young'));
  const advice = page.getByTestId('advice').locator('b'), end = page.getByTestId('end').locator('b'), was = [await size(advice), await size(end)] as const;
  await press(page.getByRole('button', { name: 'Menu' }));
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
  await expect(flip(page, 'Less movement')).toBeDisabled();
  expect((await kept(page)).settings.calm).toBe(false);
  // Changed its mind while the game is open.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(flip(page, 'Less movement')).toHaveAttribute('aria-checked', 'false');
});

/** The picture between the head and the dock, as it is just now. */
async function picture(page: Page): Promise<string> { const { top, bottom, width } = await free(page); return (await page.screenshot({ clip: { x: 0, y: top, width, height: bottom - top } })).toString('base64'); }
/** Whether the picture never changes, once it has settled. A season's sky takes a moment to fade in. */
async function still(page: Page): Promise<boolean> {
  let last = await picture(page);
  const same = async (times: number): Promise<boolean> => { for (let i = 0; i < times; i += 1) { await page.evaluate(async () => { for (let frame = 0; frame < 6; frame += 1) await new Promise(requestAnimationFrame); }); const now = await picture(page), held = now === last; last = now; if (!held) return false; } return true; };
  for (let tries = 0; tries < 8; tries += 1) if (await same(6)) return true;
  return false;
}
const PICTURES: readonly (readonly [string, Moment])[] = [['the orchard', 'winter'], ['a morning', 'hunt']];
for (const [name, moment] of PICTURES) {
  const open = async (page: Page, calm: boolean): Promise<void> => { await goOn(page, at(moment), { settings: { ...newProfile().settings, calm } }); if (moment === 'hunt') await expect(page.getByTestId('skip')).toBeEnabled(); };
  test(`${name} is never quite still`, async ({ page }) => { await open(page, false); expect(await still(page)).toBe(false); });
  test(`${name} keeps still with less movement`, async ({ page }) => { await open(page, true); expect(await still(page)).toBe(true); });
  test(`${name} keeps still when the phone asks for it`, async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, false); expect(await still(page)).toBe(true); });
}

test('patient animals are asked for once, and stay patient', async ({ page }) => {
  await lay(page, at('hunt'));
  await page.goto('./');
  await set(page, 'Patient animals', true);
  await page.reload();
  await open(page);
  await expect(flip(page, 'Patient animals')).toHaveAttribute('aria-checked', 'true');
  await done(page);
  expect((await kept(page)).settings).toEqual({ ...newProfile().settings, patient: true });
});

test('clearing the save asks first, and then forgets everything', async ({ page }) => {
  await begin(page);
  await press(page.getByRole('button', { name: 'Menu' }));
  await open(page);
  await press(page.getByRole('button', { name: 'Clear the save' }));
  const sure = page.getByRole('button', { name: /^Forget everything/ });
  await expect(sure).toBeVisible();
  expect(openRun(await kept(page))).not.toBeNull();
  // A tap that came too early is not taken, and one that was may not show at once.
  await expect(async () => { if (await sure.count() > 0) await sure.tap({ timeout: 1_000 }); await expect(sure).toHaveCount(0, { timeout: 500 }); }).toPass();
  await expect(page.getByTestId('start')).toContainText('Open the gate');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  expect(openRun(await kept(page))).toBeNull();
});
