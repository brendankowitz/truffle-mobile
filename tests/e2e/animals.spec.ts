/** The animals move where one of them is chosen and where one lives. Nothing else on the page moves for it, and nothing is seen of how it is done. */
import { writeFile } from 'node:fs/promises';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { COMPANIONS, type Companion } from '@game/content';
import type { GameState } from '@game/state';
import { newProfile } from '@progress/profile';
import { apart, beat, boxes, chance, fix, FRAMES, halt, hide, stands } from './living';
import { tab, tap } from './playing';
import { at, goOn, type Moment } from './saves';

const SIZES = [{ width: 390, height: 844, large: false }, { width: 360, height: 640, large: true }] as const;
/** In the order in which they are made, and so lie on each other. */
const POSES = ['tail1', 'tail2', 'blink', 'blink+tail1', 'tilt1', 'tilt2', 'tilt3'];
/** Told in place of chance: the one that is looked at wags, only blinks, or tilts its head. */
const WAG = 0.1, BLINK = 0.5, TILT = 0.9;
const HOME = '.kennel', LARGE = '.about > :not(.away) .animal', tile = (who: string): string => `[data-testid=who-${who}] .animal`;

const having = (moment: Moment, who: Companion | null): GameState => { const run = at(moment); return { ...run, dog: who === null || run.dog === null ? null : { ...run.dog, name: who } }; };
/** Opens the Kennel, or the box by the road, and stops the clock once so many pictures have been made there. */
async function open(page: Page, run: GameState, many: number, how: { readonly large?: boolean; readonly calm?: boolean } = {}): Promise<void> {
  await fix(page, how.calm === true);
  await goOn(page, run, { settings: { ...newProfile().settings, ...how } });
  if (run.phase === 'evening') await tap(page, 'card-1'); else await tab(page, 'Kennel');
  await expect(page.locator(':is(.panel, .box) .poses img')).toHaveCount(many, { timeout: 40_000 });
  // With less movement there is nothing to be made, so the count alone is right before anybody is there.
  if (how.calm === true) { await expect(page.locator(':is(.panel, .box) :is(.animal, .kennel)').first()).toBeVisible(); if (run.dog !== null) await stands(page, run.dog.name); }
  await halt(page, BLINK);
}
/** What is seen there. */
const seen = (page: Page, where: string): Promise<string> => page.locator(where).evaluate((box, poses) => {
  const all = [...box.querySelectorAll('img')].filter((one) => getComputedStyle(one).visibility === 'visible'), layer = [...box.querySelectorAll('.poses img')];
  if (all[0] === undefined || all.length > 1) throw new Error(`${all.length} pictures at once`);
  return !layer.includes(all[0]) ? 'rest' : layer.length === 1 ? 'blink' : poses[layer.indexOf(all[0])] ?? '';
}, POSES);
/** Goes on until that pose is seen. Whatever they do comes round again long before. */
async function until(page: Page, where: string, pose: string): Promise<void> {
  for (let i = 0; i < 40; i += 1) { if (await seen(page, where) === pose) return; await beat(page); }
  throw new Error(`There is no ${pose}`);
}
/** What is on the page where the picture at rest lies, whether that is seen or not. */
async function shot(page: Page, where: string): Promise<string> {
  const clip = await page.locator(`${where} > img`).first().evaluate((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return { x, y, width, height }; });
  return (await page.screenshot({ clip })).toString('base64');
}
/** Pictures for whoever looks into it. */
const keep = async (info: TestInfo, pictures: Readonly<Record<string, string>>): Promise<void> => { for (const [name, picture] of Object.entries(pictures)) await writeFile(info.outputPath(`${name}.png`), picture, 'base64'); };
/** Where the strip of the one that is looked at came from. */
const strips = new WeakMap<Page, string>();
/** What the picture at rest looks like with those patches in it, pixel for pixel from the files, shown by the browser as it shows that one. */
async function wanted(page: Page, where: string, who: string, pose: string): Promise<string> {
  await page.locator(where).evaluate(async (box, [strip, patches]) => {
    const load = async (url: string): Promise<HTMLImageElement> => { const image = new Image(); image.src = url; await image.decode(); return image; };
    const canvas = document.createElement('canvas'), on = canvas.getContext('2d'), rest = box.querySelector('img');
    if (on === null || rest === null) throw new Error('There is no animal');
    canvas.width = canvas.height = 400;
    on.drawImage(await load(rest.src), 0, 0);
    const from = await load(strip);
    for (const [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0] of patches) { on.clearRect(left, top, w, h); on.drawImage(from, x, y, w, h, left, top, w, h); }
    for (const one of box.querySelectorAll('img')) { one.dataset['was'] = one.style.visibility; one.style.visibility = 'hidden'; }
    // In its own place, and not in the layer with the poses, which may be the one that is wrong.
    rest.dataset['from'] = rest.src; rest.src = canvas.toDataURL(); rest.style.visibility = 'visible'; await rest.decode();
  }, [strips.get(page) ?? '', pose.split('+').map((one) => FRAMES[`idle-${who}:${one}`] ?? [])] as const);
  const picture = await shot(page, where);
  await page.locator(where).evaluate(async (box) => { const rest = box.querySelector('img'); if (rest !== null) { rest.src = rest.dataset['from'] ?? ''; await rest.decode(); } for (const one of box.querySelectorAll('img')) one.style.visibility = one.dataset['was'] ?? ''; });
  return picture;
}

// As phones have them. With 2.625 no edge of the box lies on a whole pixel.
for (const fine of [2.625, 3]) test.describe(`${fine} pixels to a point`, () => {
  test.use({ deviceScaleFactor: fine });
  for (const who of [...COMPANIONS, 'biscotti'] as const) test(`the ${who} changes only where a patch lies, without a ghost or a seam`, async ({ page }, info) => {
    test.slow();
    page.on('requestfinished', (asked) => { if (asked.url().includes(`/idle-${who}-`)) strips.set(page, asked.url()); });
    // Biscotti is only ever hired. With nobody in the Kennel it is the one to look at.
    const hired = who === 'biscotti', where = hired ? '[data-testid=way-hire] .animal' : HOME;
    await open(page, hired ? having('winter', null) : having('untrained', who), POSES.length);
    await until(page, where, 'rest');
    const rest = await shot(page, where);
    for (const [roll, poses] of [[WAG, ['tail1', 'tail2', 'blink+tail1']], [BLINK, ['blink']], [TILT, ['tilt1', 'tilt2', 'tilt3']]] as const) {
      await until(page, where, 'rest'); await chance(page, roll);
      for (const pose of poses) {
        await until(page, where, pose);
        const now = await shot(page, where);
        expect(await apart(page, now, rest), `${pose} is seen`).toBeGreaterThan(40);
        const should = await wanted(page, where, who, pose), off = await apart(page, now, should);
        // Rarely and only on a busy machine it is off by a shade. What was seen, what should be, and both once more tell which of the two it was.
        if (off > 2) await keep(info, { [`${pose}-seen`]: now, [`${pose}-should`]: should, [`${pose}-seen-again`]: await shot(page, where), [`${pose}-should-again`]: await wanted(page, where, who, pose) });
        expect(off, pose).toBeLessThanOrEqual(2);
      }
    }
    await until(page, where, 'rest');
    const back = await shot(page, where), off = await apart(page, back, rest);
    if (off > 0) await keep(info, { 'rest-first': rest, 'rest-back': back, 'rest-back-again': await shot(page, where) });
    expect(off, 'rest').toBe(0);
  });
});

for (const { width, height, large } of SIZES) test.describe(`${width}x${height}${large ? ' with larger text' : ''}`, () => {
  test.use({ viewport: { width, height } });
  /** Where the chosen one does everything. */
  const main = height > 800 ? LARGE : tile('mudge'), chooser = height > 800 ? 12 : 11;
  for (const [name, run, many, where] of [['the choice', at('young'), chooser, main], ['the box by the road', at('roadside'), chooser, main], ['the Kennel', having('untrained', 'piglet'), 7, HOME], ['who goes looking', having('winter', 'beagle'), 8, '[data-testid=way-mudge] .animal']] as const) {
    test(`nothing moves its place while they live in ${name}`, async ({ page }) => {
      test.slow();
      await open(page, run, many, { large });
      const was = await boxes(page), met = new Set<string>();
      for (const roll of [WAG, TILT]) { await chance(page, roll); for (let i = 0; i < 16; i += 1) { met.add(await seen(page, where)); expect(await boxes(page)).toEqual(was); await beat(page); } }
      expect([...met].sort()).toEqual(['rest', ...POSES].sort());
      // Nor did anything when they came.
      await page.evaluate(() => { for (const layer of document.querySelectorAll('.poses')) layer.remove(); });
      expect(await boxes(page)).toEqual(was);
    });
    test(`nothing moves at all with less movement in ${name}`, async ({ page }) => {
      await open(page, run, 0, { large, calm: true });
      const was = (await page.screenshot()).toString('base64');
      for (let i = 0; i < 20; i += 1) await page.clock.fastForward(5_000);
      expect(await page.locator('.poses').count()).toBe(0);
      expect(await apart(page, (await page.screenshot()).toString('base64'), was)).toBe(0);
    });
  }
  test('whoever is chosen in the middle of a movement takes it up from there, by a finger or by the keys', async ({ page }) => {
    await open(page, at('young'), chooser, { large });
    await chance(page, TILT); await until(page, main, 'tilt2');
    const { x, y } = await page.getByTestId('who-beagle').evaluate((one) => { const box = one.getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; });
    await page.touchscreen.tap(x, y);
    await expect(page.getByTestId('who-beagle')).toHaveAttribute('aria-checked', 'true');
    // Nobody is left with its head to one side.
    expect(await page.locator('.choose').evaluate((all) => [...all.querySelectorAll('img')].filter((one) => one.src.startsWith('blob') && getComputedStyle(one).visibility === 'visible').length)).toBe(0);
    await page.getByTestId('who-beagle').focus(); await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('who-piglet')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('who-piglet')).toBeFocused();
    // Once its tail is there it wags.
    await page.clock.resume();
    await expect(page.locator('.choose .poses img')).toHaveCount(chooser, { timeout: 40_000 });
  });
});

test('nothing of the animals runs on a hidden page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, at('young'), 12);
  await chance(page, TILT); await until(page, LARGE, 'tilt1');
  await page.evaluate(() => { const scope = window as unknown as { changes: number }; scope.changes = 0; new MutationObserver((all) => { scope.changes += all.length; }).observe(document.querySelector('.choose') ?? document.body, { subtree: true, attributes: true, childList: true }); });
  await hide(page, true);
  expect(await seen(page, LARGE)).toBe('rest');
  const changes = (): Promise<number> => page.evaluate(() => (window as unknown as { changes: number }).changes), was = await changes();
  for (let i = 0; i < 20; i += 1) await beat(page);
  expect(await changes()).toBe(was);
  await hide(page, false);
  // From the beginning, not where it was.
  for (let i = 0; i < 40 && await seen(page, LARGE) === 'rest'; i += 1) await beat(page);
  expect(['blink', 'tilt1']).toContain(await seen(page, LARGE));
});
