/**
 * What a finger has pulled and the truffle has not followed yet. A page that was busy hears of half a second of an even
 * pull at once, and that is no jerk. So every move counts with the time it took, and is taken in at the speed the finger
 * had. Whatever is gentle on the whole is made up for as fast as is gentle.
 *
 * One move by itself counts for one tick at the most, or a finger that rests and then jerks would pass for a slow one.
 * But where no picture came for longer than that, no moves got through either. A browser that hands over only the last of
 * them leaves nobody to say when in that time the finger went, so there it counts as even.
 */
import { GENTLE } from '@game/hunt';

interface Move { way: number; ticks: number }

export class Pull {
  /** How long a tick is, in milliseconds. */
  readonly #tick: number;
  #moves: Move[] = [];
  /** When the last picture came, and the last time that took longer than a tick. */
  #seen = 0;
  #gap = { from: 0, to: 0 };
  constructor(tick: number) { this.#tick = tick; }

  picture(): void { const now = performance.now(); if (now - this.#seen > this.#tick) this.#gap = { from: this.#seen, to: now }; this.#seen = now; }
  /** `way` is of the whole lift. The browser dates a move when the finger makes it. `single` is for one that has nothing merged into it. */
  add(way: number, from: number, to: number, single: boolean): void {
    if (way <= 0) return;
    const now = performance.now(), gap = now - this.#seen > this.#tick && to > this.#seen ? { from: this.#seen, to: now } : this.#gap;
    const held = single ? 0 : Math.max(0, Math.min(to, gap.to) - Math.max(from, gap.from));
    this.#moves.push({ way, ticks: Math.max(0, Math.min(to - from, this.#tick + held)) / this.#tick });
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
