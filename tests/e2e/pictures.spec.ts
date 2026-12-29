/** What the canvas holds of the animals. Six of them at once would be more than a phone has room for. */
import { expect, test, type Page } from '@playwright/test';
import { seasonOf } from '@game/content';
import { newGame } from '@game/newGame';
import { KEY, newProfile, openRun } from '@progress/profile';
import { awake, comes, drawn as painted, ease, endSeason, graphics, lead, onScreen, press, setOut, settle, sure, tab, tap } from './playing';
import { after, at, dig, goOn, kept, lay, morningOf, walk } from './saves';

/** The rows and an animal's sheets: those whose pictures the page still has, and those that lie on the graphics card. */
interface Held { readonly pictures: readonly string[]; readonly card: readonly string[] }
/** Skies and hills that went to the graphics card while anything of a hunt still lay there. */
const crowded = (page: Page): Promise<readonly string[]> => page.evaluate(() => (window as unknown as { crowded: readonly string[] }).crowded);
/** Keeps count from before the game starts. The panels' own pictures are elements of the page, and not counted. */
const count = (page: Page): Promise<unknown> => page.addInitScript(() => {
  const made: WeakRef<HTMLImageElement>[] = [], card = new Map<unknown, string>();
  const gl = WebGL2RenderingContext.prototype as unknown as Record<'texImage2D' | 'deleteTexture', (...how: unknown[]) => unknown>, { texImage2D, deleteTexture } = gl;
  const sheets = (urls: readonly string[]): string[] => urls.flatMap((url) => /\/(dog-[a-z]+-[a-z]+|hunt-[a-z]+)-[^/]*$/.exec(url)?.[1] ?? []).sort();
  const crowded: string[] = [];
  Object.assign(window, { crowded });
  window.Image = new Proxy(window.Image, { construct: (make, how) => { const one = Reflect.construct(make, how) as HTMLImageElement; made.push(new WeakRef(one)); return one; } });
  gl.texImage2D = function (this: WebGL2RenderingContext, ...how) { const from = how.at(-1); if (from instanceof HTMLImageElement) { if (/\/(sky|hills)-/.test(from.src) && sheets([...card.values()]).length > 0) crowded.push(from.src); } if (from instanceof HTMLImageElement) card.set(this.getParameter(this.TEXTURE_BINDING_2D), from.src); return Reflect.apply(texImage2D, this, how); };
  gl.deleteTexture = function (this: WebGL2RenderingContext, ...how) { card.delete(how[0]); return Reflect.apply(deleteTexture, this, how); };
  window.addEventListener('webglcontextlost', () => { card.clear(); }, true);
  (window as unknown as { held: () => Held }).held = () => ({ pictures: sheets(made.flatMap((one) => one.deref()?.src ?? [])), card: sheets([...card.values()]) });
});
/** A picture that nobody refers to any more goes when the browser next clears up, so it is asked to. */
const held = async (page: Page): Promise<Held> => { await page.requestGC(); return page.evaluate(() => (window as unknown as { held: () => Held }).held()); };
const only = async (page: Page, who: string): Promise<void> => {
  await expect.poll(async () => (await held(page)).pictures, { timeout: 20_000 }).toEqual([...['dig', 'sit', 'sniff', 'trot'].map((mood) => `dog-${who}-${mood}`), 'hunt-ground', 'hunt-hazel', 'hunt-oak']);
  await expect.poll(async () => (await held(page)).card.filter((name) => name.startsWith('dog-')).map((name) => name.split('-')[1]).filter((name, i, all) => all.indexOf(name) === i)).toEqual([who]);
};
/** Leads the dog away and looks at the place where it stood. With less movement nothing else there can change. */
async function drawn(page: Page, hunt: ReturnType<typeof morningOf>): Promise<void> {
  const from = { ...hunt.dog }, to = walk(hunt), { x, y } = await onScreen(page, from);
  // Else the ring round the dog that sits would do for the dog.
  expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(20);
  const look = async (): Promise<string> => (await page.screenshot({ clip: { x: x - 12, y: y - 12, width: 24, height: 24 } })).toString('base64');
  const there = await look();
  await lead(page, to);
  expect(await look()).not.toBe(there);
}

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await count(page); });

test('a lesson and then a morning with the hired dog show each animal, and hold only that one', async ({ page }) => {
  test.slow();
  // After one lesson, so that the truffle of the next does not lie by where the dog starts.
  const state = after(at('autumn'), { type: 'buy', what: 'puppy' }, { type: 'train', well: 0.5 });
  // A dog that nobody praises would dig, and the lift would lie over the way home.
  await goOn(page, state, { settings: { ...newProfile().settings, patient: true } });
  await tab(page, 'Kennel');
  await tap(page, 'train');
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  await drawn(page, morningOf(state, { lesson: true, patient: true }));
  await only(page, 'mudge');
  await tap(page, 'home');
  await endSeason(page);
  await setOut(page, 'hire', 6);
  await comes(page, 'hunt');
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  const run = openRun(await kept(page));
  if (run === null) throw new Error('The morning is not saved');
  await drawn(page, morningOf(run, { patient: true }));
  await only(page, 'biscotti');
});

test('the pictures of a hunt stay between the blocks of one winter, and are gone before another season is drawn', async ({ page }) => {
  test.slow();
  await goOn(page, at('winter'), { settings: { ...newProfile().settings, patient: true } });
  await setOut(page, 'hire', 6);
  await comes(page, 'hunt');
  await only(page, 'biscotti');
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  await sure(page, 'skip');
  await settle(page);
  // At home, with blocks still to search.
  await expect(page.getByTestId('found')).toBeVisible();
  await only(page, 'biscotti');
  await endSeason(page);
  await none(page);
  await expect.poll(async () => (await held(page)).card).toEqual([]);
  expect(await crowded(page)).toEqual([]);
});

test('whoever turns back from an orchard whose pictures hang can go on at once, and they change nothing when they do come', async ({ page }) => {
  const errors: string[] = [], waiting: (() => void)[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/\/assets\/plenty-/, async (route) => { await new Promise<void>((go) => { waiting.push(go); }); await route.continue(); });
  await lay(page, at('winter'), { feats: { gisborne: { bestKg: 21, wins: 1 } } }); await page.goto('./');
  const start = page.getByTestId('continue'); await expect(start).toBeEnabled({ timeout: 30_000 });
  await tap(page, 'place-plenty'); await expect.poll(() => waiting.length).toBeGreaterThan(0); await expect(page.getByTestId('start')).toBeDisabled();
  await tap(page, 'place-gisborne'); await expect(start).toBeEnabled(); await start.tap(); await expect(page.locator('main')).toHaveAttribute('data-screen', 'play'); await awake(page);
  await page.unrouteAll({ behavior: 'ignoreErrors' }); for (const go of waiting) go();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(1000); await painted(page);
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'play');
  await press(page.getByRole('button', { name: 'Menu' })); await tap(page, 'place-plenty'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 20_000 }); await painted(page);
  expect(errors).toEqual([]);
});
test('whoever starts at an orchard of which a picture hangs gets to the title, can play at Gisborne, and there once it has come', async ({ page }) => {
  test.slow();
  const errors: string[] = [], waiting: (() => void)[] = [], here = at('winter');
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/\/assets\/plenty-old-oak-3-summer/, async (route) => { await new Promise<void>((go) => { waiting.push(go); }); await route.continue(); });
  await lay(page, here, { place: 'plenty', runs: { gisborne: here, plenty: newGame(1, undefined, 'plenty') }, feats: { gisborne: { bestKg: 21, wins: 1 } } }); await page.goto('./');
  await expect.poll(() => waiting.length).toBeGreaterThan(0); await expect(page.locator('main')).toHaveAttribute('data-screen', 'loading');
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'title', { timeout: 40_000 }); await expect(page.getByTestId('continue')).toBeDisabled(); await expect(page.locator('main canvas:not(.scene canvas)')).toHaveCount(1);
  await tap(page, 'place-gisborne'); await expect(page.getByTestId('continue')).toBeEnabled(); await tap(page, 'continue'); await expect(page.locator('main')).toHaveAttribute('data-screen', 'play'); await awake(page); await painted(page);
  await press(page.getByRole('button', { name: 'Menu' })); await tap(page, 'place-plenty'); await expect(page.getByTestId('continue')).toBeDisabled();
  await page.unrouteAll({ behavior: 'ignoreErrors' }); for (const go of waiting) go();
  await expect(page.getByTestId('continue')).toBeEnabled({ timeout: 20_000 }); await page.waitForTimeout(500); await expect(page.locator('main canvas:not(.scene canvas)')).toHaveCount(1);
  await tap(page, 'continue'); await expect(page.locator('main')).toHaveAttribute('data-screen', 'play'); await awake(page); await painted(page);
  expect(errors).toEqual([]);
});
test('a lesson left before its pictures came, and then one with the same dog at the other orchard, shows the dog there and holds nothing afterwards', async ({ page }) => {
  test.slow();
  const waiting: (() => void)[] = [], puppy = { type: 'buy', what: 'puppy' } as const, here = after(at('autumn'), puppy), there = after(newGame(1, undefined, 'plenty'), puppy); expect(there.dog?.name).toBe(here.dog?.name);
  await page.route(/\/assets\/dog-/, async (route) => { await new Promise<void>((go) => { waiting.push(go); }); await route.continue(); });
  await goOn(page, here, { runs: { gisborne: here, plenty: there }, feats: { gisborne: { bestKg: 21, wins: 1 } }, settings: { ...newProfile().settings, patient: true } });
  await tab(page, 'Kennel'); await tap(page, 'train'); await expect.poll(() => waiting.length).toBe(4); await tap(page, 'home');
  await press(page.getByRole('button', { name: 'Menu' })); await tap(page, 'place-plenty'); await expect(page.getByTestId('continue')).toBeEnabled({ timeout: 20_000 }); await tap(page, 'continue'); await awake(page);
  await tab(page, 'Kennel'); await tap(page, 'train'); await page.waitForTimeout(500);
  await page.unrouteAll({ behavior: 'ignoreErrors' }); for (const go of waiting) go();
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 }); await only(page, 'mudge');
  await tap(page, 'home'); await none(page);
});
test('the dog is still there after the phone took the picture and gave it back', async ({ page }) => {
  const state = at('hunt');
  await goOn(page, state);
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  await graphics(page, true);
  await expect(page.getByRole('alert')).toContainText('The picture is gone');
  expect((await held(page)).card).toEqual([]);
  await graphics(page, false);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await awake(page);
  await drawn(page, morningOf(state));
  await only(page, 'biscotti');
});

const hide = (page: Page): Promise<void> => page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
const none = async (page: Page): Promise<void> => { await expect.poll(async () => held(page), { timeout: 20_000 }).toEqual({ pictures: [], card: [] }); };
const PATIENT = { settings: { ...newProfile().settings, patient: true } };
const lesson = async (page: Page): Promise<void> => { await goOn(page, at('untrained'), PATIENT); await tab(page, 'Kennel'); await tap(page, 'train'); }, morning = (page: Page): Promise<void> => goOn(page, at('hunt'), PATIENT);
const there = async (page: Page): Promise<void> => { await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 }); };
/** How somebody sets out, and how that ends. */
const ENDS: Readonly<Record<string, readonly [(page: Page) => Promise<void>, (page: Page) => Promise<void>]>> = {
  'a lesson broken off': [lesson, async (page) => { await there(page); await tap(page, 'home'); await comes(page, 'work'); }],
  'a lesson to its end': [lesson, async (page) => { const twin = morningOf(at('untrained'), { lesson: true, patient: true }); while (!twin.over) { await lead(page, walk(twin)); await tap(page, 'praise'); await ease(page); dig(twin); } await tap(page, 'done'); await comes(page, 'work'); }],
  'a morning broken off': [morning, async (page) => { await there(page); await sure(page, 'home'); }],
  'a morning left to the dog': [morning, async (page) => { await there(page); await sure(page, 'skip'); }],
  'a lesson broken off before it could begin': [async (page) => { await page.route(/\/dog-[^/]*$/, async (route) => { await new Promise((go) => { setTimeout(go, 1_500); }); await route.continue(); }); await lesson(page); }, async (page) => { await expect(page.getByTestId('skip')).toBeDisabled(); await tap(page, 'home'); await comes(page, 'work'); }],
  'a lesson whose pictures cannot all be had': [async (page) => { await page.route(/\/dog-[a-z]+-dig-[^/]*$/, (route) => route.abort()); await lesson(page); }, async (page) => { await expect(page.getByTestId('home')).toHaveCount(0); await comes(page, 'work'); }],
  'a morning after the picture was gone for a while': [morning, async (page) => { await there(page); await graphics(page, true); await expect(page.getByRole('alert')).toBeVisible(); await graphics(page, false); await expect(page.getByRole('alert')).toHaveCount(0); await awake(page); await sure(page, 'home'); }],
  'a morning that a later game in another window ends': [morning, async (page) => { await there(page); await page.evaluate(([key, text]) => { localStorage.setItem(key, text); window.dispatchEvent(new StorageEvent('storage', { key })); }, [KEY, JSON.stringify({ ...newProfile(), runs: { gisborne: at('tested') } })] as const); await expect(page.locator('main')).toHaveAttribute('data-screen', 'title'); expect(openRun(await kept(page))).toEqual(JSON.parse(JSON.stringify(at('tested')))); }],
};
for (const [name, [out, end]] of Object.entries(ENDS)) test(`nothing of a hunt is held at home: ${name}`, async ({ page }) => {
  test.slow();
  const said: string[] = [];
  page.on('console', (one) => { if (/pixi|asset|texture|webgl/i.test(one.text())) said.push(one.text()); });
  page.on('pageerror', ({ message }) => { said.push(message); });
  await out(page); await end(page);
  // Between the hunts of one winter they stay, for as long as the page is seen.
  const run = openRun(await kept(page));
  if (await page.locator('main[data-screen=play]').count() > 0 && run !== null && seasonOf(run.season) === 'winter') { await only(page, 'biscotti'); await hide(page); }
  await none(page);
  // What the browser says of a file that did not come, and of a picture that was taken away, is meant to be there.
  // Nor is a graphics driver that complains of being slow without a chip.
  expect(said.filter((one) => !/dog-[a-z]+-dig|CONTEXT_LOST|GPU stall/.test(one))).toEqual([]);
});
test('whoever has two lessons sees the animal in both, and holds nothing in between', async ({ page }) => {
  test.slow();
  await lesson(page); await there(page);
  const run = openRun(await kept(page)) ?? at('untrained');
  await drawn(page, morningOf(run, { lesson: true, patient: true })); await tap(page, 'home'); await none(page);
  await tap(page, 'train'); await there(page); await only(page, 'mudge');
  const again = openRun(await kept(page)); if (again === null) throw new Error('The lesson is not saved');
  await drawn(page, morningOf(again, { lesson: true, patient: true }));
});
