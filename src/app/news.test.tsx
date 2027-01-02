import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLACES } from '@game/content';
import { cardOf, urlOf } from '@render/urls';
import { KEY, newProfile, parseProfile, type Profile } from '@progress/profile';
import { NEWS, NEWS_WORDS, type Note } from '../story/news';
import { App } from './App';
import { store, stubMedia, type Kept } from './drive.testkit';
import { Game } from './Game';
import { dayOf, shownNotes, unreadNotes, withRead } from './news';

vi.unmock('../story/news');
vi.mock('@render/Stage', async () => ({ Stage: (await import('./drive.testkit')).StageStub }));
/** For half a second after a sheet opens or closes, no tap is taken. */
let clock = 1000;
const wait = (): void => { clock += 600; }, tap = (id: string): void => { wait(); fireEvent.click(screen.getByTestId(id)); wait(); };
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const note = (id: string, more: Partial<Note> = {}): Note => ({ id, date: '2027-01-01', title: id, text: id, ...more });
const NOTES = [note('c'), note('b'), note('a')], ids = (notes: readonly Note[]): string[] => notes.map(({ id }) => id);
const played = (news: readonly string[] = []): Profile => ({ ...newProfile(), orchards: 1, news });
const read = (kept: Kept): readonly string[] => parseProfile(kept.read()).profile.news;
/** A phone on which nothing was ever saved. */
function none(): Kept { const kept: Kept = { text: null, writes: 0, full: false, read: () => kept.text, write: (text) => { kept.text = text; return true; } } as Kept; return kept; }

describe('what came with the updates', () => {
  it('tells a save from before this of them all, newest first', () => {
    const old = JSON.stringify({ ...played(), news: undefined });
    expect(ids(unreadNotes(parseProfile(old).profile, NOTES))).toEqual(['c', 'b', 'a']);
  });
  it('tells of the one that was missed, or of several', () => {
    expect(ids(unreadNotes(played(['a', 'b']), NOTES))).toEqual(['c']);
    expect(ids(unreadNotes(played(['a']), NOTES))).toEqual(['c', 'b']);
  });
  it('tells of each once', () => {
    const after = withRead(played(['a']), NOTES);
    expect(unreadNotes(after, NOTES)).toEqual([]);
    expect(withRead(after, NOTES)).toBe(after);
    expect(unreadNotes(parseProfile(JSON.stringify(after)).profile, NOTES)).toEqual([]);
  });
  it('neither shows nor counts as read what is about a place that is not open', () => {
    const notes = [note('shut', { place: 'quercy' }), note('open', { place: 'gisborne' })];
    expect(ids(shownNotes(notes, ['gisborne']))).toEqual(['open']);
    const after = withRead(played(), shownNotes(notes, ['gisborne']));
    expect(ids(unreadNotes(after, shownNotes(notes, ['gisborne', 'quercy'])))).toEqual(['shut']);
  });
  it('has titles of no more than 30 letters, and places that there are', () => {
    for (const { title, place } of NEWS) { expect(title.length, title).toBeLessThanOrEqual(30); if (place !== undefined) expect(Object.keys(PLACES)).toContain(place); }
  });
  it('has ids that are its own, and dates that never run backwards', () => {
    expect(new Set(ids(NEWS)).size).toBe(NEWS.length);
    for (const [i, { date }] of NEWS.entries()) {
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
      expect(date <= (NEWS[i - 1]?.date ?? date)).toBe(true);
    }
  });
  // Without a net, only what comes with the game itself is sure to be there. The kererū is not: its note is about the animals, and stands without it.
  it('shows pictures that are in the game, and has one for every note that is about no orchard', () => {
    for (const { picture, place } of NEWS) if (picture === undefined) expect(place).toBeDefined(); else { expect(urlOf(picture), picture).not.toBe(''); if (picture !== 'wild-kereru-face' && picture !== 'wild-fantail-face') expect(picture).not.toMatch(/^(?:plenty|canterbury|manjimup|cabbage|quercy|wild(?!-post))-|^face-sterling-|^icon-(?:send$|fill$|mow$|forest-)/); }
  });
  it('writes a day out', () => { expect(dayOf('2027-01-02')).toBe('2 January 2027'); });
});

async function title(kept: Kept, key?: string): Promise<Game> {
  const game = new Game(kept, key);
  render(<App game={game} />);
  await screen.findByTestId('start');
  return game;
}
const sheet = (): HTMLElement | null => screen.queryByRole('dialog', { name: NEWS_WORDS.title });

describe('the sheet', () => {
  it('lies over the title until it is closed, and does not come again', async () => {
    const kept = store(played()), game = await title(kept);
    expect(sheet()).toBeVisible();
    expect(document.querySelector('.title')).toHaveAttribute('inert');
    tap('news-close');
    expect(sheet()).toBeNull();
    expect(document.querySelector('.title')).not.toHaveAttribute('inert');
    expect(read(kept)).toEqual(ids(shownNotes()));
    act(() => { game.title(); });
    expect(sheet()).toBeNull();
  });
  it('closes by Escape too, and leaves the keys on the title', async () => {
    await title(store(played()));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(sheet()).toBeNull();
    expect(document.activeElement?.closest('.menu')).not.toBeNull();
  });
  it('does not lie over a run', async () => {
    const game = await title(store(played()));
    act(() => { game.begin(); });
    expect(sheet()).toBeNull();
  });
  it('is not there where nothing was ever saved, and what there was by then counts as read', async () => {
    const kept = none();
    await title(kept);
    expect(sheet()).toBeNull();
    expect(read(kept)).toEqual(ids(shownNotes()));
  });
  it('is there for whoever has any save, also one with no orchard to show', async () => {
    await title(store());
    expect(sheet()).toBeVisible();
  });
  it('is not there after the save was cleared', async () => {
    const game = await title(store(played(ids(shownNotes()))));
    act(() => { game.forget(); });
    expect(sheet()).toBeNull();
  });
  it('says nothing over a save from a newer version', async () => {
    await title(store(JSON.stringify({ version: 999 })));
    expect(sheet()).toBeNull();
  });
  it('shows the card of the gate for a note on an orchard, and keeps the words where a picture does not come', async () => {
    await title(store(played()));
    const article = (id: string): HTMLElement => { const note = shownNotes().find((one) => one.id === id); return screen.getByRole('heading', { name: note?.title ?? '' }).closest('article') as HTMLElement; };
    const picture = article('plenty').querySelector('img');
    expect(picture).toHaveAttribute('src', cardOf('plenty'));
    fireEvent.error(picture as HTMLImageElement);
    expect(picture).not.toBeVisible();
    expect(article('plenty')).toHaveTextContent(shownNotes().find(({ id }) => id === 'plenty')?.text ?? '?');
  });
  it('tells a test game nothing unasked', async () => {
    await title(store(played()), `${KEY}.trial`);
    expect(sheet()).toBeNull();
  });
  it('can be asked for in the settings, with all the notes', async () => {
    const game = await title(store(played(ids(shownNotes()))));
    act(() => { game.open('settings'); });
    tap('news');
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(shownNotes().length);
    tap('news-close');
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  });
});
