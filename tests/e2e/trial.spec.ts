/** Test games, opened by `?test` in the address: they have a save of their own, and the real one is not touched. */
import { expect, test, type Page } from '@playwright/test';
import { PLACE_IDS } from '@game/content';
import { newProfile, openRun, withRun, type Profile } from '@progress/profile';
import { PAGE_IDS } from '../../src/story/almanac';
import { PLACE_WORDS } from '../../src/story/places';
import { awake, graphics, phase, placesOf, press, tap } from './playing';
import { at, KEY, READ } from './saves';

const OWN = 'trufflewick.test.1';
/** The real save as no game would write it, so that even writing the same again would show. */
const REAL = JSON.stringify({ ...withRun({ ...newProfile(), note: 'The real one' }, at('tested')), orchards: 1, news: READ }, null, 3);
/** Not by `getItem`, which is counted below. */
const saves = (page: Page): Promise<Record<string, string>> => page.evaluate(() => Object.fromEntries(Object.entries(localStorage) as [string, string][]));
const played = async (page: Page): Promise<Profile> => JSON.parse((await saves(page))[OWN] ?? 'null') as Profile;
const real = async (page: Page): Promise<void> => { await page.addInitScript(([key, text]) => { if (localStorage.getItem('laid') === null) { localStorage.setItem('laid', 'yes'); localStorage.setItem(key, text); } }, [KEY, REAL] as const); };
const line = (page: Page): ReturnType<Page['locator']> => page.locator('#trial');

test('the real save stays byte for byte what it was, through a test game, a reload, a second window and settings', async ({ page, context }) => {
  // What is asked of the store by name, in every window, before anything else runs.
  await context.addInitScript(() => { const asked: string[] = []; Object.assign(window, { asked }); for (const what of ['getItem', 'setItem', 'removeItem'] as const) { const was = Reflect.get(Storage.prototype, what) as (...all: unknown[]) => unknown; Reflect.set(Storage.prototype, what, function (this: Storage, ...all: unknown[]) { asked.push(`${what} ${String(all[0])}`); return was.apply(this, all); }); } });
  // First with no other window, and later beside one with the real game. That one writes its own save once, as it comes to the title.
  let text = REAL; const trial = await context.newPage(), same = async (): Promise<void> => { expect((await saves(trial))[KEY] === text).toBe(true); };
  await real(trial); await trial.goto('./?test=all'); await expect(trial.getByTestId('start')).toBeEnabled({ timeout: 30_000 }); await same();
  await page.goto('./'); await expect(page.getByTestId('continue')).toBeEnabled({ timeout: 30_000 }); text = (await saves(page))[KEY] ?? ''; expect(openRun(JSON.parse(text) as Profile)).toEqual(openRun(JSON.parse(REAL) as Profile));
  await trial.goto('./?test=manjimup&year=5&season=winter&money=500000'); await expect(trial.locator('main')).toHaveAttribute('data-phase', 'work', { timeout: 30_000 }); await same();
  // By `press`, as the game takes no tap in the half second after a sheet has opened.
  const sound = trial.getByRole('switch', { name: /^Sound/ }); await press(trial.getByRole('button', { name: 'Menu' })); await press(trial.getByRole('button', { name: 'Settings' })); await expect(sound).toHaveAttribute('aria-checked', 'true'); await press(sound); await expect(sound).toHaveAttribute('aria-checked', 'false');
  await expect.poll(async () => (await played(trial)).settings.sound).toBe(false); await same();
  const before = openRun(await played(trial)); await trial.reload(); await expect(trial.getByTestId('continue')).toBeEnabled({ timeout: 30_000 }); expect(new URL(trial.url()).search).toBe('?test'); expect(openRun(await played(trial))).toEqual(before); await same();
  await tap(trial, 'continue'); await expect(trial.locator('main')).toHaveAttribute('data-phase', 'work');
  // A second window with a test game, which begins another.
  const other = await context.newPage(); await other.goto('./?test=gisborne'); await tap(other, 'letter'); expect(await phase(other)).toBe('work'); await same();
  for (const one of [trial, other]) expect((await one.evaluate(() => (window as unknown as { asked: string[] }).asked)).filter((what) => what.includes('profile'))).toEqual([]);
  // The first window has heard of nothing, and plays its own.
  expect(await page.evaluate(() => (window as unknown as { asked: string[] }).asked.filter((what) => what.includes('test')))).toEqual([]); await expect(page.getByTestId('continue')).toBeVisible();
  await press(line(trial).getByRole('link')); await expect(trial.getByTestId('continue')).toBeEnabled({ timeout: 30_000 }); await expect(line(trial)).toHaveCount(0); expect(new URL(trial.url()).search).toBe(''); expect(openRun(JSON.parse((await saves(trial))[KEY] ?? '') as Profile)).toEqual(openRun(JSON.parse(REAL) as Profile));
});

test('without the word nothing is fetched for it, shown of it or saved by it', async ({ page }) => {
  const asked: string[] = []; page.on('request', (one) => { asked.push(one.url()); });
  await page.goto('./?year=5&money=9'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  expect(asked.length).toBeGreaterThan(5); expect(asked.filter((url) => url.includes('trial-'))).toEqual([]); await expect(line(page)).toHaveCount(0); expect(Object.keys(await saves(page))).not.toContain(OWN);
});

test('opens the title with every place, the hunt of a day and every page', async ({ page }) => {
  await page.goto('./?test=all'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  await expect(line(page)).toContainText('Test game'); await expect(page.getByRole('radio')).toHaveCount(PLACE_IDS.length + 1); await expect(page.locator('.padlock')).toHaveCount(0); await expect(page.getByTestId('daily')).toBeEnabled();
  await press(page.getByRole('button', { name: 'Almanac' })); await expect(page.getByRole('dialog')).toContainText(`${String(PAGE_IDS.length)} of ${String(PAGE_IDS.length)} pages found`); await expect(page.getByText('A blank page')).toHaveCount(0);
});

for (const [typed, place] of [['gisborne', 'gisborne'], ['Bay-of-Plenty', 'plenty'], ['north-canterbury', 'canterbury'], ['MANJIMUP', 'manjimup']] as const) {
  test(`begins at once in a new game for ${typed}`, async ({ page }) => {
    await page.goto(`./?test=${typed}`); await expect(page.getByTestId('letter')).toBeVisible({ timeout: 30_000 }); await expect(page.getByRole('dialog')).toContainText(PLACE_WORDS[place].opening[0]?.slice(0, 20) ?? '');
    await tap(page, 'letter'); expect(await phase(page)).toBe('work'); expect(openRun(await played(page))).toMatchObject({ place, season: 0 });
  });
}
async function leaveField(page: Page): Promise<void> {
  await tap(page, 'home'); await expect(page.locator('[data-testid=home].hot')).toBeVisible();
  await expect(async () => { if (await page.locator('.head.hunt').isVisible()) await page.getByTestId('home').tap({ timeout: 2_000 }); await expect(page.locator('.sheet.daily')).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 20_000 });
}
test('the hunt of a day in a test game is not the one in the real save', async ({ page }) => {
  await real(page); await page.goto('./?test=all'); await tap(page, 'daily'); await tap(page, 'set-out'); await leaveField(page); await expect(page.getByRole('heading', { name: 'Field 1 is done' })).toBeVisible();
  expect((await played(page)).daily?.fields).toHaveLength(1); expect((await saves(page))[KEY] === REAL).toBe(true);
});
test('begins an evening on the island', async ({ page }) => { await page.goto('./?test=island'); await expect(page.getByTestId('arrive')).toBeVisible({ timeout: 30_000 }); });

test('says which words there are for one that it does not know, and the words can be closed', async ({ page }) => {
  await page.goto('./?test=tasmania'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  await expect(line(page)).toContainText('There is no “tasmania”. The words are: all, gisborne, bay, canterbury, manjimup, quercy, island.'); await press(line(page).getByRole('button', { name: 'Close' })); await expect(line(page)).toHaveText(/^Test game\s*To the real game$/);
});

test('without its piece of the program the page says that it could not load, and never plays the real game instead', async ({ page }) => {
  await real(page); await page.route(/trial-/, (route) => route.abort()); await page.goto('./?test=all');
  await expect(page.getByRole('heading', { name: 'Could not load.' })).toBeVisible({ timeout: 30_000 }); await expect(page.locator('main')).toHaveCount(0); expect((await saves(page))[KEY]).toBe(REAL);
});

for (const [size, large] of [[{ width: 390, height: 664 }, 100], [{ width: 320, height: 568 }, 100], [{ width: 360, height: 640 }, 150], [{ width: 844, height: 390 }, 100]] as const) {
  test(`its line covers nothing at ${String(size.width)} by ${String(size.height)}, with text at ${String(large)}%`, async ({ page }) => {
    await page.setViewportSize(size); if (large > 100) await page.addInitScript((to) => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${String(to)}%`; }); }, large);
    const shared = (): Promise<readonly number[]> => page.evaluate(() => { const top = document.querySelector('#trial')?.getBoundingClientRect(), game = document.querySelector('main')?.getBoundingClientRect(); return [top?.top ?? -1, (game?.top ?? -1) - (top?.bottom ?? 0), (game?.bottom ?? 0) - innerHeight, document.documentElement.scrollWidth - innerWidth].map(Math.round); });
    for (const search of ['?test=all', '?test=nowhere', '?test=manjimup&year=6&season=spring']) {
      await page.goto(`./${search}`); await expect(page.locator('main')).toHaveAttribute('data-screen', search.includes('year') ? 'play' : 'title', { timeout: 30_000 }); expect(await shared(), search).toEqual([0, 0, 0, 0]);
      if (search.includes('year')) { await expect(page.getByTestId('end')).toBeInViewport({ ratio: 1 }); continue; }
      await expect(page.getByTestId('start')).toBeInViewport({ ratio: 1 });
    }
  });
}

test('a tap on the land finds the block under the finger, below the line', async ({ page }) => {
  await page.goto('./?test=gisborne'); await tap(page, 'letter'); await awake(page);
  const top = await page.locator('main').evaluate((main) => main.getBoundingClientRect().top); expect(top).toBeGreaterThan(20);
  for (const id of [0, 10, 19]) { const [place] = await placesOf(page, [id]); if (place === undefined) throw new Error('No such block'); await page.touchscreen.tap(place.x, top + place.y); await expect(page.getByTestId(`block-${String(id)}`)).toHaveAttribute('aria-pressed', 'true'); }
});

test('its line and the way back stay in reach when the picture is gone', async ({ page }) => {
  await real(page); await page.goto('./?test=gisborne'); await tap(page, 'letter'); await graphics(page, true); const alert = page.getByRole('alert').filter({ visible: true }); await expect(alert).toBeVisible();
  expect(await page.evaluate(() => { const over = document.querySelector('body > .tw')?.getBoundingClientRect(), top = document.querySelector('#trial')?.getBoundingClientRect(); return [(over?.top ?? -1) - (top?.bottom ?? 0), (over?.bottom ?? 0) - innerHeight]; })).toEqual([0, 0]);
  await press(line(page).getByRole('link')); await expect(line(page)).toHaveCount(0); await expect(page.getByTestId('continue')).toBeVisible();
});
