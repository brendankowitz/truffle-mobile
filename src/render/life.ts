/**
 * Everything on the picture of the orchard that moves by itself: the sun, clouds, gusts, a butterfly, and the companion on its own.
 * It has a clock and chances of its own. It never touches a run, and tells nothing that the player does not see already.
 */
import { seasonOf, type Companion, type Season } from '@game/content';
import { mixSeed } from '@game/rng';
import type { GameState } from '@game/state';
import { airOf, bitsAt, butterflyAt, cloudsAt, leanAt, type Bit, type Butterfly, type Cloud } from './air';
import { Day, sunOf, type Sun } from './day';
import type { Point } from './layout';
import { OPENS, showAt, STILL, type Show } from './show';
import { IN_PLAY, ON_TITLE, sitting, Stroll, type Walker } from './stroll';

export interface Scene {
  /** The run to be seen, or null for the show behind the title. */
  readonly run: GameState | null;
  readonly title: boolean;
  /** Whether the companion may be seen: not while blocks are picked, nor while the grass is lifted. */
  readonly free: boolean;
}
export interface Moment {
  readonly sun: Sun; readonly clouds: readonly Cloud[]; readonly bits: readonly Bit[]; readonly butterfly: Butterfly | null; readonly walker: Walker | null;
  /** What grows behind the title, when there is no run. */
  readonly show: Show | null;
  /** How far a tree leans, to the right when above 0, by its place and its size. */
  readonly lean: (at: Point, size: number) => number;
}
const upright = (): number => 0;
/** The season that the first picture shows. */
export const opensIn = (run: GameState | null, still: boolean): Season => (run === null ? showAt(still ? STILL : OPENS).season.now : seasonOf(run.season));
/** The one picture of a scene where nothing may move. It has neither chance nor clock, so the same state always looks the same. */
export function stillOf({ run, free }: Scene): Moment {
  const show = run === null ? showAt(STILL) : null, who: Companion | null = run === null ? 'mudge' : (run.dog?.name ?? null);
  return { sun: run === null ? showAt(STILL).sun : sunOf(run), clouds: [], bits: [], butterfly: null, walker: who !== null && free ? sitting(who) : null, show, lean: upright };
}

export class Life {
  readonly #seed: number; readonly #day = new Day(); readonly #stroll: Stroll;
  #time = 0; #shown = OPENS; #run: number | null = null;
  /** The seed is for looks alone, and must not come from a run. Whatever it is, a whole number is made of it, or the same animal would always come first. */
  constructor(seed: number) { const whole = Math.floor(Math.abs(seed) < 1 ? Math.abs(seed) * 2 ** 31 : Math.abs(seed)); this.#seed = whole; this.#stroll = new Stroll(mixSeed(whole, 9)); }
  /** For a hunt, or any other picture in front: the companion is not found where it was. */
  away(): void { this.#stroll.leave(); }
  /** What there is to be seen after so many seconds more. A page that is hidden asks for nothing, so nothing goes on there. */
  pass(scene: Scene, seconds: number, still: boolean): Moment {
    const { run, title, free } = scene;
    if (still) { this.#stroll.leave(); this.#day.reset(); return stillOf(scene); }
    this.#time += seconds;
    if (run === null) this.#shown += seconds;
    // Another orchard has a sun of its own, and it does not run after the last one's.
    if ((run?.seed ?? null) !== this.#run) { this.#run = run?.seed ?? null; this.#day.reset(); }
    const time = this.#time, seed = this.#seed, show = run === null ? showAt(this.#shown, seed % 5) : null, season = show?.season.now ?? seasonOf(run?.season ?? 0), { gusts, carries } = airOf(season, show?.sky ?? run?.sky ?? 'fair');
    return {
      sun: run === null ? showAt(this.#shown).sun : this.#day.pass(run, seconds), clouds: cloudsAt(seed, time), bits: gusts ? bitsAt(seed, time, carries) : [], butterfly: butterflyAt(seed, time, season), show,
      walker: this.#stroll.step(show?.who ?? run?.dog?.name ?? null, free, seconds, title ? ON_TITLE : IN_PLAY),
      lean: gusts ? (at, size) => leanAt(seed, time, at, size) : upright,
    };
  }
}
