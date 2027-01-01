/** Whole runs and every way that one can end, by taps alone. */
import { expect, test, type Page } from '@playwright/test';
import { lastSeasonOf, LIFELINES, type Lifeline } from '@game/content';
import { replayOf } from '@game/replay';
import type { GameState } from '@game/state';
import { carryFrom, openRun } from '@progress/profile';
import { CAUSES, LIFELINE_WORDS } from '../../src/story/endings';
import { PLACE_WORDS } from '../../src/story/places';
import { dollars } from '../../src/app/words';
import { answer, begin, comes, endSeason, job, leaveChoice, pick, press, setOut, settle, sure, tab, tap, tapBlock } from './playing';
import { after, at, goOn, kept } from './saves';

/** From the last page of a run to the title, by way of the replay and the notebook. `last` is the same orchard at its end in node. */
async function closeTheGate(page: Page, last: GameState): Promise<void> {
  const ending = last.ending ?? 'none', cause = replayOf(last)?.cause ?? 'empty';
  if (ending === 'none') throw new Error('This orchard is not at its end');
  await expect(page.getByRole('dialog', { name: PLACE_WORDS.gisborne.endings[ending].title })).toBeVisible();
  await tap(page, 'ground');
  const replay = page.getByRole('dialog', { name: 'What the ground knew' });
  await expect(replay).toContainText(/Block [A-E][1-4] (was the poorest|had the most truffle)/);
  // The cause, how it could have been caught, and the season in which each thing happened out of sight.
  await expect(replay).toContainText(CAUSES[cause].was);
  await expect(replay).toContainText(CAUSES[cause].could);
  await expect(replay.getByRole('listitem').first()).toContainText('Planted, at pH');
  await replay.getByRole('textbox').fill('Lime first, then patience.');
  await tap(page, 'leave');
  await expect(page.getByRole('heading', { name: 'Trufflewick' })).toBeVisible();
  await expect(page.getByTestId('continue')).toHaveCount(0);
  await press(page.getByRole('button', { name: /^Almanac/ }));
  await press(page.getByRole('tab', { name: /notebook/ }));
  await expect(page.getByRole('textbox')).toHaveValue('Lime first, then patience.');
  await press(page.getByRole('button', { name: 'Close' }));
}

test.describe('with a quarter of the drawing', () => {
  // This one is by far the longest, and in Chromium without a graphics chip four fifths of its work were the picture. Buttons and blocks lie where they always do. WebKit has time to spare.
  test.use({ deviceScaleFactor: async ({ browserName }, give) => { await give(browserName === 'chromium' ? 0.5 : 1); } });
  test('one run from the gate to the end, with whatever comes', async ({ page }) => {
    test.slow();
    // Over a hundred sheets, and each would take its time to come up.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // This orchard meets pigs, cabbage, the wrong truffle and the bank on the way.
    await page.addInitScript(() => { crypto.getRandomValues = (into) => { if (into instanceof Uint32Array) into.fill(3); return into; }; });
    await page.goto('./');
    await tap(page, 'start');
    await expect(page.getByRole('dialog', { name: 'Trufflewick is yours' })).toBeVisible();
    await tap(page, 'letter');
    const met = new Set<string>();
    const winter = async (): Promise<void> => {
      await tab(page, 'Kennel');
      const hire = page.getByTestId('way-hire');
      if (await hire.count() > 0) { await setOut(page, await hire.isEnabled() ? 'hire' : 'rake'); for (const one of await settle(page)) met.add(one); }
    };
    for (let season = 0; season < lastSeasonOf('gisborne'); season += 1) {
      if (season < 3) expect(await job(page, 'lime')).toBe(true);
      if (season === 3) expect(await job(page, 'plant', /Hazel/)).toBe(true);
      if (season % 4 === 3 && season > 3) await winter();
      await comes(page, 'work');
      for (const one of await endSeason(page)) met.add(one);
    }
    await winter();
    await leaveChoice(page);
    await sure(page, 'end');
    await comes(page, 'evening');
    const evening = openRun(await kept(page));
    if (evening === null) throw new Error('The last evening was not saved');
    await pick(page);
    expect([...met].sort()).toEqual(['evening', 'event', 'first', 'hunt', 'lifeline']);
    await comes(page, 'over');
    await closeTheGate(page, after(evening, { type: 'card', pick: 0 }));
    const profile = await kept(page), { carry, bestKg } = profile, run = openRun(profile);
    expect(run).toBeNull();
    expect(bestKg).toBeGreaterThan(0);
    // The next orchard starts with what this one left: $70,000, and a tenth of the rest.
    await tap(page, 'start');
    await tap(page, 'letter');
    await expect(page.getByTestId('cash')).toContainText(dollars(70_000 + carry.cash));
  });
});

test('a thumb marks blocks on the picture, and does the work on them', async ({ page }) => {
  await begin(page);
  await tap(page, 'job-lime');
  await tapBlock(page, 9); await tapBlock(page, 10); await tapBlock(page, 0);
  await expect(page.getByTestId('do')).toContainText('3 blocks');
  await tapBlock(page, 10);
  await expect(page.getByTestId('do')).toContainText('2 blocks');
  await tap(page, 'do');
  await expect(page.getByTestId('cash')).toContainText(dollars(70_000 - 2 * 65));
  await tapBlock(page, 9);
  await expect(page.getByText('Bare ground, limed 1 time')).toBeVisible();
});

test('clearing the loan in the Bank wins, and whoever stays goes on working', async ({ page }) => {
  const state = at('nearlyWon');
  await goOn(page, state);
  await tab(page, 'Bank');
  await expect(page.getByTestId('repay')).toContainText('Clear the loan');
  await tap(page, 'repay');
  await comes(page, 'won');
  await expect(page.getByRole('dialog', { name: PLACE_WORDS.gisborne.endings.won.title })).toBeVisible();
  await tap(page, 'stay');
  await comes(page, 'work');
  await expect(page.getByText('Loan cleared')).toBeVisible();
  await expect(page.getByTestId('cash')).toContainText(dollars(state.cash - state.loan));
  await sure(page, 'end');
  await comes(page, 'evening');
});

test('whoever closes the book has won, and takes the good name, the dog and some savings along', async ({ page }) => {
  const state = at('nearlyWon');
  await goOn(page, state);
  await tab(page, 'Bank');
  await tap(page, 'repay');
  await tap(page, 'finish');
  await comes(page, 'over');
  const last = after(state, { type: 'repay', amount: state.loan }, { type: 'finish' });
  await closeTheGate(page, last);
  await expect(page.getByTestId('place-gisborne').getByText(/1 win/)).toBeVisible();
  const { carry, wins } = await kept(page), brought = carryFrom(last);
  expect(wins).toBe(1);
  expect(carry).toEqual(brought);
  expect(brought.mudge).toBe(true);
  await expect(page.getByTestId('start')).toContainText('You bring');
  await tap(page, 'start');
  await tap(page, 'letter');
  await expect(page.getByTestId('cash')).toContainText(dollars(70_000 + brought.cash));
  await tab(page, 'Kennel');
  await expect(page.getByTestId('train')).toBeVisible();
});

test('ten years without the goal end the run, and the sign stays up', async ({ page }) => {
  const state = at('lastEvening');
  await goOn(page, state);
  await pick(page);
  await comes(page, 'over');
  await closeTheGate(page, after(state, { type: 'card', pick: 0 }));
});

test('two bad years after a Lifeline leave the ground fallow', async ({ page }) => {
  const state = at('helped');
  await goOn(page, state);
  await pick(page);
  await comes(page, 'over');
  const last = after(state, { type: 'card', pick: 0 });
  expect(last.ending).toBe('fallow');
  await closeTheGate(page, last);
});

for (const way of Object.keys(LIFELINES) as Lifeline[]) {
  test(`two bad years bring a Lifeline: ${LIFELINE_WORDS[way].title.toLowerCase()}`, async ({ page }) => {
    const state = at('secondBadYear');
    await goOn(page, state);
    await pick(page);
    await comes(page, 'lifeline');
    // One tap only asks.
    await tap(page, `way-${way}`);
    await expect(page.getByTestId(`way-${way}`)).toContainText('Shake on it?');
    await comes(page, 'lifeline');
    await sure(page, `way-${way}`);
    await comes(page, 'work');
    await expect(page.getByTestId('cash')).toContainText(dollars(after(state, { type: 'card', pick: 0 }).cash + LIFELINES[way].cash));
    expect(openRun(await kept(page))?.lifeline).toBe(way);
    await tab(page, 'Bank');
    await expect(page.getByRole('button', { name: /Buy back the caravan/ })).toHaveCount(way === 'caravan' ? 1 : 0);
  });
}

for (const [id, choice] of [['pigs', 2], ['wrong', 0], ['cabbage', 2]] as const) {
  test(`an event is answered, guessed at and explained: ${id}`, async ({ page }) => {
    await goOn(page, at(id));
    await answer(page, choice);
    await expect(page.getByRole('heading', { name: 'True or Truffle?' })).toBeVisible();
    await tap(page, `guess-${{ pigs: 'true', wrong: 'inspired', cabbage: 'tall' }[id]}`);
    await expect(page.getByText('You had it right.')).toBeVisible();
    await tap(page, 'goon');
    await comes(page, 'work');
  });
}
