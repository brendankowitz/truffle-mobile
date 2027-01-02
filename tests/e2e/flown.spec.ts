/** Whole runs of the fourth orchard by touch, one won and one lost, and a reload in each phase of it. After every tap but those of a morning the save has to be what the rules make of it in node. */
import { expect, test, type Page } from '@playwright/test';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import type { Command } from '@game/step';
import { newProfile, type Profile } from '@progress/profile';
import { dollars } from '../../src/app/words';
import { PLACE, START } from '../../src/story/manjimup';
import { comes, tap } from './playing';
import { after, KEY, READ } from './saves';
import { next, open, saved, touch } from './southern';

/** All that somebody does in an orchard, from the letter to the last page. */
function whole(seed: number, keen: boolean): { readonly steps: readonly { readonly state: GameState; readonly command: Command }[]; readonly last: GameState } {
  const steps: { state: GameState; command: Command }[] = []; let state = newGame(seed, undefined, 'manjimup');
  while (state.phase !== 'over' && steps.length < 900) { const command = next(state, keen); steps.push({ state, command }); state = after(state, command); }
  return { steps, last: state };
}
type Run = ReturnType<typeof whole>;
function find(keen: boolean, wanted: (run: Run) => boolean): Run {
  for (let seed = 1; seed < 400; seed += 1) { const run = whole(seed, keen); if (wanted(run)) return run; }
  throw new Error('No orchard goes like that any more');
}
const before: Pick<Profile, 'feats'> = { feats: { gisborne: { bestKg: 30, wins: 1 }, plenty: { bestKg: 30, wins: 1 }, canterbury: { bestKg: 40, wins: 1 } } };

/** Goes away and comes back. What the screen said before has to be what was saved. */
async function again(page: Page, state: GameState): Promise<void> {
  const cash = page.getByTestId('cash'), shown = state.phase === 'hunt' ? '' : await cash.innerText(); if (state.phase !== 'hunt') expect(shown).toContain(dollars(state.cash));
  await page.reload(); await tap(page, 'continue'); await comes(page, state.phase); expect(await saved(page)).toEqual(state); if (state.phase !== 'hunt') expect(await cash.innerText()).toBe(shown);
}

test.describe('with a quarter of the drawing', () => {
  // As in run.spec.ts: hundreds of sheets, and in Chromium without a graphics chip most of the work is the picture.
  test.use({ deviceScaleFactor: async ({ browserName }, give) => { await give(browserName === 'chromium' ? 0.5 : 1); } });
  // The one that wins does so a year before the end, as its mornings can go a little otherwise by touch than in node.
  const RUNS = [['won', true, 9, (run: Run) => run.last.ending === 'won' && run.last.season < 36], ['short', false, 3, (run: Run) => run.last.ending === 'short']] as const;
  // Each is played in parts of about as many taps, as a machine of GitHub's would take eight minutes for the whole. A part begins where node has come to by then, and goes on until the season in which the next one begins.
  for (const [ending, keen, parts, wanted] of RUNS) for (let part = 0; part < parts; part += 1) test(`a run from the letter to the last page: ${ending}, part ${part + 1} of ${parts}`, async ({ page, browserName }) => {
    test.skip(!keen && browserName !== 'chromium', 'Once is enough for the one that is lost'); test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' });
    const { steps } = find(keen, wanted), from = (one: number): number => (one === 0 ? 0 : one === parts ? Infinity : steps[Math.round(steps.length * one / parts)]?.state.season ?? 0), first = steps.find(({ state }) => state.season === from(part))?.state; if (first === undefined) throw new Error('Nothing was done');
    if (part > 0) await open(page, first, false, before);
    else {
      const fresh = newProfile(); await page.addInitScript(([key, save, seed]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, save); crypto.getRandomValues = (into) => { if (into instanceof Uint32Array) into.fill(seed); return into; }; }, [KEY, JSON.stringify({ ...fresh, news: READ, ...before, place: 'manjimup', settings: { ...fresh.settings, sound: false } } satisfies Profile), first.seed] as const);
      await page.goto('./'); await tap(page, 'start'); await expect(page.getByRole('dialog', { name: 'Trufflewick is yours' })).toContainText(START); await tap(page, 'letter'); expect(await saved(page)).toEqual(first);
    }
    let state = first; for (let i = 0; i < 400 && state.phase !== 'over' && state.season < from(part + 1); i += 1) state = await touch(page, state, next(state, keen));
    if (part + 1 < parts) { expect(state.season).toBe(from(part + 1)); return; }
    await expect(page.getByRole('dialog', { name: PLACE.endings[ending].title })).toBeVisible(); expect(state.ending).toBe(ending); await again(page, state);
    await tap(page, 'ground'); await expect(page.getByRole('dialog', { name: 'What the ground knew' })).toBeVisible(); await tap(page, 'leave');
    const place = page.getByTestId('place-manjimup'); await expect(place).toContainText(PLACE.name); await expect(place).toHaveAttribute('aria-checked', 'true'); await expect(page.getByTestId('continue')).toHaveCount(0);
  });
});

const event = (id: string, step: string) => ({ event: now }: GameState): boolean => now?.id === id && now.step === step;
/** Moments that a tap leads into. From each it goes on by another one, after a reload. */
const MOMENTS: readonly (readonly [string, (state: GameState, by: Command) => boolean])[] = [
  ['a morning', ({ phase }) => phase === 'hunt'], ['the question about the box', ({ phase, box }) => phase === 'box' && (box?.was ?? 0) > 0],
  ['work, with a box that waits', ({ phase, box }, by) => phase === 'work' && by.type === 'fly' && (box?.kg ?? 0) > 0], ['work, once the box has flown', ({ phase }, by) => phase === 'work' && by.type === 'fly' && by.now],
  ...['soft', 'labrador', 'ten'].flatMap((id) => ['ask', 'told', 'guessed'].map((step) => [`${id}, ${step}`, event(id, step)] as const)),
  ['the evening of the fire', ({ phase, season, danger }) => phase === 'evening' && season % 4 === 1 && danger?.struck?.year === Math.floor(season / 4)], ['the evening of a winter with flights', ({ phase, season, box }) => phase === 'evening' && season % 4 === 3 && (box?.winters.at(-1)?.flights ?? 0) > 0],
  ['the win', ({ phase }) => phase === 'won'],
];
for (const [name, wanted] of MOMENTS) test(`goes on after a reload: ${name}`, async ({ page }) => {
  const at = ({ steps }: Run): number => steps.findIndex(({ state }, i) => { const by = steps[i - 1]?.command; return by !== undefined && wanted(state, by); }), run = find(true, (one) => at(one) > 0), into = run.steps[at(run) - 1], out = run.steps[at(run)]; if (into === undefined || out === undefined) throw new Error('Nothing led there');
  await open(page, into.state, false);
  // Not always what node has come to: a truffle may have been dug on the morning before.
  const now = await touch(page, into.state, into.command); expect(wanted(now, into.command)).toBe(true); await again(page, now); await touch(page, now, next(now, true));
});
test('goes on after a reload: the bank that calls it in', async ({ page }) => {
  // Neither of the two players ever comes to that, so the debt is laid there.
  const evening = find(true, () => true).steps.find(({ state }) => state.phase === 'evening' && state.season % 4 === 3 && state.season > 8)?.state; if (evening === undefined) throw new Error('There was no winter');
  const state = { ...evening, strikes: 1, cash: -9_000 }, by = next(state, true), then = after(state, by); expect(then.phase).toBe('lifeline');
  await open(page, state, false); await touch(page, state, by); await again(page, then); await touch(page, then, next(then, true));
});
