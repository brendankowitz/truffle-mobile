/** The camera: which moment it is, and what is done in it. The rules know no time and get only the two moments that count. */
import { PHOTO, type Kind } from '@game/content';
import { momentsOf, scares, type Marks, type Moment, type PUFFIN, type Shot } from '@game/photo';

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
  #since = 0;
  constructor(readonly kind: Who, readonly seed: number, still: boolean) { this.moments = momentsOf(seed); this.still = still; }
  get moment(): Moment { return this.moments[Math.min(this.at, PHOTO.moments - 1)] as Moment; }
  /** Whether it has gone, as the last moment is over. */
  get late(): boolean { return this.at >= PHOTO.moments; }
  /** Whether another moment has come. A page that hung for a while loses no more than a moment by it. */
  tick(seconds: number): boolean {
    if (this.still || this.taken !== null || this.late) return false;
    this.#since += Math.min(seconds, 0.25);
    if (this.#since < STAYS) return false;
    this.wait();
    return true;
  }
  wait(): void { if (this.late) return; this.at += 1; this.#since = 0; }
  /** Stops the moments, or lets them run from the one that is here. */
  hold(still: boolean): void { this.still = still; this.#since = GRACE; }
  /** The moment that a tap was meant for. One that somebody asked for is not mistaken for the one before. */
  get meant(): number { return !this.still && this.#since < GRACE && this.at > 0 ? this.at - 1 : this.at; }
  /** Whether it is still there after a step nearer. A late thumb is no excuse to scare it: where the moment before would, the one that is seen counts. */
  step(): boolean { if (this.nearer !== null) return true; this.nearer = scares(this.seed, this.meant) ? this.at : this.meant; return !scares(this.seed, this.nearer); }
  /** Not before the step nearer, or the picture would be from where nobody stood. */
  shoot(): Shot { return { nearer: this.nearer, at: Math.max(this.meant, this.nearer ?? 0) }; }
}
