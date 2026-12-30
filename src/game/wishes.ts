/** What people would like, two of them at a time. None has an end date, none fails, and one that can no longer be done makes way for another. All go by what the player can know. */
import { foretell } from './cards';
<<<<<<< HEAD
import { GROUND, lastSeasonOf, PLACES, seasonOf, WISH, yearOf, type WishId } from './content';
import { befriend, NATURE } from './dog';
import { has } from './farm';
import { expectedPh, readPh } from './ground';
=======
import { GROUND, lastSeasonOf, PLACES, seasonOf, TREES, WISH, yearOf, type WishId } from './content';
import { befriend, NATURE } from './dog';
import { has } from './farm';
import { ageOf, expectedPh, readPh } from './ground';
>>>>>>> origin/main
import { createRng, mixSeed } from './rng';
import { book, type Block, type GameState, type Tale, type Way, type Wish, type Wishes } from './state';

export const NO_WISHES = (): Wishes => ({ open: [], done: [], gone: [], half: false });
type Who = 'pip' | 'okafor' | 'trevor' | 'ferris' | 'dog' | 'mags';
interface Rule {
  readonly who: Who;
  /** Whether there is what it takes, now or later in this run. */
  readonly can: (state: GameState, wish: Wish | null) => boolean;
  /** Whether it is worth asking for now, where that is less often. */
  readonly asks?: (state: GameState) => boolean;
  /** How far it has come by now, of how much. */
  readonly of: number; readonly have: (state: GameState, wish: Wish) => number;
  /** For what is only certain once the year is over. */
  readonly atYearsEnd?: true;
  /** For what is undone where one of those trees is cleared. */
  readonly inTrees?: true;
  readonly thanks: (state: GameState) => Tale;
}
const opening = (season: number): number => season - season % 4;
const lastYear = ({ place, season }: GameState): boolean => yearOf(season) === yearOf(lastSeasonOf(place));
const thisYear = ({ season }: GameState, at: number | undefined): boolean => at !== undefined && at >= opening(season);
const planted = ({ blocks }: GameState): Block[] => blocks.filter(({ tree }) => tree !== null);
/** Whether a test has given up on its roots. */
const isLost = ({ known: { roots, rival } }: Block): boolean => roots !== null && (roots.hi < 40 || (rival?.lo ?? 0) > 25);
<<<<<<< HEAD
=======
/** How many blocks can have truffle in the last winter, by the age of the trees alone. Bare ground counts while there is time to plant it. What nobody has searched yet may still be empty: that is not said. */
function bearers(state: GameState): number {
  const last = lastSeasonOf(state.place), now = state.season === last, soon = state.season + (seasonOf(state.season) === 'summer' ? 1 : 0);
  // Ferris names a block in every winter in which there is something to find.
  return now && state.ferris === null ? 0 : state.blocks.filter(({ id, tree, planted }) => ageOf({ planted: planted ?? soon }, last) >= TREES[tree ?? 'hazel'].first && !(now && state.hunted.includes(id))).length;
}
/** Whether that is still to be had from so many blocks. Every winter before the last one may do as well, and no trees are older in it. */
const bears = (many: number) => (state: GameState): boolean => bore(state) && bearers(state) >= many;
>>>>>>> origin/main
const bore = ({ firstTruffle }: GameState): boolean => firstTruffle !== null;
const borrowed = ({ years }: GameState): number => years.at(-1)?.borrowed ?? 0;
const winter = ({ season }: GameState): boolean => seasonOf(season) === 'winter';
/** Whether so many seasons of one year can still be had, with those that were. What began last year does not count on. */
const inOneYear = (state: GameState, count: number, of: number): boolean => !lastYear(state) || count + 4 - state.season % 4 >= of;
const kindsOf = (state: GameState): number => new Set(planted(state).map(({ tree }) => tree)).size;
/** What the player's own hunts of this winter gave, by block. It is still known of one that was cleared after it, and Gaston leaves none. */
const given = ({ blocks, season }: GameState): { readonly id: number; readonly kg: number; readonly way: Way }[] => blocks.flatMap(({ id, last }) => (last?.at === season ? [{ id, kg: last.kg, way: last.way }] : []));
const counted = (_: GameState, { count }: Wish): number => count;
/** Those that nobody has looked at come first, and then the ones that were looked at longest ago. */
const oldest = (blocks: readonly Block[], at: (block: Block) => number | undefined): Block[] => [...blocks].sort((a, b) => (at(a) ?? -1) - (at(b) ?? -1));
const pays = (state: GameState, what: string): void => { book(state, what, WISH.pays); };
const fame = (state: GameState): void => { state.reputation = Math.min(10, state.reputation + WISH.fame); };

export const RULES: Readonly<Record<WishId, Rule>> = {
  soil: { who: 'pip', can: () => true, of: 3, have: (state) => state.blocks.filter(({ known }) => thisYear(state, known.ph?.at)).length, thanks: (state) => {
    const [block] = oldest(state.blocks, ({ known }) => known.ph?.at);
    if (block !== undefined) { block.known.ph = { value: readPh(block.ph), at: state.season, added: 0 }; block.known.water = { value: Math.round(block.water), at: state.season }; }
    return 'wishSoil';
  } },
  roots: { who: 'pip', can: (state) => planted(state).length >= 4, asks: (state) => planted(state).filter(({ known }) => known.roots === null).length >= 2, of: 2, inTrees: true, have: (state) => planted(state).filter(({ known }) => thisYear(state, known.roots?.at)).length, thanks: (state) => {
    for (const block of oldest(planted(state), ({ known }) => known.mating?.at).slice(0, 2)) block.known.mating = { value: Math.round(block.mating), at: state.season };
    return 'wishRoots';
  } },
  bird: { who: 'pip', can: () => true, of: 1, have: counted, thanks: (state) => { pays(state, 'A picture for Dr Pip'); return 'wishBird'; } },
  // It is told as a winter ends, so there has to be a summer after it.
  // Nobody borrows more in the year for the ground, so there it would come true by itself.
  noLoan: { who: 'okafor', can: (state) => !lastYear(state), asks: ({ season, loan }) => loan > 0 && yearOf(season) >= 1, of: 1, atYearsEnd: true, have: (state, { since }) => Number(winter(state) && since <= opening(state.season) && borrowed(state) === 0), thanks: (state) => {
    // Where water is bought, the outlook is told to everybody, and nobody is told more.
    if (state.water !== null) { fame(state); return 'wishNoLoanWord'; }
    if (state.perks.forecast !== null) { fame(state); return 'wishNoLoanKnown'; }
    foretell(state); return 'wishNoLoan';
  } },
  savings: { who: 'okafor', can: () => true, asks: (state) => bore(state) && state.cash < WISH.savings, of: 1, atYearsEnd: true, have: (state) => Number(winter(state) && state.cash >= WISH.savings), thanks: (state) => { fame(state); return 'wishSavings'; } },
  // Only as long as the player's own tests say that it would do five blocks good, and that there is something in them to save.
  lime: { who: 'trevor', can: (state) => planted(state).filter((block) => (expectedPh(block, state.season) ?? 9) < WISH.sour && !isLost(block)).length >= 5, of: 5, have: counted, thanks: (state) => { state.wishes.half = true; return 'wishLime'; } },
  town: { who: 'trevor', can: (state, wish) => inOneYear(state, wish?.count ?? 0, 2), of: 2, have: ({ worked }, { count }) => count + Number(worked > 0), thanks: (state) => { fame(state); return 'wishTown'; } },
  jar: { who: 'trevor', can: (state) => state.farm.jars > 0 || (has(state, 'hives') && (!lastYear(state) || state.season % 4 <= 1)), of: 1, have: ({ farm }) => Math.min(1, farm.jars), thanks: (state) => { state.farm.jars -= 1; pays(state, 'A jar for Trevor'); return 'wishJar'; } },
  both: { who: 'ferris', can: (state) => kindsOf(state) === 2 || planted(state).length < state.blocks.length, of: 2, inTrees: true, have: kindsOf, thanks: (state) => {
    for (const kind of ['hazel', 'oak'] as const) for (const block of oldest(planted(state).filter(({ tree }) => tree === kind), ({ known }) => known.mating?.at).slice(0, 1)) block.known.mating = { value: Math.round(block.mating), at: state.season };
    return 'wishBoth';
  } },
<<<<<<< HEAD
  named: { who: 'ferris', can: bore, of: 1, have: (state) => Number(given(state).some(({ id }) => id === state.ferris)), thanks: (state) => {
=======
  named: { who: 'ferris', can: (state) => bears(1)(state) && (state.season < lastSeasonOf(state.place) || (state.blocks[state.ferris ?? -1]?.tree !== null && !state.hunted.includes(state.ferris ?? -1))), of: 1, have: (state) => Number(given(state).some(({ id }) => id === state.ferris)), thanks: (state) => {
>>>>>>> origin/main
    // He is right where nothing that was searched this winter gave more. What still lies elsewhere nobody knows, and so nobody says.
    const all = given(state), his = all.find(({ id }) => id === state.ferris)?.kg ?? 0, right = his > 0 && all.every(({ kg }) => kg <= his);
    if (right) fame(state);
    return right ? 'wishNamed' : 'wishNamedWrong';
  } },
<<<<<<< HEAD
  best: { who: 'ferris', can: bore, of: 1, have: counted, thanks: (state) => { pays(state, 'A truffle for Ferris to smell'); return 'wishBest'; } },
=======
  best: { who: 'ferris', can: bears(1), of: 1, have: counted, thanks: (state) => { pays(state, 'A truffle for Ferris to smell'); return 'wishBest'; } },
>>>>>>> origin/main
  play: { who: 'dog', can: (state, wish) => state.dog !== null && inOneYear(state, wish?.count ?? 0, 3), asks: ({ dog }) => dog !== null && NATURE[dog.name].trust - dog.bond > 0.01, of: 3, have: ({ dog }, { count }) => count + Number(dog?.played === true),
    thanks: ({ dog }) => { const before = dog?.bond ?? 0; if (dog !== null) befriend(dog, WISH.trust); return (dog?.bond ?? 0) > before ? 'wishPlay' : 'wishPlayFull'; } },
  // Where the ground is sweet by itself, nobody has to lime.
  again: { who: 'mags', can: ({ place, blocks }) => PLACES[place].ground.ph < GROUND.full || blocks.some(({ doses }) => doses > 0), of: 1, have: counted, thanks: () => 'wishAgain' },
<<<<<<< HEAD
  noRake: { who: 'mags', can: bore, of: 1, atYearsEnd: true, have: (state) => { const all = given(state); return Number(winter(state) && all.length > 0 && all.every(({ way }) => way !== 'rake')); }, thanks: () => 'wishNoRake' },
  three: { who: 'mags', can: bore, of: 3, have: (state) => given(state).filter(({ kg }) => kg > 0).length, thanks: () => 'wishThree' },
=======
  noRake: { who: 'mags', can: bears(1), of: 1, atYearsEnd: true, have: (state) => { const all = given(state); return Number(winter(state) && all.length > 0 && all.every(({ way }) => way !== 'rake')); }, thanks: () => 'wishNoRake' },
  three: { who: 'mags', can: bears(3), of: 3, have: (state) => given(state).filter(({ kg }) => kg > 0).length, thanks: () => 'wishThree' },
>>>>>>> origin/main
};
/** How far it has come, and never further than it has to. */
export const haveOf = (state: GameState, wish: Wish): number => Math.min(RULES[wish.id].of, RULES[wish.id].have(state, wish));
/** Whether the season's end brings the thanks as things are now. */
export const isMet = (state: GameState, wish: Wish): boolean => RULES[wish.id].atYearsEnd !== true && haveOf(state, wish) >= RULES[wish.id].of;
/** Whether it does so whatever is still done in the season. */
export const isSure = (state: GameState, wish: Wish): boolean => isMet(state, wish) && RULES[wish.id].inTrees !== true;
/** The pages of Mags's that have come to light, in the order in which they did. */
export const pagesFound = ({ wishes }: GameState): number => wishes.done.filter((id) => RULES[id].who === 'mags').length;

/** For what leaves no trace in the orchard itself, or one that somebody else can leave there too. */
export function heed(state: GameState, id: 'bird' | 'best' | 'lime' | 'again', count = 1): void { for (const wish of state.wishes.open) if (wish.id === id) wish.count = Math.max(wish.count, count); }

/** One that nobody has asked for yet in this run, and which is not done already. It has a chance of its own, so that nothing else hangs on it. */
function drawn(state: GameState): Wish | null {
  const { wishes, seed, season } = state, rng = createRng(mixSeed(mixSeed(seed, 9_003), season * 2 + wishes.open.length));
  rng.next();
  const fits = (Object.keys(RULES) as WishId[]).map((id): Wish => ({ id, since: season, count: 0 })).filter((wish) => { const { id } = wish, { can, asks, of } = RULES[id]; return !wishes.done.includes(id) && !wishes.gone.includes(id) && wishes.open.every((one) => one.id !== id) && can(state, null) && asks?.(state) !== false && haveOf(state, wish) < of; });
  // Not two of the same person, where there is another.
  const others = fits.filter(({ id }) => wishes.open.every((one) => RULES[one.id].who !== RULES[id].who)), from = others.length > 0 ? others : fits;
  return from[Math.floor(rng.next() * from.length)] ?? null;
}
function add(state: GameState): void { const wish = state.wishes.open.length < WISH.open ? drawn(state) : null; if (wish !== null) state.wishes.open.push(wish); }
/** As a season opens. What cannot be done any more makes way, and each spring brings a new one. A run begins with two. */
export function wishesOpen(state: GameState): void {
  const { wishes, season } = state, away = wishes.open.filter((wish) => !RULES[wish.id].can(state, wish)).map(({ id }) => id);
  wishes.gone.push(...away); wishes.open = wishes.open.filter(({ id }) => !away.includes(id));
  for (let gone = away.length + (seasonOf(season) === 'spring' ? 1 : 0) + (season === 0 ? 1 : 0); gone > 0; gone -= 1) add(state);
}
/** As a season ends, once its bills are paid. Whoever got their wish says thank you this evening. */
export function wishesEnd(state: GameState): void {
  const { wishes } = state;
  wishes.open = wishes.open.filter((wish) => {
    if (haveOf(state, wish) < RULES[wish.id].of) { if (wish.id === 'play' || wish.id === 'town') wish.count = seasonOf(state.season) === 'winter' ? 0 : haveOf(state, wish); else if (wish.id === 'lime') wish.count = 0; return true; }
    wishes.done.push(wish.id); state.tale.push(RULES[wish.id].thanks(state));
    return false;
  });
}
