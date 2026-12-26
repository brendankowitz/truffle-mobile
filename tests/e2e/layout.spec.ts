/** Every screen and sheet on a tall phone and on a small one, with plain and with large text: all of it can be read, and reached with a thumb. */
import { expect, test, type Page } from '@playwright/test';
import { BLOCKS, CONTRACTS } from '@game/content';
import { newProfile, type Profile } from '@progress/profile';
import { fitOf, HALF, nameOf } from '@render/layout';
import { answer, comes, lead, lift, pick, placesOf, tab, tap, tapBlock } from './playing';
import { at, dig, EVERY_PAGE, goOn, kept, lay, morningOf, walk, type Moment } from './saves';

const SIZES = [{ width: 390, height: 844 }, { width: 360, height: 640 }] as const;

/** Looks over whatever is up, and says in words what is wrong with it. */
const faults = (page: Page): Promise<string[]> => page.evaluate(() => {
  // What lies over the rest is all that can be used: a sheet, or the advice while it is open, which another tap closes.
  const LEAST = 44, wrong = new Set<string>(), { innerWidth: wide, innerHeight: high } = window, main = document.querySelector('main') ?? document.body;
  const dialogs = [...main.querySelectorAll('[role=dialog], [role=alert]')], top = dialogs.at(-1) ?? main.querySelector('[data-testid=advice][aria-expanded=true]') ?? main;
  /** The blocks as buttons for a screen reader are out of sight on purpose. */
  const seen = (one: Element): boolean => one.closest('[inert], [aria-hidden=true], [aria-label=Blocks]') === null && one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && one.getBoundingClientRect().width > 0;
  const nameOf = (one: Element): string => `${one.tagName.toLowerCase()} "${(one.getAttribute('aria-label') ?? one.textContent).trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const px = (n: number): string => String(Math.round(n * 10) / 10);
  const parents = (one: Element): Element[] => { const all: Element[] = []; for (let at = one.parentElement; at !== null; at = at.parentElement) all.push(at); return all; };
  /** What a finger cannot scroll. A page can, which would hide that something is out of reach. */
  const stuck = (one: Element): boolean => { const { overflowX, overflowY } = getComputedStyle(one); return overflowX === 'hidden' || overflowY === 'hidden' || one === document.documentElement; };
  /** Whether it stays where it is, because nothing round it scrolls. */
  const still = (one: Element): boolean => getComputedStyle(one).overflowY !== 'auto';
  const show = (one: Element): boolean => { one.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); let moved = false; for (const at of parents(one)) if (stuck(at) && (at.scrollTop !== 0 || at.scrollLeft !== 0)) { at.scrollTop = 0; at.scrollLeft = 0; moved = true; } return moved; };
  /** The part of the screen in which something can be seen, after whatever is round it has cut off the rest. */
  const windowOf = (one: Element): { left: number; right: number; top: number; bottom: number } => {
    const view = { left: 0, right: wide, top: 0, bottom: high };
    for (const at of parents(one)) if (getComputedStyle(at).overflowY !== 'visible' && at !== document.documentElement && at !== document.body) { const box = at.getBoundingClientRect(); view.left = Math.max(view.left, box.left); view.right = Math.min(view.right, box.right); view.top = Math.max(view.top, box.top); view.bottom = Math.min(view.bottom, box.bottom); }
    return view;
  };
  const hit = (one: Element, x: number, y: number): Element | null => { const on = document.elementFromPoint(x, y); return on === null || one.contains(on) || on.contains(one) ? null : on; };

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!one.matches('button, a[href], summary, textarea, input, [role=switch], [role=radio], [role=tab]') || !seen(one) || one.matches(':disabled')) continue;
    const moved = show(one), box = one.getBoundingClientRect(), view = windowOf(one), name = nameOf(one);
    if (box.width < LEAST - 0.5 || box.height < LEAST - 0.5) wrong.add(`too small: ${name} is ${px(box.width)} by ${px(box.height)}`);
    const over = Math.max(view.left - box.left, box.right - view.right, view.top - box.top, box.bottom - view.bottom);
    if (over > 1) { wrong.add(`out of reach: ${name} by ${px(over)}${moved ? ', and nothing there scrolls' : ''}`); continue; }
    const cover = hit(one, box.left + box.width / 2, box.top + box.height / 2);
    if (cover !== null) wrong.add(`covered: ${name} by ${nameOf(cover)}`);
  }

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!seen(one) || one === main || one.textContent.trim() === '') continue;
    const { overflowY, fontSize } = getComputedStyle(one);
    if ((overflowY === 'hidden' || overflowY === 'clip') && one.scrollHeight > one.clientHeight + parseFloat(fontSize) * 0.3) wrong.add(`cuts off its own text: ${nameOf(one)}, ${one.scrollHeight} in ${one.clientHeight}`);
  }

  const words = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  while (words.nextNode() !== null) {
    const text = words.currentNode, one = text.parentElement;
    if (one === null || (text.textContent ?? '').trim() === '' || !seen(one) || one.closest('textarea') !== null) continue;
    show(one);
    const range = document.createRange(); range.selectNodeContents(text);
    // A font draws in a taller box than its line has.
    const box = range.getBoundingClientRect(), slack = parseFloat(getComputedStyle(one).fontSize) * 0.3, name = `"${(text.textContent ?? '').trim().slice(0, 40)}"`, view = windowOf(one);
    if (box.width === 0) continue;
    if (box.left < view.left - 1 || box.right > view.right + 1) wrong.add(`cut off at the side: ${name} by ${px(Math.max(view.left - box.left, box.right - view.right))}`);
    // What is taller than its window can be scrolled through.
    if (box.height <= view.bottom - view.top && (box.top < view.top - slack || box.bottom > view.bottom + slack)) wrong.add(`cut off above or below: ${name} by ${px(Math.max(view.top - box.top, box.bottom - view.bottom))}`);
    const holder = one.closest('button, summary, [role=switch], td, th, dd, dt');
    if (holder !== null && getComputedStyle(one).position !== 'absolute') { const round = holder.getBoundingClientRect(); if (box.left < round.left - 1 || box.right > round.right + 1 || box.top < round.top - slack || box.bottom > round.bottom + slack) wrong.add(`spills out of its ${holder.tagName.toLowerCase()}: ${name}`); }
    if (getComputedStyle(one).pointerEvents === 'none') continue;
    const [line] = range.getClientRects();
    if (line === undefined) continue;
    const x = line.left + line.width / 2, y = line.top + line.height / 2, cover = y > view.top && y < view.bottom ? hit(one, x, y) : null;
    if (cover !== null) wrong.add(`covered: ${name} by ${nameOf(cover)}`);
  }

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!seen(one) || one.closest('[data-testid=board], svg') !== null) continue;
    const { left, right, top: above, bottom } = one.getBoundingClientRect(), { overflowX, overflowY } = getComputedStyle(one);
    if (left < -1 || right > wide + 1) wrong.add(`wider than the screen: ${nameOf(one)} from ${px(left)} to ${px(right)}`);
    if (overflowY === 'auto' && parents(one).every(still) && (above < -1 || bottom > high + 1)) wrong.add(`leaves the screen: ${nameOf(one)} from ${px(above)} to ${px(bottom)}`);
    if ((overflowX !== 'visible' || overflowY !== 'visible') && one.scrollWidth > one.clientWidth + 1 && one !== main) wrong.add(`scrolls sideways: ${nameOf(one)}, ${one.scrollWidth} in ${one.clientWidth}`);
  }
  return [...wrong];
});
/** The panels tell the picture how much they cover, a picture later. */
const settled = (page: Page): Promise<void> => page.evaluate(async () => { for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame); });
/** Both sizes in one go. What is up stays up when the screen changes. */
async function onEach(page: Page, look: () => Promise<string[]>): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate(() => { const main = document.querySelector('main')?.getBoundingClientRect(); return [main?.width, main?.height]; })).toEqual([size.width, size.height]);
    await settled(page);
    expect.soft(await look(), `${size.width}x${size.height}`).toEqual([]);
  }
}

/** How high a block has to be, and how far from its middle the taps go that prove it: a pixel short of its corners, where it is wide enough for a finger that is rounded. */
const THUMB = 44, REACH = THUMB / 2 - 1;
/** Not left and right: a block is only a few pixels wide so near its tips, so these say as much about its place across. */
const SIDES: readonly (readonly [string, number])[] = [['in the middle', 0], ['above it', -1], ['below it', 1]];
/** The blocks that are marked. Waits for the ones that are hoped for, but only as long as a missed tap deserves. */
const marks = (page: Page, hoped: readonly number[]): Promise<number[]> => page.evaluate(async (all) => {
  for (let frame = 0; ; frame += 1) {
    const now = [...document.querySelectorAll('[data-testid^=block-][aria-pressed=true]')].map((one) => Number(one.getAttribute('data-testid')?.slice(6)));
    if (now.join() === all.join() || frame === 10) return now;
    await new Promise(requestAnimationFrame);
  }
}, hoped);
/**
 * Says which blocks are too low for a thumb, by the places that the game gives. Then taps every block of the picture in
 * its middle, above and below, or those places could be wrong, and says which taps did not reach it. Each round goes
 * over all the blocks, so that no tap finds its block marked already by the one before.
 * None of these taps may spend anything. On the Ground `tidy` puts the panel back after each tap, because a chosen block
 * has one of another height there.
 */
async function missed(page: Page, toggles: boolean, sides = SIDES, tidy?: () => Promise<void>): Promise<string[]> {
  const all: string[] = [], ids = Array.from({ length: BLOCKS }, (_, id) => id), places = await placesOf(page, ids);
  if (sides.length > 1) all.push(...places.flatMap(({ up }, id) => (up * 2 < THUMB ? [`${nameOf(id)} is ${(up * 2).toFixed(1)} high`] : [])));
  const { run } = await kept(page);
  let before = await marks(page, []);
  for (const [where, dy] of sides) for (const [id, { x, y }] of places.entries()) {
    const hoped = toggles ? ids.filter((one) => before.includes(one) !== (one === id)) : [id];
    // On whole pixels, towards the middle. WebKit cuts off the rest of them.
    await page.touchscreen.tap(Math.round(x), dy < 0 ? Math.ceil(y - REACH) : Math.floor(y + dy * REACH));
    const now = await marks(page, hoped), hit = toggles ? ids.filter((one) => before.includes(one) !== now.includes(one)) : now;
    if (hit.join() !== String(id)) all.push(`${nameOf(id)}, ${where}: ${hit.length === 0 ? 'nothing' : hit.map(nameOf).join()}`);
    await tidy?.();
    before = tidy === undefined ? now : [];
  }
  expect((await kept(page)).run, 'only looking and marking').toEqual(run);
  return all;
}

type Go = (page: Page, more: Partial<Profile>) => Promise<void>;
/** Goes on with a save, and then to wherever in it is to be looked at. */
const from = (moment: Moment, then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => async (page, more) => { await goOn(page, at(moment), more); await then(page); };
const title = (moment: Moment | null, then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => async (page, more) => { await lay(page, moment === null ? null : at(moment), more); await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible(); await then(page); };
const press = async (page: Page, name: string | RegExp): Promise<void> => { await page.getByRole('button', { name }).tap(); };
const end = async (page: Page): Promise<void> => { await pick(page); await comes(page, 'over'); };
/** To the lift of the first truffle, by a patient dog. */
const digging = async (page: Page, moment: Moment): Promise<ReturnType<typeof morningOf>> => { const twin = morningOf(at(moment), { patient: true }); await lead(page, walk(twin)); await tap(page, 'praise'); await expect(page.getByTestId('lift')).toBeVisible(); return twin; };

const SCREENS = {
  'the title, for the first time': title(null),
  'the title, with a run and unread pages': (page, more) => title('tested')(page, { ...EVERY_PAGE, ...more }),
  'the title, asking twice': title('tested', (page) => tap(page, 'start')),
  'the letter': title(null, (page) => tap(page, 'start')),
  'the Ground at the start': title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); }),
  'the Ground with every job': from('tested'),
  'the advice, all of it': from('tested', (page) => tap(page, 'advice')),
  'the work, when the advice is closed again': from('tested', async (page) => { await tap(page, 'advice'); await tap(page, 'advice'); await expect(page.getByTestId('advice')).toHaveAttribute('aria-expanded', 'false'); }),
  'a header with a forecast': from('forecast', (page) => expect(page.getByTestId('forecast')).toBeVisible()),
  'news from the Almanac': title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); await tap(page, 'job-lime'); await tap(page, 'all'); await tap(page, 'do'); await expect(page.getByText('New in the Almanac')).toBeVisible(); }),
  'leaving the truffles, asked twice': from('winter', async (page) => { await tap(page, 'end'); await expect(page.getByTestId('end')).toHaveText('Leave the truffles?'); }),
  'a game that could not start': async (page, more) => { await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await lay(page, null, more); await page.goto('./'); await expect(page.getByRole('alert')).toContainText('The game could not start'); },
  'planting': from('limed', async (page) => { await tab(page, 'Ground'); await tap(page, 'job-plant'); await tap(page, 'all'); }),
  'a job without choices': from('young', (page) => tap(page, 'job-soil')),
  'a block that has been tested': from('tested', async (page) => { await tap(page, 'job-roots'); await tap(page, 'all'); await tap(page, 'do'); await page.getByTestId('block-1').dispatchEvent('click'); await expect(page.getByText('Mating types')).toBeVisible(); }),
  'the Farm': from('young', (page) => tab(page, 'Farm')),
  'the Kennel without a dog': title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); await tab(page, 'Kennel'); }),
  'the Kennel with Mudge': from('untrained', (page) => tab(page, 'Kennel')),
  'the Kennel in winter': from('winter'),
  'where to start looking': from('winter', (page) => tap(page, 'way-hire')),
  'the Bank in autumn': from('autumn', async (page) => { await tab(page, 'Bank'); await expect(page.getByRole('radiogroup', { name: 'Kilograms to promise' })).toBeVisible(); }),
  'the Bank with a caravan to buy back': from('indebted', async (page) => { await tab(page, 'Bank'); await expect(page.getByRole('button', { name: /Buy back the caravan/ })).toBeVisible(); }),
  'the ledger': from('autumn', (page) => tap(page, 'cash')),
  'a morning': from('hunt', async (page) => { await expect(page.getByTestId('skip')).toBeEnabled(); }),
  'a dog that sits': from('hunt', async (page) => { await lead(page, walk(morningOf(at('hunt'), { patient: true }))); }),
  'the lift': from('hunt', (page) => digging(page, 'hunt')),
  'the basket': from('hunt', async (page) => { const twin = await digging(page, 'hunt'); await lift(page); dig(twin); while (!twin.over) { await lead(page, walk(twin)); await tap(page, 'praise'); await lift(page); dig(twin); } await expect(page.getByTestId('done')).toBeVisible(); }),
  'the basket of a lesson': from('untrained', async (page) => { const twin = morningOf(at('untrained'), { lesson: true, patient: true }); await tab(page, 'Kennel'); await tap(page, 'train'); while (!twin.over) { await lead(page, walk(twin)); await tap(page, 'praise'); await lift(page); dig(twin); } await expect(page.getByTestId('done')).toBeVisible(); }),
  'the first truffle': from('firstHunt', async (page) => { await tap(page, 'skip'); await expect(page.getByTestId('first')).toBeVisible(); }),
  'the pigs': from('pigs'), 'the wrong truffle': from('wrong'), 'cabbage day': from('cabbage'),
  'what came of an event': from('wrong', (page) => answer(page)),
  'the truth about an event': from('pigs', async (page) => { await answer(page); await tap(page, 'guess-true'); }),
  'the market': from('market'),
  'an evening': from('evening', (page) => page.locator('summary').tap()),
  'the Lifeline': from('lifeline'),
  'the Lifeline, asked twice': from('lifeline', async (page) => { await tap(page, 'way-coop'); await expect(page.getByTestId('way-coop')).toContainText('Shake on it?'); }),
  'the loan cleared': from('won'),
  'the end: won': from('won', async (page) => { await tap(page, 'finish'); await comes(page, 'over'); }),
  'the end: short': from('lastEvening', end),
  'the end: fallow': from('helped', end),
  'what the ground knew': from('lastEvening', async (page) => { await end(page); await tap(page, 'ground'); }),
  'the Almanac': (page, more) => title(null, async () => { await press(page, /^Almanac/); await expect(page.getByRole('button', { expanded: true })).toBeVisible(); })(page, { ...EVERY_PAGE, ...more }),
  'the notebook': (page, more) => title(null, async () => { await press(page, /^Almanac/); await page.getByRole('tab', { name: /notebook/ }).tap(); })(page, { ...EVERY_PAGE, ...more }),
  'the settings': title(null, (page) => press(page, 'Settings')),
  'the settings, asking twice': title(null, async (page) => { await press(page, 'Settings'); await press(page, 'Clear the save'); await press(page, /^Add to your home screen/); }),
} satisfies Record<string, Go>;

test('looking a screen over finds what is wrong with it', async ({ page }) => {
  await goOn(page, at('young'));
  expect(await faults(page)).toEqual([]);
  const after = async (css: string): Promise<string> => { const style = await page.addStyleTag({ content: css }), found = (await faults(page)).join('\n'); await style.evaluate((element) => { (element as Element).remove(); }); return found; };
  expect(await after('[data-testid=cash] { width: 40px !important }')).toMatch(/too small: button "Ledger[^]*spills out of its button/);
  expect(await after('[data-testid=end] { position: relative; top: 60px }')).toContain('out of reach: button "End season');
  expect(await after('[data-testid=job-soil] small { max-height: 8px; overflow: hidden }')).toContain('cuts off its own text: small');
  expect(await after('[data-testid=job-soil] small { max-height: 8px; overflow: clip }')).toContain('cuts off its own text: small');
  expect(await after('nav { width: 130% }')).toContain('wider than the screen: nav');
  expect(await after('[data-testid=board] { z-index: 9 }')).toContain('covered: button "Ledger');
  expect(await after('[data-testid=advice] { height: 20px; min-height: 0 !important; overflow: hidden }')).toMatch(/too small: button[^]*cut off above or below/);
});

// Under an opaque dock Chromium leaves out the wrong end of the canvas: a black band comes up under the header.
for (const [name, moment] of [['work', 'young'], ['a morning', 'hunt']] as const) test(`the dock is a hair short of opaque: ${name}`, async ({ page }) => {
  await goOn(page, at(moment));
  const alpha = await page.locator('.dock').evaluate((dock) => { const said = /^rgba\(.*, ([\d.]+)\)$/.exec(getComputedStyle(dock).backgroundColor); return said === null ? 1 : Number(said[1]); });
  expect(alpha).toBeLessThan(1);
  expect(alpha).toBeGreaterThan(0.98);
});

/** The screens on which the land is only looked at: from where, and the tab. */
const AT_REST = { Ground: ['young', 'Ground'], Farm: ['young', 'Farm'], Bank: ['autumn', 'Bank'], 'summer Kennel': ['untrained', 'Kennel'], 'winter Kennel': ['winter', 'Kennel'] } as const;
/**
 * Where blocks at rest may be lower than a thumb for now, and how high they are there: screen, size and text. Nothing is
 * spent there by a tap, and picking makes them large. They may not shrink any further, and whatever reaches 44 with a
 * line to spare has to leave the list. Everything else is held to 44.
 */
const SMALL_AT_REST: Readonly<Record<string, number>> = { 'Bank, 360x640, plain': 20.2, 'Bank, 360x640, large': 17.3, 'winter Kennel, 360x640, plain': 42.6, 'winter Kennel, 360x640, large': 36.3, 'Farm, 360x640, large': 42.1, 'Ground, 360x640, large': 40 };
/**
 * The highest line of large text, in pixels. Browsers do not agree on how wide a text is, so one that only just fits is
 * a line longer or shorter elsewhere: with hinted letters, as on GitHub, "$150 for 1 labour" on the Farm takes one line
 * instead of two. That is 18 px more room, and blocks of 44.5 instead of 42.1, which is as high as they ever get here.
 * So the room has to tell, not the height: with both texts that are near it on one line, 44 is reached by 12 px.
 */
const LINE = 23;
/** Whether the blocks would still be large enough with one more line of text on the screen. */
async function mended(page: Page): Promise<boolean> {
  const { w, h, top, dock } = await page.evaluate(() => {
    const bar = document.querySelector('.dock'), above = (one: Element | null | undefined): number => one?.getBoundingClientRect().top ?? NaN;
    return { w: innerWidth, h: innerHeight, top: document.querySelector('.head')?.getBoundingClientRect().bottom ?? NaN, dock: Math.min(above(bar), above(bar?.firstElementChild)) };
  });
  expect(dock - top, 'the room for the land').toBeGreaterThan(0);
  return fitOf({ w, h, top, bottom: h - dock + LINE, near: true }).scale * 2 * HALF.h >= THUMB;
}

for (const large of [false, true]) {
  test.describe(large ? 'large text' : 'plain text', () => {
    test.use({ viewport: SIZES[0], contextOptions: { reducedMotion: 'reduce' } });
    for (const [name, go] of Object.entries(SCREENS)) test(name, async ({ page }) => { await go(page, { settings: { ...newProfile().settings, large, patient: true } }); await onEach(page, () => faults(page)); });
    for (const name of ['planting', 'where to start looking'] as const) for (const size of SIZES) test(`every block is large enough for a thumb: ${name}, ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await SCREENS[name](page, { settings: { ...newProfile().settings, large } });
      if (name === 'planting') await tap(page, 'all');
      await settled(page);
      expect(await missed(page, name === 'planting')).toEqual([]);
    });
    for (const [name, [moment, its]] of Object.entries(AT_REST)) for (const size of SIZES) {
      const here = `${name}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, low = SMALL_AT_REST[here];
      const open = async (page: Page): Promise<void> => { await page.setViewportSize(size); await goOn(page, at(moment), { settings: { ...newProfile().settings, large } }); await tab(page, its); await settled(page); };
      test(`blocks at rest ${low !== undefined ? 'can be hit, small as they are' : 'are large enough for a thumb'}: ${here}`, async ({ page }) => {
        await open(page);
        if (low !== undefined) {
          const high = Math.min(...(await placesOf(page, [5, 6])).map(({ up }) => up * 2));
          expect(high).toBeGreaterThan(low - 1);
          expect(await mended(page), 'Large enough now: take it off the list').toBe(false);
        }
        const tidy = async (): Promise<void> => { await tab(page, its); await settled(page); };
        expect(await missed(page, false, low !== undefined ? SIDES.slice(0, 1) : SIDES.slice(1, 3), its === 'Ground' ? tidy : undefined)).toEqual([]);
      });
      test(`a tap on a block at rest spends nothing: ${here}`, async ({ page }) => {
        await open(page);
        const before = await kept(page), cash = await page.getByTestId('cash').innerText();
        // The front ones lie next to the dock, and the last is tapped twice.
        for (const id of [0, 3, 10, 16, 19]) { await tapBlock(page, id); await expect(page.getByTestId(`block-${id}`)).toHaveAttribute('aria-pressed', 'true'); }
        await tapBlock(page, 19);
        await expect(page.getByTestId('block-19')).toHaveAttribute('aria-pressed', 'false');
        const { run } = await kept(page), was = before.run;
        expect([run?.cash, run?.labour, run?.season, run?.phase]).toEqual([was?.cash, was?.labour, was?.season, was?.phase]);
        expect(run).toEqual(was);
        expect(await page.getByTestId('cash').innerText()).toBe(cash);
        await expect(page.getByLabel(`${was?.labour ?? NaN} labour left`)).toHaveCount(1);
        // Leaving for the title saves whatever had not been saved yet.
        await page.getByRole('button', { name: 'Menu' }).tap();
        await expect(page.getByTestId('continue')).toBeVisible();
        expect((await kept(page)).run).toEqual(was);
      });
    }
    test('the Bank shows every promise without scrolling, with all its buttons there', async ({ page }) => {
      await page.setViewportSize(SIZES[1]);
      await goOn(page, { ...at('autumn'), cash: 27_500, owed: 9_000, lifeline: 'caravan' }, { settings: { ...newProfile().settings, large } });
      await tab(page, 'Bank');
      await expect(page.getByRole('button', { name: /^(Borrow|Repay|Buy back)/ })).toHaveCount(5);
      const promises = page.getByRole('radiogroup', { name: 'Kilograms to promise' }).getByRole('radio');
      await expect(promises).toHaveCount(CONTRACTS.length);
      for (const one of await promises.all()) await expect(one).toBeInViewport({ ratio: 0.99 });
      await settled(page);
      expect(await faults(page)).toEqual([]);
    });
  });
}
