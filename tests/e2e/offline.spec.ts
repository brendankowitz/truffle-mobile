/** The game with its service worker, served from a folder as GitHub Pages does, by a server that can go away or bring out a new release. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test as base, type Page } from '@playwright/test';
import { LIVING, PLACE_IDS, PLACES, type Kind } from '@game/content';
import { begin } from '@game/events';
import { newGame } from '@game/newGame';
import { momentsOf } from '@game/photo';
import type { GameState } from '@game/state';
import { newProfile, openRun, withRun, type Profile } from '@progress/profile';
import { NEWS_WORDS } from '../../src/story/news';
import { awake, tap, toIsland } from './playing';
import { KEY, kept as saved, READ } from './saves';
import { winter } from './roped';
import { PAINTED, painted, reach } from './southern';
import { TONE } from './tone';

const HOME = '/truffle-mobile/', TYPES: Readonly<Record<string, string>> = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const sha = (text: string): string => `sha256-${createHash('sha256').update(text).digest('base64')}`;

/** The interface asks this each time that it is drawn, and nothing before it does. */
const BREAKS = '<script>matchMedia = () => ({ addEventListener() {}, get matches() { throw new Error("broken") } })</script>';
/** What is served: the game as built, or with something added to its page. */
const RELEASES = {
  first: '',
  second: '<body data-release="second">',
  /** Breaks while the interface is drawn. */
  breaking: `<body data-release="breaking">${BREAKS}`,
  worse: `<body data-release="worse">${BREAKS}`,
  /** Never gets its picture up. */
  blind: '<body data-release="blind"><script>HTMLCanvasElement.prototype.getContext = () => null</script>',
  /** Breaks before there is an interface. */
  dead: '<body data-release="dead"><script>matchMedia = null</script>',
} as const;
type Release = keyof typeof RELEASES;
interface Site { readonly url: string; readonly asked: string[]; down: boolean; release: Release; /** One recording in place of those that were built, by its address. */ sound: string | null }
/** With that recording, and no other, in the page and in the worker's list. */
function sounding(sound: string, name: string): string {
  const built = readFileSync('dist/index.html', 'utf8'), page = built.replace(/(name="sounds" content=")[^"]*/, `$1${sound}`);
  return name === 'index.html' ? page : readFileSync('dist/sw.js', 'utf8').replace(sha(built), sha(page)).replace(/"sounds":\{[^}]*\}/, `"sounds":${JSON.stringify({ [sound]: `sha256-${createHash('sha256').update(TONE).digest('base64')}` })}`);
}
function fileOf(site: Site, name: string): Buffer | string {
  if (site.sound !== null && (name === 'index.html' || name === 'sw.js')) return sounding(site.sound, name);
  if (site.sound !== null && name.startsWith('sound/')) return TONE;
  const file = readFileSync(`dist/${name}`);
  if (site.release === 'first' || (name !== 'index.html' && name !== 'sw.js')) return file;
  const page = readFileSync('dist/index.html', 'utf8'), version = /name="release" content="(\w+)"/.exec(page)?.[1] ?? '';
  const next = page.replace('<body>', RELEASES[site.release]).replace(version, version + site.release);
  return name === 'index.html' ? next : file.toString().replace(sha(page), sha(next)).replace(version, version + site.release);
}
const test = base.extend<{ site: Site }>({
  site: async ({ browserName }, give) => {
    test.skip(browserName !== 'chromium', 'Only Chromium lets a test see its service workers');
    const site: Site = { url: '', asked: [], down: false, release: 'first', sound: null };
    const server = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? '/', 'http://site'), name = pathname.slice(HOME.length) || 'index.html';
      if (site.down) { request.socket.destroy(); return; }
      site.asked.push(name);
      try {
        const body = fileOf(site, name);
        response.writeHead(200, { 'content-type': TYPES[name.split('.').at(-1) ?? ''] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(body);
      } catch { response.writeHead(404).end(); }
    });
    await new Promise<void>((ready) => { server.listen(0, '127.0.0.1', ready); });
    await give(Object.assign(site, { url: `http://localhost:${(server.address() as AddressInfo).port}${HOME}` }));
    server.closeAllConnections();
    server.close();
  },
});
test.use({ serviceWorkers: 'allow' });
test.setTimeout(150_000);

const title = async (page: Page): Promise<void> => { await expect(page.getByTestId('start')).toBeVisible({ timeout: 60_000 }); };
/** Until this page is served by a worker that has everything. */
const kept = async (page: Page): Promise<void> => { await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 60_000 }); };
/** One tap brings the new release, also when the old worker does not let go, as it often does under these tests. */
const takeOver = async (page: Page, to: Release): Promise<void> => {
  await page.getByTestId('fresh').tap({ timeout: 60_000 });
  await expect(page.locator('body')).toHaveAttribute('data-release', to, { timeout: 60_000 });
};
/** How many files the phone has of each release, the oldest first. Music and voices are kept apart from them. */
const releases = (page: Page): Promise<number[]> => page.evaluate(async (family) => Promise.all((await caches.keys()).filter((name) => name.startsWith(family)).map(async (name) => (await (await caches.open(name)).keys()).length)), `trufflewick ${HOME} `);
const release = (page: Page): Promise<string | null> => page.locator('body').getAttribute('data-release');

test('after one visit the whole game starts and plays without a net', async ({ page, site, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(site.url);
  await title(page);
  await kept(page);
  await page.close();
  site.down = true;
  const again = await context.newPage();
  again.on('pageerror', (error) => errors.push(error.message));
  await again.goto(site.url);
  await title(again);
  await tap(again, 'start');
  await tap(again, 'letter');
  // One season, for the pictures and sounds of it.
  await tap(again, 'end');
  await tap(again, 'card-0');
  await expect(again.locator('main')).toHaveAttribute('data-phase', 'work');
  // A picture that nothing had shown before.
  expect(await again.evaluate(async () => (await fetch('icon-512.png')).status)).toBe(200);
  expect(errors).toEqual([]);
});

test('a visit cut short leaves the game as it was, and the next one fetches the rest', async ({ page, site, context }) => {
  await page.goto(site.url);
  await title(page);
  await expect.poll(async () => (await releases(page))[0] ?? 0).toBeGreaterThan(5);
  site.down = true;
  await expect(page.getByTestId('start')).toBeVisible();
  await page.close();
  site.down = false;
  const again = await context.newPage();
  await again.goto(site.url);
  await title(again);
  await kept(again);
});

test('a new version waits until the player taps, and keeps the save', async ({ page, site }) => {
  await page.goto(site.url);
  await title(page);
  await kept(page);
  await tap(page, 'start');
  await tap(page, 'letter');
  const save = openRun(await saved(page))?.seed;
  expect(save).toBeDefined();

  site.release = 'second';
  site.asked.length = 0;
  await page.reload();
  await title(page);
  // The page and its files are still the first ones, while the second ones arrive.
  expect(await release(page)).toBeNull();
  const fresh = page.getByTestId('fresh');
  await expect(fresh).toBeVisible({ timeout: 60_000 });
  // Only what is new was fetched.
  expect(site.asked.filter((name) => name.startsWith('assets/'))).toEqual([]);
  await tap(page, 'continue');
  await expect(page.getByTestId('fresh')).toHaveCount(0);
  await page.reload();
  await title(page);
  expect(await release(page)).toBeNull();

  await takeOver(page, 'second');
  await title(page);
  await expect(page.getByTestId('fresh')).toHaveCount(0);
  await expect(page.getByTestId('continue')).toContainText('Go on');
  expect(openRun(await saved(page))?.seed).toBe(save);
  await page.reload();
  await expect.poll(async () => (await releases(page)).length).toBe(1);
});

test('what is new is told once the release that brings it is taken up, and only once, also without a net', async ({ page, site, context }) => {
  const sheet = page.getByRole('dialog', { name: NEWS_WORDS.title });
  await page.goto(site.url);
  await title(page);
  await kept(page);
  site.release = 'second';
  await page.reload();
  await title(page);
  await expect(page.getByTestId('fresh')).toBeVisible({ timeout: 60_000 });
  // A save from before there were notes. The page that is open keeps its own hands off it, as it is later than what that page holds.
  await page.evaluate(([key, text]) => { localStorage.setItem(key, text); }, [KEY, JSON.stringify({ ...newProfile(), news: [] })] as const);
  await expect(sheet).toHaveCount(0);

  await takeOver(page, 'second');
  await expect(sheet).toBeVisible({ timeout: 60_000 });
  await tap(page, 'news-close');
  await expect(sheet).toHaveCount(0);
  await expect.poll(async () => (await saved(page)).news.length).toBe(READ.length);

  await page.close();
  site.down = true;
  const again = await context.newPage();
  await again.goto(site.url);
  await title(again);
  expect(await release(again)).toBe('second');
  await expect(again.getByRole('dialog', { name: NEWS_WORDS.title })).toHaveCount(0);
});

test('a new version takes over by itself once the game has been closed', async ({ page, site, context }) => {
  await page.goto(site.url);
  await title(page);
  await kept(page);
  site.release = 'second';
  await page.reload();
  await expect(page.getByTestId('fresh')).toBeVisible({ timeout: 60_000 });
  await page.close();
  site.down = true;
  // Chromium takes a moment to see that the page is gone. A page that is open on the old release keeps it, so each try has a page of its own.
  await expect(async () => {
    const again = await context.newPage();
    try {
      await again.goto(site.url);
      expect(await release(again)).toBe('second');
      await title(again);
    } finally { await again.close(); }
  }).toPass();
});

for (const [broken, says] of [['breaking', 'Something broke'], ['blind', 'The game could not start'], ['dead', 'Could not load.']] as const) {
  test(`"Try again" gets away from a release that is ${broken}, and keeps the save`, async ({ page, site }) => {
    await page.goto(site.url);
    await title(page);
    await kept(page);
    await page.evaluate(() => { localStorage.setItem('mark', 'kept'); });
    site.release = broken;
    await page.reload();
    await takeOver(page, broken);
    await expect(page.getByText(says)).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('Clear the save')).toHaveCount(0);

    // Without a net the kept game stays, broken or not: there is nothing to put in its place.
    site.down = true;
    await page.getByRole('button', { name: 'Try again' }).tap();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeEnabled({ timeout: 60_000 });
    await expect(page.getByText(says)).toBeVisible();
    await expect(page.getByText('Clear the save')).toHaveCount(0);

    site.down = false;
    site.release = 'second';
    await expect(async () => {
      // The first tap on the one that is blind only starts the same game again.
      await page.getByRole('button', { name: 'Try again' }).tap({ timeout: 2000 }).catch(() => undefined);
      expect(await release(page)).toBe('second');
    }).toPass();
    await title(page);
    expect(await page.evaluate(() => localStorage.getItem('mark'))).toBe('kept');
    await kept(page);
  });
}

test('the save is only blamed once the newest release has broken too, and not for what broke before, and can then be cleared', async ({ page, site }) => {
  const clear = page.getByText('Clear the save'), again = page.getByRole('button', { name: 'Try again' });
  await page.goto(site.url);
  await title(page);
  await kept(page);
  await tap(page, 'start');
  await tap(page, 'letter');
  site.release = 'breaking';
  await page.reload();
  await takeOver(page, 'breaking');
  await expect(again).toBeVisible({ timeout: 60_000 });
  site.release = 'second';
  await again.tap();
  await title(page);
  await kept(page);

  site.release = 'worse';
  await page.reload();
  await takeOver(page, 'worse');
  await expect(again).toBeVisible({ timeout: 60_000 });
  expect(await release(page)).toBe('worse');
  await expect(clear).toHaveCount(0);
  await again.tap();
  await expect(clear).toBeVisible({ timeout: 60_000 });

  const before = await saved(page);
  expect([before.orchards, openRun(before)?.phase]).toEqual([1, 'work']);
  await clear.tap();
  // Half a second has to go by between the two, or the second counts as a slip.
  await page.waitForTimeout(700);
  await Promise.all([page.waitForEvent('load'), page.getByText('Really lose everything?').tap()]);
  // Nothing is new to whoever has just cleared the save.
  expect(await saved(page)).toEqual({ ...newProfile(), news: READ });
});

test('going back to an earlier release finds all its files, also after two windows', async ({ page, site, context }) => {
  await page.goto(site.url);
  await title(page);
  await kept(page);
  const other = await context.newPage();
  await other.goto(site.url);
  site.release = 'second';
  await page.reload();
  await takeOver(page, 'second');
  await title(page);
  site.release = 'first';
  await page.reload();
  await expect(page.getByTestId('fresh')).toBeVisible({ timeout: 60_000 });
  await other.close();
  await page.reload();
  await title(page);
  const sizes = (): Promise<number[]> => releases(page);
  await page.waitForTimeout(1000);
  const [first, second] = await sizes();
  expect(first).toBeGreaterThan(5);
  expect(first).toBe(second);
});

test('what was dropped is fetched again at once, also while another window holds on to the old worker', async ({ page, site, context }) => {
  await page.goto(site.url);
  await title(page);
  await kept(page);
  const other = await context.newPage();
  await other.goto(site.url);
  await title(other);
  await page.goto(`${site.url}?fresh`);
  await title(page);
  const whole = async (): Promise<number> => Math.max(0, ...await releases(page));
  const all = /"files":\{[^}]*\}/.exec(readFileSync('dist/sw.js', 'utf8'))?.[0].match(/sha256-/g)?.length ?? 0;
  expect(all).toBeGreaterThan(20);
  await expect.poll(whole, { timeout: 60_000 }).toBeGreaterThanOrEqual(all);
  await other.close();
  site.down = true;
  await page.goto('about:blank');
  await page.goto(site.url);
  await title(page);
});

test('the link that starts afresh drops what was kept, and not the save', async ({ page, site }) => {
  await page.goto(site.url);
  await title(page);
  await kept(page);
  await page.evaluate(() => { localStorage.setItem('mark', 'kept'); });
  site.release = 'second';
  await page.goto(`${site.url}?fresh`);
  await page.waitForURL(site.url);
  await title(page);
  expect(await release(page)).toBe('second');
  expect(await page.evaluate(() => localStorage.getItem('mark'))).toBe('kept');
});

const recordings = (page: Page): Promise<number> => page.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('trufflewick-sound ')) return (await (await caches.open(name)).keys()).length; return 0; });
test('music and voices that did not come are fetched once there is a net again', async ({ page, site }) => {
  site.sound = 'sound/voice-letter.mp3?v=1';
  await page.goto(site.url);
  await title(page); await kept(page);
  site.down = true;
  const failed = page.waitForEvent('console', { predicate: (said) => said.type() === 'error', timeout: 5000 }).catch(() => null);
  await page.locator('main').tap({ position: { x: 5, y: 5 } });
  await failed;
  expect(await recordings(page)).toBe(0);
  site.down = false;
  await page.evaluate(() => { window.dispatchEvent(new Event('online')); });
  await expect.poll(() => recordings(page), { timeout: 20_000 }).toBe(1);
});
test('music and voices are fetched after the first touch, and play without a net', async ({ page, site }) => {
  site.sound = 'sound/voice-letter.mp3?v=1';
  const heard = (): string[] => site.asked.filter((name) => name.startsWith('sound/'));
  await page.goto(site.url);
  await title(page); await kept(page);
  expect(heard()).toEqual([]);
  await page.locator('main').tap({ position: { x: 5, y: 5 } });
  await expect.poll(() => recordings(page), { timeout: 60_000 }).toBe(1);
  expect(heard()).toEqual(['sound/voice-letter.mp3']);
  site.down = true;
  await page.goto('about:blank'); await page.goto(site.url);
  await title(page);
  expect(await page.evaluate(async () => (await (await fetch('sound/voice-letter.mp3?v=1')).arrayBuffer()).byteLength)).toBe(TONE.length);
  await tap(page, 'start');
  await expect(page.getByTestId('letter')).toBeVisible();
});

const inBay = async (page: Page): Promise<void> => { await page.addInitScript((news) => { const key = 'trufflewick.profile.1', now = JSON.parse(localStorage.getItem(key) ?? '{"version":5}') as Record<string, unknown>; localStorage.setItem(key, JSON.stringify({ ...now, place: 'plenty', feats: { gisborne: { bestKg: 21, wins: 1 } }, news })); }, READ); };
const pictures = (page: Page): Promise<number> => page.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('trufflewick-places ')) return (await (await caches.open(name)).keys()).length; return 0; });
/** How many pictures the release lists apart under this name. */
const listed = (name: string): number => new RegExp(`"${name}":\\{[^}]*\\}`).exec(readFileSync('dist/sw.js', 'utf8'))?.[0].match(/sha256-/g)?.length ?? 0;
/** A visit in which it faces whoever holds the camera, and then turns away. */
const TURNS = Array.from({ length: 500 }, (_, seed) => seed).find((seed) => { const [first, second] = momentsOf(seed); return first?.facing === true && !first.wary && second?.facing === false; }) ?? 0;
/** An orchard with this animal by it, unless the page has a save already. It is seen in its stills, unless it is to move. */
const visited = async (page: Page, kind: Kind, calm = true): Promise<void> => { const run = newGame(5); run.season = 1; run.wild.visit = { kind, seed: calm ? 21 : TURNS }; await page.addInitScript((text) => { localStorage.setItem('trufflewick.profile.1', text); }, JSON.stringify({ ...withRun({ ...newProfile(), settings: { ...newProfile().settings, calm } }, run), news: READ })); };
test('all the wild animals but those of Manjimup and Quercy are fetched with the first that comes, and another kind then comes without a net', async ({ page, site, context }) => {
  await page.goto(site.url); await title(page); await kept(page); expect(await pictures(page)).toBe(0); expect(site.asked.filter((name) => /wild-(?!post)/.test(name))).toEqual([]);
  await visited(page, 'weka'); await page.reload(); await title(page); await tap(page, 'continue'); await expect(page.getByTestId('visitor').locator('img')).toBeVisible();
  const others = PLACE_IDS.filter((place) => place !== 'manjimup' && place !== 'quercy'), all = listed('wild'); expect(all).toBe(LIVING.filter((kind) => others.some((place) => (PLACES[place].wild as readonly Kind[]).includes(kind))).length * 5 + others.length); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(all);
  await page.close(); site.down = true;
  const again = await context.newPage(); await visited(again, 'pukeko'); await again.goto(site.url); await title(again); await tap(again, 'continue');
  await tap(again, 'visitor'); await tap(again, 'aim');
  const seen = again.locator('.view img'); await expect(seen).toHaveAttribute('src', /wild-pukeko/); expect(await seen.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(300);
});
test('an animal that moves is fetched when one comes by, and then moves without a net', async ({ page, site, context }) => {
  const moving = (): readonly string[] => site.asked.filter((name) => name.includes('moving-')), count = PLACES.gisborne.wild.reduce((sum, kind) => sum + listed(`moving-${kind}`), 0); expect(listed('moving-fantail')).toBe(3);
  await page.goto(site.url); await title(page); await kept(page); expect(moving()).toEqual([]);
  await visited(page, 'pukeko', false); await page.reload(); await title(page); await tap(page, 'continue'); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(listed('wild') + count); expect(moving().filter((name) => name.includes('kangaroo'))).toEqual([]);
  await page.close(); site.down = true;
  const again = await context.newPage(); await visited(again, 'fantail', false); await again.goto(site.url); await title(again); await tap(again, 'continue'); await expect(again.getByTestId('visitor').locator('canvas')).toHaveAttribute('data-frame', /^face/);
  await tap(again, 'visitor'); await tap(again, 'aim'); const frame = again.locator('.view canvas'), first = await frame.getAttribute('data-frame'); expect(first).toMatch(/^face/); await expect.poll(() => frame.getAttribute('data-frame')).toMatch(/^away/);
  await tap(again, 'shoot'); await expect(again.getByRole('dialog', { name: 'The picture' })).toBeVisible(); const seen = await frame.getAttribute('data-frame'); await again.waitForTimeout(1_000); expect(await frame.getAttribute('data-frame')).toBe(seen);
});
test('the animals of Manjimup come with its pictures, and one can be photographed there without a net', async ({ page, site, context }) => {
  const south = async (one: Page): Promise<void> => { const run = reach(({ phase, season }) => phase === 'work' && season > 0); run.wild.visit = { kind: 'parrot', seed: 21 }; await one.addInitScript((text) => { localStorage.setItem('trufflewick.profile.1', text); }, JSON.stringify({ ...withRun({ ...newProfile(), place: 'manjimup', settings: { ...newProfile().settings, calm: true } }, run), news: READ, feats: { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 21, wins: 1 }, canterbury: { bestKg: 31, wins: 1 } } })); };
  await page.goto(site.url); await title(page); await kept(page); expect(site.asked.filter((name) => /wild-(?!post)/.test(name))).toEqual([]);
  await south(page); await page.reload(); await title(page); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(listed('plenty') + listed('canterbury') + listed('manjimup') + listed('cabbage'));
  await page.close(); site.down = true;
  const again = await context.newPage(); await south(again); await again.goto(site.url); await title(again); await tap(again, 'continue');
  // It sits on a branch, and none of the other wild ones have ever been fetched.
  const post = again.getByTestId('post'); await expect(post).toBeVisible(); await expect.poll(() => post.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(0); await tap(again, 'visitor'); await tap(again, 'aim');
  const seen = again.locator('.view img'); await expect(seen).toHaveAttribute('src', /wild-parrot/); expect(await seen.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(200);
});
test('the box, the strip and Sterling Vance come with the pictures of Manjimup, and are seen there without a net', async ({ page, site, context }) => {
  const won = { bestKg: 31, wins: 1 }, at = async (one: Page, wanted: (state: GameState) => boolean): Promise<void> => { await one.addInitScript((text) => { localStorage.setItem('trufflewick.profile.1', text); }, JSON.stringify({ ...withRun({ ...newProfile(), place: 'manjimup' }, reach(wanted)), news: READ, feats: { gisborne: won, plenty: won, canterbury: won } })); };
  const theirs = (): readonly string[] => site.asked.filter((name) => /face-sterling|icon-(?:send|fill|mow|forest)/.test(name));
  await page.goto(site.url); await title(page); await kept(page); expect(theirs()).toEqual([]);
  await at(page, ({ phase }) => phase === 'work'); await page.reload(); await title(page); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(listed('plenty') + listed('canterbury') + listed('manjimup') + listed('cabbage')); expect(theirs()).toHaveLength(10);
  await page.close(); site.down = true;
  for (const [, wanted, go, where, count] of PAINTED) { const again = await context.newPage(); await at(again, wanted); await again.goto(site.url); await title(again); await tap(again, 'continue'); await awake(again); await go(again); await painted(again, where, count); await again.close(); }
});
test('Sterling Vance is seen at Quercy without a net, though the pictures of Manjimup never came', async ({ page, site, context }) => {
  const at = async (one: Page): Promise<void> => { const run = winter({ mornings: 0 }); begin(run, 'winter'); await one.addInitScript((text) => { localStorage.setItem('trufflewick.profile.1', text); }, JSON.stringify({ ...withRun({ ...newProfile(), place: 'quercy' }, run), news: READ, feats: { manjimup: { bestKg: 31, wins: 1 } } })); };
  await page.goto(site.url); await title(page); await kept(page);
  await at(page); await page.reload(); await title(page); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(listed('quercy'));
  await page.close(); site.down = true;
  const again = await context.newPage(); await at(again); await again.goto(site.url); await title(again); await tap(again, 'continue'); await awake(again);
  await painted(again, '.over .face img', 1);
});
test('the second orchard is fetched only by whoever may go there, and is then played without a net', async ({ page, site, context }) => {
  await page.goto(site.url); await title(page); await kept(page); expect(await pictures(page)).toBe(0);
  await inBay(page); await page.reload(); await title(page);
  const all = listed('plenty'); expect(all).toBeGreaterThan(40);
  await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(all);
  await page.close(); site.down = true;
  const again = await context.newPage(); await inBay(again); await again.goto(site.url); await title(again);
  await tap(again, 'start'); await tap(again, 'letter'); await tap(again, 'end'); await tap(again, 'card-0');
  await expect(again.locator('main')).toHaveAttribute('data-phase', 'work');
});
test('the island is fetched only by whoever may go there, and an evening there is then played without a net', async ({ page, site, context }) => {
  const may = async (one: Page): Promise<void> => { await one.addInitScript((news) => { const won = { bestKg: 31, wins: 1 }; if (localStorage.getItem('may') !== null) return; localStorage.setItem('may', 'yes'); localStorage.setItem('trufflewick.profile.1', JSON.stringify({ version: 10, feats: { gisborne: won, plenty: won, canterbury: won }, news })); }, READ); };
  const cached = (one: Page): Promise<readonly string[]> => one.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('trufflewick-places ')) return (await (await caches.open(name)).keys()).map(({ url }) => url); return []; });
  /** Which songs lie ready, once the first touch has sent the worker for them. */
  const songs = (one: Page): Promise<readonly string[]> => one.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('trufflewick-sound ')) return (await (await caches.open(name)).keys()).flatMap(({ url }) => /music-(\w+)/.exec(url)?.[1] ?? []).sort(); return []; });
  const touch = (one: Page): Promise<void> => one.locator('main').tap({ position: { x: 5, y: 5 } });
  await page.goto(site.url); await title(page); await kept(page); expect(await pictures(page)).toBe(0);
  await touch(page); await expect.poll(() => songs(page), { timeout: 60_000 }).toEqual(['cold', 'hunt', 'title', 'warm']);
  await may(page); await page.reload(); await title(page); const all = listed('plenty') + listed('canterbury') + listed('manjimup') + listed('cabbage'); expect(listed('cabbage')).toBeGreaterThan(25); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBe(all); expect((await cached(page)).filter((name) => name.includes('wild-puffin'))).toHaveLength(5);
  await touch(page); await expect.poll(() => songs(page), { timeout: 60_000 }).toEqual(['cabbage', 'canterbury', 'cold', 'hunt', 'manjimup', 'plenty', 'title', 'warm']);
  await page.close(); site.down = true;
  const again = await context.newPage(); await again.goto(site.url); await title(again); await toIsland(again);
  await expect(again.getByTestId('start')).toHaveText('To the island'); await tap(again, 'start'); await tap(again, 'arrive'); await tap(again, 'read'); await expect(again.getByTestId('dig')).toBeVisible();
});
test('without a net and without its pictures the second orchard says so, and Gisborne still opens', async ({ page, site, context }) => {
  await page.goto(site.url); await title(page); await kept(page); await page.close(); site.down = true;
  const again = await context.newPage(); await inBay(again); await again.goto(site.url);
  await expect(again.getByTestId('again')).toBeVisible({ timeout: 60_000 }); await expect(again.getByTestId('again')).toContainText('The pictures of this place did not come');
  await again.locator('[data-testid=place-gisborne]').tap(); await expect(again.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
});
test('a test game is fetched by nobody else, goes on without a net, and leaves the real save alone while a new version comes', async ({ page, site, context }) => {
  const REAL = 'trufflewick.profile.1', of = (one: Page): Promise<string | null> => one.evaluate((key) => localStorage.getItem(key), REAL), lies = (one: Page): Promise<boolean> => one.evaluate(async () => { for (const name of await caches.keys()) if (name.startsWith('trufflewick-places ')) return (await (await caches.open(name)).keys()).some(({ url }) => url.includes('/assets/trial-')); return false; });
  await page.goto(site.url); await title(page); await kept(page); await tap(page, 'start'); await tap(page, 'letter'); const real = await of(page); expect(real).not.toBeNull();
  expect(site.asked.filter((name) => name.includes('trial-'))).toEqual([]);
  await page.goto(`${site.url}?test=plenty&year=4`); await expect(page.locator('main')).toHaveAttribute('data-phase', 'work', { timeout: 60_000 }); await expect.poll(() => lies(page), { timeout: 60_000 }).toBe(true); await expect.poll(() => pictures(page), { timeout: 60_000 }).toBeGreaterThanOrEqual(listed('plenty') + listed('trial')); expect(await of(page)).toBe(real);
  // A new version comes, and is taken from within the test game.
  site.release = 'second'; await page.reload(); await title(page); await takeOver(page, 'second'); await title(page); expect(new URL(page.url()).searchParams.has('test')).toBe(true); await expect(page.locator('#trial')).toBeVisible(); await expect(page.getByTestId('continue')).toBeVisible(); expect(await of(page)).toBe(real);
  await page.close(); site.down = true;
  const again = await context.newPage(); await again.goto(`${site.url}?test=bay&year=6&season=autumn`); await expect(again.locator('main')).toHaveAttribute('data-phase', 'work', { timeout: 60_000 }); expect(await of(again)).toBe(real);
  await again.goto(site.url); await title(again); await expect(again.locator('#trial')).toHaveCount(0); await tap(again, 'continue'); await expect(again.locator('main')).toHaveAttribute('data-phase', 'work'); expect(openRun(JSON.parse(await of(again) ?? '') as Profile)?.seed).toBe(openRun(JSON.parse(real ?? '') as Profile)?.seed);
});
