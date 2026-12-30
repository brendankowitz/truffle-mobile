/** The evening on the island, in a build that was asked for it. The game that is published has no way there: see `src/app/apart.ts`. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { answerOf, dig, fieldOf, goOn, lift, newEvening, seen, type Evening } from '@game/island';
import { newProfile, type Profile } from '@progress/profile';
import { awake, placesOf, press, tap, tapBlock } from './playing';
import { KEY } from './saves';

const FREE = Array.from({ length: 20 }, (_, at) => at), SEED = 5;
const TYPES: Readonly<Record<string, string>> = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const test = base.extend<object, { tried: string }>({
  // Built once for each worker, in a folder of its own.
  // eslint-disable-next-line no-empty-pattern -- Playwright asks for the braces.
  tried: [async ({}, give) => { const dir = mkdtempSync(join(tmpdir(), 'trufflewick-')); execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'silent'], { env: { ...process.env, ISLAND: 'yes', NODE_ENV: 'production' } }); await give(dir); rmSync(dir, { recursive: true }); }, { scope: 'worker', timeout: 120_000 }],
});
test.setTimeout(150_000);

const kept = async (page: Page): Promise<Profile> => JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? '', KEY)) as Profile;
const evening = async (page: Page): Promise<Evening> => { const now = (await kept(page)).island.evening; if (now === null) throw new Error('No evening'); return now; };
const holes = (now: Evening): readonly number[] => seen(now).holes.map(({ at }) => at);
/** Where a truffle still lies, by playing the field to its end. */
const lies = (from: Evening): readonly number[] => { let now = from; while (!seen(now).over) now = seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => !holes(now).includes(at)) ?? 0); return (answerOf(now) ?? []).map(({ at }) => at).filter((at) => !holes(from).includes(at)); };
async function open(page: Page, dir: string, large: boolean, begun = newEvening(SEED)): Promise<void> {
  await page.route((url) => url.port === '4173', async (route) => { const name = new URL(route.request().url()).pathname.slice(1) || 'index.html'; try { await route.fulfill({ body: readFileSync(join(dir, name)), contentType: TYPES[name.split('.').at(-1) ?? ''] ?? 'application/octet-stream' }); } catch { await route.fulfill({ status: 404 }); } });
  const fresh = newProfile(), text = JSON.stringify({ ...fresh, settings: { ...fresh.settings, large, sound: false }, island: { evening: begun, best: 0, evenings: 0 } } satisfies Profile);
  await page.addInitScript(([key, save]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, save); }, [KEY, text] as const); await page.goto('/');
}
/** Taps the way there. Where nothing comes of it, says what the button says and what the page has written down. */
const setOut = async (page: Page, told: readonly string[] = []): Promise<void> => {
  const gate = page.getByTestId('evening'); await expect(gate).toBeEnabled({ timeout: 60_000 }); await tap(page, 'evening');
  try { await expect(page.getByTestId('arrive')).toBeVisible(); } catch (error) { const now = await gate.evaluateAll((all) => all.map((one) => `“${one.textContent}”, ${one.matches(':disabled') ? 'disabled' : one.getAttribute('aria-disabled') === 'true' ? 'on its way' : 'to be tapped'}`)); throw new Error(`The evening did not open. Its button: ${now.join() || 'none'}. The page: ${told.join('\n') || 'nothing'}`, { cause: error }); }
};
const arrive = async (page: Page): Promise<void> => { await setOut(page); await tap(page, 'arrive'); };
const patch = async (page: Page, at: number): Promise<void> => { await tapBlock(page, at, 'patch'); await expect(page.getByTestId(`patch-${String(at)}`)).toHaveAttribute('aria-pressed', 'true'); };

for (const [width, height, large] of [[320, 568, true], [390, 844, false]] as const) test(`is played with a thumb on ${String(width)} × ${String(height)}, and goes on after the page was closed`, async ({ page, tried }) => {
  await page.setViewportSize({ width, height }); await open(page, tried, large); await arrive(page); await expect(page.getByRole('dialog')).toContainText('A bare ring means'); await tap(page, 'read');
  await expect(page.getByTestId('told')).toBeVisible(); await awake(page);
  // The title of the bar keeps to one line, also with large text, so that the land has the room.
  expect(await page.locator('.head .when b').evaluate((one) => one.getClientRects().length + Number(one.clientHeight > parseFloat(getComputedStyle(one).fontSize) * 1.6))).toBe(1);
  // Nothing of the panels is wider than the phone, and each button is large enough for a thumb.
  expect(await page.evaluate(() => [...document.querySelectorAll('.head, .dock, .dock *, .head *')].filter((one) => { const { left, right } = one.getBoundingClientRect(); return right > innerWidth + 1 || left < -1; }).length)).toBe(0);
  for (const button of await page.locator('.head button, .dock button').all()) { const box = await button.boundingBox(); expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44); }
  // A finger gets at every patch, between the bar and the panel.
  const head = await page.locator('.head').boundingBox(), low = await page.locator('.dock').boundingBox(); for (const { x, y, up } of await placesOf(page, FREE, 'patch')) { expect(y - up * 0.5).toBeGreaterThan((head?.y ?? 0) + (head?.height ?? 0)); expect(y + up * 0.5).toBeLessThan(low?.y ?? 0); expect(Math.min(x, width - x)).toBeGreaterThan(5); expect(up).toBeGreaterThan(17); }
  const first = await evening(page), found = lies(first)[0] ?? 0, bare = FREE.find((at) => !lies(first).includes(at)) ?? 0;
  await patch(page, bare); await expect(page.getByTestId('told')).toContainText('patch.'); expect((await page.locator('.dock').boundingBox())?.height).toBe(low?.height);
  await tap(page, 'dig'); await expect(page.getByTestId('told')).toContainText('Ferris looks up');
  // Closed while he looks: his dig is kept already, and he digs no other.
  const was = await evening(page); expect(was.digs).toEqual([[{ at: bare, torn: false }]]); await page.reload(); await arrive(page); await expect(page.getByTestId('dig')).toBeVisible(); expect(await evening(page)).toEqual(was); await expect(page.locator('[data-testid^=patch-]', { hasText: 'Ferris' })).toHaveCount(1);
  // A truffle, drawn up with a finger.
  const next = holes(was).includes(found) ? lies(was)[0] ?? 0 : found; await patch(page, next); await tap(page, 'dig'); const pit = page.getByTestId('lift'); await expect(pit).toBeVisible(); await awake(page);
  const x = width / 2, from = height - 40; await page.mouse.move(x, from); await page.mouse.down(); for (let up = 0; up < 330 && await pit.count() > 0; up += 6) { await page.mouse.move(x, from - up); await page.waitForTimeout(30); } await page.mouse.up(); await expect(pit).toHaveCount(0);
  await expect(page.getByTestId('yours')).toHaveText('1'); expect((await evening(page)).digs[0]?.at(-1)?.at).toBe(next);
});
test('says so when its piece of the program does not come, and opens once that can be had', async ({ page, tried }) => {
  const told: string[] = []; page.on('console', (one) => { told.push(`${one.type()}: ${one.text()}`); }); page.on('pageerror', ({ message }) => { told.push(`error: ${message}`); }); page.on('load', () => { told.push('loaded'); }); page.on('request', (one) => { if (/island|Island/.test(one.url())) told.push(`asked: ${one.url()}`); }); page.on('requestfailed', (one) => { told.push(`failed: ${one.url()}`); }); page.on('response', (one) => { if (/island|Island/.test(one.url())) told.push(`answered: ${String(one.status())} ${one.url()}`); });
  let down = true; await open(page, tried, false); await page.route(/assets\/island-.*\.js/, async (route) => { if (down) await route.abort(); else await route.fallback(); });
  await tap(page, 'evening'); await expect(page.getByTestId('evening')).toContainText('Try again'); await expect(page.getByTestId('evening')).toContainText('did not come'); await expect(page.getByTestId('start')).toBeVisible();
  // Trying again begins the page anew, as not every browser would ask for that piece a second time before. Only this tap can load the page.
  down = false; const anew = page.waitForEvent('load'); await tap(page, 'evening'); await anew; await expect(page.getByTestId('evening')).toHaveText('An evening away', { timeout: 60_000 }); await setOut(page, told);
});
for (const [field, large] of [[0, false], [0, true], [2, false], [2, true]] as const) test(`keeps a line of the bar free for the word that nothing is saved, ${field === 0 ? 'without' : 'with'} the puffins${large ? ', with large text' : ''}`, async ({ page, tried }) => {
  let now = newEvening(SEED); while (fieldOf(now) < field) now = seen(now).over ? goOn(now) : seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => !holes(now).includes(at)) ?? 0);
  await open(page, tried, large, now); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await arrive(page); await tap(page, 'read');
  await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved'); await expect(page.getByTestId('look')).toHaveCount(field === 0 ? 0 : 1);
  for (const [width, height] of [[320, 568], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    // It lies in the bar, and on none of the words, faces and buttons there.
    await expect.poll(() => page.evaluate(() => { const at = document.querySelector('.unsaved')?.getBoundingClientRect(), bar = document.querySelector('.head')?.getBoundingClientRect(); if (at === undefined || bar === undefined) return ['nothing']; const under = [...document.querySelectorAll('.head :is(b, small, button, .look, .face)')].filter((one) => { const { width, left, right, top, bottom } = one.getBoundingClientRect(); return width > 1 && bottom > at.top + 0.5 && top < at.bottom - 0.5 && right > at.left && left < at.right; }).map((one) => one.textContent); return at.bottom > bar.bottom || at.top < bar.top ? [...under, 'outside'] : under; }), { message: String(width) }).toEqual([]);
    // The land has made way, and a finger still gets at every patch.
    await expect.poll(async () => { const low = await page.locator('.dock').boundingBox(), head = await page.locator('.head').boundingBox(); return (await placesOf(page, FREE, 'patch')).every(({ x, y, up }) => y - up * 0.5 > (head?.y ?? 0) + (head?.height ?? 0) && y + up * 0.5 < (low?.y ?? 0) && Math.min(x, width - x) > 5); }).toBe(true);
  }
});
test('needs no more of the program once its first page is up, and brings its pictures at another try', async ({ page, tried }) => {
  await open(page, tried, false); await setOut(page);
  let down = true; const asked: string[] = []; await page.route(/assets\/.*\.(?:js|css|webp)$/, async (route) => { asked.push(route.request().url()); if (down) await route.abort(); else await route.fallback(); });
  await tap(page, 'arrive'); await expect(page.getByRole('alert').filter({ hasText: 'pictures of the island' })).toBeVisible(); down = false; await tap(page, 'arrive'); await expect(page.getByTestId('read')).toBeVisible(); expect(asked.filter((one) => !one.endsWith('.webp'))).toEqual([]);
});
test('is played to its end with keys alone, and shows its best', async ({ page, tried }) => {
  await open(page, tried, false); await arrive(page); await press(page.getByTestId('read'));
  for (let field = 0; field < 3; field += 1) {
    if (field > 0) { await awake(page); await page.getByTestId('read').focus(); await page.keyboard.press('Enter'); }
    while (await page.getByTestId('next').count() === 0) {
      await awake(page); const at = lies(await evening(page))[0] ?? 0; await page.getByTestId(`patch-${String(at)}`).focus(); await page.keyboard.press('Enter'); await page.getByTestId('dig').focus(); await page.keyboard.press('Enter');
      await expect(page.getByTestId('lift')).toBeVisible(); await awake(page); await page.getByText('Lift it for me').focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('lift')).toHaveCount(0); await awake(page);
      if (await page.getByTestId('next').count() === 0) { await expect(page.getByTestId('dig')).toBeFocused(); await expect(page.getByTestId('dig')).toHaveText('Dig here'); }
    }
    await awake(page); await page.getByTestId('next').focus(); await page.keyboard.press('Enter');
  }
  const { island } = await kept(page); expect(island).toMatchObject({ evening: null, evenings: 1 }); expect(island.best).toBeGreaterThan(5);
  await expect(page.getByRole('dialog')).toContainText('Your evening'); await expect(page.getByRole('dialog')).toContainText(`Your best: ${String(island.best)} of 9`);
});
test('has a name on both baskets for whoever has them read out, on a narrow phone and a wide one', async ({ page, tried }) => {
  await open(page, tried, false); await arrive(page); await tap(page, 'read');
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 700 }); await expect(page.getByRole('group', { name: 'Baskets' })).toMatchAriaSnapshot('- group "Baskets": You 0 Ferris 0'); }
});
test('keeps the title of a field off the baskets with large text on a narrow phone, in every field, also once that is done', async ({ page, tried }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await open(page, tried, true); await arrive(page);
  /** How far the ink of the title and the line below it ends before the baskets, at the narrowest of these widths. */
  const room = async (): Promise<number> => { const gaps: number[] = []; for (const width of [390, 375, 360, 320]) { await page.setViewportSize({ width, height: 568 }); gaps.push(await page.evaluate(() => { const ink = document.createRange(); ink.selectNodeContents(document.querySelector('.head .when') as Element); return (document.querySelector('.head .baskets')?.getBoundingClientRect().left ?? 0) - Math.max(...[...ink.getClientRects()].map(({ right }) => right)); })); } return Math.min(...gaps); };
  for (let field = 1; field <= 3; field += 1) {
    await tap(page, 'read'); await expect(page.locator('.head .when b')).toHaveText(`Field ${String(field)} of 3`); await awake(page); expect(await room(), `field ${String(field)}`).toBeGreaterThan(3);
    while (await page.getByTestId('next').count() === 0) { const now = await evening(page), at = FREE.find((one) => !holes(now).includes(one) && !lies(now).includes(one)) ?? 0; await page.getByTestId(`patch-${String(at)}`).focus(); await page.keyboard.press('Enter'); await tap(page, 'dig'); await tap(page, 'dig'); }
    await expect(page.locator('.head .when small')).toHaveText('This field is done'); expect(await room(), `field ${String(field)}, done`).toBeGreaterThan(3); await tap(page, 'next');
  }
});
