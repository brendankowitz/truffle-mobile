/** The pictures in the README. Each orchard is played to its moment by the game's own rules, and the real game draws it. */
import { expect, test, type Page } from '@playwright/test';
import { seasonOf, yearOf } from '@game/content';
import { FIELD, stepHunt, type Spot } from '@game/hunt';
import { replayOf } from '@game/replay';
import type { GameState } from '@game/state';
import { CAREFUL, play, raises, type Habits } from '../balance/players';
import { awake, comes, lead, onScreen, press, tab, tap } from '../e2e/playing';
import { at, goOn, morningOf, walk } from '../e2e/saves';

// Nothing moves by itself, so that the same game gives the same pictures.
test.use({ contextOptions: { reducedMotion: 'reduce' } });
/** Lets the picture settle: sheets slide in, and a face stops talking. */
const snap = async (page: Page, name: string): Promise<void> => { await awake(page); await page.waitForTimeout(2_500); await page.screenshot({ path: `test-results/shots/${name}.png` }); };
const open = async (page: Page): Promise<void> => { await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible({ timeout: 30_000 }); };

type Stop = (state: GameState) => boolean;
/** The first orchard with these habits that comes to the moment. It is the same one every time. */
function when(habits: Partial<Habits>, stop: Stop): GameState {
  for (let seed = 1; seed < 500; seed += 1) { const { state } = play(seed, { ...CAREFUL, ...habits }, stop); if (stop(state)) return state; }
  throw new Error('No orchard comes to this moment any more');
}
const sweet: Stop = ({ blocks }) => blocks.every(({ known }) => known.ph !== null && known.ph.value >= 7.5 && known.ph.value <= 8.3);
const summer: Stop = (s) => s.phase === 'work' && seasonOf(s.season) === 'summer' && yearOf(s.season) === 4 && s.cash > 3_000 && s.dog !== null && sweet(s) && s.blocks.filter(({ brule }) => brule).length > 7;
const scales: Stop = (s) => s.phase === 'work' && s.crop !== null && s.cash > 0 && s.signed > 0 && (s.years.at(-1)?.kg ?? 0) > 20;
const bare: Stop = (s) => s.phase === 'work' && s.season === 5 && s.dog === null && s.cash > 5_000;
const morning: Stop = (s) => s.phase === 'hunt' && s.firstTruffle !== null && morningOf(s).truffles.length > 2;
/** A morning starts in front, and who sits there shows its back. So the way goes up between the rows first, past nothing that smells, and then down to a truffle. Null where there is no such way. */
function down(state: GameState): { readonly up: Spot; readonly to: Spot } | null {
  if (!morning(state)) return null;
  for (const to of morningOf(state).truffles) for (const side of [-28, 28]) {
    const twin = morningOf(state), up = { x: to.x + side, y: to.y - 45 }, { dog } = twin;
    if (up.y < 15 || up.x < 10 || up.x > FIELD.w - 10) continue;
    for (let tick = 0; tick < UP * 30 && dog.mood !== 'sit'; tick += 1) stepHunt(twin, up);
    if (dog.mood === 'sit' || Math.hypot(dog.x - up.x, dog.y - up.y) > 4) continue;
    for (let tick = 0; tick < 300 && (dog.mood as string) !== 'sit'; tick += 1) stepHunt(twin, to);
    if ((dog.mood as string) === 'sit' && Math.hypot(dog.x - to.x, dog.y - to.y) < 8) return { up, to };
  }
  return null;
}
/** Seconds that are enough to get up there. */
const UP = 9;
const evening: Stop = (s) => s.phase === 'evening' && seasonOf(s.season) === 'autumn' && s.tale.length > 0 && s.cash > 3_000 && yearOf(s.season) > 4;
const sour: Stop = (s) => s.phase === 'over' && s.ending === 'short' && replayOf(s)?.cause === 'sour';

test('title', async ({ page }) => { await open(page); await snap(page, 'title'); });
test('letter', async ({ page }) => { await open(page); await tap(page, 'start'); await expect(page.getByTestId('letter')).toBeVisible(); await snap(page, 'letter'); });
test('lime', async ({ page }) => {
  await open(page); await tap(page, 'start'); await tap(page, 'letter');
  await tap(page, 'job-lime'); await tap(page, 'all');
  await snap(page, 'lime');
});
test('orchard', async ({ page }) => { await goOn(page, when(raises('beagle'), summer)); await snap(page, 'orchard'); });
test('below', async ({ page }) => { await goOn(page, when(raises('beagle'), summer)); await press(page.getByRole('button', { name: 'Look below' })); await snap(page, 'below'); });
test('evening', async ({ page }) => { await goOn(page, when({}, evening)); await comes(page, 'evening'); await snap(page, 'evening'); });
test('kennel', async ({ page }) => {
  await goOn(page, when({}, bare)); await tab(page, 'Kennel');
  await tap(page, 'who-piglet');
  await snap(page, 'kennel');
});
test('hunt', async ({ page }) => {
  const state = when(raises('cavalier'), (s) => down(s) !== null), way = down(state);
  if (way === null) throw new Error('There is no way down to a truffle');
  await goOn(page, state);
  const up = await onScreen(page, way.up);
  await expect(page.getByTestId('skip')).toBeEnabled();
  await page.mouse.move(up.x, up.y); await page.mouse.down(); await page.waitForTimeout(UP * 1_500); await page.mouse.up();
  await lead(page, way.to);
  await snap(page, 'hunt');
});
test('lift', async ({ page }) => {
  const state = when(raises('dachshund'), morning);
  await goOn(page, state); await lead(page, walk(morningOf(state)));
  await tap(page, 'praise');
  // Half of the way, and slowly enough that nothing tears.
  const up = page.getByRole('meter', { name: 'Lifted' });
  await expect(up).toBeVisible();
  await page.mouse.move(60, 640); await page.mouse.down();
  for (let y = 640; Number(await up.getAttribute('aria-valuenow')) < 55; y -= 6) { await page.mouse.move(60, y); await page.waitForTimeout(100); }
  await page.mouse.up();
  await snap(page, 'lift');
});
test('market', async ({ page }) => { await goOn(page, when({}, scales)); await comes(page, 'market'); await snap(page, 'market'); });
test('won', async ({ page }) => { await goOn(page, at('won')); await comes(page, 'won'); await snap(page, 'won'); });
test('knew', async ({ page }) => { await goOn(page, when({ doses: 2, top: false }, sour)); await comes(page, 'over'); await tap(page, 'ground'); await snap(page, 'knew'); });
