/** Test games, for whoever opens the game with `?test` in its address. All of it is one piece that nobody else fetches. */
import { AWAY, type Stop } from '@game/island';
import type { ProfileStore } from '@progress/profile';
import type { Game } from '../Game';
import { offline } from '../offline';
import { askedOf } from './asked';
import { laid, runFor, stored, TRIAL_KEY, trialStore } from './laid';
import { strip } from './strip';

const freshSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

/** Goes there as soon as the title is up and has the pictures, once. Whoever has turned to another card by then stays there. */
function goTo(game: Game, stop: Stop, isNew: boolean): void {
  let turned = false;
  const quiet = game.watch(() => {
    if (game.screen === 'loading' || game.screen === 'failed') return;
    if (game.screen !== 'title') { quiet(); return; }
    if (stop === AWAY) {
      if (!turned) { turned = true; game.turnTo(stop); return; }
      if (game.card !== stop) { quiet(); return; }
      if (game.canSetOut) { quiet(); void game.openEvening(); }
      return;
    }
    if (game.card !== stop) { quiet(); return; }
    if (game.arrival !== 'here') return;
    quiet(); game.letter = isNew; game.goOn();
  });
}

/** Lays out the test game that is asked for and starts it. `start` is how the page starts any game. */
export function open(search: string, start: (store: ProfileStore, key: string) => Game): void {
  const asked = askedOf(search), { run, wrong } = runFor(asked, freshSeed);
  // Read and written with nothing in between, as another window may be playing a test game too.
  const profile = laid(trialStore.read(), asked.stop, run), store = profile === null ? trialStore : stored(JSON.stringify(profile));
  // From here on the address asks for no new game, so that a reload goes on with this one.
  history.replaceState(null, '', `${location.pathname}?test`);
  strip(wrong);
  const game = start(store, TRIAL_KEY);
  // For another time without a net.
  offline.keepPlace('trial');
  // Of a save from a newer version the title says that it is one.
  if (asked.stop !== null && profile !== null) goTo(game, asked.stop, run?.season === 0);
}
