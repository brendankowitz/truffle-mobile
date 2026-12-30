/** When the recorded music and voices are asked for. What becomes of that is in `audio`. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { EventId, GameState } from '@game/state';
import { newGame } from '@game/newGame';
import { newProfile, type Settings } from '@progress/profile';
import { inBay } from '../../tests/balance/bay';
import { play } from '../../tests/balance/players';
import { VOICES, type VoiceId } from '../story/voices';
import { App } from './App';
import { SoundEngine } from './audio/SoundEngine';
import { reach, StageStub, store, stubMedia } from './drive.testkit';
import { Game } from './Game';
import { offline } from './offline';

vi.mock('@render/Stage', async () => ({ Stage: (await import('./drive.testkit')).StageStub }));
const said = vi.spyOn(SoundEngine.prototype, 'say'), music = vi.spyOn(SoundEngine.prototype, 'music'), hushed = vi.spyOn(SoundEngine.prototype, 'hush'), keeps = vi.spyOn(offline, 'keepSounds');
const ALL = 'sound/music-warm.mp3?v=1 sound/voice-won.mp3?v=1';
let clock = 0;
/** What each game listens to, so that it hears no more of the next test. */
const heard: (() => void)[] = [];
beforeEach(() => {
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    const spy = vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject, how?: boolean | AddEventListenerOptions) => { add(type, listener, how); heard.push(() => { target.removeEventListener(type, listener, how); }); });
    heard.push(() => { spy.mockRestore(); });
  }
  clock = 10_000; vi.spyOn(performance, 'now').mockImplementation(() => clock); vi.spyOn(Event.prototype, 'timeStamp', 'get').mockImplementation(() => clock); stubMedia(); for (const spy of [said, music, hushed, keeps]) spy.mockClear(); said.mockImplementation((_, begun) => { begun(); }); document.head.innerHTML = `<meta name="sounds" content="${ALL}">`;
});
afterEach(() => { cleanup(); for (const remove of heard.splice(0)) remove(); document.head.innerHTML = ''; });
async function on(run: GameState, settings: Partial<Settings> = {}): Promise<Game> {
  const game = new Game(store({ run, feats: { gisborne: { bestKg: 21, wins: 1 } }, settings: { ...newProfile().settings, calm: true, ...settings } }));
  render(<App game={game} />);
  await screen.findByTestId('start'); await vi.waitFor(() => { expect(game.live).toBe(true); });
  act(() => { game.goOn(); });
  return game;
}
const event = (id: EventId): GameState => reach((s) => s.phase === 'event' && s.event?.step === 'ask' && s.event.id === id, 2000);
const bay = (wanted: (state: GameState) => boolean): GameState => reach(wanted, 2000, 'plenty');
/** It takes somebody who tests the roots to win there. */
const wonThere = (): GameState => { for (let seed = 1; seed <= 20; seed += 1) { const { state } = play(seed, inBay({}), (s) => s.phase === 'won', 'plenty'); if (state.phase === 'won') return structuredClone(state); } throw new Error('Nobody won'); };
const MOMENTS: Readonly<Record<VoiceId, () => GameState>> = {
  letter: () => newGame(5), first: () => newGame(5), pigs: () => event('pigs'), wrong: () => event('wrong'), cabbage: () => event('cabbage'),
  lifeline: () => reach((s) => s.phase === 'lifeline'), won: () => reach((s) => s.phase === 'won', 2000), short: () => reach((s) => s.phase === 'over' && s.ending === 'short'), fallow: () => reach((s) => s.phase === 'over' && s.ending === 'fallow', 2000),
  'plenty-letter': () => newGame(5, undefined, 'plenty'), 'plenty-won': () => wonThere(), 'plenty-short': () => bay((s) => s.ending === 'short'), 'plenty-fallow': () => bay((s) => s.ending === 'fallow'),
};
const spoken = (): string[] => said.mock.calls.map(([line]) => line), bare = (text: string): string => text.replace(/\s/g, '');

it.each(Object.keys(MOMENTS) as VoiceId[])('has a voice say what stands on the sheet, to the letter, and once: %s', async (id) => {
  const game = await on(MOMENTS[id]());
  if (id === 'letter' || id === 'plenty-letter') act(() => { game.begin(); });
  if (id === 'first') act(() => { game.firstEver = true; game.lift(); });
  expect(spoken()).toEqual([id]);
  expect(bare(screen.getByRole('dialog').textContent)).toContain(bare(VOICES[id]));
  act(() => { game.open('settings'); }); act(() => { game.back(); });
  expect(spoken()).toEqual([id]);
});
it('stops a voice with a tap, with its sheet, and as the page goes', async () => {
  const game = await on(event('pigs')), stops = (what: () => void): void => { hushed.mockClear(); act(what); expect(hushed).toHaveBeenCalled(); };
  stops(() => { fireEvent.pointerUp(window); });
  stops(() => { game.do({ type: 'answer', choice: 2 }); });
  stops(() => { window.dispatchEvent(new Event('pagehide')); });
});
it('does not say later what a tap has stopped before its first word', async () => {
  said.mockImplementation(() => undefined);
  const game = await on(event('pigs'));
  fireEvent.pointerUp(window);
  act(() => { game.open('settings'); }); act(() => { game.back(); });
  expect(spoken()).toEqual(['pigs']);
});
it.each([['has begun, and does not start it over', true], ['is still to come, and says it once the picture is back', false]])('stops a voice with the picture that goes when it %s', async (_, begins) => {
  if (!begins) said.mockImplementation(() => undefined);
  await on(event('pigs')); hushed.mockClear();
  const picture = (lost: boolean): void => { act(() => { (StageStub.last.onGraphics.mock.lastCall?.[0] as (lost: boolean) => void)(lost); }); };
  picture(true);
  expect(hushed).toHaveBeenCalled(); expect(spoken()).toEqual(['pigs']);
  picture(false);
  expect(spoken()).toEqual(begins ? ['pigs'] : ['pigs', 'pigs']);
});
it('stops the music too while the picture is gone', async () => {
  const picture = (lost: boolean): void => { act(() => { (StageStub.last.onGraphics.mock.lastCall?.[0] as (lost: boolean) => void)(lost); }); };
  await on(newGame(5)); expect(now()).toBe('warm'); picture(true); expect(now()).toBeNull(); picture(false); expect(now()).toBe('warm');
});
it('says nothing where voices, or all sound, are not wanted, and does once they are', async () => {
  const game = await on(event('pigs'), { voices: false });
  act(() => { game.set({ voices: true, sound: false }); });
  expect(spoken()).toEqual([]);
  act(() => { game.set({ sound: true }); });
  expect(spoken()).toEqual(['pigs']);
});
const now = (): unknown => music.mock.lastCall?.[0];
it('has music for the title, the seasons, a morning out and a run that was won', async () => {
  const winter = reach((s) => s.phase === 'hunt', 2000), game = await on(newGame(5));
  expect(music.mock.calls.some(([piece]) => piece === 'title')).toBe(true);
  expect(now()).toBe('warm');
  for (const [season, piece] of [[1, 'warm'], [2, 'cold'], [3, 'cold'], [4, 'warm']] as const) { act(() => { if (game.state !== null) game.state.season = season; game.lift(); }); expect(now()).toBe(piece); }
  act(() => { game.open('almanac'); }); expect(now()).toBe('warm');
  act(() => { game.title(); }); expect(now()).toBe('title');
  cleanup();
  const out = await on(winter);
  await vi.waitFor(() => { expect(out.outing).not.toBeNull(); });
  expect(now()).toBe('hunt');
  cleanup();
  await on(MOMENTS.won()); expect(now()).toBe('won');
});
it('has the song of the place in the middle of the title, once the row has come to rest', async () => {
  document.head.innerHTML = `<meta name="sounds" content="${ALL} sound/music-plenty.mp3?v=1">`;
  const at = async (won: boolean): Promise<Game> => { const game = new Game(store(won ? { feats: { gisborne: { bestKg: 21, wins: 1 } } } : {})); render(<App game={game} />); await screen.findByTestId('start'); await vi.waitFor(() => { expect(game.live).toBe(true); }); return game; };
  const game = await at(true); expect(now()).toBe('title');
  act(() => { game.swipe(true); }); act(() => { game.turnTo('plenty'); }); expect(now(), 'on the way').toBe('title');
  act(() => { game.turnTo('gisborne'); }); act(() => { game.swipe(false); }); expect(music.mock.calls.some(([piece]) => piece === 'plenty')).toBe(false);
  act(() => { game.swipe(true); }); act(() => { game.turnTo('plenty'); }); act(() => { game.swipe(false); }); expect(now()).toBe('plenty');
  await vi.waitFor(() => { expect(game.live).toBe(true); }); act(() => { game.begin(); }); expect(now()).toBe('warm'); act(() => { game.title(); }); expect(now()).toBe('plenty');
  const see = vi.spyOn(document, 'visibilityState', 'get'), turn = (how: 'hidden' | 'visible'): void => { see.mockReturnValue(how); act(() => { document.dispatchEvent(new Event('visibilitychange')); }); }, plays = vi.spyOn(SoundEngine.prototype, 'musical', 'get').mockReturnValue(true);
  act(() => { game.swipe(true); }); act(() => { game.turnTo('gisborne'); }); turn('hidden'); act(() => { game.swipe(false); }); expect(now(), 'where nobody sees it').toBe('plenty'); turn('visible'); expect(now()).toBe('title'); see.mockRestore(); plays.mockRestore();
  cleanup();
  const locked = await at(false); act(() => { locked.swipe(true); }); act(() => { locked.turnTo('plenty'); }); act(() => { locked.swipe(false); });
  expect([locked.card, now()]).toEqual(['plenty', 'title']);
});
it('has the song of the island with its card, also through an evening there, and not while it is locked', async () => {
  document.head.innerHTML = `<meta name="sounds" content="${ALL} sound/music-cabbage.mp3?v=1">`; const WON = { bestKg: 31, wins: 1 };
  for (const [feats, song] of [[{ gisborne: WON, plenty: WON }, 'title'], [{ gisborne: WON, plenty: WON, canterbury: WON }, 'cabbage']] as const) {
    const game = new Game(store({ feats })); render(<App game={game} />); await screen.findByTestId('start'); await vi.waitFor(() => { expect(game.live).toBe(true); }); act(() => { game.turnTo('cabbage'); }); expect(now()).toBe(song);
    if (song === 'cabbage') { await act(() => game.openEvening()); expect([game.screen, now()]).toEqual(['evening', 'cabbage']); act(() => { game.evening?.on.leave(); }); act(() => { game.turnTo('gisborne'); }); expect(now()).toBe('title'); }
    cleanup();
  }
});
it('has no music where it, or all sound, is not wanted', async () => {
  const game = await on(newGame(5), { music: false });
  expect(now()).toBeNull();
  act(() => { game.set({ music: true }); }); expect(now()).toBe('warm');
  act(() => { game.set({ sound: false }); }); expect(now()).toBeNull();
});
it('has them kept for playing without a net from the first touch on, where any are wanted', async () => {
  const game = await on(newGame(5));
  expect(keeps).not.toHaveBeenCalled();
  const touch = (): number => { keeps.mockClear(); fireEvent.pointerUp(window); return keeps.mock.calls.length; };
  for (const [settings, wanted] of [[{}, true], [{ music: false }, true], [{ voices: false }, false], [{ music: true }, true], [{ sound: false }, false]] as const) { act(() => { game.set(settings); }); expect(touch() > 0, JSON.stringify(settings)).toBe(wanted); }
});
it('offers to turn off what there is, and says who made it', async () => {
  const game = await on(newGame(5)), settings = (): void => { act(() => { game.open('almanac'); }); act(() => { game.open('settings'); }); clock += 500; };
  settings();
  const row = (name: string): HTMLElement | null => screen.queryByRole('switch', { name: new RegExp(`^${name}`) });
  expect(row('Music')).toHaveTextContent('Made with AI, by Suno'); expect(row('Voices')).toHaveTextContent('Made with AI, by ElevenLabs');
  fireEvent.click(row('Music') as HTMLElement);
  expect([game.profile.settings.music, game.profile.settings.voices]).toEqual([false, true]);
  act(() => { game.set({ sound: false }); });
  expect(row('Voices')).toBeDisabled(); expect(row('Voices')).not.toBeChecked();
  document.head.innerHTML = '<meta name="sounds" content="sound/voice-won.mp3?v=1">';
  settings();
  expect(row('Music')).toBeNull(); expect(row('Voices')).not.toBeNull();
});
it('asks for no song of a title that nobody sees, and anew once it is seen, but leaves one that plays, and that of a run', async () => {
  const see = vi.spyOn(document, 'visibilityState', 'get'), turn = (how: 'hidden' | 'visible'): void => { see.mockReturnValue(how); act(() => { document.dispatchEvent(new Event('visibilitychange')); }); }, plays = vi.spyOn(SoundEngine.prototype, 'musical', 'get').mockReturnValue(false), game = await on(newGame(5));
  turn('hidden'); expect(music.mock.lastCall?.[0]).not.toBeNull(); turn('visible'); act(() => { game.title(); }); expect(music.mock.lastCall).toEqual([expect.any(String), 300]);
  turn('hidden'); expect(music.mock.lastCall?.[0]).toBeNull(); turn('visible'); expect(music.mock.lastCall).toEqual([expect.any(String), 300]);
  plays.mockReturnValue(true); turn('hidden'); expect(music.mock.lastCall?.[0]).not.toBeNull(); see.mockRestore(); plays.mockRestore();
});
