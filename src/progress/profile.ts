/** What is kept between visits: the orchard that is open, the Almanac, the notebook and the settings. */
import { bestOf } from '@game/box';
import { isRecord, isWhole } from '@game/check';
import { COMPANION_NAMES, nameFor, GROUND, isCompanion, KINDS, PLACE_IDS, PLACES, seasonOf, STOCKS, type Kind, type PlaceId } from '@game/content';
import { isDaily, type Daily } from '@game/daily';
import { APOLOGY } from '@game/events';
import { readPh, yieldOf } from '@game/ground';
import { NOTHING, type Carry } from '@game/newGame';
import { isRun } from '@game/saved';
import { NO_FARM } from '@game/farm';
import { AWAY, dig, goOn, ISLAND, lift, newEvening, NOWHERE, type Evening, type Island, type Stop } from '@game/island';
import { NO_VISITS, PUFFIN } from '@game/photo';
import { NO_WISHES } from '@game/wishes';
import { STARS, starsOf, type Star } from '@game/stars';
import { isFarPhoto, isPhoto, type Block, type FarPhoto, type GameState, type Photo } from '@game/state';

export interface Settings { readonly sound: boolean; /** The recorded ones, which are only heard with the sound on. */ readonly music: boolean; readonly voices: boolean; /** The dog waits as long as it takes. */ readonly patient: boolean; readonly large: boolean; readonly calm: boolean }
// A release drops a run that it cannot read, and leaves a save with a higher number than its own alone. So the number goes up when a run holds something new: 2 for the other companions, 3 for a winter that goes block by block, 4 for a place to each run, 5 for a second place. And when a release that does not know a field would lose it: 6 for the stars, and the animals that come by, 7 for the farm, 8 for what is still to come of an event, 9 for water that is bought, the hunt of a day and a sign that is painted once, 10 for what people wish for and a companion's own name, 11 for an evening away from the orchards, 12 for a box that flies and a fire, 13 for a fourth place, which version 12 knew and yet dropped, 14 for the kitchen, 15 for a rope, old trees and a gale, 16 for the news that has been read, and 17 for a fifth place.
const VERSION = 18;
/** What has been done at one place. */
export interface Feats { readonly bestKg: number; readonly wins: number }
export interface Profile {
  readonly version: typeof VERSION;
  readonly settings: Settings;
  /** The place that is open, the run that each has under way, and what has been done there. The rest is one for all places. */
  readonly place: PlaceId;
  readonly runs: Readonly<Partial<Record<PlaceId, GameState>>>;
  readonly feats: Readonly<Partial<Record<PlaceId, Feats>>>;
  /** Those won at each place, over all runs. A star stays from the moment that a run has won it, whatever becomes of that run. */
  readonly stars: Readonly<Partial<Record<PlaceId, readonly Star[]>>>;
  /** The best picture of each kind of animal, over all runs and places. */
  readonly photos: Readonly<Partial<Record<Kind, Photo> & Record<typeof PUFFIN, FarPhoto>>>;
  /** Pages of the Almanac, and those that nobody has looked at yet. */
  readonly pages: readonly string[]; readonly unread: readonly string[];
  /** The player's own line under Mags's. */
  readonly note: string;
  /** Over all places. */
  readonly orchards: number; readonly bestKg: number; readonly wins: number;
  /** Set when a run in which a truffle was found is put away, as nothing else would remember it. `isPainted` tells how the sign stands. */
  readonly painted: boolean;
  readonly carry: Carry;
  /** The last day whose hunt was begun, with the fields that are done. No orchard has a part in it. */
  readonly daily: Daily | null;
  /** The evening that is on away from the orchards, and what came of those before it. No orchard has a part in this either. */
  readonly island: Island;
  /** The notes on updates that have been read, by their ids. */
  readonly news: readonly string[];
}
export interface ProfileStore { read(): string | null; /** Whether it is stored now. */ write(text: string): boolean }
export const KEY = 'trufflewick.profile.1';
export const browserStore: ProfileStore = {
  read: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  // A full or forbidden store must not stop the game.
  write: (text) => { try { localStorage.setItem(KEY, text); return true; } catch { return false; } },
};
export const newProfile = (): Profile => ({ version: VERSION, settings: { sound: true, music: true, voices: true, patient: false, large: false, calm: false }, place: 'gisborne', runs: {}, feats: {}, stars: {}, photos: {}, pages: [], unread: [], note: '', orchards: 0, bestKg: 0, wins: 0, painted: false, carry: NOTHING, daily: null, island: NOWHERE, news: [] });
/** The place that must have been won once before another opens, or the island. */
const AFTER: Readonly<Partial<Record<Stop, PlaceId>>> = { plenty: 'gisborne', canterbury: 'plenty', manjimup: 'canterbury', quercy: 'manjimup', teruel: 'quercy', [AWAY]: 'canterbury' };
/** A run that has won opens it too, as it may go on for years before it is over and counted. */
export function isOpen({ feats, runs }: Profile, place: Stop): boolean { const first = AFTER[place]; return first === undefined || (feats[first]?.wins ?? 0) > 0 || runs[first]?.won === true; }
/** The run at the place that is open. */
export const openRun = ({ place, runs }: Profile): GameState | null => runs[place] ?? null;
/** Whether the sign at the gates is painted anew: once a truffle has been found at any place, and from then on for good. */
export const isPainted = ({ painted, bestKg, runs }: Pick<Profile, 'painted' | 'bestKg' | 'runs'>): boolean => painted || bestKg > 0 || Object.values(runs).some(({ firstTruffle }) => firstTruffle !== null);
/** With another run at the place that is open, or with none. */
export function withRun(profile: Profile, run: GameState | null): Profile {
  const others = Object.fromEntries(Object.entries(profile.runs).filter(([place]) => place !== profile.place));
  return { ...profile, painted: profile.painted || (openRun(profile)?.firstTruffle ?? null) !== null, runs: run === null ? others : { ...others, [profile.place]: run } };
}
/** With what came of a run that is over, for its place and in all. The best winter goes by what counts there. Or of one that is given up after it has won. */
export function withFeats(profile: Profile, state: GameState): Profile {
  const { place, won, ending } = state, bestKg = bestOf(state), win = won || ending === 'won' ? 1 : 0, more = (was: Feats): Feats => ({ bestKg: Math.max(was.bestKg, bestKg), wins: was.wins + win });
  return { ...profile, ...more(profile), feats: { ...profile.feats, [place]: more(profile.feats[place] ?? { bestKg: 0, wins: 0 }) } };
}

/** With what a run has won by now. The same profile where that is nothing new. */
export function withStars(profile: Profile, state: GameState): Profile {
  const had = profile.stars[state.place] ?? [], more = starsOf(state).filter((star) => !had.includes(star));
  return more.length === 0 ? profile : { ...profile, stars: { ...profile.stars, [state.place]: STARS.filter((star) => had.includes(star) || more.includes(star)) } };
}

/** With the best picture of each kind, from this run or another. The same profile where that is nothing new. */
export function withPhotos(profile: Profile, { wild }: GameState): Profile {
  const better = KINDS.flatMap((kind) => { const photo = wild.photos[kind]; return photo !== undefined && photo.marks > (profile.photos[kind]?.marks ?? -1) ? [[kind, photo] as const] : []; });
  return better.length === 0 ? profile : { ...profile, photos: { ...profile.photos, ...Object.fromEntries(better) } };
}

/** With a picture of the puffin, where it is better than the one there was. The same profile where it is not. */
export const withPuffin = (profile: Profile, photo: FarPhoto): Profile => (photo.marks > (profile.photos[PUFFIN]?.marks ?? -1) ? { ...profile, photos: { ...profile.photos, [PUFFIN]: photo } } : profile);

const words = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one) => typeof one === 'string') : []);
const amount = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0);
/** Not a number stays that, for the checks to find: turning any other thing into one can throw. */
const real = (value: unknown): number => (typeof value === 'number' ? value : NaN);
/** What its roots would be without the sour ground: never less than untended trees reach from where they began. */
function unsoured(block: Record<string, unknown>, season: number): number {
  const { roots, room, stock, planted, notes } = block as Partial<Block>, held = real(roots);
  if (!Array.isArray(notes) || !notes.some((note: unknown) => isRecord(note) && note['kind'] === 'sour') || typeof stock !== 'string' || !Object.hasOwn(STOCKS, stock)) return held;
  return Math.max(held, Math.min(real(room), real(room) - STOCKS[stock].room + 0.4 * (season - real(planted))));
}
/** What a soil test found, which was rounded across the limits. It can be read anew where the ground is still as it was then. */
function reading(block: Record<string, unknown>): unknown {
  const { ph, known } = block, was = isRecord(known) ? known['ph'] : null;
  return typeof ph === 'number' && isRecord(was) && was['value'] === Math.round(ph * 10) / 10 ? { ...(known as object), ph: { ...was, value: readPh(ph) } } : known;
}
/** A run as the first release saved it, with what version 2 keeps besides. Whatever is damaged is left as it is, for the checks to find. */
function fromFirst(run: unknown): unknown {
  if (!isRecord(run) || !Array.isArray(run['years'])) return run;
  const { crop, news, blocks, season } = run, last: unknown = run['years'].at(-1);
  return {
    ...run,
    // Its ledger had no line for borrowing, so what was borrowed then is not known.
    years: run['years'].map((year: unknown) => (isRecord(year) ? { borrowed: 0, ...year } : year)),
    ...(Array.isArray(blocks) ? { blocks: blocks.map((block: unknown) => (isRecord(block) ? { ...block, unsoured: unsoured(block, real(season)), known: reading(block) } : block)) } : {}),
    // It left the wrong truffle among the black after somebody had noticed. The ledger holds what was dug, and the news of a season last until the next.
    ...(isRecord(crop) && isRecord(last) && Array.isArray(news) && news.some((entry) => isRecord(entry) && entry['what'] === APOLOGY) ? { crop: { ...crop, black: Math.round((real(last['kg']) - real(crop['over'])) * 100) / 100 } } : {}),
  };
}
/** What a dog cost in versions 1 and 2, for the whole winter. */
const HIRED = 750, HANDLER = 'Dog and handler';
/**
 * The last soil test, with the lime put on since. No release wrote that down, but it came in whole portions, so the ground still tells how many. Of the ground itself that says no more.
 * A test is rounded by 0.05 at most, or down where that would hide a limit, so a portion shows as 0.25 or more. Less is from cards that sweeten the soil.
 */
function limed(block: Record<string, unknown>, season: number): object {
  const { known, doses } = block, test = isRecord(known) ? known['ph'] : null;
  if (!isRecord(known) || !isRecord(test)) return {};
  const value = real(test['value']), at = real(test['at']), portions = Math.floor((real(block['ph']) - value + GROUND.drift * (season - at) + 0.051) / GROUND.topUp);
  const added = doses === 0 ? 0 : Math.max(0, Math.round(portions * GROUND.topUp * 10) / 10);
  return { known: { ...known, ph: { ...test, added } } };
}
/** Its blocks, none of which had a hunt of its own. In a winter in progress flies danced over any ripe one. Now they tell of a rich year, so elsewhere they would mislead. */
function blocksOf(blocks: unknown, seed: number, season: number): object {
  if (!Array.isArray(blocks)) return {};
  const winter = isWhole(season, 0) && seasonOf(season) === 'winter' && Number.isFinite(seed);
  return { blocks: blocks.map((block: unknown, id) => (isRecord(block) ? { ...block, last: null, ...limed(block, season), ...(winter && block['flies'] === true && yieldOf({ seed, season }, id) !== 'rich' ? { flies: false } : {}) } : block)) };
}
/** A run as version 2 saved it, with a winter that goes block by block. One morning stood for the whole orchard then, at two labour. */
function fromSecond(run: unknown): unknown {
  if (!isRecord(run) || !('harvested' in run)) return run;
  const { harvested, ...rest } = run, { phase, crop, blocks, years, news } = run, kept = { ...rest, ...blocksOf(blocks, real(run['seed']), real(run['season'])) };
  if (phase === 'hunt') {
    // Nothing had come of that morning yet, so it is as if nobody had set out: both labour are back, and what the dog cost.
    const back = isRecord(crop) && crop['way'] === 'hire' ? HIRED : 0, last: unknown = Array.isArray(years) ? years.at(-1) : null;
    return {
      ...kept, phase: 'work', hunted: [], sold: false, start: null, crop: null, labour: real(run['labour']) + 2, cash: real(run['cash']) + back,
      ...(Array.isArray(years) && isRecord(last) ? { years: [...(years as unknown[]).slice(0, -1), { ...last, costs: real(last['costs']) - back }] } : {}),
      ...(Array.isArray(news) && back > 0 ? { news: news.filter((entry) => !isRecord(entry) || entry['what'] !== HANDLER) } : {}),
    };
  }
  // The whole orchard was looked through, and what came of it is in the basket until it is sold.
  return { ...kept, ...(phase === 'market' ? { phase: 'work' } : {}), hunted: harvested === true && Array.isArray(blocks) ? blocks.map((_, id) => id) : [], sold: harvested === true && crop === null };
}
/** A run as version 3 saved it. There was one place then. */
const fromThird = (run: unknown): unknown => (isRecord(run) ? { ...run, place: 'gisborne' } : run);
/** A run as versions 4 and 5 saved it. No animal came by then, and the first may come with the next season. */
const fromFifth = (run: unknown): unknown => (isRecord(run) ? { wild: NO_VISITS(), ...run } : run);
/** A run as version 6 saved it. Nothing stood beside the orchard then. */
const fromSixth = (run: unknown): unknown => (isRecord(run) ? { farm: NO_FARM(), ...run } : run);
/** A run as version 7 saved it. Nobody owed it anything, and what its last basket brought was not written down. */
const fromSeventh = (run: unknown): unknown => (isRecord(run) ? { lastEvent: isRecord(run['event']) ? run['season'] : null, later: [], takings: 0, ...run } : run);
/** A run as version 8 saved it. At the places there were, a pump watered the whole orchard. */
const fromEighth = (run: unknown): unknown => (isRecord(run) ? { water: null, ...run } : run);
/** A run as version 9 saved it. Nobody had a wish yet, and the first comes with the next spring. A companion was called by what it is, and has the name to start with now. */
const fromNinth = (run: unknown): unknown => (isRecord(run) && run['wishes'] === undefined ? { ...run, wishes: NO_WISHES(), ...(isRecord(run['dog']) && isCompanion(run['dog']['name']) ? { dog: { ...run['dog'], called: COMPANION_NAMES[run['dog']['name']] } } : {}) } : run);
/** A run as versions 10 and 11 saved it. Everywhere a winter's basket went to market at once, and nothing had burnt. */
const fromEleventh = (run: unknown): unknown => (isRecord(run) && run['box'] === undefined ? { box: null, danger: null, ...run, ...(Array.isArray(run['blocks']) ? { blocks: run['blocks'].map((block: unknown) => (isRecord(block) ? { barren: 0, ...block } : block)) } : {}) } : run);
/** A run as versions 12 and 13 saved it. Nobody had counted the small truffles in a basket, and there was no kitchen. */
const fromThirteenth = (run: unknown): unknown => (isRecord(run) ? { ...run, ...(isRecord(run['farm']) ? { farm: { batch: null, ...run['farm'] } } : {}), ...(isRecord(run['crop']) ? { crop: { small: 0, ...run['crop'] } } : {}) } : run);
/** A run as version 14 saved it. Nothing was sold behind a rope, and no trees were old enough to be tired. */
const fromFourteenth = (run: unknown): unknown => (isRecord(run) ? { rope: null, ...run, ...(Array.isArray(run['blocks']) ? { blocks: run['blocks'].map((block: unknown) => (isRecord(block) ? { tired: 0, ...block } : block)) } : {}) } : run);
/** A run as versions 15 to 17 saved it. Nothing in the ground ate truffle. */
const fromSeventeenth = (run: unknown): unknown => (isRecord(run) ? { beetles: null, ...run } : run);
/** A run as this version plays it, from a save of any version so far. Each version that lacks something has a step of its own here, and they are taken in turn: an earlier one would put guesses in place of what a later save knows. */
export const runOf = (version: unknown, run: unknown): unknown => (isWhole(version, 18) ? run : fromSeventeenth(isWhole(version, 15) ? run : fromFourteenth(isWhole(version, 14) ? run : fromThirteenth(isWhole(version, 12) ? run : fromEleventh(fromNinth(isWhole(version, 9) ? run : fromEighth(isWhole(version, 8) ? run : fromSeventh(isWhole(version, 7) ? run : fromSixth(isWhole(version, 6) ? run : fromFifth(isWhole(version, 4) ? run : fromThird(isWhole(version, 3) ? run : fromSecond(isWhole(version, 2) ? run : fromFirst(run)))))))))))));
/** The runs of a save, by their place, or null where it does not say. Until version 4 there was one of them. */
export function runsOf(raw: Record<string, unknown>): Record<string, unknown> | null {
  if (!isWhole(raw['version'], 4)) return raw['run'] === undefined ? null : raw['run'] === null ? {} : { gisborne: runOf(raw['version'], raw['run']) };
  return isRecord(raw['runs']) ? Object.fromEntries(Object.entries(raw['runs']).map(([place, run]) => [place, runOf(raw['version'], run)])) : null;
}
/** An evening from a save, or null where it could not have gone like that: it is played over by the rules, and has to come out the same. */
function eveningOf(raw: unknown): Evening | null {
  if (!isRecord(raw) || !isWhole(raw['seed'], 0) || !Array.isArray(raw['digs'])) return null;
  let evening = newEvening(raw['seed']);
  for (const [field, mine] of (raw['digs'] as unknown[]).entries()) {
    if (!Array.isArray(mine)) return null;
    if (field > 0) { const next = goOn(evening); if (next === evening) return null; evening = next; }
    for (const one of mine as unknown[]) {
      if (!isRecord(one) || typeof one['at'] !== 'number') return null;
      const next = dig(evening, one['at']), { torn } = one;
      if (next === evening) return null;
      evening = typeof torn === 'boolean' ? lift(next, torn) : next;
      // Where nothing lay nothing tore, and what is still being lifted is no more than that.
      if (evening.digs.at(-1)?.at(-1)?.torn !== torn) return null;
    }
  }
  return evening.digs.length === raw['digs'].length ? evening : null;
}
/** What is kept of the evenings. One that cannot be trusted is dropped, and nothing else with it. */
function islandOf(raw: unknown): Island {
  if (!isRecord(raw)) return NOWHERE;
  const evenings = isWhole(raw['evenings'], 0) ? raw['evenings'] : 0;
  return { evening: eveningOf(raw['evening']), best: evenings > 0 && isWhole(raw['best'], 0, ISLAND.fields * ISLAND.truffles) ? raw['best'] : 0, evenings };
}
/** Takes from a save whatever can be trusted. A run that cannot is dropped, and nothing else is lost with it. */
export function parseProfile(text: string | null): { readonly profile: Profile; /** False for a save from a later game, which is left alone. */ readonly writable: boolean } {
  const fresh = newProfile();
  let raw: unknown;
  try { raw = JSON.parse(text ?? 'null'); } catch { return { profile: fresh, writable: true }; }
  if (!isRecord(raw)) return { profile: fresh, writable: true };
  if (isWhole(raw['version'], VERSION + 1)) return { profile: fresh, writable: false };
  const total: Feats = { bestKg: amount(raw['bestKg']), wins: amount(raw['wins']) }, runs = runsOf(raw) ?? {}, feats = isRecord(raw['feats']) ? raw['feats'] : !isWhole(raw['version'], 4) && total.bestKg + total.wins > 0 ? { gisborne: total } : {};
  /** What each place has of its own, where there is something. */
  const each = <T>(read: (place: PlaceId) => T | null): Partial<Record<PlaceId, T>> => Object.fromEntries(PLACE_IDS.map((place) => [place, read(place)] as const).filter(([, one]) => one !== null));
  const settings = isRecord(raw['settings']) ? raw['settings'] : {}, carry = isRecord(raw['carry']) ? raw['carry'] : {}, set = (key: keyof Settings): boolean => (typeof settings[key] === 'boolean' ? settings[key] : fresh.settings[key]);
  const photos = isRecord(raw['photos']) ? raw['photos'] : {}, stars = isRecord(raw['stars']) ? raw['stars'] : {}, profile: Profile = {
    version: VERSION, settings: { sound: set('sound'), music: set('music'), voices: set('voices'), patient: set('patient'), large: set('large'), calm: set('calm') },
    place: PLACE_IDS.find((place) => place === raw['place']) ?? fresh.place,
    runs: each((place) => { const run = runs[place]; return isRecord(run) && run['place'] === place && isRun(run) ? (run as unknown as GameState) : null; }),
    feats: each((place) => { const one = feats[place]; return isRecord(one) ? { bestKg: amount(one['bestKg']), wins: amount(one['wins']) } : null; }),
    // The best winter of older runs is known, and so is that star. In which year they won, and with how many blocks, nobody wrote down.
    stars: each((place) => { const held = words(stars[place]), one = feats[place], won = STARS.filter((star) => held.includes(star) || (star === 'full' && isRecord(one) && amount(one['bestKg']) >= PLACES[place].stars.full)); return won.length === 0 ? null : won; }),
    photos: { ...Object.fromEntries(KINDS.map((kind) => [kind, photos[kind]] as const).filter(([, photo]) => isPhoto(photo))), ...(isFarPhoto(photos[PUFFIN]) ? { [PUFFIN]: photos[PUFFIN] as FarPhoto } : {}) },
    pages: words(raw['pages']), unread: words(raw['unread']),
    note: typeof raw['note'] === 'string' ? raw['note'].slice(0, 400) : '', orchards: amount(raw['orchards']), ...total, painted: raw['painted'] === true,
    carry: { cash: Math.min(12_000, amount(carry['cash'])), reputation: Math.min(2, amount(carry['reputation'])), mudge: carry['mudge'] === true, ...(isCompanion(carry['who']) ? { who: carry['who'] } : {}), ...(typeof carry['called'] === 'string' ? { called: nameFor(isCompanion(carry['who']) ? carry['who'] : 'mudge', carry['called']) } : {}) },
    daily: isDaily(raw['daily']) ? raw['daily'] : null, island: islandOf(raw['island']), news: words(raw['news']),
  };
  // A run under way may still show what it has won.
  return { writable: true, profile: Object.values(profile.runs).reduce((all, run) => withPhotos(withStars(all, run), run), profile) };
}
/** What goes along to the next orchard: a tenth of the money, some of the good name, and the companion. */
export const carryFrom = ({ cash, reputation, dog }: GameState): Carry => ({ cash: Math.min(12_000, Math.round(Math.max(0, cash) / 1000) * 100), reputation: Math.min(2, Math.floor(reputation / 4)), mudge: dog !== null, ...(dog === null ? {} : { who: dog.name, called: dog.called }) });
