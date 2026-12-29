/**
 * Everything on the picture of the orchard that moves by itself: the sun, clouds, gusts, a butterfly, and the companion on its own.
 * It has a clock and chances of its own. It never touches a run, and tells nothing that the player does not see already.
 */
import { seasonOf, type Companion, type Season } from '@game/content';
import { mixSeed } from '@game/rng';
import type { GameState } from '@game/state';
import { airOf, bitsAt, butterflyAt, cloudsAt, leanAt, squallAt, stormLeanAt, windOf, type Bit, type Butterfly, type Cloud } from './air';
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
  /** Whether a storm is drawn. Only then may anything else tell of it. */
  readonly storm: boolean;
}
export interface Moment {
  readonly sun: Sun; readonly clouds: readonly Cloud[]; readonly bits: readonly Bit[]; readonly butterfly: Butterfly | null; readonly walker: Walker | null;
  /** What grows behind the title, when there is no run. */
  readonly show: Show | null;
  /** How far a tree leans, to the right when above 0, by its place and its size, now or so many seconds from now. */
  readonly lean: (at: Point, size: number, ahead?: number) => number;
  /** Which way the wind blows, and how hard a storm's gust pushed so many seconds ago, from 0 to 1. */
  readonly wind: 1 | -1; readonly squall: (ago: number) => number;
}
const upright = (): number => 0;
/** How many seconds it takes the trees to give way to a storm, or to stand up again. */
const RISES = 2;
/** The season that the first picture shows. */
export const opensIn = (run: GameState | null, still: boolean): Season => (run === null ? showAt(still ? STILL : OPENS).season.now : seasonOf(run.season));
/** The one picture of a scene where nothing may move. It has neither chance nor clock, so the same state always looks the same, but for the side that rain comes from. */
export function stillOf({ run, free }: Scene, wind: 1 | -1 = 1): Moment {
  const show = run === null ? showAt(STILL) : null, who: Companion | null = run === null ? 'mudge' : (run.dog?.name ?? null);
  return { sun: run === null ? showAt(STILL).sun : sunOf(run), clouds: [], bits: [], butterfly: null, walker: who !== null && free ? sitting(who) : null, show, lean: upright, wind, squall: upright };
}

export class Life {
  readonly #seed: number; readonly #day = new Day(); readonly #stroll: Stroll;
  #time = 0; #shown = OPENS; #run: number | null = null;
  /** How much of a storm there is in the air, from 0 to 1. */
  #storm = 0;
  /** The seed is for looks alone, and must not come from a run. Whatever it is, a whole number is made of it, or the same animal would always come first. */
  constructor(seed: number) { const whole = Math.floor(Math.abs(seed) < 1 ? Math.abs(seed) * 2 ** 31 : Math.abs(seed)); this.#seed = whole; this.#stroll = new Stroll(mixSeed(whole, 9)); }
  /** For a hunt, or any other picture in front: the companion is not found where it was. */
  away(): void { this.#stroll.leave(); }
  /** What there is to be seen after so many seconds more. A page that is hidden asks for nothing, so nothing goes on there. */
  pass(scene: Scene, seconds: number, still: boolean): Moment {
    const { run, title, free } = scene;
    if (still) { this.#stroll.leave(); this.#day.reset(); this.#storm = 0; return stillOf(scene, windOf(this.#seed)); }
    this.#time += seconds; this.#storm = scene.storm ? Math.min(1, this.#storm + seconds / RISES) : Math.max(0, this.#storm - seconds / RISES);
    if (run === null) this.#shown += seconds;
    // Another orchard has a sun of its own, and it does not run after the last one's.
    if ((run?.seed ?? null) !== this.#run) { this.#run = run?.seed ?? null; this.#day.reset(); }
    const time = this.#time, seed = this.#seed, storm = this.#storm, show = run === null ? showAt(this.#shown, seed % 5) : null, season = show?.season.now ?? seasonOf(run?.season ?? 0), { gusts, carries } = airOf(season, show?.sky ?? run?.sky ?? 'fair');
    return {
      sun: run === null ? showAt(this.#shown).sun : this.#day.pass(run, seconds), clouds: cloudsAt(seed, time), bits: gusts ? this.#bits(time, carries) : [], butterfly: butterflyAt(seed, time, season), show,
      walker: this.#stroll.step(show?.who ?? run?.dog?.name ?? null, free, seconds, title ? ON_TITLE : IN_PLAY),
      lean: (at, size, ahead = 0) => {
        const then = time + ahead, part = Math.max(0, Math.min(1, storm + ((scene.storm ? 1 : -1) * Math.max(0, ahead)) / RISES));
        return (part < 1 && gusts ? leanAt(seed, then, at, size) * (1 - part) : 0) + (part > 0 ? stormLeanAt(seed, then, at, size) * part : 0);
      },
      wind: windOf(seed), squall: scene.storm ? (ago) => squallAt(seed, time - ago) : upright,
    };
  }
  /** What the gusts of fair weather carry is gone before those of a storm bring any, and the other way round. */
  #bits(time: number, carries: Bit['kind'] | null): readonly Bit[] {
    const part = Math.abs(1 - 2 * this.#storm), bits = bitsAt(this.#seed, time, carries, this.#storm > 0.5);
    return part === 1 ? bits : bits.map((bit) => ({ ...bit, alpha: bit.alpha * part }));
  }
}
