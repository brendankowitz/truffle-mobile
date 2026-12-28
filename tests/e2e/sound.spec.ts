/** Recorded music and voices in a real browser. The files are made up here, so that it does not matter which of them a build has. */
import { expect, test, type Page } from '@playwright/test';
import { press, tap } from './playing';
import { TONE } from './tone';

const LISTED = ['music-title', 'music-warm', 'voice-letter'].map((name) => `sound/${name}.mp3?v=1`).join(' ');
interface Heard { readonly at: number; readonly seconds: number; stopped: boolean }
/** Opens the game as if it had been built with these files, and notes what is played. Answers with what was asked for. */
async function open(page: Page, answer: (name: string) => { readonly status?: number; readonly body: Buffer | string }): Promise<string[]> {
  const asked: string[] = [];
  await page.addInitScript(() => {
    // They are called on their own nodes below.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    const heard: Heard[] = [], { start, stop } = AudioBufferSourceNode.prototype, notes = new WeakMap<AudioBufferSourceNode, Heard>();
    Object.assign(window, { heard });
    // Noise is a source too, but a short one.
    AudioBufferSourceNode.prototype.start = function (...how) { const seconds = this.buffer?.duration ?? 0; if (seconds > 1.5 && !this.loop) { const note = { at: Date.now(), seconds, stopped: false }; heard.push(note); notes.set(this, note); } start.apply(this, how); };
    AudioBufferSourceNode.prototype.stop = function (when) { const note = notes.get(this); if (note !== undefined) note.stopped = true; stop.call(this, when); };
  });
  await page.route(/\/(index\.html)?$/, async (route) => { const page = await route.fetch(); await route.fulfill({ response: page, body: (await page.text()).replace(/(name="sounds" content=")[^"]*/, `$1${LISTED}`) }); });
  await page.route('**/sound/*', async (route) => { const name = /([\w-]+)\.mp3/.exec(route.request().url())?.[1] ?? ''; asked.push(name); await route.fulfill({ contentType: 'audio/mpeg', ...answer(name) }); });
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeVisible({ timeout: 30_000 });
  return asked;
}
const heard = (page: Page): Promise<readonly Heard[]> => page.evaluate(() => (window as unknown as { heard: Heard[] }).heard);

test('music and voices come with the first touch, and a tap stops the voice', async ({ page }) => {
  const asked = await open(page, () => ({ body: TONE }));
  await page.waitForTimeout(1000);
  expect(asked).toEqual([]);
  await tap(page, 'start');
  await expect(page.getByTestId('letter')).toBeVisible();
  await expect.poll(async () => (await heard(page)).filter(({ stopped }) => !stopped).length).toBe(2);
  expect(asked).toContain('voice-letter'); expect(asked).toContain('music-warm');
  expect((await heard(page)).at(-1)?.seconds).toBeCloseTo(2, 1);
  await tap(page, 'letter');
  await expect.poll(async () => (await heard(page)).filter(({ stopped }) => !stopped).length).toBe(1);
});
test('a file that is missing or broken changes nothing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const asked = await open(page, (name) => (name === 'voice-letter' ? { status: 404, body: '' } : { body: 'no sound at all' }));
  await tap(page, 'start'); await tap(page, 'letter');
  await expect.poll(() => asked.length).toBeGreaterThan(1);
  await press(page.getByRole('button', { name: 'Look below' }));
  expect(await heard(page)).toEqual([]); expect(errors).toEqual([]);
});
for (const large of [false, true]) test(`the switches for them can be read and reached, ${large ? 'large' : 'plain'} text`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, () => ({ body: TONE }));
  await page.getByRole('button', { name: 'Settings' }).click();
  if (large) { await page.waitForTimeout(700); await page.getByRole('switch', { name: /^Larger text/ }).click(); }
  for (const name of [/^Music/, /^Voices/]) {
    const row = page.getByRole('switch', { name });
    await row.scrollIntoViewIfNeeded();
    const box = await row.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44); expect(box?.x).toBeGreaterThanOrEqual(0); expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
    expect(await row.evaluate((one) => one.scrollWidth <= one.clientWidth)).toBe(true);
    await expect(row).toBeChecked();
  }
});
