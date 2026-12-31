/** The title, the four panels, the settings and the Almanac, worked by their buttons. */
import { readFileSync } from 'node:fs';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newDog } from '@game/cards';
import { findRate } from '@game/dog';
import type { Hunt } from '@game/hunt';
import { COMPANION_NAMES, COMPANIONS, PLACES, lastSeasonOf, yearOf, NAME_MOST, nameFor } from '@game/content';
import { newGame } from '@game/newGame';
import type { Block, Crop, GameState } from '@game/state';
import { apply, fits, hasFruit, HUNT_LABOUR, type Command } from '@game/step';
import { huntsOf, storiesOpen } from '@game/stories';
import { KEY, newProfile, openRun } from '@progress/profile';
import { nameOf } from '@render/layout';
import { PAGE_IDS, PAGES } from '../../story/almanac';
import { KIND_NAMES, natureOf, sortOf } from '../../story/companions';
import { adviceFor } from '../advice';
import { App } from '../App';
import { reach, StageStub, store, stubMedia, tapMade, type Kept, type Laid } from '../drive.testkit';
import { Game, type Outing } from '../Game';
import { huntWhen, laden, searchedWords } from '../words';
import { offline } from '../offline';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { vi.restoreAllMocks(); });

const click = (name: string | RegExp, role = 'button'): void => { fireEvent.click(screen.getByRole(role, { name })); };
const tap = (testid: string): void => { fireEvent.click(screen.getByTestId(testid)); };
/** For half a second after a sheet has opened, closed or changed, no tap gets through. */
const wait = (): void => { clock += 500; };
async function title(profile: Laid = {}): Promise<{ game: Game; kept: Kept }> {
  const kept = store(profile), game = new Game(kept);
  render(<App game={game} />);
  await screen.findByTestId('start');
  return { game, kept };
}
/** Gone on with the given orchard, at the named tab. */
async function at(run: GameState, tab?: 'Farm' | 'Kennel' | 'Bank'): Promise<{ game: Game; state: GameState }> {
  const { game } = await title({ run });
  tap('continue'); wait();
  if (tab !== undefined) click(new RegExp(`^${tab}(,|$)`));
  return { game, state: game.state as GameState };
}
const orchard = (change: Partial<GameState>): GameState => Object.assign(newGame(5), change);

it.each([[7.4, true], [7.5, false], [8.3, false], [8.4, true]])('shows a tested pH of %f in red, %s, as it does all that costs a harvest', async (value, red) => {
  const run = orchard({ season: 1 });
  Object.assign(run.blocks[5] ?? {}, { known: { ...run.blocks[5]?.known, ph: { value, at: 1, added: 0 } } });
  await at(run);
  tap('block-5');
  expect(screen.getByText(value.toFixed(1), { selector: 'dd' }).classList.contains('red')).toBe(red);
});
it.each([
  ['not tested', { ph: 7.9, known: null }, 'pH not tested. Good is 7.5 to 8.3.'],
  ['tested, with a top-up to come', { ph: 6.1, known: [7.4, 0] }, 'pH 7.4. Good is 7.5 to 8.3. More lime now would make it about 7.7.'],
  ['close to the most', { ph: 6.1, known: [8.5, 0] }, 'pH 8.5. Good is 7.5 to 8.3. More lime now would make it about 8.6.'],
  ['at the most', { ph: 6.1, known: [8.6, 0] }, 'pH 8.6. Good is 7.5 to 8.3.'],
  ['tested a season ago, on limed ground', { ph: 6.1, known: [7.2, 0], at: 5 }, 'pH 7.2. Good is 7.5 to 8.3. More lime now would make it about 7.4.'],
  ['near the most, in the fourth year', { ph: 6.1, known: [7.8, 0.3], at: 10, season: 15 }, 'pH about 8.0. Good is 7.5 to 8.3. More lime now would make it about 8.4.'],
  ['bare, where nothing holds the lime back', { ph: 6.1, known: [8.5, 0], tree: null, stock: null, planted: null }, 'pH 8.5. Good is 7.5 to 8.3. More lime now would make it about 9.1.'],
  ['limed since the test', { ph: 6.1, known: [7, 0.3], limed: true, topped: 1 }, 'pH about 7.3. Good is 7.5 to 8.3.'],
] as const)('says on a block what lime has done and could do, and only what the player knows: %s', async (_, { ph, known, ...given }, says) => {
  const { at: tested, season, ...more } = { at: 6, season: 6, ...given }, run = reach((s) => s.phase === 'work' && s.season === season && s.blocks[5]?.tree !== null), block = run.blocks[5];
  if (block !== undefined) Object.assign(block, { topped: 0, limed: false, doses: 1, ph, ...more, known: { ...block.known, ph: known === null ? null : { value: known[0], at: tested, added: known[1] } } });
  const { game } = await at(run), before = JSON.stringify(game.state);
  click('Ground');
  tap('block-5');
  expect(JSON.stringify(game.state), 'looking changes nothing').toBe(before);
  expect(screen.getByRole('img', { name: /^pH/ })).toHaveAccessibleName(says);
  expect(screen.queryByTestId('limed')?.textContent).toBe('limed' in more ? ' Limed this season. Lime on top sinks in slowly, so once a season.' : undefined);
});
it.each([['Next season', 2, 1], ['In spring', 3, 1], ['All done', 2, 3]] as const)('says on the tile of lime when more can go on: %s', async (says, season, doses) => {
  const run = orchard({ season });
  for (const block of run.blocks) Object.assign(block, { tree: null, stock: null, planted: null, limed: true, doses });
  await at(run);
  if (screen.queryByTestId('job-lime') === null) click('Ground');
  expect(screen.getByTestId('job-lime')).toHaveTextContent(`Lime${says}`);
  expect(screen.getByTestId('job-lime')).toBeDisabled();
});
it('promises no spring on the tiles of lime in the last winter', async () => {
  const run = reach((s) => s.phase === 'work' && s.season === 43);
  for (const block of run.blocks) Object.assign(block, block.id === 5 ? { ...newGame(1).blocks[5], limed: true, doses: 1 } : { limed: true, topped: Math.max(1, block.topped) });
  await at(run);
  click('Ground');
  for (const id of ['job-lime', 'job-top']) expect(screen.getByTestId(id)).toHaveTextContent('All done');
});
it('opens a first orchard with one tap', async () => {
  const { game } = await title();
  expect(screen.queryByTestId('continue')).toBeNull();
  click('Open the gate');
  expect(game.screen).toBe('play');
});
it('asks twice before leaving an orchard for a new one, and goes on with the old one', async () => {
  const { game } = await title({ run: orchard({ cash: 1234 }), orchards: 1 });
  expect(screen.getByTestId('continue')).toHaveTextContent('Spring, prep year');
  tap('start');
  expect(screen.getByTestId('start')).toHaveTextContent(/^Leave the old one\?It cannot be brought back$/);
  clock += 499;
  tap('start');
  expect(game.screen).toBe('title');
  clock += 1;
  tap('start');
  expect([game.screen, game.state?.cash]).toEqual(['play', 70_000]);
});
it.each([
  ['a tap made too early and handled late', 490, 490, 600, 'title'], ['a finger that came down too early', 490, 560, 600, 'title'],
  ['a tap made in time and handled late', 500, 500, 600, 'play'], ['a page clock that does not agree', -900, -900, 1500, 'play'],
] as const)('goes by when the answer was given, and not by when it was handled: %s', async (_, down, up, handled, then) => {
  const { game } = await title({ run: orchard({ cash: 1234 }), orchards: 1 }), asked = clock;
  tap('start');
  clock += handled; tapMade(screen.getByTestId('start'), asked + down, asked + up);
  expect(game.screen).toBe(then);
});
it('goes on where it was', async () => {
  const { state } = await at(orchard({ cash: 1234 }));
  expect(state.cash).toBe(1234);
  expect(screen.getByTestId('cash')).toHaveTextContent('$1,234');
});

it('does not say that the goal is reached a few grams before it is', async () => {
  const { state } = await at(reach((s) => s.phase === 'work' && s.bestKg >= 19.5 && s.bestKg < PLACES.gisborne.goal.kg, 2000)), aim = (): string => document.querySelector('.aim')?.textContent ?? '';
  expect(aim()).toContain(`Best winter ${Math.floor(state.bestKg * 10) / 10} of 20 kg`);
});
it.each([[0, '0'], [19.96, '99'], [20, '100'], [25, '100']])('fills the meter of the goal only with the last gram, and never says more than full: %s kg', async (bestKg, says) => {
  await at(orchard({ bestKg }));
  expect(screen.getByRole('meter', { name: 'Best winter' })).toHaveAttribute('aria-valuenow', says);
});
it('says what to do about a save from a newer version, and does not offer to clear it', async () => {
  const { game, kept } = await title({ run: orchard({}), orchards: 1 });
  click('Settings'); wait();
  expect(screen.getByRole('button', { name: 'Clear the save' })).toBeInTheDocument();
  click('Done'); wait();
  kept.text = JSON.stringify({ version: newProfile().version + 1 });
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); });
  expect(screen.queryByTestId('continue')).toBeNull();
  expect(screen.getByText(/newer version/)).toHaveTextContent('This save is from a newer version. Close this window and open the game again. Until then nothing you play here is saved, and nothing is written over it.');
  vi.stubGlobal('Capacitor', {});
  act(() => { game.open('settings'); }); act(() => { game.back(); });
  expect(screen.getByText(/newer version/)).toHaveTextContent('This save is from a newer version. Update the app and open the game again.');
  Reflect.deleteProperty(window, 'Capacitor'); wait();
  click('Settings'); wait();
  expect(screen.queryByRole('button', { name: 'Clear the save' })).toBeNull();
  expect([game.kept, kept.text]).toEqual([false, JSON.stringify({ version: newProfile().version + 1 })]);
});
it('gives the land the same room while somebody has made the page larger, when an iPhone says that its window is smaller', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return { top: this.closest('.dock') !== null ? 600 : 0, bottom: this.matches('.head') ? 90 : 844 } as DOMRect; });
  vi.stubGlobal('innerHeight', 400);
  await at(orchard({}));
  expect(StageStub.last.room).toHaveBeenLastCalledWith(90, 244, true, 0);
  vi.unstubAllGlobals();
});
it('borrows, repays a part and clears the loan at the bank', async () => {
  const { state } = await at(orchard({ cash: 45_000, loan: 20_000 }), 'Bank');
  tap('borrow');
  expect([state.loan, state.cash]).toEqual([22_000, 47_000]);
  click('Repay $2,000');
  click('Repay $10,000'); wait();
  expect([state.loan, state.cash]).toEqual([10_000, 35_000]);
  expect(screen.getByTestId('repay')).toHaveTextContent('Clear the loan');
  tap('repay');
  expect([state.loan, state.cash]).toEqual([0, 25_000]);
  expect(screen.queryByTestId('repay')).toBeNull();
});
it('repays what there is when it is not enough, and buys back the caravan', async () => {
  const { state } = await at(orchard({ cash: 10_000, owed: 9_000 }), 'Bank');
  click(/Buy back the caravan/); wait();
  expect([state.owed, state.cash]).toEqual([0, 1000]);
  expect(screen.getByTestId('repay')).toHaveTextContent('Repay all you have');
  tap('repay');
  expect([state.loan, state.cash]).toEqual([29_000, 0]);
  expect(screen.getByTestId('repay')).toBeDisabled();
});
it('takes a promise to the restaurants in autumn', async () => {
  const { state } = await at(reach((s) => s.phase === 'work' && s.season === 22 && s.signed === 0), 'Bank');
  const promise = screen.getByRole('radiogroup', { name: 'Kilograms to promise' });
  fireEvent.click(within(promise).getByRole('radio', { name: '10' }));
  expect(state.signed).toBe(10);
  expect(within(promise).getByRole('radio', { name: '10' })).toBeChecked();
  fireEvent.click(within(promise).getByRole('radio', { name: 'None' }));
  expect(state.signed).toBe(0);
});

it.each<readonly [string, Partial<GameState>, number]>([['money', { cash: 200 }, 3], ['labour', { labour: 1 }, 5], ['nothing', {}, 20]])('calls the button None once everything is marked that it would mark, with %s in short supply', async (_, change, most) => {
  const { game } = await at(orchard(change)), all = (): HTMLElement => screen.getByTestId('all'), marked = (): number => game.held?.blocks.length ?? NaN;
  tap('job-lime');
  expect(all()).toHaveTextContent(/^All$/);
  tap('block-7');
  expect([marked(), all().textContent]).toEqual([1, 'All']);
  tap('all');
  expect([marked(), all().textContent]).toEqual([most, 'None']);
  tap('all');
  expect([marked(), all().textContent]).toEqual([0, 'All']);
});
it('goes on calling the button All when nothing can be paid for', async () => {
  const { game } = await at(orchard({ cash: 10 }));
  tap('job-lime');
  for (let i = 0; i < 2; i += 1) { expect([game.held?.blocks, screen.getByTestId('all').textContent]).toEqual([[], 'All']); tap('all'); }
});
it('leans the label of a block by the width of the page, and not of the part that somebody has made larger', async () => {
  const wide = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(400);
  vi.stubGlobal('innerWidth', 200);
  await at(orchard({}));
  StageStub.last.spotOf.mockReturnValue({ x: 100, y: 300, up: 20, under: false } as unknown as null);
  act(() => { screen.getByTestId('block-3').focus(); });
  expect((document.querySelector('.tag') as HTMLElement).style.transform).toContain('translate(-25%');
  wide.mockRestore(); vi.unstubAllGlobals();
});
describe('fingers on the land', () => {
  const on = (id: number | null): void => { StageStub.last.blockAt.mockReturnValue(id); };
  const first = { pointerId: 1, isPrimary: true }, second = { pointerId: 2, isPrimary: false };
  const land = (): HTMLElement => Object.assign(screen.getByTestId('board'), { setPointerCapture: vi.fn() });
  const marked = (): (string | undefined)[] => screen.getAllByTestId(/^block-/).filter((one) => one.getAttribute('aria-pressed') === 'true').map((one) => one.dataset['testid']);
  it.each([['is taken away by the browser', (board: HTMLElement) => fireEvent.pointerCancel(board, first)], ['is taken away along with a second', (board: HTMLElement) => fireEvent.pointerCancel(board, second)], ['is joined by a second', (board: HTMLElement) => fireEvent.pointerDown(board, second)]])('undo what the first did when it %s, and it does nothing more', async (_, ends) => {
    await at(orchard({}));
    const board = land();
    on(3); fireEvent.pointerDown(board, first);
    expect(marked()).toEqual(['block-3']);
    ends(board);
    expect(marked()).toEqual([]);
    tap('job-lime');
    fireEvent.pointerDown(board, first); on(4); fireEvent.pointerMove(board, first);
    expect(marked()).toEqual(['block-3', 'block-4']);
    ends(board);
    expect(marked()).toEqual([]);
    on(5); fireEvent.pointerMove(board, first);
    expect(marked()).toEqual([]);
  });
  it('go on leading the dog when a second one comes down', async () => {
    const { game } = await at(orchard({ dog: { ...newDog(), schooling: 4 } }), 'Kennel');
    tap('train');
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    const board = land(), frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
    StageStub.last.toField.mockReturnValue({ x: 1, y: 2 } as unknown as null);
    fireEvent.pointerDown(board, first); fireEvent.pointerDown(board, second);
    act(() => { frame(0); });
    expect(StageStub.last.drawHunt.mock.lastCall?.[1]).toEqual({ x: 1, y: 2 });
  });
  it.each([['lifted', fireEvent.pointerUp], ['taken away', fireEvent.pointerCancel]])('go on leading and pulling when a second one is %s, until the first one is', async (_, ends) => {
    const { game } = await at(orchard({ dog: { ...newDog(), schooling: 4 } }), 'Kennel');
    tap('train');
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    const board = land(), frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, led = (): unknown => { act(() => { frame(0); }); return StageStub.last.drawHunt.mock.lastCall?.[1]; };
    StageStub.last.toField.mockReturnValue({ x: 1, y: 2 } as unknown as null);
    fireEvent.pointerDown(board, first); fireEvent.pointerDown(board, second); ends(board, second);
    expect(led()).toEqual({ x: 1, y: 2 });
    ends(board, first);
    expect(led()).toBeNull();
    act(() => { (game.outing as Outing).hunt.lift = { up: 0, nicks: 0, calm: 0, dug: false }; game.seeFresh(); });
    const hole = Object.assign(screen.getByTestId('lift'), { setPointerCapture: vi.fn() }), pull = vi.spyOn(game, 'pull'), drop = vi.spyOn(game, 'dropPull');
    fireEvent.pointerDown(hole, { ...first, clientY: 400 }); fireEvent.pointerDown(hole, { ...second, clientY: 300 }); ends(hole, second);
    fireEvent.pointerMove(hole, { ...first, clientY: 370 });
    expect([pull.mock.lastCall?.[0], drop.mock.calls.length]).toEqual([0.1, 0]);
    pull.mockClear(); ends(hole, first);
    fireEvent.pointerMove(hole, { ...first, clientY: 340 });
    expect(pull).not.toHaveBeenCalled();
  });
});
it('buys and earns on the farm, and offers tours only after the first truffle', async () => {
  const { state } = await at(orchard({}), 'Farm');
  expect(screen.getByTestId('tour')).toBeDisabled();
  tap('fence'); tap('water'); tap('work'); tap('work');
  expect([state.fence, state.irrigation, state.worked, state.labour]).toEqual([true, true, 2, 1]);
  for (const id of ['fence', 'water', 'work']) expect(screen.getByTestId(id)).toBeDisabled();
});
it('gives a tour once there has been a truffle', async () => {
  const { state } = await at(orchard({ firstTruffle: 3 }), 'Farm');
  tap('tour');
  expect([state.tours, state.cash]).toEqual([1, 70_164]);
});

it.each(COMPANIONS)('lets the %s be looked at for nothing, and brings it home for its price', async (who) => {
  const { game, state } = await at(orchard({}), 'Kennel'), before = structuredClone(state), said = vi.spyOn(game, 'sound');
  tap(`who-${who}`);
  expect(state).toEqual(before);
  expect(screen.getByRole('radio', { checked: true })).toBe(screen.getByTestId(`who-${who}`));
  expect(screen.getByTestId('puppy')).toHaveTextContent(`Bring ${COMPANION_NAMES[who]} home$2,500`);
  tap('puppy'); wait();
  expect([state.dog?.name, state.cash]).toEqual([who, 67_500]);
  expect(said).toHaveBeenLastCalledWith(who === 'piglet' ? 'oink' : 'bark');
  expect(screen.getByText(COMPANION_NAMES[who]).tagName).toBe('B');
  expect(document.querySelector('.kennel > img')).toHaveAttribute('src', expect.stringContaining(`kennel-${who}`));
});
it('chooses by the arrow keys, round and round, with one stop for Tab, and says of each who it is and what it is like', async () => {
  const { game } = await at(orchard({}), 'Kennel'), chosen = (): string | null => screen.getByRole('radio', { checked: true }).getAttribute('data-testid'), key = (name: string, more: object = {}): boolean => fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...more });
  expect(within(screen.getByRole('radiogroup', { name: 'Who comes home' })).getAllByRole('radio').map((one) => one.getAttribute('aria-label'))).toEqual(COMPANIONS.map((who) => `${COMPANION_NAMES[who]}, ${KIND_NAMES[who]}. ${natureOf(who, false)}`));
  expect(chosen()).toBe('who-mudge');
  screen.getByTestId('who-mudge').focus();
  const met = ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp'].map((name) => { expect(key(name)).toBe(false); expect(document.activeElement).toBe(screen.getByRole('radio', { checked: true })); expect(screen.getAllByRole('radio').filter((one) => one.tabIndex === 0)).toEqual([document.activeElement]); return chosen()?.slice(4); });
  expect(met).toEqual(['dachshund', 'cavalier', 'beagle', 'piglet', 'mudge', 'piglet', 'beagle']);
  // Alt and an arrow is the way back in a browser.
  expect([key('ArrowLeft', { altKey: true }), chosen()]).toEqual([true, 'who-beagle']);
  act(() => { game.set({ patient: true }); });
  for (const one of screen.getAllByRole('radio')) expect(one.getAttribute('aria-label')).not.toMatch(/wait/i);
});
it('lets somebody who cannot pay look, and no more', async () => {
  const { state } = await at(orchard({ cash: 2_499 }), 'Kennel');
  tap('who-piglet');
  expect(screen.getByTestId('puppy')).toHaveTextContent('Bring Piglet home');
  expect(screen.getByTestId('puppy')).toBeDisabled();
  tap('puppy');
  expect(state.dog).toBeNull();
});
it.each(COMPANIONS)('asks in winter whether the %s goes looking, by its name and picture', async (who) => {
  await at(Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0), { dog: newDog(who) }), 'Kennel');
  const way = screen.getByTestId('way-mudge');
  expect(way).toHaveTextContent(new RegExp(`^${COMPANION_NAMES[who]}Imprint`));
  expect(way.querySelector('img')).toHaveAttribute('src', expect.stringContaining(`kennel-${who}`));
});
it.each([...COMPANIONS, undefined])('says on the title that the %s comes along', async (who) => {
  await title({ carry: { cash: 100, reputation: 1, mudge: true, ...(who === undefined ? {} : { who }) } });
  expect(screen.getByTestId('start')).toHaveTextContent(`You bring some savings, ${COMPANION_NAMES[who ?? 'mudge']} and a good name`);
});
it('leaves a comma alone that is part of a name', async () => {
  await title({ carry: { cash: 0, reputation: 0, mudge: true, called: 'Hi, Bob' } }); expect(screen.getByTestId('start')).toHaveTextContent(/You bring Hi, Bob$/); cleanup();
  await title({ carry: { cash: 100, reputation: 0, mudge: true, called: 'Hi, Bob' } }); expect(screen.getByTestId('start')).toHaveTextContent(/You bring some savings and Hi, Bob$/);
});
it.each(COMPANIONS.flatMap((who) => [[who, false], [who, true]] as const))('speaks on a morning of the %s, with patient animals %s', async (who, patient) => {
  const { game } = await at(orchard({ dog: { ...newDog(who), schooling: 4 } }), 'Kennel'), The = COMPANION_NAMES[who], the = The, kind = sortOf(who);
  game.set({ patient });
  tap('train');
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing, show = (change: Partial<Hunt>): string | null => { Object.assign(hunt, change); act(() => { game.seeFresh(); }); return screen.getByRole('status').textContent; };
  expect(show({})).toBe(`Lead ${the} with your finger. Watch how fast the ${kind} goes.`);
  expect(screen.getByTestId('skip')).toHaveTextContent(`Leave it to ${the}`);
  expect(show({ dog: { ...hunt.dog, mood: 'sniff' } })).toBe(`${The} slows down. Nose to the ground.`);
  expect(show({ dog: { ...hunt.dog, mood: 'sit' } })).toBe(`${The} sits down on the spot.${['dachshund', 'beagle', 'piglet'].includes(who) && !patient ? ' It will not wait long.' : ''}`);
  expect(screen.getByTestId('praise')).toHaveTextContent(`Good ${kind}`);
  show({ lift: { up: 0, nicks: 1, calm: 0, dug: true } });
  expect(screen.getByTestId('lift')).toHaveTextContent(`${The} could not wait, and has dug.`);
  show({ lift: null, over: true });
  expect(screen.getByRole('dialog', { name: 'The basket' })).toHaveTextContent(new RegExp(`None of \\d targets?\\. The ${kind} enjoyed it anyway\\.`));
});
it('says of the hired dog that it sits, and no more', async () => {
  const { game } = await at(Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.cash > 2_000), { dog: newDog('piglet') }), 'Kennel');
  tap('way-hire'); tap('block-5'); tap('setout');
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing;
  hunt.dog.mood = 'sit'; act(() => { game.seeFresh(); });
  expect(screen.getByRole('status').textContent).toBe('Biscotti sits down on the spot.');
});
it('brings Mudge home, plays, and gives a quick lesson', async () => {
  const { state } = await at(orchard({}), 'Kennel');
  tap('puppy'); wait();
  expect(state.dog).not.toBeNull();
  tap('play'); tap('quick');
  expect([state.dog?.played, state.dog?.lessons, state.labour]).toEqual([true, 1, 3]);
  expect(screen.getByTestId('play')).toBeDisabled();
});
it.each([
  // Trust counts as well as schooling, and only play brings it.
  ['lessons and no play', 5, 0, 'Finds most'], ['three lessons', 3, 0, 'Misses some'], ['lessons and play', 5, 6, 'Finds nearly all'],
] as const)('says how much Mudge finds by what the rules make of it: %s', async (_, lessons, plays, says) => {
  const state = orchard({ dog: newDog() });
  const next = (command: Command): void => { state.labour = 5; if (state.dog !== null) { state.dog.lessons = 0; state.dog.played = false; } apply(state, command); };
  for (let i = 0; i < lessons; i += 1) next({ type: 'train', well: 1 });
  for (let i = 0; i < plays; i += 1) next({ type: 'work', what: 'play' });
  const { state: now } = await at(Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0), { dog: state.dog }), 'Kennel'), rate = findRate(now, 'mudge');
  expect(screen.getByTestId('way-mudge')).toHaveTextContent(says);
  expect(rate >= 0.9 ? 'Finds nearly all' : rate >= findRate(now, 'hire') ? 'Finds most' : 'Misses some').toBe(says);
});
it('does not praise a schooled dog that finds less than the hired one', async () => {
  const { state } = await at(Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0), { dog: { ...newDog(), schooling: 3.7 } }), 'Kennel');
  expect(findRate(state, 'mudge')).toBeLessThan(findRate(state, 'hire'));
  expect(screen.getByTestId('way-mudge')).toHaveTextContent('Misses some');
});
it('takes Mudge training', async () => {
  const { game } = await at(orchard({ dog: newDog() }), 'Kennel');
  tap('train');
  expect(game.outing?.lesson).toBe(true);
  expect(screen.getByTestId('home')).toBeInTheDocument();
});
it('hands the focus to Back when blocks are to be picked, and to the tile again afterwards', async () => {
  const { game } = await at(orchard({}));
  const back = (): HTMLElement => screen.getByRole('button', { name: 'Back' });
  tap('job-lime');
  expect(back()).toHaveFocus();
  fireEvent.click(back()); wait();
  expect(screen.getByTestId('job-lime')).toHaveFocus();
  tap('job-lime'); tap('block-3'); tap('do'); wait();
  expect(screen.getByTestId('job-lime')).toHaveFocus();
  tap('job-lime'); act(() => { screen.getByTestId('block-3').focus(); });
  fireEvent.keyDown(screen.getByTestId('block-3'), { key: 'Escape' });
  expect(game.held).toBeNull(); wait();
  expect(screen.getByTestId('job-lime')).toHaveFocus();
  tap('job-lime');
  // Without labour there is no tile to go to.
  act(() => { Object.assign(game.state as GameState, { labour: 0 }); game.look(null); }); wait();
  expect(screen.getByTestId('job-lime')).toBeDisabled();
  expect(document.activeElement).toHaveClass('panel');
  act(() => { screen.getByTestId('block-3').focus(); }); tap('block-3'); fireEvent.click(back());
  expect(screen.getByTestId('block-3')).toHaveFocus();
});
it('does the same for who goes looking, and leaves the focus on a tab that was chosen instead', async () => {
  const { game } = await at(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 2));
  tap('way-rake');
  expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus();
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(game.way).toBeNull();
  expect(screen.getByTestId('way-rake')).toHaveFocus();
  tap('way-rake');
  const farm = screen.getByRole('button', { name: 'Farm' });
  act(() => { farm.focus(); }); click('Farm');
  expect(farm).toHaveFocus();
});
it('keeps the keys out of the morning while a truffle is lifted, and while the basket is up', async () => {
  const { game } = await at(orchard({ dog: newDog() }), 'Kennel');
  tap('train');
  const { hunt } = game.outing as Outing, inert = (): boolean[] => ['home', 'skip'].map((id) => screen.getByTestId(id).closest('[inert]') !== null), show = (change: Partial<Hunt>): void => { Object.assign(hunt, change); act(() => { game.seeFresh(); }); };
  expect(inert()).toEqual([false, false]);
  show({ lift: { up: 0.2, nicks: 0, calm: 0, dug: false } });
  expect(inert()).toEqual([true, true]);
  expect(screen.getByTestId('lift')).toHaveFocus();
  show({ lift: null });
  expect(inert()).toEqual([false, false]);
  show({ over: true }); wait();
  expect(inert()).toEqual([true, true]);
  expect(within(screen.getByRole('dialog', { name: 'The basket' })).getByRole('heading')).toHaveFocus();
  tap('done');
  expect(game.outing).toBeNull();
});
it('is led by the arrow keys on the rows, which have the focus and a name, and by nothing else that is pressed there', async () => {
  const { game } = await at(orchard({ dog: { ...newDog(), schooling: 4 } }), 'Kennel');
  tap('train');
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing, { dog } = hunt, frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, led = (): unknown => { act(() => { frame(0); }); return StageStub.last.drawHunt.mock.lastCall?.[1]; }, right = 97, up = 6;
  const rows = screen.getByRole('application', { name: 'The rows. Lead Mudge with the arrow keys' }), down = (key: string, more: object = {}): boolean => fireEvent.keyDown(rows, { key, ...more });
  expect(rows).toHaveFocus();
  // False is a key that the page may not scroll by.
  expect([down('ArrowRight'), led()]).toEqual([false, { x: right, y: dog.y }]);
  expect([down('ArrowUp'), led()]).toEqual([false, { x: right, y: up }]);
  fireEvent.keyUp(rows, { key: 'ArrowRight' });
  expect(led()).toEqual({ x: dog.x, y: up });
  expect([down('ArrowDown'), led()]).toEqual([false, null]);
  fireEvent.keyUp(rows, { key: 'ArrowDown' }); fireEvent.keyUp(rows, { key: 'ArrowUp' });
  expect(led()).toBeNull();
  for (const key of ['Tab', 'Enter', ' ', 'Escape', 'a']) expect([down(key), led()], key).toEqual([true, null]);
  // Alt and an arrow is the way back in a browser.
  down('ArrowUp');
  expect([down('ArrowLeft', { altKey: true }), led()]).toEqual([true, null]);
  down('ArrowLeft'); act(() => { screen.getByTestId('home').focus(); });
  expect(led()).toBeNull();
  // A finger is not let go of because the rows lose the focus to it.
  act(() => { rows.focus(); }); StageStub.last.toField.mockReturnValue({ x: 1, y: 2 } as unknown as null);
  act(() => { game.press(1, 2); rows.blur(); });
  expect(led()).toEqual({ x: 1, y: 2 });
  // Under the lift they are out of reach, and afterwards they have the focus again.
  const show = (lift: Hunt['lift']): void => { act(() => { hunt.lift = lift; game.seeFresh(); }); };
  show({ up: 0, nicks: 0, calm: 0, dug: false });
  expect([rows.closest('[inert]') !== null, document.activeElement]).toEqual([true, screen.getByTestId('lift')]);
  show(null);
  expect(rows).toHaveFocus();
});
it.each([false, true])('gives the keys a way out of a lift that nobody asked for, and a finger only when dogs are patient: %s', async (patient) => {
  // More than one to find, so that the morning goes on.
  const style = document.head.appendChild(document.createElement('style')); style.textContent = readFileSync('src/app/app.css', 'utf8');
  const { game } = await at(orchard({ dog: { ...newDog(), schooling: 4 } }), 'Kennel');
  game.set({ patient });
  tap('train'); clock += 500;
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing, frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, wait = (until: () => boolean): void => { act(() => { for (let i = 0; i < 300 && !until(); i += 1) frame(0.2); }); };
  Object.assign(hunt, { at: hunt.truffles[0], dog: { ...hunt.dog, mood: 'sit' } });
  // Left alone, only a patient dog waits to be told.
  wait(() => hunt.lift !== null);
  expect(hunt.lift === null).toBe(patient);
  if (patient) { act(() => { game.seeFresh(); }); clock += 500; tap('praise'); }
  // jsdom works a style out anew only when the page has changed, and the focus is no change to it.
  const button = within(screen.getByTestId('lift')).getByRole('button', { name: 'Lift it for me' }), seen = (): string[] => { style.append(' '); const { opacity, pointerEvents } = getComputedStyle(button); return [opacity === '0' ? 'unseen' : 'seen', pointerEvents === 'none' ? 'let through' : 'touched']; };
  expect(screen.getByTestId('lift')).toHaveFocus();
  expect(button.tabIndex).toBe(0);
  expect(seen()).toEqual(patient ? ['seen', 'touched'] : ['unseen', 'let through']);
  act(() => { button.focus(); });
  expect(seen()).toEqual(['seen', 'touched']);
  clock += 500;
  fireEvent.click(button);
  wait(() => hunt.lift === null);
  expect(hunt.grades).toHaveLength(1);
  expect(screen.queryByTestId('lift')).toBeNull();
  expect(screen.getByTestId('home').closest('[inert]')).toBeNull();
  style.remove();
});
it('keeps the keys off everything behind the lost picture, and puts them back where they were, or on the panel', async () => {
  const { game } = await at(orchard({ loan: 20_000 }), 'Bank'), show = (lost: boolean): void => { act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(lost); }); }, borrow = screen.getByTestId('borrow'), main = screen.getByRole('main');
  act(() => { borrow.focus(); });
  show(true);
  expect(main).toHaveAttribute('inert');
  expect(screen.getByRole('alert').closest('[inert]')).toBeNull();
  expect(screen.getByRole('heading', { name: 'The picture is gone' })).toHaveFocus();
  show(false);
  expect(main).not.toHaveAttribute('inert');
  expect(borrow).toHaveFocus();
  // What had the focus is not there any more.
  show(true); act(() => { game.go('farm'); }); show(false);
  expect(document.activeElement).toHaveClass('panel');
  // Whoever goes by finger is on nothing, and stays so.
  act(() => { (document.activeElement as HTMLElement).blur(); }); show(true); show(false);
  expect(document.body).toHaveFocus();
});
it('says of the lost picture what is saved and what is not', async () => {
  const says = (): string | null => screen.getByRole('alert').querySelector('p')?.textContent ?? null, lost = (): void => { act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(true); }); };
  const { game, kept } = await title({ run: orchard({ dog: { ...newDog(), schooling: 4 } }) });
  tap('continue'); lost();
  expect(says()).toBe('Your phone needed the memory. The orchard is saved.');
  act(() => { game.train(); });
  expect(says()).toBe('Your phone needed the memory. The orchard is saved. If the picture comes back by itself, this lesson goes on. If you bring it back, the lesson has to begin again.');
  act(() => { game.endOuting(); });
  expect(says()).toBe('Your phone needed the memory. The orchard is saved.');
  kept.full = true; act(() => { game.do({ type: 'work', what: 'offFarm' }); });
  const nothing = 'Your phone needed the memory. Nothing is saved just now. If you bring the picture back, whatever was not saved is lost. It may also come back by itself.';
  expect(says()).toBe(nothing);
  act(() => { game.train(); });
  expect(says()).toBe(nothing);
  kept.full = false; act(() => { game.endOuting(); });
  expect(says()).toBe('Your phone needed the memory. The orchard is saved.');
});
it('says of a lost picture on a morning when that goes on, and when it starts again', async () => {
  await at(reach((s) => s.phase === 'hunt'));
  act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(true); });
  expect(screen.getByRole('alert')).toHaveTextContent('The orchard is saved. If the picture comes back by itself, this morning goes on. If you bring it back, the morning starts again.');
});
it.each([
  ['the first visit', {}, false], ['the title, with a run', { run: orchard({}) }, true], ['the title, with a run that is over', { run: reach((s) => s.phase === 'over') }, true],
] as const)('says of an orchard only where there is one, when the picture is lost: %s', async (_, profile, saved) => {
  const lost = (is: boolean): void => { act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(is); }); }, says = (): string | null => screen.getByRole('alert').querySelector('p')?.textContent ?? null, words = `Your phone needed the memory.${saved ? ' The orchard is saved.' : ''}`;
  await title(profile); lost(true);
  expect(says()).toBe(words);
  lost(false); wait(); click('Settings'); lost(true);
  expect(says()).toBe(words);
});
it.each(['evening', 'over', 'lifeline', 'market'] as const)('says that the orchard is saved, also over a sheet, and it is: %s', async (sheet) => {
  const { game, kept } = await title({ run: reach((s) => (sheet === 'market' ? s.phase === 'work' && s.crop !== null : s.phase === sheet)) });
  tap('continue'); wait();
  if (sheet === 'market') { act(() => { game.weigh(true); }); expect(screen.getByRole('dialog', { name: 'Market' })).toBeVisible(); }
  act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(true); });
  expect(screen.getByRole('alert').querySelector('p')).toHaveTextContent(/^Your phone needed the memory. The orchard is saved.$/);
  expect(openRun(kept.profile())).toEqual(JSON.parse(JSON.stringify(game.state)));
});
it('says nothing of an orchard whose gate has been closed', async () => {
  const { game } = await title({ run: reach((s) => s.phase === 'over') });
  tap('continue'); act(() => { game.title(); });
  act(() => { (StageStub.last.onGraphics.mock.calls[0]?.[0] as (lost: boolean) => void)(true); });
  expect(screen.getByRole('alert')).not.toHaveTextContent('orchard');
});
it('asks who goes looking and in which block', async () => {
  const winter = reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 2 && s.dog === null);
  const { game, state } = await at(winter);
  expect(screen.getByTestId('way-mudge')).toBeDisabled();
  tap('way-rake');
  expect(screen.getByTestId('setout')).toBeDisabled();
  tap('block-6');
  expect(screen.getByRole('button', { name: /^Rake it/ })).toBeEnabled();
  tap('setout');
  expect([state.hunted, game.way, game.chosen]).toEqual([[6], 'rake', null]);
});
it('says before a hunt which block Ferris heard, and where Gaston has eaten', async () => {
  const winter = reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 2 && s.ferris !== null); winter.labour = 5;
  winter.later = [{ id: 'roots', choice: 0, since: 8, block: 9 }]; const { state } = await at(winter, 'Kennel'); tap('way-rake'); expect(screen.getByText(`Ferris heard block ${nameOf(9)} hum.`)).toBeVisible(); expect(screen.queryByText(/swears by/)).toBeNull();
  state.later.push({ id: 'gaston', choice: 0, since: state.season, block: 6 }); state.hunted = [6]; tap('block-6'); expect(screen.getByText(/hum\.$/)).toBeVisible(); state.hunted = [6, 8]; tap('block-6'); tap('block-6');
  expect(screen.getByText('Gaston was here first')).toBeVisible(); expect(screen.getByTestId('setout')).toBeDisabled(); expect(screen.queryByText(/hum\.$/)).toBeNull();
});
it('counts no hunt where Gaston has eaten: what is said before the first one stays, and his block names him', async () => {
  const winter = reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 3 && s.cash > 1_000); Object.assign(winter, { labour: 5, loan: 0 }); winter.wild.visit = null;
  // The opening of a season puts his block among those that are done for this winter.
  winter.later = [{ id: 'gaston', choice: 0, since: winter.season - 1, block: 6 }]; winter.seen.push('gaston'); storiesOpen(winter); expect([winter.hunted, huntsOf(winter)]).toEqual([[6], []]);
  expect(adviceFor(winter).line).toContain('I would stake my caravan on it');
  const { state } = await at(winter, 'Kennel'); expect(screen.queryByTestId('found')).toBeNull(); tap('way-rake');
  expect(screen.getByRole('button', { name: 'Back' })).toBeVisible(); expect(screen.queryByText(/basket is empty/)).toBeNull(); expect(screen.getByText(/^(Start where flies dance|No flies does not mean)/)).toBeVisible(); expect(screen.getByText(/^Ferris swears by block/)).toBeVisible();
  expect(screen.getByTestId('block-6')).toHaveTextContent(/Gaston was here, done for this winter/); expect(screen.getByTestId('block-6')).not.toHaveTextContent('searched');
  tap('block-6'); expect(screen.getByText('Gaston was here first')).toBeVisible(); tap('block-7'); tap('setout'); wait(); if (screen.queryByTestId('first') !== null) { tap('first'); wait(); }
  expect(huntsOf(state)).toEqual([7]); expect(searchedWords(state.blocks[6] as Block, state)).toBe('Gaston was here, and left nothing for this winter.'); expect(searchedWords(state.blocks[7] as Block, state)).toMatch(/^Searched this winter: /);
});
it('says nothing of a basket, or of a search of every block, where only Gaston was', () => {
  const winter = reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0); winter.seen.push('gaston'); winter.later = [{ id: 'gaston', choice: 0, since: winter.season, block: 6 }]; winter.hunted = [6];
  expect(huntWhen(winter).line).toBe('Nothing to dig. End the season.'); winter.hunted = [6, 7]; expect(huntWhen(winter).line).toBe('Nothing more to dig this winter. The basket is empty.');
});
it('does not send anybody to a block that was searched already, or that is bare', async () => {
  const winter = reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 2 && s.seen.includes('wrong'));
  Object.assign(winter, { cash: 1_000, labour: 5 });
  apply(winter, { type: 'job', job: 'clear', blocks: [7] });
  const { state } = await at(winter, 'Kennel');
  tap('way-rake'); tap('block-6'); tap('setout');
  wait();
  if (screen.queryByTestId('first') !== null) { tap('first'); wait(); }
  const { labour } = state;
  tap('block-6');
  expect(screen.getByTestId('setout')).toBeDisabled();
  expect(screen.getByText('Searched this winter already')).toBeInTheDocument();
  tap('block-7');
  expect(screen.getByTestId('setout')).toBeDisabled();
  expect(screen.getByText('Nothing is planted there')).toBeInTheDocument();
  tap('block-8');
  expect(screen.getByTestId('setout')).toBeEnabled();
  expect(state.labour).toBe(labour);
});
it('takes the basket to market from the Kennel, and back again unsold', async () => {
  const { game, state } = await at(reach((s) => s.phase === 'work' && s.crop !== null && s.crop.black > 0 && s.season > 26), 'Kennel'), before = structuredClone(state);
  tap('market'); wait();
  expect(screen.getByRole('dialog', { name: 'Market' })).toBeInTheDocument();
  tap('keep'); wait();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(state).toEqual(before);
  tap('block-6'); tap('market'); wait(); tap('sell'); wait();
  expect([state.crop, state.sold, state.phase]).toEqual([null, true, 'work']);
  // Nothing is left outlined on the land.
  expect(game.chosen).toBeNull();
  expect(screen.queryByTestId('market')).toBeNull();
});

it('says so as soon as another tab brings a save from a newer version', async () => {
  const { game, kept } = await title();
  expect(screen.queryByText(/newer version/)).toBeNull();
  kept.text = JSON.stringify({ version: newProfile().version + 1 });
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); });
  expect(game.screen).toBe('title');
  expect(screen.getByText(/newer version/)).toBeInTheDocument();
});
it('stays on the failed start when another tab saves, and has that save on trying again', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no net'));
  const kept = store({ note: 'old' }), game = new Game(kept);
  render(<App game={game} />);
  await screen.findByRole('button', { name: 'Try again' });
  kept.text = JSON.stringify({ ...newProfile(), note: 'from next door', runs: { gisborne: newGame(9) } });
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); });
  expect(game.screen).toBe('failed');
  expect(screen.getByRole('alert')).toHaveTextContent('The game could not start');
  click('Try again');
  await screen.findByTestId('continue');
  expect([game.screen, game.profile.note, openRun(kept.profile())?.seed]).toEqual(['title', 'from next door', 9]);
});

it('keeps each switch as it is flipped', async () => {
  const { game, kept } = await title();
  click('Settings'); wait();
  for (const name of [/^Sound/, /^Patient animals/, /^Larger text/, /^Less movement/]) click(name, 'switch');
  expect(kept.profile().settings).toEqual({ sound: false, music: true, voices: true, patient: true, large: true, calm: false });
  expect(screen.getByRole('switch', { name: /^Patient animals/ })).toBeChecked();
  expect(screen.getByRole('switch', { name: /^Sound/ })).not.toBeChecked();
  click('Done');
  expect(game.screen).toBe('title');
});
it('says that the phone asks for less movement, and leaves the switch alone while it does', async () => {
  let asks = true, told = (): void => undefined;
  window.matchMedia = () => ({ get matches() { return asks; }, addEventListener: (_: string, tell: () => void) => { told = tell; } }) as unknown as MediaQueryList;
  const { game, kept } = await title({ settings: { ...newProfile().settings, calm: false } });
  click('Settings'); wait();
  const calm = screen.getByRole('switch', { name: /^Less movement/ });
  expect(calm).toHaveTextContent('Your phone asks for this');
  expect(calm).toBeChecked(); expect(calm).toBeDisabled();
  asks = false; act(() => { told(); });
  expect(calm).not.toHaveTextContent('Your phone'); expect(calm).not.toBeChecked();
  fireEvent.click(calm);
  expect([game.calm, kept.profile().settings.calm]).toEqual([true, true]);
});
it('forgets everything only when asked twice', async () => {
  const { game, kept } = await title({ run: orchard({}), note: 'mine', orchards: 2 });
  click('Settings'); wait();
  click('Clear the save');
  clock += 499;
  click(/Forget everything\?/);
  expect(kept.profile().note).toBe('mine');
  clock += 1;
  click(/Forget everything\?/);
  expect(kept.profile()).toEqual(newProfile());
  expect([game.screen, game.state]).toEqual(['title', null]);
});

it('offers the ending again on the title, until the gate has been closed', async () => {
  const run = reach((s) => s.phase === 'won');
  apply(run, { type: 'finish' });
  const { game } = await title({ run, orchards: 1, wins: 1, carry: { cash: 1200, reputation: 0, mudge: false } });
  expect(screen.getByTestId('continue')).toHaveTextContent(/^How it ended/);
  expect(screen.getByTestId('start')).toHaveTextContent('A new orchardYou bring some savings');
  tap('start');
  // That run is over and counted, so only its ending is lost with it.
  expect(screen.getByTestId('start')).toHaveTextContent(/^Leave the old one\?Only its ending cannot be read again$/);
  tap('continue'); wait();
  tap('ground'); wait();
  expect(screen.getByRole('dialog', { name: 'What the ground knew' })).toBeInTheDocument();
  tap('leave');
  expect([game.screen, openRun(game.profile), game.profile.wins]).toEqual(['title', null, 1]);
  expect(screen.queryByTestId('continue')).toBeNull();
});
it('shows how the morning goes by and what the dog is doing while nothing else happens, and draws no more than that takes', async () => {
  const { game } = await at(orchard({ dog: newDog() }), 'Kennel');
  tap('train'); wait();
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing, frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, meter = screen.getByRole('meter', { name: 'What is left of the morning' }), mood = screen.getByText(/^Lead Mudge/);
  const drawn = vi.fn(), stop = game.watch(drawn), before = hunt.left;
  // To and fro over rows with nothing in them. Nothing happens there that the game tells of.
  Object.assign(hunt, { truffles: [] });
  const lead = (x: number): void => { (StageStub.last.toField as unknown as { mockReturnValue: (spot: object) => void }).mockReturnValue({ x, y: 30 }); game.press(0, 0); };
  for (let i = 0; i < 300; i += 1) { lead(i % 100 < 50 ? 8 : 92); act(() => { frame(1 / 30); }); expect(Math.abs(Number(meter.getAttribute('aria-valuenow')) - hunt.left * 100)).toBeLessThanOrEqual(1); }
  expect(before - hunt.left).toBeGreaterThan(0.1);
  // A quarter of it goes by in these ten seconds, and each hundredth is shown once.
  expect(drawn.mock.calls.length).toBeLessThan(30);
  // The scent is lost again without a sound.
  Object.assign(hunt, { scent: 0.9 });
  act(() => { frame(1 / 30); game.seeFresh(); });
  expect(mood).toHaveTextContent('Mudge slows down. Nose to the ground.');
  for (let i = 0; i < 60 && hunt.dog.mood === 'sniff'; i += 1) act(() => { frame(1 / 30); });
  expect([hunt.dog.mood, mood.dataset['mood']]).toEqual(['trot', 'trot']);
  expect(mood).not.toHaveTextContent('Nose to the ground');
  stop();
});
it('says nothing more of a newer version once its save is gone', async () => {
  const kept = store(JSON.stringify({ version: newProfile().version + 1 })), game = new Game(kept);
  render(<App game={game} />);
  await screen.findByTestId('start');
  expect(screen.getByText(/newer version/)).toBeInTheDocument();
  kept.text = null;
  act(() => { window.dispatchEvent(new Event('pageshow')); });
  expect(screen.queryByText(/newer version/)).toBeNull();
});
it.each([[false, 'Your game is saved'], [true, 'This game is not saved']])('says of a new version what becomes of the game, with a store that is full: %s', async (full, says) => {
  const kept = store({ run: orchard({}) });
  kept.full = full;
  offline.ready = true;
  try {
    render(<App game={new Game(kept)} />);
    await screen.findByTestId('start');
    expect(screen.getByTestId('fresh')).toHaveTextContent(`Tap to start it. ${says}`);
    expect(screen.getByTestId('fresh')).toBeEnabled();
  } finally { offline.ready = false; }
});
it('does not say that all is forgotten when the save could not be cleared', async () => {
  const { game, kept } = await title({ run: orchard({}), note: 'mine' });
  click('Settings'); wait();
  kept.full = true;
  click('Clear the save'); wait();
  click(/Forget everything\?/);
  expect(screen.getByRole('alert')).toHaveTextContent('The save could not be cleared. Everything is still there.');
  expect(screen.queryByText('All forgotten')).toBeNull();
  expect([game.screen, kept.profile().note]).toEqual(['settings', 'mine']);
  kept.full = false;
  click('Clear the save'); wait();
  expect(screen.queryByRole('alert')).toBeNull();
  click(/Forget everything\?/);
  expect([game.screen, kept.profile()]).toEqual(['title', newProfile()]);
});
it('says while playing that nothing is being saved, for as long as that is so', async () => {
  const { game, kept } = await title({ run: Object.assign(reach((s) => s.phase === 'work' && s.season > 20 && s.labour >= 2 && s.dog === null), { dog: newDog() }) });
  tap('continue'); wait();
  const status = screen.getByTestId('unsaved');
  expect(status).toHaveAttribute('aria-live', 'polite');
  expect(status).toBeEmptyDOMElement();
  kept.full = true;
  act(() => { game.go('kennel'); game.quickLesson(); });
  await vi.waitFor(() => { expect(status).toHaveTextContent('Nothing is saved'); });
  // On a morning out it is the same one, as a screen reader would not hear of one that comes back already filled, and it is there to be seen.
  Object.assign(game.state as GameState, { labour: 2 });
  await act(async () => { game.train(); await Promise.resolve(); });
  expect(game.outing).not.toBeNull();
  expect(screen.getByTestId('unsaved')).toBe(status);
  expect(status).not.toHaveClass('unseen');
  // What the dog is doing stays the one status there.
  expect(screen.getByRole('status')).toHaveAttribute('data-mood');
  kept.full = false;
  act(() => { game.endOuting(); });
  await vi.waitFor(() => { expect(status).toBeEmptyDOMElement(); });
});
it('says so too over a save from a newer version', async () => {
  const kept = store(JSON.stringify({ version: newProfile().version + 1 })), game = new Game(kept);
  render(<App game={game} />);
  await screen.findByTestId('start');
  tap('start'); wait(); tap('letter');
  expect(await screen.findByText('Nothing is saved')).toBe(screen.getByTestId('unsaved'));
});
it('fills what says so only once it is there, or a screen reader would not hear it, from the first start on and after each return', async () => {
  const kept = store(), game = new Game(kept);
  kept.full = true;
  render(<App game={game} />);
  await screen.findByTestId('start');
  const heard = async (): Promise<void> => {
    expect(screen.getByTestId('unsaved')).toBeEmptyDOMElement();
    await vi.waitFor(() => { expect(screen.getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); });
  };
  tap('start'); wait(); await heard();
  tap('letter'); wait();
  click('Almanac'); wait(); click('Close'); wait(); await heard();
  click('Menu'); wait(); tap('continue'); await heard();
});

it.each([
  ['the title', null, 'Nothing is saved'],
  ['the Almanac', /^Almanac/, 'Nothing is saved, your notebook line included'],
  ['the settings', 'Settings', 'Nothing is saved, these settings included'],
] as const)('says on %s that nothing is being saved, once, and not as a second status', async (_, button, says) => {
  const kept = store({ run: orchard({}) }), game = new Game(kept);
  kept.full = true;
  render(<App game={game} />);
  await screen.findByTestId('start');
  if (button !== null) { click(button); wait(); }
  const line = screen.getByTestId('unsaved');
  // Empty at first, or a screen reader would not hear it.
  expect(line).toBeEmptyDOMElement();
  expect(line).toHaveAttribute('aria-live', 'polite');
  expect(line).not.toHaveAttribute('role');
  // The title is saved as it comes up. The others save when something is changed there.
  if (button === 'Settings') click(/^Sound/, 'switch');
  if (button !== null && button !== 'Settings') { click('Mags’s notebook', 'tab'); fireEvent.change(screen.getByLabelText('Your line'), { target: { value: 'x' } }); fireEvent.blur(screen.getByLabelText('Your line')); }
  await vi.waitFor(() => { expect(line).toHaveTextContent(new RegExp(`^${says}$`)); });
  expect(screen.getAllByText(/Nothing is saved/)).toHaveLength(1);
});
it('takes no tap at once on the settings that the line has just moved', async () => {
  const { kept } = await title();
  click('Settings'); wait();
  kept.full = true;
  click(/^Sound/, 'switch');
  await vi.waitFor(() => { expect(screen.getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); });
  const patient = screen.getByRole('switch', { name: /^Patient animals/ });
  fireEvent.click(patient);
  expect(patient).not.toBeChecked();
  wait();
  fireEvent.click(patient);
  expect(patient).toBeChecked();
});
it('does not say it twice on the title over a save from a newer version', async () => {
  render(<App game={new Game(store(JSON.stringify({ version: newProfile().version + 1 })))} />);
  await screen.findByTestId('start');
  await act(async () => { await new Promise((done) => { setTimeout(done, 150); }); });
  expect(screen.getByText(/newer version/)).toBeInTheDocument();
  expect(screen.getByTestId('unsaved')).toBeEmptyDOMElement();
});

it('shows the pages found, blanks for the rest, and keeps the line in the notebook', async () => {
  const { game, kept } = await title({ pages: ['soil', 'brule'], unread: ['brule'] });
  expect(screen.getByLabelText('1 new page')).toBeInTheDocument();
  click(/Almanac/); wait();
  expect(screen.getAllByText('A blank page')).toHaveLength(PAGE_IDS.length - 2);
  expect(screen.getByText(PAGES.brule.text[0])).toBeInTheDocument();
  click(PAGES.soil.title);
  expect(screen.getByText(PAGES.soil.text[0])).toBeInTheDocument();
  expect(screen.queryByText(PAGES.brule.text[0])).toBeNull();
  click('Mags’s notebook', 'tab');
  fireEvent.change(screen.getByLabelText('Your line'), { target: { value: 'Test first.' } });
  click('Close');
  expect([game.screen, kept.profile().note, kept.profile().unread]).toEqual(['title', 'Test first.', []]);
});

it('says on the Kennel’s tab that a hunt waits, only while it can still be had', async () => {
  const run = reach((s) => s.phase === 'work' && hasFruit(s) && !s.sold && s.hunted.length === 0 && s.labour >= HUNT_LABOUR), waits = (): boolean => screen.queryByRole('button', { name: 'Kennel, a hunt waits' }) !== null;
  const every = run.blocks.flatMap(({ id, tree }) => (tree === null ? [] : [id]));
  // It waits for as long as there is a block that nobody has searched this winter.
  for (const [change, is] of [[{}, true], [{ labour: HUNT_LABOUR - 1 }, false], [{ hunted: every.slice(1) }, true], [{ hunted: every }, false], [{ sold: true }, false]] as const) {
    cleanup();
    await at({ ...structuredClone(run), ...change });
    expect([waits(), screen.queryByTestId('waits') !== null], JSON.stringify(change)).toEqual([is, is]);
    expect(screen.queryByRole('button', { name: 'Kennel' }) === null).toBe(is);
  }
});
/** As many years in the ledger as the season asks for, or the save is not taken. */
const dated = (state: GameState): GameState => Object.assign(state, { years: Array.from({ length: yearOf(state.season) + 1 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) });
/** Every state in which the Kennel offers no hunt. */
const WINTERS: readonly (readonly [string, Partial<GameState>, string])[] = [
  ['in spring, before any truffle', { season: 4 }, 'Hunts come in winter, once trees bear. Hazel from about year 4 or 5, oak later.'],
  ['in autumn, after the first one', { season: 30, firstTruffle: 19 }, 'Hunts come in winter, once trees bear.'],
  ['in a winter with nothing to dig', { season: 3 }, 'Nothing to dig. End the season. Hazel from about year 4 or 5, oak later.'],
  ['in such a winter after the first one', { season: 27, firstTruffle: 19 }, 'Nothing to dig. End the season.'],
  ['in such a winter, and the last', { season: lastSeasonOf('gisborne') }, 'Nothing to dig. End the season.'],
];
it.each(WINTERS)('says in the Kennel when the hunt comes, %s', async (_, change, words) => {
  for (const dog of [null, newDog()]) {
    cleanup();
    await at(dated(orchard({ ...change, dog })), 'Kennel');
    expect(screen.getByTestId('hunts').textContent).toBe(words);
  }
});
it.each([['another winter to come', 0, false, 'The harvest is in. Next one next winter.'], ['all planted again since', 0, true, 'The harvest is in.'], ['none to come', lastSeasonOf('gisborne'), false, 'The harvest is in.']])('says after the harvest, with %s', async (_, season, young, words) => {
  const run = reach((s) => s.phase === 'work' && hasFruit(s) && !s.sold && s.hunted.length === 0);
  Object.assign(run, { sold: true, season: season === 0 ? run.season : season });
  if (young) for (const block of run.blocks) if (block.tree !== null) block.planted = run.season;
  await at(season === 0 ? run : dated(run), 'Kennel');
  expect(screen.getByTestId('hunts').textContent).toBe(words);
});

/** A winter with a few planted blocks, labour and money to spare, and no event in the way. */
const fresh = (): GameState => Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && !s.sold && s.hunted.length === 0 && s.seen.includes('wrong') && s.blocks.filter((block) => block.tree !== null).length > 3), { labour: 4, cash: 5_000, crop: { black: 1, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'rake' } satisfies Crop });
const past = (): void => { wait(); if (screen.queryByTestId('first') !== null) { tap('first'); wait(); } };
it('comes back from a hunt to the choice of a block, and says what it brought', async () => {
  const { game, state } = await at(fresh(), 'Kennel');
  tap('way-rake'); tap('block-6'); tap('setout'); past();
  expect(screen.getByTestId('found').textContent).toMatch(/^([A-E][1-4] gave .+ (kg|g)|No black truffle in [A-E][1-4] this time\. That happens)\. /);
  expect(screen.getByTestId('block-6')).toHaveTextContent(/searched this winter, (gave .+|no black truffle), done for this winter/);
  expect(screen.getByRole('button', { name: 'Change or stop' })).toBeVisible();
  tap('block-6');
  expect(screen.getByText('Done for this winter.')).toBeVisible();
  expect(screen.getByTestId('setout')).toBeDisabled();
  tap('block-5'); tap('setout'); past();
  expect([state.hunted, state.labour, game.way]).toEqual([[6, 5], 2, 'rake']);
});
it.each([
  ['this winter, with the kilos', 0, { kg: 2.1, way: 'mudge' }, 'Searched this winter: 2.1 kg. Again next winter.', /gave 2\.1 kg/],
  ['this winter with the rake', 0, { kg: 0, way: 'rake' }, 'Searched this winter: no black truffle. Raked, which tore roots. Again next winter.', /searched this winter, no black truffle, done/],
  ['this winter, by an older game', 0, null, 'Searched this winter. Again next winter.', /searched this winter, done/],
  ['another year', 4, { kg: 0.4, way: 'hire' }, 'Last searched in year Y: 0.4 kg.', null],
  ['never', 4, null, 'No search noted yet.', null],
] as const)('says on the card and to a screen reader what is saved of a block searched %s', async (_, later, hunt, words, said) => {
  const run = fresh(), block = run.blocks.find(({ tree }) => tree !== null);
  if (block === undefined) throw new Error('nothing planted');
  // This winter, or one as many seasons ago.
  Object.assign(run, { hunted: later === 0 ? [block.id] : [] });
  Object.assign(block, { tree: 'hazel', planted: 0, last: hunt && { at: run.season - later, ...hunt } });
  // Gone on with from the save, as after a reload.
  await at(dated(run), 'Kennel');
  if (said !== null) expect(screen.getByTestId(`block-${block.id}`)).toHaveTextContent(said);
  click('Ground'); tap(`block-${block.id}`);
  expect(screen.getByTestId('searched').textContent).toBe(words.replace('Y', String(yearOf(run.season - later))));
});
it('marks a pH that goes by lime since the test as about, on the card, to a screen reader and in what All skips', async () => {
  const run = orchard({ season: 9 });
  for (const block of run.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 4, known: { ...block.known, ph: { value: 8.3, at: 8, added: block.id === 5 ? 0.3 : 0 } } });
  const { game } = await at(dated(run));
  expect(screen.getByTestId('block-5')).toHaveTextContent('pH about 8.6');
  tap('block-5');
  expect(screen.getByText(/limed since the test/).closest('dd')?.textContent).toBe('about 8.6 limed since the test');
  tap('block-5'); tap('job-top');
  expect(game.capped).toEqual([5]);
});
it.each([['there is no labour left', true, 'No labour left for a hunt.'], ['every block has been searched', false, 'Every planted block has been searched this winter.']])('says so when %s, and what can be done now', async (_, tired, words) => {
  const run = fresh(), planted = run.blocks.filter((block) => block.tree !== null).map(({ id }) => id);
  Object.assign(run, tired ? { labour: 1 } : { hunted: planted.slice(1) });
  const { game } = await at(run, 'Kennel');
  tap('way-rake'); tap(`block-${planted[0] ?? 0}`); tap('setout'); past();
  expect(game.way).toBeNull();
  expect(screen.getByText(words)).toBeVisible();
  expect(screen.getByTestId('market')).toBeVisible();
  expect(screen.queryByTestId('way-rake')).toBeNull();
});
it('goes back to who goes looking when there is no money left for Biscotti', async () => {
  const { game } = await at(Object.assign(fresh(), { cash: 200 }), 'Kennel');
  tap('way-hire'); tap('block-5'); tap('setout');
  expect(game.way).toBeNull();
});
it('warns that a sale ends the hunting, and asks before End season sells', async () => {
  const { state } = await at(fresh(), 'Kennel');
  tap('way-rake'); tap('block-6'); tap('setout'); past();
  tap('market'); wait();
  expect(screen.getByRole('dialog', { name: 'Market' })).toHaveTextContent('there are no more hunts this winter');
  tap('keep'); wait();
  tap('end');
  expect(screen.getByTestId('end')).toHaveTextContent('Sell and end?');
  expect(state.crop).not.toBeNull();
  wait(); tap('end');
  expect([state.crop, state.phase]).toEqual([null, 'evening']);
});

it('puts the keys back on the money when the ledger is closed', async () => {
  await at(orchard({}));
  const money = screen.getByTestId('cash');
  money.focus(); tap('cash'); wait();
  expect(screen.getByRole('heading', { name: 'The ledger' })).toHaveFocus();
  click('Close');
  expect(money).toHaveFocus();
});

it('asks for blocks in words that hold for keys as much as for a finger', async () => {
  const run = reach((s) => s.phase === 'work' && hasFruit(s) && !s.sold && s.hunted.length === 0 && s.labour >= HUNT_LABOUR);
  await at(run);
  click('Ground'); tap('job-soil');
  expect(screen.getByTestId('do')).toHaveTextContent('Pick the blocks');
  click(/^Kennel/); wait(); tap('way-rake');
  expect(screen.getByRole('button', { name: /^Rake it/ })).toBeDisabled();
  expect(screen.getByText(/flies/, { selector: 'p' })).toBeVisible();
});

it('asks who goes looking in one short line, so that the blocks above keep their height', async () => {
  await at(reach((s) => s.phase === 'work' && hasFruit(s) && !s.sold && s.hunted.length === 0 && s.labour >= HUNT_LABOUR), 'Kennel');
  expect(screen.getByText(`Who goes looking? ${HUNT_LABOUR} labour a block.`)).toBeVisible();
});

it('leaves out of All a block that the last test read at the most a top-up goes to, and says so', async () => {
  const run = reach((s) => s.phase === 'work' && s.labour >= 3 && s.cash > 2_000 && s.blocks.filter((block) => block.tree !== null && !block.limed && block.topped === 0).length > 3);
  const open = run.blocks.filter((block) => block.tree !== null && !block.limed && block.topped === 0).map(({ id }) => id), [first = 0, second = 0] = open;
  for (const block of run.blocks) block.known.ph = { value: block.id === first ? 8.6 : block.id === second ? 8.5 : 7.8, at: run.season, added: 0 };
  const { game } = await at(run);
  click('Ground'); tap('job-top');
  expect(screen.getByText('Past 8.3 is too much. All skips 8.6')).toBeVisible();
  tap('all');
  expect(game.held?.blocks).not.toContain(first);
  expect(game.held?.blocks).toContain(second);
  // It can still be marked by hand.
  expect(game.openBlocks).toContain(first);
});

it('says which blocks have had their lime, answers a tap on one of them, and has them all back in spring', async () => {
  const run = reach((s) => s.phase === 'work' && s.season % 4 === 3 && s.labour >= 3 && s.cash > 5_000 && s.season < 30 && s.blocks.filter((block) => block.tree !== null).length > 5), planted = run.blocks.filter(({ tree }) => tree !== null), [first] = planted;
  for (const block of planted) Object.assign(block, { topped: block === first ? 0 : 2, limed: false, known: { ...block.known, ph: null } });
  const { game, state } = await at(run);
  click('Ground'); tap('job-top');
  expect(screen.getByRole('status', { name: '' })).toHaveTextContent(`Limed already: ${planted.length - 1} blocks wait for spring`);
  tap(`block-${planted[1]?.id ?? -1}`);
  expect(screen.getByText('Topped up twice this year. Lime on top sinks in slowly. Again in spring')).toBeVisible();
  expect(game.held?.blocks).toEqual([]);
  tap(`block-${first?.id ?? -1}`);
  expect(screen.queryByText('Topped up twice this year. Lime on top sinks in slowly. Again in spring')).toBeNull();
  click('Back'); if (first !== undefined) act(() => { Object.assign(first, { topped: 2 }); Object.assign(state.blocks[first.id] ?? {}, { topped: 2 }); game.go('ground'); });
  expect(screen.getByTestId('job-top')).toBeDisabled();
  expect(screen.getByTestId('job-top')).toHaveTextContent('In spring');
  for (let i = 0; i < 9 && state.season === run.season; i += 1) apply(state, state.phase === 'evening' ? { type: 'card', pick: 0 } : state.phase === 'work' ? { type: 'end' } : { type: 'goOn' });
  expect(state.season % 4).toBe(0);
  expect(planted.every(({ id }) => { const block = state.blocks[id]; return block !== undefined && fits(state, 'top', block); })).toBe(true);
});

it('offers no All when every block that can be topped up is at the most, and takes back what was marked by hand', async () => {
  const run = reach((s) => s.phase === 'work' && s.labour >= 3 && s.cash > 2_000 && s.blocks.some((block) => block.tree !== null && !block.limed && block.topped === 0));
  for (const block of run.blocks) block.known.ph = { value: 8.6, at: run.season, added: 0 };
  const { game } = await at(run);
  click('Ground'); tap('job-top');
  expect(screen.getByTestId('all')).toBeDisabled();
  act(() => { game.mark(game.openBlocks?.[0] ?? 0, true); });
  expect(screen.getByTestId('all')).toHaveTextContent('None');
  wait(); tap('all');
  expect(game.held?.blocks).toEqual([]);
});
/** A block that the rake brings something out of, as the rules have it. */
const giving = (run: GameState): number => run.blocks.find((block) => { const twin = structuredClone(run); apply(twin, { type: 'harvest', way: 'rake', block: block.id }); return laden(twin) && twin.phase === 'work'; })?.id ?? -1;
it('asks End season afresh once the basket it asked about is sold', async () => {
  const { state } = await at(fresh(), 'Kennel');
  tap('way-rake'); tap('block-6'); tap('setout'); past();
  tap('end'); wait();
  expect(screen.getByTestId('end')).toHaveTextContent('Sell and end?');
  tap('market'); wait(); tap('sell'); wait();
  expect(state.crop).toBeNull();
  expect(screen.getByTestId('end').textContent).toBe('End season');
});
it('asks End season afresh after a hunt, so that one tap never sells what it did not ask about', async () => {
  const run = Object.assign(fresh(), { crop: null }), id = giving(run);
  const { state } = await at(run, 'Kennel');
  tap('end'); wait();
  expect(screen.getByTestId('end')).toHaveTextContent('Leave the truffles?');
  tap('way-rake'); tap(`block-${id}`); tap('setout'); past();
  expect(screen.getByTestId('end').textContent).toBe('End season');
  tap('end');
  expect([state.phase, state.crop === null]).toEqual(['work', false]);
});
it('shows the companion again once every block has been searched and nothing came home', async () => {
  const run = fresh(), planted = run.blocks.filter((block) => block.tree !== null).map(({ id }) => id);
  Object.assign(run, { dog: newDog(), hunted: planted, crop: { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'rake' } satisfies Crop });
  await at(run, 'Kennel');
  expect(screen.getByTestId('train')).toBeVisible();
  expect(screen.getByTestId('play')).toBeVisible();
  expect(screen.getByTestId('hunts').textContent).toBe('Nothing more to dig this winter. The basket is empty.');
});
it.each([['nothing at all is in it', 0, 0, 'The basket is empty.'], ['all of it is unripe', 0, 0.2, 'No ripe black truffle in the basket.']])('tells of the basket truly where %s', async (_, black, unripe, words) => {
  const run = fresh();
  Object.assign(run, { crop: { black, small: 0, over: 0, unripe, rival: 0, quality: 1, way: 'rake' } satisfies Crop, hunted: [run.blocks.find((block) => block.tree !== null)?.id ?? 0], start: null });
  await at(run, 'Kennel');
  expect(screen.getByTestId('found').textContent).toBe(words);
});
it('does not say that every planted block was searched where one was not', async () => {
  const run = fresh(), planted = run.blocks.filter((block) => block.tree !== null);
  // All that bore is cleared and planted anew, with the basket still at home: nothing bears, and one was never searched.
  for (const block of planted) Object.assign(block, { planted: run.season, last: null });
  Object.assign(run, { hunted: planted.slice(1).map(({ id }) => id) });
  await at(run, 'Kennel');
  expect(screen.getByText('Nothing more to dig this winter.')).toBeVisible();
});
/** A morning with the hired dog in the first block that can be searched, walked to its end. */
const morning = async (game: Game): Promise<void> => {
  tap('way-hire'); tap('block-6'); tap('setout');
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing;
  act(() => { hunt.over = true; game.seeFresh(); }); wait(); tap('done'); wait(); past();
};
it.each([['the last labour was spent', 1, 'market'], ['there is labour left', 4, null]])('gives the focus somewhere on coming home from a morning where %s', async (_, labour, to) => {
  const { game } = await at(Object.assign(fresh(), { labour }), 'Kennel');
  await morning(game);
  expect(document.activeElement).toBe(to === null ? screen.getByRole('button', { name: 'Change or stop' }) : screen.getByTestId(to));
});
it.each([['at the choice of who goes', null], ['while a block is picked', 'way-rake']])('gives the focus back to the market button after Not yet, %s', async (_, way) => {
  await at(fresh(), 'Kennel');
  if (way !== null) { tap(way); tap('block-6'); }
  act(() => { screen.getByTestId('market').focus(); }); tap('market'); wait();
  act(() => { screen.getByTestId('keep').focus(); }); tap('keep'); wait();
  expect(document.activeElement).toBe(screen.getByTestId('market'));
});
it('gives the focus to the panel after a sale made with no way chosen', async () => {
  await at(fresh(), 'Kennel');
  act(() => { screen.getByTestId('market').focus(); }); tap('market'); wait();
  act(() => { screen.getByTestId('sell').focus(); }); tap('sell'); wait();
  expect(document.activeElement).toHaveClass('panel');
});
it.each([['with a way chosen', 'rake', 'Back'], ['with none', null, 'Take the basket to market']] as const)('keeps the keys out of the farm while the first truffle is shown, and gives them back %s', async (_, way, to) => {
  const { game } = await at(fresh(), 'Kennel');
  act(() => { game.look(way); game.firstEver = true; game.seeFresh(); }); wait();
  expect(['end', 'cash', 'block-6'].map((id) => screen.getByTestId(id).closest('[inert]') !== null)).toEqual([true, true, true]);
  expect(within(screen.getByRole('dialog', { name: 'The first one' })).getByRole('heading')).toHaveFocus();
  tap('first'); wait();
  expect(screen.getByTestId('cash').closest('[inert]')).toBeNull();
  expect(screen.getByRole('button', { name: to })).toHaveFocus();
});
it.each([['labour and blocks to search are left', 2, 1, 'work'], ['no labour is left', 0, 1, 'on'], ['every block has been searched', 2, 0, 'on']] as const)('asks End season after a hunt that brought nothing home only where another could be had: %s', async (_, labour, left, then) => {
  const run = fresh(), planted = run.blocks.filter((block) => block.tree !== null).map(({ id }) => id);
  Object.assign(run, { labour, hunted: planted.slice(left), crop: { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'rake' } satisfies Crop });
  const { state } = await at(run, 'Kennel'), { season } = state;
  tap('end');
  expect(state.phase === 'work' && state.season === season ? 'work' : 'on').toBe(then);
  if (then === 'work') expect(screen.getByTestId('end')).toHaveTextContent('Leave the truffles?');
});
it('says of no bare block that it was searched, though an older game counted them all', async () => {
  const run = fresh(), bare = run.blocks[19], full = run.blocks.find((block) => block.tree !== null);
  if (bare === undefined || full === undefined) throw new Error('no such blocks');
  Object.assign(bare, { tree: null, stock: null, planted: null, roots: 0, unsoured: 0, room: 0, rival: 0, brule: false, flies: false, last: null });
  Object.assign(run, { hunted: run.blocks.map(({ id }) => id), sold: true, crop: null });
  await at(run);
  const frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
  act(() => { frame(0); });
  const { searched } = StageStub.last.drawOrchard.mock.lastCall?.[1] as { searched: ReadonlyMap<number, string> };
  expect([searched.has(full.id), searched.has(bare.id)]).toEqual([true, false]);
  expect(screen.getByTestId(`block-${full.id}`)).toHaveTextContent(/searched this winter/);
  expect(screen.getByTestId(`block-${bare.id}`)).not.toHaveTextContent(/searched/);
});
it.each([['old enough by then', 0, true], ['planted again this winter', 1, false]])('promises another search next winter only of trees that are %s', async (_, young, again) => {
  const run = fresh(), block = run.blocks.find(({ tree }) => tree !== null);
  if (block === undefined) throw new Error('nothing planted');
  Object.assign(run, { hunted: [block.id] });
  Object.assign(block, { tree: 'hazel', planted: young === 0 ? 0 : run.season, last: { at: run.season, kg: 0.4, way: 'hire' } });
  await at(run);
  click('Ground'); tap(`block-${block.id}`);
  expect(screen.getByTestId('searched').textContent).toBe(`Searched this winter: 0.4 kg.${again ? ' Again next winter.' : ''}`);
});
it.each([['biscotti', 'Anything Biscotti found still counts.'], ['mudge', 'Anything Mudge found still counts.'], ['piglet', 'Anything Piglet found still counts.']] as const)('says after a morning with %s who found something, and that it is over', async (who, words) => {
  const run = Object.assign(fresh(), who === 'biscotti' ? {} : { dog: newDog(who) }), { game } = await at(run, 'Kennel');
  tap(who === 'biscotti' ? 'way-hire' : 'way-mudge'); tap(`block-${giving({ ...run, crop: null })}`); tap('setout');
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  const { hunt } = game.outing as Outing, sheet = (truffles: Hunt['truffles'], grades: Hunt['grades']): string | null => { Object.assign(hunt, { over: true, truffles, grades }); act(() => { game.seeFresh(); }); return screen.getByRole('dialog', { name: 'The basket' }).textContent; }, one = hunt.truffles.slice(0, 1);
  expect(one).toHaveLength(1);
  expect(sheet(one, [])).toBe(`The morning is overNone by your own hand. ${words}Weigh it`);
  expect(sheet([], [])).toBe(`The morning is overNothing this time. The ${sortOf(who)} enjoyed it anyway.Home`);
  expect(sheet(one, ['extra'])).toMatch(/^That was all of it.*Only this block was searched\. It is done for this winter\.Weigh it$/);
});
it('says that no black truffle came of a block that gave only the other one, and not that nothing did', async () => {
  const run = Object.assign(fresh(), { crop: null }), id = giving(run), block = run.blocks[id];
  Object.assign(block ?? {}, { roots: 0, rival: 90 });
  const { state } = await at(run, 'Kennel'), name = nameOf(id);
  tap('way-rake'); tap(`block-${id}`); tap('setout'); past();
  expect([state.crop?.black, (state.crop?.rival ?? 0) > 0]).toEqual([0, true]);
  expect(screen.getByTestId('found').textContent).toBe(`No black truffle in ${name} this time. That happens. No ripe black truffle in the basket.`);
  expect(screen.getByTestId(`block-${id}`)).toHaveTextContent(/searched this winter, no black truffle, done for this winter/);
  click('Ground'); wait(); tap(`block-${id}`);
  expect(screen.getByTestId('searched').textContent).toMatch(/^Searched this winter: no black truffle\. Raked/);
});

it('takes ten letters of any script for a name, and leaves one alone that is still being put together', async () => {
  await at(orchard({ cash: 9_000 }), 'Kennel'); tap('rename'); wait(); const field = (): HTMLInputElement => screen.getByTestId('called'), type = (value: string): string => { fireEvent.change(field(), { target: { value } }); return field().value; }, DOG = '\u{1F415}';
  expect(field()).not.toHaveAttribute('maxlength'); expect(type(DOG.repeat(10))).toBe(DOG.repeat(10)); expect(type(DOG.repeat(11))).toBe(DOG.repeat(10));
  // As a browser has it: the caret stands after what was typed or pasted.
  const put = (value: string, caret: number): readonly [string, number | null] => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field(), value); field().setSelectionRange(caret, caret); fireEvent.input(field()); return [field().value, field().selectionStart]; };
  expect(type('Wilhelmina')).toBe('Wilhelmina'); expect(put('Wilhhelmina', 5)).toEqual(['Wilhelmina', 4]); expect(put('WilXYZhelmina', 6)).toEqual(['Wilhelmina', 3]);
  expect(put('Bartholomew the dog', 19)).toEqual(['Bartholome', 10]); expect(type('Wilma')).toBe('Wilma'); expect(put('WiXXXXXXXXXXlma', 12)).toEqual(['WiXXXXXlma', 7]); expect(put('Bartholomew the china', 21)).toEqual(['Bartholome', 10]);
  // What nobody sees takes no room from what can be seen.
  expect(put('\u200BWil\u200B\u200Bhelmina', 13)[0]).toMatch(/Wil.*helmina$/); tap('named'); wait(); expect(screen.getByTestId('puppy')).toHaveTextContent('Wilhelmina'); tap('rename'); wait(); expect(put(`${'\u200B'.repeat(12)}Bartholomew`, 23)).toEqual(['Bartholome', 10]); expect(type('Wil')).toBe('Wil');
  // The caret may stand inside a picture that is put together from several. That stays whole, or goes whole.
  const FLIER = '\u{1F469}\u200D\u{1F680}'; expect(put(`${FLIER}abcdefgh`, 2)).toEqual(['abcdefgh', 0]); expect(put(`ab${FLIER}cdefghij`, 7)).toEqual(['abcdefghij', 2]); expect(put(`Wilhelmin${FLIER}`, 14)).toEqual(['Wilhelmin', 9]); expect(put(`a\u200Bb${FLIER}cdefghijk`, 5)).toEqual(['acdefghijk', 1]); expect(type('Wil')).toBe('Wil');
  type('한나한나한나한나한'); fireEvent.compositionStart(field()); fireEvent.input(field(), { target: { value: '한나한나한나한나한ㄴㅏㅁ' }, isComposing: true }); expect(field().value).toBe('한나한나한나한나한ㄴㅏㅁ');
  fireEvent.input(field(), { target: { value: '한나한나한나한나한남' }, isComposing: true }); fireEvent.compositionEnd(field()); expect(field().value).toBe('한나한나한나한나한남');
  fireEvent.compositionStart(field()); fireEvent.input(field(), { target: { value: '한나한나한나한나한남가' }, isComposing: true }); fireEvent.compositionEnd(field()); expect(field().value).toBe('한나한나한나한나한남');
});
it('cuts a name between its signs, wherever the caret stands, and leaves nothing for the save to take out', async () => {
  const run = orchard({ cash: 9_000 }); await at(run, 'Kennel'); tap('rename'); wait(); const field = (): HTMLInputElement => screen.getByTestId('called');
  const put = (value: string, caret: number): readonly [string, number] => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field(), ''); fireEvent.input(field()); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field(), value); field().setSelectionRange(caret, caret); fireEvent.input(field()); return [field().value, field().selectionStart ?? -1]; };
  const CLEF = '\u{1D11E}', UNSEEN = '\u{1D173}', FLAG = '\u{1F1F3}\u{1F1FF}', KEY = '1\uFE0F\u20E3', HAND = '\u{1F44B}\u{1F3FD}', FLIER = '\u{1F469}\u200D\u{1F680}', COMBINED = 'e\u0301';
  // The first half of what nobody sees here is the first half of the clef too.
  expect(put(`AX${UNSEEN}${CLEF}BCDEFGHI`, 4)).toEqual([`A${CLEF}BCDEFGHI`, 1]);
  expect(put(`Wilhelmin${FLAG}`, 13)).toEqual(['Wilhelmin', 9]); expect(put(`Wilhelmi${FLAG}`, 12)).toEqual([`Wilhelmi${FLAG}`, 12]); expect(put(`${FLAG}Wilhelmin`, 2)).toEqual(['Wilhelmin', 0]);
  // Whatever is left are signs that were there, in their order, and as many as fit.
  const SIGNS = ['A', UNSEEN, CLEF, FLAG, '\u200B', KEY, HAND, FLIER, COMBINED, 'b', FLAG, UNSEEN, CLEF, 'c'];
  for (let from = 0; from < SIGNS.length; from += 1) {
    const signs = [...SIGNS.slice(from), ...SIGNS.slice(0, from)], text = signs.join(''), seen = signs.filter((one) => one !== UNSEEN && one !== '\u200B');
    for (let caret = 0; caret <= text.length; caret += 1) {
      const [name, at] = put(text, caret), says = `${String(from)} ${String(caret)}`; let rest = name;
      for (const one of seen) if (rest.startsWith(one)) rest = rest.slice(one.length);
      expect(rest, says).toBe(''); expect(Array.from(name).length, says).toBeLessThanOrEqual(NAME_MOST); expect(nameFor('mudge', name), says).toBe(name); expect(at >= 0 && at <= name.length && Array.from(name.slice(0, at)).join('') === name.slice(0, at), says).toBe(true);
    }
  }
  // A browser that knows nothing of signs still halves no letter.
  vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined }); try { expect(put(`AX${UNSEEN}${CLEF}BCDEFGHI`, 4)).toEqual([`A${CLEF}BCDEFGHI`, 1]); } finally { vi.unstubAllGlobals(); }
});
it('says of a wish that it is done, and what that hangs on', async () => {
  const run = reach((s) => s.phase === 'work' && s.season === 5); run.wild.visit = null; run.wishes = { open: [{ id: 'soil', since: 4, count: 0 }, { id: 'both', since: 4, count: 0 }], done: [], gone: [], half: false }; const trees = run.blocks.filter(({ tree }) => tree !== null); if (trees[0] === undefined || trees.length < 2) expect.fail('two trees'); trees.forEach((block, i) => { block.tree = i === 0 ? 'oak' : 'hazel'; }); for (const block of run.blocks.slice(0, 3)) block.known.ph = { value: 7.5, at: 5, added: 0 };
  await at(run);
  tap('wishes'); wait(); expect(screen.getByTestId('wish-soil')).toHaveTextContent('Done. The thanks come as the season ends.'); expect(screen.getByTestId('wish-both')).toHaveTextContent('Done, as long as those trees stay. The thanks come as the season ends.');
});
it('brings a companion home with one tap by the name to start with, or by another, which the Kennel can change', async () => {
  const { game, state } = await at(orchard({ cash: 9_000 }), 'Kennel');
  tap('who-beagle'); expect(screen.getByTestId('puppy')).toHaveTextContent('Bring Waffles home$2,500');
  tap('rename'); wait(); const field = (): HTMLInputElement => screen.getByTestId('called'); expect([screen.getByRole('heading', { level: 2 }).textContent, field().value]).toEqual(['A name', 'Waffles']);
  fireEvent.change(field(), { target: { value: '  Biscuit   Thief ' } }); tap('named'); wait();
  expect(game.beside).toBeNull(); expect(screen.getByTestId('puppy')).toHaveTextContent('Bring Biscuit Th home$2,500'); tap('who-piglet'); expect(screen.getByTestId('puppy')).toHaveTextContent('Bring Piglet home');
  tap('who-beagle'); wait(); tap('puppy'); wait(); expect([state.dog?.name, state.dog?.called]).toEqual(['beagle', 'Biscuit Th']);
  const { cash, labour } = state; tap('rename'); wait(); fireEvent.change(field(), { target: { value: 'Nobody' } }); tap('unnamed'); wait(); expect(state.dog?.called).toBe('Biscuit Th');
  tap('rename'); wait(); fireEvent.change(field(), { target: { value: ' ' } }); fireEvent.submit(field()); wait(); expect([state.dog?.called, state.cash, state.labour]).toEqual(['Waffles', cash, labour]);
});

it('hears of its own save from other windows, by the name that the store keeps it under, and of no other', async () => {
  const kept = store({ note: 'old' }), game = new Game(kept, 'another'); render(<App game={game} />); await screen.findByTestId('start');
  kept.text = JSON.stringify({ ...kept.profile(), note: 'later' });
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); }); expect(game.profile.note).toBe('old');
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'another' })); }); expect(game.profile.note).toBe('later');
});
