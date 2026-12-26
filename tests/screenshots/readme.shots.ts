/** The pictures in the README. Each orchard is played to its moment by the game's own rules, and the real game draws it. */
import { expect, test, type Page } from '@playwright/test';
import { seasonOf, yearOf } from '@game/content';
import { replayOf } from '@game/replay';
import type { GameState } from '@game/state';
import { CAREFUL, play, raises, type Habits } from '../balance/players';
import { awake, comes, press, tap } from '../e2e/playing';
import { at, goOn } from '../e2e/saves';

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
const scales: Stop = (s) => s.phase === 'market' && s.cash > 0 && s.signed > 0 && (s.years.at(-1)?.kg ?? 0) > 20;
const evening: Stop = (s) => s.phase === 'evening' && seasonOf(s.season) === 'autumn' && s.tale.length > 0 && s.cash > 3_000 && yearOf(s.season) > 4;
const sour: Stop = (s) => s.phase === 'over' && s.ending === 'short' && replayOf(s)?.cause === 'sour';

test('title', async ({ page }) => { await open(page); await snap(page, 'title'); });
test('letter', async ({ page }) => { await open(page); await tap(page, 'start'); await expect(page.getByTestId('letter')).toBeVisible(); await snap(page, 'letter'); });
test('lime', async ({ page }) => {
  await open(page); await tap(page, 'start'); await tap(page, 'letter');
  await tap(page, 'job-lime'); await tap(page, 'all');
  await snap(page, 'lime');
});
test('orchard', async ({ page }) => { await goOn(page, when(raises('mudge'), summer)); await snap(page, 'orchard'); });
test('below', async ({ page }) => { await goOn(page, when(raises('mudge'), summer)); await press(page.getByRole('button', { name: 'Look below' })); await snap(page, 'below'); });
test('evening', async ({ page }) => { await goOn(page, when({}, evening)); await comes(page, 'evening'); await snap(page, 'evening'); });
test('market', async ({ page }) => { await goOn(page, when({}, scales)); await comes(page, 'market'); await snap(page, 'market'); });
test('won', async ({ page }) => { await goOn(page, at('won')); await comes(page, 'won'); await snap(page, 'won'); });
test('knew', async ({ page }) => { await goOn(page, when({ doses: 2, top: false }, sour)); await comes(page, 'over'); await tap(page, 'ground'); await snap(page, 'knew'); });
