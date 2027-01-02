/** Any of the five can be chosen, taught, taken out on a morning, and carried into the next orchard. */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { COMPANION_NAMES, COMPANIONS, type Companion } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { newProfile, openRun, parseProfile, type Profile } from '@progress/profile';
import { KIND_NAMES, natureOf, sortOf } from '../../src/story/companions';
import { begin, comes, ease, lead, setOut, settle, sure, tab, tap } from './playing';
import { after, at, dig, goOn, kept, KEY, morningOf, walk, type Moment } from './saves';

const PATIENT: Partial<Profile> = { settings: { ...newProfile().settings, patient: true, calm: true } };
const having = (moment: Moment, who: Companion): GameState => { const run = at(moment); if (run.dog === null) throw new Error('Nobody lives there'); return { ...run, dog: { ...run.dog, name: who, called: COMPANION_NAMES[who] } }; };
const said = (page: Page): ReturnType<Page['getByRole']> => page.getByRole('status');

for (const who of COMPANIONS) test.describe(who, () => {
  const name = COMPANION_NAMES[who], the = name, The = name, kind = sortOf(who);
  test('comes home, and learns something', async ({ page }) => {
    const run = newGame(5), owned = after(run, { type: 'buy', what: 'puppy', who });
    await goOn(page, run, PATIENT);
    await tab(page, 'Kennel');
    await tap(page, `who-${who}`);
    await expect(page.getByTestId('puppy')).toHaveText(`Bring ${the} home$2,500`);
    await tap(page, 'puppy');
    await expect(page.locator('.kennel').getByText(name, { exact: true })).toBeVisible();
    await expect(page.locator('.kennel > img')).toHaveAttribute('src', new RegExp(`kennel-${who}`));
    expect(openRun(await kept(page))).toEqual(owned);
    const twin = morningOf(owned, { lesson: true, patient: true });
    await tap(page, 'train');
    await expect(said(page)).toContainText(`Lead ${the} with your finger. Watch how fast the ${kind} goes.`);
    await lead(page, walk(twin));
    await expect(said(page)).toHaveText(`${The} sits down on the spot.`);
    await expect(page.getByTestId('praise')).toHaveText(`Good ${kind}`);
    await tap(page, 'praise'); await ease(page);
    await tap(page, 'done');
    await expect(page.getByTestId('train')).toBeVisible();
    const { dog } = openRun(await kept(page)) ?? {};
    expect(dog).toMatchObject({ name: who, lessons: 1 });
    expect(dog?.schooling).toBeGreaterThan(0);
  });
  test('goes looking on a winter morning', async ({ page }) => {
    const run = having('winter', who), twin = morningOf(after(run, { type: 'harvest', way: 'mudge', block: 9 }), { patient: true }), first = walk(twin);
    await goOn(page, run, PATIENT);
    await expect(page.getByTestId('way-mudge')).toContainText(name);
    await setOut(page, 'mudge', 9);
    await lead(page, first);
    await expect(said(page)).toHaveText(`${The} sits down on the spot.`);
    await tap(page, 'praise'); await ease(page);
    await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
    // Where that was the only one, the basket comes up by itself.
    dig(twin);
    if (twin.over) await tap(page, 'done'); else await sure(page, 'home');
    await comes(page, 'work');
  });
  test('comes along into the next orchard', async ({ page }) => {
    await goOn(page, having('nearlyWon', who));
    await tab(page, 'Bank');
    await tap(page, 'repay'); await tap(page, 'finish');
    await comes(page, 'over');
    await tap(page, 'ground'); await tap(page, 'leave');
    await expect(page.getByTestId('start')).toContainText(the);
    await tap(page, 'start'); await tap(page, 'letter');
    await tab(page, 'Kennel');
    await expect(page.getByTestId('train')).toBeVisible();
    await expect(page.locator('.kennel').getByText(name, { exact: true })).toBeVisible();
    expect(openRun(await kept(page))?.dog?.name).toBe(who);
  });
});

for (const large of [false, true]) for (const size of [{ width: 390, height: 844 }, { width: 393, height: 852 }, { width: 390, height: 780 }, { width: 375, height: 812 }, { width: 360, height: 640 }]) for (const moment of ['young', 'forecast', 'roadside'] as const) test(`the choice fits a thumb, and keeps its height: ${moment}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at(moment), { settings: { ...newProfile().settings, large, calm: true } });
  if (moment === 'roadside') await tap(page, 'card-1'); else await tab(page, 'Kennel');
  // Not the dialog: that is as high as the screen, whatever is in it.
  const around = page.locator(moment === 'roadside' ? '.sheet.box' : '.dock'), places = new Set<string>();
  for (const who of COMPANIONS) {
    await tap(page, `who-${who}`);
    await expect(page.getByTestId(`who-${who}`)).toHaveAttribute('aria-checked', 'true');
    const [paper, button] = [await around.boundingBox(), await page.getByTestId('puppy').boundingBox()];
    if (paper === null || button === null) throw new Error('The choice is not there');
    places.add(`${paper.height} high from ${paper.y}, the button ${button.height} high from ${button.y}`);
    for (const one of [...COMPANIONS.map((other) => `who-${other}`), 'puppy']) { const box = await page.getByTestId(one).boundingBox(); expect(Math.min(box?.width ?? 0, box?.height ?? 0), one).toBeGreaterThanOrEqual(44); }
    // In sight without a finger having moved anything, and with nothing over it.
    expect(await page.getByTestId('puppy').evaluate((button) => { const { left, top, bottom, width } = button.getBoundingClientRect(); return [top + 2, bottom - 2].every((y) => button.contains(document.elementFromPoint(left + width / 2, y))); }), `the button for the ${who}`).toBe(true);
  }
  expect([...places], 'one place for all five').toHaveLength(1);
  // All the words are in sight above the button.
  const hidden = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.panel, .over, .sheet')].map((one) => one.scrollHeight - one.clientHeight)));
  expect(hidden, 'what has to be scrolled').toBeLessThanOrEqual(1);
});

for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 360, height: 800 }]) test(`the names grow with the text, and stay whole and side by side: ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  for (const moment of ['young', 'roadside'] as const) {
    const sizes: number[][] = [];
    for (const large of [false, true]) {
      await page.addInitScript(() => { localStorage.clear(); });
      await goOn(page, at(moment), { settings: { ...newProfile().settings, large, calm: true } });
      if (moment === 'roadside') await tap(page, 'card-1'); else await tab(page, 'Kennel');
      const names = await page.locator('.whos button').evaluateAll((all) => all.map((one) => {
        const name = one.querySelector('b') ?? one, words = document.createRange(), box = one.getBoundingClientRect();
        words.selectNodeContents(name);
        const { left, right, bottom } = words.getBoundingClientRect(), of = (what: Element): number => parseFloat(getComputedStyle(what).fontSize);
        return { size: of(name), small: of(document.querySelector('.tw small') ?? name), lines: words.getClientRects().length, room: Math.min(left - box.left, box.right - right, box.bottom - bottom), top: box.top };
      }));
      for (const { size: its, small, lines, room, top } of names) {
        expect(its, 'beside the small text').toBeGreaterThanOrEqual(small);
        expect(lines).toBe(1);
        // The line round each is 2 thick.
        expect(room, `${moment}, ${large ? 'large' : 'plain'}`).toBeGreaterThanOrEqual(2.5);
        expect(top).toBe(names[0]?.top);
      }
      sizes.push(names.map((one) => one.size));
    }
    const [plain = [], more = []] = sizes;
    expect(plain).toHaveLength(COMPANIONS.length);
    for (const [i, its] of more.entries()) expect(its).toBeGreaterThan(plain[i] ?? NaN);
  }
});

for (const large of [false, true]) for (const size of [{ width: 390, height: 844 }, { width: 360, height: 640 }]) for (const lesson of [true, false]) for (const who of ['dachshund', 'beagle', 'piglet'] as const) test(`it is said in time that the ${who} will not wait long, and it fits: ${lesson ? 'a lesson' : 'a morning'}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  const run = having(lesson ? 'untrained' : 'winter', who), mood = said(page), dock = page.locator('.dock.hunt');
  await goOn(page, run, { settings: { ...newProfile().settings, large, calm: true } });
  if (lesson) { await tab(page, 'Kennel'); await tap(page, 'train'); } else await setOut(page, 'mudge', 9);
  await expect(page.getByTestId('skip')).toBeEnabled();
  const before = await dock.boundingBox();
  await lead(page, walk(morningOf(lesson ? run : after(run, { type: 'harvest', way: 'mudge', block: 9 }), { lesson })));
  // One look, as it does not wait.
  const { text, over, beside, now } = await mood.evaluate((line) => {
    const range = document.createRange(), box = line.getBoundingClientRect(), { top, bottom, height } = line.closest('.dock')?.getBoundingClientRect() ?? box;
    range.selectNodeContents(line);
    const words = range.getBoundingClientRect();
    return { text: line.textContent, over: words.height - box.height, beside: Math.max(-words.left, words.right - innerWidth, top - words.top, words.bottom - bottom), now: height };
  });
  expect(text).toBe(`${COMPANION_NAMES[who]} sits down on the spot. It will not wait long.`);
  // A font draws in a taller box than its line has, so a third line is what this would find.
  expect(over).toBeLessThan(10);
  expect(beside).toBeLessThan(0);
  expect(now).toBe(before?.height);
});

test('the choice is read out and made by keys', async ({ page }) => {
  await begin(page);
  await tab(page, 'Kennel');
  const all = page.getByRole('radiogroup', { name: 'Who comes home' }).getByRole('radio'), chosen = page.getByRole('radio', { checked: true });
  expect(await all.evaluateAll((tiles) => tiles.map((one) => one.getAttribute('aria-label')))).toEqual(COMPANIONS.map((who) => `${COMPANION_NAMES[who]}, ${KIND_NAMES[who]}. ${natureOf(who, false)}`));
  await chosen.focus();
  for (const [key, who] of [['ArrowLeft', 'piglet'], ['ArrowRight', 'mudge'], ['ArrowDown', 'dachshund'], ['ArrowRight', 'cavalier'], ['ArrowRight', 'beagle']] as const) {
    await page.keyboard.press(key);
    await expect(page.getByTestId(`who-${who}`)).toBeFocused();
    await expect(chosen).toHaveAttribute('data-testid', `who-${who}`);
  }
  await page.keyboard.press('Enter');
  expect(openRun(await kept(page))?.dog, 'choosing buys nobody').toBeNull();
  await expect(page.getByRole('button', { name: /^Bring Waffles home/ })).toBeEnabled();
});

test('the box by the road leads to the same choice, and back from it', async ({ page }) => {
  const run = at('roadside');
  await goOn(page, run);
  await tap(page, 'card-1');
  await expect(page.getByTestId('who-mudge')).toBeFocused();
  await tap(page, 'cards');
  await expect(page.getByTestId('card-1')).toBeFocused();
  await tap(page, 'card-1');
  await tap(page, 'who-beagle');
  expect(openRun(await kept(page))).toEqual(run);
  // Closed in the middle of it, the game opens on the two cards.
  await page.reload();
  await tap(page, 'continue');
  await expect(page.getByRole('dialog', { name: 'Evening' })).toBeVisible();
  expect(openRun(await kept(page))).toEqual(run);
  await tap(page, 'card-1');
  await tap(page, 'who-beagle');
  await expect(page.getByTestId('puppy')).toHaveText('Bring Waffles home$800');
  await tap(page, 'puppy');
  await expect(page.getByRole('dialog', { name: 'A box by the road' })).toHaveCount(0);
  expect(openRun(await kept(page))).toEqual(after(run, { type: 'card', pick: 1, who: 'beagle' }));
});

/** Laid as text, as an older release wrote it. */
const OLD = {
  'version 1': readFileSync('src/progress/__fixtures__/save-1.json', 'utf8'),
  'version 2': JSON.stringify({ ...newProfile(), version: 2, orchards: 2, run: at('untrained'), carry: { cash: 4_000, reputation: 1, mudge: true } }),
} as const;
for (const [version, text] of Object.entries(OLD)) test(`a save of ${version} with Mudge goes on as before`, async ({ page }) => {
  await page.addInitScript(([key, value]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, value); }, [KEY, text] as const);
  // As the game reads it: a morning of the older rules is one of the newer by then.
  const run = openRun(parseProfile(text).profile);
  await page.goto('./');
  // Whoever comes from an older release is told what is new first, once.
  await tap(page, 'news-close');
  await tap(page, 'continue');
  await comes(page, run?.phase ?? '');
  expect(openRun(await kept(page))).toMatchObject({ season: run?.season, cash: run?.cash, dog: run?.dog });
  // The older one was laid down on a morning.
  if (run?.phase === 'hunt') { await sure(page, 'skip'); await settle(page); }
  await tab(page, 'Kennel');
  // A winter with blocks to search asks who goes, and any other shows the companion at home.
  if (await page.getByTestId('way-mudge').count() > 0) await expect(page.getByTestId('way-mudge')).toContainText('Mudge');
  else {
    await expect(page.locator('.kennel').getByText('Mudge', { exact: true })).toBeVisible();
    await expect(page.locator('.kennel > img')).toHaveAttribute('src', /kennel-mudge/);
  }
  expect(openRun(await kept(page))?.dog?.name).toBe('mudge');
});
