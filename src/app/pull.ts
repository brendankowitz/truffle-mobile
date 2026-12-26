/**
 * What a finger has pulled and the truffle has not followed yet. A page that was busy hears of half a second of an even
 * pull at once, and that is no jerk. So every move counts with the time it took, and is taken in at the speed the finger
 * had. Whatever is gentle on the whole is made up for as fast as is gentle.
 *
 * One move by itself counts for one tick at the most, or a finger that rests and then jerks would pass for a slow one.
 * But moves can wait while no picture comes for longer than that. A browser that hands over only the last of them leaves
 * nobody to say when in that time the finger went, so there it counts as even. This goes for the last two such times and
 * the one under way, no more: at a steady thirty pictures a second every picture ends one, and a finger at rest would pile
 * them up. A rest and a short jerk inside them, handed over as one move, still pass for an even pull.
 */
import { GENTLE } from '@game/hunt';

interface Move { way: number; ticks: number }
interface Gap { readonly from: number; readonly to: number }

export class Pull {
  /** How long a tick is, in milliseconds. */
  readonly #tick: number;
  #moves: Move[] = [];
  /** When the last picture came, and the last two times longer than a tick without one. */
  #seen = 0;
  #gaps: Gap[] = [];
  constructor(tick: number) { this.#tick = tick; }

  picture(): void { const now = performance.now(); if (now - this.#seen > this.#tick) this.#gaps = [...this.#gaps, { from: this.#seen, to: now }].slice(-2); this.#seen = now; }
  /** `way` is of the whole lift. The browser dates a move when the finger makes it. */
  add(way: number, from: number, to: number): void {
    if (way <= 0) return;
    const now = performance.now(), gaps = now - this.#seen > this.#tick ? [...this.#gaps, { from: this.#seen, to: now }] : this.#gaps;
    const held = gaps.reduce((sum, gap) => sum + Math.max(0, Math.min(to, gap.to) - Math.max(from, gap.from)), 0);
    this.#moves.push({ way, ticks: Math.min(to - from, this.#tick + held) / this.#tick });
  }
  /** How far it comes up in the next tick, when so many are to be done now. */
  take(left: number): number {
    const all = this.#moves.reduce((sum, { way }) => sum + way, 0);
    let by = all / left;
    if (by > GENTLE) {
      by = 0;
      let time = 1;
      for (const { way, ticks } of this.#moves) { const part = ticks > time ? time / ticks : 1; by += way * part; time -= ticks * part; if (time <= 0) break; }
      by = Math.max(GENTLE, by);
    }
    let rest = by;
    while (rest > 0) {
      const [move] = this.#moves;
      if (move === undefined) break;
      if (move.way > rest) { move.ticks *= 1 - rest / move.way; move.way -= rest; break; }
      rest -= move.way; this.#moves.shift();
    }
    return by;
  }
  clear(): void { this.#moves = []; }
}
