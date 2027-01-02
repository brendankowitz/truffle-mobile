/** The row of orchards on the title, by its buttons and keys. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { newEvening } from '@game/island';
import { newGame } from '@game/newGame';
import { KEY, newProfile } from '@progress/profile';
import { App } from '../App';
import { StageStub, store, stubMedia, type Kept, type Laid } from '../drive.testkit';
import { Game } from '../Game';
import { offline } from '../offline';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
beforeEach(() => { stubMedia(); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const won = { feats: { gisborne: { bestKg: 21.4, wins: 1 } } };
async function title(profile: Laid = {}): Promise<Game> { const game = new Game(store(profile)); render(<App game={game} />); await screen.findByTestId('start'); return game; }
const card = (place: string): HTMLElement => screen.getByTestId(`place-${place}`);

/** What opens the island. */
const FAR = { feats: { ...won.feats, plenty: { bestKg: 21, wins: 1 }, canterbury: { bestKg: 31, wins: 1 } } };
const there = async (more: Laid = {}): Promise<Game> => { const game = await title({ ...FAR, ...more }); await vi.waitFor(() => { expect(game.live).toBe(true); }); act(() => { game.turnTo('cabbage'); }); return game; };
describe('the card of the island', () => {
  it('is locked until North Canterbury was won once, and nobody can go there before', async () => {
    const game = await title({ feats: { ...won.feats, plenty: { bestKg: 21, wins: 1 }, canterbury: { bestKg: 12, wins: 0 } } }); expect(card('cabbage')).toHaveAccessibleName(/^The Island That Smells of Cabbage.*Locked\.\s*Tall tale\. Win in North Canterbury once/); expect(card('cabbage').querySelector('.padlock')).not.toBeNull();
    act(() => { game.turnTo('cabbage'); }); expect(screen.getByTestId('start')).toBeDisabled(); expect(screen.getByTestId('start')).toHaveTextContent('Locked'); await act(() => game.openEvening()); expect(game.screen).toBe('title');
  });
  it('opens with a run there that has won and still goes on', async () => { const run = newGame(5, undefined, 'canterbury'); run.won = true; await title({ runs: { canterbury: run } }); expect(card('cabbage')).not.toHaveAccessibleName(/Locked/); });
  it('says what is there, and how it stands', async () => {
    await there(); expect(card('cabbage')).toHaveAccessibleName(/no use for a nose\s*Tall tale$/); expect(screen.getByTestId('start')).toHaveTextContent('To the island'); expect(card('cabbage').querySelector('.star')).toBeNull(); cleanup();
    await there({ island: { evening: newEvening(5), best: 8, evenings: 2 } }); expect(card('cabbage')).toHaveAccessibleName(/Tall tale\. An evening is under way\. Your best: 8 of 9$/); expect(screen.getByTestId('start')).toHaveTextContent('Back to the island');
  });
  it('leaves the orchard behind it where it is, and shows its own picture', async () => {
    const game = await there({ run: newGame(5) }); expect([game.card, game.ground, game.live]).toEqual(['cabbage', 'gisborne', false]); expect(card('cabbage').querySelector('img')).not.toBeNull(); expect(screen.queryByTestId('continue')).toBeNull();
    act(() => { game.turnTo('gisborne'); }); expect(game.live).toBe(true); expect(screen.getByTestId('continue')).toBeEnabled(); expect(StageStub.last.go).not.toHaveBeenCalledWith('cabbage', expect.anything());
  });
  it('waits while an orchard is still on its way, and not for one that did not come', async () => {
    const game = await title(FAR); await vi.waitFor(() => { expect(game.live).toBe(true); }); let fail = (): void => undefined; StageStub.last.go.mockImplementationOnce(() => new Promise((_, no) => { fail = () => { no(new Error('no net')); }; }));
    act(() => { game.turnTo('plenty'); }); act(() => { game.turnTo('cabbage'); }); expect(screen.getByTestId('start')).toBeDisabled(); act(() => { fail(); }); await vi.waitFor(() => { expect(screen.getByTestId('start')).toBeEnabled(); }); expect(screen.getByTestId('start')).toHaveTextContent('To the island');
  });
  it('is the last one for the arrow keys', async () => { const game = await there(); card('cabbage').focus(); fireEvent.keyDown(card('cabbage'), { key: 'ArrowRight' }); expect(game.card).toBe('cabbage'); fireEvent.keyDown(card('cabbage'), { key: 'ArrowLeft' }); expect([game.card, document.activeElement]).toEqual(['quercy', card('quercy')]); });
  it('has its pictures kept for play without a net once it is open, and not before', async () => {
    const keep = vi.spyOn(offline, 'keepPlace'); await title(won); expect(keep.mock.calls.map(([place]) => place)).toEqual(['plenty']); cleanup(); keep.mockClear(); await title(FAR); expect(keep.mock.calls.map(([place]) => place)).toEqual(['plenty', 'canterbury', 'manjimup', 'cabbage']);
  });
});

describe('the cards', () => {
  it('say what is the matter with each place, and how it stands there', async () => {
    await title({ ...won, run: newGame(5) });
    expect(card('gisborne')).toHaveAccessibleName(/^Gisborne.*Best winter 21 kg\. 1 win/); expect(card('plenty')).toHaveAccessibleName(/^Bay of Plenty.*Not begun yet/);
    expect(screen.getAllByRole('radio').map((one) => [one.getAttribute('aria-checked'), one.tabIndex])).toEqual([['true', 0], ['false', -1], ['false', -1], ['false', -1], ['false', -1], ['false', -1]]);
  });
  it('show the stars of an orchard that has been won, and speak of none before', async () => {
    await title({ ...won, stars: { gisborne: ['early', 'small'] } }); const marks = (place: string): number[] => [card(place).querySelectorAll('.star').length, card(place).querySelectorAll('.star.won').length];
    expect(card('gisborne')).toHaveAccessibleName(/^Gisborne\s*\. Stars: Early, Small\./); expect([marks('gisborne'), marks('plenty')]).toEqual([[3, 2], [0, 0]]); expect(card('plenty')).not.toHaveAccessibleName(/star/i);
  });
  it('say of a won orchard without one that there is none yet', async () => { await title(won); expect(card('gisborne')).toHaveAccessibleName(/No star yet/); });
  it('tell of a locked place that it is locked and why, and let nobody begin', async () => {
    const game = await title();
    expect(card('plenty')).toHaveAccessibleName(/Locked\.\s*Win at Gisborne once/); expect(card('canterbury')).toHaveAccessibleName(/^North Canterbury.*Locked\.\s*Win in the Bay of Plenty once/); expect(card('manjimup')).toHaveAccessibleName(/^Manjimup.*Locked\.\s*Win in North Canterbury once/);
    fireEvent.click(card('plenty'));
    await vi.waitFor(() => { expect(screen.getByTestId('start')).toHaveTextContent('Locked'); });
    expect(screen.getByTestId('start')).toBeDisabled(); fireEvent.click(screen.getByTestId('start')); expect(game.state).toBeNull();
  });
  it('are gone through with the arrow keys, and stop at the end', async () => {
    const game = await title(won);
    card('gisborne').focus(); fireEvent.keyDown(card('gisborne'), { key: 'ArrowRight' });
    expect([game.card, document.activeElement]).toEqual(['plenty', card('plenty')]);
    fireEvent.keyDown(card('plenty'), { key: 'ArrowRight' }); fireEvent.keyDown(card('canterbury'), { key: 'ArrowRight' }); fireEvent.keyDown(card('manjimup'), { key: 'ArrowRight' }); fireEvent.keyDown(card('quercy'), { key: 'ArrowRight' }); fireEvent.keyDown(card('cabbage'), { key: 'ArrowRight' }); expect(game.card).toBe('cabbage');
    fireEvent.keyDown(card('cabbage'), { key: 'ArrowLeft' }); fireEvent.keyDown(card('quercy'), { key: 'ArrowLeft' }); fireEvent.keyDown(card('manjimup'), { key: 'ArrowLeft' }); fireEvent.keyDown(card('canterbury'), { key: 'ArrowLeft' }); fireEvent.keyDown(card('plenty'), { key: 'ArrowLeft' }); expect(game.card).toBe('gisborne');
  });
  it('stand in the order of the last one played', async () => { await title({ ...won, place: 'plenty' }); expect(screen.getAllByRole('radio').map((one) => one.dataset['testid'])).toEqual(['place-plenty', 'place-gisborne', 'place-canterbury', 'place-manjimup', 'place-quercy', 'place-cabbage']); });
  it('stand with the place in the middle that another window has saved, and do not turn back from it', async () => {
    const wide = 200, at = (one: HTMLElement): number => [...one.parentElement?.querySelectorAll('[data-testid^=place-]') ?? []].indexOf(one) * wide;
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(wide); vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(wide);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) { return this.dataset['testid']?.startsWith('place-') === true ? at(this) : 0; });
    const kept = store(won), game = new Game(kept); render(<App game={game} />); await screen.findByTestId('start');
    kept.text = JSON.stringify({ ...JSON.parse(kept.text ?? '') as object, place: 'plenty' });
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); });
    await vi.waitFor(() => { expect(game.live).toBe(true); });
    const row = screen.getByRole('radiogroup'); expect([game.card, row.scrollLeft]).toEqual(['plenty', 0]);
    fireEvent.scroll(row); expect(game.card).toBe('plenty');
  });
  describe('while the row slides to the card that was chosen', () => {
    /** A page that is laid out, whose row slides only when it is told to, and which says of sizes when it is told to. */
    async function sliding(): Promise<{ game: Game; row: HTMLElement; slide: Mock; kept: Kept; report: () => void; to: (at: number) => void }> {
      const wide = 200, reports: (() => void)[] = [], left = new WeakMap<Element, number>();
      vi.stubGlobal('ResizeObserver', class { constructor(report: () => void) { reports.push(report); } observe(): void { /* It says nothing by itself. */ } disconnect(): void { /* Nor after this. */ } });
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(wide); vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(wide);
      vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) { return this.dataset['testid']?.startsWith('place-') === true ? [...this.parentElement?.querySelectorAll('[data-testid^=place-]') ?? []].indexOf(this) * wide : 0; });
      vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockImplementation(function (this: Element) { return left.get(this) ?? 0; }); vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(function (this: Element, at: number) { left.set(this, at); });
      const kept = store({ ...won, settings: { ...newProfile().settings, calm: false } }), game = new Game(kept); render(<App game={game} />); await screen.findByTestId('start'); await vi.waitFor(() => { expect(game.live).toBe(true); }); const row = screen.getByRole('radiogroup'), slide = vi.fn(); row.scrollTo = slide;
      return { game, row, slide, kept, report: () => { act(() => { for (const one of reports) one(); }); }, to: (at) => { row.scrollLeft = at; fireEvent.scroll(row); } };
    }
    const right = (): void => { card('gisborne').focus(); fireEvent.keyDown(card('gisborne'), { key: 'ArrowRight' }); };
    it('goes there also when the page says of its sizes only then', async () => {
      const { game, row, slide, report } = await sliding(); right(); expect(slide).toHaveBeenCalledWith({ left: 200, behavior: 'smooth' }); expect(game.card).toBe('gisborne');
      report(); expect([game.card, row.scrollLeft]).toEqual(['plenty', 200]); await vi.waitFor(() => { expect(game.swiping).toBe(false); }); expect([game.card, row.scrollLeft]).toEqual(['plenty', 200]);
    });
    it.each([['once it has waited long enough', false], ['once the page has said of its sizes', true]] as const)('is not thrown a card too far by a slide that comes after the row was put there, %s', async (_, sizes) => {
      const { game, row, report, to } = await sliding(); right(); if (sizes) report(); else await vi.waitFor(() => { expect(row.scrollLeft).toBe(200); });
      // Chromium adds the way of the slide to where the row has been put meanwhile.
      act(() => { to(400); }); await vi.waitFor(() => { expect([game.card, row.scrollLeft, game.swiping]).toEqual(['plenty', 200, false]); }); expect(card('plenty')).toHaveFocus();
      // Once it has stayed there, whatever moves it is the player again, also without a finger.
      act(() => { to(400); }); await vi.waitFor(() => { expect([game.card, row.scrollLeft, game.swiping]).toEqual(['canterbury', 400, false]); });
    });
    it('counts as moving from the key on, before the row has begun to slide, and not for the card that it is at', async () => {
      const { game } = await sliding(); fireEvent.click(card('gisborne')); expect(game.swiping).toBe(false); right(); expect([game.card, game.swiping]).toEqual(['gisborne', true]); await vi.waitFor(() => { expect([game.card, game.swiping]).toEqual(['plenty', false]); });
    });
    it('gets there when the slide is never begun, or is given up on the way', async () => {
      const { game, row, to } = await sliding(); right(); await vi.waitFor(() => { expect([game.card, row.scrollLeft, game.swiping]).toEqual(['plenty', 200, false]); });
      fireEvent.click(card('canterbury')); act(() => { to(230); }); expect([game.card, game.swiping]).toEqual(['plenty', true]); await vi.waitFor(() => { expect([game.card, row.scrollLeft, game.swiping]).toEqual(['canterbury', 400, false]); });
    });
    it('goes one card on for each key, also while the row is still on its way', async () => {
      const { game, slide } = await sliding(); right(); fireEvent.keyDown(card('plenty'), { key: 'ArrowRight' }); fireEvent.keyDown(card('canterbury'), { key: 'ArrowRight' }); expect(slide).toHaveBeenLastCalledWith({ left: 600, behavior: 'smooth' }); expect(card('manjimup')).toHaveFocus();
      fireEvent.keyDown(card('manjimup'), { key: 'ArrowLeft' }); await vi.waitFor(() => { expect([game.card, game.swiping]).toEqual(['canterbury', false]); }); expect(card('canterbury')).toHaveFocus();
    });
    it('counts a key from the card that the row stands at, also before the page has shown it', async () => {
      const { row, slide, to } = await sliding(); fireEvent.wheel(row); act(() => { to(200); fireEvent.keyDown(card('gisborne'), { key: 'ArrowRight' }); }); expect(slide).toHaveBeenLastCalledWith({ left: 400, behavior: 'smooth' });
    });
    it('shows the card that the button speaks of, when another window has saved and the open place is still the same', async () => {
      const { game, row, kept, to } = await sliding(), stands = (): unknown[] => [game.card, row.scrollLeft, game.swiping], save = (note: string): void => { kept.text = JSON.stringify({ ...JSON.parse(kept.text ?? '') as object, note }); act(() => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); }); expect(game.profile.note).toBe(note); };
      const choose = (left: number): void => { fireEvent.click(card('plenty')); act(() => { to(left); }); };
      choose(200); await vi.waitFor(() => { expect(stands()).toEqual(['plenty', 200, false]); }); save('at rest'); expect(stands()).toEqual(['gisborne', 0, false]);
      // On the way, before the middle or after it, the row still goes to the card that was chosen.
      for (const left of [50, 150]) { choose(left); save(`at ${String(left)}`); expect(game.card).toBe('gisborne'); await vi.waitFor(() => { expect(stands()).toEqual(['plenty', 200, false]); }); save(`back from ${String(left)}`); expect(stands()).toEqual(['gisborne', 0, false]); }
      choose(200); await vi.waitFor(() => { expect(game.swiping).toBe(false); }); fireEvent.click(card('canterbury')); save('before it moves'); expect(game.card).toBe('gisborne'); await vi.waitFor(() => { expect(stands()).toEqual(['canterbury', 400, false]); });
      // A finger has the row, or has just let it go at a card.
      fireEvent.pointerDown(row); act(() => { to(150); }); save('held'); expect(stands()).toEqual(['gisborne', 150, true]); await new Promise((yes) => { setTimeout(yes, 200); }); expect(row.scrollLeft).toBe(150);
      act(() => { to(200); }); save('let go'); expect(game.card).toBe('gisborne'); await vi.waitFor(() => { expect(stands()).toEqual(['plenty', 200, false]); });
    });
    it('follows a finger or a wheel that takes the row somewhere else', async () => {
      const { game, row, to } = await sliding();
      for (const take of [() => fireEvent.pointerDown(row), () => fireEvent.wheel(row)]) { fireEvent.click(card('canterbury')); act(() => { to(150); }); take(); act(() => { to(200); }); await vi.waitFor(() => { expect(game.swiping).toBe(false); }); expect([game.card, row.scrollLeft]).toEqual(['plenty', 200]); act(() => { to(0); }); await vi.waitFor(() => { expect([game.card, game.swiping]).toEqual(['gisborne', false]); }); }
    });
  });
  it('offer another try when the pictures did not come', async () => {
    const game = await title(won); StageStub.last.go.mockImplementationOnce(() => Promise.reject(new Error('no net')));
    act(() => { game.turnTo('plenty'); });
    fireEvent.click(await screen.findByTestId('again'));
    await vi.waitFor(() => { expect(game.live).toBe(true); }); expect(await screen.findByTestId('start')).toBeEnabled();
  });
  it('ask before a run is left, and only for the place that has one', async () => {
    const game = await title({ ...won, run: newGame(5) });
    fireEvent.click(screen.getByTestId('start')); expect(game.state).toBeNull();
    act(() => { game.turnTo('plenty'); }); await vi.waitFor(() => { expect(game.live).toBe(true); });
    expect(screen.getByTestId('start')).toHaveTextContent('Open the gate');
    fireEvent.click(screen.getByTestId('start')); expect(game.state?.place).toBe('plenty'); expect(game.profile.runs.gisborne?.seed).toBe(5);
  });
});

it('tells the canvas where the frame is from the top of the game, also where a line stands above that', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return new DOMRect(0, this.matches('main') ? 28 : 128, 0, 0); });
  await title(); expect(StageStub.last.frame).toHaveBeenLastCalledWith(expect.objectContaining({ y: 100 }));
});
