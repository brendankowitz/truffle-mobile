/** A page on which everybody who lives does what the test says, when it says so. */
import { expect, type Page } from '@playwright/test';
import frames from '../../design/art/frames.json' with { type: 'json' };
import { LASTS } from '../../src/app/life';

export const FRAMES = frames as unknown as Readonly<Record<string, readonly number[]>>;
/** No chance is as great as this. It makes everybody wait for a minute and a half, or for an hour, before the first thing they do. */
const LONG = 1_000;
export const chance = (page: Page, value: number): Promise<void> => page.evaluate((to) => { (window as unknown as { roll: number }).roll = to; }, value);
/** Before the page opens. Without a graphics chip the land takes most of the time, so where nobody looks at it, all goes on as ever but for the drawing itself. */
export async function fix(page: Page, land: boolean): Promise<void> {
  if (!land) await page.addInitScript(() => { for (const { prototype } of [WebGLRenderingContext, WebGL2RenderingContext]) for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (draw in prototype) Object.defineProperty(prototype, draw, { value: () => undefined }); });
  else await page.addInitScript(() => { const { prototype } = WebGL2RenderingContext, { texImage2D } = prototype as unknown as { texImage2D: (...how: unknown[]) => unknown }, met: string[] = []; (window as unknown as { met: string[] }).met = met; Object.defineProperty(prototype, 'texImage2D', { value(this: WebGL2RenderingContext, ...how: unknown[]) { const from = how.at(-1); if (from instanceof HTMLImageElement) met.push(from.src); return Reflect.apply(texImage2D, this, how); } }); });
  await page.clock.install();
  await page.addInitScript((to) => { const scope = window as unknown as { roll: number }; scope.roll = to; Math.random = () => scope.roll; }, LONG);
}
/** Waits until the companion stands on the land. Its pictures come after everything else, and go to the graphics card when it is drawn for the first time. */
export const stands = (page: Page, who: string): Promise<void> => expect.poll(() => page.evaluate((name) => (window as unknown as { met: string[] }).met.some((url) => url.includes(`/walk-${name}-`)), who)).toBe(true);
/** Stops the clock once everything has come up, pictures too, and lets the long wait pass. What they do after it goes by that chance. All in one jump: a slow page takes seconds from one question to the next, and the clock cannot be stopped at a time that is over. */
export async function halt(page: Page, roll: number): Promise<void> {
  await page.evaluate(() => Promise.all([...document.images].map((one) => one.decode())));
  await page.evaluate(() => Promise.all(document.getAnimations().filter((one) => one.effect?.getTiming().iterations !== Infinity).map(({ finished }) => finished)));
  await chance(page, roll);
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 5_000_000);
}
/** Longer than anything they do. A jump rings each timer once and no more, and the next change is counted from after it. So everybody goes on by one change, or by none if somebody else begins in the middle of the jump, and no pose is missed. */
const BEAT = Math.max(...Object.values(LASTS).map(([, most]) => most)) + 1;
export const beat = (page: Page): Promise<void> => page.clock.fastForward(BEAT);
/** Lets the clock go on. Whoever comes up from now on waits again. */
export async function flow(page: Page): Promise<void> { await chance(page, LONG); await page.clock.resume(); }
export const hide = (page: Page, hidden: boolean): Promise<void> => page.evaluate((to) => { Object.defineProperty(document, 'hidden', { value: to, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);

/** By how much the pixel differs that differs most, in the whole picture or in so much of it from the top. */
export const apart = (page: Page, one: string, other: string, part = 1): Promise<number> => page.evaluate(async ([both, share]) => {
  const [a, b] = await Promise.all(both.map(async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; const on = canvas.getContext('2d'); on?.drawImage(image, 0, 0); return on?.getImageData(0, 0, image.width, image.height).data; }));
  if (a === undefined || b === undefined || a.length !== b.length) throw new Error('The pictures are not of one size');
  return a.slice(0, a.length * share).reduce((most, value, i) => Math.max(most, Math.abs(value - (b[i] ?? 0))), 0);
}, [[one, other], part] as const);
/** The places of all that can be pressed or read. */
export const boxes = (page: Page): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll('main :is(button, p, b, small, em, h2, h3, .face, .animal, .kennel, .sheet, .dock)')].map((one) => { const { left, top, width, height } = one.getBoundingClientRect(); return `${one.tagName} ${one.className} ${[left, top, width, height].join()}`; }));
