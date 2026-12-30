/** The row of orchards on the title, by its buttons and keys. */
import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import { KEY } from '@progress/profile';
import { App } from '../App';
import { StageStub, store, stubMedia, type Laid } from '../drive.testkit';
import { Game } from '../Game';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
beforeEach(() => { stubMedia(); });
afterEach(() => { vi.restoreAllMocks(); });
const won = { feats: { gisborne: { bestKg: 21.4, wins: 1 } } };
async function title(profile: Laid = {}): Promise<Game> { const game = new Game(store(profile)); render(<App game={game} />); await screen.findByTestId('start'); return game; }
const card = (place: string): HTMLElement => screen.getByTestId(`place-${place}`);

describe('the cards', () => {
  it('say what is the matter with each place, and how it stands there', async () => {
    await title({ ...won, run: newGame(5) });
    expect(card('gisborne')).toHaveAccessibleName(/^Gisborne.*Best winter 21 kg\. 1 win/); expect(card('plenty')).toHaveAccessibleName(/^Bay of Plenty.*Not begun yet/);
    expect(screen.getAllByRole('radio').map((one) => [one.getAttribute('aria-checked'), one.tabIndex])).toEqual([['true', 0], ['false', -1], ['false', -1]]);
  });
  it('show the stars of an orchard that has been won, and speak of none before', async () => {
    await title({ ...won, stars: { gisborne: ['early', 'small'] } }); const marks = (place: string): number[] => [card(place).querySelectorAll('.star').length, card(place).querySelectorAll('.star.won').length];
    expect(card('gisborne')).toHaveAccessibleName(/^Gisborne\s*\. Stars: Early, Small\./); expect([marks('gisborne'), marks('plenty')]).toEqual([[3, 2], [0, 0]]); expect(card('plenty')).not.toHaveAccessibleName(/star/i);
  });
  it('say of a won orchard without one that there is none yet', async () => { await title(won); expect(card('gisborne')).toHaveAccessibleName(/No star yet/); });
  it('tell of a locked place that it is locked and why, and let nobody begin', async () => {
    const game = await title();
    expect(card('plenty')).toHaveAccessibleName(/Locked\.\s*Win at Gisborne once/); expect(card('canterbury')).toHaveAccessibleName(/^North Canterbury.*Locked\.\s*Win in the Bay of Plenty once/);
    fireEvent.click(card('plenty'));
    await vi.waitFor(() => { expect(screen.getByTestId('start')).toHaveTextContent('Locked'); });
    expect(screen.getByTestId('start')).toBeDisabled(); fireEvent.click(screen.getByTestId('start')); expect(game.state).toBeNull();
  });
  it('are gone through with the arrow keys, and stop at the end', async () => {
    const game = await title(won);
    card('gisborne').focus(); fireEvent.keyDown(card('gisborne'), { key: 'ArrowRight' });
    expect([game.card, document.activeElement]).toEqual(['plenty', card('plenty')]);
    fireEvent.keyDown(card('plenty'), { key: 'ArrowRight' }); fireEvent.keyDown(card('canterbury'), { key: 'ArrowRight' }); expect(game.card).toBe('canterbury');
    fireEvent.keyDown(card('canterbury'), { key: 'ArrowLeft' }); fireEvent.keyDown(card('plenty'), { key: 'ArrowLeft' }); expect(game.card).toBe('gisborne');
  });
  it('stand in the order of the last one played', async () => { await title({ ...won, place: 'plenty' }); expect(screen.getAllByRole('radio').map((one) => one.dataset['testid'])).toEqual(['place-plenty', 'place-gisborne', 'place-canterbury']); });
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
