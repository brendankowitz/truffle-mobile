"""The second orchard, in the Bay of Plenty: planted long ago, and left to itself.

Its pictures are called plenty-<name>, by the name of Gisborne's that each of them stands for; the slab, the blocks and the
buildings have the same places and sizes. What it has on top of that: the land as it was found (plenty-land-old-<season>),
the long grass on its blocks (plenty-tile-old-<season>), and blocks of old trees (plenty-old-<tree>-<which>-<season>), where
<which> says how much still stands, from 0 to 3.
Usage: bay.py <out dir> <land:season | land-old:season | sky:season | tile-old:season | old:tree-which-season> ...

The cut follows the profile of Te Puke sandy loam in "Soils of the Bay of Plenty", volume 1: black and crumbly on top, then
one shower of volcanic ash on another, from yellowish to reddish brown, with something paler under them.
"""
import math, random, sys
from press import *
import press, trees
from land import HX, HY, W, H, OX, OY, FRONT, caravan, layer, shed
from living import over, save, W as SKY_W, H as SKY_H, BACK

GRASS = {'spring': '#93ab55', 'summer': '#a3ab58', 'autumn': '#97a052', 'winter': '#8b9f6a'}
# Nobody mows it: the ground, the long grass on it, single blades and their ears.
LONG = {
    'spring': ('#7f9f52', ('#8fb350', '#9cbc5a', '#86aa4b'), '#b7cc74', '#cbb57c'), 'summer': ('#939f52', ('#a9b05a', '#b6b866', '#9aa652'), '#cfc67e', '#d9c288'),
    'autumn': ('#8c9450', ('#a2a254', '#b0a65c', '#939a4e'), '#c9b872', '#c3a468'), 'winter': ('#7d9160', ('#8ea168', '#9aab74', '#829860'), '#b5bd8c', '#b9ab86'),
}
BUSH = ('#4f7442', '#5d8449', '#44663d')
BLADES = ('#7c9f4a', '#97b45a', '#b3c06c')

def tuft(x, y, z, high, r, n=5, thick=.015):
    """Long grass, and now and then an ear on it."""
    for _ in range(n):
        a = r.uniform(0, math.tau); lean = high * r.uniform(.15, .5); up = high * r.uniform(.7, 1.1); tip = (x + lean * math.cos(a), y + lean * math.sin(a), z + up); col = r.choice(BLADES)
        tube([(x + r.uniform(-.02, .02), y + r.uniform(-.02, .02), z), (x + lean * .35 * math.cos(a), y + lean * .35 * math.sin(a), z + up * .7), tip], thick, col, tip=.3)
        if r.random() < .05: ball(.015, tip, '#d8cf98', (1, 1, 2.0))

def swell(x, y, z, wide, high, r, blades=3, season='spring'):
    """Long grass as one sees it from above: a soft swell that has fallen over, with only a few blades and ears that stand out."""
    _, mounds, blade, straw = LONG[season]; ball(wide, (x, y, z), r.choice(mounds), (1.3, 1.15, high / wide), rough=.10, size=.5, seed=x * 7 + y * 3)
    for _ in range(blades):
        a, far = r.uniform(0, math.tau), wide * r.uniform(.2, .9); px, py = x + far * math.cos(a), y + far * math.sin(a); up = high + r.uniform(.04, .09); ear = r.random() < .4
        tube([(px, py, z), (px + .015, py - .01, z + up * .7), (px + .04, py - .02, z + up * (1.4 if ear else 1))], .010, straw if ear else blade, tip=.6 if ear else .4)

def cabbage_tree(x, y, high, r):
    """A bare stem that forks, and a round head of stiff leaves on each end."""
    tube([(x, y, 0), (x, y, high * .7)], .032, '#8d7b63')
    for dx, dy, up in ((-.11, .05, .92), (.10, -.06, 1), (.02, .10, 1.08)):
        head = (x + dx, y + dy, high * up); tube([(x, y, high * .62), head], .024, '#8d7b63')
        for _ in range(20):
            a, b = r.uniform(0, math.tau), r.uniform(-.5, 1.4); far = r.uniform(.13, .18)
            tube([head, (head[0] + far * math.cos(b) * math.cos(a), head[1] + far * math.cos(b) * math.sin(a), head[2] + far * math.sin(b))], .017, r.choice(('#7f9c56', '#93ad62', '#6d8c4c')), tip=.2)

def pampas(x, y, r, n=7):
    """A fountain of thin leaves, and pale plumes over it."""
    for i in range(16): a = math.tau * i / 16; far = r.uniform(.14, .22); tube([(x, y, 0), (x + far * .5 * math.cos(a), y + far * .5 * math.sin(a), .19), (x + far * math.cos(a), y + far * math.sin(a), .06)], .016, r.choice(('#8fa556', '#7b9549', '#a3b265')), tip=.3)
    for _ in range(n):
        a = r.uniform(0, math.tau); far = r.uniform(.05, .17); up = r.uniform(.24, .40); px, py = x + far * math.cos(a), y + far * math.sin(a)
        tube([(x, y, .05), (px, py, up)], .010, '#b9ab74'); tube([(px, py, up - .02), (px + .015, py - .01, up + .08), (px + .05, py - .03, up + .19)], .027, '#e6d9b2', tip=.25)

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
    """Shelter for the orchard: conifers clipped to a level wall, as round every orchard there. Left alone, each grows as high as it likes."""
    for i, (x, y) in enumerate(points):
        h = .98 if kept else r.uniform(.78, 1.22)
        cyl(.03, .2, (x, y, 0), '#5a4635', n=8)
        ball(.17, (x, y, h * .53), BUSH[i % 3], (1, 1, h * 2.9), rough=.12 if kept else .3, size=.4, seed=i + 2)

def land(out, season, kept=True):
    reset(); r = random.Random(8); g = GRASS[season] if kept else LONG[season][0]; stage(W, H, OX, OY, ground=False)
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
    # Behind, on the right, the shelter belt. On the left the land drops to a gully, where the bush comes back: tree ferns and
    # cabbage trees at the foot of the paddock.
    for x, y, s, h in ((-1.35, 3.08, .50, .24), (-.35, 3.14, .40, .20)): ball(s, (x, y, -.08), g, (1, 1, h / s), rough=.12, seed=x)
    belt([(-.92 + .25 * i, 3.06) for i in range(5)] + [(.33 + .25 * i, 3.06) for i in range(4)], r, kept)
    for x, y, s in ((-2.60, 3.05, .30), (-2.20, 3.10, .32), (-1.72, 3.10, .28), (-1.32, 3.08, .24), (-2.66, 2.55, .26), (-2.66, 2.10, .22), (-2.66, 1.72, .17)): ball(s, (x, y, s * .7), r.choice(('#4f7442', '#5b7f45', '#466a40')), (1, 1, 1.05), rough=.36, size=.42, seed=x * 5 + y)
    for x, y, h in ((-2.36, 2.68, .92), (-1.72, 2.84, .70), (-2.40, 2.02, .56)): fern(x, y, h, r)
    cabbage_tree(-2.02, 2.94, 1.02, r); cabbage_tree(-1.20, 2.90, .66, r)
    if not kept:
        for x, y, s in ((-1.46, 2.72, .11), (-2.10, 2.56, .12), (-.62, 2.95, .13), (-2.44, 1.58, .13), (1.75, 2.92, .14), (2.12, 2.90, .11), (.42, 2.93, .12)): ball(s, (x, y, .05), r.choice(BUSH), (1.2, 1.1, .9), rough=.35, size=.45, seed=x * 3)
    shed((-2.34, .95, 0), 0, *(('#5f7f6a', '#76706a') if kept else ('#8b9079', '#a2603c'))); caravan((1.05, 2.86, 0), math.pi)
    for x, y, n in ((2.36, 2.72, 9), (-2.40, 1.42, 7), (2.42, .55, 7), (-1.95, -2.74, 6)) if not kept else ((2.40, 2.72, 8),): pampas(x, y, r, n)
    if not kept:
        # What is left of a fence.
        for i in range(10):
            for x, y in ((-2.14 + 4.28 * i / 9, FRONT[1]), (FRONT[0], -2.64 + 5.28 * i / 9)):
                if r.random() < .42 and not (y == FRONT[1] and abs(x) < .5): box((.05, .05, r.uniform(.15, .25)), (x, y, 0), '#9a9080', rot=(r.uniform(-.28, .28), r.uniform(-.28, .28), 0))
        for i in range(3): ball(.05 + .01 * i, (-2.30 + .06 * i, 1.24 + .05 * i, .03), BUSH[i], rough=.3, seed=i)
    for _ in range(70 if kept else 460):
        x, y = r.uniform(-HX, HX) * .985, r.uniform(-HY, HY) * .985
        if abs(x) < 2.06 and abs(y) < 2.56: continue
        if kept: tuft(x, y, 0, .08, r, 3)
        else: swell(x, y, -.01, r.uniform(.06, .13), r.uniform(.05, .09), r, r.choice((0, 1, 1, 2)), season)
    # It hangs over the edge.
    for _ in range(0 if kept else 90):
        side = r.random() < .5; x, y, _z = cut(r.uniform(-1, 1), -.02, side, .04); n = (1, 0) if side else (0, -1)
        tube([(x - n[0] * .06, y - n[1] * .06, .01), (x + n[0] * .04, y + n[1] * .04, .05), (x + n[0] * .08, y + n[1] * .08, -r.uniform(.05, .16))], .011, LONG[season][2], tip=.3)
    pull(f'{out}/plenty-land-{"" if kept else "old-"}{season}.png', W, H, shadow=0, seed=3)

def tile(out, season):
    """What lies on a block of old trees that nobody has mown."""
    reset(); r = random.Random(5); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), LONG[season][1][2])
    # All the grass of the block is here, as on a tree's own picture each blade would get the thick outline of a tree.
    for _ in range(44): swell(r.uniform(-.35, .35), r.uniform(-.35, .35), .02, r.uniform(.06, .10), r.uniform(.02, .035), r, 3, season)
    # Last year's leaves, blown together under the trees.
    for _ in range(46): x, y = r.choice(trees.SPOTS); ball(r.uniform(.012, .024), (x + r.gauss(0, .07), y + r.gauss(0, .07), .05), r.choice(('#a5835a', '#8d6b48', '#b8956a')), (1.3, 1, .4))
    pull(f'{out}/plenty-tile-old-{season}.png', w, h, shadow=0, seed=11)

# What stands on each of the five places of a block: a living tree or a dead one, by its size, a stump or nothing.
OLD = {
    'hazel': [['stump', None, .46, None, None], [.66, None, 'dead', None, .50], [.80, .56, None, .72, .60], [.74, .82, .64, .78, .70]],
    'oak': [[None, 'stump', None, None, .48], [None, None, .86, 'stump', None], [.78, 'dead', None, None, .70], [.72, None, .82, .62, .66]],
}
def old(out, name):
    """Trees of thirty years and more. Some have died and some were felled, and the bark of all is grey with lichen."""
    kind, which, season = name.split('-'); reset(); r = random.Random(f'{kind}{which}'); stage(110, trees.H, trees.OX, trees.OY)
    trees.LEAF['hazel'].update(spring='#86a94e', summer='#6c9442'); trees.LEAF['oak'].update(spring='#5a7f40', summer='#3f6a3a'); trees.BARK.update(hazel='#a39a86', oak='#8f8674')
    for spot, one in zip(trees.SPOTS, OLD[kind][int(which)]):
        # Every place throws the same dice in every season, so that each tree stays where it is and as it is.
        x, y = (v + r.uniform(-.06, .06) for v in spot); own = random.Random(r.random())
        if one == 'stump': cyl(.075, .10, (x, y, 0), '#7b6853', r2=.06, n=14); cyl(.055, .012, (x, y, .10), '#cbb48c', n=14); ball(.045, (x + .05, y - .05, .05), '#7f9148', rough=.3)
        elif one == 'dead':
            # A bare oak still has leaves that cling to it. This one has none.
            leaves, trees.ball = trees.ball, lambda *_, **__: None; trees.tree(x, y, .60, own, 'oak', 'winter'); trees.ball = leaves
        elif one is not None: trees.tree(x, y, one, own, kind, season)
    pull(f'{out}/plenty-old-{name}.png', 110, trees.H, seed=5)

# The sky above and below, the far and the near forest, pasture, mist, and how much of it there is.
SKIES = {
    'spring': ('#c9d3ce', '#eceee3', '#a3bbb0', '#557b56', '#b3c476', '#dae4e9', 1), 'summer': ('#bcd8dc', '#f0eed6', '#8fb09a', '#5d8456', '#b9c472', '#eaf0ea', .35),
    'autumn': ('#d3d5c6', '#f0e9d6', '#a5b5a2', '#5f7a50', '#c0b96e', '#dde6ec', .8), 'winter': ('#bccad2', '#e8ebea', '#a2b4b6', '#54706a', '#a9b68a', '#d8e4ee', .9),
}
def sky(out, season):
    """Long, level ranges in dark forest, with tongues of pasture in it. In the morning mist fills the valleys, and each range is fainter than the one before."""
    *colours, much = SKIES[season]; top, low, far, near, field, white = (np.array(rgb(c)) for c in colours)
    ink_ = np.array(rgb(INK)); yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    t = smooth(.40, .60, yy / 900 + np.sin((yy + wob * 26) * math.tau / 17) * .24 + wob * .05)[..., None]
    Image.fromarray(((top * (1 - t) + low * t)[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/plenty-sky-{season}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); rough = np.random.default_rng(6)
    for i, (y0, amp, tall) in enumerate(((372, 46, 5), (492, 40, 8), (640, 34, 12))):
        ridge = y0 + amp * (np.sin(x / (230 + 40 * i) + i * 2.4 + 2.2) + .30 * np.sin(x / (61 + 9 * i) + i) + .12 * np.sin(x / 23 + i * 2))
        patch = press._wobble(SKY_H, SKY_W, 150 + 40 * i, 21 + i) + .35 * np.sin((xx * .9 + yy * 1.6) / (105 + 20 * i) + i * 2) - .18 + press._wobble(SKY_H, SKY_W, 11 + 3 * i, 31 + i) * .05
        if i == 0: patch = patch + press._wobble(SKY_H, SKY_W, 52, 45) * .22   # or its pasture is an oval
        # Two corners of wood would stand up from a ridge like a flag and a curl. Pasture runs on there, and a dot of it in the far wood is gone.
        for at_x, at_y, wide, more in (((222, 376, 9, -.3),), ((862, 565, 34, .7),), ((715, 635, 40, .7), (757, 640, 20, .7)))[i]: patch = patch + more * np.exp(-((xx - at_x) ** 2 + (yy - at_y) ** 2) / (2 * wide ** 2))
        # Crowns of all sizes stand along the forest, and none along the pasture.
        crowns, at = np.zeros(SKY_W), -10.0
        while at < SKY_W:
            wide = rough.uniform(.7, 2.0) * tall; crowns = np.maximum(crowns, rough.uniform(.5, 1.1) * tall * np.sqrt(np.clip(1 - ((x - at) / wide) ** 2, 0, 1))); at += wide * rough.uniform(.8, 1.5)
        open_ = smooth(-.05, .05, patch[np.clip(ridge + 14, 0, SKY_H - 1).astype(int), np.arange(SKY_W)]); open_ = np.convolve(np.pad(open_, 30, 'edge'), np.ones(61) / 61, 'valid')   # the wood rises slowly from the pasture
        below = yy - (ridge - crowns * (1 - open_))[None, :]; patch = np.maximum(patch, (below + wob * 34 + 14 * np.sin(xx / 37) - 33) / 200) if i == 2 else patch
        # How far it is to where forest and pasture meet. A line goes along there, as round everything else.
        far_off = patch / np.maximum(np.hypot(*np.gradient(patch)), 1e-3); slope = smooth(-1, 1, far_off); rim = smooth(2.6, 1, np.abs(far_off))[..., None] * (.30, .45, .60)[i]
        wood = far * (1 - i / 2) + near * (i / 2); grass_ = wood * (.35 - .1 * i) + field * (.65 + .1 * i)
        cut = np.sin((yy * .9 + xx * (.35 if i % 2 else -.35) + wob * 16) * math.tau / 15)
        lines = (smooth(-.1, .15, cut - .35 - below / 520) * (1 - slope) + smooth(-.1, .15, cut - .85) * slope)[..., None] * (.14, .22, .26)[i]
        body = (wood * (1 - slope[..., None]) + grass_ * slope[..., None]) * (1 - lines) + ink_ * lines; body = body * (1 - rim) + ink_ * rim
        # The mist is cut like all the rest: in strokes that lie level.
        depth = (60, 78, 150)[i] * (.80, .85, 1.25)[i] * (1.8 - .8 * much); veil = smooth(.30, .70, below / depth + np.sin((yy + wob * 20) * math.tau / 13) * .16 + wob * .22 - .10)[..., None] * (.92, .88, .62)[i] * much
        body = body * (1 - veil) + white * veil
        # Where nothing shines through, it has strokes of its own, or it would look like water.
        if much == 1: body = body * (1 - .11 * veil * smooth(.35, .75, np.sin((yy + xx * .06 + wob * 34) * math.tau / 19) + wob * .5)[..., None])
        edge = (ink_ * .45 + wood * .55, ink_ * .75 + wood * .25, ink_)[i]
        hills = over(over(hills, body, smooth(-1, 1, below)), edge, smooth(3.4, 1.3, np.abs(below)) * (.55, .8, 1)[i])
    save(f'{out}/plenty-hills-{season}.png', over(hills, np.array(rgb('#dfe3cc')), smooth(760, 1150, yy)))

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, _, rest = name.partition(':')
        if kind == 'land-old': land(out, rest, kept=False)
        else: {'land': land, 'sky': sky, 'tile-old': tile, 'old': old}[kind](out, rest)
