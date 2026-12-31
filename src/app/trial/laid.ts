/** The save of the test games. It lies beside the real one under a name of its own, and nothing here knows the name of that. */
import { PLACE_IDS } from '@game/content';
import { newGame } from '@game/newGame';
import { newProfile, parseProfile, withRun, type Profile, type ProfileStore } from '@progress/profile';
import { AWAY } from '@game/island';
import { PAGE_IDS } from '../../story/almanac';
import { TRIAL } from '../../story/trial';
import type { Asked } from './asked';
import { grown } from './grown';

export const TRIAL_KEY = 'trufflewick.test.1';
export const trialStore: ProfileStore = {
  read: () => { try { return localStorage.getItem(TRIAL_KEY); } catch { return null; } },
  write: (text) => { try { localStorage.setItem(TRIAL_KEY, text); return true; } catch { return false; } },
};

/** The store with that in it. Where the phone keeps nothing it is remembered for as long as the page is open, and the game still says that nothing is saved. */
export function stored(text: string): ProfileStore { let now = text; return trialStore.write(text) ? trialStore : { read: () => now, write: (next) => { now = next; return false; } }; }

/** With everything open that can be locked: a win at each place opens the next one, and the island. The hunt of a day comes with the first truffle, as the painted sign does. What has been won or seen besides, such as stars and photographs, opens nothing and stays as it is. */
export function opened(profile: Profile): Profile {
  return { ...profile, painted: true, pages: [...PAGE_IDS], unread: [], feats: Object.fromEntries(PLACE_IDS.map((place) => { const { bestKg, wins } = profile.feats[place] ?? { bestKg: 0, wins: 0 }; return [place, { bestKg, wins: Math.max(1, wins) }] as const; })) };
}

/** The save as the address wants it, and what there is to say about that. Runs at other places stay. */
export function laid(text: string | null, { stop, season, cash, wrong }: Asked, seed: () => number): { readonly profile: Profile; readonly wrong: readonly string[] } {
  const was = parseProfile(text), profile = opened(was.writable ? was.profile : newProfile());
  if (stop === null) return { profile, wrong };
  if (stop === AWAY) return { profile: { ...profile, island: { ...profile.island, evening: null } }, wrong };
  const far = season === null ? null : grown(stop, season, seed), run = far ?? newGame(seed(), undefined, stop);
  if (cash !== null) run.cash = cash;
  return { profile: withRun({ ...profile, place: stop, orchards: profile.orchards + 1 }, run), wrong: season !== null && far === null ? [...wrong, TRIAL.unmet] : wrong };
}
