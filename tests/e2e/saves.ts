/** Orchards at a chosen moment: played to it in node by the game's own rules, and laid where the game keeps its save. */
import { expect, type Page } from '@playwright/test';
import { PLACES, lastSeasonOf, seasonOf, WISH_IDS, yearOf, type JobId, type Lifeline } from '@game/content';
import { findRate, NATURE } from '@game/dog';
import { cropOf } from '@game/ground';
import { newHunt, praise, pull, stepHunt, type Hunt, type Spot } from '@game/hunt';
import { newGame } from '@game/newGame';
import { mixSeed } from '@game/rng';
import type { EventId, GameState, Way } from '@game/state';
import { apply, billOf, fits, hasFruit, truffleCount, type Command } from '@game/step';
import { newProfile, withRun, type Profile } from '@progress/profile';
import { PAGE_IDS } from '../../src/story/almanac';
import { NEWS } from '../../src/story/news';
import { awake } from './playing';

export const KEY = 'trufflewick.profile.1';
/** All the notes on updates, as read. Somebody with a save who has not read them is told of them over the title first: a save that is written by hand says so, unless that sheet is what is tried. */
export const READ: readonly string[] = NEWS.map(({ id }) => id);

interface Habits { /** Limes before planting, and looks after the trees. */ readonly good: boolean; readonly way: Way; readonly dog: boolean; readonly repays: boolean; readonly lifeline: Lifeline; readonly tests: boolean; /** That nobody has a wish. */ readonly wishes?: 'none' }
const CAREFUL: Habits = { good: true, way: 'hire', dog: false, repays: true, lifeline: 'caravan', tests: true }, CARELESS: Habits = { ...CAREFUL, good: false };
type Stop = (state: GameState) => boolean;

/** Plays one orchard until the moment that is looked for, or gives up on it. */
function play(seed: number, habits: Habits, stop: Stop): GameState | null {
  const state = newGame(seed), now = (): GameState['phase'] => state.phase;
  if (habits.wishes === 'none') state.wishes = { open: [], done: [...WISH_IDS], gone: [], half: false };
  const all = (job: JobId): void => {
    const blocks = state.blocks.filter((block) => fits(state, job, block)).map(({ id }) => id);
    while (blocks.length > 0) { const bill = billOf(state, job, blocks.length); if (bill.labour <= state.labour && bill.cash <= state.cash) break; blocks.pop(); }
    if (blocks.length > 0) apply(state, { type: 'job', job, blocks });
  };
  const work = (): void => {
    const season = seasonOf(state.season), year = yearOf(state.season), { good } = habits;
    if (good && state.season < 3) all('lime');
    if (state.season === 1) apply(state, { type: 'buy', what: 'fence' });
    if (state.season === 2) apply(state, { type: 'buy', what: 'water' });
    if (state.season >= (good ? 3 : 0) && state.season < 8) all('plant');
    if (habits.dog && year > 0) { apply(state, { type: 'buy', what: 'puppy' }); if (season !== 'winter' && state.dog?.lessons === 0) apply(state, { type: 'train', well: 0.7 }); }
    if (good && season === 'spring' && year > 0) { if (habits.tests) { if (year === 2) all('roots'); all('soil'); } all('top'); if (habits.tests) all('traps'); }
    if (good && season === 'summer') all('tend');
    // By the rings, and by the signs of the year. A labour is left for whatever else the moment needs.
    if (state.hunted.length < 4) for (const { id } of [...state.blocks].sort((a, b) => Number(b.flies) * 2 + Number(b.brule) - Number(a.flies) * 2 - Number(a.brule))) for (const way of [habits.way, 'rake'] as const) { const before = state.hunted.length; apply(state, { type: 'harvest', way, block: id }); if (state.hunted.length > before) return; }
    apply(state, { type: 'sell' });
    if (now() !== 'work') return;
    if (habits.repays && season === 'winter' && state.bestKg > 8) apply(state, { type: 'repay', amount: Math.max(0, state.cash - 9_000) });
    if (now() === 'work' && !stop(state)) apply(state, { type: 'end' });
  };
  for (let guard = 0; guard < 3_000; guard += 1) {
    if (stop(state)) return state;
    switch (state.phase) {
      case 'over': return null;
      case 'work': work(); break;
      case 'event': if (state.event?.step === 'ask') { for (const choice of [0, 1, 2]) apply(state, { type: 'answer', choice }); } else apply(state, state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' }); break;
      case 'hunt': apply(state, { type: 'hunted', result: { found: 5, of: 5, quality: 1.1 } }); break;
      // An evening without cards cannot be left, so this orchard leads nowhere.
      case 'evening': if (state.cards.length === 0) return null; apply(state, { type: 'card', pick: 0, who: 'mudge' }); break;
      case 'lifeline': apply(state, { type: 'lifeline', way: habits.lifeline }); break;
      case 'won': apply(state, { type: 'stay' });
    }
  }
  return null;
}

/** The orchard after one more command, and the first one as it was. */
export function after(state: GameState, ...commands: readonly Command[]): GameState { const next = JSON.parse(JSON.stringify(state)) as GameState; for (const command of commands) apply(next, command); return next; }

const working: Stop = ({ phase }) => phase === 'work', asked = (id: EventId): Stop => ({ phase, event }) => phase === 'event' && event?.id === id, dealt: Stop = ({ phase, cards }) => phase === 'evening' && cards.length === 2;
const broke: Stop = (state) => dealt(state) && seasonOf(state.season) === 'winter' && state.strikes === 1 && state.cash < -2_000;
const ready: Stop = (state) => working(state) && hasFruit(state) && state.hunted.length === 0;
/** From an autumn without a ring: a promise, and two seasons, with nothing in between that asks for an answer. */
export const TOO_SOON: readonly Command[] = [{ type: 'sign', kg: 2 }, { type: 'end' }, { type: 'card', pick: 0 }, { type: 'end' }];
const MOMENTS = {
  /** The ground is sweet, and still bare. */
  limed: [CAREFUL, (s) => working(s) && s.season === 3],
  /** Trees in, nothing tested yet, no dog, no word of the summer, no wishes, and enough money for more. */
  young: [{ ...CAREFUL, tests: false, wishes: 'none' }, (s) => working(s) && s.season === 5 && s.dog === null && s.perks.forecast === null],
  /** Somebody has said what the summer will bring, and there is a lot of money to show beside it. */
  forecast: [CAREFUL, (s) => working(s) && s.perks.forecast !== null && s.cash > 10_000],
  barrenComing: [{ ...CAREFUL, tests: false }, (s) => working(s) && seasonOf(s.season) === 'autumn' && after(s, ...TOO_SOON).tale.includes('barren')],
  /** With nobody's thanks to say what the summer will bring. */
  untrained: [{ ...CAREFUL, dog: true, wishes: 'none' }, (s) => working(s) && s.season === 5 && s.dog !== null && s.dog.lessons === 0],
  tested: [CAREFUL, (s) => working(s) && s.season > 16 && s.cash > 3_000 && s.blocks.some(({ brule }) => brule) && s.blocks.some(({ known }) => known.mating !== null && Math.abs(known.mating.value - 50) > 4)],
  autumn: [{ ...CAREFUL, repays: false }, (s) => working(s) && s.season > 28 && seasonOf(s.season) === 'autumn' && s.loan > 10_000 && s.cash > 10_500],
  /** After a first small harvest, when the restaurants ask again. */
  promising: [CAREFUL, (s) => working(s) && seasonOf(s.season) === 'autumn' && s.bestKg > 0 && s.bestKg < PLACES.gisborne.goal.kg && s.cash > 6_000],
  indebted: [{ ...CARELESS, repays: false }, (s) => working(s) && s.owed > 0 && s.cash > 2_500],
  winter: [{ ...CAREFUL, dog: true }, (s) => ready(s) && s.firstTruffle !== null && s.season > 20 && s.cash > 1_000 && s.dog !== null && s.blocks.some(({ flies }) => flies)],
  hunt: [CAREFUL, (s) => s.phase === 'hunt' && s.firstTruffle !== null && morningOf(s).truffles.length === 3],
  /** With Mudge, who is the steadier of the two. */
  mudge: [{ ...CAREFUL, dog: true, way: 'mudge' }, (s) => s.phase === 'hunt' && s.firstTruffle !== null && morningOf(s).truffles.length === 3],
  /** The very first one, when nobody yet knows that there are any. */
  firstHunt: [CAREFUL, (s) => s.phase === 'hunt' && s.firstTruffle === null],
  /** The wrong truffle, where passing it off is seen by nobody, and where it is. */
  unnoticed: [CAREFUL, (s) => asked('wrong')(s) && after(s, { type: 'answer', choice: 2 }).event?.outcome === 'away'], foundOut: [CAREFUL, (s) => asked('wrong')(s) && after(s, { type: 'answer', choice: 2 }).event?.outcome === 'caught'],
  pigs: [CAREFUL, asked('pigs')], wrong: [CAREFUL, asked('wrong')], cabbage: [CAREFUL, asked('cabbage')],
  /** The moment just before each, so that a test can walk into it. */
  pigsComing: [CAREFUL, (s) => dealt(s) && asked('pigs')(after(s, { type: 'card', pick: 0 }))], cabbageComing: [CAREFUL, (s) => dealt(s) && asked('cabbage')(after(s, { type: 'card', pick: 0 }))],
  wrongComing: [CAREFUL, (s) => s.phase === 'hunt' && s.firstTruffle !== null && asked('wrong')(after(s, { type: 'hunted', result: null }))],
  marketComing: [CAREFUL, (s) => s.phase === 'hunt' && s.firstTruffle !== null && after(s, { type: 'hunted', result: null }).phase === 'work'],
  /** Home with a basket, and nothing sold yet. */
  market: [CAREFUL, (s) => working(s) && s.crop !== null && s.season > 28 && s.cash > 0],
  evening: [CAREFUL, (s) => dealt(s) && s.tale.length > 1 && s.season > 20],
  /** The box by the road is the second of the two cards. */
  roadside: [CAREFUL, (s) => dealt(s) && s.cards[1] === 'puppy'],
  /** A second year ends below zero, and nobody has come to help yet. */
  secondBadYear: [CARELESS, (s) => broke(s) && s.lifeline === null],
  lifeline: [CARELESS, ({ phase }) => phase === 'lifeline'],
  /** The same again, when help has been and gone. */
  helped: [{ ...CARELESS, repays: false }, (s) => broke(s) && s.lifeline !== null],
  lastEvening: [{ ...CAREFUL, repays: false }, (s) => dealt(s) && s.season === lastSeasonOf('gisborne') && !s.won && after(s, { type: 'card', pick: 0 }).ending === 'short'],
  /** Only the loan is still in the way, and the money for it is there. */
  nearlyWon: [{ ...CAREFUL, dog: true, way: 'mudge', tests: false, repays: false }, (s) => working(s) && s.bestKg >= PLACES.gisborne.goal.kg && s.owed === 0 && s.dog !== null && s.cash > s.loan + 3_000 && s.season < lastSeasonOf('gisborne') - 1],
  won: [{ ...CAREFUL, dog: true, way: 'mudge', tests: false }, ({ phase }) => phase === 'won'],
} as const satisfies Record<string, readonly [Habits, Stop]>;
export type Moment = keyof typeof MOMENTS;

const found = new Map<Moment, string>();
/** The first orchard that comes to that moment. It is the same one every time, dog and weather included. */
export function at(moment: Moment): GameState {
  const [habits, stop] = MOMENTS[moment];
  for (let seed = 1; seed < 2_000 && !found.has(moment); seed += 1) { const state = play(seed, habits, stop); if (state !== null) found.set(moment, JSON.stringify(state)); }
  const text = found.get(moment);
  if (text === undefined) throw new Error(`No orchard comes to the moment "${moment}" any more. Mend its habits in tests/e2e/saves.ts.`);
  return JSON.parse(text) as GameState;
}

/** A save, put there before the page opens and only when there is none, so that a reload finds what the game itself has saved. */
export async function lay(page: Page, run: GameState | null, more: Partial<Profile> = {}): Promise<void> {
  const text = JSON.stringify({ ...withRun({ ...newProfile(), place: run?.place ?? 'gisborne' }, run), orchards: run === null ? 0 : 1, news: READ, ...more });
  await page.addInitScript(([key, value]) => { if (localStorage.getItem(key) === null) localStorage.setItem(key, value); }, [KEY, text] as const);
}
/** What the game has saved by now. */
export const kept = async (page: Page): Promise<Profile> => JSON.parse(await page.evaluate((key) => localStorage.getItem(key) ?? 'null', KEY)) as Profile;
/** Opens a save on the title, and goes on with it until taps count. */
export async function goOn(page: Page, run: GameState, more: Partial<Profile> = {}): Promise<void> {
  await lay(page, run, more);
  await page.goto('./');
  await page.getByTestId('continue').tap();
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'play');
  await awake(page);
}
export const EVERY_PAGE: Partial<Profile> = { pages: PAGE_IDS, unread: PAGE_IDS.slice(0, 2), note: 'Lime first.', bestKg: 21.4, wins: 1 };

/** The very morning that the game makes of a save, for a test that has to know where the truffles lie. */
export function morningOf(state: GameState, { lesson = false, patient = false } = {}): Hunt {
  const hired = !lesson && state.crop?.way === 'hire', { drive, steadiness, stamina, wander, bite } = { stamina: 5, wander: 0, bite: 1, ...(hired ? NATURE.hire : NATURE[state.dog?.name ?? 'mudge']) }, start = state.blocks[state.start ?? 0], crop = start === undefined ? { black: 0, rival: 0 } : cropOf(state, start), skill = Math.max(0.15, Math.min(1, findRate(state, hired ? 'hire' : 'mudge')));
  const { lessons, schooling } = state.dog ?? { lessons: 0, schooling: 0 };
  return newHunt({ seed: mixSeed(state.seed, state.season * 7 + (lesson ? 3 + lessons : 1 + 1_000 * (1 + (state.start ?? 0)))), truffles: lesson ? 1 + Math.floor(schooling / 1.7) : truffleCount(crop), skill: lesson ? Math.max(0.5, skill) : skill, drive, steadiness, stamina, wander, bite, patient });
}
/** Walks the same morning in node to the truffle nearest to the dog. Returns where a finger has to be for the dog to sit. */
export function walk(hunt: Hunt): Spot {
  const { dog } = hunt, far = ({ x, y }: Spot): number => (x - dog.x) ** 2 + (y - dog.y) ** 2, [to] = hunt.truffles.filter((one) => !one.found).sort((a, b) => far(a) - far(b));
  if (to === undefined) throw new Error('There is nothing left to find');
  for (let tick = 0; tick < 2_400 && dog.mood !== 'sit'; tick += 1) stepHunt(hunt, to);
  if (dog.mood !== 'sit') throw new Error('The dog does not sit where the truffle is');
  return to;
}
/** Lifts it there too, so that both baskets stay alike. */
export function dig(hunt: Hunt, tears = false): void {
  praise(hunt);
  if (tears) pull(hunt, 1);
  while (hunt.lift !== null) pull(hunt, 0.03);
}
