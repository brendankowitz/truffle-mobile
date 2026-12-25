/** Every sheet that wants an answer, and what the answer does. */
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import { saleOf } from '@game/money';
import type { Cause } from '@game/replay';
import type { Block, GameState, Note } from '@game/state';
import { apply } from '@game/step';
import { CARD_WORDS } from '../../story/cards';
import type { CardId } from '@game/cards';
import { CAUSES, ENDINGS, SKY_WORDS, TALES } from '../../story/endings';
import { EVENT_WORDS, LABEL_WORDS } from '../../story/events';
import { App } from '../App';
import { reach, store, stubMedia, type Kept } from '../drive.testkit';
import { Game } from '../Game';
import { Sheets } from './Sheets';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { vi.restoreAllMocks(); });

const tap = (testid: string): void => { fireEvent.click(screen.getByTestId(testid)); };
const heading = (): string => screen.getByRole('heading', { level: 2 }).textContent;
async function at(run: GameState): Promise<{ game: Game; state: GameState; kept: Kept }> {
  const kept = store({ run }), game = new Game(kept);
  render(<App game={game} />);
  fireEvent.click(await screen.findByTestId('continue'));
  return { game, state: game.state as GameState, kept };
}

it('hands over the letter on the first day', async () => {
  const game = new Game(store());
  render(<App game={game} />);
  fireEvent.click(await screen.findByTestId('start'));
  expect(heading()).toBe('Trufflewick is yours');
  tap('letter');
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('stops to look at the first truffle there ever was', async () => {
  // One where raking now brings up the first ripe one.
  const run = reach((s) => {
    if (s.phase !== 'work' || s.firstTruffle !== null) return false;
    const after = structuredClone(s);
    apply(after, { type: 'harvest', way: 'rake', start: 5 });
    return after.firstTruffle !== null;
  });
  await at(run);
  fireEvent.click(screen.getByRole('button', { name: 'Kennel' }));
  tap('way-rake'); tap('block-5'); tap('setout');
  expect(heading()).toBe('The first one');
  tap('first');
  expect(screen.getByRole('dialog', { name: 'Market' })).toBeInTheDocument();
});
it.each(['pigs', 'wrong', 'cabbage'] as const)('tells of %s, hears the answer, and asks what was true', async (id) => {
  const { state } = await at(reach((s) => s.phase === 'event' && s.event?.id === id && s.event.step === 'ask'));
  const words = EVENT_WORDS[id];
  expect(heading()).toBe(words.title);
  tap('choice-2');
  expect(screen.getByText(words.outcomes[state.event?.outcome ?? ''] ?? 'no such outcome')).toBeInTheDocument();
  tap('guess-true');
  expect(state.event?.step).toBe('guessed');
  expect(screen.getByText(words.truth)).toBeInTheDocument();
  // Only the pigs happened as told, so 'true' is right for them and wrong for the others.
  expect(screen.getByRole('dialog')).toHaveTextContent(id === 'pigs' ? 'You had it right.' : 'Not what you guessed.');
  expect(Object.values(LABEL_WORDS)).toContain(screen.getByRole('heading', { level: 3 }).textContent);
  tap('goon');
  expect(state.event).toBeNull();
});
it('greys out an answer that cannot be paid for', async () => {
  const run = reach((s) => s.phase === 'event' && s.event?.id === 'pigs' && s.event.step === 'ask');
  Object.assign(run, { labour: 0, cash: 0, fence: false });
  await at(run);
  expect([0, 1, 2].map((i) => screen.getByTestId(`choice-${i}`).hasAttribute('disabled'))).toEqual([true, true, false]);
});
it('weighs the crop and sells it', async () => {
  const { state } = await at(reach((s) => s.phase === 'market' && s.season > 26));
  const cash = state.cash;
  expect(screen.getByRole('dialog', { name: 'Market' })).toHaveTextContent('Sold for');
  tap('sell');
  expect([state.crop, state.phase === 'market']).toEqual([null, false]);
  expect(state.cash).toBeGreaterThan(cash);
});
it('adds the money rows up to what the sale books', async () => {
  const run = reach((s) => s.phase === 'market' && s.season > 26 && (s.crop?.black ?? 0) > 1);
  Object.assign(run, { signed: (run.crop?.black ?? 0) + 1 });
  const { state } = await at(run), sheet = screen.getByRole('dialog', { name: 'Market' }), sale = saleOf(state), cash = state.cash;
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
  const run = reach((s) => s.phase === 'market' && s.season > 26);
  Object.assign(run, { signed: 0, crop: { ...run.crop, black: 0, over: 0, unripe: 0, rival: 0 } });
  await at(run);
  expect(screen.getByRole('dialog', { name: 'Market' }).querySelector('tr')).not.toBeNull();
  expect(screen.queryByRole('rowheader', { name: 'Washing, grading, freight' })).toBeNull();
});
it('sums up the evening and deals the cards', async () => {
  const { game, state } = await at(reach((s) => s.phase === 'evening' && s.tale.length > 0 && s.cards.length === 2)), sent = vi.spyOn(game, 'do');
  const { season, sky, tale, cards } = structuredClone(state);
  expect(heading()).toBe(SKY_WORDS[(['spring', 'summer', 'autumn', 'winter'] as const)[season % 4] ?? 'spring'][sky]);
  for (const id of tale) expect(screen.getByText(TALES[id] ?? 'no such tale')).toBeInTheDocument();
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
  expect(state.lifeline).toBeNull();
  clock += 300;
  tap('way-caravan');
  expect([state.lifeline, state.owed, state.phase === 'lifeline']).toEqual(['caravan', 9000, false]);
});
it('lets the winner stay', async () => {
  const { state } = await at(reach((s) => s.phase === 'won'));
  expect(heading()).toBe(ENDINGS.won.title);
  tap('stay');
  expect(state.phase).toBe('work');
});

const lastEvening = (change: Partial<GameState>): GameState => Object.assign(reach((s) => s.phase === 'evening' && s.season % 4 === 3 && s.season > 26), { won: false }, change);
const ENDS: readonly (readonly ['won' | 'short' | 'fallow', () => GameState, string])[] = [
  ['won', () => reach((s) => s.phase === 'won'), 'finish'],
  ['short', () => reach((s) => s.phase === 'evening' && s.season === 43 && !s.won), 'card-0'],
  ['fallow', () => lastEvening({ cash: -90_000, strikes: 1, lifeline: 'coop' }), 'card-0'],
];
it.each(ENDS)('ends the run %s, tells what the ground knew, and keeps the notebook line', async (ending, run, last) => {
  const { game, state, kept } = await at(run());
  tap(last);
  expect(state.ending).toBe(ending);
  expect(kept.profile().wins).toBe(ending === 'won' ? 1 : 0);
  expect(heading()).toBe(ENDINGS[ending].title);
  expect(screen.getByRole('dialog')).toHaveTextContent(ENDINGS[ending].told);
  tap('ground');
  expect(heading()).toBe('What the ground knew');
  fireEvent.change(screen.getByRole('textbox'), { target: { value: `after ${ending}` } });
  tap('leave');
  expect([game.screen, kept.profile().note, kept.profile().run]).toEqual(['title', `after ${ending}`, null]);
});

/** One planted block in good order, and then the one thing wrong with it. */
function ended(change: Partial<Block>, late = 0): GameState {
  const state = Object.assign(newGame(5), { phase: 'over', ending: 'short', season: 43, late } satisfies Partial<GameState>);
  Object.assign(state.blocks[0] as Block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.8, roots: 80, rival: 0, mating: 50, thirsty: false, hurt: 0 } satisfies Partial<Block>, change);
  return state;
}
const replay = (state: GameState): HTMLElement => { render(<Sheets game={new Game(store())} state={state} />); tap('ground'); return screen.getByRole('dialog'); };
const note = (kind: Note['kind'], value: number): Note => ({ at: 5, kind, value });
const WHY: readonly (readonly [Cause, () => GameState])[] = [
  ['sour', () => ended({ ph: 6.2, notes: [note('sour', 6.2)] })], ['thin', () => ended({ roots: 10 })], ['rival', () => ended({ rival: 70 })], ['mating', () => ended({ mating: 95 })], ['dry', () => ended({ thirsty: true })], ['hurt', () => ended({ hurt: 0.7 })],
  ['late', () => ended({ planted: 23 }, 2)], ['young', () => ended({ planted: 39 })], ['fine', () => ended({})],
];
it.each(WHY)('says why the worst block was %s', (cause, state) => {
  const sheet = replay(state());
  expect(sheet).toHaveTextContent(CAUSES[cause].was);
  expect(sheet).toHaveTextContent(CAUSES[cause].could);
});
it('has nothing to say where nothing was planted', () => { expect(replay(Object.assign(newGame(5), { phase: 'over', ending: 'fallow' }))).toHaveTextContent('Nothing was ever planted here'); });
it('puts every kind of note into words', () => {
  const kinds: readonly Note['kind'][] = ['planted', 'sour', 'dry', 'rival', 'thin', 'raked', 'pigs', 'brule', 'mating'];
  replay(ended({ notes: kinds.map((kind) => note(kind, 40)) }));
  const lines = screen.getAllByRole('listitem').map((line) => line.textContent);
  expect(lines).toHaveLength(kinds.length);
  for (const line of lines) expect(line).toMatch(/^Summer, year 1[A-Z]/);
});
