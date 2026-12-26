/** The orchard on its slab of earth. It reads the state and never changes it. */
import { Container, Graphics, GraphicsContext, Sprite, Text } from 'pixi.js';
import { seasonOf, type Season } from '@game/content';
import { ageOf } from '@game/ground';
import type { Block, GameState } from '@game/state';
import type { Art } from './art';
import { BACK_TO_FRONT, fitOf, goesUnder, HALF, placeOf, rootsOf, type Point, type Room } from './layout';

/** What the player is doing with it. */
export interface Look {
  readonly below: boolean;
  /** The blocks that can be tapped now, or null when all can. */
  readonly open: readonly number[] | null;
  readonly marked: readonly number[];
  readonly chosen: number | null;
  /** The block that the keys are on. */
  readonly focused: number | null;
  /** How the bare rings and the flies are shown: not at all, over the trees, or plainly, with the trees faded. */
  readonly clues: 'off' | 'seen' | 'plain';
  /** Whether the season's weather is being shown. */
  readonly evening: boolean;
}
export interface Spot extends Point { readonly up: number; readonly under: boolean }
export const PLAIN: Look = { below: false, open: null, marked: [], chosen: null, focused: null, clues: 'off', evening: false };
const INK = 0x231b18, PAPER = 0xf4eedd, OCHRE = 0xe0a030, LEAF = 0x4f7a3a;

/** The outline of all the blocks together, a little wider than they are. */
const CORNERS = [[0, 1], [3, 2], [19, -1], [16, -2]].flatMap(([id = 0, side = 0]) => { const { x, y } = placeOf(id); return Math.abs(side) === 1 ? [x, y - side * HALF.h * 1.16] : [x + (side / 2) * HALF.w * 1.16, y]; });

interface Plot { readonly at: Container; readonly tile: Sprite; readonly ring: Sprite; readonly tree: Sprite; readonly roots: Sprite; readonly rival: Sprite; readonly words: Text; readonly bare: Graphics; readonly mark: Graphics; readonly flies: Container; shown: string }
/** Moves a block's flies to where they are at a time. */
const swarm = (flies: Container, time: number): void => { flies.children.forEach((fly, i) => { const a = time * (1.6 + i * 0.23) + i * 2.4; fly.position.set(Math.sin(a) * (10 + i * 2.5), Math.cos(a * 1.7) * 6 - i * 3); }); };
interface Puff { readonly dot: Graphics; x: number; y: number; up: number; left: number }

/** How big its trees are drawn: whips, bushes, young trees and full ones. */
export function sizeOf(block: Block, season: number): number {
  const age = ageOf(block, season) + (season % 4) / 4;
  return age < 1.2 ? 0 : age < 3.4 ? 1 : age < 6.2 ? 2 : 3;
}
export function tileOf(block: Block, season: number): string | null {
  if (block.tree !== null) return !block.tended && ageOf(block, season) >= 1 && season % 4 !== 0 && season % 4 !== 3 ? 'tile-weedy' : 'tile-planted';
  return block.doses > 0 ? `tile-lime${Math.min(3, block.doses)}` : null;
}

export class Orchard {
  readonly view = new Container();
  readonly #art: Art;
  readonly #sky: Sprite; readonly #oldSky: Sprite;
  readonly #world = new Container();
  readonly #land: Sprite; readonly #fence: readonly [Sprite, Sprite]; readonly #pipes: Sprite; readonly #gate: Sprite;
  readonly #plots: Plot[] = [];
  readonly #weather = new Graphics();
  readonly #puffs: Puff[] = [];
  readonly #puffLayer = new Container();
  readonly #shade = new Graphics();
  #season: Season | null = null;
  #room: Room = { w: 390, h: 844, top: 0, bottom: 0, near: false };
  /** Where the land lies on the last picture. It gets a new place before it is drawn there. */
  #drawn = { x: 0, y: 0, scale: 1 };
  #time = 0;
  still = false;

  constructor(art: Art) {
    this.#art = art;
    this.#sky = new Sprite(); this.#oldSky = new Sprite(); this.#oldSky.alpha = 0;
    this.#land = new Sprite(); this.#fence = [art.sprite('fence-back'), art.sprite('fence-front')]; this.#pipes = art.sprite('irrigation'); this.#gate = art.sprite('gate-old');
    this.#world.addChild(this.#land, this.#shade, this.#pipes, this.#fence[0]);
    this.#shade.poly(CORNERS).fill({ color: 0x3b2a22 }).stroke({ color: INK, width: 2 }); this.#shade.alpha = 0;
    // Drawn once, for all of them.
    const fly = new GraphicsContext();
    for (const side of [-1, 1]) fly.ellipse(side * 3, -2, 2.7, 1.8).fill(PAPER).stroke({ color: INK, width: 1 });
    fly.ellipse(0, 0, 1.7, 2.7).fill(INK);
    const floor = new Container(), trees = new Container(), marks = new Container();
    for (const id of BACK_TO_FRONT) {
      const at = placeOf(id), tile = new Sprite(), ring = art.sprite('brule'), roots = art.sprite('roots-0'), rival = art.sprite('roots-1'), tree = new Sprite(), bare = new Graphics(), mark = new Graphics(), flies = new Container(), top = new Container(), base = new Container();
      const words = new Text({ text: '', style: { fontFamily: 'Vollkorn', fontWeight: '900', fontSize: 34, fill: PAPER, stroke: { color: INK, width: 8, join: 'round' }, align: 'center' } });
      words.anchor.set(0.5); words.scale.set(0.5);
      base.addChild(tile, ring, roots, rival); base.position.copyFrom(at); floor.addChild(base);
      for (let i = 0; i < 5; i += 1) flies.addChild(new Graphics(fly));
      swarm(flies, 0);
      tree.position.copyFrom(at); trees.addChild(tree);
      top.addChild(bare, mark, flies, words); top.position.copyFrom(at); marks.addChild(top);
      this.#plots[id] = { at: top, tile, ring, tree, roots, rival, words, bare, mark, flies, shown: '' };
    }
    this.#gate.scale.set(0.62 / 3); this.#gate.position.set(-24, 166);
    this.#world.addChild(floor, trees, this.#fence[1], this.#gate, this.#puffLayer, marks);
    this.view.addChild(this.#sky, this.#oldSky, this.#world, this.#weather);
    // Not only the ticker draws: a canvas of another size is drawn at once.
    this.#world.onRender = () => { this.#drawn = { x: this.#world.x, y: this.#world.y, scale: this.#world.scale.x }; };
  }

  fit(room: Room): void {
    this.#room = room;
    const { x, y, scale } = fitOf(room);
    this.#world.scale.set(scale); this.#world.position.set(x, y);
    this.#fitSky();
  }
  #fitSky(): void {
    const { w, h, top } = this.#room;
    for (const sky of [this.#sky, this.#oldSky]) { if (sky.texture.width < 2) continue; const scale = Math.max(w / sky.texture.width, (h * 1.04) / sky.texture.height); sky.scale.set(scale); sky.position.set((w - sky.texture.width * scale) / 2, Math.min(0, top * 0.4 - 90)); if (sky.y + sky.texture.height * scale < h) sky.scale.set((h - sky.y) / sky.texture.height); }
  }
  /** From the screen to the picture of the land, as it is drawn: a finger goes by what it sees. */
  toLand({ x, y }: Point): Point { const { x: left, y: top, scale } = this.#drawn; return { x: (x - left) / scale, y: (y - top) / scale }; }

  /** And back: the middle of a block on the screen, how far it is from there to its top corner, and whether its label goes under it. */
  spotOf(id: number): Spot { const { scale, position } = this.#world, { h, top, bottom } = this.#room, at = placeOf(id), y = position.y + at.y * scale.y, up = HALF.h * scale.y; return { x: position.x + at.x * scale.x, y, up, under: goesUnder(y - up - top, h - bottom - y - up) }; }

  draw(state: GameState, look: Look, seconds: number): void {
    this.#time += this.still ? 0 : seconds;
    const season = seasonOf(state.season);
    if (season !== this.#season) {
      if (this.#season !== null) { this.#oldSky.texture = this.#sky.texture; this.#oldSky.alpha = 1; }
      this.#season = season; this.#sky.texture = this.#art.texture(`sky-${season}`); this.#art.dress(this.#land, `land-${season}`); this.#fitSky();
    }
    this.#oldSky.alpha = Math.max(0, this.#oldSky.alpha - seconds * 1.6);
    for (const fence of this.#fence) { fence.visible = state.fence; fence.alpha = look.below ? 0.35 : 1; }
    this.#pipes.visible = state.irrigation; this.#pipes.alpha = look.below ? 0.5 : 1;
    this.#art.dress(this.#gate, state.firstTruffle === null ? 'gate-old' : 'gate-new'); this.#gate.scale.set(0.62 / 3);
    this.#ground(look.below);
    for (const block of state.blocks) this.#plot(state, block, look);
    this.#fly(seconds);
    this.#rain(state, look);
  }
  /** Dr Pip lifts the grass off, and paints what she knows. */
  #ground(below: boolean): void {
    this.#shade.alpha += ((below ? 0.94 : 0) - this.#shade.alpha) * 0.18;
    this.#shade.visible = this.#shade.alpha > 0.02;
  }
  #plot(state: GameState, block: Block, look: Look): void {
    const plot = this.#plots[block.id];
    if (plot === undefined) return;
    const { below } = look, { known } = block, tile = tileOf(block, state.season), size = sizeOf(block, state.season), tree = block.tree === null ? null : `${block.tree}-${size}-${seasonOf(state.season)}`, open = look.open === null || look.open.includes(block.id), marked = look.marked.includes(block.id), chosen = look.chosen === block.id, focused = look.focused === block.id;
    const mid = known.roots === null ? 0 : (known.roots.lo + known.roots.hi) / 2, bad = known.rival !== null && known.rival.hi > 0;
    const shown = [below, tile, tree, block.brule, block.flies, open, marked, chosen, focused, look.clues, look.open === null, mid, bad, known.ph?.value].join();
    if (shown !== plot.shown) {
      plot.shown = shown;
      plot.tile.visible = !below && tile !== null; if (tile !== null) this.#art.dress(plot.tile, tile);
      plot.ring.visible = !below && block.brule && size > 0;
      plot.tree.visible = tree !== null; if (tree !== null) this.#art.dress(plot.tree, tree);
      plot.tree.alpha = below ? 0.09 : look.clues === 'plain' ? 0.22 : look.open !== null && !marked ? 0.72 : 1;
      plot.roots.visible = below && known.roots !== null; const roots = rootsOf(mid); this.#art.dress(plot.roots, roots.name); plot.roots.tint = roots.tint;
      plot.rival.visible = below && bad; plot.rival.tint = 0xe58a78; plot.rival.scale.set(-0.17, 0.17); plot.rival.alpha = 0.85;
      const ph = known.ph === null ? '' : known.ph.value.toFixed(1); plot.words.visible = below; plot.words.text = ph === '' && known.roots === null ? '?' : ph; plot.words.alpha = ph === '' && known.roots === null ? 0.5 : 1; plot.words.tint = known.ph === null ? 0xffffff : known.ph.value < 7 ? 0xff9d86 : known.ph.value < 7.5 ? 0xffd58a : known.ph.value <= 8.3 ? 0xcdf0a4 : 0xffd58a;
      plot.flies.visible = block.flies && !below && look.clues !== 'off'; plot.flies.y = look.clues === 'plain' ? -4 : -14; plot.flies.scale.set(look.clues === 'plain' ? 1.3 : 1);
      this.#bare(plot.bare, !below && block.brule ? look.clues : 'off');
      this.#mark(plot.mark, { below, open: look.open !== null && open, marked, chosen, focused, empty: block.tree === null && tile === null });
    }
    if (this.still) return;
    // Leaves are never quite still.
    if (plot.tree.visible) plot.tree.skew.x = Math.sin(this.#time * 1.1 + block.id * 0.9) * 0.012;
    if (plot.flies.visible) swarm(plot.flies, this.#time);
  }
  /** The ring where no grass grows. Over full trees only its near side shows, as it would on the ground. */
  #bare(bare: Graphics, clues: Look['clues']): void {
    bare.clear();
    if (clues === 'off') return;
    const w = HALF.w * 0.7, h = HALF.h * 0.7, plain = clues === 'plain';
    for (const [color, width] of [[INK, plain ? 7 : 5.4], [0xf0c886, plain ? 4.2 : 3]] as const) {
      if (plain) bare.ellipse(0, 0, w, h); else { const from = 0.08 * Math.PI; bare.moveTo(Math.cos(from) * w, Math.sin(from) * h); for (let i = 1; i <= 16; i += 1) { const a = from + (i / 16) * 0.84 * Math.PI; bare.lineTo(Math.cos(a) * w, Math.sin(a) * h); } }
      bare.stroke({ color, width, cap: 'round', join: 'round' });
    }
  }
  #mark(mark: Graphics, { below, open, marked, chosen, focused, empty }: { readonly below: boolean; readonly open: boolean; readonly marked: boolean; readonly chosen: boolean; readonly focused: boolean; readonly empty: boolean }): void {
    const w = HALF.w - 2.5, h = HALF.h - 1.6, shape = [0, -h, w, 0, 0, h, -w, 0];
    mark.clear();
    if (marked) {
      mark.poly(shape).fill({ color: OCHRE, alpha: 0.55 }).stroke({ color: INK, width: 3 }).poly(shape).stroke({ color: 0xffe2a0, width: 1.4 });
      mark.circle(0, 0, 10).fill(PAPER).stroke({ color: INK, width: 2 }).moveTo(-4.5, 0.5).lineTo(-1, 4).lineTo(5, -4).stroke({ color: LEAF, width: 3 });
    } else if (open) mark.poly(shape).fill({ color: PAPER, alpha: 0.3 }).stroke({ color: INK, width: 3.4 }).poly(shape).stroke({ color: PAPER, width: 1.8 });
    else if (chosen) mark.poly(shape).fill({ color: OCHRE, alpha: 0.4 }).stroke({ color: INK, width: 5 }).poly(shape).stroke({ color: 0xffe2a0, width: 2.6 });
    else if (below) mark.poly(shape).stroke({ color: 0x8a6a50, width: 1.2, alpha: 0.8 });
    else if (empty) mark.poly(shape).stroke({ color: INK, width: 1.2, alpha: 0.4 });
    if (focused) { const round = shape.map((one) => one * 1.12); mark.poly(round).stroke({ color: INK, width: 7 }).poly(round).stroke({ color: PAPER, width: 3.4 }); }
  }

  /** A little dust where work was done. */
  puff(ids: readonly number[], color: number): void {
    if (this.still) return;
    for (const id of ids) for (let i = 0; i < 5; i += 1) {
      const at = placeOf(id), dot = new Graphics().circle(0, 0, 3 + Math.random() * 4).fill(color).stroke({ color: INK, width: 1, alpha: 0.5 }), x = at.x + (Math.random() - 0.5) * 50, y = at.y + (Math.random() - 0.5) * 26;
      dot.position.set(x, y); this.#puffLayer.addChild(dot); this.#puffs.push({ dot, x, y, up: 18 + Math.random() * 22, left: 0.7 + Math.random() * 0.5 });
    }
  }
  #fly(seconds: number): void {
    for (const puff of [...this.#puffs]) { puff.left -= seconds; puff.y -= puff.up * seconds; puff.dot.position.set(puff.x, puff.y); puff.dot.alpha = Math.max(0, puff.left); if (puff.left <= 0) { puff.dot.destroy(); this.#puffs.splice(this.#puffs.indexOf(puff), 1); } }
  }
  /** Rain, frost and heat are cut into the picture as lines. */
  #rain(state: GameState, look: Look): void {
    const { w, h } = this.#room, { sky } = state, winter = seasonOf(state.season) === 'winter', shown = look.evening || winter;
    this.#weather.clear();
    if (!shown || (sky !== 'wet' && sky !== 'storm' && sky !== 'frost')) return;
    const n = sky === 'storm' ? 90 : 46, lean = sky === 'storm' ? 14 : 5, snow = sky === 'frost';
    for (let i = 0; i < n; i += 1) {
      const speed = snow ? 26 + (i % 5) * 7 : 520 + (i % 7) * 60, y = (((i * 137.5) % h) + this.#time * speed) % (h + 40) - 20, x = ((i * 89.3) % (w + 60)) - 30 + (snow ? Math.sin(this.#time + i) * 8 : (y / h) * -lean * 3);
      if (snow) this.#weather.circle(x, y, 1.6 + (i % 3) * 0.6).fill({ color: 0xffffff, alpha: 0.9 }); else this.#weather.moveTo(x, y).lineTo(x - lean, y + 20).stroke({ color: i % 3 ? 0xf4eedd : 0x3c5563, width: 1.6, alpha: 0.6 });
    }
  }
}
