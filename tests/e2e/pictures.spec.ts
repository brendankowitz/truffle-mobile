/** What the canvas holds of the animals. Six of them at once would be more than a phone has room for. */
import { expect, test, type Page } from '@playwright/test';
import { newProfile } from '@progress/profile';
import { awake, comes, endSeason, graphics, lead, onScreen, setOut, tab, tap } from './playing';
import { after, at, goOn, kept, morningOf, walk } from './saves';

/** An animal's sheets: those whose pictures the page still has, and those that lie on the graphics card. */
interface Held { readonly pictures: readonly string[]; readonly card: readonly string[] }
/** Keeps count from before the game starts. The panels' own pictures are elements of the page, and not counted. */
const count = (page: Page): Promise<unknown> => page.addInitScript(() => {
  const made: WeakRef<HTMLImageElement>[] = [], card = new Map<unknown, string>();
  const gl = WebGL2RenderingContext.prototype as unknown as Record<'texImage2D' | 'deleteTexture', (...how: unknown[]) => unknown>, { texImage2D, deleteTexture } = gl;
  const sheets = (urls: readonly string[]): string[] => urls.flatMap((url) => /\/(dog-[a-z]+-[a-z]+)-[^/]*$/.exec(url)?.[1] ?? []).sort();
  window.Image = new Proxy(window.Image, { construct: (make, how) => { const one = Reflect.construct(make, how) as HTMLImageElement; made.push(new WeakRef(one)); return one; } });
  gl.texImage2D = function (this: WebGL2RenderingContext, ...how) { const from = how.at(-1); if (from instanceof HTMLImageElement) card.set(this.getParameter(this.TEXTURE_BINDING_2D), from.src); return Reflect.apply(texImage2D, this, how); };
  gl.deleteTexture = function (this: WebGL2RenderingContext, ...how) { card.delete(how[0]); return Reflect.apply(deleteTexture, this, how); };
  window.addEventListener('webglcontextlost', () => { card.clear(); }, true);
  (window as unknown as { held: () => Held }).held = () => ({ pictures: sheets(made.flatMap((one) => one.deref()?.src ?? [])), card: sheets([...card.values()]) });
});
/** A picture that nobody refers to any more goes when the browser next clears up, so it is asked to. */
const held = async (page: Page): Promise<Held> => { await page.requestGC(); return page.evaluate(() => (window as unknown as { held: () => Held }).held()); };
const only = async (page: Page, who: string): Promise<void> => {
  await expect.poll(async () => (await held(page)).pictures, { timeout: 20_000 }).toEqual(['dig', 'sit', 'sniff', 'trot'].map((mood) => `dog-${who}-${mood}`));
  await expect.poll(async () => (await held(page)).card.map((name) => name.split('-')[1]).filter((name, i, all) => all.indexOf(name) === i)).toEqual([who]);
};
/** Leads the dog away and looks at the place where it stood. With less movement nothing else there can change. */
async function drawn(page: Page, hunt: ReturnType<typeof morningOf>): Promise<void> {
  const from = { ...hunt.dog }, to = walk(hunt), { x, y } = await onScreen(page, from);
  // Else the ring round the dog that sits would do for the dog.
  expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeGreaterThan(20);
  const look = async (): Promise<string> => (await page.screenshot({ clip: { x: x - 12, y: y - 12, width: 24, height: 24 } })).toString('base64');
  const there = await look();
  await lead(page, to);
  expect(await look()).not.toBe(there);
}

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await count(page); });

test('a lesson and then a morning with the hired dog show each animal, and hold only that one', async ({ page }) => {
  test.slow();
  const state = after(at('autumn'), { type: 'buy', what: 'puppy' });
  // A dog that nobody praises would dig, and the lift would lie over the way home.
  await goOn(page, state, { settings: { ...newProfile().settings, patient: true } });
  await tab(page, 'Kennel');
  await tap(page, 'train');
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  await drawn(page, morningOf(state, { lesson: true, patient: true }));
  await only(page, 'mudge');
  await tap(page, 'home');
  await endSeason(page);
  await setOut(page, 'hire', 6);
  await comes(page, 'hunt');
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  const { run } = await kept(page);
  if (run === null) throw new Error('The morning is not saved');
  await drawn(page, morningOf(run, { patient: true }));
  await only(page, 'biscotti');
});

test('the dog is still there after the phone took the picture and gave it back', async ({ page }) => {
  const state = at('hunt');
  await goOn(page, state);
  await expect(page.getByTestId('skip')).toBeEnabled({ timeout: 20_000 });
  await graphics(page, true);
  await expect(page.getByRole('alert')).toContainText('The picture is gone');
  expect((await held(page)).card).toEqual([]);
  await graphics(page, false);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await awake(page);
  await drawn(page, morningOf(state));
  await only(page, 'biscotti');
});
