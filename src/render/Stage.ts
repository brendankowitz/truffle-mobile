/** The one canvas of the game, and whichever picture is on it. */
import 'pixi.js/unsafe-eval';
import { Application, loadTextures } from 'pixi.js';
import { seasonOf } from '@game/content';
import type { PlaceId, Tree, Season } from '@game/content';
import type { Hunt, Spot } from '@game/hunt';
import type { GameState } from '@game/state';
import { Art, type DogName } from './art';
import { skyOf } from './Heavens';
import { blockAt, type Frame, type Point } from './layout';
import { isWild, wildLand } from './framed';
import { opensIn } from './life';
import { Morning } from './Morning';
import { Orchard, type Look } from './Orchard';

// Plain image elements load everywhere, whatever a page's security policy says about workers and fetches.
if (loadTextures.config !== undefined) { loadTextures.config.preferWorkers = false; loadTextures.config.preferCreateImageBitmap = false; }

/** The land that the first picture needs beside the usual ones. */
const landOf = (run: GameState | null): readonly string[] => (run !== null && isWild(run) ? [wildLand(seasonOf(run.season))] : []);
export class Stage {
  readonly #app: Application; #art: Art; #orchard: Orchard;
  /** The place that was asked for last, and when the last change of places is over. */
  #to: PlaceId; #moved: Promise<void> = Promise.resolve();
  /** Settles when the pictures of a place that was left are gone. That can take as long as one of them is still on its way. */
  #gone: Promise<void> = Promise.resolve();
  #morning: Morning | null = null;
  /** Counts up whenever a morning is opened or closed, so that one whose pictures come too late is not shown. */
  #turn = 0;
  #room = { top: 0, bottom: 0, near: false }; #frame: Frame | null = null;
  #fitted: () => void = () => undefined;
  private constructor(app: Application, art: Art) {
    this.#app = app; this.#art = art; this.#to = art.place; this.#orchard = new Orchard(art, Math.floor(Math.random() * 2 ** 31)); app.stage.addChild(this.#orchard.view);
    app.renderer.on('resize', () => { this.#fit(); });
    this.#fit();
  }
  /** `run` is what lies behind the title at first, or null for the show, and `still` whether nothing may move there. */
  static async create(host: HTMLElement, progress: (done: number) => void, run: GameState | null, still: boolean, place: PlaceId): Promise<Stage> {
    const app = new Application();
    // Past 2 the eye gains nothing and the phone gets hot.
    await app.init({ resizeTo: host, background: 0xe9dfc4, antialias: true, autoDensity: true, preference: 'webgl', resolution: Math.min(2, window.devicePixelRatio) });
    let art: Art;
    try { await document.fonts.load('900 20px Vollkorn'); art = await Art.load(progress, skyOf(opensIn(run, still)), place, landOf(run)); } catch (error) { app.destroy(); throw error; }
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
    this.#moved = move.catch(() => undefined).then(() => this.#gone).catch(() => undefined);
    return move;
  }
  async #move(place: PlaceId, run: GameState | null): Promise<void> {
    if (place !== this.#to || place === this.#art.place) return;
    const old = this.#art, art = await Art.load(() => undefined, skyOf(opensIn(run, this.#orchard.still)), place, landOf(run), () => this.#art);
    if (place !== this.#to) { this.#gone = art.close(() => this.#art); return; }
    const { still, view } = this.#orchard;
    this.#art = art; this.#orchard = new Orchard(art, Math.floor(Math.random() * 2 ** 31)); this.#orchard.still = still;
    this.#app.stage.addChildAt(this.#orchard.view, 0); view.destroy({ children: true }); this.#fit();
    this.#gone = old.close(() => this.#art);
  }
  set still(still: boolean) { this.#orchard.still = still; if (this.#morning !== null) this.#morning.still = still; }

  /** The panels say how much of the screen they cover, and whether the blocks are there to be tapped. */
  room(top: number, bottom: number, near: boolean): void { if (top === this.#room.top && bottom === this.#room.bottom && near === this.#room.near) return; this.#room = { top, bottom, near }; this.#fit(); }
  #fit(): void { const { width, height } = this.#app.screen, { top, bottom } = this.#room; this.#orchard.fit({ w: width, h: height, ...this.#room, frame: this.#frame }); this.#morning?.fit(width, height, top, bottom); this.#fitted(); }
  /** The opening on the page that the land shows through, or null where it has the page to itself. */
  frame(frame: Frame | null): void { const was = this.#frame; if (frame === was || (frame !== null && was !== null && frame.x === was.x && frame.y === was.y && frame.w === was.w && frame.h === was.h)) return; this.#frame = frame; this.#fit(); }
  picture(): HTMLCanvasElement | null { return this.#orchard.picture(this.#app.renderer); }
  /** The picture has another size or place now. */
  onFit(fitted: () => void): void { this.#fitted = fitted; }

  drawOrchard(state: GameState, look: Look, seconds: number): Season { return this.#orchard.draw(state, look, seconds); }
  puff(ids: readonly number[], color: number): void { this.#orchard.puff(ids, color); }
  blockAt(point: Point): number | null { return blockAt(this.#orchard.toLand(point)); }

  spotOf(id: number): ReturnType<Orchard['spotOf']> { return this.#orchard.spotOf(id); }

  async openHunt(hunt: Hunt, tree: Tree, who: DogName, still: boolean): Promise<void> {
    this.closeHunt();
    const turn = this.#turn;
    this.#orchard.away();
    await this.#art.hunt(who);
    if (turn !== this.#turn) return;
    this.#morning = new Morning(this.#art, hunt, tree, who); this.#morning.still = still; this.#app.stage.addChild(this.#morning.view); this.#orchard.view.visible = false; this.#fit(); this.rest(false);
  }
  closeHunt(): void { this.#turn += 1; this.#morning?.view.destroy({ children: true }); this.#morning = null; this.#orchard.home(); this.#orchard.view.visible = true; this.rest(false); }
  /** Lets go of the pictures of a hunt, which `closeHunt` keeps for the next one. Not while one is being opened or is on. */
  freeHunt(): void { this.#art.home(); }
  drawHunt(hunt: Hunt, lead: Spot | null, seconds: number): void { this.#morning?.draw(hunt, lead, seconds); }
  toField(point: Point): Spot | null { return this.#morning?.toField(point) ?? null; }
}
