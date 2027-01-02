/** The pictures in the README. Each orchard is played to its moment by the game's own rules, and the real game draws it. */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { seasonOf, yearOf, type PlaceId } from '@game/content';
import { momentsOf } from '@game/photo';
import { FIELD, stepHunt, type Spot } from '@game/hunt';
import { replayOf } from '@game/replay';
import { starsOf } from '@game/stars';
import type { GameState } from '@game/state';
import { CANTERBURY } from '../balance/canterbury';
import { CAREFUL, play, raises, type Habits } from '../balance/players';
import { TERUEL } from '../balance/teruel';
import { awake, comes, lead, onScreen, press, tab, tap, tapBlock } from '../e2e/playing';
import { goOn, morningOf, walk } from '../e2e/saves';

// Nothing moves by itself, so that the same game gives the same pictures.
test.use({ contextOptions: { reducedMotion: 'reduce' } });
/** Lets the picture settle: sheets slide in, and a face stops talking. */
const snap = async (page: Page, name: string): Promise<void> => { await awake(page); await page.waitForTimeout(2_500); await page.screenshot({ path: `test-results/shots/${name}.png` }); };
const open = async (page: Page): Promise<void> => { await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible({ timeout: 30_000 }); };

const README = readFileSync('README.md', 'utf8');
/** What the README says of a picture has to be in it, where it can be seen, and not under a sheet or beyond an edge. Each of these stands in both, to the letter. */
const says = async (page: Page, ...words: readonly string[]): Promise<void> => {
  for (const word of words) { expect(README.includes(word), `the README says ${word}`).toBe(true); await expect.poll(() => page.evaluate(seen, word), `the picture shows ${word}`).toBe(true); }
};

/** Runs in the page. The smallest element that holds the words counts, and its middle has to be on top there. */
const seen = (word: string): boolean => [...document.querySelectorAll('main *')].some((one) => {
  if (!one.textContent.includes(word) || [...one.children].some((part) => part.textContent.includes(word))) return false;
  const { x, y, width, height } = one.getBoundingClientRect(), top = document.elementFromPoint(x + width / 2, y + height / 2);
  return top !== null && one.contains(top) && one.checkVisibility({ opacityProperty: true }) && x >= 0 && y >= 0 && x + width <= innerWidth && y + height <= innerHeight;
});

type Stop = (state: GameState) => boolean;
/** The first orchard with these habits that comes to the moment. It is the same one every time. None of the smaller events come, so that a new one does not change every picture. */
function when(habits: Partial<Habits>, stop: Stop, place: PlaceId = 'gisborne'): GameState {
  for (let seed = 1; seed < 500; seed += 1) { const { state } = play(seed, { ...CAREFUL, stories: 'none', ...habits }, stop, place); if (stop(state)) return state; }
  throw new Error('No orchard comes to this moment any more');
}
const sweet: Stop = ({ blocks }) => blocks.every(({ known }) => known.ph !== null && known.ph.value >= 7.5 && known.ph.value <= 8.3);
const summer: Stop = (s) => s.phase === 'work' && seasonOf(s.season) === 'summer' && yearOf(s.season) === 4 && s.cash > 3_000 && s.dog !== null && sweet(s) && s.blocks.filter(({ brule }) => brule).length > 7;
/** After the last hunt of the winter, with all of it in the basket. */
const scales: Stop = (s) => s.phase === 'work' && s.crop !== null && s.labour === 0 && s.cash > 0 && s.signed > 0 && (s.years.at(-1)?.kg ?? 0) > 20 && yearOf(s.season) === 9;
const cleared: Stop = (s) => s.phase === 'won' && yearOf(s.season) === 9;
const bare: Stop = (s) => s.phase === 'work' && s.season === 5 && s.dog === null && s.cash > 5_000;
const morning: Stop = (s) => s.phase === 'hunt' && s.firstTruffle !== null && morningOf(s).truffles.length > 2;
/** Two blocks have been searched, and flies still dance over others. */
const between: Stop = (s) => s.phase === 'work' && s.crop !== null && s.labour > 0 && s.hunted.length === 2 && s.crop.black > 4 && s.cash > 0 && swarms(s).length > 1;
const swarms = (s: GameState): readonly number[] => s.blocks.filter(({ id, flies }) => flies && !s.hunted.includes(id)).map(({ id }) => id);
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
const evening: Stop = (s) => s.phase === 'evening' && seasonOf(s.season) === 'autumn' && s.tale.includes('bigStorm') && s.cash > 3_000 && yearOf(s.season) > 4;
const sour: Stop = (s) => s.phase === 'over' && s.ending === 'short' && replayOf(s)?.cause === 'sour';

/** A fantail by grown trees, and the moment in which all of it is seen, busy and with its face to us. Null where it has none, or where nobody can step nearer first. */
const poses = ({ wild }: GameState): { readonly near: number; readonly at: number } | null => {
  if (wild.visit?.kind !== 'fantail') return null;
  const moments = momentsOf(wild.visit.seed), at = moments.findIndex((one) => one.whole && one.facing && one.doing), near = moments.findIndex(({ wary }) => !wary);
  return at < 0 || near > at ? null : { near, at };
};
const visited: Stop = (s) => s.phase === 'work' && seasonOf(s.season) === 'spring' && yearOf(s.season) >= 8 && s.wild.photos.fantail === undefined && poses(s) !== null;
/** Two stars are won, and the third is out of reach. */
const starry: Stop = (s) => s.phase === 'work' && s.won && starsOf(s).join() === 'early,full';

/** A spring or a summer in North Canterbury, after a dry summer and before another that is likely, with somebody at home. */
const parched = (season: 'spring' | 'summer', also: Stop = () => true): Stop => (s) => s.phase === 'work' && seasonOf(s.season) === season && yearOf(s.season) === 6 && s.water !== null && s.water.outlook === 2 && s.water.dry > 0 && s.dog !== null && s.cash > 6_000 && also(s);
const dry = (stop: Stop): GameState => when({ ...CANTERBURY['readerWithDog'], ...raises('dachshund') }, stop, 'canterbury');

test('title', async ({ page }) => { await open(page); await snap(page, 'title'); });
test('lime', async ({ page }) => {
  await open(page); await tap(page, 'start'); await tap(page, 'letter');
  await tap(page, 'job-lime'); await tap(page, 'all');
  await says(page, '20 blocks', '4 labour', '$1,300');
  await snap(page, 'lime');
});
test('orchard', async ({ page }) => { await goOn(page, when(raises('beagle'), summer)); await snap(page, 'orchard'); });
test('below', async ({ page }) => { await goOn(page, when(raises('beagle'), summer)); await press(page.getByRole('button', { name: 'Look below' })); await snap(page, 'below'); });
test('evening', async ({ page }) => { await goOn(page, when({}, evening)); await comes(page, 'evening'); await says(page, '$5,753', 'Somebody’s sheep', 'An old forecaster'); await snap(page, 'evening'); });
test('kennel', async ({ page }) => {
  await goOn(page, when({}, bare)); await tab(page, 'Kennel');
  await tap(page, 'who-piglet');
  await says(page, '$2,500');
  await snap(page, 'kennel');
});
test('blocks', async ({ page }) => {
  const state = when(raises('piglet'), between), [block] = swarms(state);
  if (block === undefined) throw new Error('There are no flies');
  await goOn(page, state); await tab(page, 'Kennel');
  await tap(page, 'way-mudge'); await tapBlock(page, block);
  await says(page, '1 labour');
  await snap(page, 'blocks');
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
test('market', async ({ page }) => { await goOn(page, when({}, scales)); await tap(page, 'market'); await says(page, '33.5 kg', '$30,377'); await snap(page, 'market'); });
test('won', async ({ page }) => { await goOn(page, when({}, cleared)); await comes(page, 'won'); await says(page, 'Ms Adaeze Okafor', 'Year 9'); await snap(page, 'won'); });
test('knew', async ({ page }) => { await goOn(page, when({ doses: 2, top: false }, sour)); await comes(page, 'over'); await tap(page, 'ground'); await says(page, 'A1', '6.9'); await snap(page, 'knew'); });
test('visitor', async ({ page }) => { await goOn(page, when({}, visited)); await expect(page.getByTestId('visitor').locator('img.wild')).toBeVisible(); await expect(page.getByTestId('visitor')).toHaveText('A fantail'); await snap(page, 'visitor'); });
test('picture', async ({ page }) => {
  const state = when({}, visited), way = poses(state);
  if (way === null) throw new Error('The fantail never poses');
  await goOn(page, state); await tap(page, 'visitor'); await tap(page, 'aim');
  for (let at = 0; at <= way.at; at += 1) { if (at === way.near) await tap(page, 'nearer'); if (at < way.at) await tap(page, 'wait'); }
  await tap(page, 'shoot');
  await says(page, '$160');
  await snap(page, 'picture');
});
test('stars', async ({ page }) => {
  await goOn(page, when(raises('beagle'), starry)); await press(page.getByRole('button', { name: 'Ledger' }));
  await page.getByTestId('stars').evaluate((list) => { list.scrollIntoView({ block: 'center' }); });
  await says(page, 'Early', 'Full', 'Small');
  await snap(page, 'stars');
});
// The land, the offer of one spring, and what is left to do when the pipes do not reach every block.
test('canterbury', async ({ page }) => { await goOn(page, dry(parched('spring'))); await says(page, 'likely'); await snap(page, 'canterbury'); });
test('water', async ({ page }) => { await goOn(page, dry(parched('spring'))); await tab(page, 'Farm'); await tap(page, 'water'); await says(page, '$1,694'); await snap(page, 'water'); });
test('straw', async ({ page }) => {
  await goOn(page, dry(parched('summer', ({ water }) => water !== null && water.watered.length > 0 && water.watered.length < 14 && water.straw.length === 0)));
  await tab(page, 'Farm'); await tap(page, 'water'); await tap(page, 'straw'); await tap(page, 'all');
  await says(page, '14 blocks');
  await snap(page, 'straw');
});
/** Teruel: a winter with its traps out and one of each count, and the end of a run that fell short. */
const trapped = (stop: Stop): GameState => when(TERUEL.withDog, stop, 'teruel');
const counted: Stop = ({ beetles }) => beetles !== null && beetles.week > 1 && !beetles.last && new Set(beetles.counts.filter(({ week }) => week === beetles.week - 1).map(({ tally }) => tally)).size === 3;
test('flags', async ({ page }) => { await goOn(page, trapped((s) => s.phase === 'work' && s.labour > 0 && yearOf(s.season) === 3 && counted(s))); await says(page, '9.4 kg', '10% spoiled'); await snap(page, 'flags'); });
test('traps', async ({ page }) => { await goOn(page, trapped((s) => s.phase === 'traps' && yearOf(s.season) === 3 && counted(s) && (s.beetles?.dug?.spoiled ?? 0) > 0)); await says(page, 'You may move one trap'); await snap(page, 'traps'); });
test('nests', async ({ page }) => {
  await goOn(page, when(TERUEL.learner, (s) => s.phase === 'over' && s.ending === 'short', 'teruel')); await comes(page, 'over'); await tap(page, 'ground');
  await page.getByTestId('boards').evaluate((list) => { list.scrollIntoView({ block: 'center' }); });
  await says(page, 'It came from the nest beside it'); await snap(page, 'nests');
});
