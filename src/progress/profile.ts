/** What is kept between visits: the orchard that is open, the Almanac, the notebook and the settings. */
import { isRecord, isWhole } from '@game/check';
import { isCompanion, STOCKS } from '@game/content';
import { APOLOGY } from '@game/events';
import { readPh } from '@game/ground';
import { NOTHING, type Carry } from '@game/newGame';
import { isRun } from '@game/saved';
import type { Block, GameState } from '@game/state';

export interface Settings { readonly sound: boolean; /** The dog waits as long as it takes. */ readonly patient: boolean; readonly large: boolean; readonly calm: boolean }
// 2, because a release that knows only Mudge would drop a run with another companion, and leaves a save numbered 2 or more alone.
const VERSION = 2;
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
export const newProfile = (): Profile => ({ version: VERSION, settings: { sound: true, patient: false, large: false, calm: false }, run: null, pages: [], unread: [], note: '', orchards: 0, bestKg: 0, wins: 0, carry: NOTHING });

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
/** A run as this version plays it, from a save of any version so far. Each version above 1 that lacks something needs a step of its own here: `fromFirst` would put guesses in place of what it knows. */
export const runOf = (version: unknown, run: unknown): unknown => (isWhole(version, 2) ? run : fromFirst(run));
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
      version: VERSION, settings: { sound: set('sound'), patient: set('patient'), large: set('large'), calm: set('calm') }, run: isRun(run) ? (run as GameState) : null, pages: words(raw['pages']), unread: words(raw['unread']),
      note: typeof raw['note'] === 'string' ? raw['note'].slice(0, 400) : '', orchards: amount(raw['orchards']), bestKg: amount(raw['bestKg']), wins: amount(raw['wins']),
      carry: { cash: Math.min(12_000, amount(carry['cash'])), reputation: Math.min(2, amount(carry['reputation'])), mudge: carry['mudge'] === true, ...(isCompanion(carry['who']) ? { who: carry['who'] } : {}) },
    },
  };
}
/** What goes along to the next orchard: a tenth of the money, some of the good name, and the companion. */
export const carryFrom = ({ cash, reputation, dog }: GameState): Carry => ({ cash: Math.min(12_000, Math.round(Math.max(0, cash) / 1000) * 100), reputation: Math.min(2, Math.floor(reputation / 4)), mudge: dog !== null, ...(dog === null ? {} : { who: dog.name }) });
