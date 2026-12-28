"""The second orchard, in the Bay of Plenty: planted long ago, and left to itself. A draft, which the game does not load yet.

The slab, the blocks and the buildings have the same places and sizes as at Gisborne, and the pictures the same names, so
that they can be laid over a copy of design/art to look at them.
Usage: bay.py <out dir> <land:old | land:kept | sky:old | sky:kept | tile | block:name> ...

The cut follows the profile of Te Puke sandy loam in "Soils of the Bay of Plenty", volume 1: black and crumbly on top, then
one shower of volcanic ash on another, from yellowish to reddish brown, with something paler under them.
"""
import math, random, sys
from press import *
import press, trees
from land import HX, HY, W, H, OX, OY, FX, FY, caravan, layer, shed
from living import over, save, W as SKY_W, H as SKY_H, BACK

SEASON = {'old': 'spring', 'kept': 'summer'}
GRASS = {'old': '#7f9f52', 'kept': '#93ab55'}
BUSH = ('#4f7442', '#5d8449', '#44663d')
BLADES = ('#7c9f4a', '#97b45a', '#b3c06c')

def tuft(x, y, z, high, r, n=5, thick=.015):
    """Long grass, and now and then an ear on it."""
    for _ in range(n):
        a = r.uniform(0, math.tau); lean = high * r.uniform(.15, .5); up = high * r.uniform(.7, 1.1); tip = (x + lean * math.cos(a), y + lean * math.sin(a), z + up); col = r.choice(BLADES)
        tube([(x + r.uniform(-.02, .02), y + r.uniform(-.02, .02), z), (x + lean * .35 * math.cos(a), y + lean * .35 * math.sin(a), z + up * .7), tip], thick, col, tip=.3)
        if r.random() < .05: ball(.015, tip, '#d8cf98', (1, 1, 2.0))

def fern(x, y, high, r):
    """A tree fern: a dark stem, and long fronds that hang over all round."""
    tube([(x, y, 0), (x + .02, y, high * .5), (x, y, high)], .034, '#4a392c')
    for i in range(10):
        a = math.tau * i / 10 + r.uniform(-.15, .15); far = r.uniform(.40, .48); c, s = math.cos(a), math.sin(a); col = r.choice(('#8fb65a', '#a3c566', '#7ca650'))
        rib = [(x + far * t * c, y + far * t * s, high + .15 * math.sin(t * 2.6) - .10 * t * t) for t in (0, .25, .5, .75, 1)]
        tube(rib, .012, col, tip=.4)
        for (px, py, pz), wide in zip(rib[1:], (.10, .115, .085, .04)):
            for side in (-1, 1): tube([(px, py, pz), (px - s * side * wide + c * .03, py + c * side * wide + s * .03, pz - .03)], .024, col, tip=.3)

def belt(points, r, kept):
    """Shelter for the orchard: conifers as close as a wall. Once clipped, now each as high as it likes."""
    for i, (x, y) in enumerate(points):
        h = .98 if kept else r.uniform(.78, 1.22)
        cyl(.03, .2, (x, y, 0), '#5a4635', n=8)
        ball(.17, (x, y, h * .53), BUSH[i % 3], (1, 1, h * 2.9), rough=.12 if kept else .3, size=.4, seed=i + 2)

def land(out, how):
    reset(); r = random.Random(8); kept = how == 'kept'; g = GRASS[how]; stage(W, H, OX, OY, ground=False)
    cuts = ((-.10, 0, g, .02, 0), (-.40, -.10, '#33291f', .06, .02), (-.56, -.40, '#c08a48', .08, .06), (-.90, -.56, '#a3622f', .13, .08), (-1.20, -.90, '#80482a', .19, .13), (-1.50, -1.20, '#d3bd9d', .30, .19))
    for z0, z1, col, i0, i1 in cuts: layer(z0, z1, col, r, i0, i1)
    def cut(a, z, side, off=0.0): back = .03 + max(0, -z - .3) * .20 - off; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    # Crumbs of the black earth, some of them rolled down over the ash, and lumps of pumice in it.
    for _ in range(130):
        z = -min(.13 + r.expovariate(5.5), .75); ball(r.uniform(.018, .045), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(('#33291f', '#463729', '#2a211a')), rough=.35, seed=z * 40)
    for _ in range(80): z = -r.uniform(.45, 1.42); ball(r.uniform(.014, .042), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(('#f0e6cf', '#e2cda2', '#d7a765')), (1.2, 1.2, .8), rough=.3, seed=z * 40)
    # Old trees have gone deep.
    for _ in range(34):
        a = r.uniform(-.93, .93); side = r.random() < .5; z = -.12; d = r.uniform(.4, .95); s = r.uniform(-.05, .05)
        tube([cut(a, z, side, .03), cut(a + s, z - d * .5, side, .03), cut(a + s * .4, z - d, side, .03)], .017, '#c9ad85', tip=.3)
    # Behind: the bush that comes back, the shelter belt, and tree ferns in front of it.
    for x, y, s, h in ((-2.35, 2.85, .60, .50), (-2.62, 1.95, .45, .34), (-1.35, 3.08, .50, .30), (-.35, 3.14, .40, .20)): ball(s, (x, y, -.08), g, (1, 1, h / s), rough=.12, seed=x)
    belt([(-2.62, 1.72 + .24 * i) for i in range(6)] + [(-2.42 + .25 * i, 3.06) for i in range(11)], r, kept)
    for x, y, h in ((-2.20, 2.62, .74), (-1.42, 2.78, .52), (-2.30, 1.86, .50)): fern(x, y, h, r)
    if not kept:
        for x, y, s in ((-2.05, 2.90, .17), (-1.15, 2.92, .15), (-.62, 2.95, .13), (-2.44, 1.58, .13), (1.75, 2.92, .14), (2.12, 2.90, .11), (.42, 2.93, .12)): ball(s, (x, y, .05), r.choice(BUSH), (1.2, 1.1, .9), rough=.35, size=.45, seed=x * 3)
    shed((-2.34, .95, 0), 0, *(('#5f7f6a', '#76706a') if kept else ('#8b9079', '#a2603c'))); caravan((1.05, 2.86, 0), math.pi)
    if not kept:
        # What is left of a fence.
        for i in range(10):
            for x, y in ((-FX + 2 * FX * i / 9, -FY), (FX, -FY + 2 * FY * i / 9)):
                if r.random() < .42 and not (y == -FY and abs(x) < .5): box((.05, .05, r.uniform(.15, .25)), (x, y, 0), '#9a9080', rot=(r.uniform(-.28, .28), r.uniform(-.28, .28), 0))
        for i in range(3): ball(.05 + .01 * i, (-2.30 + .06 * i, 1.24 + .05 * i, .03), BUSH[i], rough=.3, seed=i)
    for _ in range(70 if kept else 620):
        x, y = r.uniform(-HX, HX) * .985, r.uniform(-HY, HY) * .985
        if abs(x) < 2.06 and abs(y) < 2.56: continue
        tuft(x, y, 0, .08 if kept else r.uniform(.10, .20), r, 3 if kept else 4)
    # It hangs over the edge.
    for _ in range(0 if kept else 90):
        side = r.random() < .5; x, y, _z = cut(r.uniform(-1, 1), -.02, side, .04); n = (1, 0) if side else (0, -1)
        tube([(x - n[0] * .06, y - n[1] * .06, .01), (x + n[0] * .04, y + n[1] * .04, .05), (x + n[0] * .08, y + n[1] * .08, -r.uniform(.05, .16))], .011, r.choice(BLADES), tip=.3)
    pull(f'{out}/land-{SEASON[how]}.png', W, H, shadow=0, seed=3)

def tile(out):
    """What lies on a block that nobody has mown."""
    reset(); r = random.Random(5); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#6f8f47')
    for _ in range(46): tuft(r.uniform(-.40, .42), r.uniform(-.42, .40), .02, .08, r, 3)
    pull(f'{out}/tile-weedy.png', w, h, shadow=0, seed=11)

# What stands on a block, by the name of the picture that it is laid over: kind, size, and how far from its place in the row.
BLOCKS = {
    'hazel-0': [('stump', 0)], 'oak-0': [('hazel', .40), None, None, ('bramble', 0)],
    'hazel-1': [('hazel', .66), None, ('dead', .60), ('hazel', .50)], 'hazel-2': [('hazel', .80), ('hazel', .56), None, ('hazel', .72), ('hazel', .60)], 'hazel-3': [('hazel', .74), ('hazel', .82), ('hazel', .64), ('hazel', .78), ('hazel', .70)],
    'oak-1': [None, None, ('oak', .86), ('stump', 0)], 'oak-2': [('oak', .78), ('hazel', .52), None, None, ('oak', .70)], 'oak-3': [('oak', .72), ('dead', .62), ('oak', .82), ('oak', .62)],
}
def block(out, name):
    """Trees of thirty years and more. Some have died, some have sown themselves, and nobody mows between them."""
    trees.LEAF['hazel']['spring'], trees.LEAF['oak']['spring'] = '#86a94e', '#5a7f40'
    reset(); r = random.Random(name); stage(110, trees.H, trees.OX, trees.OY)
    for spot, one in zip(trees.SPOTS, BLOCKS[name] + [None] * 5):
        x, y = (v + r.uniform(-.06, .06) for v in spot)
        if one is None:
            for _ in range(3): tuft(x + r.uniform(-.1, .1), y + r.uniform(-.1, .1), 0, r.uniform(.12, .20), r, 4, .026)
            continue
        kind, size = one
        if kind == 'stump': cyl(.075, .10, (x, y, 0), '#7b6853', r2=.06, n=14); cyl(.055, .012, (x, y, .10), '#cbb48c', n=14); ball(.045, (x + .05, y - .05, .05), '#7f9148', rough=.3)
        elif kind == 'bramble':
            for i in range(4): ball(.09, (x + r.uniform(-.09, .09), y + r.uniform(-.09, .09), .06), BUSH[i % 3], (1.2, 1.2, .8), rough=.4, size=.4, seed=i)
        elif kind == 'dead': trees.tree(x, y, size, r, 'oak', 'winter')
        else: trees.tree(x, y, size, r, kind, 'spring')
        for _ in range(2): tuft(x + r.uniform(-.13, .13), y + r.uniform(-.13, .13), 0, r.uniform(.08, .15), r, 3, .026)
    for _ in range(7): tuft(r.uniform(-.38, .40), r.uniform(-.40, .38), 0, r.uniform(.10, .18), r, 4, .026)
    pull(f'{out}/{name}-spring.png', 110, trees.H, seed=5)

def sky(out, how):
    """A range covered in forest, and in the morning mist lies between its ridges."""
    kept = how == 'kept'; top, low, far, near, white = (np.array(rgb(c)) for c in (('#bcd8dc', '#f0eed6', '#93b39a', '#63895a', '#eef0de') if kept else ('#c3d3cb', '#ebeedd', '#9db8a6', '#5b8058', '#eef1e4')))
    ink_ = np.array(rgb(INK)); yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    t = smooth(.40, .60, yy / 900 + np.sin((yy + wob * 26) * math.tau / 17) * .24 + wob * .05)[..., None]
    Image.fromarray(((top * (1 - t) + low * t)[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/sky-{SEASON[how]}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); crowns = np.random.default_rng(6)
    for i, (y0, amp, tall) in enumerate(((385, 58, 5), (500, 44, 9), (640, 34, 14))):
        # Long, rather level ridges, and the tops of trees all along them.
        ridge = y0 + amp * (np.sin(x / (190 + 30 * i) + i * 2.4 + 2.2) + .35 * np.sin(x / (47 + 8 * i) + i))
        step = 13 + 6 * i; bumps = crowns.uniform(.35, 1, SKY_W // step + 2)[(x // step).astype(int)] * np.sqrt(np.clip(1 - ((x % step) / step * 2 - 1) ** 2, 0, 1))
        below = yy - (ridge - tall * bumps)[None, :]; col = far * (1 - i / 2) + near * (i / 2)
        lines = smooth(-.1, .15, np.sin((yy * .9 + xx * (.35 if i % 2 else -.35) + wob * 16) * math.tau / 15) - .35 - below / 520)[..., None]
        body = col * (1 - lines * .20) + ink_ * lines * .20
        # The mist is cut like all the rest: in strokes that lie level.
        depth = (60, 78, 150)[i] * (1.5 if kept else 1); veil = smooth(.35, .65, below / depth + np.sin((yy + wob * 20) * math.tau / 13) * .16 + wob * .10 - .18)[..., None] * (.45 if kept else .88) * (1 if i < 2 else .55)
        body = body * (1 - veil) + white * veil
        hills = over(over(hills, body, smooth(-1, 1, below)), ink_ * .75 + col * .25 if i == 0 else ink_, smooth(3.4, 1.3, np.abs(below)) * (.55, .8, 1)[i])
    save(f'{out}/hills-{SEASON[how]}.png', over(hills, np.array(rgb('#dfe3cc')), smooth(760, 1150, yy)))

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, _, rest = name.partition(':'); {'land': land, 'sky': sky, 'block': block}[kind](out, rest) if rest else tile(out)
