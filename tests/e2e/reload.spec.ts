/** A phone may close the page at any moment. Whatever was going on then is still going on afterwards. */
import { expect, test, type Page } from '@playwright/test';
import type { GameState, Phase } from '@game/state';
import type { Command } from '@game/step';
import { carryFrom } from '@progress/profile';
import { dollars } from '../../src/app/words';
import { answer, awake, begin, comes, graphics, job, lead, lift, phase, pick, press, setOut, sure, tab, tap } from './playing';
import { after, at, dig, goOn, kept, morningOf, walk, type Moment } from './saves';

/**
 * Reloads in a phase that was played into, goes on from the title, and finds the same season, cash and phase. What the
 * screen says before is what has to be saved: a save that was laid there and never written again would agree with itself.
 */
async function again(page: Page, now: Phase, as?: GameState): Promise<void> {
  await comes(page, now);
  const { run: before } = await kept(page), cash = page.getByTestId('cash'), hunting = now === 'hunt', shown = hunting ? '' : await cash.innerText();
  expect(before?.phase).toBe(await phase(page));
  if (!hunting) expect(shown).toContain(dollars(before?.cash ?? NaN));
  if (as !== undefined) expect(before).toEqual(as);
  await page.reload();
  await tap(page, 'continue');
  await comes(page, now);
  expect((await kept(page)).run).toEqual(before);
  if (!hunting) expect(await cash.innerText()).toBe(shown);
}

test('work, half done', async ({ page }) => {
  await begin(page);
  await job(page, 'lime');
  await tab(page, 'Farm');
  await tap(page, 'work');
  await expect(page.getByTestId('cash')).toContainText(dollars(70_000 - 20 * 65 + 150));
  await again(page, 'work');
  // The labour is spent, and stays so.
  await expect(page.getByLabel('0 labour left')).toBeVisible();
  await sure(page, 'end');
  await comes(page, 'evening');
});

const CARD: Command = { type: 'card', pick: 0 }, LEFT: Command = { type: 'hunted', result: null };
for (const [id, moment, into, command] of [['pigs', 'pigsComing', pick, CARD], ['wrong', 'wrongComing', (page: Page) => sure(page, 'skip'), LEFT], ['cabbage', 'cabbageComing', pick, CARD]] as const) {
  test(`an event at each of its steps: ${id}`, async ({ page }) => {
    const state = at(moment);
    await goOn(page, state);
    await into(page);
    await again(page, 'event', after(state, command));
    await answer(page);
    await expect(page.getByTestId('guess-tall')).toBeVisible();
    await again(page, 'event');
    await tap(page, 'guess-tall');
    await expect(page.getByTestId('goon')).toBeVisible();
    await again(page, 'event');
    await tap(page, 'goon');
    await again(page, id === 'wrong' ? 'market' : 'work');
  });
}

test('a morning on which the picture went starts again, as was said', async ({ page }) => {
  const state = at('hunt'), first = walk(morningOf(state));
  await goOn(page, state);
  await lead(page, first);
  await graphics(page, true);
  await expect(page.getByRole('alert')).toContainText('If you bring it back, the morning starts again.');
  await awake(page);
  // The click may be over before the page goes, and a look at what is just going fails.
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Bring it back' }).click()]);
  await tap(page, 'continue'); await comes(page, 'hunt');
  expect((await kept(page)).run).toEqual(state);
  await expect(page.getByRole('status')).toContainText('Lead Biscotti with your finger');
  await lead(page, first);
});
test('a morning on which the picture went goes on when it comes back by itself, as was said', async ({ page }) => {
  const state = at('hunt'), twin = morningOf(state);
  await goOn(page, state);
  await lead(page, walk(twin)); await tap(page, 'praise'); await lift(page); dig(twin);
  await graphics(page, true);
  await expect(page.getByRole('alert')).toContainText('If the picture comes back by itself, this morning goes on.');
  await graphics(page, false);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText('1 truffle', { exact: true })).toBeVisible();
  // From where the dog stood.
  await lead(page, walk(twin));
});
test('a morning that was cut short is walked again from its start', async ({ page }) => {
  const state = after(at('winter'), { type: 'harvest', way: 'mudge', start: 9 }), first = walk(morningOf(state));
  await goOn(page, at('winter'));
  await setOut(page, 'mudge', 9);
  await lead(page, first);
  await tap(page, 'praise');
  await expect(page.getByTestId('lift')).toBeVisible();
  await again(page, 'hunt', state);
  await expect(page.getByRole('status')).toContainText('Lead Mudge with your finger');
  await lead(page, first);
  await tap(page, 'praise');
  await expect(page.getByTestId('lift')).toBeVisible();
});

interface Step { readonly by: (page: Page) => Promise<void>; readonly as: readonly Command[] }
/** From where, how to walk into the phase, and how out of it again. */
const SHEETS: readonly (readonly [Phase, Moment, Step, Step])[] = [
  ['market', 'marketComing', { by: (page) => sure(page, 'skip'), as: [LEFT] }, { by: (page) => tap(page, 'sell'), as: [{ type: 'sell' }] }],
  ['evening', 'tested', { by: (page) => sure(page, 'end'), as: [{ type: 'end' }] }, { by: pick, as: [CARD] }],
  ['lifeline', 'secondBadYear', { by: pick, as: [CARD] }, { by: (page) => sure(page, 'way-coop'), as: [{ type: 'lifeline', way: 'coop' }] }],
  ['won', 'nearlyWon', { by: async (page) => { await tab(page, 'Bank'); await tap(page, 'repay'); }, as: [{ type: 'repay', amount: 1_000_000 }] }, { by: (page) => tap(page, 'stay'), as: [{ type: 'stay' }] }],
];
for (const [now, moment, into, out] of SHEETS) {
  test(`the ${now} sheet comes back, and can be left`, async ({ page }) => {
    const state = at(moment), there = after(state, ...into.as), next = after(there, ...out.as);
    await goOn(page, state);
    await into.by(page);
    await again(page, now, there);
    await out.by(page);
    await comes(page, next.phase);
    expect((await kept(page)).run).toEqual(next);
  });
}

test('the ending comes back until the gate is closed, and what it brought is counted once', async ({ page }) => {
  const state = at('lastEvening'), over = after(state, CARD);
  await goOn(page, state);
  await pick(page);
  await comes(page, 'over');
  const once = await kept(page);
  expect([once.run, once.carry]).toEqual([over, carryFrom(over)]);
  await page.reload();
  await expect(page.getByTestId('continue')).toContainText('How it ended');
  await expect(page.getByTestId('start')).toContainText('A new orchard');
  await tap(page, 'continue');
  await comes(page, 'over');
  await tap(page, 'ground');
  await expect(page.getByRole('dialog', { name: 'What the ground knew' })).toBeVisible();
  expect(await kept(page)).toEqual(once);
  await tap(page, 'leave');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('start')).toContainText('A new orchard');
  await expect(page.getByTestId('continue')).toHaveCount(0);
  expect(await kept(page)).toEqual({ ...once, run: null });
  await tap(page, 'start');
  await expect(page.getByRole('dialog', { name: 'Trufflewick is yours' })).toBeVisible();
});

test('leaving for the title and coming back changes nothing either', async ({ page }) => {
  await goOn(page, at('tested'));
  await tab(page, 'Farm');
  await tap(page, 'work');
  const before = (await kept(page)).run;
  expect(before).toEqual(after(at('tested'), { type: 'work', what: 'offFarm' }));
  await press(page.getByRole('button', { name: 'Menu' }));
  await tap(page, 'continue');
  await comes(page, 'work');
  expect((await kept(page)).run).toEqual(before);
});

test('a window that slept through what was played in another one gives way to it, and writes nothing over it', async ({ page, context }) => {
  // It hears nothing of the other one, as a page that is asleep does not.
  await page.addInitScript(() => { window.addEventListener('storage', (event) => { event.stopImmediatePropagation(); }, true); });
  await goOn(page, at('tested'));
  await tab(page, 'Farm');
  const other = await context.newPage();
  await other.goto('./');
  await tap(other, 'continue');
  await comes(other, 'work');
  await sure(other, 'end');
  await comes(other, 'evening');
  const later = await kept(other);
  await tap(page, 'work');
  await expect(page.getByTestId('continue')).toBeVisible();
  expect(await kept(page)).toEqual(later);
  await tap(page, 'continue');
  await comes(page, 'evening');
  await pick(page);
  expect((await kept(page)).run?.season).toBe((later.run?.season ?? NaN) + 1);
});
