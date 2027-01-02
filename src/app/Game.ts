/** Runs everything outside the interface: which screen is up, what is saved, what is held, and what is on the canvas. */
import { isRecord, isWhole } from '@game/check';
import { COSTS, FARM, GROUND, nameFor, PLACE_IDS, PLACES, seasonOf, type Companion, type Good, type Kind, type Place, type PlaceId, type Season, type Stock, type Tree, type Lifeline } from '@game/content';
import { DAILY, dailyHunt, fieldDone, nextField, withField, type FieldDone } from '@game/daily';
import { findRate, NATURE, type Nature } from '@game/dog';
import { expectedPh, cropOf } from '@game/ground';
import { FIELD, newHunt, praise, pull, resultOf, stepHunt, type Hunt, type HuntEvent, type HuntSetup, type Spot } from '@game/hunt';
import { newGame } from '@game/newGame';
import { mixSeed } from '@game/rng';
import { daysOf, morningsSince } from '@game/rope';
import type { GameState, Way } from '@game/state';
import { apply, canHunt, HUNT_LABOUR, truffleCount, tunnelledOf, type Bill, type Command } from '@game/step';
import { carryFrom, isOpen, isPainted as isSignPainted, KEY, newProfile, openRun, parseProfile, runsOf, withFeats, withPhotos, withPuffin, withRun, withStars, type Profile, type ProfileStore, type Settings } from '@progress/profile';
import type { DogName } from '@render/art';
import type { Frame } from '@render/layout';
import type { Surface } from '@render/rain';
import type { Look } from '@render/Orchard';
import type { Stage } from '@render/Stage';
import { PLACE_WORDS } from '../story/places';
import { HIRED } from '../story/companions';
import { EVENT_WORDS } from '../story/events';
import type { VoiceId } from '../story/voices';
import type { Cue, CueName } from './audio/cues';
import { has, songOf, type Piece } from './audio/recorded';
import { SoundEngine } from './audio/SoundEngine';
import { offline } from './offline';
import { asksOf, type Ask } from '@game/farm';
import { AWAY, wasThere, type Island, type Stop } from '@game/island';
import { marksOf, paysFor, PUFFIN, type Shot } from '@game/photo';
import { PERCH, type Lair, type Perch } from '@render/layout';
import { canMove, fetchMoving, movingOf, wantMoving } from './moving';
import { anyPainted, fetchWild, isPainted } from './wild';
import { fetchPiece } from './island/piece';
import { Camera, type Taken } from './camera';
import { today } from './daily';
import type { Evening } from './island/Evening';
import type { View } from './island/View';
import { unreadNotes, withRead } from './news';
import { newPages } from './pages';
import { Pull } from './pull';
import { gaveNow, laden, markOf, ROW, searchedNow, whyNot } from './words';
import { canWork, commandOf, workBill, type Work } from './works';

export type Screen = 'loading' | 'failed' | 'title' | 'play' | 'daily' | 'evening' | 'almanac' | 'settings';
/** The hunt of a day, which has no orchard. `fields` are those that are done. One that is only for fun is kept nowhere but here. */
export interface Morning { readonly day: number; readonly fun: boolean; readonly fields: readonly FieldDone[]; readonly step: 'start' | 'field' | 'between' | 'end'; /** The pictures of the field could not be had. */ readonly missing: boolean }
export type Tab = 'ground' | 'farm' | 'kennel' | 'bank';
/** All of the farm beside the orchard, one of its two places, a question it asks, what people wish for, or the companion's name. */
export type Beside = 'all' | 0 | 1 | Ask | 'wishes' | 'name';
/** What is waiting for blocks to be tapped. */
export type Held = { readonly job: Work; readonly blocks: readonly number[]; readonly tree: Tree; readonly stock: Stock } | null;
export interface Outing { readonly hunt: Hunt; readonly lesson: boolean; readonly who: DogName; ready: boolean; /** What was last lifted. */ last: string | null; /** How often the player has gone on with it: led the dog, praised it, or had to lift. A question that was asked before that is no longer open. */ steps: number }

const TICK = 1 / 30, LESS_MOTION = '(prefers-reduced-motion: reduce)';
/** How long the first pictures of another place may stand still before Gisborne comes up without them. All of them are 1.4 MB, so a line of 1.2 Mbit/s would bring even the whole lot in that time. It is counted from the last that came, so that a slower one is not cut off either while they trickle in. */
const STUCK_MS = 10_000;
/** On the title a song is made ready to play only where somebody stays this long. The service worker keeps those of the open places anyway, for playing without a net. */
const LEAFING_MS = 300;
/** The keys that the game can be played with. Any other is no sign that somebody does. */
const PLAYS: readonly string[] = ['Tab', 'Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
/** Whether the last market day is one to be told of. Nobody goes with an empty basket where the price is settled. */
const isTold = ({ rope }: GameState): boolean => { const day = rope?.days.at(-1); return day !== undefined && (day.kg > 0 || day.how !== 'watch' || rope?.fixed !== day.year); };
/** Whether nobody has been out since the last market day of this winter, so that somebody who comes back may not have read what became of it. */
const isJustOver = (state: GameState): boolean => (state.phase === 'work' || state.phase === 'won' || state.phase === 'evening') && seasonOf(state.season) === 'winter' && daysOf(state).length > 0 && morningsSince(state) <= 0 && isTold(state);
const dayName = ({ seed, rope }: GameState): string => `${seed} ${rope?.days.length ?? 0}`;
const freshSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
const JOB_CUES: Readonly<Record<Work, CueName>> = { straw: 'spread', lime: 'spread', top: 'spread', plant: 'plant', soil: 'test', roots: 'test', tend: 'spread', traps: 'plant', clear: 'plant' };
const DUST: Readonly<Record<Work, number>> = { straw: 0xeac04a, lime: 0xfffaf0, top: 0xfffaf0, plant: 0x8a6a48, soil: 0xcfe0dd, roots: 0xcfe0dd, tend: 0x8fb06a, traps: 0x4a3a32, clear: 0x8a6a48 };

const phOf = ({ blocks, season }: GameState, id: number): number | null => { const block = blocks[id]; return block === undefined ? null : expectedPh(block, season); };

/** What a nature has to say on a morning out. */
const outdoors = ({ drive, steadiness, stamina, wander, bite }: Nature): Pick<HuntSetup, 'drive' | 'steadiness' | 'stamina' | 'wander' | 'bite'> => ({ drive, steadiness, stamina, wander, bite });

export class Game {
  screen: Screen = 'loading';
  /** Where the Almanac and the settings go back to. */
  #from: Screen = 'title';
  loaded = 0;
  profile: Profile;
  state: GameState | null = null;
  tab: Tab = 'ground';
  held: Held = null;
  chosen: number | null = null;
  /** The block that the keys are on. */
  focused: number | null = null;
  below = false;
  /** Who goes looking, while a block to start in is being picked. It stays chosen from one hunt to the next. */
  way: Way | null = null;
  /** The animal that is looked at: its card, or the camera with it. */
  visit: 'card' | Camera<Kind> | null = null;
  /** Whether the farm stand on the land is where a finger can get at it. */
  standFree = false;
  /** What is open of the farm: all of it, one of its places, or a question. */
  beside: Beside | null = null;
  /** Whose name was asked for last, and what those will be called that are not home yet. */
  naming: Companion = 'mudge';
  #names: Partial<Record<Companion, string>> = {};
  /** The questions that were put off, each with its run and its season. */
  readonly #putOff = new Set<string>();
  /** The visit whose pictures were asked for, and the one that has them. */
  #calmed = false; #called: number | null = null; #came: number | null = null; #moved: number | null = null; /** Whether its strip has been asked for, and is on its way or not to be had. */ #asked = false;
  /** Whether the basket is on the scales, and not yet sold. */
  selling = false;
  outing: Outing | null = null;
  morning: Morning | null = null;
  /** An evening away from the orchards, with what it looks like. */
  evening: { readonly on: Evening; readonly View: typeof View } | null = null;
  /** Played by keys just now, and not by a finger or a mouse. */
  keys = false;
  /** It is back until the first picture after that has been drawn. */
  /** The place whose card is looked at on the title, and the one that lies behind it: the same, unless that one is still locked, or is the island, whose land is not painted there. */
  card: Stop; ground: PlaceId;
  /** Whether the pictures of that ground are here. */
  arrival: 'here' | 'coming' | 'missing' = 'here'; #way = 0;
  /** Whether the cards are on the move, and the land of each place as it was when its card last began to be. */
  swiping = false; readonly stills = new Map<PlaceId, HTMLCanvasElement>();
  graphics: 'fine' | 'lost' | 'back' = 'fine';
  /** Something that has just turned up in the Almanac. */
  fresh: string | null = null;
  /** The first truffle there ever was, until it has been looked at. */
  firstEver = false;
  /** The letter that comes with a new orchard. */
  letter = false;
  /** What the tip said last. The same line is not news again after the Almanac or the menu. */
  readonly said = { current: '' };
  version = 0;
  kept: boolean;
  readonly #store: ProfileStore;
  /** A test game, which has a save of its own. */
  readonly #trial: boolean;
  /** What this page last read or wrote there, to the letter. Anything else that can be read is a later game. */
  #seen: string | null;
  /** What is here is as an older version left it, or there was nothing: nobody has played on from it in this window. Then what that version saves is still later. */
  #untouched: boolean;
  /**
   * What it wrote or read before that. When the browser loses its last writes, one of these is back, and nobody has played
   * on. WebKit loses up to half a second of them: four quick taps, each of which writes twice at most.
   * Empty once a newer version's save has emptied the page: it no longer holds the game that these lead up to.
   */
  #own: readonly string[] = [];
  /** The store took nothing the last time. */
  #full = false;
  readonly #sound = new SoundEngine(() => { this.#leave(); });
  readonly #watchers = new Set<() => void>();
  readonly #lessMotion = window.matchMedia(LESS_MOTION);
  #stage: Stage | null = null;
  #host: HTMLElement | null = null;
  #surfaces: readonly Surface[] = [];
  #show: GameState | null = null; readonly #found: Partial<Record<PlaceId, GameState>> = {};
  #lead: Spot | null = null;
  /** A finger is down on the rows. It may have been so before there was a picture of them. */
  #leads = false;
  #owed = 0;
  readonly #pull = new Pull(TICK * 1000);
  #easing = false;
  /** What was last to be read of a morning. */
  #said = '';
  #ambient = 4;
  /** The voice of the sheet that can be seen, and those that have begun or were stopped by a tap: each speaks once. */
  #line: string | null = null;
  readonly #heard = new Set<string>();
  #paint: { readonly on: boolean; last: number | null } | null = null;
  /** What was held and chosen before the finger came down, and how things stood after the last that it did. */
  #before: { readonly held: Held; readonly chosen: number | null; readonly beside: Beside | null; /** Of an evening away. */ readonly patch: number | null; readonly now: readonly unknown[] } | null = null;

  /** `key` is the name that the store keeps the save under, as other windows tell of it. */
  constructor(store: ProfileStore, key = KEY) {
    this.#store = store;
    this.#trial = key !== KEY;
    this.#seen = store.read();
    const { profile, writable } = parseProfile(this.#seen);
    this.profile = profile; this.kept = writable; this.card = this.ground = profile.place; this.#untouched = isForeign(this.#seen);
    // Where nothing was ever saved, nothing is new to whoever comes. Any save at all is somebody who has been here.
    if (this.#seen === null) this.profile = withRead(this.profile);
    this.#lessMotion.addEventListener('change', () => { this.#settle(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.#leave(); else { this.#sound.resume(); this.#stepBack(); } this.#changed(); this.#stage?.rest(document.visibilityState === 'hidden'); });
    window.addEventListener('pagehide', () => { this.#leave(); });
    // An event is only ever about another window, so what that one wrote is no longer just this one's own.
    window.addEventListener('storage', ({ newValue }) => { this.#own = this.#own.filter((text) => text !== newValue); });
    window.addEventListener('pageshow', () => { this.#stepBack(); });
    // Other pages of the same site write things too.
    window.addEventListener('storage', ({ key: of, oldValue, newValue }) => {
      if ((of !== key && of !== null) || this.#stepBack()) return;
      // An old window has written over just what this page holds, so it is put back before a third one takes that up. An old window never answers a newer save, and a page only ever answers an old one, so this ends.
      if (oldValue !== null && oldValue === this.#seen && newValue === this.#store.read() && isOld(newValue)) this.#save();
    });
    // A browser only lets sound start inside a tap, or inside a key that does the same.
    const unlock = (): void => {
      // Whoever taps has heard enough, also of a voice that has not begun.
      if (this.#line !== null) this.#heard.add(this.#line);
      this.#sound.hush();
      if (!this.profile.settings.sound) return;
      this.#sound.unlock(); this.#tune();
      if ((this.profile.settings.music && has('music')) || (this.profile.settings.voices && has('voice'))) offline.keepSounds();
    };
    window.addEventListener('pointerup', unlock);
    window.addEventListener('keydown', ({ key }) => { if (key === 'Enter' || key === ' ') unlock(); });
    // First of all, as a slip of the finger goes no further than the page.
    window.addEventListener('pointerdown', () => { this.#by(false); }, true);
    window.addEventListener('keydown', ({ key, altKey, ctrlKey, metaKey }) => { if (PLAYS.includes(key) && !altKey && !ctrlKey && !metaKey) this.#by(true); }, true);
  }
  /** Only a morning says anything of it. */
  #by(keys: boolean): void { if (keys === this.keys) return; this.keys = keys; if (this.outing !== null) this.#changed(); }
  readonly watch = (watcher: () => void): (() => void) => { this.#watchers.add(watcher); return () => { this.#watchers.delete(watcher); }; };
  #changed(): void { this.#callWild(); if (!this.#keepsHunt()) this.#stage?.freeHunt(); this.#tune(); this.version += 1; for (const watcher of this.#watchers) watcher(); }
  /**
   * The pictures of a hunt stay between the hunts of one winter, so that going out again has no still. They are let go as soon as no
   * hunt is left, and so before the pictures of another season are asked for: both at once would be too much for a phone.
   */
  #keepsHunt(): boolean {
    const { state, outing, screen } = this;
    if (outing !== null || (screen === 'daily' && this.morning?.step === 'between' && document.visibilityState !== 'hidden')) return true;
    if (state === null || screen === 'title' || document.visibilityState === 'hidden') return false;
    return state.phase === 'hunt' || ((state.phase === 'work' || state.phase === 'event' || state.phase === 'box' || state.phase === 'rope') && state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block)));
  }
  #go(screen: Screen): void { this.screen = screen; this.#changed(); }
  /** Takes what another tab has saved for the later game, also one that only a newer version can read, and goes back to the title. */
  #take({ profile, writable }: ReturnType<typeof parseProfile>): void { this.kept = writable; if (!writable) this.#own = []; this.profile = writable ? profile : { ...profile, settings: this.profile.settings }; this.stills.clear(); this.#settle(); this.#travel(this.profile.place); if (this.screen === 'loading' || this.screen === 'failed') return; this.#letGo(); this.state = null; this.outing = null; this.morning = null; this.evening?.on.drop(); this.evening = null; this.#from = 'title'; this.#stage?.closeHunt(); this.#go('title'); }
  /** What there is in the store that this page does not hold. Nothing, when the browser has cleared or damaged it, or has lost the last writes: then what is played here is all there is. */
  #later(): string | null {
    const now = this.#store.read();
    if (now === null || now === this.#seen || this.#own.includes(now)) return null;
    return whole(now, this.kept, this.#untouched) ? now : null;
  }
  /** What is there by now. A save from a newer version is never this page's own. */
  #saw(text: string | null): void { if (this.kept && this.#seen !== null && text !== this.#seen) this.#own = [...this.#own, this.#seen].slice(-8); this.#seen = text; }
  /** Steps back when there is a later game by now, and says whether it did. No event tells a page that was asleep. That a newer version is needed is told once, on the title. */
  #stepBack(): boolean {
    const now = this.#later(), known = this.kept;
    if (now === null) { this.#free(); return false; }
    this.#saw(now);
    const other = parseProfile(now);
    if (other.writable || known) { this.#untouched = isForeign(now); this.#take(other); }
    return other.writable || known;
  }
  /** The save from a newer version is gone, and nothing later has come in its place. */
  #free(): void { const now = this.#store.read(); if (this.kept || now === this.#seen) return; this.#seen = now; this.kept = true; this.#changed(); }
  /** Nothing moves on a page that is being left. It looks again when it comes back. Before the first picture there is nothing to save, and a save would only stop an old window. */
  #leave(): void { if (this.screen !== 'loading' && this.screen !== 'failed' && this.#later() === null) this.#save(); this.#sound.hush(); this.#sound.suspend(); this.#letLead(); }
  /** Whether the game is still where it was, and has not stepped back to the title. */
  #save(): boolean { if (!this.kept && this.#stepBack()) return false; if (!this.kept) return true; this.profile = withRun(this.profile, this.state ?? openRun(this.profile)); return this.#write(); }
  /** Nothing else writes. A later game is given way to, and one that only a newer version can read is left alone. */
  #write(): boolean {
    if (this.#stepBack() || (!this.kept && !parseProfile(this.#seen).writable)) return false;
    const before = this.#store.read(), text = JSON.stringify(this.profile), full = !this.#store.write(text);
    this.#saw(full ? before : text); this.kept = true;
    if (full !== this.#full) { this.#full = full; this.#changed(); }
    return true;
  }
  /** Whether what is played now is being saved. */
  get saves(): boolean { return this.kept && !this.#full; }
  /** Whoever is out just now, or else whoever lives in the Kennel. */
  speak(): void { this.sound((this.outing?.who ?? this.state?.dog?.name) === 'piglet' ? 'oink' : 'bark'); }
  sound(name: CueName, more: Partial<Cue> = {}): void { if (this.profile.settings.sound && this.graphics !== 'lost') this.#sound.play([{ name, ...more }]); }

  /** The place whose song the title has. */
  #song: Stop = 'gisborne';
  /** What there is of recorded music and voices goes with the place and the sheet. */
  #tune(): void {
    const { sound, music, voices } = this.profile.settings, seen = this.graphics !== 'lost' && document.visibilityState !== 'hidden', line = sound && voices && seen ? this.#lineNow() : null, key = line === null || this.state === null ? null : `${this.state.seed} ${this.state.season} ${line}`;
    // The song of a title that nobody sees is not fetched, but one that plays stays where it is.
    const asks = this.state !== null || document.visibilityState !== 'hidden' || this.#sound.musical;
    this.#sound.music(sound && music && asks && this.graphics !== 'lost' ? this.#pieceNow() : null, this.state === null ? LEAFING_MS : 0);
    if (key === this.#line) return;
    // Also under the word that the picture is gone. One that was cut short does not start over when it is back, but one that had not begun may.
    this.#line = key; this.#sound.hush();
    if (line !== null && key !== null && !this.#heard.has(key)) this.#sound.say(line, () => { this.#heard.add(key); });
  }
  #pieceNow(): Piece | null {
    const { state, screen } = this;
    if (screen === 'loading' || screen === 'failed') return null;
    if (this.outing !== null) return 'hunt';
    // While the row of cards moves, or nobody sees it, the song stays. A locked place leaves the one before in the middle.
    if (state === null) { if (!this.swiping && document.visibilityState !== 'hidden') this.#song = this.card === AWAY && isOpen(this.profile, AWAY) ? AWAY : this.ground; return songOf(this.#song); }
    if (state.phase === 'won' || state.ending === 'won') return 'won';
    const season = seasonOf(state.season);
    return season === 'spring' || season === 'summer' ? 'warm' : 'cold';
  }
  /** As in `Sheets`: the sheets that open with something to be said. */
  #lineNow(): VoiceId | null {
    const { state } = this;
    if (state === null || this.screen !== 'play' || this.outing !== null) return null;
    if (this.letter) return PLACE_WORDS[state.place].voice ?? null;
    if (this.firstEver) return 'first';
    if (state.phase === 'event') return state.event?.step === 'ask' ? EVENT_WORDS[state.event.id].voice ?? null : null;
    if (state.phase === 'lifeline') return 'lifeline';
    const ending = state.phase === 'won' ? 'won' : state.phase === 'over' ? state.ending : null;
    return ending === null ? null : PLACE_WORDS[state.place].endings[ending].voice ?? null;
  }

  attach(host: HTMLElement): void { if (this.#host !== null) return; this.#host = host; void this.start(); }
  async start(): Promise<void> {
    if (this.#host === null) return;
    this.#go('loading');
    try {
      const { Stage: Canvas } = await import('@render/Stage'), host = this.#host, first = this.ground, create = (place: PlaceId): Promise<Stage> => Canvas.create(host, (done) => { this.loaded = done; this.#changed(); }, this.#behind(place), this.calm, place, place === 'gisborne' ? undefined : STUCK_MS);
      // The pictures of Gisborne come with the game. Where those of another place cannot be had or hang, the title comes up all the same, and says so.
      const stage = await create(first).catch((error: unknown) => { if (first === 'gisborne') throw error; return create('gisborne'); });
      this.#stage = stage; stage.surfaces(this.#surfaces);
      stage.onFrame((seconds) => { this.#frame(seconds); });
      stage.onGraphics((lost) => { this.graphics = lost ? 'lost' : 'back'; this.#letLead(); this.#pull.clear(); this.evening?.on.dropPull(); this.#owed = 0; this.#changed(); });
      stage.onFit(() => { const was = this.standFree; this.standFree = stage.standFree; if (this.standFree !== was || this.focused !== null || this.evening?.on.focused != null || this.state?.wild.visit != null || this.state?.rope != null) this.#changed(); });
      stage.rest(false);
      this.#settle();
      this.#travel(this.ground);
      this.title();
    } catch (error) { console.error(error); this.#go('failed'); }
  }
  /** The phone itself asks for less movement. */
  get phoneCalm(): boolean { return this.#lessMotion.matches; }
  get calm(): boolean { return this.profile.settings.calm || this.phoneCalm; }
  /** Only when less movement comes on does an open camera stop, so that it can be let run again. */
  #settle(): void { const { calm } = this; if (calm && !this.#calmed) { this.#camera?.quiet(); this.evening?.on.quiet(); } this.#calmed = calm; if (this.#stage !== null) this.#stage.still = calm; this.#changed(); }

  /** Whatever was picked up belongs to the orchard that is being left. */
  #letGo(): void { this.held = null; this.chosen = null; this.below = false; this.way = null; this.visit = null; this.beside = null; this.naming = 'mudge'; this.#names = {}; this.selling = false; this.letter = false; this.firstEver = false; this.fresh = null; this.boxGone = false; this.dayOver = false; this.strip = false; }
  /** Whoever goes there from a run that is over has closed its gate. Until then it stays in the save, to be looked at again. */
  title(): void { if (this.state?.phase === 'over') { this.state = null; this.profile = withRun(this.profile, null); } this.#save(); this.#keepPlaces(); this.#show ??= showpiece(); this.#letGo(); this.state = null; this.#go('title'); }
  /** Has the pictures of every place that is open kept for play without a net. Harmless to call again. */
  #keepPlaces(): void { for (const place of [...PLACE_IDS, AWAY]) if (place !== 'gisborne' && isOpen(this.profile, place)) offline.keepPlace(place); }
  /** Turns to the card of a place. The land behind follows, unless that place is locked, or is the island. */
  turnTo(place: Stop): void { if (place === this.card) return; if (place !== AWAY && isOpen(this.profile, place)) this.#travel(place); else this.card = place; this.sound('tap'); this.#changed(); }
  /** The orchard behind the title: the run there, or else a place as it is found. Null where that is bare ground, and the show grows on it. */
  #behind(place: PlaceId): GameState | null { return this.profile.runs[place] ?? ((PLACES[place] as Place).found === null ? null : (this.#found[place] ??= foundAt(place))); }
  /** Has the pictures of a place brought. Also for another try. */
  #travel(place: PlaceId): void {
    this.card = this.ground = place;
    const stage = this.#stage;
    if (stage === null || (stage.place === place && this.arrival === 'here')) return;
    // Only the last way there tells how it ended. One before it can have led to the same place.
    const way = this.#way += 1, arrive = (arrival: 'here' | 'missing'): void => { if (way === this.#way) { this.arrival = arrival; this.#changed(); } };
    this.arrival = 'coming';
    stage.go(place, this.#behind(place)).then(() => { arrive('here'); }, () => { arrive('missing'); });
  }
  /** Whether the land behind the card in the middle is to be seen itself. If not, the card shows a picture of it. */
  get live(): boolean { return !this.swiping && this.card === this.ground && this.arrival === 'here'; }
  swipe(on: boolean): void {
    if (on === this.swiping) return;
    const still = on && this.live ? this.#stage?.picture() : null;
    if (still) this.stills.set(this.ground, still);
    this.swiping = on; if (!on) { this.#rests?.(); this.#rests = null; } this.#changed();
  }
  frame(frame: Frame | null): void { this.#stage?.frame(frame); }
  /** What of the page the rain can hit. */
  surfaces(surfaces: readonly Surface[]): void { this.#surfaces = surfaces; this.#stage?.surfaces(surfaces); }
  again(): void { this.#travel(this.ground); this.#keepPlaces(); this.#changed(); }
  /** Whether the place on the card can be walked into now. It is the open one from then on. */
  #enter(): boolean { if (this.card !== this.ground || this.arrival !== 'here') return false; this.profile = { ...this.profile, place: this.card }; return true; }
  begin(): void {
    if (!this.#enter()) return;
    // A run that has won and was never closed is counted now, as nobody will see the end of it.
    const left = openRun(this.profile);
    if (left?.won === true && left.phase !== 'over') this.profile = withFeats(this.profile, left);
    this.#putOff.clear(); this.state = newGame(freshSeed(), this.profile.carry, this.profile.place); this.profile = { ...this.profile, orchards: this.profile.orchards + 1 }; this.tab = 'ground'; this.letter = true; this.sound('season'); if (this.#save()) { this.#untouched = false; this.#go('play'); }
  }
  goOn(): void {
    if (!this.#enter()) return;
    const run = openRun(this.profile);
    if (run === null) return;
    // A morning that was cut short is walked again.
    this.state = run; this.tab = (run.phase === 'work' || run.phase === 'traps' || run.phase === 'hunt' || run.phase === 'event' || run.phase === 'box' || run.phase === 'rope') && seasonOf(run.season) === 'winter' ? 'kennel' : 'ground'; this.dayOver = isJustOver(run) && dayName(run) !== this.#dayRead; this.sound('pluck'); this.#go('play');
    if (run.phase === 'hunt') void this.#openHunt(false);
  }
  /** What has not been read of the updates. A test game is told of none unasked, nor is anybody over a save from a newer version, of which nothing is known here. */
  get news(): ReturnType<typeof unreadNotes> { return this.#trial || !this.kept ? [] : unreadNotes(this.profile); }
  readNews(): void { this.profile = withRead(this.profile); this.sound('card'); if (this.#save()) this.#changed(); }
  open(screen: 'almanac' | 'settings'): void { if (this.screen === 'title' || this.screen === 'play') this.#from = this.screen; if (screen === 'almanac') this.fresh = null; this.#go(screen); }
  back(): void { if (this.screen === 'almanac') this.profile = { ...this.profile, unread: [] }; if (this.#save()) this.#go(this.#from); }
  set(settings: Partial<Settings>): void { this.profile = { ...this.profile, settings: { ...this.profile.settings, ...settings } }; if (!this.profile.settings.sound) this.#sound.close(); this.#settle(); this.#save(); }
  write(note: string): void { this.profile = { ...this.profile, note: note.slice(0, 400) }; this.#save(); this.#changed(); }
  forget(): boolean { if (!this.clear()) return false; /* Not in `clear`, which also serves a game that has broken and cannot be touched. */ this.#settle(); this.#from = 'title'; this.title(); return true; }
  broke(): void { this.#leave(); }
  /** Whether it worked. It lets go of everything in memory too, or it would be saved again as the page is left. */
  clear(): boolean {
    if (this.#stepBack()) return false;
    const { profile } = this;
    this.profile = withRead(newProfile());
    if (!this.#write() || this.#full) { this.profile = profile; return false; }
    this.state = null; this.outing = null; this.morning = null; this.#untouched = false; this.stills.clear(); this.#travel(this.profile.place);
    return true;
  }

  /** Every command goes through here, and is saved. */
  do(command: Command): void {
    const { state } = this;
    if (state === null) return;
    const { phase, cash, season, firstTruffle, won } = state, gone = state.box?.gone ?? null, days = state.rope?.days.length ?? 0;
    apply(state, command);
    // As the season ends, the evening says it.
    const now = state.box?.gone ?? null; this.boxGone = now !== null && now !== gone && (now.why !== 'sent' || (state.box?.winters ?? []).reduce((all, { flights }) => all + flights, 0) === 1) && (state.phase === 'work' || state.phase === 'won');
    // Nobody goes to market with nothing where the price is settled, so such a day is not told.
    this.dayOver = (state.rope?.days.length ?? 0) > days && isTold(state) && state.phase !== 'over';
    this.fresh = null;
    if (state.season !== season) { this.strip = false; this.held = null; this.chosen = null; this.way = null; this.below = false; this.sound('season', { pitch: [0, 2, -2, -5][state.season % 4] ?? 0 }); if (seasonOf(state.season) === 'winter') this.tab = 'kennel'; else if (this.tab === 'kennel') this.tab = 'ground'; }
    if (firstTruffle === null && state.firstTruffle !== null) { this.firstEver = true; this.sound('first'); }
    else if (state.phase !== phase) { if (state.phase === 'event' || state.phase === 'lifeline') this.sound('event'); if (state.phase === 'won') this.sound('won'); if (state.phase === 'over') this.sound(state.ending === 'won' ? 'won' : 'lost'); }
    if (state.season === season && state.cash !== cash && command.type !== 'job' && command.type !== 'straw') this.sound(state.cash > cash ? 'coin' : 'pay');
    const pages = newPages(state, this.profile.pages);
    if (pages.length > 0) { this.fresh = pages[0] ?? null; this.profile = { ...this.profile, pages: [...this.profile.pages, ...pages], unread: [...this.profile.unread, ...pages] }; }
    this.profile = withPhotos(withStars(this.profile, state), state);
    if (state.phase === 'over' && phase !== 'over') this.profile = { ...withFeats(this.profile, state), carry: carryFrom(state) };
    if (this.way !== null && !this.#canGo(this.way, state)) this.way = null;
    if (this.#save()) this.#untouched = false;
    if (state.won && !won) this.#keepPlaces();
    this.#changed();
  }
  #canGo(way: Way, state: GameState): boolean { return state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block)) && (way !== 'hire' || state.cash >= COSTS.hire) && (way !== 'mudge' || state.dog !== null); }
  /** What is written on the blocks that have been searched, for as long as that winter lasts. */
  #marks(state: GameState): ReadonlyMap<number, string> {
    if (state.phase === 'evening') return new Map();
    return new Map(state.blocks.filter((block) => searchedNow(block, state)).map((block) => [block.id, markOf(gaveNow(block, state.season))]));
  }
  /** Whether something has to be said of the box that has just gone: nobody was asked, or it was the first flight. */
  boxGone = false;
  /** Whether somebody is still to be told in this run to keep some money. From then on it is not said, also after the page was closed. */
  saysKeep(): boolean { if (this.state?.beetles?.warned !== false) return false; this.do({ type: 'warned' }); return true; }
  seeGone(): void { this.boxGone = false; this.sound('card'); this.#changed(); }
  /** Whether a market day has just gone by, and what became of it has not been read. */
  dayOver = false;
  /** Which one was read last, so that it is not told again on the way back from the title. */
  #dayRead = '';
  seeDay(): void { const { state } = this; this.dayOver = false; if (state !== null) this.#dayRead = dayName(state); this.sound('card'); this.#changed(); }
  /** Whether the card of the strip, or of the props, is open. */
  strip = false;
  openStrip(open: boolean): void { if (this.state?.phase !== 'work') return; this.strip = open; this.sound('tap'); this.#changed(); }
  readLetter(): void { this.letter = false; this.sound('card'); this.#changed(); }
  seeFirst(): void { this.firstEver = false; this.#changed(); }
  seeFresh(): void { this.fresh = null; this.#changed(); }

  go(tab: Tab): void { this.tab = tab; this.strip = false; this.held = null; this.way = null; this.chosen = null; this.sound('tap'); this.#changed(); }
  lift(): void { this.below = !this.below; this.sound('card'); this.#changed(); }
  hold(job: Work | null): void { const { state } = this; this.chosen = null; this.held = job === null || state === null ? null : { job, blocks: [], tree: this.held?.tree ?? 'hazel', stock: this.held?.stock ?? 'certified' }; if (job === 'top' || job === 'traps' || job === 'soil' || job === 'roots') this.below = true; else if (job !== null) this.below = false; this.sound('tap'); this.#changed(); }
  choose(of: { readonly tree?: Tree; readonly stock?: Stock }): void { if (this.held !== null) { this.held = { ...this.held, ...of }; this.held = { ...this.held, blocks: this.#within(this.held.blocks) }; this.sound('tap'); this.#changed(); } }
  /** The blocks that what is held can be done on. */
  get openBlocks(): readonly number[] | null { const { held, state } = this; return held === null || state === null ? null : state.blocks.filter((block) => canWork(state, held.job, block)).map(({ id }) => id); }
  bill(blocks = this.held?.blocks ?? []): Bill { const { held, state } = this; return held === null || state === null ? { labour: 0, cash: 0 } : workBill(state, held.job, blocks.length, held.stock); }
  /** As many of them as there is labour and money for. */
  #within(blocks: readonly number[]): readonly number[] { const { state } = this, some = [...blocks]; if (state === null) return []; while (some.length > 0) { const { labour, cash } = this.bill(some); if (labour <= state.labour && (cash === 0 || cash <= state.cash)) break; some.pop(); } return some; }
  /** Open blocks that by the last test, and the lime since, are at the most that a top-up goes to, so that one would be money for nothing. Only what the player has been told is looked at. */
  get capped(): readonly number[] { const { held, state } = this; return held?.job !== 'top' || state === null ? [] : (this.openBlocks ?? []).filter((id) => (phOf(state, id) ?? 0) >= GROUND.cap); }
  /** What All marks. The capped ones can still be marked one by one, as the test may be old. */
  get most(): readonly number[] { const { capped } = this; return this.#within((this.openBlocks ?? []).filter((id) => !capped.includes(id))); }
  markAll(): void { if (this.held === null) return; const all = this.most; this.held = { ...this.held, blocks: this.held.blocks.length === all.length ? [] : all }; this.sound('tap'); this.#changed(); }
  /** Why the last tap marked nothing, until something else is done with what is held. */
  #refused: { readonly held: Held; readonly why: string } | null = null;
  get refused(): string | null { return this.held !== null && this.#refused?.held === this.held ? this.#refused.why : null; }
  #refuse(why: string): void { this.#refused = { held: this.held, why }; this.sound('refuse'); this.#changed(); }
  mark(id: number, on: boolean): void {
    const { held, state } = this, block = state?.blocks[id];
    if (held === null || state === null || block === undefined || held.blocks.includes(id) === on) return;
    if (!canWork(state, held.job, block)) { this.#refuse(whyNot(state, held.job, block)); return; }
    const blocks = on ? this.#within([...held.blocks, id]) : held.blocks.filter((other) => other !== id);
    if (blocks.length === held.blocks.length) { this.#refuse(this.bill([...held.blocks, id]).labour > state.labour ? 'No labour for one more block' : 'No money for one more block'); return; }
    this.held = { ...held, blocks }; this.sound('tap', { pitch: on ? blocks.length % 8 : -3 }); this.#changed();
  }
  doHeld(): void {
    const { held } = this;
    if (held === null || held.blocks.length === 0) return;
    const { job, blocks } = held;
    this.held = null; this.#stage?.puff(blocks, DUST[job]); this.sound(JOB_CUES[job]);
    if (job !== 'soil' && job !== 'roots' && job !== 'traps' && job !== 'top') this.below = false;
    this.do(commandOf(held));
  }

  // ---------------------------------------------------------------- the finger on the picture
  press(x: number, y: number): void { const { held, chosen, beside } = this, patch = this.evening?.on.chosen ?? null; this.#down(x, y); this.#before = { held, chosen, beside, patch, now: this.#now() }; }
  /** Everything that says whether something else has been done since. */
  #now(): readonly unknown[] { const { held, chosen, beside, way, tab, screen, state } = this; return [held, chosen, beside, this.evening?.on.chosen, way, tab, screen, state?.season, state?.cash, state?.labour]; }
  #same(): boolean { const now = this.#now(); return this.#before?.now.every((one, i) => one === now[i]) === true; }
  /** Whether what stands beside the orchard takes a tap just now. The Farm tab has a tile for it wherever it does not. */
  get farmTaps(): boolean { return this.outing === null && this.state?.phase === 'work' && this.screen === 'play' && this.held === null && !this.below && this.way === null; }
  #down(x: number, y: number): void {
    if (this.evening !== null) { this.evening.on.tap(this.#stage?.blockAt({ x, y }) ?? null); return; }
    if (this.outing !== null) { if (!this.#leads) this.#goesOn(); this.#leads = true; this.drag(x, y); return; }
    const id = this.#stage?.blockAt({ x, y }) ?? null;
    if (this.state?.phase !== 'work' || this.screen !== 'play') return;
    if (this.held !== null) { if (id === null) return; const on = !this.held.blocks.includes(id); this.#paint = { on, last: id }; this.mark(id, on); return; }
    const beside = this.farmTaps ? this.#stage?.besideAt({ x, y }, this.state.season >= FARM.from) ?? null : null;
    if (beside !== null) { this.openFarm(beside === 1 || beside === 2 ? beside - 1 as 0 | 1 : 'all'); return; }
    this.#choose(id);
  }
  #choose(id: number | null): void { this.chosen = id !== this.chosen || this.way !== null ? id : null; if (id !== null) this.sound('tap'); this.#changed(); }
  /** The same for whoever plays with keys or a screen reader. */
  tapBlock(id: number): void { if (this.state?.phase !== 'work') return; if (this.held !== null) this.mark(id, !this.held.blocks.includes(id)); else this.#choose(id); }
  focus(id: number | null): void { if (id === this.focused) return; this.focused = id; this.#changed(); }
  /** Where a block is on the screen just now. */
  spotOf(id: number): ReturnType<Stage['spotOf']> | null { return this.#stage?.spotOf(id) ?? null; }
  drag(x: number, y: number): void {
    if (this.outing !== null) { if (this.#leads) this.#lead = this.#stage?.toField({ x, y }) ?? null; return; }
    if (this.#paint === null) return;
    const id = this.#stage?.blockAt({ x, y }) ?? null;
    if (id === null || id === this.#paint.last) return;
    const same = this.#same();
    // A finger that slides over blocks is not told of each one that is left out.
    this.#paint.last = id; if (this.openBlocks?.includes(id) === true) this.mark(id, this.#paint.on);
    this.#before = same && this.#before !== null ? { ...this.#before, now: this.#now() } : null;
  }
  release(): void { this.#letLead(); this.#paint = null; this.#before = null; }
  /** The browser has taken the finger for something else, as when a second one makes the page larger. So it was no tap, and what it did on the land is undone. */
  cancel(): void { const before = this.#same() ? this.#before : null; this.release(); if (before !== null) { if (this.evening !== null) this.evening.on.chosen = before.patch; this.held = before.held; this.chosen = before.chosen; this.beside = before.beside; this.#changed(); } }
  /** The same lead for whoever goes by keys: to that side of the rows or into that corner, from where the dog is. Not past where a dog can go, or it would spend the morning on the spot. */
  steer(x: number, y: number): void {
    const { dog, lift } = this.outing?.hunt ?? { dog: null, lift: null }, to = (way: number, now: number, least: number, most: number): number => (way < 0 ? least : way > 0 ? most : now);
    // An arrow that is held says so again and again.
    if (this.#lead === null && dog !== null && (x !== 0 || y !== 0)) this.#goesOn();
    this.#lead = dog === null || lift !== null || (x === 0 && y === 0) ? null : { x: to(x, dog.x, 3, FIELD.w - 3), y: to(y, dog.y, 6, FIELD.h - 3) };
  }
  #goesOn(): void { if (this.outing !== null) { this.outing.steps += 1; this.#changed(); } }
  #letLead(): void { this.#lead = null; this.#leads = false; }

  // ---------------------------------------------------------------- an animal that comes by
  // ---------------------------------------------------------------- the farm beside the orchard
  openFarm(what: Beside): void { if (this.state?.phase !== 'work') return; this.held = null; this.chosen = null; this.way = null; this.visit = null; this.beside = what; this.sound('card'); this.#changed(); }
  #nameOf({ place, seed, season }: GameState, ask: Beside): string { return `${place} ${seed} ${season} ${ask}`; }
  /** In the evening the box by the road has a page of its own for it. */
  openName(who: Companion): void { this.naming = who; if (this.state?.phase === 'work') this.openFarm('name'); else this.sound('card'); }
  nameOf(who: Companion): string { const { dog } = this.state ?? { dog: null }; return dog?.name === who ? dog.called : nameFor(who, this.#names[who]); }
  call(name: string): void { if (this.state?.dog != null) this.do({ type: 'rename', called: name }); else this.#names[this.naming] = name; }
  /** Back to the work. A question that was open is not put above the jobs again this season, but it still waits in the Farm. */
  leaveFarm(): void { const { beside, state } = this; if (state !== null && beside !== null && asksOf(state).some((ask) => ask === beside)) this.#putOff.add(this.#nameOf(state, beside)); this.beside = null; this.sound('tap'); this.#changed(); }
  /** The question to put above the jobs. */
  get asks(): Ask | null { const { state } = this; return state?.phase !== 'work' ? null : asksOf(state).find((ask) => !this.#putOff.has(this.#nameOf(state, ask))) ?? null; }

  /** Has its pictures fetched. Without all of them it does not show itself this season, and nothing is lost. */
  #callWild(): void {
    const here = this.state?.wild.visit ?? null;
    this.#callMoving();
    if (here === null || here.seed === this.#called) return;
    this.#called = here.seed; this.#came = null;
    if (anyPainted()) offline.keepPlace('wild', `wild-${here.kind}-`);
    if (!isPainted(here.kind)) { this.#came = here.seed; return; }
    void fetchWild(here.kind).then(() => { if (this.#called === here.seed) { this.#came = here.seed; this.#changed(); } }, () => undefined);
  }
  /** Has the animal that is here at hand as it moves, and then those of the same orchard kept for later. Until it is, or without it, it is seen as it always was. */
  #callMoving(): void {
    const { state } = this, here = state?.wild.visit ?? null;
    // Only one strip is kept at hand, and on an evening away that is another's. It is fetched again after that.
    if (state === null || here === null || this.calm || this.evening !== null) return;
    if (here.seed !== this.#moved) { this.#moved = here.seed; this.#asked = false; for (const kind of [here.kind, ...PLACES[state.place].wild]) if (canMove(kind)) offline.keepPlace(`moving-${kind}`); }
    if (wantMoving(here.kind) !== null || this.#asked) return;
    this.#asked = true;
    void fetchMoving(here.kind).then((done) => { if (this.#moved !== here.seed) return; this.#asked = !done; if (done) this.#changed(); });
  }
  /** Whether the animal that is here can be seen. */
  get shown(): boolean { const here = this.state?.wild.visit ?? null; return here !== null && here.seed === this.#came; }
  /** Where it sits on the screen. It goes to the right as the land gets small, so that no place for the basket is beside it at every size. It is below that row, or else a line in the dock, as where the land has no room for it. */
  perch(): Perch | null {
    const at = this.#stage?.perch() ?? null;
    if (at === null || this.state === null || !laden(this.state)) return at;
    return at.above < ROW ? null : { ...at, named: at.named && at.above - PERCH.name >= ROW };
  }
  /** Where somebody lies by the wall, if there is room for him. */
  lair(): Lair | null { return this.#stage?.lair() ?? null; }
  /** Only shows its card. Nothing has come of it yet. */
  meet(): void { if (this.state?.phase !== 'work' || this.state.wild.visit === null) return; this.held = null; this.chosen = null; this.way = null; this.visit = 'card'; this.sound('card'); this.#changed(); }
  /** Goes back to the work, with the animal where it was, or with its picture in the bag. */
  putAway(): void { this.visit = null; this.sound('tap'); this.#changed(); }
  /** Whoever wants no hurry, or no movement, has the moments one at a time. */
  aim(): void { const here = this.state?.wild.visit; if (here == null) return; this.visit = new Camera(here.kind, here.seed, this.calm || this.profile.settings.patient, this.calm ? null : movingOf(here.kind)); this.sound('pluck'); this.#changed(); }
  get #camera(): Camera<Kind> | null { return this.visit instanceof Camera && this.visit.taken === null ? this.visit : null; }
  holdMoment(still: boolean): void { this.#camera?.hold(still); this.sound('tap'); this.#changed(); }
  waitMoment(): void { const camera = this.#camera; if (camera === null) return; camera.wait(); if (camera.late) this.#picture({ nearer: camera.nearer, at: null }, 'late'); else { this.sound('tap'); this.#changed(); } }
  nearer(): void { const camera = this.#camera; if (camera === null) return; if (camera.step()) { this.sound('tap'); this.#changed(); } else this.#picture({ nearer: camera.nearer, at: null }, 'scared'); }
  /** Whether the sign at the gates is painted. The save hears of the first truffle a little later than the land. */
  get painted(): boolean { return this.state?.firstTruffle != null || isSignPainted(this.profile); }
  shoot(): void { const camera = this.#camera; if (camera !== null) this.#picture(camera.shoot(), 'taken'); }
  /** The animal goes too, as its card says. */
  leaveCamera(): void { const camera = this.#camera; if (camera === null) return; this.visit = null; this.do({ type: 'photo', nearer: camera.nearer, at: null }); }
  #picture(shot: Shot, why: Taken['why']): void {
    const { state, visit: camera } = this;
    if (state === null || !(camera instanceof Camera)) return;
    const best = state.wild.photos[camera.kind], marks = marksOf(camera.seed, shot);
    camera.taken = { shot, marks, paid: marks === null ? 0 : paysFor(marks, best), known: best !== undefined, why }; this.sound('pluck'); this.do({ type: 'photo', ...shot });
  }

  // ---------------------------------------------------------------- mornings with a dog
  look(way: Way | null): void { this.way = way; this.chosen = null; this.held = null; this.sound('tap'); this.#changed(); }
  /** Shows what the basket would bring, or goes back to the work with it. */
  weigh(selling: boolean): void { this.selling = selling; this.sound('card'); this.#changed(); }
  /** Sells the basket, but for what goes to the kitchen. */
  sell(cook: Good | null = null): void { this.selling = false; this.chosen = null; this.do(cook === null ? { type: 'sell' } : { type: 'sell', cook }); }
  setOut(): void { const { way, chosen, state } = this; if (way === null || chosen === null || state === null) return; this.chosen = null; this.do({ type: 'harvest', way, block: chosen }); if (this.now() === 'hunt') void this.#openHunt(false); }
  /** The phase as it is by now. A command may have changed it. */
  now(): GameState['phase'] | null { return this.state?.phase ?? null; }
  train(): void { if (this.state?.dog != null && this.state.labour >= 1) void this.#openHunt(true); }
  async #openHunt(lesson: boolean): Promise<void> {
    const { state } = this, stage = this.#stage;
    if (state === null || stage === null) return;
    const hired = !lesson && state.crop?.way === 'hire', own: Companion = state.dog?.name ?? 'mudge', who = hired ? 'biscotti' : own, schooling = state.dog?.schooling ?? 0;
    const start = state.blocks[state.start ?? 0], crop = start === undefined ? { black: 0, rival: 0 } : cropOf(state, start), skill = Math.max(0.15, Math.min(1, findRate(state, hired ? 'hire' : 'mudge')));
    const truffles = lesson ? 1 + Math.floor(schooling / 1.7) : truffleCount(crop), tunnelled = lesson ? 0 : tunnelledOf(state, truffles);
    const hunt = newHunt({ seed: mixSeed(state.seed, state.season * 7 + (lesson ? 3 + (state.dog?.lessons ?? 0) : 1 + 1_000 * (1 + (state.start ?? 0)))), truffles, ...(tunnelled > 0 ? { tunnelled } : {}), skill: lesson ? Math.max(0.5, skill) : skill, ...(hired ? NATURE.hire : outdoors(NATURE[own])), patient: this.profile.settings.patient });
    const outing: Outing = { hunt, lesson, who, ready: false, last: null, steps: 0 };
    this.outing = outing; this.#letLead(); this.#owed = 0; this.#pull.clear(); this.#changed();
    try { await stage.openHunt(hunt, start?.tree ?? 'hazel', who, this.calm); } catch (error) { console.error(error); if (this.outing === outing) this.#skip(); return; }
    // The player may have left in the meantime, and even gone out again.
    if (this.outing !== outing) return;
    outing.ready = true; this.speak(); this.#changed();
  }
  // ---------------------------------------------------------------- the hunt of a day
  /** Whether there is one yet. Before the first truffle nobody knows what the dog is saying. */
  get hasDaily(): boolean { return isSignPainted(this.profile); }
  /** What is kept of a day. Nothing, where another day or another kind of hunt was the last. */
  #doneOn(day: number): readonly FieldDone[] { const was = this.profile.daily; return nextField(was, day) === 0 ? [] : (was?.fields ?? []); }
  #startOf(day: number): Morning { const fields = this.#doneOn(day); return { day, fun: false, fields, step: fields.length >= DAILY.fields ? 'end' : 'start', missing: false }; }
  /** Not while a place is on its way: as it comes, the pictures of the one before are freed, and a hunt would stand on them. One that did not come is no hindrance. */
  get canHuntDaily(): boolean { return this.hasDaily && this.arrival !== 'coming'; }
  openDaily(): void { if (!this.canHuntDaily || this.screen !== 'title') return; this.morning = this.#startOf(today()); this.sound('card'); this.#go('daily'); }
  /** Puts up the card of the new day where nobody has set out yet, and says whether it did. What stood on the old one is not true any more. */
  turnDay(): boolean {
    const { morning } = this, day = today();
    if (morning?.step !== 'start' || morning.fun || morning.day === day) return false;
    this.morning = this.#startOf(day); this.#changed(); return true;
  }
  /** The day is the one on the card as the player sets out, and stays the same over midnight until the last field is done. */
  goHunting(): void {
    const { morning } = this;
    if (morning === null || this.outing !== null || (morning.step !== 'start' && morning.step !== 'between')) return;
    if (this.turnDay()) return;
    void this.#openField();
  }
  /** The same fields again. That changes nothing that is kept. */
  huntForFun(): void { const { morning } = this; if (morning?.step !== 'end') return; this.morning = { ...morning, fun: true, fields: [], step: 'start' }; void this.#openField(); }
  /** Back to the title. A field that was not done begins again another time, and those that were stay done. */
  leaveDaily(): void { if (this.morning === null) return; const out = this.outing !== null; this.outing = null; this.morning = null; if (out) this.#stage?.closeHunt(); this.title(); }
  async #openField(): Promise<void> {
    const { morning } = this, stage = this.#stage;
    if (morning === null || stage === null || !this.canHuntDaily) return;
    const hunt = dailyHunt(morning.day, morning.fields.length), outing: Outing = { hunt, lesson: false, who: 'biscotti', ready: false, last: null, steps: 0 };
    this.morning = { ...morning, step: 'field', missing: false }; this.outing = outing; this.#letLead(); this.#owed = 0; this.#pull.clear(); this.#changed();
    try { await stage.openHunt(hunt, 'hazel', 'biscotti', this.calm); } catch (error) { console.error(error); if (this.outing === outing) { this.outing = null; stage.closeHunt(); this.morning = { ...morning, step: morning.fields.length > 0 ? 'between' : 'start', missing: true }; this.#changed(); } return; }
    if (this.outing !== outing) return;
    outing.ready = true; this.speak(); this.#changed();
  }
  /** What was lifted counts, and the rest is left in the ground. Nothing of this goes near a run. A field that nobody has seen yet can't count. */
  finishField(): void {
    const { outing, morning } = this;
    if (outing?.ready !== true || morning === null) return;
    const done = fieldDone(outing.hunt), fields = [...morning.fields, done], last = fields.length >= DAILY.fields;
    this.outing = null; this.#stage?.closeHunt(); this.morning = { ...morning, fields, step: last ? 'end' : 'between' }; this.sound(last ? 'coin' : 'card');
    if (!morning.fun) { this.profile = { ...this.profile, daily: withField(this.profile.daily, morning.day, morning.fields.length, done) }; if (this.#write()) this.#untouched = false; }
    this.#changed();
  }

  // ---------------------------------------------------------------- an evening away
  /** How often in a row that piece of the program could not be had, and whether it is on its way. */
  evenings = 0; setsOut = false;
  /** Waits for the row of cards to come to rest. */
  #rests: (() => void) | null = null;
  /** As for the hunt of a day, not while the pictures of a place are on their way. Nor while the page is about to start afresh: its cover lies on the title, and the load would come in the middle of the evening. And only from its own card, as whoever has turned to another place meanwhile does not want to go there any more. Nothing else leaves the title later than the tap that asked for it. */
  get canSetOut(): boolean { return this.screen === 'title' && this.card === AWAY && offline.leaving === null && this.arrival !== 'coming' && !this.setsOut && isOpen(this.profile, AWAY); }
  async openEvening(): Promise<void> {
    const stage = this.#stage, free = (): boolean => this.canSetOut; if (stage === null || !free()) return;
    this.setsOut = true; this.#changed();
    // A request may hang for good, and then nothing would ever come of the tap.
    let late = 0; const piece = await Promise.race([fetchPiece(), new Promise<never>((_, no) => { late = window.setTimeout(() => { no(new Error('The evening away takes too long')); }, STUCK_MS); })]).catch((error: unknown) => { console.error(error); this.evenings += 1; return null; });
    window.clearTimeout(late);
    // A row that still moves does not say yet at which card it ends.
    if (piece !== null) { this.evenings = 0; if (this.swiping) await new Promise<void>((done) => { this.#rests = done; }); }
    this.setsOut = false; this.#changed(); if (piece === null) return;
    const { begin, View } = piece, dog = this.profile.runs[this.ground]?.dog ?? null; if (!free()) return;
    this.evening = { View, on: begin({ stage, who: dog?.name ?? 'biscotti', name: dog?.called ?? HIRED, calm: () => this.calm, patient: () => this.profile.settings.patient, changed: () => { this.#changed(); }, sound: (cue) => { this.sound(cue); }, seed: freshSeed, kept: () => this.profile.island, keep: (island) => { this.#keepIsland(island); }, best: () => this.profile.photos[PUFFIN], photo: (photo) => { this.#keepAway(withPuffin(this.profile, photo)); }, leave: () => { this.evening = null; stage.closeHunt(); this.title(); } }) };
    this.sound('card'); this.#go('evening');
  }
  /** An evening that is done brings the page of the Almanac, the first time. */
  #keepIsland(island: Island): void {
    const { pages, unread } = this.profile, fresh = wasThere(island) && !pages.includes('smell') ? ['smell'] : [];
    this.#keepAway({ ...this.profile, island, pages: [...pages, ...fresh], unread: [...unread, ...fresh] });
  }
  /** No orchard has a part in what is kept of the island. */
  #keepAway(profile: Profile): void { this.profile = profile; if (this.#write()) this.#untouched = false; }

  praise(): void { if (this.outing !== null) { this.#hear(praise(this.outing.hunt)); this.#changed(); } }
  /** How far a finger has pulled the truffle since the last time, of the whole way, and from when to when. */
  pull(by: number, from: number, to: number): void { this.#pull.add(by, from, to); }
  /** The phone has taken the finger away. */
  dropPull(): void { this.#pull.clear(); }
  /** Lifts it slowly and surely, for whoever would rather not drag. */
  ease(): void { this.#easing = true; }
  #hear(events: readonly HuntEvent[]): void {
    const { outing } = this;
    for (const event of events) {
      if (outing !== null && (event === 'praised' || event === 'dug' || event === 'over')) outing.steps += 1;
      if (event === 'sat') { this.sound('sit'); this.#letLead(); try { (navigator as { vibrate?: Navigator['vibrate'] }).vibrate?.([30, 60, 30]); } catch { /* Not every phone lets a page do so. */ } }
      else if (event === 'whiff') this.sound('whiff'); else if (event === 'praised') this.sound('praise'); else if (event === 'dug') this.speak(); else if (event === 'nick') this.sound('tear');
      else if (event === 'out') { this.sound('lift'); if (outing !== null) outing.last = outing.hunt.grades.at(-1) ?? null; }
    }
    if (events.length > 0) this.#changed();
  }
  /** Goes home, with whatever has been found. */
  endOuting(): void {
    const { outing } = this;
    if (outing === null) return;
    if (this.morning !== null) { this.finishField(); return; }
    const result = resultOf(outing.hunt);
    this.outing = null; this.#stage?.closeHunt();
    if (outing.lesson) this.do({ type: 'train', well: result.of === 0 ? 0 : result.found / result.of }); else this.do({ type: 'hunted', result });
  }
  /** Leaves the dog and its handler to it. */
  #skip(): void { const { outing } = this; this.outing = null; this.#stage?.closeHunt(); if (outing?.lesson === true) this.do({ type: 'train', well: 0.4 }); else this.do({ type: 'hunted', result: null }); }
  skipOuting(): void { if (this.morning !== null) this.leaveDaily(); else this.#skip(); }
  quickLesson(): void { this.do({ type: 'train', well: 0.4 }); this.speak(); }
  lifeline(way: Lifeline): void { this.do({ type: 'lifeline', way }); }

  room(top: number, bottom: number, near: boolean, spare: number): void { this.#stage?.room(top, bottom, near, spare); }
  #frame(since: number): void {
    const stage = this.#stage, { outing } = this;
    // Nothing goes on that nobody can see, and the time without a picture is not made up for.
    if (stage === null || this.graphics === 'lost') return;
    const seconds = this.graphics === 'back' ? 0 : since;
    this.graphics = 'fine';
    if (outing !== null && outing.ready) {
      this.#owed = Math.min(0.2, this.#owed + seconds);
      const ticks = Math.floor(this.#owed / TICK);
      this.#pull.picture();
      for (let tick = 0; tick < ticks; tick += 1) {
        this.#owed -= TICK;
        const { hunt } = outing, events = stepHunt(hunt, this.#lead);
        if (hunt.lift === null) { this.#easing = false; this.#pull.clear(); } else { const by = this.#easing ? 0.02 : this.#pull.take(ticks - tick), more = pull(hunt, by); this.#hear(more); if (more.length === 0 && by > 0) this.#changed(); }
        this.#hear(events);
      }
      // What the header and the dock say of it, which moves without anything happening.
      const said = `${Math.round(outing.hunt.left * 100)} ${outing.hunt.dog.mood}`;
      if (said !== this.#said) { this.#said = said; this.#changed(); }
      stage.drawHunt(outing.hunt, this.#lead, seconds);
      // There is no basket to look at first: the card that comes tells of the whole field.
      if (this.morning !== null && outing.hunt.over && outing.hunt.lift === null) this.finishField();
      return;
    }
    if (this.evening !== null && (this.evening.on.step === 'field' || this.evening.on.camera !== null)) { this.evening.on.frame(seconds); return; }
    if (this.visit instanceof Camera && this.screen === 'play' && this.visit.tick(seconds)) { if (this.visit.late) this.#picture({ nearer: this.visit.nearer, at: null }, 'late'); else this.#changed(); }
    const state = this.screen === 'title' || this.state === null ? (this.#behind(this.ground) ?? this.#show) : this.state;
    if (state !== null) { const playing = this.screen === 'play', look: Look = { away: this.screen === 'title' && !this.live, season: this.screen === 'title' && this.card !== this.ground ? 'summer' : null, below: playing && this.below, painted: this.painted, open: playing ? this.openBlocks : null, marked: playing ? (this.held?.blocks ?? []) : [], lime: playing && (this.held?.job === 'lime' || this.held?.job === 'top') ? this.held.job : null, chosen: playing ? this.chosen : null, searched: playing ? this.#marks(state) : new Map(), focused: playing ? this.focused : null, clues: !playing ? 'off' : this.way !== null ? 'plain' : 'seen', evening: playing && state.phase === 'evening', place: playing || this.state !== null ? 'work' : state === this.#show ? 'show' : 'title' }; this.#murmur(stage.drawOrchard(state, look, seconds), seconds); }
  }
  /** Birds by day, crickets in summer, a far bell in winter, and now and then a string. */
  #murmur(season: Season, seconds: number): void {
    this.#ambient -= seconds;
    if (this.#ambient > 0) return;
    this.#ambient = 4 + Math.random() * 7;
    const pick = Math.random();
    if (pick < 0.45) this.sound(season === 'summer' ? 'cricket' : season === 'winter' ? 'bell' : 'bird', { pitch: Math.floor(Math.random() * 5) - 2 }); else if (pick < 0.8) this.sound('pluck', { pitch: [0, 2, 4, 7, 9, 12][Math.floor(Math.random() * 6)] ?? 0 });
  }
}

/** Whether an older version wrote it. */
function isOld(text: string | null): boolean { try { const raw: unknown = JSON.parse(text ?? ''); return isRecord(raw) && isWhole(raw['version'], 1, newProfile().version - 1); } catch { return false; } }
/** Whether this version did not write it. Nothing at all counts as that too. */
function isForeign(text: string | null): boolean { try { const raw: unknown = JSON.parse(text ?? ''); return !isRecord(raw) || raw['version'] !== newProfile().version; } catch { return true; } }
/**
 * Whether a save can be taken for what somebody played. A page that holds a game itself is strict: a save that has lost its run is no match for that.
 * Nor is one from an older version, once somebody has played here.
 */
function whole(text: string, strict: boolean, untouched: boolean): boolean {
  try { const raw: unknown = JSON.parse(text), { profile, writable } = parseProfile(text); return !writable || (isRecord(raw) && (!strict || ((raw['version'] === profile.version || (untouched && isWhole(raw['version'], 1))) && Object.keys(runsOf(raw) ?? { lost: null }).every((place) => Object.hasOwn(profile.runs, place))))); } catch { return false; }
}
/** A place in the summer in which nobody has yet begun there. */
function foundAt(place: PlaceId): GameState { const state = newGame(41, undefined, place); state.season = 1; return state; }
/** The orchard of the show behind the title. The show grows its own trees, and nothing here tells how: no lime, no water, no rings. */
export function showpiece(): GameState {
  const state = newGame(41);
  state.season = 34; state.fence = true;
  return state;
}
