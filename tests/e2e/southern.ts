/** The fourth orchard as `ORCHARDS=all` makes it, from a build of its own, and somebody who plays it by touch. Once the place is open, `all` and the route in `open` go, and the rest stays. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test as base, type Page } from '@playwright/test';
import { build } from 'vite';
import { flownBy, waitingCosts } from '@game/box';
import { BOX, COSTS, seasonOf, type JobId } from '@game/content';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply, billOf, canHunt, fits, HUNT_LABOUR, type Command } from '@game/step';
import { newProfile, withRun, type Profile } from '@progress/profile';
import { answer, awake, comes, job, leaveChoice, morning, press, setOut, sure, tab, tap } from './playing';
import { after, KEY } from './saves';

const TYPES: Readonly<Record<string, string>> = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export const test = base.extend<object, { all: string }>({
  // Built once for each worker, in a folder of its own.
  // eslint-disable-next-line no-empty-pattern -- Playwright asks for the braces.
  all: [async ({}, use, info) => {
    const dir = join(info.project.outputDir, `all-${info.workerIndex}`), kept = process.env['ORCHARDS']; process.env['ORCHARDS'] = 'all';
    try { await build({ mode: 'production', logLevel: 'silent', build: { outDir: dir, emptyOutDir: true } }); } finally { if (kept === undefined) delete process.env['ORCHARDS']; else process.env['ORCHARDS'] = kept; }
    await use(dir);
  }, { scope: 'worker', timeout: 180_000 }],
});

/** The first orchard that comes to that, where nobody does more than go on and dig. */
export function reach(wanted: (state: GameState) => boolean): GameState {
  for (let seed = 1; seed < 300; seed += 1) {
    const state = newGame(seed, undefined, 'manjimup');
    for (let i = 0; i < 900 && state.phase !== 'over'; i += 1) {
      if (wanted(state)) return state;
      switch (state.phase) {
        case 'event': if (state.event?.step === 'ask') for (const choice of [1, 0, 2]) apply(state, { type: 'answer', choice }); else apply(state, state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); break;
        case 'hunt': apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1.1 } }); break;
        case 'box': apply(state, { type: 'fly', now: false }); break;
        case 'evening': apply(state, { type: 'card', pick: 0 }); break;
        case 'lifeline': apply(state, { type: 'lifeline', way: 'coop' }); break;
        case 'won': apply(state, { type: 'stay' }); break;
        default: {
          if (state.season % 4 === 2) apply(state, { type: 'sign', kg: 5 });
          const block = state.blocks.find((one) => canHunt(state, one))?.id, { labour } = state;
          if (block !== undefined) apply(state, { type: 'harvest', way: state.cash > 5_000 ? 'hire' : 'rake', block });
          if (state.labour === labour) apply(state, { type: 'end' });
        }
      }
    }
  }
  throw new Error('No orchard comes to that any more');
}
/** Gives the page that build in place of the one that is published. */
export async function serve(page: Page, dir: string): Promise<void> {
  await page.route((url) => url.port === '4173', async (route) => { const name = new URL(route.request().url()).pathname.slice(1) || 'index.html'; try { await route.fulfill({ body: readFileSync(join(dir, name)), contentType: TYPES[name.split('.').at(-1) ?? ''] ?? 'application/octet-stream' }); } catch { await route.fulfill({ status: 404 }); } });
}
export async function open(page: Page, dir: string, run: GameState, large: boolean, more: Partial<Profile> = {}): Promise<void> {
  await serve(page, dir);
  const fresh = newProfile(), text = JSON.stringify({ ...withRun({ ...fresh, place: 'manjimup' }, run), ...more, orchards: 1, settings: { ...fresh.settings, large, sound: false, calm: true } } satisfies Profile);
  await page.addInitScript(([key, save]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, save); }, [KEY, text] as const);
  await page.goto('/'); await tap(page, 'continue'); await awake(page);
}
export const saved = async (page: Page): Promise<GameState> => (JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? '', KEY)) as Profile).runs.manjimup as GameState;
/**
 * What somebody does next who goes by what is on the screen: lays pipes, tends, limes, digs where flies dance, sends the
 * box once waiting costs more than a flight, and clears the loan when 100 kg have flown. Whoever is not `keen` digs one
 * block a winter and never sends anything.
 */
export function next(state: GameState, keen: boolean): Command {
  const does = (command: Command): boolean => JSON.stringify(after(state, command)) !== JSON.stringify(state);
  switch (state.phase) {
    case 'event': return state.event?.step === 'ask' ? ([1, 0, 2] as const).map((choice) => ({ type: 'answer', choice }) as const).find(does) ?? { type: 'goOn' } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' };
    case 'hunt': return { type: 'hunted', result: null };
    case 'box': return { type: 'fly', now: keen && waitingCosts(state) >= BOX.flight };
    // A puppy would have to be chosen first.
    case 'evening': return { type: 'card', pick: state.cards[0] === 'puppy' ? 1 : 0 };
    case 'lifeline': return { type: 'lifeline', way: 'share' };
    case 'won': return { type: 'finish' };
    default: {
      const season = seasonOf(state.season), look = ({ flies, brule }: GameState['blocks'][number]): number => Number(flies) * 2 + Number(brule);
      if (keen && flownBy(state) >= 100 && state.loan > 0 && state.cash >= state.loan) return { type: 'repay', amount: state.loan };
      const [best] = state.labour < HUNT_LABOUR || (!keen && state.hunted.length > 0) ? [] : state.blocks.filter((block) => canHunt(state, block)).sort((a, b) => look(b) - look(a) || a.id - b.id);
      if (best !== undefined) return { type: 'harvest', way: state.cash >= COSTS.hire + 500 ? 'hire' : 'rake', block: best.id };
      const buy: Command = { type: 'buy', what: state.season === 0 ? 'water' : 'fence' };
      if (keen && state.season < 2 && does(buy)) return buy;
      const work: JobId | null = !keen ? null : season === 'summer' ? 'tend' : season === 'spring' && state.season % 8 === 4 ? 'top' : null;
      if (work !== null) {
        const blocks = state.blocks.filter((block) => fits(state, work, block)).map(({ id }) => id);
        while (blocks.length > 0) { const bill = billOf(state, work, blocks.length); if (bill.labour <= state.labour && bill.cash <= state.cash) break; blocks.pop(); }
        if (blocks.length > 0) return { type: 'job', job: work, blocks };
      }
      return { type: 'end' };
    }
  }
}
/** The same by touch, and what the game has saved then. What only tells something, and asks nothing, is put away first. */
export async function touch(page: Page, state: GameState, command: Command): Promise<GameState> {
  await awake(page);
  for (const id of ['first', 'goon']) if ((id === 'first' || await page.locator('.sheet:has([data-testid=gone]), .over [data-testid=goon]').count() > 0) && command.type !== 'goOn' && await page.getByTestId(id).count() > 0) { await tap(page, id); await awake(page); }
  switch (command.type) {
    case 'answer': await answer(page, command.choice); break;
    case 'guess': await tap(page, 'guess-true'); break;
    case 'goOn': await tap(page, 'goon'); break;
    // Biscotti may sit at once, and even dig, and then there is no leaving before that truffle is up. So nobody knows ahead what a morning brings.
    case 'hunted': { await morning(page); const now = await saved(page); expect(now).toMatchObject({ season: state.season, start: state.start, labour: state.labour }); return now; }
    case 'fly': await tap(page, command.now ? 'send' : 'fill'); break;
    case 'card': await tap(page, `card-${command.pick}`); break;
    case 'lifeline': await sure(page, `way-${command.way}`); break;
    case 'finish': await tap(page, 'finish'); break;
    case 'repay': await tab(page, 'Bank'); await tap(page, 'repay'); break;
    // After a morning the choice of the next block is open already, in place of the tabs.
    case 'harvest': { const back = page.getByRole('button', { name: /^(Back|Change or stop)$/ }); if (await back.count() > 0) await press(back); await setOut(page, command.way, command.block); break; }
    case 'buy': await tab(page, 'Farm'); await tap(page, command.what); break;
    case 'job': await job(page, command.job); break;
    case 'end': await leaveChoice(page); await sure(page, 'end'); break;
    default: throw new Error(`Nobody has a finger for that: ${command.type}`);
  }
  const then = after(state, command); await comes(page, then.phase); await expect.poll(() => saved(page), { message: `${command.type} in season ${state.season}` }).toEqual(then); return then;
}
