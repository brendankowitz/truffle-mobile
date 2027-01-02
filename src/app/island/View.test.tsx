/** The evening on the island as it is played, from the title and back to it, with an orchard beside it. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BLOCKS } from '@game/content';
import { newDog } from '@game/cards';
import { answerOf, dig, lift, newEvening, seen, type Evening } from '@game/island';
import { newGame } from '@game/newGame';
import { newProfile, type Profile } from '@progress/profile';
import { Island as Picture } from '@render/Island';
import { App } from '../App';
import { StageStub, store, stubMedia, stubPhone, type Kept } from '../drive.testkit';
import { Game } from '../Game';
import { offline } from '../offline';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
const net = vi.hoisted(() => ({ down: false, slow: null as Promise<object> | null }));
vi.mock('./piece', () => ({ fetchPiece: () => net.slow ?? (net.down ? Promise.reject(new Error('no net')) : import('./index')) }));
// No picture ever arrives in jsdom.
vi.mock('../wild', async (load) => ({ ...await load<typeof import('../wild')>(), fetchWild: () => Promise.resolve() }));
let clock = 0;
const wait = (): void => { clock += 600; };
/** What opens the island. */
const WON = { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 21, wins: 1 }, canterbury: { bestKg: 31, wins: 1 }, manjimup: { bestKg: 31, wins: 1 } } as const;
const RUN = { ...newGame(5), season: 0, dog: newDog() };
beforeEach(() => { stubMedia(); clock = 1000; net.down = false; net.slow = null; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { offline.leaving = null; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const stage = { openEvening: vi.fn<(place: object, who: string, still: boolean) => Promise<void>>(), drawEvening: vi.fn() };
const tap = (id: string): void => { wait(); fireEvent.click(screen.getByTestId(id)); };
const toCard = async (game: Game): Promise<void> => { await screen.findByTestId('start'); act(() => { game.turnTo('cabbage'); }); };
async function there(more: Partial<Profile> & { run?: typeof RUN | null } = {}): Promise<{ game: Game; kept: Kept; pass: (seconds: number) => void }> {
  const kept = store({ run: RUN, feats: WON, ...more }), game = new Game(kept); render(<App game={game} />); await toCard(game);
  stage.openEvening.mockReset().mockResolvedValue(); Object.assign(StageStub.last, stage);
  const frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
  tap('start'); await screen.findByTestId('arrive');
  return { game, kept, pass: (seconds) => { act(() => { for (let past = 0; past < seconds; past += 0.1) frame(0.1); }); } };
}
const walk = async (more: Parameters<typeof there>[0] = {}): Promise<Awaited<ReturnType<typeof there>>> => { const all = await there(more); tap('arrive'); await screen.findByTestId('dig'); if (screen.queryByTestId('read') !== null) tap('read'); return all; };
const evening = (kept: Kept): Evening => kept.profile().island.evening ?? expect.fail('no evening');
const FREE = Array.from({ length: BLOCKS }, (_, at) => at);
/** Where a truffle lies, by playing the field to its end. */
const lies = (from: Evening): number[] => { let now = from; while (!seen(now).over) now = seen(now).lifting !== null ? lift(now, false) : dig(now, FREE.find((at) => seen(now).holes.every((hole) => hole.at !== at)) ?? 0); return (answerOf(now) ?? []).map(({ at }) => at).filter((at) => seen(from).holes.every((hole) => hole.at !== at)); };
const bare = (from: Evening): number => FREE.find((at) => !lies(from).includes(at) && seen(from).holes.every((hole) => hole.at !== at)) ?? -1;
const digAt = (at: number): void => { tap(`patch-${at}`); tap('dig'); };
const on = (seed: number): Partial<Profile> => ({ island: { ...newProfile().island, evening: newEvening(seed) } });
const runs = (kept: Kept): string => JSON.stringify({ ...kept.profile(), island: null });

describe('the way there and back', () => {
  it('says that none of it is true, has the companion of the orchard along, and saves nothing before somebody looks around', async () => {
    const { kept } = await there(); expect(screen.getByRole('dialog')).toHaveTextContent('Tall tale'); expect(screen.getByRole('dialog')).toHaveTextContent('So Mudge lies down beside the pot'); expect(kept.profile().island.evening).toBeNull();
    tap('arrive'); await screen.findByTestId('read'); expect(stage.openEvening).toHaveBeenCalledWith(Picture, 'mudge', true); expect(evening(kept).digs).toEqual([[]]); expect(screen.getByRole('dialog')).toHaveTextContent(/Whoever has more truffles after three fields has won\..*A bare ring means/); expect(screen.getByTestId('read')).toHaveTextContent('To the field');
  });
  it('has Biscotti along where nobody lives at the orchard', async () => { await there({ run: null }); expect(screen.getByRole('dialog')).toHaveTextContent('So Biscotti lies down'); });
  it('says so where the pictures do not come, and can be tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); await there(); stage.openEvening.mockRejectedValueOnce(new Error('no net')); tap('arrive'); expect(await screen.findByRole('alert')).toHaveTextContent('The pictures of the island did not come.');
    tap('arrive'); await screen.findByTestId('read');
  });
  it('stays at the title, under its cover, when its piece comes while the page is about to start afresh', async () => {
    const again = window.again = vi.fn(), game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game);
    let come: (piece: object) => void = () => undefined; net.slow = new Promise((yes) => { come = yes; }); tap('start'); expect(game.setsOut).toBe(true);
    act(() => { offline.again(); }); expect(again).toHaveBeenCalledOnce(); await act(async () => { come(await import('./index')); }); await waitFor(() => { expect(game.setsOut).toBe(false); });
    expect(game.screen).toBe('title'); expect(game.evening).toBeNull(); expect(screen.getByText('One moment', { selector: '.over *' })).toBeInTheDocument(); expect(screen.getByTestId('start').closest('[inert]')).not.toBeNull();
  });
  it.each([['by swipe', false], ['by keys', true]] as const)('takes nobody there who has gone to another card while its piece was on the way, %s, and opens at once for the next tap', async (_, keys) => {
    const game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game);
    let come: (piece: object) => void = () => undefined; net.slow = new Promise((yes) => { come = yes; }); tap('start'); expect(game.setsOut).toBe(true);
    if (keys) fireEvent.keyDown(screen.getByTestId('place-cabbage'), { key: 'ArrowLeft' }); else act(() => { game.swipe(true); game.turnTo('quercy'); game.swipe(false); });
    expect(game.card).toBe('quercy'); expect(screen.getByTestId('start')).toHaveTextContent('Open the gate'); await act(async () => { come(await import('./index')); }); await waitFor(() => { expect(game.setsOut).toBe(false); });
    expect([game.screen, game.evening, game.card, game.evenings]).toEqual(['title', null, 'quercy', 0]); act(() => { game.turnTo('cabbage'); }); expect(screen.getByTestId('start')).toHaveTextContent(/^To the island$/); expect(screen.getByTestId('start')).toBeEnabled(); tap('start'); await screen.findByTestId('arrive');
  });
  it('waits for a row of cards that still moves, and goes by the card at which it ends', async () => {
    for (const ends of ['cabbage', 'canterbury'] as const) {
      const game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game); let come: (piece: object) => void = () => undefined; net.slow = new Promise((yes) => { come = yes; }); tap('start');
      act(() => { game.swipe(true); }); await act(async () => { come(await import('./index')); await Promise.resolve(); }); expect([game.screen, game.setsOut]).toEqual(['title', true]);
      act(() => { game.turnTo(ends); game.swipe(false); }); await waitFor(() => { expect(game.setsOut).toBe(false); }); expect(game.screen).toBe(ends === 'cabbage' ? 'evening' : 'title'); cleanup();
    }
  });
  it('says so on its own card where its piece did not come while another one was looked at', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); const game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game); let fail = (): void => undefined; net.slow = new Promise((_, no) => { fail = () => { no(new Error('no net')); }; }); tap('start');
    act(() => { game.turnTo('gisborne'); }); await act(async () => { fail(); await Promise.resolve(); }); await waitFor(() => { expect(game.setsOut).toBe(false); }); expect(screen.queryByText('The island did not come')).toBeNull(); act(() => { game.turnTo('cabbage'); }); expect(screen.getByTestId('start')).toHaveTextContent('Try againThe island did not come');
  });
  it('is not opened over what another window has saved while its piece was on the way', async () => {
    const kept = store({ run: RUN, feats: WON }), game = new Game(kept); render(<App game={game} />); await toCard(game); let come: (piece: object) => void = () => undefined; net.slow = new Promise((yes) => { come = yes; }); tap('start');
    const text = JSON.stringify({ ...kept.profile(), note: 'later' }); kept.text = text; act(() => { window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: text })); }); await act(async () => { come(await import('./index')); }); await waitFor(() => { expect(game.setsOut).toBe(false); });
    expect([game.screen, game.evening, game.card, game.profile.note]).toEqual(['title', null, 'gisborne', 'later']);
  });
  it('says at the title that its piece of the program did not come, and has the page begin anew to try again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); const again = window.again = vi.fn(), game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game);
    net.down = true; tap('start'); await waitFor(() => { expect(screen.getByTestId('start')).toHaveTextContent('Try againThe island did not come'); }); expect(screen.getByText('The island did not come', { selector: '[role=status]' })).toBeInTheDocument(); expect(game.screen).toBe('title'); expect(again).not.toHaveBeenCalled();
    // Of an orchard that is not true.
    act(() => { game.turnTo('gisborne'); }); expect(screen.queryByText('The island did not come')).toBeNull(); expect(screen.getByTestId('start')).not.toHaveTextContent('Try again'); act(() => { game.turnTo('cabbage'); });
    tap('start'); expect(again).toHaveBeenCalledExactlyOnceWith(false); expect(game.evenings).toBe(1);
    // It can take ten seconds until the page goes. What somebody began meanwhile could be lost with it.
    expect(screen.getByText('One moment').closest('[role=status]')).toBeInTheDocument(); for (const button of screen.getAllByRole('button', { hidden: true })) expect(button.closest('[inert]'), button.textContent).not.toBeNull(); tap('start'); expect(again).toHaveBeenCalledOnce();
  });
  it('does not take a tap on the way there while it could do nothing with it, and says that the evening is coming', async () => {
    const game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game); const gate = screen.getByTestId('start'); expect(gate).toBeEnabled(); act(() => { game.arrival = 'coming'; game.write(''); }); expect(gate).toBeDisabled(); act(() => { game.arrival = 'here'; game.write('mine'); }); expect(gate).toBeEnabled();
    let come = (): void => undefined; net.slow = new Promise((_, no) => { come = () => { no(new Error('no net')); }; }); vi.spyOn(console, 'error').mockImplementation(() => undefined); gate.focus(); tap('start');
    expect(gate).toHaveTextContent(/^One moment$/); expect(gate).toHaveAttribute('aria-disabled', 'true'); tap('start'); expect(gate).toHaveFocus(); await act(async () => { come(); await Promise.resolve(); }); await waitFor(() => { expect(gate).toHaveTextContent('Try again'); }); expect(gate).not.toHaveAttribute('aria-disabled'); expect(gate).toHaveFocus(); expect(game.evenings).toBe(1);
  });
  it('gives the way there up after ten seconds without an answer, and can then be tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); const game = new Game(store({ run: RUN, feats: WON })); render(<App game={game} />); await toCard(game); vi.useFakeTimers();
    try { net.slow = new Promise(() => undefined); tap('start'); await act(() => vi.advanceTimersByTimeAsync(9900)); expect(screen.getByTestId('start')).toHaveTextContent('One moment'); await act(() => vi.advanceTimersByTimeAsync(200)); expect(screen.getByTestId('start')).toHaveTextContent('Try againThe island did not come'); } finally { vi.useRealTimers(); }
  });
  it('keeps whoever goes by keys on the button while the pictures come and when they do not, and puts them on the field that they left', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); const { kept, pass } = await walk(on(5)); digAt(bare(evening(kept))); pass(2); tap('leave'); tap('start'); await screen.findByTestId('arrive');
    let fail = (): void => undefined; stage.openEvening.mockReturnValueOnce(new Promise((_, no) => { fail = () => { no(new Error('no net')); }; })); const button = screen.getByTestId('arrive'); button.focus(); tap('arrive'); expect(button).toHaveAttribute('aria-disabled', 'true'); expect(button).toBeEnabled();
    await act(async () => { fail(); await Promise.resolve(); }); await screen.findByRole('alert'); expect(button).toHaveFocus(); tap('arrive'); expect(await screen.findByTestId('dig')).toHaveFocus();
  });
  it('never has the page begin anew where nothing can be saved, as all that was played is there alone, and says what that would cost', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); const again = window.again = vi.fn(), kept = store({ run: RUN, feats: WON }), game = new Game(kept); render(<App game={game} />); await toCard(game); kept.full = true; act(() => { game.write('mine'); }); expect(game.saves).toBe(false);
    net.down = true; for (const times of [1, 2, 3]) { tap('start'); await waitFor(() => { expect(game.evenings).toBe(times); }); const said = times === 1 ? 'The island did not come' : 'It may come only once this page is loaded again. What is not saved is lost then'; expect(screen.getByTestId('start')).toHaveTextContent(`Try again${said}`); expect(screen.getByText(said, { selector: '[role=status]' })).toBeInTheDocument(); }
    expect(again).not.toHaveBeenCalled(); expect(game.profile.note).toBe('mine'); net.down = false; tap('start'); await screen.findByTestId('arrive'); tap('leave'); expect(screen.getByTestId('start')).toHaveTextContent(/^To the island$/);
  });
  it('goes back to the title at any time, and on again from the same dig', async () => {
    const { game, kept, pass } = await walk(on(5)); digAt(bare(evening(kept))); pass(2); const was = evening(kept); tap('leave'); expect([game.screen, game.evening]).toEqual(['title', null]); expect(StageStub.last.closeHunt).toHaveBeenCalled();
    tap('start'); expect(await screen.findByTestId('arrive')).toHaveTextContent('Go on with the eveningField 1 of 3'); tap('arrive'); await screen.findByTestId('dig'); expect(screen.queryByTestId('read')).toBeNull(); expect(evening(kept)).toEqual(was); expect(screen.getByText(/^5 digs left/)).toBeInTheDocument();
  });
  it('is left where another window has a later game, also while its pictures are on the way', async () => {
    let come = (): void => undefined; const { game, kept } = await there(); stage.openEvening.mockReturnValueOnce(new Promise((done) => { come = done; })); tap('arrive');
    const text = JSON.stringify({ ...kept.profile(), note: 'later' }); kept.text = text; act(() => { window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: text })); }); expect([game.screen, game.evening]).toEqual(['title', null]);
    await act(async () => { come(); await Promise.resolve(); }); expect(kept.profile().island.evening).toBeNull(); expect(kept.profile().note).toBe('later');
  });
  it('has the name of the patch that the keys are on go along when the land moves, as it does when the phone is turned', async () => {
    await walk(on(5)); let x = 100; Object.assign(StageStub.last, { spotOf: () => ({ x, y: 300, up: 40, under: false }) }); const fit = (): void => { act(() => { (StageStub.last.onFit.mock.calls[0]?.[0] as () => void)(); }); }; fit(); act(() => { screen.getByTestId('patch-3').focus(); }); const tag = (): string | undefined => document.querySelector<HTMLElement>('.tag')?.style.left;
    expect(tag()).toBe('100px'); x = 250; fit(); expect(tag()).toBe('250px');
  });
  it('says so where the phone cannot save it', async () => { const { kept, game } = await walk(on(5)); expect(game.saves).toBe(true); kept.full = true; digAt(bare(evening(kept))); expect(game.saves).toBe(false); await waitFor(() => { expect(screen.getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); }); });
  it('changes no orchard, no purse and no star, from the first dig to the last, and brings its page of the Almanac once', async () => {
    const { game, kept, pass } = await walk(on(5)), was = runs(kept);
    for (let field = 0; field < 3; field += 1) { if (screen.queryByTestId('read') !== null) tap('read'); for (let turn = 0; turn < 6 && screen.queryByTestId('next') === null; turn += 1) { digAt(bare(evening(kept))); pass(2); } tap('next'); }
    expect(await screen.findByTestId('again')).toBeInTheDocument(); expect(screen.getByRole('dialog')).toHaveTextContent(/In Mags’s notebook.*The unsolved bit/); const before = JSON.parse(was) as Profile; expect(JSON.parse(runs(kept))).toEqual({ ...before, pages: ['smell'], unread: ['smell'] }); expect(kept.profile().island).toMatchObject({ evening: null, best: 0, evenings: 1 });
    // The puffin is there once. Its picture is kept with those of the animals, and brings nothing.
    tap('aim'); expect(screen.getByRole('dialog', { name: 'The camera' })).toHaveTextContent('A puffin'); tap('shoot'); expect(screen.getByTestId('kept')).toHaveTextContent('none pays for it. It is in your Almanac now.'); expect(screen.getByRole('dialog')).not.toHaveTextContent('$'); tap('keep'); expect(screen.queryByTestId('aim')).toBeNull();
    expect(kept.profile().photos.puffin).toMatchObject({ place: null, at: 0 }); expect(kept.profile().runs).toEqual(before.runs);
    tap('leave'); expect([game.screen, game.card]).toEqual(['title', 'cabbage']); expect(screen.getByTestId('place-cabbage')).toHaveAccessibleName(/^The Island That Smells of Cabbage.*Tall tale\. Your best: 0 of 9$/); act(() => { game.turnTo('gisborne'); }); expect(screen.getByTestId('continue')).toBeInTheDocument();
    // The Almanac has the page, the picture, and Mags's lines.
    wait(); fireEvent.click(screen.getByRole('button', { name: /^Almanac/ })); expect(screen.getByRole('dialog')).toHaveTextContent('Dimethyl sulphide'); expect(screen.getByRole('dialog')).toHaveTextContent('The island is made up.'); expect(screen.getByRole('dialog')).toHaveTextContent(/0 of 18, and one from the island\..*Atlantic puffin/);
    wait(); fireEvent.click(screen.getByRole('tab', { name: /notebook/ })); expect(screen.getByText('The unsolved bit: what were the birds looking at?')).toBeInTheDocument();
  });
  it('has the camera stand still once the phone asks for less movement', async () => {
    const phone = stubPhone(), { game, kept, pass } = await walk({ ...on(5), settings: { ...newProfile().settings, calm: false } });
    for (let field = 0; field < 3; field += 1) { if (screen.queryByTestId('read') !== null) tap('read'); for (let turn = 0; turn < 6 && screen.queryByTestId('next') === null; turn += 1) { digAt(bare(evening(kept))); pass(4); } tap('next'); }
    await screen.findByTestId('aim'); tap('aim'); const camera = game.evening?.on.camera; expect(camera?.still).toBe(false); act(() => { phone(true); }); expect(camera?.still).toBe(true); expect(screen.getByTestId('still')).toHaveAttribute('aria-pressed', 'true'); pass(10); expect(camera?.at).toBe(0);
    tap('still'); pass(2); expect(camera?.at).toBe(1); tap('shoot'); act(() => { phone(false); phone(true); }); expect(camera?.still).toBe(false);
  });
  it.each([['the first picture', undefined, true], ['one that is no better', { seed: 1, at: 0, place: null, close: true, marks: 4 }, false]] as const)('says beside the picture of the puffin that nothing is saved, and of %s nothing that does not hold', async (_, puffin, better) => {
    const { game, kept, pass } = await walk({ ...on(5), ...puffin === undefined ? {} : { photos: { puffin } } });
    for (let field = 0; field < 3; field += 1) { if (screen.queryByTestId('read') !== null) tap('read'); for (let turn = 0; turn < 6 && screen.queryByTestId('next') === null; turn += 1) { digAt(bare(evening(kept))); pass(2); } tap('next'); }
    await screen.findByTestId('aim'); kept.full = true; tap('aim'); tap('shoot'); const { evening: now } = game; expect(now?.on.better).toBe(better);
    if (better) { expect(game.saves).toBe(false); expect(screen.getByTestId('kept')).toHaveTextContent('only for as long as this page is open'); expect(screen.getByTestId('kept')).not.toHaveTextContent('Almanac now'); } else expect(screen.getByTestId('kept')).toHaveTextContent('as good or better');
    if (!game.saves) await waitFor(() => { expect(within(screen.getByRole('dialog')).getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); });
    // Once there is room again it is true after all.
    kept.full = false; act(() => { game.write('mine'); }); expect(screen.getByTestId('kept')).not.toHaveTextContent('as long as'); await waitFor(() => { expect(screen.getByTestId('unsaved')).toBeEmptyDOMElement(); });
  });
  it('brings that page no second time', async () => {
    const { kept, pass } = await walk({ ...on(5), pages: ['smell'], unread: [] });
    for (let field = 0; field < 3; field += 1) { if (screen.queryByTestId('read') !== null) tap('read'); for (let turn = 0; turn < 6 && screen.queryByTestId('next') === null; turn += 1) { digAt(bare(evening(kept))); pass(2); } tap('next'); }
    expect(kept.profile().island.evenings).toBe(1); expect([kept.profile().pages, kept.profile().unread]).toEqual([['smell'], []]);
  });
});
describe('a field', () => {
  it('says in words what is on the patch that is chosen, for everybody', async () => {
    const { kept } = await walk(on(5)), ring = seen(evening(kept)).rings[0] ?? 0; expect(screen.getByTestId('told')).toHaveTextContent('Tap a patch to see what is there.'); expect(screen.getByTestId('dig')).toHaveAttribute('aria-disabled', 'true');
    tap(`patch-${ring}`); expect(screen.getByTestId('told')).toHaveTextContent(/patch\. A bare ring.*shares an edge/); expect(screen.getByTestId(`patch-${ring}`)).toHaveAttribute('aria-pressed', 'true'); expect(screen.getByTestId('dig')).toHaveAttribute('aria-disabled', 'false');
  });
  it('takes a finger on the land, and gives back what it chose when the browser takes the finger away', async () => {
    const { game } = await walk(on(5)), board = screen.getByTestId('board'); board.setPointerCapture = vi.fn(); StageStub.last.blockAt.mockReturnValue(7); wait();
    fireEvent.pointerDown(board, { isPrimary: true, clientX: 5, clientY: 5 }); expect(game.evening?.on.chosen).toBe(7); fireEvent.pointerCancel(board, { isPrimary: true }); expect(game.evening?.on.chosen).toBeNull();
    fireEvent.pointerDown(board, { isPrimary: true, clientX: 5, clientY: 5 }); fireEvent.pointerUp(board, { isPrimary: true }); expect(game.evening?.on.chosen).toBe(7);
  });
  it('has saved the dig, and Ferris’s with it, while he still looks up', async () => {
    const { kept, pass } = await walk(on(5)); digAt(bare(evening(kept))); expect(evening(kept).digs[0]).toHaveLength(1); const his = seen(evening(kept)).holes[1]?.at ?? -1;
    expect(screen.getByTestId('told')).toHaveTextContent('A cabbage. Ferris looks up'); expect(screen.getByTestId(`patch-${his}`)).not.toHaveTextContent('Ferris'); expect(screen.getByTestId('dig')).toHaveTextContent('Skip');
    pass(1.6); expect(screen.getByTestId('told')).toHaveTextContent(/^Ferris has (?:dug|found)/); expect(screen.getByTestId(`patch-${his}`)).toHaveTextContent('Ferris'); expect(screen.getByTestId('dig')).toHaveTextContent('Dig here');
  });
  it('can go on without waiting for him', async () => { const { kept } = await walk(on(5)); digAt(bare(evening(kept))); tap('dig'); expect(screen.getByTestId('told')).toHaveTextContent(/^Ferris/); });
  it('has a truffle lifted by a button too, and only then in the basket', async () => {
    const { kept, pass } = await walk(on(5)); digAt(lies(evening(kept))[0] ?? -1); expect(screen.getByRole('dialog', { name: 'Lift the truffle' })).toHaveFocus(); expect(screen.getByTestId('yours')).toHaveTextContent('0');
    wait(); fireEvent.click(screen.getByText('Lift it for me')); pass(2.5); expect(screen.queryByTestId('lift')).toBeNull(); expect(screen.getByTestId('yours')).toHaveTextContent('1'); await waitFor(() => { expect(screen.getByTestId('dig')).toHaveFocus(); });
  });
  it('lets go of the truffle when the picture is lost, so that it does not jump once that is back', async () => {
    const { game, kept, pass } = await walk(on(5)); digAt(lies(evening(kept))[0] ?? -1); game.evening?.on.pull(0.3, clock, clock + 200);
    const lost = StageStub.last.onGraphics.mock.calls[0]?.[0] as (is: boolean) => void; act(() => { lost(true); }); act(() => { lost(false); }); pass(0.5); expect(game.evening?.on.up).toMatchObject({ up: 0, nicks: 0 });
  });
  it('says where the puffins look from the second field on, and has its rules behind the question mark', async () => {
    const { kept, pass } = await walk(on(5)); expect(screen.queryByTestId('look')).toBeNull(); tap('how'); expect(screen.getByRole('dialog')).not.toHaveTextContent('puffins'); tap('read');
    for (let turn = 0; turn < 6; turn += 1) { digAt(bare(evening(kept))); pass(2); } expect(screen.getByTestId('told')).toHaveTextContent('Thick lines lead to a ring next door'); tap('next'); expect(screen.getByRole('dialog')).toHaveTextContent(/^Field 2 of 3Three puffins/); tap('read');
    expect(screen.getByTestId('look')).toHaveTextContent(`The puffins look ${{ left: 'left', middle: 'straight ahead', right: 'right' }[seen(evening(kept)).puffins ?? 'left']}`); tap('how'); expect(screen.getByRole('dialog')).toHaveTextContent('They look left or right if');
  });
  it('hands the keys on to the next button when the field is over, whether Ferris has dug by himself or was skipped, and takes them from nowhere else', async () => {
    for (const how of ['skip', 'wait', 'elsewhere'] as const) {
      const { kept, pass } = await walk(on(5)); for (let turn = 0; turn < 5; turn += 1) { digAt(bare(evening(kept))); pass(2); } digAt(bare(evening(kept))); expect(screen.queryByTestId('next')).toBeNull();
      const held = screen.getByTestId(how === 'elsewhere' ? 'leave' : 'dig'); act(() => { held.focus(); }); if (how === 'skip') tap('dig'); else pass(2);
      expect(screen.getByTestId(how === 'elsewhere' ? 'leave' : 'next'), how).toHaveFocus(); cleanup();
    }
  });
  it('can still be read when it is over, with what lay where, and nothing can be dug there', async () => {
    const { game, kept, pass } = await walk(on(5)); for (let turn = 0; turn < 6; turn += 1) { expect(screen.getByRole('group', { name: /^Patches/ })).not.toHaveTextContent(/left here|Nothing lay/); digAt(bare(evening(kept))); pass(2); }
    const now = evening(kept), left = (answerOf(now) ?? []).map(({ at }) => at).filter((at) => seen(now).holes.every((one) => one.at !== at)), none = FREE.find((at) => !left.includes(at) && seen(now).holes.every((one) => one.at !== at)) ?? -1; expect(left.length).toBeGreaterThan(0);
    expect(screen.getByRole('group', { name: /^Patches/ })).not.toHaveAttribute('inert'); for (const at of left) expect(screen.getByTestId(`patch-${at}`)).toHaveTextContent('A truffle was left here.'); expect(screen.getByTestId(`patch-${none}`)).toHaveTextContent('Nothing lay here.');
    const one = screen.getByTestId(`patch-${none}`); expect(one).toHaveAttribute('aria-disabled', 'true'); expect(one).not.toHaveAttribute('aria-pressed'); act(() => { one.focus(); }); tap(`patch-${none}`); expect(game.evening?.on.chosen).toBeNull(); expect(evening(kept)).toEqual(now);
  });
  it('goes by keys: one stop for all patches, and the arrows from one to the next', async () => {
    await walk(on(5)); expect(FREE.filter((at) => screen.getByTestId(`patch-${at}`).tabIndex === 0)).toEqual([0]); const at = (id: number): HTMLElement => screen.getByTestId(`patch-${id}`); act(() => { at(0).focus(); });
    for (const [key, to] of [['ArrowRight', 1], ['ArrowDown', 5], ['ArrowLeft', 4], ['ArrowLeft', 4], ['ArrowUp', 0], ['ArrowUp', 0], ['ArrowRight', 1], ['ArrowRight', 2], ['ArrowRight', 3], ['ArrowRight', 3]] as const) { fireEvent.keyDown(document.activeElement ?? document.body, { key }); expect(at(to)).toHaveFocus(); } expect(at(3).tabIndex).toBe(0);
  });
});
