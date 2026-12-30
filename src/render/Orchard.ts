/** The orchard on its slab of earth. It reads the state and never changes it. */
import { Container, Graphics, GraphicsContext, Rectangle, type Renderer, Sprite, Text, Texture } from 'pixi.js';
import { seasonOf, type Season } from '@game/content';
import { expectedPh } from '@game/ground';
import type { Block, GameState } from '@game/state';
import { isParched } from '@game/water';
import type { Art } from './art';
import { Heavens } from './Heavens';
import { coverOf, growthOf, isWild, sizeOf, tileOf, treeOf, wildLand } from './framed';
import { BACK_TO_FRONT, FENCE, fitOf, goesUnder, HALF, limeOn, perchOf, standFree, placeOf, rootsOf, type Perch, type Point, type Room } from './layout';
import { Beside } from './Beside';
import { Life, type Moment } from './life';
import { Passing } from './Passing';
import { crownOf, dropAt, KINDS, specksOf, standing, TANK, type Drop, type Fall, type Ground, type Kind, type Shower, type Stand, type Surface } from './rain';

/** What the player is doing with it. */
export interface Look {
  /** Whether only the sky and what is up there are to be seen, while a card of the title shows the land as a picture. */
  readonly away: boolean;
  /** The season of that picture, for the sky to go by. */
  readonly season: Season | null;
  readonly below: boolean;
  /** Whether the sign at the gate is painted anew. That is so at every place once a truffle has been found at any. */
  readonly painted: boolean;
  /** The blocks that can be tapped now, or null when all can. */
  readonly open: readonly number[] | null;
  readonly marked: readonly number[];
  /** The lime that is held, if any. */
  readonly lime: 'lime' | 'top' | null;
  readonly chosen: number | null;
  /** The blocks that were searched this winter, and what each gave: kilos without the unit, or nothing where that is not known. */
  readonly searched: ReadonlyMap<number, string>;
  /** The block that the keys are on. */
  readonly focused: number | null;
  /** How the bare rings and the flies are shown: not at all, over the trees, or plainly, with the trees faded. */
  readonly clues: 'off' | 'seen' | 'plain';
  /** Whether the season's weather is being shown. */
  readonly evening: boolean;
  /** Whether it is played, only looked at behind the title, or a show of an orchard that nobody has, whose years go by. */
  readonly place: 'work' | 'title' | 'show';
}
export interface Spot extends Point { readonly up: number; readonly under: boolean }
export const PLAIN: Look = { below: false, painted: false, open: null, marked: [], lime: null, chosen: null, searched: new Map(), focused: null, clues: 'off', evening: false, place: 'work', away: false, season: null };
const INK = 0x231b18, PAPER = 0xf4eedd, HAZE = 0xe8d5a8, OCHRE = 0xe0a030, LEAF = 0x4f7a3a;

/** Two drops in three are pale. */
const RAIN = [PAPER, 0x3c5563] as const, colorOf = (i: number): number => RAIN[i % 3 ? 0 : 1];

/** The outline of all the blocks together, a little wider than they are. */
const CORNERS = [[0, 1], [3, 2], [19, -1], [16, -2]].flatMap(([id = 0, side = 0]) => { const { x, y } = placeOf(id); return Math.abs(side) === 1 ? [x, y - side * HALF.h * 1.16] : [x + (side / 2) * HALF.w * 1.16, y]; });

interface Plot { readonly at: Container; readonly tile: Sprite; readonly ring: Sprite; /** Its trees, and those before them while a show turns one into the other. */ readonly stand: Container; readonly tree: Sprite; readonly gone: Sprite; readonly roots: Sprite; readonly rival: Sprite; readonly words: Text; readonly done: Container; readonly kg: Text; readonly tick: Graphics; readonly bare: Graphics; readonly mark: Graphics; readonly dust: Graphics; readonly pips: Graphics; readonly flies: Container; shown: string }
/**
 * Flies are gnats in a loose cloud: so many for every block that has any, so that nothing tells how much lies there. Each wanders its
 * own way and now and then breaks out. All of it follows from the time and the block, so a still picture is the same on every visit.
 */
const GNATS = 14, GNAT = 0x2d211b, CLOUD = { w: 17, h: 10, up: 12 } as const;
const swarm = (flies: Container, time: number, id: number): void => {
  flies.children.slice(1).forEach((fly, i) => {
    // Evenly strewn to begin with, by the golden angle, the block's own way round.
    const out = Math.sqrt((i + 0.5) / GNATS), round = i * 2.39996 + id * 1.3, t = time + id * 1.7, away = 1 + 0.6 * Math.max(0, Math.sin(t * 0.31 + i * 1.9)) ** 20;
    fly.position.set((Math.cos(round) * out * CLOUD.w + Math.sin(t * (1.6 + (i % 5) * 0.28) + i * 2.4) * 3.8) * away, (Math.sin(round) * out * CLOUD.h + Math.sin(t * (2 + (i % 4) * 0.31) + i * 1.1) * 2.6) * away);
  });
};
/** Lime as it lies on the ground in the season it was put there. Strewn by the golden angle, each block's own way round. */
const strewn = (dust: Graphics, id: number): void => {
  dust.poly([0, -HALF.h + 2, HALF.w - 3, 0, 0, HALF.h - 2, -HALF.w + 3, 0]).fill({ color: PAPER, alpha: 0.28 });
  for (let i = 0; i < 46; i += 1) {
    const out = Math.sqrt((i + 0.5) / 46), round = i * 2.39996 + id * 1.3, a = Math.cos(round) * out, b = Math.sin(round) * out, far = Math.max(1, (Math.abs(a) + Math.abs(b)) / 0.92);
    dust.ellipse((a / far) * HALF.w, (b / far) * HALF.h, 1.1 + (i % 3) * 0.6, 0.8 + (i % 3) * 0.35);
  }
  dust.fill({ color: 0xffffff, alpha: 0.9 });
};
interface Puff { readonly dot: Graphics; x: number; y: number; up: number; left: number }


/** The fence in front on either side of its gate, in two pictures, so that somebody can go between the posts: past the far one and behind the near one. It is cut where the lane in the middle comes out. */
function halves(fence: Sprite): readonly [Sprite, Sprite] {
  const { source, frame } = fence.texture, cut = fence.anchor.x * frame.width - HALF.w * -FENCE.front.b / fence.scale.x;
  const part = (from: number, to: number): Sprite => { const one = new Sprite(new Texture({ source, frame: new Rectangle(frame.x + from, frame.y, to - from, frame.height) })); one.scale.copyFrom(fence.scale); one.anchor.set((fence.anchor.x * frame.width - from) / (to - from), fence.anchor.y); return one; };
  return [part(0, cut), part(cut, frame.width)];
}

/** Where a pond lies: in the strip before the blocks on the right. */
const POND = { x: -52, y: 120 };
/** What a dry summer does to the leaves, over whatever the season has made of them. A full tree hides the ground it stands on. */
const PARCHED = 0xb98f6c;
/** Whether pipes lie between the blocks. Where water is bought, somebody laid them long ago. */
const hasPipes = ({ irrigation, water }: GameState): boolean => irrigation || water !== null;
export class Orchard {
  readonly view = new Container();
  readonly #art: Art;
  readonly #life: Life; readonly #heavens: Heavens; readonly #passing: Passing; readonly #beside: Beside;
  readonly #world = new Container();
  readonly #land = new Sprite(); readonly #oldLand = new Sprite(); readonly #fence: readonly Sprite[]; readonly #leaf: Sprite; readonly #pipes: Sprite; readonly #gate: Sprite; readonly #pond = new Sprite();
  readonly #plots: Plot[] = [];
  /** The rain before the land, and what of it falls in the distance, behind the land. */
  readonly #weather = new Graphics(); readonly #distance = new Graphics();
  /** What the rain finds, looked at anew when it changes, and once a second as the trees grow. */
  #shower: Shower | null = null; #found: readonly unknown[] = []; readonly #falls: Fall[] = [];
  #lean: Moment['lean'] = () => 0;
  /** What of the page the rain can hit. */
  surfaces: readonly Surface[] = [];
  readonly #puffs: Puff[] = [];
  readonly #puffLayer = new Container();
  readonly #shade = new Graphics();
  /** All that the light falls on. Marks and labels keep their own colours. */
  readonly #lit: readonly Container[];
  /** The picture of the land that is on, and the one before it. */
  #soil = ''; #oldSoil = '';
  #room: Room = { w: 390, h: 844, top: 0, bottom: 0, near: false };
  /** Where the land lies on the last picture. It gets a new place before it is drawn there. */
  #drawn = { x: 0, y: 0, scale: 1 };
  #time = 0;
  still = false;
  /** Whether a hunt is on, or on its way. This picture is still drawn until that one is there. */
  #hunting = false;

  /** `seed` is a chance for looks alone. */
  constructor(art: Art, seed: number) {
    this.#art = art; this.#life = new Life(seed); this.#heavens = new Heavens(art);
    this.#oldLand.alpha = 0; const back = art.sprite('fence-back'), [far, near] = halves(art.sprite('fence-front')); this.#leaf = art.sprite('fence-gate-shut'); this.#fence = [back, far, near, this.#leaf]; this.#pipes = art.sprite('irrigation'); this.#gate = art.sprite('gate-old');
    this.#shade.poly(CORNERS).fill({ color: 0x3b2a22 }).stroke({ color: INK, width: 2 }); this.#shade.alpha = 0;
    // Drawn once, for all of them.
    // A silhouette in one ink: a dot, and wings that are bumps on it. Behind the cloud a pale haze, without which dark ground would swallow it.
    const fly = new GraphicsContext().ellipse(-1.3, 0.3, 1.1, 0.75).ellipse(1.3, 0.3, 1.1, 0.75).ellipse(0, 0, 1.35, 1.85).fill(GNAT), haze = new GraphicsContext();
    for (const part of [1.4, 1.25, 1.1, 0.95, 0.8, 0.65]) haze.ellipse(0, 0, CLOUD.w * part, CLOUD.h * part).fill({ color: HAZE, alpha: 0.07 });
    const floor = new Container(), trees = new Container(), marks = new Container(), signs = new Container(), swarms = new Container(), labels = new Container();
    for (const id of BACK_TO_FRONT) {
      const at = placeOf(id), tile = new Sprite(), ring = art.sprite('brule'), roots = art.sprite('roots-0'), rival = art.sprite('roots-1'), tree = new Sprite(), gone = new Sprite(), stand = new Container(), bare = new Graphics(), mark = new Graphics(), dust = new Graphics(), pips = new Graphics(), flies = new Container(), top = new Container(), base = new Container();
      const style = { fontFamily: 'Vollkorn', fontWeight: '900', fontSize: 34, fill: PAPER, stroke: { color: INK, width: 8, join: 'round' }, align: 'center' } as const, words = new Text({ text: '', style }), kg = new Text({ text: '', style }), done = new Container(), tick = new Graphics();
      words.anchor.set(0.5); words.scale.set(0.5); words.position.copyFrom(at); kg.anchor.set(0, 0.5); kg.scale.set(0.5);
      // A drawn tick, as not every face has one.
      for (const [color, width] of [[INK, 7], [PAPER, 3.5]] as const) tick.moveTo(-6, 0).lineTo(-2, 5).lineTo(7, -6).stroke({ color, width, cap: 'round', join: 'round' });
      done.visible = false; done.position.copyFrom(at); done.addChild(tick, kg); pips.position.copyFrom(at); labels.addChild(words, pips, done); strewn(dust, id); dust.label = `dust-${id}`; pips.label = `pips-${id}`;
      base.addChild(tile, dust, ring, roots, rival); base.position.copyFrom(at); floor.addChild(base);
      flies.addChild(new Graphics(haze));
      for (let i = 0; i < GNATS; i += 1) { const one = new Graphics(fly); one.scale.set([0.62, 0.77, 0.92][i % 3] ?? 1); one.rotation = i * 2.4; flies.addChild(one); }
      swarm(flies, 0, id);
      gone.visible = false; stand.addChild(gone, tree); stand.position.copyFrom(at); trees.addChild(stand);
      top.addChild(bare); top.position.copyFrom(at); marks.addChild(top); bare.label = `bare-${id}`; mark.position.copyFrom(at); mark.label = `mark-${id}`; signs.addChild(mark);
      // Over the middle of the block, and a little up, where what lies behind is lighter.
      flies.position.set(at.x, at.y - CLOUD.up); swarms.addChild(flies);
      this.#plots[id] = { at: top, tile, ring, stand, tree, gone, roots, rival, words, done, kg, tick, bare, mark, dust, pips, flies, shown: '' };
    }
    this.#gate.scale.set(0.62 / 3); this.#gate.position.set(-24, 166);
    this.#passing = new Passing(art, trees);
    this.#beside = new Beside(art);
    const { shadows, air, front } = this.#passing;
    this.#world.addChild(this.#land, this.#oldLand, this.#shade, this.#pipes, this.#pond, this.#passing.clouds, this.#passing.back, back, floor, trees, shadows, marks, far, this.#passing.gate, near, this.#leaf, this.#beside.view, signs, this.#gate, front, air, this.#puffLayer, swarms, labels);
    this.view.addChild(this.#heavens.view, this.#distance, this.#world, this.#weather);
    this.#lit = [this.#heavens.view, this.#land, this.#oldLand, this.#pipes, this.#pond, this.#passing.clouds, this.#passing.back, ...this.#fence, floor, trees, this.#beside.view, this.#passing.gate, this.#gate, front, air];
    // Not only the ticker draws: a canvas of another size is drawn at once.
    this.#world.onRender = () => { this.#drawn = { x: this.#world.x, y: this.#world.y, scale: this.#world.scale.x }; };
  }

  fit(room: Room): void {
    this.#room = room;
    const { x, y, scale } = fitOf(room);
    this.#world.scale.set(scale); this.#world.position.set(x, y);
    this.#heavens.fit(room);
  }
  /** From the screen to the picture of the land, as it is drawn: a finger goes by what it sees. */
  toLand({ x, y }: Point): Point { const { x: left, y: top, scale } = this.#drawn; return { x: (x - left) / scale, y: (y - top) / scale }; }

  /** And back: the middle of a block on the screen, how far it is from there to its top corner, and whether its label goes under it. */
  spotOf(id: number): Spot { const { scale, position } = this.#world, { h, top, bottom } = this.#room, at = placeOf(id), y = position.y + at.y * scale.y, up = HALF.h * scale.y; return { x: position.x + at.x * scale.x, y, up, under: goesUnder(y - up - top, h - bottom - y - up) }; }

  perch(): Perch | null { return perchOf(this.#room); }
  get standFree(): boolean { return standFree(this.#room); }

  /** Returns the season that is on the picture, which behind the title need not be the one of `state`. */
  draw(state: GameState, look: Look, seconds: number): Season {
    for (const one of this.#world.children) if (one !== this.#passing.clouds) one.renderable = !look.away;
    this.#time = this.still ? 0 : this.#time + seconds;
    // It stays away from blocks that are being picked, from the bare ground, and from the rings that somebody chooses by.
    const show = look.place === 'show', scene = { run: show ? null : state, title: look.place !== 'work', free: !this.#hunting && !look.below && look.open === null && look.marked.length === 0 && look.clues !== 'plain', storm: this.#falling(state, look) === 'storm' };
    const moment = this.#life.pass(scene, seconds, this.still), own = moment.show?.season.now ?? seasonOf(state.season), season = look.season ?? own, turns = this.still ? 0 : show ? 2.4 : 0.7;
    // The land keeps its own season while another orchard's is in the sky, as it is not to be seen then.
    const { lands } = this.#art, wild = !show && isWild(state) ? wildLand(own) : null, soil = wild ?? `land-${own}`;
    // Land that is still on its way is waited for on the one before.
    if (soil !== this.#soil && (wild === null || lands.has([wild]) || this.#soil === '')) {
      if (this.#soil !== '') { this.#art.dress(this.#oldLand, this.#soil); this.#oldLand.alpha = 1; this.#oldSoil = this.#soil; }
      this.#soil = soil; this.#art.dress(this.#land, soil);
    }
    this.#oldLand.alpha = turns === 0 ? 0 : Math.max(0, this.#oldLand.alpha - seconds / turns); this.#oldLand.visible = this.#oldLand.alpha > 0;
    if (!this.#oldLand.visible && this.#oldSoil !== '') { this.#oldLand.texture = Texture.EMPTY; this.#oldSoil = ''; }
    lands.hold([...new Set([this.#soil, this.#oldSoil, wild ?? ''])].filter((name) => name.startsWith('land-old')));
    this.#heavens.draw(season, moment.sun, seconds, turns, scene.title);
    this.#art.dress(this.#leaf, moment.walker?.gate === true ? 'fence-gate-open' : 'fence-gate-shut');
    for (const fence of this.#fence) { fence.visible = state.fence; fence.alpha = look.below ? 0.35 : 1; }
    const laid = hasPipes(state); this.#pond.visible = state.water?.pond === true; if (this.#pond.visible) { this.#art.dress(this.#pond, state.water?.full === true ? 'pond-full' : 'pond-empty'); this.#pond.position.copyFrom(POND); this.#pond.alpha = look.below ? 0.5 : 1; }
    this.#pipes.visible = laid; this.#pipes.alpha = look.below ? 0.5 : 1;
    this.#art.dress(this.#gate, look.painted ? 'gate-new' : 'gate-old'); this.#gate.scale.set(0.62 / 3);
    this.#ground(look.below);
    this.#light(moment.sun.tint);
    this.#passing.draw(moment, this.#room, this.#heavens.crest, this.#hunting ? null : (moment.show?.who ?? state.dog?.name ?? null), look.below, seconds);
    this.#lean = moment.lean;
    for (const block of state.blocks) this.#plot(state, block, look, moment);
    this.#beside.draw(state, { shown: look.place === 'work', faint: look.below || look.open !== null || look.chosen !== null, still: this.still, time: this.#time });
    this.#fly(seconds);
    this.#rain(state, look, moment);
    return season;
  }
  /** The land as it is now, in the opening that it lies in, as a picture without the sky. */
  picture(renderer: Renderer): HTMLCanvasElement | null {
    const { frame } = this.#room, { x, y, scale } = fitOf(this.#room), { clouds } = this.#passing;
    if (frame === undefined || frame === null) return null;
    clouds.renderable = false;
    const still = renderer.extract.canvas({ target: this.#world, frame: new Rectangle((frame.x - x) / scale, (frame.y - y) / scale, frame.w / scale, frame.h / scale), resolution: scale * renderer.resolution });
    clouds.renderable = true;
    return still instanceof HTMLCanvasElement ? still : null;
  }
  /** For a hunt: the companion is out there, so it is not here, nor are its pictures, until `home`. */
  away(): void { this.#hunting = true; this.#life.away(); this.#passing.away(); }
  home(): void { this.#hunting = false; }
  /** Dr Pip lifts the grass off, and paints what she knows. */
  #ground(below: boolean): void {
    const want = below ? 0.94 : 0;
    this.#shade.alpha = this.still ? want : this.#shade.alpha + (want - this.#shade.alpha) * 0.18;
    this.#shade.visible = this.#shade.alpha > 0.02;
  }
  /** In the evening the land is golden, and at night it is blue. What Dr Pip painted keeps its colours. */
  #light(tint: number): void { const by = Math.min(1, this.#shade.alpha), [r = 255, g = 255, b = 255] = [16, 8, 0].map((bits) => { const one = (tint >> bits) & 255; return Math.round(one + (255 - one) * by); }), light = (r << 16) | (g << 8) | b; for (const one of this.#lit) one.tint = light; }
  /** How far a tree leans, now or so many seconds from now. Leaves are never quite still, and a gust bends the whole tree. */
  #bent(id: number, size: number, ahead = 0): number { return this.#lean(placeOf(id), size, ahead) - Math.sin((this.#time + ahead) * 1.1 + id * 0.9) * 0.012; }
  #plot(state: GameState, block: Block, look: Look, { show }: Moment): void {
    const plot = this.#plots[block.id];
    if (plot === undefined) return;
    const { below } = look, { known } = block, change = show?.trees[block.id], tile = change === undefined ? coverOf(state, block) ?? tileOf(block, state.season) : 'tile-planted', size = show?.size ?? sizeOf(block, state.season), tree = change === undefined ? treeOf(block, state.season) : change.now, growth = change === undefined ? growthOf(block, state.season) : 1, open = look.open === null || look.open.includes(block.id), marked = look.marked.includes(block.id), chosen = look.chosen === block.id, focused = look.focused === block.id, done = below ? undefined : look.searched.get(block.id), searched = done !== undefined;
    const parched = change === undefined && isParched(state, block);
    const mid = known.roots === null ? 0 : (known.roots.lo + known.roots.hi) / 2, bad = known.rival !== null && known.rival.hi > 0, acid = expectedPh(block, state.season), ph = acid === null ? '' : `${(known.ph?.added ?? 0) > 0 ? '~' : ''}${acid.toFixed(1)}`;
    const lime = look.lime === null ? { of: 0, left: 0 } : limeOn(block, look.lime, state.season);
    const shown = [below, tile, tree, growth, block.brule, block.flies, open, marked, chosen, searched, done, focused, look.clues, look.open === null, lime.of, lime.left, block.limed, mid, bad, ph, change?.was, parched].join();
    if (shown !== plot.shown) {
      plot.shown = shown;
      plot.tile.visible = !below && tile !== null; if (tile !== null) this.#art.dress(plot.tile, tile);
      plot.dust.visible = !below && change === undefined && block.limed;
      this.#pips(plot, lime);
      plot.ring.visible = !below && block.brule && size > 0;
      // About the point that it stands on, so that its foot and its shadow stay where they are.
      plot.stand.scale.set(growth);
      plot.tree.visible = tree !== null; if (tree !== null) this.#art.dress(plot.tree, tree);
      plot.tree.tint = parched ? PARCHED : 0xffffff;
      plot.gone.visible = change !== undefined && change.was !== null; if (change !== undefined && change.was !== null) this.#art.dress(plot.gone, change.was);
      plot.stand.alpha = below ? 0.09 : look.clues === 'plain' ? 0.22 : look.open !== null && !marked ? 0.72 : 1;
      plot.roots.visible = below && known.roots !== null; const roots = rootsOf(mid); this.#art.dress(plot.roots, roots.name); plot.roots.tint = roots.tint;
      plot.rival.visible = below && bad; plot.rival.tint = 0xe58a78; plot.rival.scale.set(-0.17, 0.17); plot.rival.alpha = 0.85;
      plot.words.visible = below; plot.words.text = ph === '' && known.roots === null ? '?' : ph; plot.words.alpha = !open || (below && ph === '' && known.roots === null) ? 0.5 : 1; plot.words.tint = acid === null ? 0xffffff : acid < 7 ? 0xff9d86 : acid < 7.5 ? 0xffd58a : acid <= 8.3 ? 0xcdf0a4 : 0xffd58a;
      this.#done(plot, done);
      plot.flies.visible = block.flies && !below && !searched && look.clues !== 'off';
      this.#bare(plot.bare, !below && !searched && block.brule ? look.clues : 'off');
      this.#mark(plot.mark, { below, open: look.open !== null && open, shut: !open, marked, chosen, searched, focused, empty: block.tree === null && tile === null });
    }
    // One of the two is always whole, so that nothing shows through. A run's own trees are always whole, whatever a show was at when it ended.
    plot.gone.alpha = change === undefined ? 1 : Math.min(1, 2 - 2 * change.turn); plot.tree.alpha = change === undefined ? 1 : Math.min(1, 2 * change.turn);
    if (tree !== null || change !== undefined) plot.stand.skew.x = this.still ? 0 : -this.#bent(block.id, size);
    if (plot.flies.visible) swarm(plot.flies, this.#time, block.id);
  }
  /** The tick and the kilos in one short line, so that neighbours stand side by side. */
  #done({ done, tick, kg }: Plot, gave: string | undefined): void {
    done.visible = gave !== undefined;
    if (gave === undefined) return;
    kg.text = gave;
    const wide = gave === '' ? 0 : kg.width, left = -(14 + (wide > 0 ? 4 + wide : 0)) / 2;
    tick.x = left + 7; kg.x = left + 18;
  }
  /** The dressings of the lime that is held: a full pip for each that can still be had, and a hollow one for each that cannot, being used or too late in the year. */
  #pips({ pips, words, at }: Plot, { of, left }: ReturnType<typeof limeOn>): void {
    pips.clear(); words.y = at.y - (of > 0 ? 5 : 0);
    for (let i = 0; i < of; i += 1) {
      const x = (i - (of - 1) / 2) * 11;
      if (i < left) pips.circle(x, 13, 4).fill(PAPER).stroke({ color: INK, width: 1.8 }); else pips.circle(x, 13, 4.8).fill(INK).circle(x, 13, 3.3).stroke({ color: PAPER, width: 1.2 });
    }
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
  #mark(mark: Graphics, { below, open, shut, marked, chosen, searched, focused, empty }: { readonly below: boolean; readonly open: boolean; readonly shut: boolean; readonly marked: boolean; readonly chosen: boolean; readonly searched: boolean; readonly focused: boolean; readonly empty: boolean }): void {
    const w = HALF.w - 2.5, h = HALF.h - 1.6, shape = [0, -h, w, 0, 0, h, -w, 0];
    mark.clear();
    // Dark turned earth under the word, so that it is not told by colour alone. What a job cannot be done on lies in the same shade.
    if (searched || shut) mark.poly(shape).fill({ color: INK, alpha: 0.5 });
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
  /** The land as the rain finds it. */
  #standing(state: GameState): Ground {
    const { x, y, scale } = fitOf(this.#room), crowns = [...BACK_TO_FRONT].reverse().flatMap((id): readonly ((ahead: number) => Stand)[] => {
      const { tree, stand } = this.#plots[id] ?? {}, block = state.blocks[id], at = placeOf(id);
      if (block === undefined || tree === undefined || stand === undefined || !tree.visible) return [];
      // As large as it is drawn, which is by its growth too.
      const w = tree.width * stand.scale.x, h = tree.height * stand.scale.y, box = { x: at.x - tree.anchor.x * w, y: at.y - tree.anchor.y * h, w, h }, size = sizeOf(block, state.season);
      return h < 16 ? [] : [(ahead) => crownOf(box, this.#bent(id, size, ahead), at.y)];
    }), others = [...(hasPipes(state) ? [TANK] : []), ...standing(this.#art.place)];
    return { x, y, scale, stands: (ahead) => [...crowns.map((crown) => crown(ahead)), ...others] };
  }
  #showerOf(state: GameState, kind: Kind, away: boolean, wind: 1 | -1): Shower {
    const { w, h } = this.#room, { x, y, scale } = fitOf(this.#room), found = [w, h, x, y, scale, kind, away, wind, this.still, this.surfaces, hasPipes(state), Math.floor(this.#time)];
    if (this.#shower === null || found.some((one, i) => one !== this.#found[i])) { this.#found = found; this.#shower = { w, h, kind, surfaces: this.still ? [] : this.surfaces, ground: away || this.still ? null : this.#standing(state), wind }; }
    return this.#shower;
  }
  /** What is seen to fall. Another orchard's summer has nothing of this run's weather, and there is none under the ground. */
  #falling({ sky, season }: GameState, look: Look): 'wet' | 'storm' | 'frost' | null { return look.season === null && !look.below && (look.evening || seasonOf(season) === 'winter') && (sky === 'wet' || sky === 'storm' || sky === 'frost') ? sky : null; }
  /** Rain and frost are cut into the picture as lines. */
  #rain(state: GameState, look: Look, { wind, squall }: Moment): void {
    const { w, h } = this.#room, sky = this.#falling(state, look);
    this.#weather.clear(); this.#distance.clear();
    if (sky === null) return;
    if (sky === 'frost') {
      for (let i = 0; i < 46; i += 1) { const speed = 26 + (i % 5) * 7, y = (((i * 137.5) % h) + this.#time * speed) % (h + 40) - 20, x = ((i * 89.3) % (w + 60)) - 30 + Math.sin(this.#time + i) * 8; this.#weather.circle(x, y, 1.6 + (i % 3) * 0.6); }
      this.#weather.fill({ color: 0xffffff, alpha: 0.9 });
      return;
    }
    const kind = KINDS[sky], shower = this.#showerOf(state, kind, look.away, wind), drops = Array.from({ length: kind.drops }, (_, i) => dropAt(i, this.#time, shower, this.#falls, squall));
    for (const far of [true, false]) for (const color of RAIN) {
      const on = far ? this.#distance : this.#weather, lines = drops.flatMap(({ line, ...drop }, i) => (line !== null && drop.far === far && colorOf(i) === color ? [line] : []));
      for (const { x, y, tox, toy } of lines) on.moveTo(x, y).lineTo(tox, toy);
      if (lines.length > 0) on.stroke({ color, width: kind.width, alpha: kind.alpha });
    }
    drops.forEach(({ splash }, i) => { if (splash !== null) this.#splash(splash, colorOf(i), (splash.on === 'edge' ? 1 : Math.max(0.9, 1.15 * (shower.ground?.scale ?? 1))) * (sky === 'storm' ? 1.2 : 1)); });
  }
  #splash({ x, y, on, age, chances }: NonNullable<Drop['splash']>, color: number, size: number): void {
    if (on === 'earth') { const wide = (1.5 + 6.5 * age) * size; this.#weather.ellipse(x, y, wide, wide * 0.5).stroke({ color, width: 1.1, alpha: 0.6 * (1 - age) }); }
    for (const speck of specksOf(on, age, chances)) this.#weather.circle(x + speck.x * size, y + speck.y * size, speck.r * size);
    this.#weather.fill({ color, alpha: 0.85 * (1 - age * age) });
  }
}
