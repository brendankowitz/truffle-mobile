/** Everything round the rules: what is saved, what is held, the mornings out, and the other tab. */
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { newDog } from '@game/cards';
import { COMPANIONS } from '@game/content';
import { NATURE } from '@game/dog';
import { cropOf } from '@game/ground';
import { FIELD, praise, pull, type Hunt, type Spot } from '@game/hunt';
import { newGame } from '@game/newGame';
import { starsOf } from '@game/stars';
import type { GameState, Phase } from '@game/state';
import { apply, canHunt, hasFruit } from '@game/step';
import { browserStore, isOpen, KEY, newProfile, openRun, withRun, type Profile } from '@progress/profile';
import { SoundEngine } from './audio/SoundEngine';
import { reach, StageStub, store, stubMedia, type Kept } from './drive.testkit';
import { Game } from './Game';
import { offline } from './offline';

vi.mock('@render/Stage', async () => ({ Stage: (await import('./drive.testkit')).StageStub }));
/** A game listens to the page for as long as it lives, so each test takes its games' ears away again. */
const heard: (() => void)[] = [];
beforeEach(() => {
  stubMedia();
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => { add(type, listener); heard.push(() => { target.removeEventListener(type, listener); }); });
  }
});
afterEach(() => { for (const remove of heard.splice(0)) remove(); vi.restoreAllMocks(); });

const settings = { ...newProfile().settings, calm: true };
/** A game with its picture up, on the title. */
async function open(kept: Kept = store()): Promise<{ game: Game; kept: Kept; stage: StageStub }> {
  const game = new Game(kept);
  game.attach(document.createElement('div'));
  await vi.waitFor(() => { expect(game.screen).toBe('title'); });
  return { game, kept, stage: StageStub.last };
}
/** One that has gone on with the given orchard. */
async function playing(run: GameState, profile: Partial<Profile> = {}): Promise<{ game: Game; kept: Kept; stage: StageStub; state: GameState }> {
  const up = await open(store({ run, ...profile }));
  up.game.goOn();
  return { ...up, state: up.game.state as GameState };
}
/** A winter to hunt in, with truffle under block 5, where the tests go. */
const winter = (): GameState => reach((s) => s.phase === 'work' && s.season > 26 && hasFruit(s) && s.hunted.length === 0 && s.labour >= 3 && s.cash > 1000 && s.seen.includes('wrong') && s.blocks.some((block) => block.id === 5 && cropOf(s, block).black > 0.5));

const look = (state: DocumentVisibilityState): void => { vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state); document.dispatchEvent(new Event('visibilitychange')); };

describe('saving', () => {
  it('keeps a new orchard at once, and counts it', async () => {
    const { game, kept } = await open();
    game.begin();
    expect([game.screen, game.letter, kept.profile().orchards]).toEqual(['play', true, 1]);
    expect(openRun(kept.profile())).toEqual(game.state);
  });
  it('keeps what came of every command', async () => {
    const { game, kept } = await playing(newGame(5));
    for (const command of [{ type: 'job', job: 'lime', blocks: [0, 1] }, { type: 'borrow', amount: 1000 }, { type: 'end' }, { type: 'card', pick: 0 }] as const) {
      const writes = kept.writes;
      game.do(command);
      expect(kept.writes).toBeGreaterThan(writes);
      expect(openRun(kept.profile())).toEqual(JSON.parse(JSON.stringify(game.state)));
    }
    expect(game.state?.season).toBe(1);
  });
  const PHASES: readonly (readonly [string, Phase, (s: GameState) => boolean])[] = [
    ['work', 'work', () => true], ['an event unanswered', 'event', (s) => s.event?.step === 'ask'], ['an event told', 'event', (s) => s.event?.step === 'told'], ['an event guessed', 'event', (s) => s.event?.step === 'guessed'],
    ['a hunt', 'hunt', () => true], ['a basket', 'work', (s) => s.crop !== null], ['an evening', 'evening', () => true], ['a lifeline', 'lifeline', () => true], ['the loan cleared', 'won', () => true],
  ];
  it.each(PHASES)('comes back to %s after a reload', async (_, phase, more) => {
    const run = reach((s) => s.phase === phase && more(s));
    const { game, stage } = await playing(run);
    expect(game.screen).toBe('play');
    expect(game.state).toEqual(run);
    if (phase === 'hunt') await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    else expect(stage.openHunt).not.toHaveBeenCalled();
  });
  it('notes a page of the Almanac when it turns up, and only once', async () => {
    const { game, kept } = await playing(newGame(5));
    game.do({ type: 'job', job: 'lime', blocks: [0] });
    expect([game.fresh, game.profile.pages, game.profile.unread]).toEqual(['soil', ['soil'], ['soil']]);
    game.do({ type: 'job', job: 'lime', blocks: [1] });
    expect([game.fresh, kept.profile().pages, kept.profile().unread]).toEqual([null, ['soil'], ['soil']]);
  });
  it('saves when the page is hidden or left', async () => {
    const { game, kept } = await playing(newGame(5));
    (game.state as GameState).cash = 123;
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(openRun(kept.profile())?.cash).toBe(123);
    (game.state as GameState).cash = 456;
    window.dispatchEvent(new Event('pagehide'));
    expect(openRun(kept.profile())?.cash).toBe(456);
  });
  it.each([
    ['on the title', (game: Game) => { game.title(); }],
    ['in the middle of a season', () => undefined],
    ['on a morning', (game: Game) => { game.look('hire'); game.tapBlock(5); game.setOut(); }],
    ['in a lesson that is still loading', (game: Game, stage: StageStub) => { stage.openHunt.mockReturnValueOnce(new Promise(() => undefined)); game.train(); }],
  ])('has nothing left to write back once the save is cleared %s', async (_, go) => {
    const { game, kept, stage } = await playing({ ...winter(), dog: newDog() }, { note: 'mine', pages: ['soil'], bestKg: 12 });
    go(game, stage);
    // As when the interface breaks: what is in memory is saved, and then the player clears it.
    game.broke();
    expect(kept.profile()).toMatchObject({ note: 'mine' });
    game.clear();
    window.dispatchEvent(new Event('pagehide'));
    game.endOuting(); game.skipOuting();
    window.dispatchEvent(new Event('pagehide'));
    expect(kept.profile()).toEqual(newProfile());
  });
  it('keeps a run that is over until its gate is closed, and counts it once, however often it is looked at', async () => {
    const run = reach((s) => s.phase === 'won'), { game, kept } = await playing(run, { orchards: 1 });
    game.do({ type: 'finish' });
    const { text } = kept, once = kept.profile();
    expect([openRun(once)?.phase, openRun(once)?.ending, once.wins, once.orchards, once.bestKg]).toEqual(['over', 'won', 1, 1, run.bestKg]);
    // The page is left and comes back, is loaded again, and is open in two windows.
    window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow'));
    expect([game.screen, kept.text]).toEqual(['play', text]);
    const again = (await open(kept)).game, third = (await open(kept)).game;
    for (const one of [again, third]) {
      one.goOn();
      one.do({ type: 'finish' }); one.do({ type: 'end' });
      expect([one.screen, one.state, kept.text]).toEqual(['play', openRun(once), text]);
    }
    again.write('Lime first.');
    again.title();
    expect([again.screen, kept.profile()]).toEqual(['title', { ...withRun(once, null), note: 'Lime first.' }]);
    // The gate that is closed in one window is closed in the others.
    third.title();
    expect([openRun(third.profile), third.profile.note, kept.profile()]).toEqual([null, 'Lime first.', { ...withRun(once, null), note: 'Lime first.' }]);
  });
  it('starts a new orchard over a run that is over, with what that one left', async () => {
    const run = Object.assign(reach((s) => s.phase === 'won'), { cash: 25_000 }), { game, kept } = await playing(run, { orchards: 1 });
    game.do({ type: 'finish' });
    const again = (await open(kept)).game;
    again.begin();
    expect(again.state).toMatchObject({ season: 0, phase: 'work', cash: 72_500 });
    expect(kept.profile()).toMatchObject({ orchards: 2, wins: 1, runs: { gisborne: { season: 0, phase: 'work' } } });
  });
  it('carries over money and the dog when the book is closed, and drops the run with the gate', async () => {
    const run = reach((s) => s.phase === 'won');
    Object.assign(run, { cash: 25_000, reputation: 9, dog: newDog() });
    const { game, kept } = await playing(run);
    game.do({ type: 'finish' });
    expect(kept.profile()).toMatchObject({ runs: { gisborne: { phase: 'over' } }, wins: 1, bestKg: run.bestKg, feats: { gisborne: { wins: 1, bestKg: run.bestKg } }, carry: { cash: 2500, reputation: 2, mudge: true } });
    game.title();
    expect([game.state, openRun(kept.profile())]).toEqual([null, null]);
    game.begin();
    expect(game.state).toMatchObject({ cash: 72_500, dog: { name: 'mudge' } });
  });
});

it('goes on with a winter morning at the Kennel, where it was left from', async () => {
  const run = winter(); apply(run, { type: 'harvest', way: 'hire', block: run.blocks.find((block) => canHunt(run, block))?.id ?? 0 });
  const { game } = await playing(run);
  expect([run.phase, game.tab]).toEqual(['hunt', 'kennel']);
});

describe('the pictures of a hunt', () => {
  const out = async (run: GameState): Promise<{ game: Game; stage: StageStub; state: GameState }> => {
    const up = await playing(run);
    up.game.look('rake'); up.stage.freeHunt.mockClear();
    return up;
  };
  it('are kept between the hunts of one winter, and let go at home, when the season ends and when the page is hidden', async () => {
    for (const leave of [(game: Game) => { game.title(); }, (game: Game) => { game.do({ type: 'end' }); }, (game: Game) => { game.sell(); }]) {
      const { game, stage } = await out({ ...winter(), crop: { black: 1, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'rake' } });
      game.tapBlock(3); game.setOut();
      expect(stage.freeHunt).not.toHaveBeenCalled();
      leave(game);
      expect(stage.freeHunt).toHaveBeenCalled();
    }
    const { stage } = await out(winter()), seen = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stage.freeHunt).toHaveBeenCalled();
    seen.mockRestore();
  });
  it('are let go when no hunt is left', async () => {
    const { game, stage } = await out({ ...winter(), labour: 1 });
    game.tapBlock(3); game.setOut();
    expect(stage.freeHunt).toHaveBeenCalled();
  });
});

describe('another tab', () => {
  const later = (): string => JSON.stringify({ ...newProfile(), note: 'from next door', runs: { gisborne: newGame(9) } });
  it('makes this one step back, and take what was saved there', async () => {
    const { game, kept, stage } = await playing(newGame(5));
    kept.text = later();
    const writes = kept.writes;
    window.dispatchEvent(new StorageEvent('storage'));
    expect([game.screen, game.state, game.outing, game.profile.note, kept.writes]).toEqual(['title', null, null, 'from next door', writes]);
    expect(stage.closeHunt).toHaveBeenCalled();
    game.goOn();
    expect(game.state).toMatchObject({ seed: 9 });
  });
  it.each([
    ['a held job and the look below', (game: Game) => { game.hold('lime'); game.mark(1, true); game.lift(); }],
    ['a chosen block', (game: Game) => { game.tapBlock(2); }],
    ['who goes looking, and where', (game: Game) => { game.look('hire'); game.tapBlock(5); }],
    ['the letter and the news of a page', (game: Game) => { game.begin(); game.do({ type: 'job', job: 'lime', blocks: [0] }); }],
    ['the first truffle', (game: Game) => { game.firstEver = true; }],
  ])('lets go of %s when it steps back', async (_, take) => {
    const { game, kept } = await playing(newGame(5));
    take(game);
    kept.text = later();
    window.dispatchEvent(new StorageEvent('storage'));
    game.goOn();
    expect([game.held, game.chosen, game.way, game.below, game.letter, game.firstEver, game.fresh]).toEqual([null, null, null, false, false, false, null]);
  });
  it('loses nothing that is still to be seen on the way to the title and back', async () => {
    const { game } = await open();
    game.begin();
    expect(game.letter).toBe(true);
    game.readLetter();
    game.do({ type: 'job', job: 'lime', blocks: [0] });
    game.open('settings');
    game.back();
    expect([game.screen, game.fresh]).toEqual(['play', 'soil']);
    const run = structuredClone(game.state);
    game.title();
    game.goOn();
    // The card in the dock goes, and the page stays marked as unread.
    expect([game.screen, game.state, game.fresh, game.profile.unread]).toEqual(['play', run, null, ['soil']]);
    game.title();
    game.begin();
    expect(game.letter).toBe(true);
  });
  it.each([['the profile has been written', KEY], ['all storage has been cleared', null]])('steps back when %s', async (_, key) => {
    const { game, kept } = await playing(newGame(5));
    kept.text = later();
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect([game.screen, game.state]).toEqual(['title', null]);
  });
  it('stays with the run when some other page writes something of its own', async () => {
    const { game, kept, state } = await playing(newGame(5));
    kept.text = later();
    window.dispatchEvent(new StorageEvent('storage', { key: 'someone.elses.key' }));
    expect([game.screen, game.profile.note]).toEqual(['play', '']);
    expect(game.state).toBe(state);
  });
  it.each([true, false])('takes over less movement set to %s there, on the picture too', async (calm) => {
    const { game, kept, stage } = await playing(newGame(5), { settings: { ...settings, calm: !calm } });
    expect(stage.still).toBe(!calm);
    kept.text = JSON.stringify({ ...newProfile(), settings: { ...settings, calm } });
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect([game.calm, stage.still]).toEqual([calm, calm]);
  });
  /** A game whose picture is still on its way, when another tab writes. */
  async function overtaken(text: string): Promise<{ game: Game; kept: Kept }> {
    const kept = store({ note: 'old' }), game = new Game(kept);
    game.attach(document.createElement('div'));
    expect(game.screen).toBe('loading');
    kept.text = text;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(game.screen).toBe('loading');
    await vi.waitFor(() => { expect(game.screen).toBe('title'); });
    return { game, kept };
  }
  it('keeps what another tab saved while this one was loading', async () => {
    const { game, kept } = await overtaken(later());
    expect([game.profile.note, kept.profile().note, openRun(kept.profile())?.seed]).toEqual(['from next door', 'from next door', 9]);
  });
  const NEWER = JSON.stringify({ version: newProfile().version + 1, everything: 'else' });
  it('leaves a later game alone that arrived while this one was loading', async () => {
    const { game, kept } = await overtaken(NEWER);
    game.begin();
    game.title();
    expect([game.kept, kept.writes, kept.text]).toEqual([false, 0, NEWER]);
  });
  it('never writes over a save from a later game', async () => {
    const { game, kept } = await open(store(NEWER));
    game.begin();
    game.do({ type: 'job', job: 'lime', blocks: [0] });
    game.set({ sound: false });
    game.write('mine');
    game.title();
    window.dispatchEvent(new Event('pagehide'));
    expect([game.kept, kept.writes, kept.text]).toEqual([false, 0, NEWER]);
  });
  it.each([
    ['in the middle of a season', () => undefined],
    ['on a morning', (game: Game) => { game.look('hire'); game.tapBlock(5); game.setOut(); }],
    ['in a lesson', (game: Game) => { game.train(); }],
  ])('steps back from one that another tab has brought, and never writes over it either: %s', async (_, go) => {
    const { game, kept, stage } = await playing({ ...winter(), dog: newDog() }, { settings: { ...settings, large: true } });
    go(game);
    kept.text = NEWER;
    const writes = kept.writes;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect([game.screen, game.state, game.outing, openRun(game.profile)]).toEqual(['title', null, null, null]);
    expect(stage.closeHunt).toHaveBeenCalled();
    // The page keeps the size of its letters for whoever has to read what it says now.
    expect(game.profile.settings.large).toBe(true);
    game.begin();
    game.do({ type: 'end' });
    game.title();
    window.dispatchEvent(new Event('pagehide'));
    expect([game.kept, kept.writes, kept.text]).toEqual([false, writes, NEWER]);
  });
});

describe('a save from a later game that no event told of', () => {
  const NEWER = JSON.stringify({ version: newProfile().version + 1, everything: 'else' });
  it.each([
    ['the page is left and comes back', () => { window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow')); }],
    ['something is done', (game: Game) => { game.do({ type: 'end' }); }],
    ['a setting is flipped', (game: Game) => { game.set({ large: true }); }],
    ['the interface breaks and the save is cleared', (game: Game) => { game.broke(); game.clear(); window.dispatchEvent(new Event('pagehide')); }],
    ['the save is cleared at once', (game: Game) => { game.clear(); window.dispatchEvent(new Event('pagehide')); }],
    ['everything is forgotten in the settings', (game: Game) => { game.forget(); game.begin(); }],
  ])('is not written over when %s', async (_, go) => {
    const { game, kept } = await playing(newGame(5));
    kept.text = NEWER;
    const { writes } = kept;
    go(game);
    expect([game.kept, kept.writes, kept.text]).toEqual([false, writes, NEWER]);
  });
  const spring = (): GameState => newGame(5);
  it.each<readonly [string, (game: Game) => void, () => GameState]>([
    ['a command', (game: Game) => { game.do({ type: 'end' }); }, spring],
    ['a note', (game: Game) => { game.write('sour'); }, spring],
    ['a setting', (game: Game) => { game.open('settings'); game.set({ large: true }); }, spring],
    ['the way back from the Almanac', (game: Game) => { game.open('almanac'); game.back(); }, spring],
    ['closing the Almanac, which keeps the note and then goes back', (game: Game) => { game.open('almanac'); game.write('sour'); game.back(); }, spring],
    ['a new orchard', (game: Game) => { game.begin(); }, spring],
    ['the way to the title', (game: Game) => { game.title(); }, spring],
    ['a morning out', (game: Game) => { game.look('mudge'); game.tapBlock(3); game.setOut(); }, winter],
    ['the end of a lesson', (game: Game) => { game.train(); game.endOuting(); }, winter],
  ])('brings the title up at %s', async (_, go, run) => {
    const { game, kept } = await playing(run());
    game.set({ calm: true });
    kept.text = NEWER;
    const { writes } = kept;
    go(game);
    expect([game.screen, game.state, game.outing, game.kept, openRun(game.profile), game.profile.settings.calm]).toEqual(['title', null, null, false, null, true]);
    expect([kept.writes, kept.text]).toEqual([writes, NEWER]);
    // Whoever plays on from there has been told, and is let be.
    game.begin(); game.do({ type: 'end' });
    window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow'));
    expect([game.screen, game.state?.season, kept.writes, kept.text]).toEqual(['play', 0, writes, NEWER]);
  });
  it.each([
    ['by Back', () => { window.dispatchEvent(new Event('pagehide')); }, () => { window.dispatchEvent(new Event('pageshow')); }],
    ['from behind another window', () => { look('hidden'); }, () => { look('visible'); }],
  ] as const)('leaves the page as it is while it is being left, and brings the title up when it comes back %s', async (_, away, back) => {
    const { game, kept } = await playing(newGame(5));
    kept.text = NEWER;
    const { writes } = kept;
    away();
    expect([game.screen, game.state?.seed, kept.writes, kept.text]).toEqual(['play', 5, writes, NEWER]);
    back();
    expect([game.screen, game.state, game.kept, kept.writes, kept.text]).toEqual(['title', null, false, writes, NEWER]);
  });
  it('is not taken for one when the page comes back to its own', async () => {
    const { game } = await playing(newGame(5));
    window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow'));
    expect([game.screen, game.state?.seed]).toEqual(['play', 5]);
  });
  it.each(['clear', 'forget'] as const)('leaves the settings as they are when it is in the way of %s', async (away) => {
    const { game, kept } = await playing(newGame(5));
    game.set({ large: true });
    kept.text = NEWER;
    game[away]();
    expect([game.screen, game.kept, game.profile.settings.large, kept.text]).toEqual(['title', false, true, NEWER]);
  });
  it.each([['cannot be read at all', '{"version":1,"run":'], ['is of no known shape', '[1, 2]'], ['has a damaged run', JSON.stringify({ ...newProfile(), runs: { gisborne: { version: 1 } } })]])('is not what a save is taken for that %s: it can be cleared', async (_, text) => {
    for (const away of ['clear', 'forget'] as const) {
      const { game, kept } = await open(store(text));
      kept.text = text;
      game[away]();
      expect([game.kept, kept.profile()]).toEqual([true, newProfile()]);
    }
  });
  it('is no longer in the way once a save that can be read is there, also when no event told of it: that one is shown first, and can then be forgotten', async () => {
    const { game, kept } = await open(store(NEWER));
    expect(game.kept).toBe(false);
    kept.text = JSON.stringify({ ...newProfile(), note: 'back again' });
    game.forget();
    expect([game.kept, game.screen, kept.profile().note]).toEqual([true, 'title', 'back again']);
    game.forget();
    expect(kept.profile()).toEqual(newProfile());
    game.begin();
    expect(openRun(kept.profile())).toEqual(game.state);
  });
  it.each([['is gone', null], ['has been cut short', `{"version":${newProfile().version + 1},`]])('is no longer in the way once it %s, and what is played is saved', async (_, there) => {
    for (const go of [(game: Game) => { game.do({ type: 'end' }); }, () => { window.dispatchEvent(new Event('pageshow')); }, () => { window.dispatchEvent(new StorageEvent('storage', { key: null })); }, () => { window.dispatchEvent(new Event('pagehide')); }]) {
      const { game, kept } = await playing(newGame(5));
      kept.text = NEWER;
      game.do({ type: 'end' });
      game.begin(); game.readLetter();
      expect([game.screen, game.kept, kept.text]).toEqual(['play', false, NEWER]);
      kept.text = there;
      go(game);
      expect([game.screen, game.kept, game.saves]).toEqual(['play', true, true]);
      game.do({ type: 'job', job: 'lime', blocks: [0] });
      expect(openRun(kept.profile())).toEqual(JSON.parse(JSON.stringify(game.state)));
      // The same newer save comes back, and is still not this page's own.
      kept.text = NEWER;
      game.title();
      expect([game.kept, kept.text]).toEqual([false, NEWER]);
      for (const remove of heard.splice(0)) remove();
    }
  });
  const BACK: readonly (readonly [string, (game: Game) => void])[] = [
    ['a return', () => { window.dispatchEvent(new Event('pageshow')); }],
    ['leaving, then a return', () => { window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow')); }],
    ['a setting', (game) => { game.open('settings'); game.set({ large: true }); }],
    ['a command in a new orchard', (game) => { game.begin(); game.readLetter(); game.do({ type: 'end' }); }],
    ['the event', () => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); }],
  ];
  const mine = { pages: ['a'], note: 'mine', orchards: 4, wins: 2, bestKg: 21 };
  it.each(BACK)('that the browser has lost again gives the orchard from before it back at %s', async (_, go) => {
    for (const between of [[], [null]]) {
      const { game, kept } = await playing(newGame(5), mine);
      game.do({ type: 'end' });
      const own = kept.text;
      for (const text of [NEWER, ...between]) { kept.text = text; window.dispatchEvent(new Event('pageshow')); }
      expect([game.screen, game.state, game.profile.orchards]).toEqual(['title', null, 0]);
      kept.text = own;
      go(game);
      window.dispatchEvent(new Event('pagehide'));
      expect([game.screen, game.kept, kept.text]).toEqual(['title', true, own]);
      expect(game.profile).toMatchObject({ ...mine, runs: { gisborne: { seed: 5, phase: 'evening' } } });
      for (const remove of heard.splice(0)) remove();
    }
  });
  it.each(BACK)('that has given way to a save with a damaged run costs no more than that run at %s', async (_, go) => {
    const { game, kept } = await playing(newGame(5));
    kept.text = NEWER;
    window.dispatchEvent(new Event('pageshow'));
    kept.text = JSON.stringify({ ...newProfile(), ...mine, runs: { gisborne: { version: 1 } } });
    go(game);
    window.dispatchEvent(new Event('pagehide'));
    expect([game.screen, game.kept]).toEqual(['title', true]);
    expect(kept.profile()).toMatchObject({ ...mine, runs: {} });
  });
  it('is not written over when it comes back after a save that can be read', async () => {
    const { game, kept } = await playing(newGame(5));
    kept.text = NEWER;
    window.dispatchEvent(new Event('pageshow'));
    kept.text = JSON.stringify({ ...newProfile(), runs: { gisborne: newGame(9) } });
    window.dispatchEvent(new Event('pageshow'));
    game.goOn(); game.do({ type: 'end' });
    expect(openRun(kept.profile())?.seed).toBe(9);
    kept.text = NEWER;
    window.dispatchEvent(new Event('pagehide')); game.do({ type: 'card', pick: 0 }); game.set({ large: true });
    expect([game.screen, game.kept, kept.text]).toEqual(['title', false, NEWER]);
  });
  it('is no longer in the way once a save that can be read has come in its place', async () => {
    const { game, kept } = await open(store(NEWER));
    expect(game.kept).toBe(false);
    kept.text = JSON.stringify({ ...newProfile(), note: 'back again' });
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect([game.kept, game.profile.note]).toEqual([true, 'back again']);
    game.write('and mine');
    expect(kept.profile().note).toBe('and mine');
  });
});

describe('a later save of the same version that no event told of', () => {
  const later = (): string => JSON.stringify({ ...newProfile(), settings, note: 'from next door', orchards: 3, runs: { gisborne: newGame(9) } });
  const spring = (): GameState => newGame(5);
  const leaves = (): void => { window.dispatchEvent(new Event('pagehide')); }, returns = (): void => { window.dispatchEvent(new Event('pageshow')); };
  const WAYS: readonly (readonly [string, (game: Game) => void, () => GameState])[] = [
    ['a command', (game) => { game.do({ type: 'end' }); }, spring],
    ['a note', (game) => { game.write('sour'); }, spring],
    ['a setting', (game) => { game.open('settings'); game.set({ large: true }); }, spring],
    ['the way back from the Almanac', (game) => { game.open('almanac'); game.write('sour'); game.back(); }, spring],
    ['a new orchard', (game) => { game.begin(); }, spring],
    ['the way to the title', (game) => { game.title(); }, spring],
    ['a morning out', (game) => { game.look('mudge'); game.tapBlock(3); game.setOut(); }, winter],
    ['the end of a lesson', (game) => { game.train(); game.endOuting(); }, winter],
    ['forgetting everything', (game) => { game.forget(); }, spring],
    ['clearing the save after the interface broke', (game) => { game.broke(); game.clear(); }, spring],
    ['a return by Back', () => { leaves(); returns(); }, spring],
    ['a return from behind another window', () => { look('hidden'); look('visible'); }, spring],
    ['a return of a page that was never told that it was left', () => { returns(); }, spring],
  ];
  it.each(WAYS)('is given way to at %s', async (_, go, run) => {
    const { game, kept } = await playing(run()), text = later();
    kept.text = text;
    go(game);
    expect([game.screen, game.state, game.outing, game.profile.note, kept.text]).toEqual(['title', null, null, 'from next door', text]);
    game.goOn(); game.do({ type: 'end' });
    expect([game.state?.seed, openRun(kept.profile())?.seed, openRun(kept.profile())?.phase, kept.profile().orchards]).toEqual([9, 9, 'evening', 3]);
  });
  it.each([['by Back', leaves], ['behind another window', () => { look('hidden'); }]] as const)('is left alone while the page is being left %s, and nothing moves', async (_, away) => {
    const { game, kept, state } = await playing(newGame(5)), text = later();
    kept.text = text;
    const { writes } = kept;
    away();
    expect([game.screen, kept.writes, kept.text]).toEqual(['play', writes, text]);
    expect(game.state).toBe(state);
  });
  it.each(['loading', 'failed'] as const)('is taken up before there is a picture, with the screen still at %s', async (screen) => {
    const kept = store({ note: 'old' }), game = new Game(kept), text = later();
    if (screen === 'failed') { vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no picture')); vi.spyOn(console, 'error').mockImplementation(() => undefined); }
    game.attach(document.createElement('div'));
    await vi.waitFor(() => { expect(game.screen).toBe(screen); });
    kept.text = text;
    returns();
    expect([game.screen, kept.text]).toEqual([screen, text]);
    if (screen === 'failed') void game.start();
    await vi.waitFor(() => { expect(game.screen).toBe('title'); });
    expect([game.profile.note, openRun(game.profile)?.seed, openRun(kept.profile())?.seed]).toEqual(['from next door', 9, 9]);
  });
  /** What the version before saves. */
  const old = (run: GameState): string => JSON.stringify({ ...newProfile(), version: 1, run }, (key, value: unknown) => (['borrowed', 'place', 'runs', 'feats'].includes(key) ? undefined : value));
  const versionIn = (kept: Kept): unknown => (JSON.parse(kept.text ?? '{}') as { readonly version?: unknown }).version;
  // An old window of the version before may write over it: it can have read the save just before this one's was there.
  it.each<readonly [string, () => void]>([['the event tells of it', () => { window.dispatchEvent(new StorageEvent('storage', { key: KEY })); }], ['no event does', () => undefined], ['the page is left first', () => { leaves(); }]])('is not what the version before wrote over this game: it is kept, and saved again, when %s', async (_, tell) => {
    const { game, kept, state } = await playing(newGame(5));
    game.do({ type: 'end' });
    kept.text = old(newGame(5));
    tell();
    expect([game.screen, game.state === state, state.phase]).toEqual(['play', true, 'evening']);
    game.do({ type: 'card', pick: 0 });
    expect([kept.profile().version, openRun(kept.profile())]).toEqual([newProfile().version, state]);
    expect(state.season).toBe(1);
  });
  it('is not what the version before goes on writing over this game, while there is no room to save it again', async () => {
    const { game, kept, state } = await playing(newGame(5)), run = newGame(5);
    game.do({ type: 'end' });
    kept.full = true;
    kept.text = old(run);
    game.do({ type: 'card', pick: 0 });
    apply(run, { type: 'end' });
    kept.text = old(run);
    game.do({ type: 'end' });
    expect([game.screen, game.state === state, state.season]).toEqual(['play', true, 1]);
    kept.full = false;
    game.do({ type: 'card', pick: 0 });
    expect([kept.profile().version, openRun(kept.profile())]).toEqual([newProfile().version, state]);
  });
  it.each(['loading', 'failed'] as const)('is the first game that the version before saves, when there was nothing yet for this page to read, with the screen still at %s', async (screen) => {
    const kept = store();
    kept.text = null;
    const game = new Game(kept);
    if (screen === 'failed') { vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no picture')); vi.spyOn(console, 'error').mockImplementation(() => undefined); }
    game.attach(document.createElement('div'));
    await vi.waitFor(() => { expect(game.screen).toBe(screen); });
    kept.text = old(newGame(9));
    if (screen === 'failed') void game.start();
    await vi.waitFor(() => { expect(game.screen).toBe('title'); });
    expect([openRun(game.profile)?.seed, JSON.parse(kept.text)]).toMatchObject([9, { version: 1, run: { seed: 9 } }]);
    game.goOn(); game.do({ type: 'end' });
    expect([kept.profile().version, openRun(kept.profile())?.seed, openRun(kept.profile())?.phase]).toEqual([newProfile().version, 9, 'evening']);
  });
  it('is not the first game of the version before once this page plays one of its own, though it could never save it', async () => {
    const kept = store();
    kept.text = null; kept.full = true;
    const { game } = await open(kept);
    game.begin();
    const { state } = game;
    kept.text = old(newGame(9));
    game.do({ type: 'end' });
    expect([game.screen, game.state === state]).toEqual(['play', true]);
  });
  it('is not what the version before saves once its game has been played on here, though that could never be saved', async () => {
    const kept = store(old(newGame(5)));
    kept.full = true;
    const { game } = await open(kept);
    game.goOn(); game.do({ type: 'end' });
    const { state } = game;
    kept.text = old(newGame(9));
    game.do({ type: 'card', pick: 0 });
    expect([game.screen, game.state === state, state?.season]).toEqual(['play', true, 1]);
  });
  it.each<readonly [string, (kept: Kept) => void]>([
    ['nothing was stored', (kept) => { kept.text = null; }], ['its game is only shown', (kept) => { kept.text = old(newGame(5)); }],
    ['there was no room to save it again', (kept) => { kept.text = old(newGame(5)); kept.full = true; }],
  ])('is what the version before saves while nobody has played here: %s', async (_, made) => {
    const kept = store();
    made(kept);
    const { game } = await open(kept);
    kept.full = false;
    kept.text = old(newGame(9));
    game.begin();
    expect([game.screen, openRun(game.profile)?.seed, versionIn(kept)]).toEqual(['title', 9, 1]);
    game.goOn(); game.do({ type: 'end' });
    expect([versionIn(kept), openRun(kept.profile())?.seed]).toEqual([newProfile().version, 9]);
  });
  it('is not taken up by a third window either, since the version that was written over is put back at once', async () => {
    const { game, kept, state } = await playing(newGame(5));
    game.do({ type: 'end' });
    const was = kept.text, stale = old(newGame(5));
    kept.text = stale;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, oldValue: was, newValue: stale }));
    expect([kept.text, game.screen]).toEqual([was, 'play']);
    const third = (await open(kept)).game;
    game.do({ type: 'card', pick: 0 });
    expect([openRun(third.profile)?.phase, game.screen, state.season]).toEqual(['evening', 'play', 1]);
  });
  it.each<readonly [string, (was: string | null, stale: string) => StorageEventInit]>([
    ['something else than what this page holds', (_, stale) => ({ oldValue: later(), newValue: stale })], ['a save that is gone again', (was) => ({ oldValue: was, newValue: old(newGame(7)) })],
  ])('is not put back when it wrote over %s', async (_, event) => {
    const { game, kept } = await playing(newGame(5)), stale = old(newGame(5));
    game.do({ type: 'end' });
    const was = kept.text;
    kept.text = stale;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, ...event(was, stale) }));
    expect(kept.text).toBe(stale);
  });
  it('is put back only once by each of two windows, which then hold the same game', async () => {
    const kept = store({ run: newGame(5) }), one = (await open(kept)).game, two = (await open(kept)).game;
    one.goOn(); one.do({ type: 'end' });
    const tell = (oldValue: string | null): void => { window.dispatchEvent(new StorageEvent('storage', { key: KEY, oldValue, newValue: kept.text })); };
    tell(null);
    const was = kept.text, stale = old(newGame(5)), { writes } = kept;
    kept.text = stale; tell(was);
    for (let i = 0; i < 5; i += 1) tell(stale);
    expect([kept.writes - writes, kept.text, openRun(one.profile)?.phase, openRun(two.profile)?.phase]).toEqual([1, was, 'evening', 'evening']);
  });
  it('is not the game of the version before when everything has been forgotten here', async () => {
    const { game, kept } = await playing(newGame(5));
    game.forget();
    kept.text = old(newGame(5));
    game.begin();
    expect([game.screen, openRun(kept.profile())?.seed === game.state?.seed]).toEqual(['play', true]);
  });
  it.each(['hidden', 'left'] as const)('is what the version before plays on while this page is loading, though it was %s meanwhile', async (how) => {
    const run = newGame(5), kept = store(old(run)), game = new Game(kept);
    game.attach(document.createElement('div'));
    expect(game.screen).toBe('loading');
    if (how === 'left') { leaves(); returns(); } else { look('hidden'); look('visible'); }
    for (const command of [{ type: 'end' }, { type: 'card', pick: 0 }] as const) apply(run, command);
    kept.text = old(run);
    await vi.waitFor(() => { expect(game.screen).toBe('title'); });
    expect(openRun(game.profile)?.season).toBe(1);
  });
  it.each(['loading', 'failed'] as const)('is left where it is when this page is left with the screen still at %s, so that the version before can go on', async (screen) => {
    const text = old(newGame(5)), kept = store(text), game = new Game(kept);
    if (screen === 'failed') { vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no picture')); vi.spyOn(console, 'error').mockImplementation(() => undefined); }
    game.attach(document.createElement('div'));
    await vi.waitFor(() => { expect(game.screen).toBe(screen); });
    look('hidden'); leaves();
    expect([kept.writes, kept.text]).toEqual([0, text]);
  });
  // Two windows on the version before, and one of them loads the new release: until it has a picture it has read the old save, and written nothing yet.
  it.each(['loading', 'failed'] as const)('is what the version before played on from the save that this page read, with the screen still at %s', async (screen) => {
    const run = newGame(5), kept = store(old(run)), game = new Game(kept);
    if (screen === 'failed') { vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no picture')); vi.spyOn(console, 'error').mockImplementation(() => undefined); }
    game.attach(document.createElement('div'));
    await vi.waitFor(() => { expect(game.screen).toBe(screen); });
    for (const command of [{ type: 'end' }, { type: 'card', pick: 0 }] as const) apply(run, command);
    const text = old(run);
    kept.text = text;
    if (screen === 'failed') void game.start();
    await vi.waitFor(() => { expect(game.screen).toBe('title'); });
    game.goOn(); game.do({ type: 'end' });
    expect([kept.profile().version, openRun(kept.profile())?.season, openRun(kept.profile())?.phase]).toEqual([newProfile().version, 1, 'evening']);
    // From here on the old window is the one that is behind.
    kept.text = text;
    game.do({ type: 'card', pick: 0 });
    expect([game.screen, kept.profile().version, openRun(kept.profile())?.season]).toEqual(['play', newProfile().version, 2]);
  });
  it('is found again each time, when two windows are played in turn', async () => {
    const kept = store({ run: newGame(5) }), one = (await open(kept)).game, two = (await open(kept)).game;
    one.goOn(); one.do({ type: 'end' });
    two.goOn(); two.do({ type: 'end' });
    expect([two.screen, openRun(two.profile)?.phase]).toEqual(['title', 'evening']);
    two.goOn(); two.do({ type: 'card', pick: 0 });
    const text = kept.text;
    one.do({ type: 'card', pick: 1 });
    expect([one.screen, kept.text]).toEqual(['title', text]);
  });
  it.each([['the event tells of it', true], ['no event does', false]])('may be one that this window has had itself, and then counts only when %s', async (_, told) => {
    const { game, kept } = await playing(newGame(5)), was = kept.text;
    // The other window has turned back the one thing that was done here.
    game.set({ large: true });
    kept.text = was;
    window.dispatchEvent(told ? new StorageEvent('storage', { key: KEY, newValue: was }) : new Event('pageshow'));
    expect([game.screen, game.profile.settings.large]).toEqual(told ? ['title', false] : ['play', true]);
  });
  it('does not count by an event that told of something else than what is there', async () => {
    const { game, kept } = await playing(newGame(5)), was = kept.text;
    game.do({ type: 'end' });
    kept.text = was;
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: later() }));
    expect([game.screen, game.state?.phase]).toEqual(['play', 'evening']);
  });
  it('may be one in which everything was forgotten', async () => {
    const { game, kept } = await playing(newGame(5));
    game.do({ type: 'end' });
    const other = (await open(kept)).game;
    other.forget();
    returns();
    expect([game.screen, game.profile, kept.profile()]).toEqual(['title', newProfile(), newProfile()]);
  });
  it('is not read twice when the event comes after all', async () => {
    const { game, kept } = await playing(newGame(5));
    kept.text = later();
    game.do({ type: 'end' });
    game.goOn();
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect([game.screen, game.state?.seed]).toEqual(['play', 9]);
  });
});

describe('a player alone', () => {
  const away = (): void => { look('hidden'); window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('pageshow')); look('visible'); window.dispatchEvent(new StorageEvent('storage', { key: KEY })); };
  /** Plays a year, and is called away after every command. */
  function year(game: Game, after: () => void = () => undefined): void {
    for (let i = 0; i < 4; i += 1) for (const command of [{ type: 'job', job: 'lime', blocks: [i] }, { type: 'end' }, { type: 'card', pick: 0 }, { type: 'answer', choice: 1 }, { type: 'guess', label: 'true' }, { type: 'goOn' }] as const) { game.do(command); after(); away(); expect(game.screen).toBe('play'); }
    expect([game.state?.season, game.state?.blocks.filter(({ doses }) => doses > 0).length]).toEqual([4, 4]);
  }
  it('is never sent back to the title, from a first start with nothing stored', async () => {
    const kept = store(); kept.text = null;
    const { game } = await open(kept);
    game.begin();
    year(game, () => { expect(openRun(kept.profile())).toEqual(JSON.parse(JSON.stringify(game.state))); });
  });
  /** Seven commands, and what was stored before each of them. */
  async function played(): Promise<{ game: Game; kept: Kept; state: GameState; was: (string | null)[] }> {
    const { game, kept, state } = await playing(newGame(5)), was: (string | null)[] = [];
    for (const command of [{ type: 'job', job: 'lime', blocks: [0] }, { type: 'end' }, { type: 'card', pick: 0 }, { type: 'job', job: 'lime', blocks: [1] }, { type: 'job', job: 'lime', blocks: [2] }, { type: 'end' }, { type: 'card', pick: 0 }] as const) { was.push(kept.text); game.do(command); expect(kept.text).not.toBe(was.at(-1)); }
    return { game, kept, state, was };
  }
  const BACK: readonly (readonly [string, () => void])[] = [['a command', () => undefined], ['a return by Back', () => { window.dispatchEvent(new Event('pageshow')); }], ['a return from behind another window', () => { look('visible'); }], ['the page being left', () => { window.dispatchEvent(new Event('pagehide')); }]];
  it.each(BACK)('stays with its game at %s when the browser has lost the last writes, however many of seven', async (_, go) => {
    for (const lost of [1, 2, 3, 4, 5, 6, 7]) {
      const { game, kept, state, was } = await played();
      kept.text = was.at(-lost) ?? null;
      go();
      expect([lost, game.screen, game.state === state]).toEqual([lost, 'play', true]);
      game.do({ type: 'job', job: 'lime', blocks: [3] });
      expect([game.screen, openRun(kept.profile())]).toEqual(['play', JSON.parse(JSON.stringify(state))]);
      for (const remove of heard.splice(0)) remove();
    }
  });
  it.each([['refuses to write', () => store()], ['keeps nothing at all', () => { const kept = store(); kept.text = null; return kept; }]] as const)('plays on over a store that %s', async (_, made) => {
    const kept = made(), { text } = kept;
    kept.full = true;
    const { game } = await open(kept);
    game.begin();
    year(game);
    expect(kept.text).toBe(text);
  });
  it.each([['has cleared it', null], ['has cut it short', '{"version":1,"run":'], ['has put something else there', '[1, 2]'], ['has damaged the run', JSON.stringify({ ...newProfile(), runs: { gisborne: { version: 1 } } })]])('keeps the run when the browser %s, and saves it again', async (_, text) => {
    const { game, kept, state } = await playing(newGame(5));
    kept.text = text;
    away();
    game.do({ type: 'end' });
    expect([game.screen, game.kept]).toEqual(['play', true]);
    expect(game.state).toBe(state);
    expect(openRun(kept.profile())).toEqual(JSON.parse(JSON.stringify(state)));
  });
});

describe('a store that is full', () => {
  it('is told of by the store of the browser itself', () => {
    expect(browserStore.write('fits')).toBe(true);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    expect(browserStore.write('does not fit')).toBe(false);
    expect(browserStore.read()).toBe('fits');
    localStorage.clear();
  });
  it('is known while it lasts, and the game goes on and is saved whole once there is room again', async () => {
    const { game, kept, state } = await playing(newGame(5)), was = kept.text;
    expect(game.saves).toBe(true);
    kept.full = true;
    game.do({ type: 'end' });
    expect([game.saves, game.screen, state.phase, kept.text]).toEqual([false, 'play', 'evening', was]);
    kept.full = false;
    game.do({ type: 'card', pick: 0 });
    expect([game.saves, openRun(kept.profile())]).toEqual([true, JSON.parse(JSON.stringify(state))]);
  });
  it('still gives way to what another window has saved since', async () => {
    const { game, kept } = await playing(newGame(5));
    kept.full = true;
    game.do({ type: 'end' });
    const text = kept.text = JSON.stringify({ ...newProfile(), runs: { gisborne: newGame(9) } });
    game.do({ type: 'card', pick: 0 });
    expect([game.screen, openRun(game.profile)?.seed, kept.text]).toEqual(['title', 9, text]);
  });
  it.each(['clear', 'forget'] as const)('leaves everything as it was when %s does not work, and says so', async (away) => {
    const { game, kept, state } = await playing(newGame(5), { note: 'mine' }), was = kept.text;
    kept.full = true;
    expect(game[away]()).toBe(false);
    expect([game.screen, game.profile.note, kept.text]).toEqual(['play', 'mine', was]);
    expect(game.state).toBe(state);
    kept.full = false;
    expect(game[away]()).toBe(true);
    expect([game.state, kept.profile()]).toEqual([null, newProfile()]);
  });
});

describe('what is held', () => {
  const held = (game: Game): number => game.held?.blocks.length ?? -1;
  it('takes no more blocks than there is money for', async () => {
    const { game, state } = await playing(newGame(5));
    state.cash = 200;
    game.hold('lime');
    for (let id = 0; id < 5; id += 1) game.mark(id, true);
    expect(game.held?.blocks).toEqual([0, 1, 2]);
    game.markAll();
    expect(held(game)).toBe(0);
    game.markAll();
    expect(held(game)).toBe(3);
  });
  it('takes no more than there is labour for, and lets go of blocks again', async () => {
    const { game, state } = await playing(newGame(5));
    state.labour = 1;
    game.hold('lime');
    game.markAll();
    expect(held(game)).toBe(5);
    game.mark(19, true);
    expect(held(game)).toBe(5);
    game.tapBlock(0);
    expect(game.held?.blocks).toEqual([1, 2, 3, 4]);
  });
  it('lets blocks go when the trees that are picked are slower to plant', async () => {
    const { game, state } = await playing(newGame(5));
    state.labour = 1;
    game.hold('plant');
    game.markAll();
    expect(held(game)).toBe(5);
    game.choose({ stock: 'diy' });
    expect(held(game)).toBe(3);
  });
  it('says why a tapped block cannot be marked, and stops saying so once another is', async () => {
    const { game, state } = await playing(newGame(5));
    Object.assign(state.blocks[3] ?? {}, { limed: true });
    game.hold('lime'); expect(game.refused).toBeNull();
    game.tapBlock(3); expect([game.refused, game.held?.blocks]).toEqual(['Limed this season. One dressing a season', []]);
    game.tapBlock(2); expect([game.refused, game.held?.blocks]).toEqual([null, [2]]);
    game.tapBlock(3); game.hold(null); game.hold('lime'); expect(game.refused).toBeNull();
    state.cash = 0; game.tapBlock(2); expect(game.refused).toBe('No money for one more block');
    state.labour = 0; game.tapBlock(2); expect(game.refused).toBe('No labour for one more block');
  });
  it('says nothing of the blocks that a finger only slides over', async () => {
    const { game, state, stage } = await playing(newGame(5));
    Object.assign(state.blocks[3] ?? {}, { limed: true });
    game.hold('lime');
    for (const [i, id] of [2, 3, 4].entries()) { stage.blockAt.mockReturnValue(id); if (i === 0) game.press(0, 0); else game.drag(0, 0); }
    expect([game.refused, game.held?.blocks]).toEqual([null, [2, 4]]);
  });
  it('is done on the marked blocks, and then let go', async () => {
    const { game, state, stage } = await playing(newGame(5));
    game.hold('lime');
    game.doHeld();
    expect(game.held).not.toBeNull();
    game.mark(2, true); game.mark(7, true);
    game.doHeld();
    expect(state.blocks.flatMap(({ id, doses }) => (doses > 0 ? [id] : []))).toEqual([2, 7]);
    expect([game.held, state.labour, stage.puff.mock.calls[0]?.[0]]).toEqual([null, 4, [2, 7]]);
  });
});

describe('a finger that the browser takes away, as for two that make the page larger', () => {
  /** Presses on the first of these blocks, and goes on over the others. */
  const stroke = (game: Game, stage: StageStub, [first = 0, ...others]: readonly number[]): void => { stage.blockAt.mockReturnValue(first); game.press(0, 0); for (const id of others) { stage.blockAt.mockReturnValue(id); game.drag(0, 0); } };
  it.each([['marks', [], [4, 5, 6]], ['unmarks', [4, 5, 6, 7], [5, 6]], ['marks beside others', [1, 2], [3, 4]], ['marks one', [], [3]]] as const)('leaves the blocks as they were before it when it %s', async (_, marked, over) => {
    const { game, stage } = await playing(newGame(5));
    game.hold('lime');
    for (const id of marked) game.mark(id, true);
    stroke(game, stage, over);
    expect(game.held?.blocks).not.toEqual(marked);
    const { version } = game;
    game.cancel();
    expect(game.held?.blocks).toEqual(marked);
    expect(game.version).toBeGreaterThan(version);
    // It is gone for good: what comes after it does not go on with the stroke.
    stage.blockAt.mockReturnValue(9); game.drag(0, 0);
    expect(game.held?.blocks).toEqual(marked);
  });
  it.each([[null, 3], [3, 3], [3, 8], [3, null]])('leaves block %s chosen when it presses %s', async (chosen, on) => {
    const { game, stage } = await playing(newGame(5));
    if (chosen !== null) game.tapBlock(chosen);
    stage.blockAt.mockReturnValue(on); game.press(0, 0);
    expect(game.chosen).not.toBe(chosen);
    game.cancel();
    expect(game.chosen).toBe(chosen);
  });
  it('shuts what of the farm it had opened, and nothing that was opened otherwise', async () => {
    const { game, stage } = await playing(newGame(5)); game.tapBlock(3); stage.besideAt.mockReturnValue(0);
    game.press(0, 0); expect([game.beside, game.chosen]).toEqual(['all', null]); game.cancel(); expect([game.beside, game.chosen]).toEqual([null, 3]);
    game.press(0, 0); game.release(); game.cancel(); expect(game.beside).toBe('all');
    game.leaveFarm(); game.press(0, 0); game.openFarm(0); game.cancel(); expect(game.beside).toBe(0);
  });
  it('brings back nothing from before its own press, and nothing that was done since', async () => {
    const { game, stage } = await playing(newGame(5));
    game.hold('lime');
    stroke(game, stage, [1, 2]); game.release();
    game.cancel();
    expect(game.held?.blocks).toEqual([1, 2]);
    game.tapBlock(7);
    stroke(game, stage, [3]); game.cancel();
    expect(game.held?.blocks).toEqual([1, 2, 7]);
    // Another finger, or a key, has done the job or put it away in the meantime.
    stroke(game, stage, [3]); game.doHeld(); game.cancel();
    expect(game.held).toBeNull();
    game.hold('lime'); stroke(game, stage, [4]); game.look(null); game.cancel();
    expect(game.held).toBeNull();
    game.hold('lime'); stroke(game, stage, [4]); game.tapBlock(5); stage.blockAt.mockReturnValue(6); game.drag(0, 0); game.cancel();
    expect(game.held?.blocks).toEqual([4, 5, 6]);
    game.hold(null); game.tapBlock(8); stage.blockAt.mockReturnValue(8); game.press(0, 0); game.go('farm'); game.cancel();
    expect([game.tab, game.chosen]).toEqual(['farm', null]);
  });
});

describe('a morning out', () => {
  it('follows a finger that was down before there was a picture, until it is lifted', async () => {
    const { game, stage } = await playing({ ...newGame(5), dog: newDog() }), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, led = (): unknown => { frame(0); return stage.drawHunt.mock.lastCall?.[1]; };
    game.train(); game.press(10, 20);
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    expect(led()).toBeNull();
    stage.toField.mockImplementation(((at: unknown) => at) as () => null);
    game.drag(30, 40);
    expect(led()).toEqual({ x: 30, y: 40 });
    game.release(); game.drag(50, 60);
    expect(led()).toBeNull();
    game.press(30, 40); game.cancel(); game.drag(50, 60);
    expect(led()).toBeNull();
  });
  async function setOut(patient = false): Promise<{ game: Game; kept: Kept; stage: StageStub; state: GameState }> {
    const up = await playing(winter(), { settings: { ...settings, patient } });
    up.game.look('hire'); up.game.tapBlock(5); up.game.setOut();
    return up;
  }
  it('is led by keys to every truffle there is, with one key at a time and time to spare', async () => {
    let lifted = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const { game, stage } = await playing({ ...newGame(seed), dog: { ...newDog(), schooling: 5 } }), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
      game.train();
      await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
      const hunt = game.outing?.hunt as Hunt, { dog } = hunt, left = (): Spot[] => hunt.truffles.filter(({ found }) => !found), far = ({ x, y }: Spot): number => (x - dog.x) ** 2 + (y - dog.y) ** 2;
      while (!hunt.over) {
        const [to] = left().sort((a, b) => far(a) - far(b));
        if (to === undefined) break;
        if (dog.mood === 'sit') { game.steer(0, 0); praise(hunt); while (hunt.lift !== null) pull(hunt, 0.03); lifted += 1; continue; }
        // As somebody would: across until it is right above or below, and then up or down.
        const x = to.x - dog.x, y = to.y - dog.y;
        if (Math.abs(x) > 1) game.steer(Math.sign(x), 0); else game.steer(0, Math.sign(y));
        frame(1 / 30);
      }
      expect([left(), hunt.left > 0.2], `seed ${seed}`).toEqual([[], true]);
    }
    expect(lifted).toBeGreaterThan(80);
  });
  it('stands still without a key, and at the edge no time goes by', async () => {
    const { game, stage } = await playing({ ...newGame(5), dog: newDog() }), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, go = (x: number, y: number): Spot => { game.steer(x, y); for (let i = 0; i < 400; i += 1) frame(1 / 30); return dog; };
    game.steer(1, 0);
    game.train();
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    const hunt = game.outing?.hunt as Hunt, { dog } = hunt;
    hunt.truffles.splice(0);
    expect(go(0, 0)).toMatchObject({ x: 50, y: FIELD.h - 6 });
    for (const [x, y, across, down] of [[-1, 0, 3, FIELD.h - 6], [0, 1, 3, FIELD.h - 3], [1, 0, FIELD.w - 3, FIELD.h - 3], [0, -1, FIELD.w - 3, 6], [-1, 1, 3, FIELD.h - 3]] as const) {
      const end = go(x, y);
      // It stops a step short of where it is led.
      expect([Math.abs(end.x - across) < 1.5, Math.abs(end.y - down) < 1.5], `${x}, ${y}`).toEqual([true, true]);
      const { left } = hunt;
      go(x, y);
      expect(hunt.left).toBe(left);
    }
  });
  it('is not led by keys while a truffle is lifted', async () => {
    const { game, stage } = await setOut(), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    const hunt = game.outing?.hunt as Hunt;
    hunt.lift = { up: 0, nicks: 0, calm: 0, dug: false };
    game.steer(1, 0); frame(1 / 30);
    expect(stage.drawHunt.mock.lastCall?.[1]).toBeNull();
  });
  describe('while the picture is gone', () => {
    /** Out on a morning, with what a frame does, how the picture goes and comes, and what was heard. */
    async function gone(): Promise<{ game: Game; stage: StageStub; hunt: Hunt; frame: (seconds: number) => void; lost: (is: boolean) => void; heard: MockInstance<SoundEngine['play']> }> {
      const { game, stage } = await setOut();
      await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
      game.set({ sound: true });
      stage.toField.mockImplementation(((at: unknown) => at) as () => null);
      const frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, lost = stage.onGraphics.mock.calls[0]?.[0] as (is: boolean) => void;
      return { game, stage, hunt: game.outing?.hunt as Hunt, frame, lost, heard: vi.spyOn(SoundEngine.prototype, 'play') };
    }
    const long = (frame: (seconds: number) => void): void => { for (let i = 0; i < 200; i += 1) frame(0.25); };
    it('nobody walks, and nobody is led on by a finger from before', async () => {
      const { game, hunt, frame, lost, heard } = await gone();
      game.press(3, 6); for (let i = 0; i < 10; i += 1) frame(1 / 30);
      expect(hunt.dog.y).toBeLessThan(FIELD.h - 6);
      // Some time is owed already.
      frame(1 / 60); heard.mockClear();
      const was = structuredClone(hunt);
      lost(true); game.steer(1, 0); long(frame);
      expect(hunt).toEqual(was);
      lost(false);
      // The time without a picture ends with the first one. A finger that is still down has to come down anew.
      frame(0.25); game.drag(90, 6);
      expect(hunt).toEqual(was);
      frame(1 / 60); expect(hunt.tick).toBe(was.tick);
      frame(0.2);
      expect([hunt.tick > was.tick, hunt.dog.x, hunt.dog.y, hunt.left]).toEqual([true, was.dog.x, was.dog.y, was.left]);
      expect(heard).not.toHaveBeenCalled();
      game.release(); game.press(90, 6); frame(0.2);
      expect(hunt.left).toBeLessThan(was.left);
    });
    it('no dog loses its patience, and it has as much of it left as before', async () => {
      const { hunt, frame, lost, heard } = await gone();
      Object.assign(hunt, { at: hunt.truffles[0], waited: 100 }); hunt.dog.mood = 'sit'; heard.mockClear();
      lost(true); long(frame); lost(false); frame(0.25);
      expect([hunt.lift, hunt.waited]).toEqual([null, 100]);
      expect(heard).not.toHaveBeenCalled();
      long(frame);
      expect(hunt.lift?.dug).toBe(true);
    });
    it('a truffle that is being lifted stays where it is, and what was pulled is forgotten', async () => {
      const { game, hunt, frame, lost, heard } = await gone();
      Object.assign(hunt, { at: hunt.truffles[0], lift: { up: 0.3, nicks: 0, calm: 0, dug: false } }); heard.mockClear();
      game.pull(0.6, 0, 1); lost(true); game.pull(0.6, 0, 1); long(frame); lost(false); long(frame);
      expect(hunt.lift).toEqual({ up: 0.3, nicks: 0, calm: 0, dug: false });
      expect(heard).not.toHaveBeenCalled();
    });
    it('a lift that was asked for goes on from there afterwards', async () => {
      const { game, hunt, frame, lost } = await gone();
      Object.assign(hunt, { at: hunt.truffles[0], lift: { up: 0, nicks: 0, calm: 0, dug: false } });
      game.ease(); frame(0.1);
      const { up } = hunt.lift ?? { up: NaN };
      expect(up).toBeGreaterThan(0);
      lost(true); long(frame);
      expect(hunt.lift?.up).toBe(up);
      lost(false); frame(0.25);
      expect(hunt.lift?.up).toBe(up);
      long(frame);
      expect([hunt.lift, hunt.grades.length]).toEqual([null, 1]);
    });
    it('a morning whose pictures arrive only then does not begin, nor bark', async () => {
      const { game, stage } = await playing(winter()), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, lost = stage.onGraphics.mock.calls[0]?.[0] as (is: boolean) => void;
      game.set({ sound: true });
      let done = (): void => undefined;
      stage.openHunt.mockImplementation(() => new Promise<void>((go) => { done = go; }));
      game.look('hire'); game.tapBlock(5); game.setOut();
      const heard = vi.spyOn(SoundEngine.prototype, 'play');
      lost(true); done();
      await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
      long(frame);
      expect([game.outing?.hunt.tick, heard.mock.calls]).toEqual([0, []]);
    });
  });
  it('opens with the harvest, and tells the dog how patient to be', async () => {
    for (const patient of [true, false]) {
      const { game, stage, state } = await setOut(patient);
      await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
      expect([state.phase, state.start, game.outing?.who, game.outing?.hunt.setup.patient]).toEqual(['hunt', 5, 'biscotti', patient]);
      expect(stage.openHunt.mock.calls[0]?.[0]).toBe(game.outing?.hunt);
    }
  });
  it.each(COMPANIONS)('has the %s hunt after its own nature, in a lesson and in the rows', async (who) => {
    const { drive, steadiness, stamina, wander, bite } = NATURE[who], up = await playing({ ...winter(), dog: newDog(who) });
    up.game.train();
    expect(up.game.outing).toMatchObject({ who, lesson: true, hunt: { setup: { drive, steadiness, stamina, wander, bite } } });
    up.game.endOuting(); up.game.look('mudge'); up.game.tapBlock(5); up.game.setOut();
    expect(up.game.outing).toMatchObject({ who, lesson: false, hunt: { setup: { drive, steadiness, stamina, wander, bite } } });
    expect(up.stage.openHunt.mock.lastCall?.[2]).toBe(who);
  });
  it('has the hired dog hunt as ever, whoever lives in the Kennel', async () => {
    const { game } = await playing({ ...winter(), dog: newDog('piglet') });
    game.look('hire'); game.tapBlock(5); game.setOut();
    const { seed, truffles, skill, ...nature } = (game.outing?.hunt as Hunt).setup;
    expect([game.outing?.who, seed > 0, truffles > 0, skill]).toEqual(['biscotti', true, true, 0.8]);
    expect(nature).toEqual({ ...NATURE.hire, patient: false });
  });
  it.each([['piglet', 'mudge', 'oink'], ['piglet', 'hire', 'bark'], ['beagle', 'mudge', 'bark']] as const)('is opened by the voice of whoever goes: with a %s, by way of %s, %s', async (who, way, cue) => {
    const { game } = await playing({ ...winter(), dog: newDog(who) }), sound = vi.spyOn(game, 'sound');
    game.look(way); game.tapBlock(5); game.setOut();
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    expect(sound.mock.calls.map(([name]) => name).filter((name) => name === 'oink' || name === 'bark')).toEqual([cue]);
  });
  it.each(['endOuting', 'skipOuting'] as const)('brings the basket home on %s', async (way) => {
    const { game, stage, state } = await setOut();
    const writes = vi.spyOn(game, 'do');
    game[way]();
    expect([game.outing, state.phase]).toEqual([null, 'work']);
    expect([state.crop === null, state.hunted]).toEqual([false, [5]]);
    expect(stage.closeHunt).toHaveBeenCalled();
    expect(writes.mock.calls[0]?.[0]).toMatchObject(way === 'endOuting' ? { type: 'hunted', result: { found: 0 } } : { type: 'hunted', result: null });
  });
  it('leaves it to the dog when the picture of the hunt cannot be had', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { game, stage, state } = await playing(winter());
    stage.openHunt.mockRejectedValueOnce(new Error('no net'));
    game.look('hire'); game.tapBlock(5); game.setOut();
    await vi.waitFor(() => { expect(state.phase).toBe('work'); });
    expect([game.outing, state.hunted]).toEqual([null, [5]]);
    expect(error).toHaveBeenCalled();
  });
  /** Train, Go home, Train again, while the pictures of the first lesson are still on their way. */
  async function twice(): Promise<{ game: Game; stage: StageStub; state: GameState; loads: { done: () => void; fail: (why: Error) => void }[] }> {
    const { game, stage, state } = await playing({ ...newGame(5), dog: newDog() }), loads: { done: () => void; fail: (why: Error) => void }[] = [];
    stage.openHunt.mockImplementation(() => new Promise<void>((done, fail) => { loads.push({ done, fail }); }));
    game.train(); game.endOuting(); game.train();
    stage.closeHunt.mockClear();
    return { game, stage, state, loads };
  }
  it.each([['first', [0, 1]], ['last', [1, 0]]] as const)('keeps the picture of the second lesson when that of the one that was left comes %s', async (_, order) => {
    const { game, stage, loads } = await twice();
    for (const i of order) { loads[i]?.done(); await Promise.resolve(); await Promise.resolve(); }
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    expect(stage.closeHunt).not.toHaveBeenCalled();
  });
  it('goes on with the second lesson when only the pictures of the one that was left cannot be had', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined), { game, state, loads } = await twice(), { outing } = game;
    loads[0]?.fail(new Error('no net'));
    await vi.waitFor(() => { expect(error).toHaveBeenCalled(); });
    expect(game.outing).toBe(outing);
    loads[1]?.done();
    await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
    expect([state.dog?.lessons, state.labour]).toEqual([1, 4]);
  });
  it.each([['endOuting', 0.8], ['skipOuting', 0.94]] as const)('is a lesson when training, ended by %s', async (way, schooling) => {
    const run = newGame(5);
    run.dog = newDog();
    const { game, state } = await playing(run);
    game.train();
    expect([game.outing?.lesson, state.phase]).toEqual([true, 'work']);
    game[way]();
    expect([game.outing, state.dog?.lessons, state.labour]).toEqual([null, 1, 4]);
    expect(state.dog?.schooling).toBeCloseTo(schooling);
  });
});

describe('the settings', () => {
  it('are kept for next time', async () => {
    const { game, kept, stage } = await open(store({ settings: newProfile().settings }));
    game.set({ sound: false, large: true, patient: true, calm: true });
    expect(stage.still).toBe(true);
    expect((await open(kept)).game.profile.settings).toEqual({ sound: false, music: true, voices: true, large: true, patient: true, calm: true });
  });
  it('make no sound at all with sound off, and some with it on', async () => {
    const play = vi.spyOn(SoundEngine.prototype, 'play'), unlock = vi.spyOn(SoundEngine.prototype, 'unlock');
    const { game } = await open(store({ settings: { ...settings, sound: false } }));
    game.begin(); game.hold('lime'); game.markAll(); game.doHeld(); game.do({ type: 'end' });
    window.dispatchEvent(new Event('pointerup')); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect([play.mock.calls.length, unlock.mock.calls.length]).toEqual([0, 0]);
    game.set({ sound: true });
    game.go('farm');
    window.dispatchEvent(new Event('pointerup'));
    expect(play).toHaveBeenCalled();
    expect(unlock).toHaveBeenCalled();
  });
  it.each([['Enter', 1], [' ', 1], ['Tab', 0], ['ArrowUp', 0], ['Escape', 0]] as const)('let the key "%s" start the sound, if it presses anything', async (key, times) => {
    const unlock = vi.spyOn(SoundEngine.prototype, 'unlock');
    await open();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    expect(unlock).toHaveBeenCalledTimes(times);
  });
});

it('sounds like the season on the picture, which behind the title goes through the year', async () => {
  const { game, stage } = await open(), said = vi.spyOn(game, 'sound'), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
  vi.spyOn(Math, 'random').mockReturnValue(0.1);
  for (const [season, sound] of [['summer', 'cricket'], ['winter', 'bell'], ['spring', 'bird']] as const) {
    stage.drawOrchard.mockReturnValue(season);
    frame(30);
    expect(said.mock.lastCall?.[0]).toBe(sound);
  }
});
it('goes on with a winter event at the Kennel, where it was left from', async () => {
  const run = winter(); Object.assign(run, { phase: 'event', event: { id: 'pigs', step: 'ask', choice: 0, outcome: '', right: false } });
  const { game } = await playing(run);
  expect([game.state?.phase, game.tab]).toEqual(['event', 'kennel']);
});

describe('from one orchard to another', () => {
  it('shows a place where nobody has begun as it is found, and the show only on bare ground', async () => {
    const { game, stage } = await open(store({ feats: { gisborne: { bestKg: 21, wins: 1 } } })), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, drawn = (): unknown => { frame(1 / 30); const [state, look] = stage.drawOrchard.mock.lastCall as [GameState, { place: string }]; return [state.place, state.blocks.every(({ tree }) => tree !== null), look.place]; };
    expect(drawn()).toEqual(['gisborne', false, 'show']);
    game.turnTo('plenty'); expect(stage.go).toHaveBeenLastCalledWith('plenty', expect.objectContaining({ place: 'plenty', season: 1 })); await vi.waitFor(() => { expect(game.live).toBe(true); });
    expect(drawn()).toEqual(['plenty', true, 'title']); game.goOn(); expect(game.state).toBeNull();
  });
  it('has the sign at the gate painted at every place, from the first truffle at any on', async () => {
    const feats = { gisborne: { bestKg: 21, wins: 1 } }, sign = async (more: Parameters<typeof store>[0], place: 'plenty' | null): Promise<unknown[]> => {
      const { game, stage } = await open(store(more)), frame = stage.onFrame.mock.calls[0]?.[0] as (seconds: number) => void, drawn = (): unknown => { frame(1 / 30); return (stage.drawOrchard.mock.lastCall?.[1] as { painted: unknown }).painted; };
      const title = drawn(); if (place === null) game.goOn(); else { game.turnTo(place); await vi.waitFor(() => { expect(game.live).toBe(true); }); game.begin(); } return [title, game.state?.firstTruffle ?? null, drawn(), game.painted];
    };
    expect(await sign({ feats, run: newGame(5) }, null)).toEqual([false, null, false, false]);
    expect(await sign({ feats, painted: true }, 'plenty')).toEqual([true, null, true, true]);
    expect(await sign({ feats, bestKg: 0.4 }, 'plenty')).toEqual([true, null, true, true]);
    expect(await sign({ run: { ...newGame(5), firstTruffle: 0 } }, null)).toEqual([true, 0, true, true]);
  });
  const won = { feats: { gisborne: { bestKg: 21, wins: 1 } } }, here = newGame(5), there = newGame(9, undefined, 'plenty'), both = { ...won, runs: { gisborne: here, plenty: there } };
  it('opens the next place at the win, also for whoever stays a while, and counts the win once', async () => {
    const keep = vi.spyOn(offline, 'keepPlace').mockImplementation(() => undefined);
    try {
      const almost = reach((s) => s.phase === 'won', 2000);
      const { game, kept } = await open(store({ run: almost })); game.goOn(); game.do({ type: 'stay' }); game.title();
      expect(isOpen(game.profile, 'plenty')).toBe(true); expect(keep).toHaveBeenCalledWith('plenty'); expect(kept.profile().wins).toBe(0);
      game.begin(); expect([kept.profile().wins, kept.profile().feats.gisborne?.wins, isOpen(game.profile, 'plenty')]).toEqual([1, 1, true]);
      game.title(); game.begin(); expect(kept.profile().wins).toBe(1);
      const other = await open(store({ run: almost })); other.game.goOn(); other.game.do({ type: 'finish' }); expect(other.kept.profile().wins).toBe(1); other.game.title(); other.game.begin(); expect(other.kept.profile().wins).toBe(1);
    } finally { keep.mockRestore(); }
  });
  it('has the pictures of the next place fetched the moment a run wins', async () => {
    const keep = vi.spyOn(offline, 'keepPlace').mockImplementation(() => undefined);
    try {
      const run = reach((s) => s.phase === 'work' && s.bestKg >= 15 && s.loan > 0 && s.owed === 0 && !s.won, 2000); run.cash = run.loan + 9000; run.wild.visit = null;
      const { game } = await open(store({ run })); game.goOn(); expect(keep).not.toHaveBeenCalled();
      game.do({ type: 'repay', amount: run.loan }); expect(game.state?.phase).toBe('won'); expect(keep.mock.calls).toEqual([['plenty']]);
    } finally { keep.mockRestore(); }
  });
  it('keeps a star from the moment that it is won, whatever becomes of the run', async () => {
    const run = reach((s) => s.phase === 'work' && s.season === 28, 2000); Object.assign(run, { bestKg: 21, loan: 1000, owed: 0, won: false, cash: 9000 });
    // As few blocks as the star allows.
    for (const block of run.blocks.slice(10)) Object.assign(block, { tree: null, stock: null, planted: null, notes: [], last: null });
    const { game, kept } = await open(store({ run })); game.goOn(); expect(kept.profile().stars.gisborne ?? []).not.toContain('small');
    game.do({ type: 'repay', amount: run.loan }); expect([game.state?.won, kept.profile().stars.gisborne]).toEqual([true, expect.arrayContaining(['early', 'small'])]);
    game.do({ type: 'stay' }); const { state } = game; if (state === null) expect.fail(); state.labour = 6; state.season -= state.season % 4; game.do({ type: 'job', job: 'plant', blocks: [15], tree: 'oak', stock: 'certified' });
    expect([starsOf(state).includes('small'), kept.profile().stars.gisborne?.includes('small')]).toEqual([false, true]);
    game.title(); game.begin(); expect(kept.profile().stars.gisborne).toEqual(expect.arrayContaining(['early', 'small']));
  });
  it('looks at a locked place without going there, and begins nothing in it', async () => {
    const { game, stage, kept } = await open(store({ run: here })), writes = kept.writes;
    game.turnTo('plenty');
    expect([game.card, game.ground, game.live]).toEqual(['plenty', 'gisborne', false]); expect(stage.go).not.toHaveBeenCalled();
    game.begin(); game.goOn();
    expect([game.screen, game.state, kept.writes]).toEqual(['title', null, writes]);
    game.turnTo('gisborne'); expect(game.live).toBe(true);
  });
  it('goes on with the run of the card, and keeps the other', async () => {
    const { game, stage, kept } = await open(store(both));
    game.turnTo('plenty'); expect(stage.go).toHaveBeenLastCalledWith('plenty', there); expect(game.live).toBe(false);
    await vi.waitFor(() => { expect(game.live).toBe(true); });
    game.goOn(); expect(game.state).toEqual(there);
    game.do({ type: 'job', job: 'roots', blocks: [3] });
    expect(kept.profile().place).toBe('plenty'); expect(kept.profile().runs.gisborne).toEqual(JSON.parse(JSON.stringify(here))); expect(kept.profile().runs.plenty?.blocks[3]?.known.roots).not.toBeNull();
  });
  it('begins anew at one place only', async () => {
    const { game, kept } = await open(store(both));
    game.turnTo('plenty'); await vi.waitFor(() => { expect(game.live).toBe(true); });
    game.begin();
    expect(game.state?.place).toBe('plenty'); expect(kept.profile().runs.gisborne?.seed).toBe(5);
  });
  it('lets nobody in while the pictures are under way, and says when they did not come', async () => {
    const { game, stage } = await open(store(both)); let fail: () => void = () => undefined;
    stage.go.mockImplementationOnce(() => new Promise((_, no) => { fail = () => { no(new Error('no net')); }; }));
    game.turnTo('plenty'); game.goOn(); game.begin(); expect([game.screen, game.arrival]).toEqual(['title', 'coming']);
    fail(); await vi.waitFor(() => { expect(game.arrival).toBe('missing'); });
    game.goOn(); expect(game.screen).toBe('title');
    game.again(); await vi.waitFor(() => { expect(game.live).toBe(true); });
    game.goOn(); expect(game.state?.place).toBe('plenty');
  });
  it('comes up with Gisborne when the pictures of the place last played are not there, and says so', async () => {
    const create = vi.spyOn(StageStub, 'create').mockRejectedValueOnce(new Error('no net')).mockImplementationOnce(() => { const stage = StageStub.last = new StageStub(); stage.go.mockRejectedValueOnce(new Error('no net')); return Promise.resolve(stage); });
    try {
      const { game, stage } = await open(store({ ...both, place: 'plenty' }));
      // The canvas that did come up is told what of the page the rain can hit.
      expect(stage.surfaces).toHaveBeenCalledTimes(1);
      // Only the place that can be done without has a limit of time.
      expect(create.mock.calls.map((asked) => (asked as unknown[]).slice(4))).toEqual([['plenty', 10_000], ['gisborne', undefined]]);
      await vi.waitFor(() => { expect([game.card, game.arrival]).toEqual(['plenty', 'missing']); });
      game.turnTo('gisborne'); await vi.waitFor(() => { expect(game.live).toBe(true); }); game.goOn(); expect(game.state?.place).toBe('gisborne');
    } finally { vi.restoreAllMocks(); }
  });
  it('has the pictures of a place kept for play without a net as soon as its gate is open, and not before', async () => {
    const keep = vi.spyOn(offline, 'keepPlace').mockImplementation(() => undefined);
    try { await open(store()); expect(keep).not.toHaveBeenCalled(); await open(store(won)); expect(keep.mock.calls).toEqual([['plenty']]); } finally { keep.mockRestore(); }
  });
  it('asks for them to be kept once more with another try', async () => {
    const keep = vi.spyOn(offline, 'keepPlace').mockImplementation(() => undefined);
    try { const { game } = await open(store(won)); keep.mockClear(); game.again(); expect(keep.mock.calls).toEqual([['plenty']]); } finally { keep.mockRestore(); }
  });
  it('is not taken for there by the pictures of a place that was left again', async () => {
    const { game, stage } = await open(store(both)); const come: (() => void)[] = [];
    stage.go.mockImplementation((place) => new Promise((yes) => { come.push(() => { stage.place = place; yes(); }); }));
    game.turnTo('plenty'); game.turnTo('gisborne'); expect(game.arrival).toBe('coming');
    come[0]?.(); await Promise.resolve(); await Promise.resolve(); expect([game.ground, game.arrival]).toEqual(['gisborne', 'coming']);
    come[1]?.(); await vi.waitFor(() => { expect(game.arrival).toBe('here'); });
  });
  it.each([['came to nothing', true], ['failed', false]])('hears only of the last of two ways to the same place, when the first %s', async (_, ends) => {
    const { game, stage } = await open(store(both)), ways: { readonly yes: () => void; readonly no: () => void }[] = [];
    stage.go.mockImplementation((place) => new Promise((yes, no) => { ways.push({ yes: () => { stage.place = place; yes(); }, no: () => { no(new Error('no net')); } }); }));
    game.turnTo('plenty'); game.turnTo('gisborne'); game.turnTo('plenty');
    if (ends) ways[0]?.yes(); else ways[0]?.no();
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
    expect(game.arrival).toBe('coming');
    ways[2]?.yes(); await vi.waitFor(() => { expect(game.arrival).toBe('here'); });
  });
  it.each([['on the title', false], ['while pictures are under way', true]])('follows the place that another window has saved, %s', async (_, busy) => {
    const { game, kept, stage } = await open(store(both));
    let come: () => void = () => undefined;
    if (busy) { stage.go.mockImplementationOnce((place) => new Promise((yes) => { come = () => { stage.place = place; yes(); }; })); game.turnTo('plenty'); }
    const to = busy ? 'gisborne' : 'plenty';
    kept.text = JSON.stringify({ ...JSON.parse(kept.text ?? '') as object, place: to, note: 'from next door' }); window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    come(); await vi.waitFor(() => { expect(game.live).toBe(true); });
    expect([game.card, game.ground, stage.go.mock.lastCall?.[0]]).toEqual([to, to, to]);
    game.goOn(); expect(game.state).toEqual(both.runs[to]);
  });
  it('comes back to the title and the place, when another window has saved that during play', async () => {
    const { game, kept, stage } = await open(store(both));
    game.goOn(); expect(game.state?.place).toBe('gisborne');
    kept.text = JSON.stringify({ ...JSON.parse(kept.text ?? '') as object, place: 'plenty' }); window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    await vi.waitFor(() => { expect(game.live).toBe(true); });
    expect([game.screen, game.ground, stage.place]).toEqual(['title', 'plenty', 'plenty']);
  });
});
