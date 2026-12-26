/** Plays the game the way a thumb does, for the tests and for the pictures in the README. */
import { expect, type Locator, type Page } from '@playwright/test';
import { FIELD, type Spot } from '@game/hunt';

/** For half a second after a sheet has closed or changed, the game takes no taps, and the page says so. */
export const awake = async (page: Page): Promise<void> => { await expect(page.locator('html[data-settling]')).toHaveCount(0); };
/** A tap that is meant. It waits until it could be made, as the sheet before may still be closing, and then until the game listens. */
export const press = async (one: Locator): Promise<void> => { await one.tap({ trial: true }); await awake(one.page()); await one.tap(); };
export const tap = async (page: Page, id: string): Promise<void> => { await press(page.getByTestId(id)); };
export const phase = async (page: Page): Promise<string | null> => page.locator('main').getAttribute('data-phase');
/** Waits for the game to be in a phase. */
export const comes = async (page: Page, to: string): Promise<void> => { await expect(page.locator('main')).toHaveAttribute('data-phase', to); };
export const tab = async (page: Page, name: 'Ground' | 'Farm' | 'Kennel' | 'Bank'): Promise<void> => { await press(page.getByRole('navigation').getByRole('button', { name, exact: true })); };
/** What costs something asks first, and takes a second tap that comes at once for a slip. So this taps until the game has moved on. */
export async function sure(page: Page, id: string): Promise<void> {
  const was = await phase(page), moved = async (): Promise<boolean> => (await phase(page)) !== was;
  await tap(page, id);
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
/** Picks a Season Card. An evening without any cannot be left, so it is said here and not after a long wait. */
export async function pick(page: Page, card = 0): Promise<void> {
  await expect(page.getByRole('dialog', { name: 'Evening' })).toBeVisible();
  if (await page.getByTestId('card-0').count() === 0) throw new Error('The evening shows no Season Cards, so the game cannot go on');
  await tap(page, `card-${card}`);
}
/** Answers whatever lies over the orchard, until there is work again or the run is over. Returns what it met. */
export async function settle(page: Page): Promise<string[]> {
  const met: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    if (await page.getByTestId('first').isVisible()) { await tap(page, 'first'); met.push('first'); continue; }
    const now = await phase(page) ?? '';
    if (now === 'work' || now === 'over') return met;
    met.push(now);
    if (now === 'evening') await pick(page);
    else if (now === 'event') { if (await page.getByTestId('choice-0').isVisible()) await answer(page); else await tap(page, await page.getByTestId('guess-true').isVisible() ? 'guess-true' : 'goon'); }
    else if (now === 'hunt') await tap(page, 'skip');
    else if (now === 'market') await tap(page, 'sell');
    else if (now === 'lifeline') await sure(page, 'way-share');
    else if (now === 'won') await tap(page, 'stay');
  }
  throw new Error(`There is no end to it: ${met.join(', ')}`);
}
/** Ends the season, also when truffles are left in the ground, and answers what comes of it. */
export async function endSeason(page: Page): Promise<string[]> { await sure(page, 'end'); return settle(page); }
/** Sends somebody looking for truffles, from a block that is tapped on the picture. */
export async function setOut(page: Page, way: 'mudge' | 'hire' | 'rake', block = 9): Promise<void> {
  await tab(page, 'Kennel');
  await tap(page, `way-${way}`);
  await tapBlock(page, block);
  await tap(page, 'setout');
}
/** Where the middle of a block is on the screen, and how far it is from there up to its corner. */
export interface Place { readonly x: number; readonly y: number; readonly up: number }
/** Asks the game itself: whoever goes by keys gets a label at the block, on its upper corner or on its lower one. */
export async function placesOf(page: Page, ids: readonly number[]): Promise<Place[]> {
  const corners = await page.evaluate(async (all) => {
    const said: { x: number; y: number; side: number }[] = [];
    for (const id of all) for (const one of [id, id % 4 < 3 ? id + 1 : id - 1]) {
      document.querySelector<HTMLElement>(`[data-testid=block-${one}]`)?.focus();
      await new Promise(requestAnimationFrame);
      const label = document.querySelector<HTMLElement>('main > .tag');
      if (label === null) throw new Error(`Block ${one} has no label when the keys are on it`);
      said.push({ x: parseFloat(label.style.left), y: parseFloat(label.style.top), side: label.style.transform.includes('calc') ? -1 : 1 });
    }
    (document.activeElement as HTMLElement | null)?.blur();
    return said;
  }, ids);
  return ids.map((id, i) => {
    const own = corners[i * 2], next = corners[i * 2 + 1], step = id % 4 < 3 ? 1 : -1;
    if (own === undefined || next === undefined) throw new Error('A block is not on the screen');
    // The next block along a row lies half a block lower, and the one before it half a block higher.
    const up = (next.y - own.y) / (step + next.side - own.side);
    return { x: own.x, y: own.y - own.side * up, up };
  });
}
/** A tap on a block of the picture. */
export async function tapBlock(page: Page, id: number): Promise<void> { const [place] = await placesOf(page, [id]); await awake(page); if (place !== undefined) await page.touchscreen.tap(place.x, place.y); }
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
  for (let y = from - GENTLY; y > from - REACH * 1.3 && await lifting.isVisible(); y -= GENTLY) {
    const was = await lifted(page);
    await page.mouse.move(x, y);
    await page.waitForFunction((before) => { const now = document.querySelector('[data-testid=lift] [role=meter]')?.getAttribute('aria-valuenow'); return now === undefined || Number(now) > before; }, was);
  }
  await page.mouse.up();
  await expect(lifting).toBeHidden();
}
const lifted = async (page: Page): Promise<number> => page.evaluate(() => Number(document.querySelector('[data-testid=lift] [role=meter]')?.getAttribute('aria-valuenow') ?? 0));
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
