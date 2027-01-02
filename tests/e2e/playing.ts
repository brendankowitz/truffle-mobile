/** Plays the game the way a thumb does, for the tests and for the pictures in the README. */
import { expect, type Locator, type Page } from '@playwright/test';
import { FIELD, type Spot } from '@game/hunt';
import { CARD_WORDS } from '../../src/story/cards';

/** For half a second after a sheet has closed or changed, the game takes no taps, and the page says so. */
export const awake = async (page: Page): Promise<void> => { await expect(page.locator('html[data-settling]')).toHaveCount(0); };
/** Looks at a button from inside the page. Once it keeps still and the game listens, says where its middle is, or null when a finger would not reach it there. */
const middleOf = (one: Locator): Promise<{ readonly x: number; readonly y: number } | null> => one.evaluateAll(async ([button, another]) => {
  if (button === undefined || another !== undefined) return null;
  for (let was = ''; ;) {
    // By the next picture the tap before this has done whatever it does.
    await new Promise(requestAnimationFrame);
    const { left, top, width, height } = button.getBoundingClientRect(), box = [left, top, width, height].join();
    if (box === was && !document.documentElement.hasAttribute('data-settling')) {
      const x = left + width / 2, y = top + height / 2, over = document.elementFromPoint(x, y);
      return over !== null && button.contains(over) && !button.matches(':disabled') ? { x, y } : null;
    }
    was = box;
  }
});
/**
 * A tap that is meant: one look and one tap. Without a graphics chip every question to the page waits for a picture or
 * two, and Playwright's own tap asks a dozen. That one is for what is not there yet, has to be scrolled to, or lies under
 * a sheet that is still closing. It is tried first, and then waits until the game listens.
 */
export const press = async (one: Locator): Promise<void> => {
  const page = one.page(), at = await middleOf(one);
  if (at !== null) { await page.touchscreen.tap(at.x, at.y); return; }
  await one.tap({ trial: true }); await awake(page); await one.tap();
};
export const tap = async (page: Page, id: string): Promise<void> => { await press(page.getByTestId(id)); };
export const phase = async (page: Page): Promise<string | null> => page.evaluate(() => document.querySelector('main')?.dataset['phase'] ?? null);
/** Waits for the game to be in a phase. */
export const comes = async (page: Page, to: string): Promise<void> => { await expect(page.locator('main')).toHaveAttribute('data-phase', to); };
export const tab = async (page: Page, name: 'Ground' | 'Farm' | 'Kennel' | 'Bank'): Promise<void> => { await press(page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${name}(,|$)`) })); };
/** What costs something asks first, and takes a second tap that comes at once for a slip. So this taps until the game has moved on, but not again before the first tap has shown what it did. */
export async function sure(page: Page, id: string): Promise<void> {
  const was = await phase(page), moved = async (): Promise<boolean> => (await phase(page)) !== was;
  await tap(page, id);
  await page.evaluate(async ([one, before]) => { while ((document.querySelector('main')?.dataset['phase'] ?? null) === before && document.querySelector(`[data-testid=${one}].hot`) === null) await new Promise(requestAnimationFrame); }, [id, was] as const);
  await expect(async () => { if (!await moved()) await page.getByTestId(id).tap({ timeout: 2_000 }); await expect.poll(moved, { timeout: 500 }).toBe(true); }).toPass({ timeout: 20_000 });
}

/** Opens the gate and puts the letter away. */
export async function begin(page: Page): Promise<void> { await page.goto('./'); await tap(page, 'start'); await tap(page, 'letter'); }
/** A job on every block there is labour and money for. */
export async function job(page: Page, name: string, tree?: RegExp): Promise<boolean> {
  await tab(page, 'Ground');
  const button = page.getByTestId(`job-${name}`);
  if (await button.count() === 0 || await button.isDisabled()) return false;
  await press(button);
  if (tree !== undefined) await press(page.getByRole('radio', { name: tree }));
  await tap(page, 'all');
  if (await page.getByTestId('do').isDisabled()) { await press(page.getByRole('button', { name: 'Back', exact: true })); return false; }
  await tap(page, 'do');
  return true;
}
/** Answers an event with the first thing that can be done, or with the one that is asked for. */
export async function answer(page: Page, choice?: number): Promise<void> {
  for (const i of choice === undefined ? [0, 1, 2] : [choice]) if (await page.getByTestId(`choice-${i}`).isEnabled()) { await tap(page, `choice-${i}`); return; }
  throw new Error('None of the answers can be given');
}
/** Picks a Season Card, and Mudge if that is the box by the road. An evening without any cannot be left, so it is said here and not after a long wait. */
export async function pick(page: Page, card = 0): Promise<void> {
  await expect(page.getByRole('dialog', { name: 'Evening' })).toBeVisible();
  if (await page.getByTestId('card-0').count() === 0) throw new Error('The evening shows no Season Cards, so the game cannot go on');
  const box = (await page.getByTestId(`card-${card}`).innerText()).includes(CARD_WORDS.puppy.title);
  await tap(page, `card-${card}`);
  if (box) await tap(page, 'puppy');
}
/**
 * Leaves a morning to the dog. One may sit at once, and even dig before anybody has said a word: then there is no leaving it
 * to the dog until that truffle is up. Each look taps once, and no sooner than a tap that is meant.
 */
export async function morning(page: Page): Promise<void> {
  const praise = page.getByTestId('praise'), lifting = page.getByTestId('lift'), done = page.getByTestId('done');
  await expect(async () => {
    if (await lifting.count() > 0) await lift(page);
    else if (await praise.count() > 0) await tap(page, 'praise');
    else if (await done.count() > 0) await tap(page, 'done');
    else if (await page.getByTestId('skip').count() > 0) await page.getByTestId('skip').tap({ timeout: 2_000 });
    expect(await phase(page)).not.toBe('hunt');
  }).toPass({ intervals: [600], timeout: 90_000 });
}
/** Answers whatever lies over the orchard, until there is work again or the run is over. Returns what it met. */
export async function settle(page: Page): Promise<string[]> {
  const met: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    const { now, there } = await page.evaluate(() => ({ now: document.querySelector('main')?.dataset['phase'] ?? '', there: ['first', 'choice-0', 'guess-true'].filter((id) => document.querySelector(`[data-testid=${id}]`) !== null) }));
    if (there.includes('first')) { await tap(page, 'first'); met.push('first'); continue; }
    if (now === 'work' || now === 'over') return met;
    met.push(now);
    if (now === 'evening') await pick(page);
    else if (now === 'event') { if (there.includes('choice-0')) await answer(page); else await tap(page, there.includes('guess-true') ? 'guess-true' : 'goon'); }
    else if (now === 'hunt') await morning(page);
    else if (now === 'lifeline') await sure(page, 'way-share');
    else if (now === 'won') await tap(page, 'stay');
  }
  throw new Error(`There is no end to it: ${met.join(', ')}`);
}
/** Ends the season, also when truffles are left in the ground, and answers what comes of it. */
export async function endSeason(page: Page): Promise<string[]> { await leaveChoice(page); await sure(page, 'end'); return settle(page); }
/** On a short screen the choice of a block for a hunt takes the place of the button that ends the season. */
export async function leaveChoice(page: Page): Promise<void> {
  if (await page.getByTestId('setout').count() > 0 && !await page.getByTestId('end').isVisible()) await press(page.getByRole('button', { name: /^(Back|Change or stop)$/ }));
}
/** Sends somebody looking for truffles, from a block that is tapped on the picture. */
export async function setOut(page: Page, way: 'mudge' | 'hire' | 'rake', block = 9): Promise<void> {
  await tab(page, 'Kennel');
  await tap(page, `way-${way}`);
  await tapBlock(page, block);
  await tap(page, 'setout');
}
/** Where the middle of a block is on the screen, and how far it is from there up to its corner. */
export interface Place { readonly x: number; readonly y: number; readonly up: number }
/**
 * Waits until the land is drawn where the panels leave it now. The game goes by the last picture when it is tapped, as a
 * thumb does, and that comes later than the panels: the land hears of another height of the dock once the browser has
 * laid it out, and is then drawn at its own pace. So this counts no pictures of the browser, but looks for the land's own.
 */
export const drawn = (page: Page): Promise<void> => page.evaluate(async () => {
  // After the first of these the dock is laid out and the land hears of it, before the second.
  for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);
  const gl = document.querySelector('canvas')?.getContext('webgl2');
  if (gl == null || gl.isContextLost()) throw new Error('There is no picture of the land');
  await new Promise<void>((done) => { gl.drawElements = (...how) => { Reflect.deleteProperty(gl, 'drawElements'); gl.drawElements(...how); done(); }; });
});
/** Asks the game itself, once the land lies still: whoever goes by keys gets a label at the block, on its upper corner or on its lower one. */
export async function placesOf(page: Page, ids: readonly number[], what: 'block' | 'patch' = 'block'): Promise<Place[]> {
  await drawn(page);
  const corners = await page.evaluate(async ([all, kind]) => {
    const corner = async (one: number): Promise<{ x: number; y: number; side: number }> => {
      document.querySelector<HTMLElement>(`[data-testid=${kind}-${one}]`)?.focus();
      await new Promise(requestAnimationFrame);
      const label = document.querySelector<HTMLElement>('main > .tag');
      if (label === null) throw new Error(`Block ${one} has no label when the keys are on it`);
      return { x: parseFloat(label.style.left), y: parseFloat(label.style.top), side: label.style.transform.includes('calc') ? -1 : 1 };
    };
    // Neighbours share their corners, and each ask waits for a picture, which is slow without a graphics chip. So each is asked once.
    const said: { x: number; y: number; side: number }[] = [], asked = new Map<number, { x: number; y: number; side: number }>();
    for (const id of all) for (const one of [id, id % 4 < 3 ? id + 1 : id - 1]) { const known = asked.get(one) ?? await corner(one); asked.set(one, known); said.push(known); }
    (document.activeElement as HTMLElement | null)?.blur();
    return said;
  }, [ids, what] as const);
  return ids.map((id, i) => {
    const own = corners[i * 2], next = corners[i * 2 + 1], step = id % 4 < 3 ? 1 : -1;
    if (own === undefined || next === undefined) throw new Error('A block is not on the screen');
    // The next block along a row lies half a block lower, and the one before it half a block higher.
    const up = (next.y - own.y) / (step + next.side - own.side);
    return { x: own.x, y: own.y - own.side * up, up };
  });
}
/** A tap on a block of the picture. */
export async function tapBlock(page: Page, id: number, what?: 'block' | 'patch'): Promise<void> { await awake(page); const [place] = await placesOf(page, [id], what); if (place !== undefined) await page.touchscreen.tap(place.x, place.y); }
/** The part of the screen between the head and the dock. */
export async function free(page: Page): Promise<{ readonly top: number; readonly bottom: number; readonly width: number }> {
  const board = await page.getByTestId('board').boundingBox(), head = await page.locator('.head').boundingBox(), dock = await page.locator('.dock').boundingBox();
  if (board === null || head === null || dock === null) throw new Error('There is no picture between a head and a dock');
  return { top: head.y + head.height, bottom: dock.y, width: board.width };
}

/** How far a finger goes for a whole lift, and how little of that never tears, however slowly the pictures come. */
const REACH = 300, GENTLY = 9;
/** Where a thumb starts to pull: low, but above the button that a patient dog brings up over the dock. */
async function thumb(page: Page): Promise<{ readonly x: number; readonly y: number }> { const { bottom, width } = await free(page); return { x: width * 0.12, y: bottom - 12 }; }
/** Draws the truffle out as slowly as it wants: a little, and then a look at how far it has come. */
export async function lift(page: Page): Promise<void> {
  const lifting = page.getByTestId('lift'), { x, y: from } = await thumb(page);
  await expect(lifting).toBeVisible();
  await page.mouse.move(x, from); await page.mouse.down();
  // A pull before this one may have brought it some way up already.
  let come = await rises(page, -1);
  for (let y = from - GENTLY; y > from - REACH * 1.3 && come !== null; y -= GENTLY) { await page.mouse.move(x, y); come = await rises(page, come); }
  await page.mouse.up();
  await expect(lifting).toBeHidden();
}
/** Waits until it has come further than `was`, and says how far. Null once it is out. */
const rises = (page: Page, was: number): Promise<number | null> => page.evaluate(async (before) => {
  for (;;) {
    const now = document.querySelector('[data-testid=lift] [role=meter]')?.getAttribute('aria-valuenow') ?? null;
    if (now === null || Number(now) > before) return now === null ? null : Number(now);
    await new Promise(requestAnimationFrame);
  }
}, was);
/** Takes the picture away as a phone does that needs the memory, and gives it back. */
export const graphics = (page: Page, lost: boolean): Promise<void> => page.evaluate((away) => {
  const scope = window as unknown as { gl?: WEBGL_lose_context | null }, canvas = document.querySelector('canvas');
  scope.gl ??= canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
  if (away) scope.gl?.loseContext(); else scope.gl?.restoreContext();
}, lost);
/** Leaves it to the button that patient animals bring along. */
export async function ease(page: Page): Promise<void> { await press(page.getByRole('button', { name: 'Lift it for me' })); await expect(page.getByTestId('lift')).toBeHidden(); }
/** Pulls at it far too fast, once. */
export async function yank(page: Page): Promise<void> {
  await expect(page.getByTestId('lift')).toBeVisible();
  const { x, y } = await thumb(page);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - REACH * 0.7); await page.mouse.up();
}
/** Where a place in the rows is on the screen. */
export async function onScreen(page: Page, { x, y }: Spot): Promise<{ readonly x: number; readonly y: number }> {
  const { top, bottom, width } = await free(page), room = bottom - top, scale = Math.min(width / FIELD.w, room / FIELD.h);
  return { x: (width - FIELD.w * scale) / 2 + x * scale, y: top + (room - FIELD.h * scale) / 2 + y * scale };
}
/** Leads the dog with a finger to a place in the rows, and holds it there until the dog sits. The rows take a finger at any time. */
export async function lead(page: Page, spot: Spot): Promise<void> {
  const { bottom, width } = await free(page), to = await onScreen(page, spot);
  await expect(page.getByTestId('skip')).toBeEnabled();
  await page.mouse.move(width / 2, bottom - 20); await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  try { await expect(page.getByTestId('praise')).toBeVisible({ timeout: 40_000 }); } finally { await page.mouse.up(); }
}
/** Turns the row of the gates to its last card, one after the other. */
export async function toIsland(page: Page): Promise<void> {
  await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 }); await page.getByRole('radio', { checked: true }).focus();
  for (let at = 1, all = await page.getByRole('radio').count(); at < all; at += 1) { await page.keyboard.press('ArrowRight'); await expect(page.getByRole('radio').nth(at)).toHaveAttribute('aria-checked', 'true'); }
  await expect(page.getByTestId('place-cabbage')).toHaveAttribute('aria-checked', 'true');
}
