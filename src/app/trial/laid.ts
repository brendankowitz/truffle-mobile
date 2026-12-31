/** The save of the test games. It lies beside the real one under a name of its own, and nothing here knows the name of that. */
import { PLACE_IDS } from '@game/content';
import { AWAY, type Stop } from '@game/island';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { parseProfile, withRun, type Profile, type ProfileStore } from '@progress/profile';
import { PAGE_IDS } from '../../story/almanac';
import { TRIAL } from '../../story/trial';
import type { Asked } from './asked';
import { grown } from './grown';

export const TRIAL_KEY = 'trufflewick.test.1';
export const trialStore: ProfileStore = {
  read: () => { try { return localStorage.getItem(TRIAL_KEY); } catch { return null; } },
  write: (text) => { try { localStorage.setItem(TRIAL_KEY, text); return true; } catch { return false; } },
};

/** The store with that in it. Where the phone keeps nothing, it goes on giving what the game began with, as only a write that went through is another window's or the game's own. */
export function stored(text: string): ProfileStore { let held = trialStore.write(text) ? null : text; return { read: () => held ?? trialStore.read(), write: (next) => { const kept = trialStore.write(next); if (kept) held = null; return kept; } }; }

/** With everything open that can be locked: a win at each place opens the next one, and the island. The hunt of a day comes with the first truffle, as the painted sign does. What has been won or seen besides, such as stars and photographs, opens nothing and stays as it is. */
export function opened(profile: Profile): Profile {
  return { ...profile, painted: true, pages: [...PAGE_IDS], unread: [], feats: Object.fromEntries(PLACE_IDS.map((place) => { const { bestKg, wins } = profile.feats[place] ?? { bestKg: 0, wins: 0 }; return [place, { bestKg, wins: Math.max(1, wins) }] as const; })) };
}

/** The orchard that the address asks for, and what there is to say about it. It can take a moment to grow, so it is made before anybody looks at the save. */
export function runFor({ stop, season, cash, wrong }: Asked, seed: () => number): { readonly run: GameState | null; readonly wrong: readonly string[] } {
  if (stop === null || stop === AWAY) return { run: null, wrong };
  const far = season === null ? null : grown(stop, season, seed), run = far ?? newGame(seed(), undefined, stop);
  if (cash !== null) run.cash = cash;
  return { run, wrong: season !== null && far === null ? [...wrong, TRIAL.unmet] : wrong };
}
/** The save as the address wants it: runs at other places stay. Null where a newer version has written it, as that is not to be written over. */
export function laid(text: string | null, stop: Stop | null, run: GameState | null): Profile | null {
  const was = parseProfile(text), profile = opened(was.profile);
  if (!was.writable) return null;
  if (run !== null) return withRun({ ...profile, place: run.place, orchards: profile.orchards + 1 }, run);
  return stop === AWAY ? { ...profile, island: { ...profile.island, evening: null } } : profile;
}
