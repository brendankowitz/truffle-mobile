/** The animal that comes by, from its place on the land to the Almanac, by its buttons. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KINDS } from '@game/content';
import { marksOf, momentsOf, worthOf } from '@game/photo';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { PAGES } from '../../story/almanac';
import { ASKS } from '../../story/farm';
import { App } from '../App';
import { reach, StageStub, store, stubMedia, type Kept, type Laid } from '../drive.testkit';
import { Game } from '../Game';
import { STAYS } from '../camera';
import { KIND_WORDS } from '../../story/visits';
import { huntOn, momentWords } from '../words';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
// No picture ever arrives in jsdom. What becomes of one that is late or missing is in Shy.test.tsx.
vi.mock('../wild', async (load) => ({ ...await load<typeof import('../wild')>(), fetchWild: () => Promise.resolve() }));
let clock = 0;
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const tap = (testid: string): void => { clock += 600; fireEvent.click(screen.getByTestId(testid)); }, there = (testid: string): boolean => screen.queryByTestId(testid) !== null;
const SEEDS = Array.from({ length: 5_000 }, (_, i) => i), seedOf = (will: (seed: number) => boolean): number => SEEDS.find(will) ?? -1, shows = (seed: number, at: number): ReturnType<typeof momentsOf>[number] => momentsOf(seed)[at] as ReturnType<typeof momentsOf>[number];
async function met(seed: number, more: Laid = {}, change: (state: GameState) => void = () => undefined): Promise<{ game: Game; kept: Kept; state: GameState }> {
  const run = newGame(5); run.season = 1; run.wild.visit = { kind: 'weka', seed }; change(run);
  const kept = store({ run, ...more }), game = new Game(kept); render(<App game={game} />); await screen.findByTestId('start'); tap('continue');
  return { game, kept, state: game.state as GameState };
}
/** So much time on the canvas. */
const pass = (seconds: number): void => { const [frame] = StageStub.last.onFrame.mock.calls[0] as [(seconds: number) => void]; act(() => { for (let left = seconds; left > 1e-6; left -= 0.1) frame(Math.min(0.1, left)); }); };

describe('an animal on the land', () => {
  it('has a name, and nothing comes of looking at its card', async () => {
    const { state } = await met(3), before = structuredClone(state); expect(screen.getByTestId('visitor')).toHaveAccessibleName('A weka by the edge of the orchard');
    tap('visitor'); expect(screen.getByRole('dialog', { name: 'A weka' })).toBeVisible(); expect(screen.getByRole('dialog')).toHaveTextContent('If you put the camera down without a picture, it goes on its way.'); tap('let-be'); expect(there('visitor')).toBe(true); expect(state).toEqual(before);
  });
  it('is a line above the jobs where the land has no room for it, only while it can be seen, and opens the same card', async () => {
    const { game, state } = await met(3); expect(there('passing')).toBe(false); StageStub.last.perch.mockReturnValue(null as never); act(() => { game.go('ground'); });
    expect(there('visitor')).toBe(false); expect(screen.getByTestId('passing')).toHaveAccessibleName('A weka has come by'); expect(screen.getByTestId('passing').compareDocumentPosition(screen.getByTestId('job-lime')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    tap('passing'); expect(screen.getByRole('dialog', { name: 'A weka' })).toBeVisible(); tap('let-be'); expect(screen.getByTestId('passing')).toHaveFocus();
    for (const [away, back] of [[() => { game.hold('lime'); }, () => { game.hold(null); }], [() => { game.lift(); }, () => { game.lift(); }], [() => { game.tapBlock(4); }, () => { game.look(null); }]] as const) { act(away); expect(there('passing')).toBe(false); act(back); expect(there('passing')).toBe(true); }
    // In the other tabs it stands in for the advice, but not for the warning of whoever is overdrawn.
    for (const its of ['farm', 'kennel', 'bank'] as const) { act(() => { game.go(its); }); expect(screen.getAllByTestId('passing')).toHaveLength(1); expect(there('advice')).toBe(false); }
    const { cash } = state; act(() => { state.cash = -5; game.go('bank'); }); expect([there('passing'), there('advice')]).toEqual([false, true]); act(() => { state.cash = cash; game.go('bank'); }); tap('passing'); expect(screen.getByRole('dialog', { name: 'A weka' })).toBeVisible(); tap('let-be');
    act(() => { state.wild.visit = null; game.go('ground'); }); expect(there('passing')).toBe(false);
  });
  it('goes before a new page and a question of the farm, which wait, and takes the room that they would', async () => {
    const { game, state } = await met(3), asks = vi.spyOn(game, 'asks', 'get').mockReturnValue('shelf'), under = (): string => document.querySelector('.instead [aria-hidden=true].advice')?.textContent ?? ''; StageStub.last.perch.mockReturnValue(null as never);
    for (const its of ['farm', 'kennel', 'bank'] as const) { act(() => { game.go(its); }); expect([there('passing'), there('asks')]).toEqual([true, false]); expect(under()).toBe(ASKS.shelf.about + ASKS.shelf.line); }
    game.fresh = 'soil'; act(() => { game.go('farm'); }); expect(there('passing')).toBe(true); expect(screen.queryByRole('button', { name: /New in the Almanac/ })).toBeNull(); expect(under()).toBe(`New in the Almanac${PAGES.soil.title}`);
    // On the Ground it has a line of its own, so nothing has to wait there.
    act(() => { game.go('ground'); }); expect(there('passing')).toBe(true); expect(screen.getByRole('button', { name: /New in the Almanac/ })).toBeVisible();
    act(() => { state.wild.visit = null; game.go('farm'); }); expect(screen.getByRole('button', { name: /New in the Almanac/ })).toBeVisible(); game.fresh = null; act(() => { game.go('bank'); }); expect(there('asks')).toBe(true);
    // The question does not stand before the warning of whoever is overdrawn either.
    act(() => { state.cash = -5; game.go('farm'); }); expect([there('asks'), there('advice')]).toEqual([false, true]); asks.mockRestore();
  });
  it('leaves the advice alone in every tab while it is seen on the land', async () => {
    const { game } = await met(3); for (const its of ['ground', 'farm', 'kennel', 'bank'] as const) { act(() => { game.go(its); }); expect([there('visitor'), there('passing'), there('advice')]).toEqual([true, false, true]); expect(screen.getByTestId('advice')).not.toBeEmptyDOMElement(); expect(document.querySelector('.instead')).toBeNull(); }
  });
  it('has the focus again after its card, and without it that goes on to the work', async () => {
    await met(3, { settings: { ...store().profile().settings, patient: true } }); tap('visitor'); tap('let-be'); expect(screen.getByTestId('visitor')).toHaveFocus();
    tap('visitor'); tap('aim'); tap('shoot'); tap('keep'); expect(there('visitor')).toBe(false); expect(document.activeElement).toHaveClass('panel');
  });
  it('leaves the focus on the work in the Kennel too, in a winter with a wish and no basket yet', async () => {
    const { game } = await met(3, { settings: { ...store().profile().settings, patient: true } }, (run) => { Object.assign(run, reach((one) => one.phase === 'work' && one.crop === null && huntOn(one)), { wild: run.wild }); run.wishes = { open: [{ id: 'named', since: 0, count: 0 }], done: [], gone: [], half: false }; }); act(() => { game.go('kennel'); }); expect(there('way-rake')).toBe(true);
    tap('visitor'); tap('aim'); tap('shoot'); tap('keep'); expect(there('visitor')).toBe(false); expect(document.activeElement).toHaveClass('panel');
  });
  it('is not there without one, or while blocks are picked, or below the grass', async () => { const { game, state } = await met(3); act(() => { game.hold('lime'); }); expect(there('visitor')).toBe(false); act(() => { game.hold(null); game.lift(); }); expect(there('visitor')).toBe(false); act(() => { game.lift(); }); expect(there('visitor')).toBe(true); act(() => { state.wild.visit = null; game.go('farm'); }); expect(there('visitor')).toBe(false); });
});
describe('the camera', () => {
  it('goes from moment to moment by itself, and after the last there is no picture and no loss', async () => {
    const { state } = await met(3, { settings: { ...store().profile().settings, calm: false } }), { cash, labour } = state; tap('visitor'); tap('aim');
    for (let at = 0; at < 8; at += 1) { expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, at))); if (at === 7) expect(screen.getByTestId('moment')).toHaveTextContent('It is about to go.'); pass(STAYS + 0.01); }
    expect(screen.getByRole('dialog', { name: 'No picture' })).toHaveTextContent('It had seen enough of you. Another time.'); tap('keep'); expect([state.cash, state.labour, state.wild.visit]).toEqual([cash, labour, null]); expect(there('visitor')).toBe(false);
  });
  it.each([['calm', 'calm'], ['patient animals', 'patient']] as const)('waits for whoever has %s on', async (_, key) => { await met(3, { settings: { ...store().profile().settings, calm: false, [key]: true } }); tap('visitor'); tap('aim'); pass(60); expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, 0))); tap('wait'); expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, 1))); });
  it('can be told to wait, and to go on', async () => { await met(3, { settings: { ...store().profile().settings, calm: false } }); tap('visitor'); tap('aim'); expect(there('wait')).toBe(false); tap('still'); pass(60); expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, 0))); tap('still'); pass(STAYS); expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, 1))); });
  it('takes no second tap at once for another moment', async () => { await met(3); tap('visitor'); tap('aim'); tap('wait'); fireEvent.click(screen.getByTestId('wait')); expect(screen.getByTestId('moment')).toHaveTextContent(momentWords('weka', shows(3, 1))); });
  it('takes a picture of what is seen, sells it, and keeps it for the Almanac', async () => {
    const seed = seedOf((one) => { const first = shows(one, 0), then = shows(one, 1); return !first.wary && then.whole && then.facing && then.doing; }), { state, kept } = await met(seed), { cash, labour } = state;
    tap('visitor'); tap('aim'); tap('nearer'); expect(screen.getByTestId('nearer')).toBeDisabled(); tap('wait'); tap('shoot');
    expect(screen.getByTestId('paid')).toHaveTextContent('The paper takes it: $160. The stand sells postcards of it: $20.'); expect(screen.getByText(/^Close/, { selector: 'li' })).toHaveTextContent('yes'); expect([state.cash, state.labour]).toEqual([cash + 180, labour]); expect(kept.profile().photos.weka).toEqual({ marks: 4, seed, at: 1, close: true, place: 'gisborne' });
    tap('keep'); expect(there('visitor')).toBe(false); clock += 600; fireEvent.click(screen.getByRole('button', { name: 'Almanac' })); expect(screen.getByRole('heading', { name: 'Weka' })).toBeVisible(); expect(screen.getByText(/1 of 18\./)).toBeVisible();
  });
  it('loses the animal by a step while it looks up, and says so', async () => { const { state } = await met(seedOf((one) => shows(one, 0).wary)); tap('visitor'); tap('aim'); tap('nearer'); expect(screen.getByRole('dialog', { name: 'No picture' })).toHaveTextContent('It looked straight at you, and you moved.'); expect(state.wild).toMatchObject({ visit: null, photos: {} }); });
  it('says what a second picture brings', async () => {
    const seed = seedOf((one) => { const marks = marksOf(one, { nearer: null, at: 0 }); return marks !== null && worthOf(marks) === 2; });
    for (const [had, says] of [[1, 'The paper takes it, and pays for what is better than before: $40.'], [2, 'as good as this one']] as const) { const { state } = await met(seed, {}, ({ wild }) => { wild.photos.weka = { marks: had, seed: 1, at: 1, close: false, place: 'gisborne' }; }); tap('visitor'); expect(screen.getByRole('dialog')).toHaveTextContent(`has ${had} of the four`); tap('aim'); tap('shoot'); expect(screen.getByTestId('paid')).toHaveTextContent(says); expect(state.wild.photos.weka?.marks).toBe(2); cleanup(); }
  });
  it('is put down only by whoever is asked and says so, and then the animal goes', async () => { const { state } = await met(3); tap('visitor'); tap('aim'); tap('leave'); expect(screen.getByTestId('leave')).toHaveTextContent('It goes too'); expect(state.wild.visit).not.toBeNull(); tap('leave'); expect(state.wild.visit).toBeNull(); expect(there('visitor')).toBe(false); expect(there('shoot')).toBe(false); });
  it('draws every kind in every moment', async () => { const { game, state } = await met(3); for (const kind of KINDS) { act(() => { state.wild.visit = { kind, seed: 3 }; game.meet(); game.aim(); }); for (let at = 0; at < 7; at += 1) { expect(document.querySelector('.view .wild')).not.toBeNull(); act(() => { game.waitMoment(); }); } act(() => { game.putAway(); }); } });
});

it('has behind it what lies at the place where it is taken, in the finder and in the print', async () => {
  await met(SEEDS[0] ?? 0); tap('visitor'); tap('aim');
  const behind = (): string => document.querySelector<HTMLElement>('.view')?.style.getPropertyValue('--behind') ?? '';
  expect(behind()).toContain('wild-back-gisborne'); tap('shoot'); expect(behind()).toContain('wild-back-gisborne');
});
it.each(KINDS)('stands a %s on a post only if it sits on a branch, which nothing else holds up', async (kind) => {
  await met(1, {}, ({ wild }) => { wild.visit = { kind, seed: 1 }; }); expect(there('post')).toBe(KIND_WORDS[kind].on === 'branch'); tap('visitor'); expect(there('aim')).toBe(true);
});
it('leaves out the name of the animal where the header would cover it, and is still there to be tapped', async () => {
  await met(1); expect(screen.getByTestId('visitor')).toHaveTextContent('A weka'); cleanup();
  const place = vi.spyOn(Game.prototype, 'perch').mockReturnValue({ x: 40, y: 150, named: false, above: 0, scale: 0.86 }); await met(1); expect(screen.getByTestId('visitor')).toHaveTextContent(/^$/); expect(screen.getByRole('button', { name: 'A weka by the edge of the orchard' })).toBeVisible();
  cleanup(); place.mockReturnValue(null); await met(1); expect(there('visitor')).toBe(false);
});
it('stays behind with the orchard that is left, and its camera too', async () => {
  const { game } = await met(3); tap('visitor'); tap('aim'); expect(game.visit).not.toBeNull(); act(() => { game.title(); }); expect(game.visit).toBeNull(); expect(there('shoot')).toBe(false); tap('continue'); expect(there('shoot')).toBe(false); expect(there('visitor')).toBe(true);
});
