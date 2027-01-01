/** The one canvas of the game, and whichever picture is on it. */
import 'pixi.js/unsafe-eval';
import { Application, loadTextures } from 'pixi.js';
import { seasonOf } from '@game/content';
import type { PlaceId, Tree, Season } from '@game/content';
import type { Hunt, Spot } from '@game/hunt';
import type { GameState } from '@game/state';
import { Art, type DogName } from './art';
import { skyOf } from './Heavens';
import { besideAt, blockAt, type Frame, type Lair, type Perch, type Point } from './layout';
import { landOf } from './framed';
import { opensIn } from './life';
import type { Island, Sight } from './Island';
import { Morning } from './Morning';
import { Orchard, type Look } from './Orchard';
import type { Surface } from './rain';

// Plain image elements load everywhere, whatever a page's security policy says about workers and fetches.
if (loadTextures.config !== undefined) { loadTextures.config.preferWorkers = false; loadTextures.config.preferCreateImageBitmap = false; }

/** The land that the first picture needs beside the usual ones. */
const firstLand = (run: GameState | null): readonly string[] => { const own = run === null ? null : landOf(run, seasonOf(run.season)); return own === null ? [] : [own]; };
/** Gives a place's pictures back. Nobody waits for this, as one that is still on its way may hang. */
const leave = (art: Art): void => { art.close().catch((error: unknown) => { console.error(error); }); };
/** What `load` brings, or a failure once no picture has come for `patience`. What comes after that is given back. */
function unlessStuck(load: (progress: (done: number) => void) => Promise<Art>, progress: (done: number) => void, patience: number): Promise<Art> {
  return new Promise((yes, no) => {
    let stuck = false, clock: ReturnType<typeof setTimeout> | undefined;
    const wait = (): void => { clearTimeout(clock); clock = setTimeout(() => { stuck = true; no(new Error('No picture has come for too long')); }, patience); };
    wait();
    load((done) => { if (!stuck) { wait(); progress(done); } }).finally(() => { clearTimeout(clock); }).then((art) => { if (stuck) leave(art); else yes(art); }, no);
  });
}
export class Stage {
  readonly #app: Application; #art: Art; #orchard: Orchard;
  /** The place that was asked for last, and when the last change of places is over. */
  #to: PlaceId; #moved: Promise<void> = Promise.resolve();
  #morning: Morning | null = null; #evening: Island | null = null;
  /** Counts up whenever a morning or the island is opened or closed, so that one whose pictures come too late is not shown. */
  #turn = 0;
  #room = { top: 0, bottom: 0, near: false, spare: 0 }; #frame: Frame | null = null;
  #fitted: () => void = () => undefined;
  private constructor(app: Application, art: Art) {
    this.#app = app; this.#art = art; this.#to = art.place; this.#orchard = new Orchard(art, Math.floor(Math.random() * 2 ** 31)); app.stage.addChild(this.#orchard.view);
    app.renderer.on('resize', () => { this.#fit(); });
    this.#fit();
  }
  /** `run` is what lies behind the title at first, or null for the show, and `still` whether nothing may move there. With a `patience`, in milliseconds, it fails when the pictures stand still for so long. */
  static async create(host: HTMLElement, progress: (done: number) => void, run: GameState | null, still: boolean, place: PlaceId, patience?: number): Promise<Stage> {
    const app = new Application();
    // Past 2 the eye gains nothing and the phone gets hot.
    await app.init({ resizeTo: host, background: 0xe9dfc4, antialias: true, autoDensity: true, preference: 'webgl', resolution: Math.min(2, window.devicePixelRatio) });
    const load = (tell: (done: number) => void): Promise<Art> => Art.load(tell, skyOf(opensIn(run, still)), place, firstLand(run));
    let art: Art;
    try { await document.fonts.load('900 20px Vollkorn'); art = await (patience === undefined ? load(progress) : unlessStuck(load, progress, patience)); } catch (error) { app.destroy(); throw error; }
    app.canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(app.canvas);
    return new Stage(app, art);
  }
  onFrame(frame: (seconds: number) => void): void { this.#app.ticker.add(({ elapsedMS }) => { frame(Math.min(0.25, elapsedMS / 1000)); }); }
  onGraphics(change: (lost: boolean) => void): void {
    this.#app.canvas.addEventListener('webglcontextlost', () => { change(true); });
    this.#app.canvas.addEventListener('webglcontextrestored', () => { change(false); });
  }
  /** Thirty pictures a second are plenty for trees, and spare the battery. A hunt gets them all. */
  rest(hidden: boolean): void { const { ticker } = this.#app; ticker.maxFPS = this.#morning === null ? 32 : 0; if (hidden) ticker.stop(); else ticker.start(); }
  get place(): PlaceId { return this.#art.place; }
  /**
   * Shows another place, and frees the pictures of the one before. That one stays until the new one is all here, so that there is never
   * a gap: both together take less than a hunt does. Back to the place that is on it goes at once, however long the other pictures take. Those
   * are given back when they do come, or shown if that place is asked for again by then. Fails when the pictures cannot be had.
   */
  go(place: PlaceId, run: GameState | null): Promise<void> {
    this.#to = place;
    if (place === this.#art.place) return Promise.resolve();
    const move = this.#moved.then(() => this.#move(place, run));
    this.#moved = move.catch(() => undefined);
    return move;
  }
  async #move(place: PlaceId, run: GameState | null): Promise<void> {
    if (place !== this.#to || place === this.#art.place) return;
    const old = this.#art, art = await Art.load(() => undefined, skyOf(opensIn(run, this.#orchard.still)), place, firstLand(run));
    if (place !== this.#to) { leave(art); return; }
    const { still, surfaces, view } = this.#orchard;
    this.#art = art; this.#orchard = new Orchard(art, Math.floor(Math.random() * 2 ** 31)); this.#orchard.still = still; this.#orchard.surfaces = surfaces;
    this.#orchard.view.visible = view.visible; this.#app.stage.addChildAt(this.#orchard.view, 0); view.destroy({ children: true }); this.#fit();
    leave(old);
  }
  set still(still: boolean) { this.#orchard.still = still; if (this.#morning !== null) this.#morning.still = still; if (this.#evening !== null) this.#evening.still = still; }

  /** The panels say how much of the screen they cover, and whether the blocks are there to be tapped. */
  room(top: number, bottom: number, near: boolean, spare = 0): void { if (top === this.#room.top && bottom === this.#room.bottom && near === this.#room.near && spare === this.#room.spare) return; this.#room = { top, bottom, near, spare }; this.#fit(); }
  #fit(): void { const { width, height } = this.#app.screen, { top, bottom } = this.#room; this.#orchard.fit({ w: width, h: height, ...this.#room, frame: this.#frame }); this.#evening?.fit({ w: width, h: height, ...this.#room }); this.#morning?.fit(width, height, top, bottom); this.#fitted(); }
  /** The opening on the page that the land shows through, or null where it has the page to itself. */
  frame(frame: Frame | null): void { const was = this.#frame; if (frame === was || (frame !== null && was !== null && frame.x === was.x && frame.y === was.y && frame.w === was.w && frame.h === was.h)) return; this.#frame = frame; this.#fit(); }
  /** What of the page the rain can hit. */
  surfaces(surfaces: readonly Surface[]): void { this.#orchard.surfaces = surfaces; }
  picture(): HTMLCanvasElement | null { return this.#orchard.picture(this.#app.renderer); }
  /** The picture has another size or place now. */
  onFit(fitted: () => void): void { this.#fitted = fitted; }

  drawOrchard(state: GameState, look: Look, seconds: number): Season { return this.#orchard.draw(state, look, seconds); }
  puff(ids: readonly number[], color: number): void { this.#orchard.puff(ids, color); }
  blockAt(point: Point): number | null { return blockAt((this.#evening ?? this.#orchard).toLand(point)); }

  /** The stand, which is 0, or one of the places beside the orchard, where they are there. */
  besideAt(point: Point, places: boolean): number | null { return besideAt(this.#orchard.toLand(point), places ? undefined : 1); }
  spotOf(id: number): ReturnType<Orchard['spotOf']> { return (this.#evening ?? this.#orchard).spotOf(id); }
  perch(): Perch | null { return this.#orchard.perch(); }
  lair(): Lair | null { return this.#orchard.lair(); }
  /** Whether a finger can get at the farm stand on the land. */
  get standFree(): boolean { return this.#orchard.standFree; }

  async openHunt(hunt: Hunt, tree: Tree, who: DogName, still: boolean): Promise<void> {
    this.closeHunt();
    const turn = this.#turn;
    this.#orchard.away();
    await this.#art.hunt(who);
    if (turn !== this.#turn) return;
    this.#morning = new Morning(this.#art, hunt, tree, who); this.#morning.still = still; this.#app.stage.addChild(this.#morning.view); this.#orchard.view.visible = false; this.#fit(); this.rest(false);
  }
  /** The evening on the island. `who` lies down there, so the companion is not at the orchard meanwhile. The code that draws it is handed in by the page, which has it already: only pictures can be missing here. */
  async openEvening(place: Pick<typeof Island, 'load'>, who: DogName, still: boolean): Promise<void> {
    this.closeHunt();
    const turn = this.#turn;
    this.#orchard.away();
    const island = await place.load(who);
    if (turn !== this.#turn) { await island.close(); return; }
    this.#evening = island; island.still = still; this.#app.stage.addChild(island.view); this.#orchard.view.visible = false; this.#fit();
  }
  drawEvening(sight: Sight, seconds: number): void { this.#evening?.draw(sight, seconds); }
  /** Back to the orchard, from a hunt or from the island. */
  closeHunt(): void { this.#turn += 1; this.#morning?.view.destroy({ children: true }); this.#morning = null; this.#evening?.close().catch((error: unknown) => { console.error(error); }); this.#evening = null; this.#orchard.home(); this.#orchard.view.visible = true; this.rest(false); }
  /** Lets go of the pictures of a hunt, which `closeHunt` keeps for the next one. Not while one is being opened or is on. */
  freeHunt(): void { this.#art.home(); }
  drawHunt(hunt: Hunt, lead: Spot | null, seconds: number): void { this.#morning?.draw(hunt, lead, seconds); }
  toField(point: Point): Spot | null { return this.#morning?.toField(point) ?? null; }
}
