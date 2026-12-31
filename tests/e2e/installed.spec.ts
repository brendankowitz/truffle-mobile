/** The game from an iPhone's home screen. What the phone does with it can only be seen on one: this is the arithmetic, with its numbers. */
import { expect, test, type Page } from '@playwright/test';
import { COMPANIONS } from '@game/content';
import { newProfile } from '@progress/profile';
import { awake, comes, graphics, lead, press, tab, tap, tapBlock } from './playing';
import { at, goOn, lay, morningOf, walk } from './saves';

/** An iPhone 16 Pro: 874 high, of which a game from the home screen is given 812, under a status bar of 62. */
const WIDE = 402, WHOLE = 874, BAR = 62, HOME = 34, SHORT = { width: WIDE, height: WHOLE - BAR }, FULL = { width: WIDE, height: WHOLE };
test.use({ viewport: SHORT, contextOptions: { reducedMotion: 'reduce' } });

/** No browser here can be told that it is on a home screen, or what an iPhone keeps clear. So the styles arrive with that written into them. */
async function install(page: Page, phone: { readonly whole: number; readonly bar: number } | null = { whole: WHOLE, bar: BAR }): Promise<void> {
  await page.route('**/assets/*.css', async (route) => {
    const answer = await route.fetch(), was = await answer.text();
    let css = was.replace(/\(display-mode: ?standalone\)/g, ' all');
    if (phone !== null) css = css.replaceAll('env(safe-area-inset-top)', `var(--bar, ${phone.bar}px)`).replaceAll('env(safe-area-inset-bottom)', `var(--home, ${HOME}px)`).replace(/([\d.]+)l?vh\b/g, `calc($1 * var(--whole, ${phone.whole}px) / 100)`);
    await route.fulfill({ response: answer, body: css });
  });
}
const settled = (page: Page): Promise<void> => page.evaluate(async () => { for (let i = 0; i < 4; i += 1) await new Promise(requestAnimationFrame); });
/** Where everything is, but for what fills a meter: a dog tires while one looks. */
const boxes = async (page: Page): Promise<string[]> => { await settled(page); return page.evaluate(() => [...document.querySelectorAll('body, body *:not(script, .meter i)')].map((one) => { const { left, top, width, height } = one.getBoundingClientRect(); return `${one.tagName} ${one.getAttribute('class') ?? ''} ${[left, top, width, height].map((n) => n.toFixed(1)).join()}`; })); };
const bottoms = (page: Page, ...all: readonly string[]): Promise<Record<string, number>> => page.evaluate((names) => Object.fromEntries(names.map((name) => [name, document.querySelector(name)?.getBoundingClientRect().bottom ?? NaN])), all);
/** On a block at the back, one in the middle and one next to the dock. */
async function hits(page: Page): Promise<void> {
  for (const id of [0, 10, 19]) { await tapBlock(page, id); await expect(page.getByTestId(`block-${id}`)).toHaveAttribute('aria-pressed', 'true'); }
}

const SCREENS = {
  'the title': ['.title', async (page) => { await lay(page, at('tested')); await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible(); }],
  'the orchard': ['.dock', (page) => goOn(page, at('young'))],
  'the Kennel with everybody to choose from': ['.dock', async (page) => { await goOn(page, at('young')); await tab(page, 'Kennel'); await expect(page.locator('.choose')).toBeVisible(); }],
  'the same with large text': ['.dock', async (page) => { await goOn(page, at('young'), { settings: { ...newProfile().settings, large: true } }); await tab(page, 'Kennel'); await expect(page.locator('.choose')).toBeVisible(); }],
  'an evening': ['.over', (page) => goOn(page, at('evening'))],
  'the settings': ['.over', async (page) => { await lay(page, null); await page.goto('./'); await press(page.getByRole('button', { name: 'Settings' })); await expect(page.getByRole('dialog')).toBeVisible(); }],
  'the picture gone': ['body > .tw .over', async (page) => { await goOn(page, at('young')); await graphics(page, true); await expect(page.getByRole('alert')).toBeVisible(); }],
  // Biscotti waits for the finger. Later it walks, but no box goes with it.
  'a morning': ['.dock', async (page) => { await goOn(page, at('hunt')); await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 }); }],
  'the lift': ['.lift', async (page) => { await goOn(page, at('hunt'), { settings: { ...newProfile().settings, patient: true } }); await lead(page, walk(morningOf(at('hunt'), { patient: true }))); await tap(page, 'praise'); await expect(page.getByTestId('lift')).toBeVisible(); await expect(page.getByRole('button', { name: 'Lift it for me' })).toBeVisible(); }],
} as const satisfies Record<string, readonly [string, (page: Page) => Promise<unknown>]>;

for (const [name, [lowest, go]] of Object.entries(SCREENS)) {
  test(`from an iPhone's home screen, everything is where it would be if the phone gave the whole screen: ${name}`, async ({ page }) => {
    await install(page);
    await go(page);
    const short = await boxes(page);
    expect(await bottoms(page, 'body', 'main', '.canvas', 'canvas', lowest)).toEqual({ body: WHOLE, main: WHOLE, '.canvas': WHOLE, canvas: WHOLE, [lowest]: WHOLE });
    // Once the page asks for it, the phone gives it. Then nothing may be added again.
    await page.setViewportSize(FULL);
    expect(await boxes(page)).toEqual(short);
    // And it takes it back, when it wants to.
    await page.setViewportSize(SHORT);
    expect(await boxes(page)).toEqual(short);
  });
  test(`where nothing is missing, the home screen changes nothing: ${name}`, async ({ page, context }) => {
    await go(page);
    const before = await boxes(page), other = await context.newPage();
    expect(await bottoms(page, 'body', lowest)).toEqual({ body: SHORT.height, [lowest]: SHORT.height });
    await install(other, null);
    await go(other);
    expect(await other.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--screen')), 'the rule holds').toContain('100lvh');
    expect(await boxes(other)).toEqual(before);
  });
}

// The smallest of them, where the choice only just fits. Its styles go by the height of the window, which is another before and after.
for (const [model, bar] of [['X', 44], ['13 mini', 50]] as const) for (const large of [false, true]) for (const moment of ['young', 'forecast', 'roadside'] as const) test(`on the home screen of an iPhone ${model} the choice of companion stays as it is when the phone gives the whole screen: ${moment}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  const whole = 812, short = { width: 375, height: whole - bar }, places = new Set<string>();
  await page.setViewportSize(short);
  await install(page, { whole, bar });
  await goOn(page, at(moment), { settings: { ...newProfile().settings, large } });
  if (moment === 'roadside') await tap(page, 'card-1'); else await tab(page, 'Kennel');
  for (const size of [short, { width: 375, height: whole }]) {
    await page.setViewportSize(size);
    await settled(page);
    expect((await bottoms(page, 'main'))['main']).toBe(whole);
    for (const who of COMPANIONS) {
      await tap(page, `who-${who}`);
      await expect(page.getByTestId(`who-${who}`)).toHaveAttribute('aria-checked', 'true');
      await settled(page);
      const { place, seen } = await page.getByTestId('puppy').evaluate((button) => {
        const { left, top, bottom, width } = button.getBoundingClientRect();
        return { place: `the button from ${top} to ${bottom}, the dock from ${document.querySelector('.dock')?.getBoundingClientRect().top ?? NaN}`, seen: [top + 2, bottom - 2].every((y) => button.contains(document.elementFromPoint(left + width / 2, y))) };
      });
      expect(seen, `the button for the ${who}, with ${size.height} given`).toBe(true);
      places.add(place);
    }
  }
  expect([...places], 'one place for all five, before and after').toHaveLength(1);
});

test("the header keeps clear of an iPhone's status bar, and the buttons of its home bar, once each", async ({ page }) => {
  await install(page);
  await goOn(page, at('young'));
  const { head, tabs, dock } = await page.evaluate(() => { const box = (name: string): DOMRect => document.querySelector(name)?.getBoundingClientRect() ?? new DOMRect(); return { head: box('.head').top, tabs: box('.tabs').bottom, dock: box('.dock').bottom }; });
  // Two fifths more, for the blur that the phone lays over the page there.
  expect(head).toBeCloseTo(1.4 * BAR + 8, 1);
  expect(dock - tabs).toBe(HOME);
  await press(page.getByRole('button', { name: 'Menu' }));
  await expect(page.getByTestId('start')).toBeVisible();
  expect((await bottoms(page, '.menu'))['.menu']).toBe(WHOLE - HOME - 20);
});

test("on an iPhone's home screen, a tap on a block lands where it is drawn, also after a turn of the phone", async ({ page }) => {
  await install(page);
  await goOn(page, at('young'));
  await hits(page);
  expect(await bottoms(page, 'main', 'canvas', '.dock')).toEqual({ main: WHOLE, canvas: WHOLE, '.dock': WHOLE });
  const before = await boxes(page);
  // On its side there is no status bar, and nothing is missing.
  await page.evaluate(() => { const { style } = document.documentElement; style.setProperty('--bar', '0px'); style.setProperty('--home', '21px'); style.setProperty('--whole', '402px'); });
  await page.setViewportSize({ width: WHOLE, height: WIDE });
  await settled(page);
  expect(await bottoms(page, 'main', 'canvas', '.dock')).toEqual({ main: WIDE, canvas: WIDE, '.dock': WIDE });
  await page.evaluate(() => { document.documentElement.removeAttribute('style'); });
  await page.setViewportSize(SHORT);
  expect(await boxes(page)).toEqual(before);
  await tapBlock(page, 19);
  await expect(page.getByTestId('block-19')).toHaveAttribute('aria-pressed', 'false');
  await hits(page);
});

// Once the phone has given the whole screen the page gets no higher by it, and only the header moves.
for (const [name, size] of [['no window has changed', SHORT], ['the page keeps its height', FULL]] as const) test(`the picture follows when the phone tells of its status bar late, and ${name}`, async ({ page }) => {
  await page.setViewportSize(size);
  await install(page);
  await page.addInitScript(() => { document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') document.documentElement.style.setProperty('--bar', '0px'); }); });
  await goOn(page, at('young'));
  await settled(page);
  expect(await bottoms(page, 'main', 'canvas', '.dock')).toEqual({ main: size.height, canvas: size.height, '.dock': size.height });
  await page.evaluate(() => { const scope = window as unknown as { told: number }; scope.told = 0; window.addEventListener('resize', () => { scope.told += 1; }); document.documentElement.removeAttribute('style'); });
  await settled(page);
  expect(await bottoms(page, 'main', 'canvas', '.dock')).toEqual({ main: WHOLE, canvas: WHOLE, '.dock': WHOLE });
  const told = (): Promise<number> => page.evaluate(() => (window as unknown as { told: number }).told), { head, below } = await page.evaluate(() => ({ head: document.querySelector('.head')?.getBoundingClientRect().bottom ?? NaN, below: document.querySelector('.below')?.getBoundingClientRect().top ?? NaN }));
  expect(below - head).toBeCloseTo(12, 0);
  expect(await told(), 'once is enough').toBe(1);
  const late = await boxes(page);
  await awake(page);
  await hits(page);
  // What comes with the window is not told again. The page has to change its height by it, or nothing would be there to tell.
  await page.setViewportSize({ width: WIDE, height: size.height - 100 });
  await settled(page);
  expect((await bottoms(page, 'main'))['main']).toBe(size.height - 100 + BAR);
  expect(await told(), 'an ordinary resize').toBe(2);
  await page.setViewportSize(size);
  await page.reload();
  await page.evaluate(() => { document.documentElement.removeAttribute('style'); });
  await tap(page, 'continue');
  await comes(page, 'work');
  await awake(page);
  await settled(page);
  expect(await boxes(page), 'as if it had been told in time').toEqual(late);
});

test('what an iPhone may keep back below the page has the colour of the dock, while the dock is what lies there', async ({ page }) => {
  const under = (): Promise<string> => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor), TAN = 'rgb(233, 223, 196)', PAPER = 'rgb(244, 238, 221)';
  await goOn(page, at('young'));
  expect(await under(), 'in a browser').toBe(TAN);
  await install(page);
  await page.reload();
  await expect(page.getByTestId('continue')).toBeVisible();
  expect(await under(), 'on the title').toBe(TAN);
  await tap(page, 'continue');
  await comes(page, 'work');
  expect(await under(), 'over the dock').toBe(PAPER);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'the page itself').toBe(TAN);
  await tap(page, 'cash');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await under(), 'under a sheet').toBe(TAN);
});

test("from an iPhone's home screen, the line of a test game keeps clear of the status bar, and the game below it does not do so again", async ({ page }) => {
  await install(page); await page.goto('./?test=gisborne'); await tap(page, 'letter');
  const measure = (): Promise<readonly number[]> => page.evaluate(() => {
    const box = (name: string): DOMRect => document.querySelector(name)?.getBoundingClientRect() ?? new DOMRect(), probe = document.createElement('i'); probe.style.cssText = 'position:absolute;height:var(--screen)'; document.querySelector('main')?.append(probe); const screen = probe.getBoundingClientRect().height; probe.remove();
    return [box('#trial').height, box('#trial a').top, box('main').top, box('.head').top - box('main').top, box('main').bottom, box('.dock').bottom, screen].map((n) => Math.round(n * 10) / 10);
  });
  const line = 28 + 1.4 * BAR, all = [line, 1.4 * BAR, line, 8, WHOLE, WHOLE, WHOLE - line].map((n) => Math.round(n * 10) / 10);
  await expect.poll(measure).toEqual(all); await page.setViewportSize(FULL); await settled(page); expect(await measure()).toEqual(all);
});
