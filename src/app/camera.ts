/** The camera: which moment it is, and what is done in it. The rules know no time and get only the two moments that count. */
import { PHOTO, type Kind } from '@game/content';
import { momentsOf, scares, type Marks, type Moment, type PUFFIN, type Shot } from '@game/photo';
import type { Moving } from './moving';

/** Whoever can be photographed: the animals of the orchards, and the bird of the island. */
export type Sitter = Kind | typeof PUFFIN;
/** What the buttons under the camera ask of whoever holds it. */
export interface Lens { nearer(): void; shoot(): void; waitMoment(): void; holdMoment(still: boolean): void; leaveCamera(): void }
/** How long a moment stays when they run, and for how long after a change a tap still counts for the one before. In seconds. */
export const STAYS = 1.8, GRACE = 1 / 3;
/** What came of it. `paid` is null where nobody took a picture. */
export interface Taken { readonly shot: Shot; readonly marks: Marks | null; readonly paid: number; /** Whether there was a picture of that kind in this run before. */ readonly known: boolean; readonly why: 'taken' | 'scared' | 'late' }
export class Camera<Who extends Sitter = Sitter> {
  readonly moments: readonly Moment[];
  at = 0; nearer: number | null = null; still: boolean; taken: Taken | null = null;
  #since = 0; #from = 0; #close = 0; #moving: Moving | null;
  /** With `moving` it is seen to move for as long as the moments run. */
  constructor(readonly kind: Who, readonly seed: number, still: boolean, moving: Moving | null = null) { this.#moving = moving; this.moments = momentsOf(seed); this.still = still; }
  get moving(): Moving | null { return this.#moving; }
  get moment(): Moment { return this.moments[Math.min(this.at, PHOTO.moments - 1)] as Moment; }
  /** For whoever draws it: the moment that it came from, and the seconds since this one came and since the step nearer. */
  get clock(): { readonly from: number; readonly since: number; readonly close: number } { return { from: this.#from, since: this.#since, close: this.#close }; }
  /** Whether it has gone, as the last moment is over. */
  get late(): boolean { return this.at >= PHOTO.moments; }
  /** Whether another moment has come. A page that hung for a while loses no more than a moment by it. */
  tick(seconds: number): boolean {
    if (this.still || this.taken !== null || this.late) return false;
    const gone = Math.min(seconds, 0.25);
    this.#since += gone; if (this.nearer !== null) this.#close += gone;
    if (this.#since < STAYS) return false;
    this.wait();
    return true;
  }
  wait(): void { if (this.late) return; this.#from = this.at; this.at += 1; this.#since = 0; }
  /** Stops the moments, or lets them run from the one that is here. A step nearer that has been taken is over then. */
  hold(still: boolean): void { this.still = still; this.#since = GRACE; this.#from = this.at; if (this.nearer !== null) this.#close = STAYS; }
  /** Less movement was asked for while it is open. It stops, and where somebody lets the moments run again, they are seen in stills. A picture that is taken stays as it is. */
  quiet(): void { if (this.taken !== null) return; this.#moving = null; this.hold(true); }
  /** The moment that a tap was meant for. One that somebody asked for is not mistaken for the one before. */
  get meant(): number { return !this.still && this.#since < GRACE && this.at > 0 ? this.at - 1 : this.at; }
  /** Whether it is still there after a step nearer. A late thumb is no excuse to scare it: where the moment before would, the one that is seen counts. */
  step(): boolean { if (this.nearer !== null) return true; this.nearer = scares(this.seed, this.meant) ? this.at : this.meant; return !scares(this.seed, this.nearer); }
  /** Not before the step nearer, or the picture would be from where nobody stood. */
  shoot(): Shot { return { nearer: this.nearer, at: Math.max(this.meant, this.nearer ?? 0) }; }
}
