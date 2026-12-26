/** What is kept between visits: the orchard that is open, the Almanac, the notebook and the settings. */
import { isRecord, isWhole } from '@game/check';
import { isCompanion } from '@game/content';
import { NOTHING, type Carry } from '@game/newGame';
import { isRun } from '@game/saved';
import type { GameState } from '@game/state';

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
/** Ledgers kept no line for borrowing before version 2, so what was borrowed then is not known. */
const withBorrowing = (run: unknown): unknown => (isRecord(run) && Array.isArray(run['years']) ? { ...run, years: run['years'].map((year: unknown) => (isRecord(year) ? { borrowed: 0, ...year } : year)) } : run);
/** Takes from a save whatever can be trusted. A run that cannot is dropped, and nothing else is lost with it. */
export function parseProfile(text: string | null): { readonly profile: Profile; /** False for a save from a later game, which is left alone. */ readonly writable: boolean } {
  const fresh = newProfile();
  let raw: unknown;
  try { raw = JSON.parse(text ?? 'null'); } catch { return { profile: fresh, writable: true }; }
  if (!isRecord(raw)) return { profile: fresh, writable: true };
  if (isWhole(raw['version'], VERSION + 1)) return { profile: fresh, writable: false };
  const run = isWhole(raw['version'], VERSION) ? raw['run'] : withBorrowing(raw['run']);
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
