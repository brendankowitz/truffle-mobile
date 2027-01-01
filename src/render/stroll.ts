/**
 * The companion out for a walk by itself. Where it goes and where it sits comes from a seed alone. No function here is given the orchard,
 * so there is nothing that it could give away. It walks along the lanes and round the outside, never over the middle of a block, and through the fence only at its gate.
 */
import { ACROSS, ALONG, type Companion, type PlaceId } from '@game/content';
import { createRng, type Rng } from '@game/rng';
import { BACK_TO_FRONT, FENCE, HALF, placeOf, type Point } from './layout';

/** A place on the ground, in blocks from the middle: `a` along the rows that go down to the right, `b` along those that go up to the right. */
interface Ground { readonly a: number; readonly b: number }
const onPicture = ({ a, b }: Ground): Point => ({ x: (a + b) * HALF.w, y: (a - b) * HALF.h });
/** Where it walks outside the fence: behind it, and in front in the middle between the rails and the end of the grass. */
const STRIP = { a: -(ACROSS / 2 + 0.38), b: -(ALONG / 2 + 0.41) };
/** By the end wall of the shed, which looks onto the orchard, where it comes from. Where the shed is longer, that is further down the lane. */
const DOOR: Ground = { a: -1.75, b: 1.5 }, DOORS: Readonly<Partial<Record<PlaceId, Ground>>> = { manjimup: { a: -1.5, b: DOOR.b } };
/** The gate in the fence in front, at the end of the lane in the middle. Its leaf opens outwards and to the right, so whoever comes out goes to the left. */
const GATE: Ground = { a: 0, b: FENCE.front.b };
/** How near the companion is when the gate opens for it, and how far when it shuts again. The leaf swings past it with room to spare. */
const NEAR = 0.75;
/** On the strip behind the fence, before the tank. Full trees hide most of it there. */
const SEAT: Ground = { a: STRIP.a, b: -1.5 };
/** Before the fence in front, clear of the gate, where nothing ever stands between it and whoever looks. */
const IN_SIGHT: Ground = { a: -1, b: STRIP.b };

/** What it is drawn between: behind the fence at the back, among the trees, between the two posts of the gate, or before the fence in front. */
export type Layer = 'back' | 'trees' | 'gate' | 'front';
export interface Walker extends Point {
  readonly who: Companion;
  /** Its row and its column on the sheet: 16 headings, clockwise from the right, seen from above; trotting in 0 to 5 and sitting in 6 and 7. */
  readonly row: number; readonly column: number;
  readonly alpha: number; readonly layer: Layer;
  /** How many trees, from the back, are drawn before it. */
  readonly over: number;
  /** Whether the gate stands open for it. */
  readonly gate: boolean;
}
const HEADINGS = 16, TROT = 6, SIT = 6;
/** Blocks in one round of the legs, measured on the sheets as they are drawn here. Another figure, and the feet would slide. */
const STRIDE: Readonly<Record<Companion, number>> = { mudge: 0.29, dachshund: 0.15, cavalier: 0.24, beagle: 0.28, piglet: 0.22 };
/** Rounds in a second. Short legs go round more often, and still do not get as far. */
const ROUNDS: Readonly<Record<Companion, number>> = { mudge: 2.2, dachshund: 3.2, cavalier: 2.4, beagle: 2.3, piglet: 2.6 };
/** Towards whoever looks at the picture, as an angle on the ground. */
const TO_US = Math.PI / 2;

function drawn(who: Companion, at: Ground, heading: number, column: number, alpha: number): Walker {
  const { x, y } = onPicture(at), row = ((Math.round((heading / (2 * Math.PI)) * HEADINGS) % HEADINGS) + HEADINGS) % HEADINGS;
  return { who, x, y, row, column, alpha, layer: at.b <= -ALONG / 2 && at.a > -0.3 && at.a < 0.35 ? 'gate' : at.b < FENCE.front.b || at.a > FENCE.front.a ? 'front' : at.a < FENCE.back.a || at.b > FENCE.back.b ? 'back' : 'trees', over: BACK_TO_FRONT.filter((id) => placeOf(id).y <= y).length, gate: Math.hypot(at.a - GATE.a, at.b - GATE.b) < NEAR };
}
/** Where it sits when nothing on the picture may move. */
export const sitting = (who: Companion): Walker => drawn(who, IN_SIGHT, TO_US, SIT, 1);

interface Leg { readonly to: Ground; /** Seconds that it sits there. */ readonly rest: number }
/** Down the lanes to the gate, out to a place in front, now and then on round the corner to the strip behind, and home the same way. It never rests among the trees: in a hunt, sitting there means that it has found something. */
function routeOf(rng: Rng, door: Ground): readonly Leg[] {
  const rest = (): number => 3 + rng.next() * 4, go = (a: number, b: number, sits = 0): Leg => ({ to: { a, b }, rest: sits });
  /** Between the shed and the lane in the middle, by one of the lanes across. */
  const lanes = (): readonly Leg[] => { const b = 1.5 - Math.floor(rng.next() * 4); return [go(-1, door.b), go(-1, b), go(GATE.a, b)]; };
  const outside = go(GATE.a, STRIP.b), corner = go(STRIP.a, STRIP.b), front = go(-0.9 - rng.next() * 0.8, STRIP.b, rest());
  const behind = rng.next() < 0.4 ? [corner, go(SEAT.a, SEAT.b, rest()), corner] : [];
  return [...lanes(), outside, front, ...behind, outside, ...[...lanes()].reverse(), go(door.a, door.b)];
}

/** How long it stays away, in seconds: at first, and between two walks. */
export interface Habit { readonly first: number; readonly least: number; readonly more: number }
export const IN_PLAY: Habit = { first: 9, least: 45, more: 50 }, ON_TITLE: Habit = { first: 4, least: 36, more: 28 };

export class Stroll {
  readonly #rng: Rng;
  #habit: Habit | null = null;
  #who: Companion | null = null;
  #wait = 0;
  #legs: readonly Leg[] = []; #leg = 0;
  readonly #door: Ground; #at: Ground; #heading = 0; #walked = 0; #sat = 0; #alpha = 0;
  /** The place says where its shed ends, and nothing else. */
  constructor(seed: number, place: PlaceId = 'gisborne') { this.#rng = createRng(seed); this.#door = DOORS[place] ?? DOOR; this.#at = this.#door; }

  /** Goes home at once, without being seen to. */
  leave(): void { this.#legs = []; this.#alpha = 0; this.#wait = this.#rest(); }
  #rest(): number { const { least, more } = this.#habit ?? IN_PLAY; return least + this.#rng.next() * more; }
  /** Who is there, whether it may be seen now, and how it is there. It is gone within a quarter of a second when it may not. */
  step(who: Companion | null, may: boolean, seconds: number, habit: Habit = IN_PLAY): Walker | null {
    if (this.#habit !== habit) { this.#habit = habit; if (this.#legs.length === 0) this.#wait = habit.first; }
    const out = this.#legs.length > 0;
    if (!may || who !== this.#who) {
      this.#alpha -= seconds * 4;
      if (out && this.#who !== null && this.#alpha > 0) return this.#seen(this.#who);
      if (out) this.leave();
      // Somebody new shows itself soon.
      if (who !== this.#who) { this.#who = who; this.#wait = habit.first; }
      return null;
    }
    if (who === null) return null;
    if (!out) {
      this.#wait -= seconds;
      if (this.#wait > 0) return null;
      this.#legs = routeOf(this.#rng, this.#door); this.#leg = 0; this.#at = this.#door; this.#heading = TO_US; this.#walked = 0; this.#sat = 0; this.#alpha = 0;
    }
    this.#move(who, seconds);
    if (this.#leg >= this.#legs.length) { this.leave(); return null; }
    return this.#seen(who);
  }
  #move(who: Companion, seconds: number): void {
    const leg = this.#legs[this.#leg];
    if (leg === undefined) return;
    const { to, rest } = leg, last = this.#leg === this.#legs.length - 1, da = to.a - this.#at.a, db = to.b - this.#at.b, far = Math.sqrt(da * da + db * db);
    // It comes out of the shade of the shed, and goes back into it.
    this.#alpha = last ? Math.min(this.#alpha, far / 0.27) : Math.min(1, this.#alpha + seconds * 2.5);
    if (far < 0.004) {
      if (this.#sat >= rest) { this.#leg += 1; this.#sat = 0; return; }
      this.#sat += seconds;
      // It looks at us, then to one side and to the other.
      this.#turn(TO_US + (this.#sat < 1.6 ? 0 : 0.8 * Math.sign(Math.sin(this.#sat * 1.5))), seconds);
      return;
    }
    // It slows down for a place to sit, and for nothing else.
    const step = Math.min(far, STRIDE[who] * ROUNDS[who] * (rest > 0 ? Math.min(1, 0.3 + far * 2) : 1) * seconds);
    this.#at = { a: this.#at.a + (da / far) * step, b: this.#at.b + (db / far) * step };
    if (step === far) this.#at = to;
    this.#walked += step / STRIDE[who];
    // Seen along the diagonal of a block: right is as much of `a` as of `b`, and down is `a` without `b`.
    this.#turn(Math.atan2(da - db, da + db), seconds);
  }
  #turn(want: number, seconds: number): void { const off = Math.atan2(Math.sin(want - this.#heading), Math.cos(want - this.#heading)); this.#heading += off * Math.min(1, seconds * 8); }
  #seen(who: Companion): Walker {
    // Sitting down, it wags twice in a while.
    const sits = this.#sat > 0, column = sits ? SIT + (this.#sat % 2.4 < 0.8 ? Math.floor(this.#sat / 0.2) % 2 : 0) : Math.floor((this.#walked % 1) * TROT);
    return drawn(who, this.#at, this.#heading, column, Math.max(0, Math.min(1, this.#alpha)));
  }
}
