/** Orchards that somebody has already worked for years. They are played there by the rules, by the people that the balance tests are done with, so nothing in them could not have come about. */
import type { PlaceId } from '@game/content';
import type { GameState } from '@game/state';
import { BAY } from '../../../tests/balance/bay';
import { CANTERBURY } from '../../../tests/balance/canterbury';
import { MANJIMUP } from '../../../tests/balance/manjimup';
import { CAREFUL, play, raises, type Habits } from '../../../tests/balance/players';
import { QUERCY } from '../../../tests/balance/quercy';

/** Each does well at its place, and has raised Mudge. */
const GROWERS: Readonly<Record<PlaceId, Habits | undefined>> = { gisborne: { ...CAREFUL, ...raises('mudge') }, plenty: BAY['withDog']?.(), canterbury: CANTERBURY['readerWithDog'], manjimup: MANJIMUP['withDog'], quercy: QUERCY['withDog'], teruel: undefined };
/** Some go broke on the way, and then another tries. */
const TRIES = 60;

/** An orchard at the beginning of the work of that season, or null where nobody came so far. */
export function grown(place: PlaceId, season: number, seed: () => number): GameState | null {
  const habits = GROWERS[place];
  if (habits === undefined) return null;
  const there = (state: GameState): boolean => state.season === season && state.phase === 'work';
  for (let i = 0; i < TRIES; i += 1) { const { state } = play(seed(), habits, there, place); if (there(state)) return state; }
  return null;
}
