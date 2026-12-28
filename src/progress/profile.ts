/** What is kept between visits: the orchard that is open, the Almanac, the notebook and the settings. */
import { isRecord, isWhole } from '@game/check';
import { GROUND, isCompanion, seasonOf, STOCKS } from '@game/content';
import { APOLOGY } from '@game/events';
import { readPh, yieldOf } from '@game/ground';
import { NOTHING, type Carry } from '@game/newGame';
import { isRun } from '@game/saved';
import type { Block, GameState } from '@game/state';

export interface Settings { readonly sound: boolean; /** The recorded ones, which are only heard with the sound on. */ readonly music: boolean; readonly voices: boolean; /** The dog waits as long as it takes. */ readonly patient: boolean; readonly large: boolean; readonly calm: boolean }
// A release drops a run that it cannot read, and leaves a save with a higher number than its own alone. So the number goes up when a run holds something new: 2 for the other companions, 3 for a winter that goes block by block.
const VERSION = 3;
export interface Profile {
  readonly version: typeof VERSION;
  readonly settings: Settings;
  readonly run: GameState | null;
  /** Pages of the Almanac, and those that nobody has looked at yet. */
  readonly pages: readonly string[]; readonly unread: readonly string[];
  /** The player's own line under Mags's. */
  readonly note: string;
  readonly orchards: number; readonly bestKg: number; readonly wins: number;
  readonly carry: Carry;
}
export interface ProfileStore { read(): string | null; /** Whether it is stored now. */ write(text: string): boolean }
export const KEY = 'trufflewick.profile.1';
export const browserStore: ProfileStore = {
  read: () => { try { return localStorage.getItem(KEY); } catch { return null; } },
  // A full or forbidden store must not stop the game.
  write: (text) => { try { localStorage.setItem(KEY, text); return true; } catch { return false; } },
};
export const newProfile = (): Profile => ({ version: VERSION, settings: { sound: true, music: true, voices: true, patient: false, large: false, calm: false }, run: null, pages: [], unread: [], note: '', orchards: 0, bestKg: 0, wins: 0, carry: NOTHING });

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
/** A run as this version plays it, from a save of any version so far. Each version that lacks something has a step of its own here, and they are taken in turn: an earlier one would put guesses in place of what a later save knows. */
export const runOf = (version: unknown, run: unknown): unknown => (isWhole(version, 3) ? run : fromSecond(isWhole(version, 2) ? run : fromFirst(run)));
/** Takes from a save whatever can be trusted. A run that cannot is dropped, and nothing else is lost with it. */
export function parseProfile(text: string | null): { readonly profile: Profile; /** False for a save from a later game, which is left alone. */ readonly writable: boolean } {
  const fresh = newProfile();
  let raw: unknown;
  try { raw = JSON.parse(text ?? 'null'); } catch { return { profile: fresh, writable: true }; }
  if (!isRecord(raw)) return { profile: fresh, writable: true };
  if (isWhole(raw['version'], VERSION + 1)) return { profile: fresh, writable: false };
  const run = runOf(raw['version'], raw['run']);
  const settings = isRecord(raw['settings']) ? raw['settings'] : {}, carry = isRecord(raw['carry']) ? raw['carry'] : {}, set = (key: keyof Settings): boolean => (typeof settings[key] === 'boolean' ? settings[key] : fresh.settings[key]);
  return {
    writable: true,
    profile: {
      version: VERSION, settings: { sound: set('sound'), music: set('music'), voices: set('voices'), patient: set('patient'), large: set('large'), calm: set('calm') }, run: isRun(run) ? (run as GameState) : null, pages: words(raw['pages']), unread: words(raw['unread']),
      note: typeof raw['note'] === 'string' ? raw['note'].slice(0, 400) : '', orchards: amount(raw['orchards']), bestKg: amount(raw['bestKg']), wins: amount(raw['wins']),
      carry: { cash: Math.min(12_000, amount(carry['cash'])), reputation: Math.min(2, amount(carry['reputation'])), mudge: carry['mudge'] === true, ...(isCompanion(carry['who']) ? { who: carry['who'] } : {}) },
    },
  };
}
/** What goes along to the next orchard: a tenth of the money, some of the good name, and the companion. */
export const carryFrom = ({ cash, reputation, dog }: GameState): Carry => ({ cash: Math.min(12_000, Math.round(Math.max(0, cash) / 1000) * 100), reputation: Math.min(2, Math.floor(reputation / 4)), mudge: dog !== null, ...(dog === null ? {} : { who: dog.name }) });
