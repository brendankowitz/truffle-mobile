/** Where the sun stands. A season is one day, and it passes as the labour is used up. */
import { LABOUR, seasonOf, type Season } from '@game/content';
import type { GameState } from '@game/state';

/** `x` goes from the left of the picture (0) to its right (1), and `y` from the horizon (0) up to the top of the sky (1). Below 0 it is behind the hills. */
export interface Sun { readonly x: number; readonly y: number; /** From 0 at noon to 1 when it is low. */ readonly warmth: number; /** The colour of the light, to lay over everything. */ readonly tint: number }
/** Angles in half turns: up at 0, down at 1. It has just risen when a season opens, and sinks behind the hills when no labour is left. */
const MORNING = 0.06, DUSK = 1.02;
/** How high it climbs. */
const HEIGHT: Readonly<Record<Season, number>> = { spring: 0.82, summer: 1, autumn: 0.78, winter: 0.55 };
const NOON = [255, 255, 255], GOLD = [255, 222, 172], NIGHT = [176, 184, 222];

const mix = (from: readonly number[], to: readonly number[], by: number): number => from.reduce((all, one, i) => all * 256 + Math.round(one + ((to[i] ?? one) - one) * by), 0);
const within = (value: number): number => Math.max(0, Math.min(1, value));

export function sunAt(half: number, height: number): Sun {
  const y = Math.sin(half * Math.PI) * height, warmth = within(1 - y / 0.42);
  // It rises on the right, as it does for whoever looks at it from New Zealand.
  return { x: 0.5 + 0.42 * Math.cos(half * Math.PI), y, warmth, tint: y >= 0 ? mix(NOON, GOLD, warmth) : mix(GOLD, NIGHT, within((-y - 0.08) / 0.4)) };
}

type Labour = Pick<GameState, 'season' | 'phase' | 'labour' | 'perks'>;
/** How much of the day is over, from 0 to 1. What a card gave or took for this season is in `perks` until the season ends. */
export function spentOf({ phase, labour, perks }: Labour): number {
  if (phase === 'evening' || phase === 'lifeline' || phase === 'over') return 1;
  const began = Math.max(1, LABOUR + perks.labour, labour);
  return within(1 - labour / began);
}
/** The same for the whole run. It grows by 2, a full turn, with each season. */
const halfOf = (state: Labour): number => state.season * 2 + MORNING + (DUSK - MORNING) * spentOf(state);
/** The sun of a state, where nothing glides. */
export const sunOf = (state: Labour): Sun => sunAt(halfOf(state), HEIGHT[seasonOf(state.season)]);
/** How far it goes in a second at the most, so that a night takes about two. */
const FASTEST = 0.55;

/** The sun as it is seen: it glides to where it should be, and through a night to a new season. */
export class Day {
  #half: number | null = null;
  #height = 0;
  /** Forgets where it was, so that it starts from the right place. For another orchard. */
  reset(): void { this.#half = null; }
  pass(state: Labour, seconds: number): Sun {
    const want = halfOf(state), height = HEIGHT[seasonOf(state.season)];
    if (this.#half === null) { this.#half = want; this.#height = height; return sunAt(want, height); }
    // Whole turns look alike, so years are never more than a night. It goes back only for labour given back.
    const off = (want - this.#half) % 2, ease = 1 - Math.exp(-seconds * 1.8), most = FASTEST * seconds;
    this.#half = want - off + Math.max(-most, Math.min(most, off * ease));
    this.#height += (height - this.#height) * ease;
    return sunAt(this.#half, this.#height);
  }
}
/** The day of the orchard behind the title: a night, and then one long day up to a golden evening. `share` is how much of it is over. */
const DARK = 0.06;
export const showSun = (share: number): Sun => sunAt(share < DARK ? DUSK + (share / DARK) * (2 + MORNING - DUSK) : MORNING + ((share - DARK) / (1 - DARK)) * (DUSK - MORNING), 0.9);
