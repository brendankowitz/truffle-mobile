/** The advisers live: they talk, blink and look about. Nothing else on the page moves for it, and nothing is seen of how it is done. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { newProfile } from '@progress/profile';
import frames from '../../design/art/frames.json' with { type: 'json' };
import { SLIP_MS } from '../../src/app/slips';
import { job, press, tab } from './playing';
import { after, at, goOn } from './saves';

const FRAMES = frames as unknown as Readonly<Record<string, readonly number[]>>;
const SIZES = [{ width: 390, height: 844, large: false }, { width: 360, height: 640, large: true }] as const;
/** What the page is told in place of chance. When they talk, under a half is the one mouth and above it the other. Later a glance is under 0.3, and a smile under 0.55. No chance is as great as the last one, which makes them wait a minute and a half before the first word. */
const FLAT = 0.1, ROUND = 0.7, GLANCE = 0.1, SMILE = 0.4, LONG = 1_000;
const chance = (page: Page, value: number): Promise<void> => page.evaluate((to) => { (window as unknown as { roll: number }).roll = to; }, value);
const settings = { ...newProfile().settings };

/** Where each picture of a face came from. */
type Files = Readonly<Record<string, string>>;
/** Opens the game with a clock that stands still once somebody is there to talk, so that everything can be looked at. */
async function stopped(page: Page, run: GameState, how: Partial<typeof settings> = {}): Promise<Files> {
  const files: Record<string, string> = {};
  page.on('requestfinished', (asked) => { const url = asked.url(), name = /\/(face-[a-z]+-[a-z]+)-[^/]*$/.exec(url)?.[1]; if (name !== undefined) files[name] = url; });
  await page.clock.install();
  await page.addInitScript((to) => { const scope = window as unknown as { roll: number }; scope.roll = to; Math.random = () => scope.roll; }, LONG);
  await goOn(page, run, { settings: { ...settings, ...how } });
  await expect(face(page).locator('img')).toHaveCount(how.calm === true ? 1 : 6, { timeout: 20_000 });
  // The sheet has come up, and the cards on it.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity).map(({ finished }) => finished)));
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 500);
  await chance(page, FLAT);
  await page.clock.fastForward(120_000);
  return files;
}
/** The one on the sheet, if there is one, and else the one in the tip. */
const face = (page: Page): Locator => page.locator('.over .face, .dock:not([inert]) .face');
/** Which picture is seen: its name, or `made` for one that was put together here. */
const seen = (page: Page): Promise<string> => face(page).evaluate((box) => { const all = [...box.querySelectorAll('img')].filter((one) => getComputedStyle(one).visibility === 'visible'); if (all.length !== 1) throw new Error(`${all.length} pictures at once`); return /(look|blink|talk)-[^/]*$/.exec(all[0]?.src ?? '')?.[1] ?? 'made'; });
/** Goes on until that pose is seen. No pose is shorter than a step, and to skip in place of running saves the frames of the land. */
async function until(page: Page, pose: string): Promise<void> {
  for (let ms = 0; ms < 60_000; ms += 80) { if (await seen(page) === pose) return; await page.clock.fastForward(80); }
  throw new Error(`There is no ${pose}`);
}
const shot = async (page: Page): Promise<string> => (await face(page).screenshot()).toString('base64');
/** By how much the pixel differs that differs most, in the whole picture or in so much of it from the top. */
const apart = (page: Page, one: string, other: string, part = 1): Promise<number> => page.evaluate(async ([both, share]) => {
  const [a, b] = await Promise.all(both.map(async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; const on = canvas.getContext('2d'); on?.drawImage(image, 0, 0); return on?.getImageData(0, 0, image.width, image.height).data; }));
  if (a === undefined || b === undefined || a.length !== b.length) throw new Error('The pictures are not of one size');
  return a.slice(0, a.length * share).reduce((most, value, i) => Math.max(most, Math.abs(value - (b[i] ?? 0))), 0);
}, [[one, other], part] as const);
/** What the picture at rest looks like with the patch in it, pixel for pixel from the files, shown by the browser as it shows that one. */
async function wanted(page: Page, files: Files, who: string, pose: string): Promise<string> {
  await face(page).evaluate(async (box, [look, strip, patch]) => {
    const load = async (url: string): Promise<HTMLImageElement> => { const image = new Image(); image.src = url; await image.decode(); return image; };
    const canvas = document.createElement('canvas'), on = canvas.getContext('2d'), [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0] = patch, first = box.querySelector('img');
    if (on === null || first === null) throw new Error('There is no face');
    canvas.width = canvas.height = 440;
    on.drawImage(await load(look), 0, 0); on.clearRect(left, top, w, h); on.drawImage(await load(strip), x, y, w, h, left, top, w, h);
    const whole = first.cloneNode() as HTMLImageElement; whole.src = canvas.toDataURL(); whole.className = 'wanted'; whole.style.visibility = 'visible'; await whole.decode();
    // Alone, as at the round corners two on top of each other are darker.
    for (const one of box.querySelectorAll('img')) { one.dataset['was'] = one.style.visibility; one.style.visibility = 'hidden'; }
    box.append(whole);
  }, [files[`face-${who}-look`] ?? '', files[`face-${who}-more`] ?? '', FRAMES[`face-${who}-more:${pose}`] ?? []] as const);
  const picture = await shot(page);
  await face(page).evaluate((box) => { box.querySelector('.wanted')?.remove(); for (const one of box.querySelectorAll('img')) one.style.visibility = one.dataset['was'] ?? ''; });
  return picture;
}

/** Everybody where they may smile: on a sheet, and small in the tip. */
const GLAD = { ferris: at('cabbage'), okafor: at('won'), pip: at('limed'), trevor: after(newGame(5), { type: 'job', job: 'lime', blocks: [0, 1] }) } as const;
// As phones have them. With 2.625 no edge of the box lies on a whole pixel.
for (const fine of [2, 2.625, 3]) test.describe(`${fine} pixels to a point`, () => {
  test.use({ deviceScaleFactor: fine });
  for (const [who, run] of Object.entries(GLAD)) test(`${who} changes only where a patch lies, without a ghost or a seam`, async ({ page }) => {
    test.slow();
    const files = await stopped(page, run);
    await until(page, 'look');
    const rest = await shot(page);
    const same = async (pose: string): Promise<void> => {
      const now = await shot(page);
      expect(await apart(page, now, rest), `${pose} is seen`).toBeGreaterThan(40);
      expect(await apart(page, now, await wanted(page, files, who, pose)), pose).toBeLessThanOrEqual(2);
      // No patch reaches up there, so nothing may have moved or become less sharp.
      expect(await apart(page, now, rest, 0.25), `above ${pose}`).toBeLessThanOrEqual(2);
    };
    await chance(page, ROUND); await until(page, 'made'); await same('talk2');
    await chance(page, GLANCE); await until(page, 'look'); await until(page, 'blink'); await until(page, 'made'); await same('glance');
    // Only a blink comes after it.
    await until(page, 'blink'); await until(page, 'look');
    await chance(page, SMILE); await until(page, 'blink'); await until(page, 'made'); await same('smile');
    await until(page, 'look');
    expect(await apart(page, await shot(page), rest)).toBe(0);
  });
});

/** The places of all that can be pressed or read. */
const boxes = (page: Page): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll('main :is(button, p, b, small, em, h2, h3, .face, .sheet, .dock)')].map((one) => { const { left, top, width, height } = one.getBoundingClientRect(); return `${one.tagName} ${one.className} ${[left, top, width, height].join()}`; }));
for (const { width, height, large } of SIZES) test.describe(`${width}x${height}${large ? ' with larger text' : ''}`, () => {
  test.use({ viewport: { width, height } });
  for (const [name, run] of [['a sheet', at('pigs')], ['the tip', at('limed')]] as const) {
    test(`nothing moves its place while somebody lives on ${name}`, async ({ page }) => {
      await stopped(page, run, { large });
      const was = await boxes(page), met = new Set<string>();
      for (let i = 0; i < 160; i += 1) { met.add(await seen(page)); expect(await boxes(page)).toEqual(was); await page.clock.fastForward(80); }
      expect([...met].sort()).toEqual(['blink', 'look', 'made', 'talk']);
    });
    test(`nothing moves at all with less movement on ${name}`, async ({ page }) => {
      await stopped(page, run, { large, calm: true });
      const was = await shot(page);
      for (let i = 0; i < 20; i += 1) { await page.clock.fastForward(1_000); expect(await seen(page)).toBe('look'); }
      expect(await apart(page, await shot(page), was)).toBe(0);
    });
  }
  test('the evening cards come up in their places, one after the other, and can be read before a tap counts', async ({ page, browserName }) => {
    // A page that has so much to do that the half second is over before it shows the cards for the first time. That is when the fade begins.
    await page.addInitScript((busy) => {
      const met: { free: boolean; seen: number[] }[] = [];
      (window as unknown as { met: typeof met }).met = met;
      const look = (): void => { const cards = [...document.querySelectorAll('.cards button')]; if (cards.length > 0) met.push({ free: !document.documentElement.hasAttribute('data-settling'), seen: cards.map((card) => Number(getComputedStyle(card).opacity)) }); };
      new MutationObserver((_, all) => { if (document.querySelector('.cards button') === null) return; all.disconnect(); const until = performance.now() + busy; while (performance.now() < until); }).observe(document, { subtree: true, childList: true });
      new MutationObserver(look).observe(document, { subtree: true, attributeFilter: ['data-settling'] });
      const frame = (): void => { look(); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
    }, SLIP_MS + 100);
    await goOn(page, at('evening'), { settings: { ...settings, large } });
    const places = await page.locator('.cards button').evaluateAll((all) => all.map((card) => card.getAnimations().flatMap((one) => (one.effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame)).filter((key) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity'].includes(key)))));
    expect(places.flat(), 'nothing but how clear they are').toEqual([]);
    const met = (): Promise<{ free: boolean; seen: number[] }[]> => page.evaluate(() => (window as unknown as { met: { free: boolean; seen: number[] }[] }).met);
    await expect.poll(async () => (await met()).at(-1)?.seen).toEqual([1, 1]);
    const free = (await met()).filter((one) => one.free);
    // It was early enough to catch them on their way. Safari counts from when they came and not from when they were first shown, so there it is over by then.
    if (browserName === 'chromium') expect(Math.min(...free.flatMap(({ seen }) => seen))).toBeLessThan(1);
    for (const { seen } of free) { expect(Math.min(...seen)).toBeGreaterThanOrEqual(0.4); expect(seen[1]).toBeLessThanOrEqual(seen[0] ?? 0); }
  });
});

test('new words come into the tip softly, and the same words once only', async ({ page }) => {
  // Counted from before the game starts.
  await page.addInitScript(() => { const came: string[] = [], proto = Element.prototype as unknown as { animate: (...how: unknown[]) => unknown }, { animate } = proto; (window as unknown as { came: string[] }).came = came; proto.animate = function (this: Element, ...how) { came.push(`${this.closest('.advice')?.textContent ?? ''}|${JSON.stringify(how[0])}`); return Reflect.apply(animate, this, how); }; });
  const came = (): Promise<string[]> => page.evaluate(() => (window as unknown as { came: string[] }).came), talks = async (): Promise<boolean> => { for (let i = 0; i < 20; i += 1) { if (['talk', 'made'].includes(await seen(page))) return true; await page.waitForTimeout(50); } return false; };
  await goOn(page, at('limed'));
  await expect.poll(talks).toBe(true);
  expect(await came()).toEqual([expect.stringMatching(/Time to plant\.\|\[\{"opacity":0\},\{"opacity":1\}\]$/)]);
  await expect.poll(talks).toBe(false);
  // The tip makes way for the picking of blocks, and is back with what it said before.
  await tab(page, 'Ground'); await press(page.getByTestId('job-plant'));
  await expect(page.getByTestId('advice')).toHaveCount(0);
  await press(page.getByRole('button', { name: 'Back', exact: true }));
  await expect(face(page).locator('img')).toHaveCount(6);
  expect(await talks()).toBe(false);
  await tab(page, 'Farm');
  expect(await came()).toHaveLength(1);
  await job(page, 'plant');
  await expect.poll(async () => (await came()).length).toBe(2);
  expect((await came())[1]).not.toContain('Time to plant');
});

test('nothing runs on a hidden page', async ({ page }) => {
  await stopped(page, at('pigs'));
  await until(page, 'talk');
  const hide = (hidden: boolean): Promise<void> => page.evaluate((to) => { Object.defineProperty(document, 'hidden', { value: to, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  await page.evaluate(() => { const scope = window as unknown as { changes: number }; scope.changes = 0; new MutationObserver((all) => { scope.changes += all.length; }).observe(document.querySelector('.over .face') ?? document.body, { subtree: true, attributes: true, childList: true }); });
  await hide(true);
  expect(await seen(page)).toBe('look');
  const changes = (): Promise<number> => page.evaluate(() => (window as unknown as { changes: number }).changes), was = await changes();
  for (let i = 0; i < 20; i += 1) await page.clock.fastForward(200);
  expect(await changes()).toBe(was);
  await hide(false);
  await until(page, 'talk');
});
