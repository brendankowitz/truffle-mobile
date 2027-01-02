/** The smaller events: when each fits, what an answer does at once, and what comes of it later. Each comes once in a run at most. */
import { readRoots } from './cards';
import { seasonOf, STORY, yearOf, type StoryId } from './content';
import { cropOf, vigour } from './ground';
import { book, clamp, roll, type Block, type GameState, type Outcome, type Owed, type Tale } from './state';

/** `cash` is what has to be there and is paid, and `pays` what comes in. */
export interface Choice { readonly labour?: number; readonly cash?: number; readonly pays?: number }
interface Answer extends Choice {
  readonly fame?: number;
  /** What else it does, for those where chance or the ground has a say, and what came of it where that is not always the same. */
  readonly does?: (state: GameState, owed: Owed) => Outcome | undefined;
  /** What it brings on an evening after this one, or on this one. What it returns is told there. It can end without a word too. `again` is for what never ends. */
  readonly later?: { readonly due: (state: GameState, owed: Owed) => boolean; readonly comes: (state: GameState, owed: Owed) => Tale | null; readonly again?: boolean };
}
interface Story { readonly label: 'true' | 'inspired' | 'tall'; /** Whether it comes as soon as it fits, before all others. */ readonly sure?: true; /** What the ledger calls it. */ readonly books: string; readonly when: (state: GameState) => boolean; readonly answers: readonly Answer[] }

type Test = (state: GameState) => boolean;
const all = (...tests: readonly Test[]): Test => (state) => tests.every((test) => test(state));
const during = (...seasons: readonly ReturnType<typeof seasonOf>[]): Test => ({ season }) => seasons.includes(seasonOf(season));
const years = (from: number, to: number): Test => ({ season }) => yearOf(season) >= from && yearOf(season) <= to;
const bore: Test = ({ firstTruffle }) => firstTruffle !== null;
/** The evening of the season before told of a storm. */
const blew: Test = ({ tale }) => tale.includes('storm') || tale.includes('bigStorm');
const planted = ({ blocks }: GameState): Block[] => blocks.filter(({ tree }) => tree !== null);
const winter = during('winter');
/** Everywhere but where the rope is. */
const open: Test = ({ rope }) => rope === null;
/** Everywhere but where the box or the rope is, which have events of their own. */
const home: Test = ({ box, rope }) => box === null && rope === null;
/** Where New Zealand is, and the people these tell of. */
const near: Test = (state) => home(state) && state.beetles === null;
const roped: Test = ({ rope }) => rope !== null;
const beetled: Test = ({ beetles }) => beetles !== null;
const flies: Test = ({ box }) => box !== null;
const fruits: Test = (state) => state.blocks.some((block) => cropOf(state, block).black > 0.05);

/** In steps of half a point, as for a right guess. */
const fame = (state: GameState, steps: number): void => { state.reputation = clamp(state.reputation + steps * STORY.fame, 0, 10); };
const after = (seasons: number) => (state: GameState, { since }: Owed): boolean => state.season >= since + seasons;
const nextWinter = (state: GameState, { since }: Owed): boolean => state.season > since && winter(state);
const loses = (state: GameState, what: string, share: number): void => { book(state, what, -state.takings * share); };
/** Whether they come, and take what they take. Nobody comes for nothing. A share is always one of the winter sold last: as a season opens that is last year's, and on a winter's evening the one that has just been sold. */
const raided = (state: GameState): boolean => { const come = roll(state) < STORY.raid.chance && state.takings > 0; if (come) loses(state, 'Night visitors', STORY.raid.share); return come; };

export const STORIES: Readonly<Record<StoryId, Story>> = {
  gale: { label: 'inspired', books: 'The neighbours’ help', when: all(open, blew), answers: [
    { labour: 1, later: { due: blew, comes: (state) => { book(state, 'The neighbours’ help', Math.min(STORY.friends, -(state.news.find(({ what }) => what === 'Storm repairs')?.amount ?? 0))); return 'friends'; } } },
    {},
  ] },
  slip: { label: 'inspired', books: 'The bank by the creek', when: all(({ place }) => place === 'gisborne', during('spring', 'autumn'), years(0, 7)), answers: [
    { cash: STORY.poles, later: { due: after(4), comes: () => 'bankHeld' } },
    { later: { due: after(4), comes: (state) => { book(state, 'The bank by the creek', -STORY.slide); return 'bankFell'; } } },
  ] },
  gaveUp: { label: 'true', books: 'The orchard that gave up', when: years(1, 4), answers: [
    { labour: 1, later: { due: after(8), comes: (state) => { book(state, 'The orchard that gave up', STORY.tip); return 'tip'; } } },
    { pays: STORY.tools },
  ] },
  // The survey and the night visitors speak of New Zealand.
  survey: { label: 'inspired', books: 'The survey', when: all(near, years(1, 6)), answers: [
    // Those that nobody has tested come first, and then the oldest tests.
    { later: { due: (state, owed) => after(8)(state, owed) && planted(state).length > 0, comes: (state) => { for (const { id } of planted(state).sort((a, b) => (a.known.roots?.at ?? -1) - (b.known.roots?.at ?? -1)).slice(0, STORY.tests)) readRoots(state, id); return 'tests'; } } },
    { fame: 1, later: { due: after(8), comes: (state) => { fame(state, -1); return 'printed'; } } },
  ] },
  // North Canterbury stands on lime already, and nobody there would call a block sour.
  load: { label: 'tall', books: 'Trevor’s spare load', when: all(home, ({ place }) => place !== 'canterbury', years(1, 8), ({ blocks }) => blocks.some(({ ph }) => ph < STORY.load.upTo)), answers: [
    { cash: STORY.load.cost, does: (state) => { for (const block of [...state.blocks].sort((a, b) => a.ph - b.ph).slice(0, STORY.load.blocks)) block.ph = Math.max(block.ph, Math.min(STORY.load.upTo, block.ph + STORY.load.ph)); return undefined; },
      later: { due: after(4), comes: (state) => { book(state, 'A favour for Trevor', -STORY.load.favour); return 'favour'; } } },
    {},
  ] },
  tin: { label: 'tall', books: 'The tin under the shed', when: all(years(1, 4), (state) => !bore(state)), answers: [
    { later: { due: bore, comes: (state) => { book(state, 'The tin under the shed', STORY.tin.shut); return 'page'; } } },
    { pays: STORY.tin.open },
  ] },
  roots: { label: 'tall', books: 'Ferris', when: all(years(1, 6), (state) => planted(state).length > 0), answers: [
    // As with his nose: now and then it is the best there is, and he does not know when.
    { does: (state, owed) => { const trees = planted(state), best = [...trees].sort((a, b) => vigour(b) - vigour(a))[0]; owed.block = (roll(state) < 0.35 ? best : trees[Math.floor(roll(state) * trees.length)])?.id ?? null; return undefined; },
      later: { due: (state) => winter(state) && state.blocks.some((block) => cropOf(state, block).black > 0.05), comes: (state, { block }) => {
        const crops = planted(state).map((one) => cropOf(state, one).black), his = state.blocks[block ?? -1];
        // What a gale broke bears nothing, and that says nothing about his ears.
        if (his !== undefined && his.barren > 0 && his.notes.some(({ kind }) => kind === 'broken')) return null;
        return his !== undefined && cropOf(state, his).black > 1.5 * crops.reduce((sum, one) => sum + one, 0) / crops.length ? 'heardRight' : 'heardWrong';
      } } },
    {},
  ] },
  visitors: { label: 'inspired', books: 'Lights and a gate', when: all(near, during('autumn', 'winter'), ({ takings }) => takings >= STORY.raid.from), answers: [
    { cash: STORY.raid.gate },
    { does: (state) => (raided(state) ? 'robbed' : 'second'), later: { due: nextWinter, comes: (state) => (raided(state) ? 'robbed' : 'spared') } },
  ] },
  broker: { label: 'inspired', books: 'The car park', when: all(winter, bore), answers: [
    { later: { due: nextWinter, comes: (state) => { fame(state, 1); return 'heard'; } } },
    { pays: STORY.dusk, fame: -1, later: { due: nextWinter, comes: (state) => { if (roll(state) >= 0.5) return 'quiet'; fame(state, -1); return 'talked'; } } },
  ] },
  promise: { label: 'inspired', books: 'Your largest truffle', when: all(winter, bore), answers: [
    { pays: STORY.promise.today },
    { later: { due: () => true, comes: (state) => { const kept = roll(state) < STORY.promise.chance; book(state, 'Your largest truffle', kept ? STORY.promise.kept : STORY.promise.broken); return kept ? 'kept' : 'broken'; } } },
  ] },
  lunch: { label: 'inspired', books: 'Lunch under the trees', when: all(during('spring', 'autumn'), bore), answers: [{ labour: 1, pays: STORY.lunch.cook, fame: 1 }, { labour: 1, pays: STORY.lunch.show }, {}] },
  // Neither answer is free, so it asks only those who can pay for both.
  guests: { label: 'inspired', books: 'Guests, and no truffle', when: all(winter, bore, ({ cash }) => cash >= STORY.guests.back), answers: [{ cash: STORY.guests.back, fame: 1 }, { cash: STORY.guests.hide }] },
  wet: { label: 'inspired', books: 'Drains', when: all(home, winter, years(4, Infinity), ({ sky, takings }) => sky === 'wet' && takings > 0), answers: [
    { cash: STORY.wet.drains },
    { does: (state) => { loses(state, 'Rotten truffles', STORY.wet.share); return undefined; }, later: { due: (state, owed) => nextWinter(state, owed) && state.sky === 'wet' && state.takings > 0, comes: (state) => { loses(state, 'Rotten truffles', STORY.wet.share); return 'rot'; }, again: true } },
  ] },
  bottle: { label: 'inspired', books: 'Your name on the bottle', when: all(bore, ({ reputation }) => reputation >= 5), answers: [
    { later: { due: after(4), comes: (state) => { fame(state, 1); return 'noticed'; } } },
    { pays: STORY.bottle, later: { due: after(4), comes: (state) => { fame(state, -2); return 'label'; } } },
  ] },
  chef: { label: 'tall', books: 'The influencer chef', when: all(winter, bore), answers: [{ pays: STORY.chef.ugly, fame: 1 }, { pays: STORY.chef.best }] },
  // In Quercy he is at home, and has no holiday to take.
  gaston: { label: 'tall', books: 'Gaston’s holiday', when: all(open, during('autumn', 'winter'), years(4, Infinity), (state) => state.blocks.some((block) => cropOf(state, block).black > 0.02)), answers: [
    // One of the best blocks, and of those the one with least in it this winter. Nobody else goes looking there.
    { pays: STORY.pig, does: (state, owed) => { const block = planted(state).sort((a, b) => vigour(b) - vigour(a)).slice(0, 5).sort((a, b) => cropOf(state, a).black - cropOf(state, b).black)[0]; if (block !== undefined) { owed.block = block.id; readRoots(state, block.id); } gastonEats(state, owed); return undefined; },
      later: { due: winter, comes: () => 'gaston' } },
    {},
  ] },
  labrador: { label: 'true', books: 'The scales', sure: true, when: all(flies, winter, years(4, 6), bore), answers: [{ labour: 1, fame: 2, does: () => 'weighed' }, { does: () => 'talked' }] },
  // What it takes of a morning is in `softShare`.
  soft: { label: 'inspired', books: 'Soft truffles', sure: true, when: all(flies, winter, years(5, Infinity), fruits), answers: [
    { labour: STORY.soft.labour, does: () => 'loosened', later: { due: () => true, comes: () => null } },
    { does: () => 'sorted', later: { due: (state, owed) => nextWinter(state, owed) && state.sky === 'wet' && (state.box?.winters.at(-1)?.year ?? -1) === yearOf(state.season), comes: () => 'soft', again: true } },
  ] },
  // Whoever has given a quarter away already is asked for no more.
  ten: { label: 'inspired', books: 'A tenth, sold ahead', sure: true, when: all(flies, during('spring', 'summer', 'autumn'), years(5, 7), bore, ({ lifeline }) => lifeline !== 'share'), answers: [
    { pays: STORY.tenth, does: (state) => { if (state.box !== null) state.box.tenth = true; return 'taken'; } },
    { does: () => 'refused' },
  ] },
  omelette: { label: 'true', books: 'The giant omelette', sure: true, when: all(roped, during('summer'), years(3, Infinity), bore), answers: [{ labour: 1, fame: 1, does: () => 'stirred' }, { does: () => 'ate' }] },
  // It is asked in autumn, for the winter that comes after it, and only of somebody who has seen two market days.
  winter: { label: 'inspired', books: 'A price for the winter', sure: true, when: all(roped, during('autumn'), years(4, 6), ({ rope }) => (rope?.days.length ?? 0) >= 2), answers: [
    { does: (state) => { if (state.rope !== null) state.rope.fixed = yearOf(state.season); return 'taken'; } },
    { does: () => 'refused' },
  ] },
  fair: { label: 'true', books: 'A truffle for the auction', sure: true, when: all(beetled, winter, years(1, Infinity), bore), answers: [{ cash: STORY.gift, fame: 1, does: () => 'given' }, { does: () => 'looked' }] },
  // Late enough that some have their four clean winters already and others do not.
  shiny: { label: 'inspired', books: 'A trap in a window', sure: true, when: all(beetled, during('autumn'), years(5, 6), bore), answers: [
    { pays: STORY.window, does: (state) => { if (state.beetles !== null) state.beetles.lent = true; return 'lent'; } },
    { does: () => 'kept' },
  ] },
};
/** The share of a morning's truffle that is soft. */
export function softShare(state: GameState): number {
  const owed = state.later.find(({ id }) => id === 'soft'), { loose, sorted, wet } = STORY.soft;
  if (owed === undefined) return 0;
  return owed.since === state.season ? (owed.choice === 0 ? loose : sorted) : state.sky === 'wet' ? wet : 0;
}
function gastonEats(state: GameState, { id, block }: Owed): void { if (id === 'gaston' && block !== null && winter(state) && !state.hunted.includes(block)) state.hunted.push(block); }
/** The block that Gaston has emptied this winter, if he is here. */
export const gastonsBlock = ({ later, hunted }: GameState): number | null => { const block = later.find(({ id }) => id === 'gaston')?.block ?? null; return block !== null && hunted.includes(block) ? block : null; };
/** The blocks that the player has had searched this winter. Gaston's is as empty as those, but nobody went out for it. */
export const huntsOf = (state: GameState): readonly number[] => { const his = gastonsBlock(state); return state.hunted.filter((id) => id !== his); };
/** What is owed from before, as a season opens. */
export function storiesOpen(state: GameState): void { for (const owed of state.later) gastonEats(state, owed); }

const quietFor = ({ season, lastEvent }: GameState): number => season - (lastEvent ?? -1) - 1;
const fitting = (state: GameState): readonly StoryId[] => (quietFor(state) < 1 ? [] : (Object.keys(STORIES) as StoryId[]).filter((id) => !state.seen.includes(id) && STORIES[id].when(state)));
/** One that comes as soon as it fits, if there is one now. */
export const sureFor = (state: GameState): StoryId | null => fitting(state).find((id) => STORIES[id].sure === true) ?? null;
/** Which of them comes with this season, if any: none straight after another event, then now and then, and for certain when it has been quiet for long. */
export function storyFor(state: GameState): StoryId | null {
  const fits = fitting(state), sure = sureFor(state);
  if (sure !== null) return sure;
  if (fits.length === 0 || (quietFor(state) < STORY.atMost && roll(state) >= STORY.chance)) return null;
  return fits[Math.floor(roll(state) * fits.length)] ?? null;
}
const OUTCOMES = ['first', 'second', 'third'] as const;
/** Does what was answered, but for the labour, and writes down what is still to come of it. */
export function tell(state: GameState, id: StoryId, choice: number): Outcome {
  const { books, answers } = STORIES[id], { cash = 0, pays = 0, fame: by = 0, does, later } = answers[choice] ?? {}, owed: Owed = { id, choice, since: state.season, block: null };
  book(state, books, pays - cash); fame(state, by);
  const outcome = does?.(state, owed) ?? OUTCOMES[choice] ?? 'first';
  if (later !== undefined) state.later.push(owed);
  return outcome;
}
/** Whatever comes back this evening. */
export function storiesEnd(state: GameState): void {
  state.later = state.later.filter((owed) => {
    const later = STORIES[owed.id].answers[owed.choice]?.later;
    if (later?.due(state, owed) !== true) return later !== undefined;
    const tale = later.comes(state, owed);
    if (tale !== null) state.tale.push(tale);
    return later.again === true;
  });
}
