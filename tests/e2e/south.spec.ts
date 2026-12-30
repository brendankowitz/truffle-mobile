/** The fourth orchard as `ORCHARDS=all` makes it, from a build of its own: what has to be seen at one glance, on the smallest screen with large text too, and by keys alone. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { build } from 'vite';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply, canHunt } from '@game/step';
import { newProfile, withRun, type Profile } from '@progress/profile';
import { awake, tap } from './playing';
import { KEY } from './saves';

const TYPES: Readonly<Record<string, string>> = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const test = base.extend<object, { all: string }>({
  // Built once for each worker, in a folder of its own.
  // eslint-disable-next-line no-empty-pattern -- Playwright asks for the braces.
  all: [async ({}, use, info) => {
    const dir = join(info.project.outputDir, `all-${info.workerIndex}`), kept = process.env['ORCHARDS']; process.env['ORCHARDS'] = 'all';
    try { await build({ mode: 'production', logLevel: 'silent', build: { outDir: dir, emptyOutDir: true } }); } finally { if (kept === undefined) delete process.env['ORCHARDS']; else process.env['ORCHARDS'] = kept; }
    await use(dir);
  }, { scope: 'worker', timeout: 180_000 }],
});

/** The first orchard that comes to that, where nobody does more than go on and dig. */
function reach(wanted: (state: GameState) => boolean): GameState {
  for (let seed = 1; seed < 300; seed += 1) {
    const state = newGame(seed, undefined, 'manjimup');
    for (let i = 0; i < 900 && state.phase !== 'over'; i += 1) {
      if (wanted(state)) return state;
      switch (state.phase) {
        case 'event': if (state.event?.step === 'ask') for (const choice of [1, 0, 2]) apply(state, { type: 'answer', choice }); else apply(state, state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); break;
        case 'hunt': apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1.1 } }); break;
        case 'box': apply(state, { type: 'fly', now: false }); break;
        case 'evening': apply(state, { type: 'card', pick: 0 }); break;
        case 'lifeline': apply(state, { type: 'lifeline', way: 'coop' }); break;
        case 'won': apply(state, { type: 'stay' }); break;
        default: {
          if (state.season % 4 === 2) apply(state, { type: 'sign', kg: 5 });
          const block = state.blocks.find((one) => canHunt(state, one))?.id, { labour } = state;
          if (block !== undefined) apply(state, { type: 'harvest', way: state.cash > 5_000 ? 'hire' : 'rake', block });
          if (state.labour === labour) apply(state, { type: 'end' });
        }
      }
    }
  }
  throw new Error('No orchard comes to that any more');
}
async function open(page: Page, dir: string, run: GameState, large: boolean): Promise<void> {
  await page.route((url) => url.port === '4173', async (route) => { const name = new URL(route.request().url()).pathname.slice(1) || 'index.html'; try { await route.fulfill({ body: readFileSync(join(dir, name)), contentType: TYPES[name.split('.').at(-1) ?? ''] ?? 'application/octet-stream' }); } catch { await route.fulfill({ status: 404 }); } });
  const fresh = newProfile(), text = JSON.stringify({ ...withRun({ ...fresh, place: 'manjimup' }, run), orchards: 1, settings: { ...fresh.settings, large, sound: false, calm: true } } satisfies Profile);
  await page.addInitScript(([key, save]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, save); }, [KEY, text] as const);
  await page.goto('/'); await tap(page, 'continue'); await awake(page);
}
const saved = async (page: Page): Promise<GameState> => (JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? '', KEY)) as Profile).runs.manjimup as GameState;
/** A question with all that it can have to say: the promise, the sums at their longest, and either how it works or what a week has cost. */
function fullest(first: boolean): GameState {
  const run = reach((s) => s.phase === 'box' && s.box !== null && (first ? s.box.winters.every(({ lost }) => lost === 0) : s.box.was > 0)), { box } = run;
  if (box !== null) { Object.assign(box, first ? { kg: 0.94, rate: 0.81 } : { kg: 10.94, was: 11.76, rate: 1.19 }); run.signed = 20; }
  return run;
}

for (const [width, height, large] of [[390, 844, false], [360, 640, true], [320, 568, true]] as const) test.describe(`at ${width}x${height}${large ? ' with large text' : ''}`, () => {
  test.use({ viewport: { width, height } });
  for (const first of [true, false]) test(`asks about the box without a need to scroll, ${first ? 'the first time' : 'after a week'}`, async ({ page, all }) => {
    await open(page, all, fullest(first), large); const over = page.locator('.over'); await expect(over).toBeVisible();
    expect(await over.evaluate((one) => one.scrollHeight - one.clientHeight)).toBeLessThanOrEqual(0); await expect(over).toContainText('restaurant');
    for (const id of ['send', 'fill']) { const at = await page.getByTestId(id).boundingBox(); expect(at?.height).toBeGreaterThanOrEqual(44); expect((at?.y ?? height) + (at?.height ?? 0)).toBeLessThanOrEqual(height); expect(await page.getByTestId(id).evaluate((one) => one.scrollWidth - one.clientWidth), id).toBeLessThanOrEqual(0); }
    // Nothing of the text lies under the picture.
    const box = await page.locator('.sheet .box').boundingBox(); for (const line of await page.locator('.sheet > p, .sheet > h2').all()) { const text = await line.evaluate((one) => { const range = document.createRange(); range.selectNodeContents(one); return [...range.getClientRects()].map(({ right, bottom, top }) => ({ right, bottom, top })); }); if (box !== null) for (const { right, bottom, top } of text) expect(right <= box.x + 1 || top >= box.y + box.height - 1 || bottom <= box.y).toBe(true); }
  });
  test('has the button of the strip in sight before any money goes out', async ({ page, all }) => {
    await open(page, all, reach((s) => s.phase === 'work' && s.danger?.outlook === 1 && s.season % 4 === 0 && s.cash > 1_000), large); await tap(page, 'job-strip');
    const strip = page.getByTestId('strip'), at = await strip.boundingBox(), tabs = await page.locator('.tabs').boundingBox(); expect((at?.y ?? height) + (at?.height ?? 0)).toBeLessThanOrEqual(tabs?.y ?? height); await tap(page, 'strip'); await expect.poll(async () => (await saved(page)).danger?.ready).toBe(true);
  });
});
test('is played by keys alone: the box is read out first, and the choice is one step away', async ({ page, all }) => {
  await open(page, all, fullest(false), false); await expect(page.getByRole('heading', { name: 'The box' })).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByTestId('send')).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('fill')).toBeFocused(); await page.waitForTimeout(600); await page.keyboard.press('Enter');
  await expect(page.locator('.over')).toHaveCount(0); expect((await saved(page)).phase).toBe('work'); expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});
test('has the strip mown by keys alone: into its card, out of it again, and on in the panel once the tile is off', async ({ page, all }) => {
  await open(page, all, reach((s) => s.phase === 'work' && s.danger?.outlook === 1 && s.season % 4 === 0 && s.cash > 1_000), false); const tile = page.getByTestId('job-strip'), card = page.locator('.strips'), back = card.getByRole('button', { name: 'Back' });
  for (const key of ['Enter', 'Escape']) { await tile.focus(); await page.keyboard.press('Enter'); await expect(back).toBeFocused(); await awake(page); await page.keyboard.press(key); await expect(card).toHaveCount(0); await expect(tile).toBeFocused(); await awake(page); }
  await page.keyboard.press('Enter'); await expect(back).toBeFocused(); await page.keyboard.press('Tab'); await expect(page.getByTestId('strip')).toBeFocused(); await awake(page); await page.keyboard.press('Enter');
  await expect(card).toHaveCount(0); await expect(tile).toBeDisabled(); await expect(page.locator('.panel')).toBeFocused(); expect((await saved(page)).danger?.ready).toBe(true);
});
test('has an animal of the place come by, painted, with the land of that place behind it', async ({ page, all }) => {
  const run = reach((s) => s.phase === 'work' && s.wild.visit?.kind === 'wren'); await open(page, all, run, false); await tap(page, 'visitor'); await expect(page.locator('.over')).toContainText('fairy-wren'); await tap(page, 'aim');
  const drawn = page.locator('.view img.wild'); await expect(drawn).toBeVisible(); expect(await drawn.evaluate((one) => (one as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  expect(await page.locator('.view').evaluate((one) => (one as HTMLElement).style.getPropertyValue('--behind'))).toMatch(/wild-back-manjimup/);
});
