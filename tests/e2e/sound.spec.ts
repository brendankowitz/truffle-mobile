/** Recorded music and voices in a real browser. Most files are made up here, so that it does not matter which of them a build has. */
import { expect, test, type Page } from '@playwright/test';
import { comes, press, setOut, sure, tap, toIsland } from './playing';
import { at, goOn, lay } from './saves';
import { TONE } from './tone';

const LISTED = ['music-title', 'music-warm', 'voice-letter'].map((name) => `sound/${name}.mp3?v=1`).join(' ');
interface Heard { readonly at: number; readonly seconds: number; /** Where in the file it began. */ readonly offset: number; stopped: boolean }
/** Notes what is played. */
const listen = (page: Page): Promise<unknown> => page.addInitScript(() => {
  // They are called on their own nodes below.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const heard: Heard[] = [], { start, stop } = AudioBufferSourceNode.prototype, notes = new WeakMap<AudioBufferSourceNode, Heard>();
  Object.assign(window, { heard, clocks: new Set<BaseAudioContext>() });
  // Noise is a source too, but a short one.
  AudioBufferSourceNode.prototype.start = function (...how) { const seconds = this.buffer?.duration ?? 0; if (seconds > 1.5 && !this.loop) { const note = { at: Date.now(), seconds, offset: how[1] ?? 0, stopped: false }; (window as unknown as { clocks: Set<BaseAudioContext> }).clocks.add(this.context); heard.push(note); notes.set(this, note); } start.apply(this, how); };
  AudioBufferSourceNode.prototype.stop = function (when) { const note = notes.get(this); if (note !== undefined) note.stopped = true; stop.call(this, when); };
});
/** Opens the game as if it had been built with these files, and notes what is played. Answers with what was asked for. */
async function open(page: Page, answer: (name: string) => { readonly status?: number; readonly body: Buffer | string }): Promise<string[]> {
  const asked: string[] = [];
  await listen(page);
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

test('the music of this build goes with the place, and goes on where it was', async ({ page }) => {
  const asked: string[] = [], playing = async (): Promise<readonly Heard[]> => (await heard(page)).filter(({ stopped }) => !stopped);
  page.on('request', (request) => { const name = /sound\/(music-\w+)\.mp3/.exec(request.url())?.[1]; if (name !== undefined) asked.push(name); });
  /** One piece plays, and it is this one: each is fetched just before it starts. */
  const plays = async (name: string): Promise<Heard> => {
    await expect.poll(async () => [asked.at(-1), (await playing()).length], { timeout: 20_000 }).toEqual([name, 1]);
    const [piece] = await playing();
    expect(piece?.seconds).toBeGreaterThan(30);
    return piece as Heard;
  };
  const silent = (): Promise<void> => expect.poll(async () => (await playing()).length).toBe(0);
  await listen(page);
  await goOn(page, at('winter'));
  expect((await plays('music-cold')).offset).toBe(0);
  await page.waitForTimeout(2000);
  await press(page.getByRole('button', { name: 'Menu' }));
  await plays('music-title');
  await press(page.getByRole('button', { name: 'Settings' }));
  const row = page.getByRole('switch', { name: /^Music/ });
  await press(row); await silent();
  await press(row); await plays('music-title');
  await press(page.getByRole('button', { name: 'Done' }));
  await tap(page, 'continue');
  const back = await plays('music-cold');
  expect(back.offset).toBeGreaterThan(1.5);
  await page.waitForTimeout(1000);
  await setOut(page, 'mudge', 6); await comes(page, 'hunt');
  await plays('music-hunt');
  await sure(page, 'skip');
  expect((await plays('music-cold')).offset).toBeGreaterThan(back.offset + 0.8);
  const states = (): Promise<string[]> => page.evaluate(() => [...(window as unknown as { clocks: Set<BaseAudioContext> }).clocks].map(({ state }) => state));
  const hide = (state: string): Promise<void> => page.evaluate((now) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => now }); document.dispatchEvent(new Event('visibilitychange')); }, state);
  await hide('hidden'); await expect.poll(states).toEqual(['suspended']);
  await hide('visible'); await expect.poll(states).toEqual(['running']);
  await plays('music-cold');
});
test('the song of the title goes with the orchard in the middle, and comes only to whoever has it open', async ({ page }) => {
  const asked: string[] = []; page.on('request', (request) => { const name = /sound\/(music-\w+)\.mp3/.exec(request.url())?.[1]; if (name !== undefined) asked.push(name); });
  const plays = (name: string): Promise<void> => expect.poll(async () => [asked.at(-1), (await heard(page)).filter(({ stopped, seconds }) => !stopped && seconds > 30).length], { timeout: 20_000 }).toEqual([name, 1]);
  await listen(page);
  await lay(page, null, { feats: { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 9, wins: 1 } } }); await page.goto('./'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  await tap(page, 'place-gisborne'); await plays('music-title');
  await tap(page, 'place-plenty'); await plays('music-plenty');
  await tap(page, 'place-canterbury'); await plays('music-canterbury');
  await tap(page, 'place-plenty'); await plays('music-plenty');
  await tap(page, 'place-gisborne'); await plays('music-title');
});
for (const isOpen of [true, false]) test(`the song of Manjimup ${isOpen ? 'goes with its card, and ends with the first season there' : 'is not fetched while its card is locked'}`, async ({ page }) => {
  const asked: string[] = []; page.on('request', (request) => { const name = /sound\/(music-\w+)\.mp3/.exec(request.url())?.[1]; if (name !== undefined) asked.push(name); });
  const plays = (name: string): Promise<void> => expect.poll(async () => [asked.at(-1), (await heard(page)).filter(({ stopped, seconds }) => !stopped && seconds > 30).length], { timeout: 20_000 }).toEqual([name, 1]);
  const won = { bestKg: 31, wins: 1 }; await listen(page); await lay(page, null, { feats: { gisborne: won, plenty: won, canterbury: { bestKg: 31, wins: isOpen ? 1 : 0 } } }); await page.goto('./'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  await tap(page, 'place-gisborne'); await plays('music-title'); await tap(page, 'place-canterbury'); await plays('music-canterbury'); await tap(page, 'place-manjimup');
  if (!isOpen) { await expect(page.getByTestId('start')).toHaveText('Locked'); await page.waitForTimeout(1500); await plays('music-canterbury'); expect(asked).not.toContain('music-manjimup'); return; }
  await plays('music-manjimup'); const [song] = (await heard(page)).filter(({ stopped, seconds }) => !stopped && seconds > 30); expect(song?.seconds).toBeGreaterThan(60);
  await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 }); await tap(page, 'start'); await tap(page, 'letter'); await plays('music-warm');
});
for (const isOpen of [true, false]) test(`the song of the island ${isOpen ? 'goes with its card, and on through an evening there' : 'is not fetched while its card is locked'}`, async ({ page }) => {
  const asked: string[] = []; page.on('request', (request) => { const name = /sound\/(music-\w+)\.mp3/.exec(request.url())?.[1]; if (name !== undefined) asked.push(name); });
  const plays = (name: string): Promise<void> => expect.poll(async () => [asked.at(-1), (await heard(page)).filter(({ stopped, seconds }) => !stopped && seconds > 30).length], { timeout: 20_000 }).toEqual([name, 1]);
  const won = { bestKg: 31, wins: 1 }; await listen(page); await lay(page, null, { feats: { gisborne: won, plenty: won, canterbury: { bestKg: 31, wins: isOpen ? 1 : 0 } } }); await page.goto('./'); await expect(page.getByTestId('start')).toBeEnabled({ timeout: 30_000 });
  // No sound before the first touch.
  await tap(page, 'place-gisborne'); await plays('music-title'); await toIsland(page);
  // A locked card leaves the song of the orchard before it.
  if (!isOpen) { await plays('music-canterbury'); await page.waitForTimeout(1500); expect(asked).not.toContain('music-cabbage'); return; }
  await plays('music-cabbage'); const [song] = (await heard(page)).filter(({ stopped, seconds }) => !stopped && seconds > 30); expect(song?.seconds).toBeGreaterThan(60);
  await tap(page, 'start'); await tap(page, 'arrive'); await tap(page, 'read'); await expect(page.getByTestId('dig')).toBeVisible(); await page.waitForTimeout(1500); await plays('music-cabbage');
  await tap(page, 'leave'); await expect(page.getByTestId('place-cabbage')).toHaveAttribute('aria-checked', 'true'); await tap(page, 'place-canterbury'); await plays('music-canterbury');
});
test('a voice of this build speaks over its music', async ({ page }) => {
  await listen(page);
  await page.goto('./'); await tap(page, 'start');
  await expect(page.getByTestId('letter')).toBeVisible();
  const lengths = async (): Promise<string[]> => (await heard(page)).filter(({ stopped }) => !stopped).map(({ seconds }) => (seconds > 30 ? 'music' : 'voice')).sort();
  await expect.poll(lengths, { timeout: 20_000 }).toEqual(['music', 'voice']);
  await tap(page, 'letter');
  await expect.poll(lengths).toEqual(['music']);
});
