/** Every sheet that wants an answer, and what the answer does. */
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDog } from '@game/cards';
import type { Hunt } from '@game/hunt';
import { COMPANION_NAMES, COMPANIONS, STORY_IDS } from '@game/content';
import { begin, LABELS } from '@game/events';
import { newGame } from '@game/newGame';
import { saleOf } from '@game/money';
import type { Cause } from '@game/replay';
import type { Block, Crop, GameState, Note } from '@game/state';
import { workedOn } from '@game/stars';
import { apply, type Command } from '@game/step';
import { openRun } from '@progress/profile';
import { CARD_WORDS, cardWordsFor } from '../../story/cards';
import type { CardId } from '@game/cards';
import { CAUSES, SKY_WORDS, TALES, THIN_FROM_THE_FIRST } from '../../story/endings';
import { PLACE_WORDS } from '../../story/places';
import { EVENT_WORDS, LABEL_WORDS } from '../../story/events';
import { EVENTS as SOUTH } from '../../story/manjimup';
import * as ROPED from '../../story/quercy';
import { NAMED, WAITING } from '../../story/stories';
import { nameOf } from '@render/layout';
import { App } from '../App';
import { reach, StageStub, store, stubMedia, type Kept, type Laid } from '../drive.testkit';
import { Game, type Outing } from '../Game';
import { kilos } from '../words';
import { Sheets } from './Sheets';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { vi.restoreAllMocks(); });

const tap = (testid: string): void => { fireEvent.click(screen.getByTestId(testid)); };
/** For half a second after a sheet has opened, closed or changed, no tap gets through. */
const wait = (): void => { clock += 500; };
/** A winter's day with something in the basket. */
const laden = (s: GameState): boolean => s.phase === 'work' && s.crop !== null;
const heading = (): string => screen.getByRole('heading', { level: 2 }).textContent;
async function at(run: GameState, more: Laid = {}): Promise<{ game: Game; state: GameState; kept: Kept }> {
  const kept = store({ run, ...more }), game = new Game(kept);
  render(<App game={game} />);
  fireEvent.click(await screen.findByTestId('continue')); wait();
  return { game, state: game.state as GameState, kept };
}
const toScales = (game: Game): void => { act(() => { game.weigh(true); }); wait(); };
/** The same, with the basket on the scales. */
async function weigh(run: GameState): Promise<{ game: Game; state: GameState; kept: Kept }> { const up = await at(run); toScales(up.game); return up; }

it('hands over the letter on the first day', async () => {
  const game = new Game(store());
  render(<App game={game} />);
  fireEvent.click(await screen.findByTestId('start')); wait();
  expect(heading()).toBe('Trufflewick is yours');
  tap('letter');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('stops to look at the first truffle there ever was', async () => {
  // One where raking now brings up the first ripe one.
  const run = reach((s) => {
    if (s.phase !== 'work' || s.firstTruffle !== null) return false;
    const after = structuredClone(s);
    apply(after, { type: 'harvest', way: 'rake', block: 5 });
    return after.firstTruffle !== null;
  });
  await at(run);
  fireEvent.click(screen.getByRole('button', { name: /^Kennel/ }));
  tap('way-rake'); tap('block-5'); tap('setout'); wait();
  expect(heading()).toBe('The first one');
  tap('first');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('puts the keys on the heading again whenever an event goes on, as the button that they were on is gone', async () => {
  const { state } = await at(reach((s) => s.phase === 'event' && s.event?.id === 'pigs' && s.event.step === 'ask'));
  for (const [answer, step] of [['choice-2', 'told'], ['guess-true', 'guessed']] as const) {
    screen.getByTestId(answer).focus();
    tap(answer); wait();
    expect(state.event?.step).toBe(step);
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
  }
});
it.each(['pigs', 'wrong', 'cabbage'] as const)('tells of %s, hears the answer, and asks what was true', async (id) => {
  const { state } = await at(reach((s) => s.phase === 'event' && s.event?.id === id && s.event.step === 'ask'));
  const words = EVENT_WORDS[id];
  expect(heading()).toBe(words.title);
  tap('choice-2'); wait();
  expect(screen.getByText(words.outcomes[state.event?.outcome ?? ''] ?? 'no such outcome')).toBeInTheDocument();
  tap('guess-true'); wait();
  expect(state.event?.step).toBe('guessed');
  expect(screen.getByText(words.truth)).toBeInTheDocument();
  // Only the pigs happened as told, so 'true' is right for them and wrong for the others.
  expect(screen.getByRole('dialog')).toHaveTextContent(id === 'pigs' ? 'You had it right.' : 'Not what you guessed.');
  expect(Object.values(LABEL_WORDS)).toContain(screen.getByRole('heading', { level: 3 }).textContent);
  tap('goon');
  expect(state.event).toBeNull();
});
it.each(STORY_IDS.filter((id) => !WAITING.includes(id)))('tells of %s, with every answer, what came of it and what was true, and promises no word of it', async (id) => {
  const { choices, title, outcomes, truth } = EVENT_WORDS[id], run = reach((s) => s.phase === 'work' && s.season === 20, undefined, id in ROPED.EVENTS ? 'quercy' : id in SOUTH ? 'manjimup' : undefined); run.event = null; begin(run, id); run.cash = 5_000; run.labour = 4;
  const { state } = await at(run), { reputation } = state; expect(heading()).toBe(title); expect(screen.getAllByTestId(/^choice-/)).toHaveLength(choices.length);
  const label = LABELS[id]; tap('choice-0'); wait(); const before = state.reputation, block = state.later.find((one) => one.id === id)?.block ?? null; expect(before).toBeGreaterThanOrEqual(reputation);
  expect(document.querySelector('.came')).toHaveTextContent(`${outcomes[state.event?.outcome ?? ''] ?? 'none'}${block === null ? '' : ` ${NAMED[id] ?? 'none'} ${nameOf(block)}.`}`);
  tap(`guess-${label}`); wait(); const said = screen.getByRole('dialog'); expect(said).toHaveTextContent(truth); expect(said).toHaveTextContent('You had it right.'); expect(said).not.toHaveTextContent('Word gets round'); expect(state.reputation).toBe(before);
  expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(LABEL_WORDS[label]); tap('goon'); expect(state.event).toBeNull();
});
it('tells in the evening what comes back', async () => {
  const run = reach((s) => s.phase === 'evening'); run.tale = ['friends', 'page']; await at(run); expect(screen.getByText(TALES['friends'] ?? '')).toBeVisible(); expect(screen.getByText(TALES['page'] ?? '')).toBeVisible();
});
it('greys out an answer that cannot be paid for', async () => {
  const run = reach((s) => s.phase === 'event' && s.event?.id === 'pigs' && s.event.step === 'ask');
  Object.assign(run, { labour: 0, cash: 0, fence: false });
  await at(run);
  expect([0, 1, 2].map((i) => screen.getByTestId(`choice-${i}`).hasAttribute('disabled'))).toEqual([true, true, false]);
});
it('weighs the crop and sells it', async () => {
  const { state } = await weigh(reach((s) => laden(s) && s.season > 26 && s.signed === 0 && (s.crop?.black ?? 0) > 1));
  const cash = state.cash;
  expect(screen.getByRole('dialog', { name: 'Market' })).toHaveTextContent('Sold for');
  tap('sell');
  expect([state.crop, state.sold]).toEqual([null, true]);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(state.cash).toBeGreaterThan(cash);
});
it('says how much on the scales is black truffle once the wrong one has been passed off', async () => {
  const run = reach((s) => s.phase === 'event' && s.event?.id === 'wrong' && s.event.step === 'ask' && (s.crop?.black ?? 0) >= 0.5 && unnoticed(s));
  const own = run.years.at(-1)?.kg ?? NaN, all = own + (run.crop?.rival ?? NaN);
  const { game, state } = await at(run);
  tap('choice-2'); wait(); tap('guess-true'); wait(); tap('goon'); wait(); toScales(game);
  expect(state.crop?.rival).toBe(0);
  const sheet = screen.getByRole('dialog', { name: 'Market' });
  expect(heading()).toBe(`${kilos(all)} kg`);
  expect(sheet).toHaveTextContent(`${kilos(own)} kg of it is black truffle, and only that counts.`);
  expect(sheet).toHaveTextContent(`The best winter so far is ${kilos(state.bestKg)} kg.`);
});
/** Whether nobody looks closely when it is passed off. */
const unnoticed = (state: GameState): boolean => { const tried = structuredClone(state); apply(tried, { type: 'answer', choice: 2 }); return tried.event?.outcome === 'away'; };
/** Certified trees after so many dressings of lime and nothing since, played until the wrong truffle turns up. */
function neglected(seed: number, limes: number, wanted: (own: number, all: number) => boolean): GameState | null {
  const state = Object.assign(newGame(seed), { cash: 1_000_000 }), now = (): GameState['phase'] => state.phase;
  while (now() !== 'over') {
    if (state.event?.id === 'wrong' && state.event.step === 'ask') { const own = state.years.at(-1)?.kg ?? NaN; return wanted(own, own + (state.crop?.rival ?? NaN)) && unnoticed(state) ? state : null; }
    if (now() === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: 0 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else if (now() === 'evening') apply(state, { type: 'card', pick: 0 });
    else if (now() === 'hunt') apply(state, { type: 'hunted', result: null });
    else if (now() === 'won') apply(state, { type: 'stay' });
    else {
      const blocks = state.blocks.map(({ id }) => id);
      if (state.season < limes) apply(state, { type: 'job', job: 'lime', blocks });
      if (state.season === 3) apply(state, { type: 'job', job: 'plant', blocks, tree: 'hazel', stock: 'certified' });
      const { labour } = state;
      apply(state, { type: 'harvest', way: 'hire', block: state.hunted.length });
      if (state.labour === labour) apply(state, { type: 'end' });
    }
  }
  return null;
}
const firstOf = (limes: number, wanted: (own: number, all: number) => boolean): GameState => { for (let seed = 1; seed <= 400; seed += 1) { const state = neglected(seed, limes, wanted); if (state !== null) return state; } throw new Error('No orchard came to that'); };
/** Says nothing of the wrong truffle, and goes on to the market. */
async function passOff(run: GameState): Promise<HTMLElement> { const { game } = await at(run); tap('choice-2'); wait(); tap('guess-true'); wait(); tap('goon'); wait(); toScales(game); return screen.getByRole('dialog', { name: 'Market' }); }
it.each([['none at all', 0, 'None of it'], ['a few grams', 0.03, 'Next to none of it']] as const)('does not weigh black truffle that cannot be weighed, where nobody limed: %s', async (_, more, says) => {
  const run = firstOf(0, (own) => own === 0), { crop } = run, year = run.years.at(-1);
  if (crop !== null && year !== undefined) { crop.black += more; year.kg += more; }
  const sheet = await passOff(run);
  expect(sheet).toHaveTextContent(`${says} is black truffle, and only that counts. A kilo fetches`);
  expect(sheet).not.toHaveTextContent('0 kg of it is');
});
it('says that there is no black truffle where the wrong one is sold as what it is', async () => {
  const state = firstOf(0, (own) => own === 0);
  expect([state.crop?.black, state.crop?.over]).toEqual([0, 0]);
  const { game } = await at(state);
  tap('choice-0'); wait(); tap('guess-true'); wait(); tap('goon'); wait(); toScales(game);
  const sheet = screen.getByRole('dialog', { name: 'Market' });
  expect(sheet).toHaveTextContent('None of it is black truffle, and only that counts. A kilo fetches');
  expect(within(sheet).getByRole('rowheader', { name: 'The wrong truffle, not counted above' })).toBeInTheDocument();
});
/** What lies on the scales, the title over it, and the line under it. Nothing is passed off. */
const SCALES: readonly (readonly [string, Partial<Crop>, string, string])[] = [
  ['nothing at all', {}, '0 kg', 'There is next to nothing on the scales. A kilo'],
  ['only the wrong truffle', { rival: 0.2 }, 'Wrong kind', 'None of it is black truffle, and only that counts. A kilo'],
  ['a few grams', { black: 0.01 }, 'Under 50 g', 'It is not much. It is not nothing, either. A kilo'],
  ['a few grams more', { black: 0.03, small: 0, over: 0.01, rival: 0.2 }, 'Under 50 g', 'It is not much. It is not nothing, either. A kilo'],
  ['enough to weigh', { black: 0.05 }, '0.1 kg', 'It is not much. It is not nothing, either. A kilo'],
];
it.each(SCALES)('says only what is true of %s', async (_, lies, title, line) => {
  const run = reach((s) => laden(s) && s.season > 26), crop: Crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire', ...lies };
  Object.assign(run, { signed: 0, crop }); Object.assign(run.years.at(-1) ?? {}, { kg: crop.black + crop.over });
  await weigh(run);
  const sheet = screen.getByRole('dialog', { name: 'Market' });
  expect(heading()).toBe(title);
  expect(sheet).toHaveTextContent(line);
  // Nor does a row weigh as nothing what is there.
  for (const cell of within(sheet).queryAllByRole('cell')) expect(cell).not.toHaveTextContent(/^0 kg$/);
});
it('weighs what is short of a promise, however little', async () => {
  const run = reach((s) => laden(s) && s.season > 26 && (s.crop?.black ?? 0) > 0.05);
  Object.assign(run, { signed: (run.crop?.black ?? 0) + 0.03 });
  await weigh(run);
  expect(screen.getByRole('row', { name: /^Short of your promise/ })).toHaveTextContent('Short of your promiseUnder 50 g');
});
it('goes by the black truffle when it says that a winter was not much', async () => {
  const run = firstOf(2, (own, all) => own >= 0.05 && own < 0.5 && all >= 0.5 && kilos(own) !== kilos(all)), own = run.years.at(-1)?.kg ?? NaN;
  expect(await passOff(run)).toHaveTextContent(`${kilos(own)} kg of it is black truffle, and only that counts. It is not much. It is not nothing, either.`);
});
it('does not call it a winter that reaches the goal when it only does with the wrong truffle', async () => {
  const run = reach((s) => laden(s) && s.season > 26);
  Object.assign(run, { bestKg: 19, crop: { ...run.crop, black: 21, small: 0, over: 0, rival: 0 } });
  Object.assign(run.years.at(-1) ?? {}, { kg: 19 });
  await weigh(run);
  const sheet = screen.getByRole('dialog', { name: 'Market' });
  expect(sheet).not.toHaveTextContent('20 kilo winter');
  expect(sheet).toHaveTextContent('19 kg of it is black truffle');
});
it('says nothing of it when all there is is black truffle', async () => {
  await weigh(reach((s) => laden(s) && s.season > 26 && s.crop?.rival === 0 && s.years.at(-1)?.kg === Math.round((s.crop.black + s.crop.over) * 100) / 100));
  expect(screen.getByRole('dialog', { name: 'Market' })).not.toHaveTextContent('of it is black truffle');
});
it('adds the money rows up to what the sale books', async () => {
  const run = reach((s) => laden(s) && s.season > 26 && (s.crop?.black ?? 0) > 1);
  Object.assign(run, { signed: (run.crop?.black ?? 0) + 1 });
  const { state } = await weigh(run), sheet = screen.getByRole('dialog', { name: 'Market' }), sale = saleOf(state), cash = state.cash;
  // The sheet's own numbers, read off the screen: a minus sign is the only sign it writes.
  const money = (label: string): number => {
    const text = within(sheet).getByRole('rowheader', { name: label }).closest('tr')?.querySelector('td')?.textContent ?? '';
    return (text.startsWith('−') ? -1 : 1) * Number(text.replace(/\D/g, ''));
  };
  const shown = money('Sold for') + money('For the broken promise') + money('Washing, grading, freight');
  expect(sale.fine).toBeGreaterThan(0);
  expect(sale.freight).toBeGreaterThan(0);
  expect(shown).toBe(sale.money - sale.lost - sale.fine - sale.freight);
  tap('sell');
  expect(state.cash - cash).toBe(shown);
});
it('leaves out the freight row when there is no crop to weigh', async () => {
  const run = reach((s) => laden(s) && s.season > 26);
  Object.assign(run, { signed: 0, crop: { ...run.crop, black: 0, small: 0, over: 0, unripe: 0, rival: 0 } });
  await weigh(run);
  expect(screen.getByRole('dialog', { name: 'Market' }).querySelector('tr')).not.toBeNull();
  expect(screen.queryByRole('rowheader', { name: 'Washing, grading, freight' })).toBeNull();
});
it.each([['storm', 500, 5, '$500 to mend.'], ['storm', 250, 12, '$250 to mend. Without the shelter trees it would be twice as much.'], ['bigStorm', 5_000, 5, '$5,000 to mend.'], ['bigStorm', 2_500, 12, '$2,500 to mend. Without the shelter trees it would be twice as much.']] as const)('names what a %s really cost: $%d', async (tale, cost, season, says) => {
  const run = reach((s) => s.phase === 'evening' && s.season === season); run.tale = [tale]; run.news = [{ what: 'Storm repairs', amount: -cost }]; Object.assign(run.farm, { places: [{ what: 'shelter', since: 4 }, null] });
  await at(run); const line = screen.getByText(TALES[tale] ?? '', { exact: false }).textContent; expect(line.endsWith(`. ${says}`)).toBe(true); expect(line.match(/\$/g)).toHaveLength(1);
});
it('sums up the evening and deals the cards', async () => {
  const { game, state } = await at(reach((s) => s.phase === 'evening' && s.tale.length > 0 && s.cards.length === 2)), sent = vi.spyOn(game, 'do');
  const { season, sky, tale, cards } = structuredClone(state);
  expect(heading()).toBe(SKY_WORDS[(['spring', 'summer', 'autumn', 'winter'] as const)[season % 4] ?? 'spring'][sky]);
  for (const id of tale) expect(screen.getByText(TALES[id] ?? 'no such tale', { exact: false })).toBeInTheDocument();
  cards.forEach((id, pick) => { expect(screen.getByTestId(`card-${pick}`)).toHaveTextContent(CARD_WORDS[id as CardId].title); });
  tap('card-1');
  expect(sent).toHaveBeenCalledExactlyOnceWith({ type: 'card', pick: 1 });
  expect(state.season === season && state.phase === 'evening').toBe(false);
});
it('takes a lifeline only when asked twice', async () => {
  const { state } = await at(reach((s) => s.phase === 'lifeline'));
  tap('way-share');
  tap('way-caravan');
  expect(screen.getByTestId('way-caravan')).toHaveTextContent('Shake on it?');
  tap('way-caravan');
  clock += 499;
  tap('way-caravan');
  expect(state.lifeline).toBeNull();
  clock += 1;
  tap('way-caravan');
  expect([state.lifeline, state.owed, state.phase === 'lifeline']).toEqual(['caravan', 9000, false]);
});
const ELSEWHERE = { feats: { gisborne: { bestKg: 21, wins: 1 } }, bestKg: 21, painted: true };
it.each([['before there ever was a truffle', null, {}, 'gate-old'], ['from the first truffle on', 30, {}, 'gate-new'], ['also when it was found at another place', null, ELSEWHERE, 'gate-new']] as const)('shows the gate at an ending as the land does, %s', async (_, firstTruffle, more, gate) => {
  await at(Object.assign(ended({}), { firstTruffle } satisfies Partial<GameState>), more);
  expect(screen.getByRole('dialog').querySelector('img.gate')?.getAttribute('src')).toContain(gate);
});
it('lets the winner stay', async () => {
  const { state } = await at(reach((s) => s.phase === 'won'));
  expect(heading()).toBe(PLACE_WORDS.gisborne.endings.won.title);
  tap('stay');
  expect(state.phase).toBe('work');
});

/** An evening with the box by the road for its second card. */
const roadside = (): GameState => Object.assign(reach((s) => s.phase === 'evening' && s.cards.length === 2 && s.dog === null && s.cash > 5_000 && s.season % 4 !== 3), { cards: ['sleep', 'puppy'] });
it.each(COMPANIONS)('lets the %s out of the box by the road for its price, and takes nothing before that', async (who) => {
  const { game, state, kept } = await at(roadside()), before = structuredClone(state), { writes } = kept, said = vi.spyOn(game, 'sound');
  tap('card-1'); wait();
  expect(heading()).toBe('A box by the road');
  expect(screen.getByRole('radio', { checked: true })).toHaveFocus();
  tap(`who-${who}`);
  expect(screen.getByTestId('puppy')).toHaveTextContent(`Bring ${COMPANION_NAMES[who]} home$800`);
  expect([state, kept.writes]).toEqual([before, writes]);
  tap('puppy');
  expect([state.dog?.name, state.cash, state.season, openRun(kept.profile())?.dog?.name]).toEqual([who, before.cash - 800, before.season + 1, who]);
  expect(said).toHaveBeenLastCalledWith(who === 'piglet' ? 'oink' : 'bark');
});
it('goes back from the box to the two cards, with the keys on it again', async () => {
  const { state } = await at(roadside()), before = structuredClone(state);
  tap('card-1'); wait();
  tap('cards'); wait();
  expect(screen.getByRole('dialog', { name: 'Evening' })).toBeInTheDocument();
  expect(screen.getByTestId('card-1')).toHaveFocus();
  expect(state).toEqual(before);
  tap('card-0');
  expect([state.dog, state.season]).toEqual([null, before.season + 1]);
});
it('takes a second tap on the box, and one on its way back, for a slip', async () => {
  const { state } = await at(roadside()), { cash } = state;
  tap('card-1'); tap('puppy');
  expect([state.dog, state.cash]).toEqual([null, cash]);
  wait(); tap('cards'); tap('card-0'); tap('card-1');
  expect([state.phase, screen.queryByTestId('puppy')]).toEqual(['evening', null]);
});
it.each(COMPANIONS)('deals the cards of the Kennel by the name of the %s', async (who) => {
  await at(Object.assign(roadside(), { cards: ['rest', 'oldDog'], dog: newDog(who) }));
  for (const [pick, id] of (['rest', 'oldDog'] as const).entries()) { const { title, line, does } = cardWordsFor(id, COMPANION_NAMES[who]); expect(screen.getByTestId(`card-${pick}`)).toHaveTextContent(`${title}${line}${does}`); }
});
const lastEvening = (change: Partial<GameState>): GameState => Object.assign(reach((s) => s.phase === 'evening' && s.season % 4 === 3 && s.season > 26), { won: false }, change);
const ENDS: readonly (readonly ['won' | 'short' | 'fallow', () => GameState, string])[] = [
  ['won', () => reach((s) => s.phase === 'won'), 'finish'],
  ['short', () => reach((s) => s.phase === 'evening' && s.season === 43 && !s.won && s.lifeline === null), 'card-0'],
  ['fallow', () => lastEvening({ cash: -90_000, strikes: 1, lifeline: 'coop' }), 'card-0'],
];
it.each(ENDS)('ends the run %s, tells what the ground knew, and keeps the notebook line', async (ending, run, last) => {
  const { game, state, kept } = await at(run());
  tap(last); wait();
  expect(state.ending).toBe(ending);
  expect(kept.profile().wins).toBe(ending === 'won' ? 1 : 0);
  expect(heading()).toBe(PLACE_WORDS.gisborne.endings[ending].title);
  expect(screen.getByRole('dialog')).toHaveTextContent(PLACE_WORDS.gisborne.endings[ending].told);
  tap('ground'); wait();
  expect(heading()).toBe('What the ground knew');
  fireEvent.change(screen.getByRole('textbox'), { target: { value: `after ${ending}` } });
  tap('leave');
  expect([game.screen, kept.profile().note, openRun(kept.profile())]).toEqual(['title', `after ${ending}`, null]);
});

/** One planted block in good order that has given a little, eleven years in the books, and then the one thing wrong with it. */
function ended(change: Partial<Block>, late = 0): GameState {
  const state = Object.assign(newGame(5), { phase: 'over', ending: 'short', season: 43, late } satisfies Partial<GameState>);
  state.years = Array.from({ length: 11 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  Object.assign(state.blocks[0] as Block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.8, roots: 80, rival: 0, mating: 50, thirsty: false, hurt: 0, given: 1 } satisfies Partial<Block>, change);
  return state;
}
const replay = (state: GameState): HTMLElement => { render(<Sheets game={new Game(store())} state={state} />); tap('ground'); return screen.getByRole('dialog'); };
const note = (kind: Note['kind'], value: number): Note => ({ at: 5, kind, value });
const WHY: readonly (readonly [Cause, () => GameState])[] = [
  ['sour', () => ended({ ph: 6.2, notes: [note('sour', 6.2)] })], ['thin', () => ended({ roots: 10 })], ['rival', () => ended({ rival: 70 })], ['mating', () => ended({ mating: 95 })], ['dry', () => ended({ thirsty: true })], ['hurt', () => ended({ hurt: 0.7 })],
  ['late', () => ended({ planted: 23 }, 2)], ['young', () => ended({ planted: 39 })], ['fine', () => ended({})],
  ['limed', () => ended({ ph: 8.5 })], ['left', () => ended({ given: 0 })],
];
it.each(WHY)('says why the worst block was %s', (cause, state) => {
  const sheet = replay(state());
  expect(sheet).toHaveTextContent(CAUSES[cause].was);
  expect(sheet).toHaveTextContent(CAUSES[cause].could);
});
it('sends nobody to the price of trees that were there before', () => {
  expect(replay(Object.assign(ended({ roots: 10, stock: null, planted: -50 }), { place: 'plenty' }))).toHaveTextContent(CAUSES.thin.was); expect(screen.getByRole('dialog')).toHaveTextContent(THIN_FROM_THE_FIRST); expect(screen.getByRole('dialog')).not.toHaveTextContent('price');
});
it.each([
  ['the poorest block, with what was found there', () => ended({ given: 3.2 }), 'Block A1 was the poorest: in an ordinary year, no other planted block would bear less. Over the years, 3.2 kg was found there.'],
  ['the poorest block, where nothing was found', () => { const state = ended({ given: 0, roots: 10 }); state.blocks[1] = { ...(state.blocks[0] as Block), id: 1, roots: 80, given: 1 }; return state; }, 'Block A1 was the poorest: in an ordinary year, no other planted block would bear less. Nothing was ever found there.'],
  ['the fullest block, where nothing ever came home', () => ended({ given: 0 }), 'Block A1 had the most truffle in the last winter, and none of it came home.'],
] as const)('says of the block that it shows: %s', (_, state, says) => { expect(replay(state())).toHaveTextContent(says); });
it.each(['never planted', 'cleared'])('has nothing to say where nothing grows any more, whether it was %s', (how) => {
  const state = Object.assign(newGame(5), { phase: 'work', season: 3 } satisfies Partial<GameState>), job = (command: Command): void => { apply(state, command); state.labour = 6; };
  if (how === 'cleared') { job({ type: 'job', job: 'plant', blocks: [0], tree: 'hazel', stock: 'certified' }); expect(state.blocks[0]?.tree).toBe('hazel'); state.season += 1; job({ type: 'job', job: 'clear', blocks: [0] }); }
  expect(state.blocks[0]?.tree).toBeNull();
  expect(replay(Object.assign(state, { phase: 'over', ending: 'fallow' }))).toHaveTextContent('Nothing is growing here now, so the ground has nothing to say.');
});
it('puts every kind of note into words', () => {
  const kinds: readonly Note['kind'][] = ['planted', 'sour', 'dry', 'rival', 'thin', 'raked', 'pigs', 'brule', 'mating', 'limed', 'rescued'];
  replay(ended({ notes: kinds.map((kind) => note(kind, 40)) }));
  const lines = screen.getAllByRole('listitem').map((line) => line.textContent);
  expect(lines).toHaveLength(kinds.length);
  for (const line of lines) expect(line).toMatch(/^Summer, year 1[A-Z]/);
});
it('never notes ground as better than it was', () => {
  replay(ended({ notes: [note('planted', 7.47), note('sour', 7.46)] }));
  expect(screen.getAllByRole('listitem').map((line) => line.textContent)).toEqual([expect.stringContaining('Planted, at pH 7.4'), expect.stringContaining('Too sour: pH 7.4')]);
});

it('shows what was borrowed and paid back under the year, so that the year adds up', async () => {
  const run = newGame(5), year = { kg: 0, income: 100, costs: 300, cash: 0 };
  run.years = [{ ...year, year: 0, borrowed: 0, repaid: 0 }, { ...year, year: 1, borrowed: 5_000, repaid: 0 }, { ...year, year: 2, borrowed: 0, repaid: 1_000 }, { ...year, year: 3, borrowed: 5_000, repaid: 1_000 }];
  run.season = 12;
  await at(run); tap('cash');
  expect(within(screen.getByRole('dialog')).getAllByRole('row').slice(1).map((row) => row.textContent.replace(/^\d\$100.*/, 'year'))).toEqual(['year', 'year', 'Borrowed $5,000', 'year', 'Repaid $1,000', 'year', 'Borrowed $5,000, repaid $1,000']);
});

describe('the three stars', () => {
  const lines = (): (string | null)[] => within(screen.getByTestId('stars')).getAllByRole('listitem').map((line) => line.textContent), run = (place: 'gisborne' | 'plenty', more: Partial<GameState> = {}): GameState => ({ ...newGame(5, undefined, place), years: Array.from({ length: (more.season ?? 0) / 4 + 1 }, (_, n) => ({ year: n, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })), ...more });
  it('are in the ledger with what each is for and how the run stands', async () => {
    await at(run('gisborne', { season: 12, bestKg: 49.7 })); tap('cash');
    expect(lines()).toEqual(['Early Won by the end of year 8It is year 3', 'Full 50 kg of black truffle in one winterBest winter so far 49.7 kg', 'Small Won with no more than 10 blocks planted by then0 of 10 blocks so far']);
  });
  it('say at the Bay which work counts, and count it', async () => {
    const state = run('plenty', { labour: 6 }); apply(state, { type: 'job', job: 'tend', blocks: [0, 1] }); expect(workedOn(state)).toBe(2); await at(state); tap('cash');
    expect(lines()).toEqual(['Early Won by the end of year 7It is the first year', 'Full 35 kg of black truffle in one winterNo truffle yet', 'Small Won with no more than 5 blocks limed, weeded, given spores or cleared by then2 of 5 blocks so far']);
  });
  it('say so when a run can no longer win one', async () => {
    await at(run('gisborne', { season: 36, blocks: newGame(5).blocks.map((block) => ({ ...block, tree: 'hazel', stock: 'certified', planted: 0 })) })); tap('cash');
    expect(lines().map((line) => line?.endsWith('Not in this run any more'))).toEqual([true, false, true]);
  });
  it('stand on the end card of an orchard that has been won, those that are kept and those still open, and on no other', async () => {
    const { game } = await at(reach((s) => s.phase === 'won', 2000)); tap('finish'); wait(); const mine = game.profile.stars.gisborne ?? [];
    expect(lines().map((line) => /(Won, and kept|Still open)$/.exec(line ?? '')?.[1])).toEqual(['early', 'full', 'small'].map((star) => (mine.includes(star as never) ? 'Won, and kept' : 'Still open')));
  });
  it('are no word on the end card of an orchard that was never won', async () => { await at(reach((s) => s.phase === 'over' && !s.won, 2000)); expect(screen.getByTestId('ground')).toBeInTheDocument(); expect(screen.queryByTestId('stars')).toBeNull(); });
});

const button = (name: string | RegExp): void => { fireEvent.click(screen.getByRole('button', { name })); };
const lost = (is: boolean): void => { const tell = StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void; act(() => { tell(is); }); };
const fresh = async (): Promise<void> => { render(<App game={new Game(store())} />); await screen.findByTestId('start'); };
let lifting: Game;
const show = (lift: Hunt['lift']): void => { act(() => { (lifting.outing as Outing).hunt.lift = lift; lifting.seeFresh(); }); };
/** What opens each of them, or leads to it, and what closes it or makes it another. */
const CLOSES: readonly (readonly [string, () => Promise<unknown>, () => void])[] = [
  ['the evening', () => at(reach((s) => s.phase === 'evening' && s.cards.length === 2)), () => { tap('card-0'); }],
  ['the evening, for the box by the road', () => at(roadside()), () => { tap('card-1'); }],
  ['the box by the road', async () => { await at(roadside()); tap('card-1'); }, () => { tap('puppy'); }],
  ['the box by the road, left as it is', async () => { await at(roadside()); tap('card-1'); }, () => { tap('cards'); }],
  ['an event that asks', () => at(reach((s) => s.event?.id === 'pigs' && s.event.step === 'ask')), () => { tap('choice-2'); }],
  ['an event that has been told', () => at(reach((s) => s.phase === 'event' && s.event?.step === 'told')), () => { tap('guess-true'); }],
  ['an event that is over', () => at(reach((s) => s.phase === 'event' && s.event?.step === 'guessed')), () => { tap('goon'); }],
  ['the market', () => weigh(reach(laden)), () => { tap('sell'); }],
  ['the market, with nothing sold', () => weigh(reach(laden)), () => { tap('keep'); }],
  ['the lifeline', () => at(reach((s) => s.phase === 'lifeline')), () => { tap('way-share'); wait(); tap('way-share'); }],
  ['the win', () => at(reach((s) => s.phase === 'won')), () => { tap('stay'); }],
  ['the end', () => at(ended({})), () => { tap('ground'); }],
  ['what the ground knew', async () => { await at(ended({})); tap('ground'); }, () => { tap('leave'); }],
  ['the letter', async () => { await fresh(); tap('start'); }, () => { tap('letter'); }],
  ['the first truffle', async () => { const { game } = await at(reach(laden)); act(() => { game.firstEver = true; game.seeFresh(); }); }, () => { tap('first'); }],
  ['the ledger', async () => { await at(newGame(5)); tap('cash'); }, () => { button('Close'); }],
  ['the Almanac', async () => { await at(newGame(5)); button('Almanac'); }, () => { button('Close'); }],
  ['the settings', async () => { await fresh(); button('Settings'); }, () => { button('Done'); }],
  ['the lift', async () => { lifting = (await at({ ...newGame(5), dog: newDog() })).game; button('Kennel'); tap('train'); show({ up: 0, nicks: 0, calm: 0, dug: false }); }, () => { show(null); }],
  ['the basket', async () => { const { game } = await at({ ...newGame(5), dog: newDog() }); button('Kennel'); tap('train'); act(() => { (game.outing as Outing).hunt.over = true; game.seeFresh(); }); }, () => { tap('done'); }],
  ['a morning that is left to the dog', async () => { const { game } = await at({ ...newGame(5), dog: newDog() }); button('Kennel'); tap('train'); await vi.waitFor(() => { expect((game.outing as Outing).ready).toBe(true); }); }, () => { tap('skip'); }],
  ['picking blocks, when the job is done', async () => { await at(newGame(5)); tap('job-lime'); tap('all'); }, () => { tap('do'); }],
  ['picking blocks, when it is put away', async () => { await at(newGame(5)); tap('job-lime'); }, () => { button('Back'); }],
  ['the title', async () => { render(<App game={new Game(store({ run: newGame(5) }))} />); await screen.findByTestId('continue'); }, () => { tap('continue'); }],
  ['the lost picture', async () => { await at(newGame(5)); lost(true); }, () => { lost(false); }],
];
it.each(CLOSES)('takes no second tap when it closes: %s', async (_, open, close) => {
  await open(); wait();
  const board = screen.getByTestId('board'), click = (): boolean => fireEvent.click(board);
  expect(click(), 'before').toBe(true);
  close();
  expect(click(), 'at once').toBe(false);
  clock += 499;
  expect(click(), 'just before the half second').toBe(false);
  if (screen.queryByRole('dialog') === null) expect(document.querySelector('[inert]'), 'nothing is made inert for it').toBeNull();
  clock += 1;
  expect(click(), 'after it').toBe(true);
});
it('names the rows that the title does not count', async () => {
  const run = reach((s) => laden(s) && s.season > 26);
  Object.assign(run, { signed: 0, crop: { black: 0.4, small: 0, over: 0, unripe: 0.2, rival: 0.2, quality: 1, way: 'hire' } satisfies Crop });
  await weigh(run);
  const sheet = screen.getByRole('dialog', { name: 'Market' });
  for (const name of ['Unripe, not counted above', 'The wrong truffle, not counted above']) expect(within(sheet).getByRole('rowheader', { name })).toBeInTheDocument();
});

it('lets the one in the box by the road have another name, and goes back to the same one', async () => {
  const { state } = await at(roadside()); tap('card-1'); wait(); tap('who-cavalier'); tap('rename'); wait(); fireEvent.change(screen.getByTestId('called'), { target: { value: 'Countess' } }); tap('named'); wait();
  expect(screen.getByTestId('puppy')).toHaveTextContent('Bring Countess home$800'); tap('puppy'); expect([state.dog?.name, state.dog?.called]).toEqual(['cavalier', 'Countess']);
});
