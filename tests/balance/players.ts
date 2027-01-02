/** People who play whole runs, each with habits of their own. */
import type { CardId } from '@game/cards';
import { BLOCKS, CONTRACTS, goalKgOf, PLACES, seasonOf, STORY_IDS, WISH_IDS, yearOf, type Companion, type JobId, type PlaceId, type Stock, type Tree, type Good } from '@game/content';
import { isStory } from '@game/events';
import { creditLeft } from '@game/money';
import { newGame } from '@game/newGame';
import { createRng, mixSeed } from '@game/rng';
import type { Block, EventId, GameState, Way } from '@game/state';
import { apply, billOf, canHunt, fits } from '@game/step';
import { huntsOf } from '@game/stories';

export interface Habits {
  readonly doses: number; readonly tree: (id: number) => Tree; readonly stock: Stock; readonly fence: boolean; readonly water: boolean; readonly tests: boolean; readonly tends: boolean; readonly top: boolean;
  readonly way: Way; readonly works: boolean; /** What is done with the labour that the season's own work leaves, before town. */ readonly spare?: (state: GameState) => void; readonly signs: number; readonly repays: boolean; readonly well: number; readonly borrows: boolean;
  /** The companion it brings home, if its way is to raise one. */
  readonly who?: Companion;
  /** The season in which it does so, and the eighth if not said. */
  readonly buysIn?: number;
  /** Cards that it will not take. It takes the other one. */
  readonly refuses?: readonly CardId[];
  /** How many blocks it plants, and all of them if not said. */
  readonly plants?: number;
  /** Looks anywhere, and pays no heed to flies, rings or Ferris. */
  readonly blind?: boolean;
  /** The most mornings it goes out in a winter, and as many as it has labour for if not said. */
  readonly hunts?: number;
  /** Blocks that it does not look through while there are others. */
  readonly shuns?: (block: Block, season: number) => boolean;
  /** What it does on its blocks each season, in place of all that is said above of lime, trees, tests and tending. */
  readonly rounds?: (state: GameState) => void;
  /** Whether it flies the box out after a morning, where there is one, or lets it wait. It always does, if not said. */
  readonly sends?: (state: GameState) => boolean;
  /** Whether it nods on a market day, where there is a rope. It always does, if not said. */
  readonly nods?: (state: GameState) => boolean;
  /** Where it puts its traps before a week goes by, where there are any. It leaves them, if not said. */
  readonly sets?: (state: GameState) => void;
  /** Which block it looks through next, where it goes by more than flies and rings. */
  readonly digs?: (state: GameState) => number | undefined;
  /** What it has made of the small truffles as it sells the basket, and the share of what it digs that is small, where that is not the usual one. */
  readonly cooks?: (state: GameState) => Good | null; readonly small?: number;
  /** What it answers to an event, before it tries the others. The first that it can afford, if not said. */
  readonly answers?: Partial<Record<EventId, number>>;
  /** The order in which it tries the answers to the smaller events, or that none of them come. The first one first, if not said. */
  readonly stories?: 'none' | readonly number[];
  /** That nobody has a wish. */
  readonly wishes?: 'none';
}
export const CAREFUL: Habits = { doses: 3, tree: () => 'hazel', stock: 'certified', fence: true, water: true, tests: true, tends: true, top: true, way: 'hire', works: true, signs: 0.7, repays: true, well: 0.7, borrows: false };
/** Goes without water, and so will not take the card that brings it. */
export const NO_WATER: Partial<Habits> = { water: false, refuses: ['bore'] };
/** Raises a companion of its choice, and so will not take the card that would bring one in another season. */
export const raises = (who: Companion): Partial<Habits> => ({ way: 'mudge', who, refuses: ['puppy'] });
/** `hands` holds the cards that each evening dealt, so that the deal can be checked over whole runs. `drySummers` counts those of years 5 to 10, when there is a crop to lose. */
export interface Run { readonly state: GameState; readonly wonIn: number | null; readonly lifelineIn: number | null; readonly hands: readonly (readonly string[])[]; readonly drySummers: number }

interface Trees { readonly tree?: Tree; readonly stock?: Stock }
/** Does a job on as many blocks as there is labour and money for. */
export function workAll(state: GameState, job: JobId, more: Trees = {}, which: (id: number) => boolean = () => true): void {
  const blocks = state.blocks.filter((block) => fits(state, job, block) && which(block.id)).map(({ id }) => id);
  while (blocks.length > 0) { const bill = billOf(state, job, blocks.length, more.stock); if (bill.labour <= state.labour && (bill.cash === 0 || bill.cash <= state.cash)) break; blocks.pop(); }
  if (blocks.length > 0) apply(state, { type: 'job', job, blocks, ...more });
}

export function play(seed: number, habits: Habits, until: (state: GameState) => boolean = () => false, place: PlaceId = 'gisborne'): Run {
  const state = newGame(seed, undefined, place), hands: (readonly string[])[] = []; let wonIn: number | null = null, lifelineIn: number | null = null, drySummers = 0;
  const all = (job: JobId, more: Trees = {}, which: (id: number) => boolean = () => true): void => { workAll(state, job, more, (id) => id < (habits.plants ?? BLOCKS) && which(id)); };
  /** The block that looks best to somebody who sees what the player sees, and any at all among equals. */
  const best = (): number | undefined => {
    if (huntsOf(state).length >= (habits.hunts ?? BLOCKS)) return undefined;
    const chance = createRng(mixSeed(mixSeed(seed, state.season), state.hunted.length)), looks = state.blocks.filter((block) => canHunt(state, block)).map((block) => ({ id: block.id, flies: block.flies, brule: block.brule, last: habits.shuns?.(block, state.season) === true })).map(({ id, flies, brule, last }) => ({ id, last, score: (habits.blind === true ? 0 : (flies ? 3 : 0) + (brule ? 1 : 0) + (state.ferris === id ? 0.4 : 0)) + chance.next() * 0.2 }));
    return looks.sort((a, b) => Number(a.last) - Number(b.last) || b.score - a.score)[0]?.id;
  };
  if (habits.stories === 'none') state.seen.push(...STORY_IDS);
  if (habits.wishes === 'none') state.wishes = { open: [], done: [...WISH_IDS], gone: [], half: false };
  for (let guard = 0; state.phase !== 'over' && !until(state) && guard < 2000; guard += 1) {
    if (state.phase === 'event' && state.event !== null) {
      const { step } = state.event;
      if (step === 'ask') { const before = state.event.outcome; for (const choice of isStory(state.event.id) && Array.isArray(habits.stories) ? habits.stories as readonly number[] : [habits.answers?.[state.event.id] ?? 0, 0, 1, 2]) { apply(state, { type: 'answer', choice }); if (state.event.outcome !== before) break; } }
      else apply(state, step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    } else if (state.phase === 'hunt') apply(state, { type: 'hunted', result: { found: Math.round(5 * habits.well), of: 5, quality: 0.6 + 0.5 * habits.well, extra: state.season % 8 < 8 * habits.well, ...(habits.small === undefined ? {} : { small: habits.small }) } });
    else if (state.phase === 'box') apply(state, { type: 'fly', now: habits.sends?.(state) ?? true });
    else if (state.phase === 'rope') apply(state, { type: 'rope', nod: habits.nods?.(state) ?? true });
    else if (state.phase === 'traps') { habits.sets?.(state); apply(state, { type: 'week' }); }
    else if (state.phase === 'evening') {
      const year = yearOf(state.season), refused = habits.refuses?.some((id) => id === state.cards[guard % 2]) ?? false;
      if (seasonOf(state.season) === 'summer' && state.sky === 'dry' && year >= 5 && year <= 10) drySummers += 1;
      hands.push([...state.cards]); apply(state, { type: 'card', pick: refused ? 1 - (guard % 2) : guard % 2 });
    }
    else if (state.phase === 'lifeline') { lifelineIn = yearOf(state.season); apply(state, { type: 'lifeline', way: 'share' }); }
    else if (state.phase === 'won') { wonIn = yearOf(state.season); apply(state, { type: 'stay' }); }
    else {
      const season = seasonOf(state.season), year = yearOf(state.season);
      // The mornings come before any other work of the winter, and the basket is sold after the last of them.
      if (season === 'winter' && !state.sold) {
        const block = habits.digs === undefined ? best() : habits.digs(state), before = state.labour;
        if (block !== undefined) for (const way of [habits.way, 'hire', 'rake'] as const) { apply(state, { type: 'harvest', way, block }); if (state.labour < before) break; }
        if (state.labour < before) continue;
        if (state.crop !== null) { const cook = habits.cooks?.(state) ?? null; apply(state, cook === null ? { type: 'sell' } : { type: 'sell', cook }); continue; }
      }
      habits.rounds?.(state);
      if (state.season < habits.doses) all('lime');
      if (state.season === 1 && habits.fence) apply(state, { type: 'buy', what: 'fence' });
      if (state.season === 2 && habits.water) apply(state, { type: 'buy', what: 'water' });
      if (state.season >= habits.doses && state.season < 8) for (const tree of ['hazel', 'oak'] as const) all('plant', { tree, stock: habits.stock }, (id) => habits.tree(id) === tree);
      if (habits.way === 'mudge') { if (state.season === (habits.buysIn ?? 7)) apply(state, { type: 'buy', what: 'puppy', who: habits.who ?? 'mudge' }); if (state.dog !== null && state.dog.schooling < 5) apply(state, { type: 'train', well: habits.well }); else apply(state, { type: 'work', what: 'play' }); }
      if (season === 'spring' && year > 0) { if (habits.tests && year % 2 === 0) all('soil'); if (habits.tests && year === 2) all('roots', {}, (id) => id % 2 === 0); if (habits.top) all('top', {}, (id) => habits.tests ? (state.blocks[id]?.known.ph?.value ?? 9) < 7.75 : year % 4 === 2); if (habits.tests && year < 6) all('traps', {}, (id) => Math.abs((state.blocks[id]?.known.mating?.value ?? 50) - 50) > 14); }
      if (season === 'summer' && habits.tends) all('tend');
      // Nobody can see the crop in the ground, so a promise goes by the last harvest in the ledger.
      if (season === 'autumn' && habits.signs > 0) { const guess = (state.years.at(-2)?.kg ?? 0) * habits.signs; apply(state, { type: 'sign', kg: [...CONTRACTS].reverse().find((kg) => kg <= guess) ?? 0 }); }
      habits.spare?.(state);
      if (habits.works) while (state.labour > 0) { const before = state.labour; apply(state, { type: 'work', what: 'tour' }); apply(state, { type: 'work', what: 'offFarm' }); if (state.labour === before) break; }
      if (habits.borrows && state.cash < 1_500 && creditLeft(state) > 0) apply(state, { type: 'borrow', amount: 5_000 });
      if (habits.repays && season === 'winter' && state.bestKg >= (goalKgOf(place) ?? 0) * 0.4) { apply(state, { type: 'repayFerris' }); apply(state, { type: 'repay', amount: Math.max(0, Math.floor((state.cash - 9_000) / 1000) * 1000) }); }
      if ((state.phase as string) === 'work') apply(state, { type: 'end' });
    }
  }
  // A win at the close of the last year goes straight to the ending, with nobody asked to stay.
  if (state.won) wonIn ??= PLACES[place].years - 1;
  return { state, wonIn, lifelineIn, hands, drySummers };
}
export const BLOCK_COUNT = BLOCKS;
