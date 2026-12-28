/** What passes over the land: the shadow of a cloud, what a gust carries, a butterfly, and the companion on its walk. It only draws what `Life` says, and no tap ever meets it. */
import { Container, Graphics, GraphicsContext, Sprite, Texture } from 'pixi.js';
import type { Companion } from '@game/content';
import type { Bit, Drift } from './air';
import type { Art } from './art';
import { GRASS } from './layout';
import type { Moment } from './life';
import type { Layer, Walker } from './stroll';

const INK = 0x231b18;
/** A cell of a walking sheet, the point in it that stands on the ground, and how much smaller it is drawn. */
const CELL = 104, FOOT = { x: 52 / CELL, y: 72 / CELL }, SMALL = 0.5;

/** The outline of a cloud's shadow, 100 wide and as round below as above, or a part of it further in. The land lies aslant, so it is wider than deep. */
const round = (part: number): number[] => Array.from({ length: 60 }, (_, i) => { const a = (i / 30) * Math.PI, r = part * (46 + 2.5 * Math.sin(3 * a + 1) + 1.5 * Math.sin(7 * a)); return [Math.cos(a) * r, Math.sin(a) * r * 0.46]; }).flat();

export class Passing {
  /** Both over the trees: treetops lie in the shadow too. */
  readonly shadows = new Container(); readonly air = new Container();
  /** Where the companion can be, besides among the trees. */
  readonly back = new Container(); readonly gate = new Container(); readonly front = new Container();
  readonly #art: Art; readonly #trees: Container;
  readonly #dark: readonly Graphics[] = Array.from({ length: 3 }, () => new Graphics());
  readonly #bits: readonly Sprite[] = Array.from({ length: 9 }, () => new Sprite()); readonly #snow: readonly Graphics[];
  readonly #butterfly = new Sprite(); readonly #walker = new Sprite();
  constructor(art: Art, trees: Container) {
    this.#art = art; this.#trees = trees;
    const grass = new Graphics().poly([...GRASS]).fill(0xffffff), flake = new GraphicsContext().circle(0, 0, 2.2).fill(0xffffff).stroke({ color: INK, width: 0.7, alpha: 0.6 });
    for (const one of [...this.#bits, this.#butterfly]) { one.anchor.set(0.5); one.visible = false; }
    // Lighter towards its edge.
    for (const one of this.#dark) { for (const part of [1, 0.86, 0.7]) one.poly(round(part)).fill({ color: 0, alpha: 0.42 }); one.visible = false; }
    this.shadows.addChild(grass, ...this.#dark); this.shadows.mask = grass;
    this.#snow = this.#bits.map(() => { const one = new Graphics(flake); one.visible = false; return one; });
    this.air.addChild(...this.#bits, ...this.#snow, this.#butterfly);
    this.#walker.anchor.set(FOOT.x, FOOT.y); this.#walker.scale.set(SMALL); this.#walker.visible = false; this.back.addChild(this.#walker);
  }
  /** `who` lives here, whether out on a walk or not. Its pictures stay as long as anybody of that name can be seen. */
  draw({ bits, butterfly, walker }: Moment, clouds: readonly (Drift | null)[], who: Companion | null, bare: boolean): void {
    for (const [i, one] of this.#dark.entries()) {
      const shadow = clouds[i]?.shadow ?? null;
      one.visible = shadow !== null && !bare;
      if (shadow !== null) { one.scale.set(shadow.w / 100); one.alpha = shadow.alpha; one.position.copyFrom(shadow); }
    }
    for (const [i, one] of this.#bits.entries()) this.#fly(one, bits[i]?.kind === 'snow' ? undefined : bits[i]);
    for (const [i, one] of this.#snow.entries()) this.#fly(one, bits[i]?.kind === 'snow' ? bits[i] : undefined);
    this.#butterfly.visible = butterfly !== null;
    if (butterfly !== null) { this.#butterfly.texture = this.#art.texture(`butterfly-${String(butterfly.pose)}`); this.#butterfly.scale.set(1 / 3); this.#butterfly.rotation = butterfly.side * 0.5; this.#butterfly.alpha = butterfly.alpha; this.#butterfly.position.copyFrom(butterfly); }
    this.#stand(walker);
    const seen = walker?.who ?? who;
    this.#art.walks.hold(seen === null ? [] : [`walk-${seen}`]);
  }
  /** Nobody is on a walk, and nobody's pictures are kept. */
  away(): void { this.#stand(null); this.#art.walks.hold([]); }
  #fly(one: Sprite | Graphics, bit: Bit | undefined): void {
    one.visible = bit !== undefined;
    if (bit === undefined) return;
    if (one instanceof Sprite) { one.texture = this.#art.texture(bit.kind === 'leaf' ? 'leaf-autumn' : 'petal-spring'); one.scale.set(bit.size / 3); } else one.scale.set(bit.size);
    one.position.copyFrom(bit); one.rotation = bit.turn; one.alpha = bit.alpha;
  }
  #stand(walker: Walker | null): void {
    const frame = walker === null ? null : this.#art.walks.frame(`walk-${walker.who}`, walker.column, walker.row, CELL), one = this.#walker;
    one.visible = frame !== null; one.texture = frame ?? Texture.EMPTY;
    if (walker === null || frame === null) { if (one.parent !== this.back) this.back.addChild(one); return; }
    one.position.copyFrom(walker); one.alpha = walker.alpha;
    const home = ({ back: this.back, gate: this.gate, front: this.front, trees: this.#trees } satisfies Record<Layer, Container>)[walker.layer];
    if (home === this.#trees) home.addChildAt(one, walker.over); else home.addChild(one);
  }
}
