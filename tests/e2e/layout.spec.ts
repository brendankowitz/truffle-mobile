/** Every screen and sheet on a tall phone and on a small one, with plain and with large text: all of it can be read, and reached with a thumb. */
import { expect, test, type Page } from '@playwright/test';
import { BLOCKS } from '@game/content';
import { newProfile, type Profile } from '@progress/profile';
import { nameOf } from '@render/layout';
import { answer, comes, lead, lift, pick, placeOnScreen, tab, tap } from './playing';
import { at, dig, EVERY_PAGE, goOn, lay, morningOf, walk, type Moment } from './saves';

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
/** Both sizes in one go. What is up stays up when the screen changes. */
async function onEach(page: Page, look: () => Promise<string[]>): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate(() => { const main = document.querySelector('main')?.getBoundingClientRect(); return [main?.width, main?.height]; })).toEqual([size.width, size.height]);
    // The panels tell the picture how much they cover, a picture later.
    await page.evaluate(async () => { for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame); });
    expect.soft(await look(), `${size.width}x${size.height}`).toEqual([]);
  }
}

/** The blocks of the picture whose middle lies under a panel or a button. */
async function hidden(page: Page): Promise<string[]> {
  const all: string[] = [];
  for (let id = 0; id < BLOCKS; id += 1) { const cover = await page.evaluate(({ x, y }) => { const on = document.elementFromPoint(x, y); return on?.closest('[data-testid=board]') == null ? (on?.textContent.trim().slice(0, 30) ?? 'the edge of the screen') : null; }, await placeOnScreen(page, id)); if (cover !== null) all.push(`${nameOf(id)} lies under "${cover}"`); }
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

for (const large of [false, true]) {
  test.describe(large ? 'large text' : 'plain text', () => {
    test.use({ viewport: SIZES[0], contextOptions: { reducedMotion: 'reduce' } });
    for (const [name, go] of Object.entries(SCREENS)) test(name, async ({ page }) => { await go(page, { settings: { ...newProfile().settings, large, patient: true } }); await onEach(page, () => faults(page)); });
    for (const name of ['planting', 'where to start looking'] as const) test(`every block can be tapped: ${name}`, async ({ page }) => {
      await SCREENS[name](page, { settings: { ...newProfile().settings, large } });
      await onEach(page, () => hidden(page));
    });
  });
}
