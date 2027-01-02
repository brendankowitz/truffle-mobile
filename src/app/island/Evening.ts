/** An evening on the island as it is played: what is on the screen, whose turn it is, and what is put away. The rules are in `src/game/island.ts`, and what is drawn or said comes from `seen`. */
import { gradeOf, raise, type Lift } from '@game/hunt';
import { answerOf, basketsOf, canDig, dig, fieldOf, goOn, isDone, ISLAND, lift, newEvening, putAway, seen, spokenOf, type Buried, type Evening as Played, type Hole, type Island, type Seen } from '@game/island';
import { marksOf, PUFFIN, takenAway, type Shot } from '@game/photo';
import { mixSeed } from '@game/rng';
import type { FarPhoto } from '@game/state';
import { Island as Picture } from '@render/Island';
import type { Stage } from '@render/Stage';
import type { DogName } from '@render/art';
import type { CueName } from '../audio/cues';
import { Camera, type Lens, type Taken } from '../camera';
import { Pull } from '../pull';
import { fetchMoving, movingOf } from '../moving';
import { fetchWild } from '../wild';

/** What the game lends it. */
export interface Lent {
  readonly stage: Stage; readonly who: DogName; readonly name: string;
  readonly calm: () => boolean; /** Whether the moments in the camera wait for whoever holds it. */ readonly patient: () => boolean; readonly changed: () => void; readonly sound: (cue: CueName) => void; readonly seed: () => number;
  /** What is kept of the island. Where nothing can be saved, the page says so itself, as it does over an orchard. */
  readonly kept: () => Island; readonly keep: (island: Island) => void;
  /** The best picture of the puffin so far, and one that has just been taken. */
  readonly best: () => FarPhoto | undefined; readonly photo: (photo: FarPhoto) => void;
  readonly leave: () => void;
}
const TICK = 1 / 30;
/** How long Ferris looks up before his spade is there, in seconds. */
export const LOOKS_UP = 1.2;
/** And after a truffle of yours, as he then has something to say that wants to be read. */
export const SAYS = 2.6;

export class Evening implements Lens {
  /** The page one arrives at, a field, or how it ended. */
  step: 'arrival' | 'field' | 'end' = 'arrival';
  arrival: 'here' | 'coming' | 'missing' = 'here';
  chosen: number | null = null; focused: number | null = null;
  /** What is new on this field, or all that there is to know. */
  page: 'new' | 'all' | null = null;
  /** The truffle that comes up. */
  up: Lift | null = null;
  /** The hole that was dug last by each of the two, until the next one is dug. */
  mine: Hole | null = null; his: Hole | null = null;
  /** An evening that has been put away, to be read once more at its end. */
  over: Played | null = null;
  /** The camera while it is held, and the picture until it has been looked at. */
  camera: Camera | null = null;
  /** Whether all pictures of the puffin are here, and whether it has gone. It comes once an evening. */
  #posed = false; #gone = false;
  /** Whether the picture in the camera is better than the one there was. */
  better = false;
  readonly lent: Lent;
  #waits = 0; #owed = 0; #easing = false; #left = false;
  readonly #pull = new Pull(TICK * 1000);
  constructor(lent: Lent) { this.lent = lent; }

  get island(): Island { return this.lent.kept(); }
  get evening(): Played | null { return this.over ?? this.island.evening; }
  /** Whether Ferris is about to dig. He has done so already in what is kept, so nothing can be had by leaving now. */
  get waiting(): boolean { return this.#waits > 0; }
  get seen(): Seen | null { const { evening } = this; return evening === null ? null : seen(evening, fieldOf(evening), this.waiting); }
  /** The baskets as far as they have been shown. */
  get baskets(): { readonly you: number; readonly ferris: number } {
    const { evening } = this; if (evening === null) return { you: 0, ferris: 0 };
    const all = basketsOf(evening), last = this.waiting ? seen(evening).holes.at(-1) : undefined;
    return { you: all.you, ferris: all.ferris - Number(last?.by === 'ferris' && last.truffle) };
  }
  #keep(evening: Played | null): void { this.lent.keep({ ...this.island, evening }); }

  /** Walks in, to a new evening or to the one that was left. */
  async lookAround(): Promise<void> {
    if (this.arrival === 'coming') return;
    this.arrival = 'coming'; this.lent.changed();
    try { await this.lent.stage.openEvening(Picture, this.lent.who, this.lent.calm()); }
    catch (error) { console.error(error); if (!this.#left) { this.lent.stage.closeHunt(); this.arrival = 'missing'; this.lent.changed(); } return; }
    if (this.#left) return;
    this.arrival = 'here'; this.over = null; this.#gone = false; this.#pose();
    if (this.island.evening === null) this.#keep(newEvening(this.lent.seed()));
    this.step = 'field'; this.#begin(); this.lent.sound('season'); this.lent.changed();
  }
  /** Takes up a field where it stands. */
  #begin(): void {
    this.chosen = null; this.mine = null; this.his = null; this.#waits = 0; this.#letGo();
    const now = this.seen; this.up = now?.lifting == null ? null : { up: 0, nicks: 0, calm: 0 }; this.page = now?.holes.length === 0 ? 'new' : null;
  }
  tap(at: number | null): void {
    if (this.step !== 'field' || this.page !== null || this.up !== null) return;
    if (this.waiting) { this.skip(); return; }
    if (this.seen?.over !== false) return;
    this.chosen = at === this.chosen ? null : at; if (at !== null) this.lent.sound('tap'); this.lent.changed();
  }
  focus(at: number | null): void { if (at === this.focused) return; this.focused = at; this.lent.changed(); }
  read(page: 'all' | null): void { this.page = page; this.lent.sound('card'); this.lent.changed(); }
  get canDig(): boolean { const { evening, chosen } = this; return evening !== null && chosen !== null && !this.waiting && canDig(evening, chosen); }
  dig(): void {
    const { evening, chosen } = this;
    if (evening === null || chosen === null || !this.canDig) return;
    const next = dig(evening, chosen); this.chosen = null; this.mine = null; this.his = null; this.#keep(next); this.lent.sound('plant');
    if (seen(next).lifting === null) this.#dug(); else { this.up = { up: 0, nicks: 0, calm: 0 }; this.#letGo(); }
    this.lent.changed();
  }
  /** What the player has dug is kept, and Ferris's dig with it. He is only shown a moment later. */
  #dug(): void {
    const { evening } = this, holes = evening === null ? [] : seen(evening).holes, last = holes.at(-1);
    this.mine = holes.filter(({ by }) => by === 'you').at(-1) ?? null;
    if (last?.by === 'ferris') this.#waits = this.mine?.truffle === true ? SAYS : LOOKS_UP; else this.#shown();
  }
  #shown(): void { if (this.evening !== null && seen(this.evening).over) this.lent.sound('card'); }
  /** Ferris has dug, or nobody waits for him any longer. */
  skip(): void {
    if (!this.waiting || this.evening === null) return;
    this.#waits = 0; this.his = seen(this.evening).holes.at(-1) ?? null; this.lent.sound('plant'); this.#shown(); this.lent.changed();
  }
  /** On to the next field, or to the end of the evening. */
  goOn(): void {
    const { evening } = this;
    if (evening === null || this.waiting || !seen(evening).over || this.step !== 'field') return;
    if (isDone(evening)) { this.over = evening; this.lent.keep(putAway(this.island)); this.step = 'end'; this.#pose(); this.lent.sound('coin'); }
    else { this.#keep(goOn(evening)); this.#begin(); this.lent.sound('season'); }
    this.lent.changed();
  }
  /** Back to the gates. The evening waits as it is. */
  leave(): void { this.drop(); this.lent.leave(); }
  /** Whoever has left does not come back to it because its pictures have arrived. */
  drop(): void { this.#left = true; }

  /** Has the pictures of the puffin at hand, so that no moment in the camera is without one. Where they do not come, nobody hears of it. */
  #pose(): void { if (!this.lent.calm()) void fetchMoving(PUFFIN); if (!this.#posed) void fetchWild(PUFFIN).then(() => { this.#posed = true; if (this.step === 'end' && !this.#left) this.lent.changed(); }, () => undefined); }
  /** Whether the puffin sits there to be photographed. */
  get bird(): boolean { return this.step === 'end' && this.over !== null && this.#posed && !this.#gone; }
  aim(): void { if (!this.bird || this.over === null) return; this.#gone = true; this.camera = new Camera(PUFFIN, mixSeed(this.over.seed, 9_003), this.lent.calm() || this.lent.patient(), this.lent.calm() ? null : movingOf(PUFFIN)); this.lent.sound('pluck'); this.lent.changed(); }
  get #held(): Camera | null { return this.camera?.taken === null ? this.camera : null; }
  /** Less movement was asked for. */
  quiet(): void { this.#held?.quiet(); }
  holdMoment(still: boolean): void { this.#held?.hold(still); this.lent.sound('tap'); this.lent.changed(); }
  waitMoment(): void { const camera = this.#held; if (camera === null) return; camera.wait(); if (camera.late) this.#picture(camera, null, 'late'); else { this.lent.sound('tap'); this.lent.changed(); } }
  nearer(): void { const camera = this.#held; if (camera === null) return; if (camera.step()) { this.lent.sound('tap'); this.lent.changed(); } else this.#picture(camera, null, 'scared'); }
  shoot(): void { const camera = this.#held; if (camera !== null) this.#picture(camera, camera.shoot(), 'taken'); }
  leaveCamera(): void { this.camera = null; this.lent.sound('tap'); this.lent.changed(); }
  #picture(camera: Camera, shot: Shot | null, why: Taken['why']): void {
    const took = shot ?? { nearer: camera.nearer, at: null }, photo = takenAway(camera.seed, took), best = this.lent.best();
    this.better = photo !== null && photo.marks > (best?.marks ?? -1); camera.taken = { shot: took, marks: marksOf(camera.seed, took), paid: 0, known: best !== undefined, why };
    if (photo !== null) this.lent.photo(photo);
    this.lent.sound('pluck'); this.lent.changed();
  }

  // The lift takes these from whoever it is for, as in a hunt.
  pull(by: number, from: number, to: number): void { this.#pull.add(by, from, to); }
  dropPull(): void { this.#pull.clear(); }
  ease(): void { this.#easing = true; }
  #letGo(): void { this.#pull.clear(); this.#easing = false; this.#owed = 0; }
  /** Says whether there is still something to lift. */
  #raise(by: number): boolean {
    const { up, evening } = this; if (up === null || evening === null) return false;
    const events = raise(up, by), out = events.includes('out'); if (events.includes('nick')) this.lent.sound('tear');
    if (out) { this.up = null; this.#keep(lift(evening, gradeOf(1, up.nicks) === 'pieces')); this.lent.sound('lift'); this.#dug(); }
    if (by > 0) this.lent.changed();
    return !out;
  }
  frame(seconds: number): void {
    const { camera } = this;
    if (camera !== null) { if (camera.tick(seconds)) { if (camera.late) this.#picture(camera, null, 'late'); else this.lent.changed(); } return; }
    if (this.step !== 'field' || this.seen === null || this.evening === null) return;
    if (this.up !== null) {
      this.#pull.picture(); this.#owed = Math.min(0.2, this.#owed + seconds);
      for (let ticks = Math.floor(this.#owed / TICK); ticks > 0; ticks -= 1) { this.#owed -= TICK; if (!this.#raise(this.#easing ? 0.02 : this.#pull.take(ticks))) break; }
    } else if (this.waiting && this.page === null) { if (this.#waits > seconds) this.#waits -= seconds; else this.skip(); }
    this.draw(seconds);
  }
  /** Where everything lay, for as long as the picture shows it: once the field is over, and Ferris has been seen to dig. */
  get answer(): readonly Buried[] | null { return this.evening !== null && this.seen?.over === true ? answerOf(this.evening) : null; }
  draw(seconds: number): void {
    const now = this.seen, { evening } = this; if (now === null || evening === null) return;
    const field = fieldOf(evening), { chosen } = this;
    this.lent.stage.drawEvening({ seen: now, gust: (ISLAND.wind[field]?.length ?? 1) > 1, answer: this.answer, chosen, spoken: chosen === null ? [] : spokenOf(now, chosen, field), focused: this.focused }, seconds);
  }
}
