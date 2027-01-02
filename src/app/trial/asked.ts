/** What the address asks of a test game: `?test=bay&year=5&season=winter&money=500000`. */
import { PLACE_IDS, PLACES, SEASONS, type PlaceId } from '@game/content';
import { AWAY, type Stop } from '@game/island';
import { PLACE_WORDS } from '../../story/places';
import { TRIAL } from '../../story/trial';
import { filled } from '../words';

export interface Asked {
  /** Where a new game begins at once. Null for the title with everything open. */ readonly stop: Stop | null;
  /** The season to come to by the rules, counted from the first, or null for a new orchard. */ readonly season: number | null;
  readonly cash: number | null;
  /** What could not be understood, in words. */ readonly wrong: readonly string[];
}
/** The most that a test game is given. */
export const MOST = 10_000_000;
const ALL = 'all', plain = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');
/** The words that are told, and what else is understood: the name on the card, with or without what stands between its parts. */
const WORDS: readonly string[] = [ALL, 'gisborne', 'bay', 'canterbury', 'manjimup', 'quercy', 'island'];
const NAMES: ReadonlyMap<string, Stop> = new Map<string, Stop>([...PLACE_IDS.flatMap((place) => [[place, place], [plain(PLACE_WORDS[place].name), place]] as const), ['bay', 'plenty'], ['island', AWAY], [AWAY, AWAY]]);

const whole = (text: string, most: number): number | null => (/^\d{1,9}$/.test(text) && Number(text) <= most ? Number(text) : null);
/** As it was typed, but no longer than a line. */
const short = (text: string): string => (text.length > 24 ? `${text.slice(0, 24)}…` : text);

export function askedOf(search: string): Asked {
  const all = new URLSearchParams(search), said = (key: string): string | null => { const text = all.get(key)?.trim() ?? ''; return text === '' ? null : text; };
  const test = said('test'), year = said('year'), season = said('season'), money = said('money'), wrong: string[] = [];
  const stop = test === null ? null : NAMES.get(plain(test)) ?? null;
  if (test !== null && stop === null && plain(test) !== ALL) return { stop, season: null, cash: null, wrong: [filled(TRIAL.place, { asked: short(test) }), filled(TRIAL.words, { words: WORDS.join(', ') })] };
  if (stop === null || stop === AWAY) return { stop, season: null, cash: null, wrong: year ?? season ?? money ? [TRIAL.alone] : [] };
  const place: PlaceId = stop, last = PLACES[place].years - 1, y = year === null ? 0 : whole(year, last), s = season === null ? 0 : plain(season) === 'fall' ? 2 : SEASONS.findIndex((one) => one === plain(season)), cash = money === null ? null : whole(money, MOST);
  if (year !== null && y === null) wrong.push(filled(TRIAL.year, { place: PLACE_WORDS[place].name, last, asked: short(year) }));
  if (season !== null && s < 0) wrong.push(filled(TRIAL.season, { asked: short(season) }));
  if (money !== null && cash === null) wrong.push(filled(TRIAL.money, { most: MOST.toLocaleString('en'), asked: short(money) }));
  const at = (y ?? 0) * 4 + Math.max(0, s);
  return { stop, season: at === 0 ? null : at, cash, wrong };
}
