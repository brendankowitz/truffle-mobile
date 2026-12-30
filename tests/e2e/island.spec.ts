/** The evening on the island, from its card in the row of the gates to its end. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { answerOf, dig, fieldOf, goOn, ISLAND, lift, newEvening, seen, type Evening } from '@game/island';
import { newGame } from '@game/newGame';
import { newProfile, withRun, type Profile } from '@progress/profile';
import { awake, placesOf, press, tap, tapBlock, toIsland } from './playing';
import { KEY } from './saves';
import { listen, serve } from './server';

const FREE = Array.from({ length: 20 }, (_, at) => at), SEED = 5;
test.setTimeout(150_000);

const kept = async (page: Page): Promise<Profile> => JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? '', KEY)) as Profile;
const evening = async (page: Page): Promise<Evening> => { const now = (await kept(page)).island.evening; if (now === null) throw new Error('No evening'); return now; };
const holes = (now: Evening): readonly number[] => seen(now).holes.map(({ at }) => at);
/** Where a truffle still lies, by playing the field to its end. */
const lies = (from: Evening): readonly number[] => { let now = from; while (!seen(now).over) now = seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => !holes(now).includes(at)) ?? 0); return (answerOf(now) ?? []).map(({ at }) => at).filter((at) => !holes(from).includes(at)); };
/** An evening of which only the button that ends it is still to come. */
const last = (): Evening => { let now = newEvening(SEED); for (let field = 1; field <= ISLAND.fields; field += 1) { while (!seen(now).over) now = seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => !holes(now).includes(at)) ?? 0); if (field < ISLAND.fields) now = goOn(now); } return now; };
/** What opens the island: a win in North Canterbury, for which the other two were won. */
const WON = { bestKg: 31, wins: 1 }, FEATS = { gisborne: WON, plenty: WON, canterbury: WON };
async function open(page: Page, large: boolean, more: Partial<Profile> = {}, from = './'): Promise<void> {
  const fresh = newProfile(), text = JSON.stringify({ ...fresh, settings: { ...fresh.settings, large, sound: false }, feats: FEATS, island: { evening: newEvening(SEED), best: 0, evenings: 0 }, ...more } satisfies Profile);
  await page.addInitScript(([key, save]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, save); }, [KEY, text] as const); await page.goto(from); await toIsland(page);
}
/** Taps the way there. Where nothing comes of it, says what the button says and what the page has written down. */
const setOut = async (page: Page, told: readonly string[] = []): Promise<void> => {
  const gate = page.getByTestId('start'); await expect(gate).toBeEnabled({ timeout: 60_000 }); await tap(page, 'start');
  try { await expect(page.getByTestId('arrive')).toBeVisible(); } catch (error) { const now = await gate.evaluateAll((all) => all.map((one) => `“${one.textContent}”, ${one.matches(':disabled') ? 'disabled' : one.getAttribute('aria-disabled') === 'true' ? 'on its way' : 'to be tapped'}`)); throw new Error(`The evening did not open. Its button: ${now.join() || 'none'}. The page: ${told.join('\n') || 'nothing'}`, { cause: error }); }
};
const arrive = async (page: Page): Promise<void> => { await setOut(page); await tap(page, 'arrive'); };
const patch = async (page: Page, at: number): Promise<void> => { await tapBlock(page, at, 'patch'); await expect(page.getByTestId(`patch-${String(at)}`)).toHaveAttribute('aria-pressed', 'true'); };

for (const [width, height, large] of [[320, 568, true], [390, 844, false]] as const) test(`is played with a thumb on ${String(width)} × ${String(height)}, and goes on after the page was closed`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, large); await arrive(page); await expect(page.getByRole('dialog')).toContainText('A bare ring means'); await tap(page, 'read');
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
  const was = await evening(page); expect(was.digs).toEqual([[{ at: bare, torn: false }]]); await page.reload(); await toIsland(page); await arrive(page); await expect(page.getByTestId('dig')).toBeVisible(); expect(await evening(page)).toEqual(was); await expect(page.locator('[data-testid^=patch-]', { hasText: 'Ferris' })).toHaveCount(1);
  // A truffle, drawn up with a finger.
  const next = holes(was).includes(found) ? lies(was)[0] ?? 0 : found; await patch(page, next); await tap(page, 'dig'); const pit = page.getByTestId('lift'); await expect(pit).toBeVisible(); await awake(page);
  const x = width / 2, from = height - 40; await page.mouse.move(x, from); await page.mouse.down(); for (let up = 0; up < 330 && await pit.count() > 0; up += 6) { await page.mouse.move(x, from - up); await page.waitForTimeout(30); } await page.mouse.up(); await expect(pit).toHaveCount(0);
  await expect(page.getByTestId('yours')).toHaveText('1'); expect((await evening(page)).digs[0]?.at(-1)?.at).toBe(next);
});
for (const [how, why] of [['drop', 'the net fails'], ['gone', 'a new release has replaced it']] as const) test(`says so when its piece of the program does not come as ${why}, and opens once that can be had`, async ({ page }) => {
  const site = await serve('dist'), told = listen(page, /assets\/island-/); site.lacks = { what: /^assets\/island-.*\.js$/, how };
  try {
    await open(page, false, {}, site.url); await tap(page, 'start'); await expect(page.getByTestId('start')).toContainText('Try again'); await expect(page.getByTestId('start')).toContainText('did not come'); await expect(page.locator('main')).toHaveAttribute('data-screen', 'title');
    // Trying again begins the page anew, as not every browser would ask for that piece a second time before. Only this tap can load the page.
    site.lacks = null; const anew = page.waitForEvent('load'); await tap(page, 'start'); await anew; await toIsland(page); await expect(page.getByTestId('start')).toHaveText('Back to the island'); await setOut(page, told);
  } finally { site.close(); }
});
for (const [field, large] of [[0, false], [0, true], [2, false], [2, true]] as const) test(`keeps a line of the bar free for the word that nothing is saved, ${field === 0 ? 'without' : 'with'} the puffins${large ? ', with large text' : ''}`, async ({ page }) => {
  let now = newEvening(SEED); while (fieldOf(now) < field) now = seen(now).over ? goOn(now) : seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => !holes(now).includes(at)) ?? 0);
  await open(page, large, { island: { evening: now, best: 0, evenings: 0 } }); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; }); await arrive(page); await tap(page, 'read');
  // Nothing is written before somebody digs, and it is not said before it is true.
  await expect(page.getByTestId('unsaved')).toBeEmpty(); await patch(page, FREE.find((at) => !lies(now).includes(at)) ?? 0); await tap(page, 'dig'); await tap(page, 'dig');
  await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved'); await expect(page.getByTestId('look')).toHaveCount(field === 0 ? 0 : 1);
  for (const [width, height] of [[320, 568], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    // It lies in the bar, and on none of the words, faces and buttons there.
    await expect.poll(() => page.evaluate(() => { const at = document.querySelector('.unsaved')?.getBoundingClientRect(), bar = document.querySelector('.head')?.getBoundingClientRect(); if (at === undefined || bar === undefined) return ['nothing']; const under = [...document.querySelectorAll('.head :is(b, small, button, .look, .face)')].filter((one) => { const { width, left, right, top, bottom } = one.getBoundingClientRect(); return width > 1 && bottom > at.top + 0.5 && top < at.bottom - 0.5 && right > at.left && left < at.right; }).map((one) => one.textContent); return at.bottom > bar.bottom || at.top < bar.top ? [...under, 'outside'] : under; }), { message: String(width) }).toEqual([]);
    // The land has made way, and a finger still gets at every patch.
    await expect.poll(async () => { const low = await page.locator('.dock').boundingBox(), head = await page.locator('.head').boundingBox(); return (await placesOf(page, FREE, 'patch')).every(({ x, y, up }) => y - up * 0.5 > (head?.y ?? 0) + (head?.height ?? 0) && y + up * 0.5 < (low?.y ?? 0) && Math.min(x, width - x) > 5); }).toBe(true);
  }
});
/** What a finger does to the row, in every engine: it is put down on it, and the browser slides the row to the card before, step by step and with its own events. A real finger cannot be drawn along in WebKit. So how a drag begins and how far a flick carries is not in this. */
const swipeBack = (row: Locator): Promise<void> => row.evaluate((one) => {
  one.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true })); const [first, second] = one.querySelectorAll<HTMLElement>('.place'); if (first === undefined || second === undefined) throw new Error('No cards');
  const from = one.scrollLeft; one.scrollTo({ left: from + first.offsetLeft - second.offsetLeft, behavior: 'smooth' });
  // The page takes less than two pixels for a row at rest.
  return new Promise<void>((done, no) => { one.addEventListener('scroll', () => { if (from - one.scrollLeft > 4) done(); }); setTimeout(() => { no(new Error('The row did not move to the card before')); }, 5000); });
});
for (const way of ['keys', 'swipe'] as const) test(`takes nobody there who has gone to another card meanwhile, by ${way}, and stays for whoever has come back`, async ({ page }) => {
  let pass = (): void => undefined; const held = new Promise<void>((go) => { pass = go; }); await page.route(/assets\/island-.*\.js$/, async (route) => { await held; await route.fallback(); });
  await open(page, false); const gate = page.getByTestId('start'), row = page.getByRole('radiogroup', { name: 'Places' }); await expect(page.locator('.wash.off')).toHaveCount(0); await tap(page, 'start'); await expect(gate).toHaveText('One moment');
  // The piece comes while the row is still on its way to the other card.
  if (way === 'keys') { await page.getByTestId('place-cabbage').focus(); await page.keyboard.press('ArrowLeft'); } else await swipeBack(row);
  pass(); await expect(page.getByTestId('place-canterbury')).toHaveAttribute('aria-checked', 'true'); await expect(gate).toHaveText(/^Open the gate/); await expect(gate).toBeEnabled({ timeout: 30_000 }); await page.waitForTimeout(500);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'title'); await expect(page.getByTestId('arrive')).toHaveCount(0);
  await page.getByRole('radio', { checked: true }).focus(); await page.keyboard.press('ArrowRight'); await expect(gate).toHaveText('Back to the island'); await setOut(page);
});
test('says beside the picture of the puffin that it is not saved, on a small phone with large text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await open(page, true, { island: { evening: last(), best: 0, evenings: 0 } }); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await arrive(page); await tap(page, 'next'); await tap(page, 'aim'); await tap(page, 'shoot'); const sheet = page.getByRole('dialog'); await expect(sheet.getByTestId('kept')).toContainText('only for as long as this page is open'); await expect(sheet.getByTestId('unsaved')).toHaveText('Nothing is saved');
  await sheet.getByTestId('unsaved').scrollIntoViewIfNeeded(); await expect(sheet.getByTestId('unsaved')).toBeInViewport({ ratio: 1 }); expect(await sheet.evaluate((one) => one.scrollWidth <= one.clientWidth)).toBe(true); await tap(page, 'keep'); await expect(page.getByTestId('again')).toBeVisible();
});
test('needs no more of the program once its first page is up, and brings its pictures at another try', async ({ page }) => {
  await open(page, false); await setOut(page);
  let down = true; const asked: string[] = []; await page.route(/assets\/.*\.(?:js|css|webp)$/, async (route) => { asked.push(route.request().url()); if (down) await route.abort(); else await route.fallback(); });
  await tap(page, 'arrive'); await expect(page.getByRole('alert').filter({ hasText: 'pictures of the island' })).toBeVisible(); down = false; await tap(page, 'arrive'); await expect(page.getByTestId('read')).toBeVisible(); expect(asked.filter((one) => !one.endsWith('.webp'))).toEqual([]);
});
test('is played to its end with keys alone, and shows its best, with a picture of the puffin', async ({ page }) => {
  await open(page, false, { runs: { gisborne: newGame(9) } }); await arrive(page); await press(page.getByTestId('read'));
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
  // The puffin sits for one picture, which nobody buys. All of it goes by keys too.
  await awake(page); await page.getByTestId('aim').focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog', { name: 'The camera' })).toBeVisible(); await expect.poll(() => page.locator('.view img').first().evaluate((one: HTMLImageElement) => one.complete && one.naturalWidth)).toBeGreaterThan(200); await awake(page);
  await page.getByTestId('shoot').focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('kept')).toContainText('Almanac'); await expect(page.getByRole('dialog')).not.toContainText('$'); await awake(page); await page.getByTestId('keep').focus(); await page.keyboard.press('Enter');
  await expect(page.getByTestId('aim')).toHaveCount(0); await awake(page); await page.getByTestId('leave').focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('place-cabbage')).toContainText(`Your best: ${String(island.best)} of 9`);
  // Nothing of the orchards has changed for it.
  const over = await kept(page); expect(over.photos.puffin).toBeDefined(); expect([over.runs, over.feats, over.stars, over.orchards]).toEqual([withRun(newProfile(), newGame(9)).runs, FEATS, {}, 0]);
  await press(page.getByRole('button', { name: /^Almanac/ })); await expect(page.getByRole('dialog')).toContainText('Dimethyl sulphide'); await expect(page.getByRole('dialog')).toContainText('Atlantic puffin');
});
test('has a name on both baskets for whoever has them read out, on a narrow phone and a wide one', async ({ page }) => {
  await open(page, false); await arrive(page); await tap(page, 'read');
  for (const width of [320, 390]) { await page.setViewportSize({ width, height: 700 }); await expect(page.getByRole('group', { name: 'Baskets' })).toMatchAriaSnapshot('- group "Baskets": You 0 Ferris 0'); }
});
test('keeps the title of a field off the baskets with large text on a narrow phone, in every field, also once that is done', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await open(page, true); await arrive(page);
  /** How far the ink of the title and the line below it ends before the baskets, at the narrowest of these widths. */
  const room = async (): Promise<number> => { const gaps: number[] = []; for (const width of [390, 375, 360, 320]) { await page.setViewportSize({ width, height: 568 }); gaps.push(await page.evaluate(() => { const ink = document.createRange(); ink.selectNodeContents(document.querySelector('.head .when') as Element); return (document.querySelector('.head .baskets')?.getBoundingClientRect().left ?? 0) - Math.max(...[...ink.getClientRects()].map(({ right }) => right)); })); } return Math.min(...gaps); };
  for (let field = 1; field <= 3; field += 1) {
    await tap(page, 'read'); await expect(page.locator('.head .when b')).toHaveText(`Field ${String(field)} of 3`); await awake(page); expect(await room(), `field ${String(field)}`).toBeGreaterThan(3);
    while (await page.getByTestId('next').count() === 0) { const now = await evening(page), at = FREE.find((one) => !holes(now).includes(one) && !lies(now).includes(one)) ?? 0; await page.getByTestId(`patch-${String(at)}`).focus(); await page.keyboard.press('Enter'); await tap(page, 'dig'); await tap(page, 'dig'); }
    await expect(page.locator('.head .when small')).toHaveText('This field is done'); expect(await room(), `field ${String(field)}, done`).toBeGreaterThan(3); await tap(page, 'next');
  }
});
test('is locked for whoever has not won in North Canterbury, and says what opens it', async ({ page }) => {
  await open(page, false, { feats: { gisborne: WON, plenty: WON }, island: { evening: null, best: 0, evenings: 0 } }); await expect(page.getByTestId('place-cabbage')).toContainText('Win in North Canterbury once'); await expect(page.getByTestId('start')).toBeDisabled(); await expect(page.getByTestId('start')).toHaveText('Locked');
});
for (const [width, height, large] of [[320, 568, true], [390, 844, false], [568, 320, false], [768, 1024, false]] as const) test(`has a card and a camera that fit ${String(width)} × ${String(height)}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, large, { island: { evening: { ...newEvening(SEED) }, best: 8, evenings: 2 } }); await awake(page);
  const fits = async (what: string): Promise<void> => { await expect.poll(() => page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, out: [...document.querySelectorAll('.sheet button, .sheet p, .sheet h2, [data-testid=start], [data-testid=place-cabbage] *')].filter((one) => { const { left, right, width: w } = one.getBoundingClientRect(); return w > 1 && (right > innerWidth + 1 || left < -1); }).map((one) => one.outerHTML.slice(0, 90)) })), { message: what }).toEqual({ wide: 0, out: [] }); };
  await fits('the card'); await expect(page.getByTestId('place-cabbage')).toContainText('An evening is under way. Your best: 8 of 9');
  await page.evaluate(([key, text]) => { localStorage.setItem(key, text); }, [KEY, JSON.stringify({ ...await kept(page), island: { evening: last(), best: 8, evenings: 2 } })] as const); await page.reload(); await toIsland(page); await tap(page, 'start'); await tap(page, 'arrive');
  await expect(page.getByTestId('next')).toBeVisible(); await tap(page, 'next'); await expect(page.getByTestId('aim')).toBeVisible(); await awake(page); await fits('the end'); await tap(page, 'aim'); await expect(page.getByTestId('shoot')).toBeVisible(); await awake(page); await fits('the camera'); await tap(page, 'shoot'); await expect(page.getByTestId('kept')).toBeVisible(); await awake(page); await fits('the picture'); await tap(page, 'keep'); await expect(page.getByTestId('leave')).toBeVisible();
});
