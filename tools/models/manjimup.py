"""The fourth orchard, at Manjimup in Western Australia: a clearing in red loam, with a wall of karri trees behind it on a cold morning.

Its pictures are called manjimup-<name>, by the name of Gisborne's that each of them stands for; the slab, the blocks and
the buildings have the same places. docs/plans/looks.md tells what the look goes back to.
Usage: manjimup.py <out dir> <land:season | sky:season | strip | tile:scorched | tile:after | tree:hazel-1 ... tree:oak-3 | box:empty | box:half | box:full | box:shut | crate:empty ... crate:shut | evening> ...
"""
import math, os, random, sys
from press import *
import press
from PIL import ImageDraw, ImageFilter
import importlib, trees
from things import truffle_shape
from land import HX, HY, W, H, OX, OY, fence_back, layer
from living import over, save, W as SKY_W, H as SKY_H, BACK

GRASS = {'spring': '#8fb455', 'summer': '#cfb964', 'autumn': '#b3ab5a', 'winter': '#7fa04c'}
BLADES = {'spring': ('#6f9440', '#a9c365'), 'summer': ('#a98f48', '#dccb84'), 'autumn': ('#8a8a44', '#c4b56a'), 'winter': ('#5f8440', '#97b45e')}
CROWN = ('#56724a', '#64804f', '#4b6644')
EARTH = '#a8492c'
# How high the trees may reach over the middle of the land, in pixels of the picture: 200 is where the header begins on a small phone.
ROOF = 191

def karri(x, y, top, r, wide=1.0):
    """A smooth pale stem, bare for two thirds, and small crowns like separate clouds. top is where it ends on the picture."""
    high = (top - (y - x) * 26) / 48 - .14; lx, ly = r.uniform(-.05, .05), r.uniform(-.05, .05); thick = (.040 + .010 * high) * wide
    at = lambda t: (x + lx * t * high, y + ly * t * high, high * t)
    tube([at(t) for t in (0, .3, .6, .88)], thick, r.choice(('#ecdcc4', '#e3cdb0', '#efe3d0')), tip=.42)
    cyl(thick * 1.5, .10, (x, y, 0), '#b98a62', r2=thick * 1.02, n=12)
    # Old bark hangs on in salmon patches, on the side that is seen.
    for _ in range(4):
        t = r.uniform(.06, .55); px, py, pz = at(t); a = -math.pi / 4 + r.uniform(-.8, .8); w = thick * (1 - .58 * t / .88) * .93
        ball(thick * .5, (px + w * math.cos(a), py + w * math.sin(a), pz), r.choice(('#c98f63', '#d3a27c', '#b9b0a0')), (.7, .7, r.uniform(2.5, 5)), rough=.2, seed=t * 50)
    size = .105 + .030 * high
    for k, (t, far) in enumerate(((.70, 1.45), (.78, 1.75), (.87, 1.35), (.94, 1.05), (1.0, .15), (.90, .2))):
        # Across the picture is where a branch shows: x and y together.
        side = (-1) ** k * far * size; back = r.uniform(-.4, .4) * size; px, py, _ = at(t); head = (px + side * .707 + back * .707, py + side * .707 - back * .707, high * t)
        if far > .3: tube([at(t - .12), ((px + head[0]) / 2, (py + head[1]) / 2, high * (t - .05)), head], thick * .34, '#e3cdb0', tip=.6)
        ball(size * r.uniform(.80, 1.05), head, r.choice(CROWN), (1.2, 1.2, .58), rough=.32, size=.5, seed=x * 9 + k * 3 + y)

def bracken(x, y, r, dye=lambda colour: colour):
    """Low fronds that arch outwards, some of them brown."""
    for i in range(7):
        a = math.tau * i / 7 + r.uniform(-.3, .3); far = r.uniform(.09, .15); c, s = math.cos(a), math.sin(a)
        colour = dye(r.choice(('#6f8f45', '#84a050', '#5c7c3f', '#a77b45')))
        if colour: tube([(x, y, 0), (x + far * .5 * c, y + far * .5 * s, .11), (x + far * c, y + far * s, .05)], .024, colour, tip=.25)

def shed(x, y):
    """Where truffles are packed: ribbed grey iron, long and low, with an open bay at its end and white boxes in it."""
    wall, rib, roof = '#a9b2b1', '#8f9998', '#7d8788'
    s = [box((.46, .62, .27), (0, 0, 0), wall), prism([(-.29, 0), (.29, 0), (0, .12)], .70, (0, .35, .27), roof, rot=(math.pi / 2, 0, 0)),
         box((.02, .20, .20), (.235, .08, 0), '#5c4a3e'), box((.02, .12, .08), (.235, -.18, .13), '#f0d58a')]
    s += [box((.012, .016, .26), (.234, -.29 + .058 * k, 0), rib) for k in range(11) if not (.0 < -.29 + .058 * k + .05 < .24 or -.26 < -.29 + .058 * k < -.10)]
    s += [box((.016, .012, .26), (-.20 + .067 * k, -.314, 0), rib) for k in range(7)]
    # The bay: posts and a flat roof.
    s += [box((.44, .44, .03), (0, .56, .23), roof), box((.40, .40, .015), (0, .56, 0), '#b9ada0'), *(cyl(.014, .23, (px, py, 0), '#6b5a4c', n=8) for px, py in ((.19, .74), (-.19, .74), (.19, .38)))]
    for bx, by, bz in ((-.06, .48, 0), (.08, .47, 0), (-.05, .63, 0), (.10, .62, 0), (.02, .55, .10)): s += [box((.12, .12, .085), (bx, by, .015 + bz), '#f3f1ea'), box((.126, .126, .018), (bx, by, .082 + bz), '#dfe5e4')]
    group(s, (x, y, 0))

def van(loc, turn):
    """An old delivery van, faded by the sun."""
    body, trim = '#8fb3b4', '#efe6d0'
    s = [box((.60, .30, .15), (0, 0, .06), body), box((.43, .29, .15), (-.08, 0, .21), trim, taper=.94), box((.11, .27, .11), (.165, 0, .21), '#3c5563', taper=.80), box((.62, .31, .025), (0, 0, .055), '#5b5048'),
         box((.10, .012, .09), (.07, .146, .235), '#3c5563'), box((.004, .30, .02), (.302, 0, .16), trim)]
    s += [cyl(.062, .03, (a, .14, .062), INK, rot=(-math.pi / 2, 0, 0), n=16) for a in (-.18, .19)] + [cyl(.028, .012, (a, .168, .062), '#c9c2b2', rot=(-math.pi / 2, 0, 0), n=12) for a in (-.18, .19)]
    s += [ball(.024, (.302, b, .13), '#f3e3a6') for b in (-.10, .10)] + [box((.07, .010, .035), (-.24, .148, .075), '#a5694a')]
    group(s, loc, (0, 0, turn))

def mown(r, flat=None):
    """The strip under the wall of trees: mown short, and scraped to the red soil down the middle, so that a fire finds nothing there. flat paints all of it in one colour."""
    def band(y0, y1, z, colour, wild): n = 24; prism([(-2.02 + 4.50 * i / n, y0 + r.uniform(-wild, wild)) for i in range(n + 1)] + [(2.48 - 4.50 * i / n, y1 + r.uniform(-wild, wild)) for i in range(n + 1)], .006, (0, 0, z), flat or colour)
    band(2.60, 2.90, .001, '#dcd29b', .010); band(2.655, 2.845, .006, '#b9653f', .014)
    for y in (2.70, 2.75, 2.80): tube([(-1.96 + 4.38 * i / 12, y + r.uniform(-.008, .008), .012) for i in range(13)], .007, flat or '#8f4327')
    for _ in range(60):
        x, y = r.uniform(-1.98, 2.44), r.choice((r.uniform(2.605, 2.645), r.uniform(2.855, 2.895))); tube([(x, y, .005), (x + .008, y + .006, .035)], .007, flat or r.choice(('#c4b878', '#eee6b8')), tip=.4)

MARK = '#ff00ff'
def strip(out):
    """It lies on the land, but behind the stems and the van. So all of the land is drawn with it, and what is not strip is cut away. The bracken and the bark in its way are mown too: where they stand on the land, this picture shows what is behind them."""
    path = f'{out}/manjimup-strip.png'; marked = f'{out}/_strip.png'; hit = False
    for way in ('strip', 'litter'):
        land(out, 'summer', marked, way); a = np.asarray(Image.open(marked).convert('RGBA')).astype(int); os.unlink(marked); hit = hit | (a[..., 0] > a[..., 1] * 1.7 + 8) & (a[..., 2] > a[..., 1] * 1.7 + 8) & (a[..., 3] > 200)
    land(out, 'summer', path, 'clear')
    m = Image.fromarray((hit * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(5)); im = Image.open(path).convert('RGBA'); im.putalpha(Image.fromarray(np.minimum(np.asarray(m.filter(ImageFilter.GaussianBlur(.6))), np.asarray(im.getchannel('A'))))); im.save(path)

def land(out, season, path=None, way=None):
    """way is for the picture of the strip: with the strip marked, with what is mown for it marked, or with the strip as it is."""
    reset(); r = random.Random(21); g = GRASS[season]; stage(W, H, OX, OY, ground=False)
    # Gravelly loam, red earth, redder still, and pale clay with blotches at the bottom.
    for z0, z1, col, i0, i1 in ((-.09, 0, g, .02, 0), (-.30, -.09, '#7a3826', .05, .02), (-.76, -.30, '#b24a2b', .09, .05), (-1.14, -.76, '#96371f', .15, .09), (-1.50, -1.14, '#e2c6a4', .28, .15)): layer(z0, z1, col, r, i0, i1)
    def cut(a, z, side, off=0.0): back = .02 + max(0, -z - .3) * .17 - off; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    for _ in range(110): z = -r.uniform(.12, .42); ball(r.uniform(.014, .032), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(('#c9713f', '#d88a4e', '#5a2a1e')), seed=z)
    for _ in range(34): z = -r.uniform(1.18, 1.36); ball(r.uniform(.03, .06), cut(r.uniform(-1, 1), z, r.random() < .5, -.035), r.choice(('#cf8d69', '#d9a27f')), (1.7, 1.7, .6), rough=.3, seed=z * 30)
    for _ in range(24):
        a = r.uniform(-.93, .93); side = r.random() < .5; d = r.uniform(.25, .75); s = r.uniform(-.09, .09)
        tube([cut(a, -.09, side, .03), cut(a + s, -.09 - d * .5, side, .03), cut(a + s * .5, -.09 - d, side, .03)], .013, '#d9a981', tip=.3)
    # Two ruts lead from the front corner to the shed.
    for off in (-.085, .085):
        y = -2.94
        while y < .5:
            l = r.uniform(.7, 1.3); w = r.uniform(.030, .040); end = min(y + l, .62); mid = -2.32 + off + r.uniform(-.012, .012)
            prism([(mid - w * .6, y), (mid + w * .7, y + .02), (mid + w, y + .10), (mid + w * .8, (y + end) / 2), (mid + w, end - .10), (mid + w * .5, end), (mid - w * .7, end - .02), (mid - w, end - .12), (mid - w * .8, (y + end) / 2), (mid - w, y + .10)], .004, (0, 0, .001), '#bd8058'); y = end + r.uniform(.02, .10)
    if way in ('strip', 'clear'): mown(random.Random(9), MARK if way == 'strip' else None)
    mowed = lambda x, y: way is not None and x > -2.02 and 2.58 < y < 2.92
    litter = lambda x, y, colour: (MARK if way == 'litter' else None) if mowed(x, y) else colour
    for x, y, top, wide in ((-2.42, -.28, 176, .95), (-2.44, .22, 194, 1.1), (-2.38, 1.98, 178, .9), (-2.05, 2.62, 192, 1.0), (-1.45, 2.92, 182, .9), (-.92, 2.96, 195, 1.0), (-.42, 2.84, 184, .95), (.02, 2.98, 196, 1.1), (.50, 2.92, 180, .95), (1.62, 2.94, 194, 1.15), (2.06, 2.90, 170, 1.0)): karri(x, y, min(top, ROOF), r, wide)
    for x, y, s in ((-2.34, 2.30, .17), (-2.30, 2.80, .20), (-1.75, 2.86, .18), (-1.18, 2.92, .15), (-.66, 2.95, .17), (-.20, 2.92, .15), (.28, 2.95, .16), (1.84, 2.96, .17), (2.36, 2.92, .13), (-2.50, -.02, .13), (-2.50, -.55, .13)): ball(s, (x, y, .03), r.choice(('#4f7442', '#5f8648', '#6c8a4a')), (1.2, 1.2, .85), rough=.3, size=.6, seed=x * 5 + y)
    # Nothing stands where the companion walks, on the left half of the front and round that corner, or where the farm has its things, on the right.
    for x, y in ((-2.18, 2.48), (-1.96, 2.74), (-1.30, 2.76), (-.80, 2.78), (-.28, 2.74), (.22, 2.78), (.60, 2.76), (1.50, 2.78), (1.94, 2.74), (2.28, 2.72), (2.44, 2.08), (2.42, -2.34), (2.38, -2.7), (.9, -2.92), (1.7, -2.9)): bracken(x, y, r, lambda colour: litter(x, y, colour))
    shed(-2.34, .95); van((1.05, 2.86, 0), math.pi)
    for x, y in ((1.52, 2.68), (1.40, 2.74)): box((.11, .11, .085), (x, y, 0), '#f3f1ea'); box((.116, .116, .018), (x, y, .07), '#dfe5e4')
    # Strips of bark that have come down.
    for x, y, a in ((-1.62, 2.70, .4), (-.55, 2.70, 1.2), (.34, 2.70, .1), (1.75, 2.70, .8), (-2.16, 1.98, 1.9), (2.38, 2.30, 1.4), (2.36, 1.92, .3), (-2.12, 2.24, .9)):
        l = r.uniform(.10, .17); colour = litter(x, y, r.choice(('#b5713f', '#c98f63')))
        if colour: tube([(x - l * math.cos(a), y - l * math.sin(a), .01), (x, y, .035), (x + l * math.cos(a), y + l * math.sin(a), .012)], .018, colour, tip=.4)
    for _ in range(150):
        x, y = r.uniform(-HX, HX) * .98, r.uniform(-HY, HY) * .98
        if (abs(x) < 2.08 and abs(y) < 2.58) or x < -2.1: continue
        for k in (-1, 0, 1):
            colour = litter(x, y, r.choice(BLADES[season]))
            if colour: tube([(x, y, 0), (x + .03 * k + .02, y + .03 * k, .07)], .008, colour, tip=.4)
    pull(path or f'{out}/manjimup-land-{season}.png', W, H, shadow=0, seed=3)

SPOTS = ((-.24, -.24), (.24, -.24), (0, 0), (-.24, .24), (.24, .24))
def tile(out, name):
    """The ground of a block after the fire, and a year later. No flame and no glow: grey, brown and quiet."""
    reset(); r = random.Random(7); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455; after = name == 'after'
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#8f7a66' if after else '#6f6259')
    for i in range(15): x, y = r.uniform(-.33, .33), r.uniform(-.33, .33); ball(r.uniform(.06, .11), (x, y, .018), r.choice(('#a08c76', '#85715f') if after else ('#a39a90', '#574a43', '#8d8278')), (1.3, 1, .10), rough=.35, size=.5, seed=i)
    for i in range(34 if after else 26):
        x, y = r.uniform(-.42, .42), r.uniform(-.42, .42); green = after and i % 4
        for k in (-1, 0, 1): tube([(x, y, .02), (x + .018 * k, y + .012 * k, .055 if green else .04), (x + .040 * k, y + .026 * k, .075 if green else .035)], .0095, r.choice(('#7fae45', '#98c25a')) if green else r.choice(('#33291f', '#4a3a2c')), tip=.35)
    pull(f'{out}/manjimup-tile-{name}.png', w, h, shadow=0, seed=11)

def singed(size):
    """For a while the trees are drawn with dark stems, and with brown leaves of which a third has gone."""
    q = random.Random(size); whole = trees.ball
    def ball_(rad, at, colour, *a, **k): return None if q.random() < .30 else whole(rad * q.uniform(.72, .95), at, q.choice((colour, colour, '#6e4a33')), *a, **k)
    trees.ball = ball_; trees.LEAF = {'hazel': {'scorched': '#a3754a'}, 'oak': {'scorched': '#875a3c'}}; trees.BARK = {'hazel': '#3d2f28', 'oak': '#33271f'}
def healed(): importlib.reload(trees)
def tree(out, name):
    kind, size = name.split('-'); singed(int(size)); trees.bake(out, kind, int(size), 'scorched'); healed(); os.replace(f'{out}/{name}-scorched.png', f'{out}/manjimup-{name}-scorched.png')

def carton(state, r):
    """The box that flies: white foam, silver foil, ice, and truffles on top. state is how many truffles, or None for shut."""
    foam, foil = '#f6f5f0', '#aebbc2'; a, b, h, t = .62, .43, .46, .075; out = []
    if state is None:
        out += [box((a * 2, b * 2, h), (0, 0, 0), foam), box((a * 2 + .05, b * 2 + .05, .13), (0, 0, h + .012), foam), box((a * 2 + .062, .15, .136), (0, 0, h + .012), '#d3a862'), box((a * 2 + .012, .15, .20), (0, 0, h - .19), '#d3a862')]
        return out
    out += [box((a * 2 - t * 2.2, b * 2 - t * 2.2, .08), (0, 0, .01), foam), *(box((t, b * 2, h), (x * (a - t / 2), 0, 0), foam) for x in (-1, 1)), *(box((a * 2 - t * 2, t, h), (0, y * (b - t / 2), 0), foam) for y in (-1, 1))]
    out.append(box((a * 2 - t * 2.1, b * 2 - t * 2.1, .10), (0, 0, .09), foil))
    # The foil is turned over the edge, and crumpled.
    for i in range(30): x, y = r.uniform(-a + .12, a - .12), r.uniform(-b + .12, b - .12); ball(r.uniform(.05, .09), (x, y, .18), r.choice((foil, '#dfe5e7', '#a9b4b9')), (1.2, 1, .45), rough=.4, size=.35, seed=i)
    for k in range(9): x = -a + .13 + k * (a * 2 - .26) / 8; out.append(box((.15, .10, .012), (x, -b + .035, h + .002), ('#dfe5e7', foil)[k % 2], rot=(.10 * (-1) ** k, .06, .1)))
    for x, y, z in ((-.36, .20, .20), (.38, .22, .20)): out.append(box((.27, .20, .10), (x, y, z), '#7fb7d2', rot=(.12, .05, .2 * x)))
    spots = [(-.12, -.12, .24, .150), (.20, -.10, .24, .135), (.02, .14, .25, .140), (-.36, -.12, .25, .130), (.42, -.12, .25, .120), (.22, .14, .27, .130), (-.22, .10, .29, .140), (.06, -.04, .42, .150), (-.24, -.10, .42, .135), (.34, .00, .42, .140), (-.08, .18, .43, .125), (-.42, .06, .40, .115), (.18, .18, .45, .115)][:state]
    for i, (x, y, z, rad) in enumerate(spots): truffle_shape(rad, (x, y, z), i + 2)
    # Its lid leans against the back.
    out.append(box((a * 2 + .04, b * 1.5, .10), (.02, b + .16, .31), '#e6e6df', rot=(1.15, 0, 0))); return out
def crate(out, name):
    reset(); stage(92, 84, 44, 58, px=50, elev=math.radians(36), azim=62, sun=(-1, .7, 2.2)); carton({'empty': 2, 'half': 6, 'full': 13, 'shut': None}[name], random.Random(3)); pull(f'{out}/manjimup-box-{name}.png', 92, 84, spp=40, seed=3, pitch=6, outline=2, shadow=.4)
def small(out, name):
    """The same box as it stands on the land. Its own picture, as the large one loses its outline when it is drawn so small."""
    reset(); stage(36, 34, 17, 24, px=19, elev=math.radians(36), azim=62, sun=(-1, .7, 2.2)); carton({'empty': 0, 'half': 6, 'full': 13, 'shut': None}[name], random.Random(3)); pull(f'{out}/manjimup-crate-{name}.png', 36, 34, spp=60, seed=3, pitch=6, outline=2, shadow=.4)

def evening(out):
    """The evening after the fire. Rain cloud, no sun, no flame: brown rows, green rows, the shed and the forest that still stand. Only a band of this picture is seen, from 286 to 595."""
    reset(); r = random.Random(5); w, h = 520, 210; stage(w, h, 260, 167, px=62, elev=math.radians(13), azim=90, scale=2, ground=False, sun=(-.7, .8, 1.6))
    prism([(-6, -4), (6, -4), (6, 4.1), (-6, 4.1)], .02, (0, 0, -.02), '#76824f'); prism([(-3.1 + r.uniform(-.1, .1), .15), (6, .10), (6, 2.1), (-2.6, 2.2)], .006, (0, 0, .001), '#75685d')
    for i in range(60): ball(r.uniform(.06, .16), (r.uniform(-2.7, 4.8), r.uniform(.25, 2.0), .008), r.choice(('#9b9187', '#5b4e46')), (1.6, 1, .10), rough=.3, seed=i)
    for x in (-4.3, -3.75, -3.2, -2.1, -1.5, -.95, -.4, .25, .8, 1.35, 1.9, 2.55, 3.1, 3.7, 4.2): y = 3.55 + r.uniform(-.2, .2); karri(x, y, (r.uniform(1.0, 1.22) + .14) * 48 + (y - x) * 26, r, .62); ball(.2, (x + .25, y - .1, .03), '#4f6d43', (1.4, 1, .8), rough=.3, seed=x)
    shed(-3.35, 2.35)
    for y, burnt in ((1.65, True), (.75, True), (-.25, False), (-1.2, False)):
        if burnt: singed(int(y * 10))
        for k in range(12): x = -2.3 + k * .78 + (.3 if y in (.75, -1.2) else 0) + r.uniform(-.05, .05); trees.tree(x if burnt else x - 2.1, y, .70, r, 'oak' if k % 5 == 3 else 'hazel', 'scorched' if burnt else 'summer')
        if burnt: healed()
    path = f'{out}/_evening.png'; pull(path, w, h, shadow=0, seed=9); front = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255; os.unlink(path)
    yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); c = lambda h: np.array(rgb(h)); t = smooth(.4, .6, (yy - 250) / 200 + np.sin((yy + wob * 26) * math.tau / 17) * .22)[..., None]; im = c('#8f979e') * (1 - t) + c('#c9b9ab') * t
    for y0, amp, col in ((408, 12, '#7f8c8c'), (430, 8, '#5f726a')):
        ridge = y0 + amp * np.sin(xx[0] / 130 + y0) - 7 * np.abs(np.sin(xx[0] / 11 + np.sin(xx[0] / 37))); below = yy - ridge[None, :]; m = smooth(-1, 1, below)[..., None]; im = im * (1 - m) + c(col) * m; e = smooth(3, 1.2, np.abs(below))[..., None] * .6; im = im * (1 - e) + c(INK) * e
    low = smooth(600, 640, yy)[..., None]; im = im * (1 - low) + c('#66704a') * low
    # Dusk lies over all that stands there.
    a = front[..., 3:]; dusk = front[..., :3] * c('#c9c3cc') * .98; at = 640 - front.shape[0]; part = im[at:at + front.shape[0]]; im[at:at + front.shape[0]] = part * (1 - a) + dusk * a
    Image.fromarray((im.clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/manjimup-sky-evening.png')

# The sky, the cloud and the light low down in it; forest far off and near, the paddock in front, and how much mist there is.
SKIES = {
    'spring': ('#a3c4d2', '#f0eee2', '#f3e6cf', '#9fb8b2', '#5d7c56', '#93b45a', .55), 'summer': ('#93c2d8', '#f3efe0', '#f5e8cc', '#9fb5ad', '#5f7a52', '#d0ba68', .25),
    'autumn': ('#a9c0ca', '#efe9dc', '#f3dfc4', '#a2b4ae', '#5c7652', '#b7ae60', .75), 'winter': ('#a7b9c1', '#e6e9e6', '#f0dcc6', '#a4b6b3', '#56724f', '#83a452', 1),
}
def sky(out, season):
    """Low ridges of nothing but forest. The nearest stands in a row of pale stems with mist at their feet, and there is a dam in the paddock before it."""
    *colours, much = SKIES[season]; high, cloud, warm, far, near, field = (np.array(rgb(c)) for c in colours); ink_ = np.array(rgb(INK)); white = np.array(rgb('#e9ebe4'))
    yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    # Showers have gone through: long rags of cloud, level below and torn above, over a pale strip of light.
    im = high * np.ones((SKY_H, SKY_W, 3)); t = smooth(.40, .60, (yy - 215) / 230 + np.sin((yy + wob * 9 + 5 * np.sin(xx / 210)) * math.tau / 19) * .13)[..., None]; im = im * (1 - t) + warm * t
    for cx, cy, wide, tall in ((250, 150, 330, 46), (800, 205, 380, 52), (420, 285, 300, 34), (930, 330, 250, 24), (90, 330, 200, 22)):
        u = (xx - cx) / wide; roof = tall * np.sqrt(np.clip(1 - u ** 2, 0, 1)) * (.72 + .28 * np.sin(xx / 31 + cx)) + wob * 10; up = cy + 6 * np.sin(xx / 90) - yy
        inside = smooth(-1, 2, np.minimum(up, roof - up)) * (np.abs(u) < 1); strokes = smooth(-.1, .2, np.sin((yy + wob * 18) * math.tau / 13) + smooth(0, tall * .5, up) * 1.3 - .25)
        k = (inside * (.35 + .65 * strokes))[..., None]; im = im * (1 - k) + cloud * k
    Image.fromarray((im[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/manjimup-sky-{season}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); rough = np.random.default_rng(8)
    for i, (y0, amp, tall) in enumerate(((402, 15, 6), (466, 17, 11))):
        ridge = y0 + amp * (np.sin(x / (210 + 50 * i) + i * 2.6 + 1) + .3 * np.sin(x / 77 + i)); crowns, at = np.zeros(SKY_W), -10.0
        while at < SKY_W: wide = rough.uniform(.8, 1.7) * tall; crowns = np.maximum(crowns, rough.uniform(.5, 1.1) * tall * np.sqrt(np.clip(1 - ((x - at) / wide) ** 2, 0, 1))); at += wide * rough.uniform(1, 1.7)
        below = yy - (ridge - crowns)[None, :]; wood = far * (.86 - .42 * i) + near * (.14 + .42 * i)
        # Crowns again, row under row, as short bows.
        bow = np.abs(np.sin((xx + 23 * np.floor(below / (tall * 2.1))) * math.pi / (tall * 3.1) + wob * 2)) ** .6 * tall * .8; line = smooth(2.4, 1.0, np.abs(np.mod(below, tall * 2.1) - tall * 1.4 + bow * .9)) * (below > tall)
        k = (line * (.16, .30)[i])[..., None]; body = wood * (1 - k) + ink_ * k
        veil = (smooth(.25, .8, below / (62, 92)[i] + np.sin((yy + wob * 20) * math.tau / 13) * .14 + wob * .2) * (.25 + .45 * much))[..., None]; body = body * (1 - veil) + white * veil
        hills = over(over(hills, body, smooth(-1, 1, below)), (ink_ * .4 + wood * .6, ink_ * .7 + wood * .3)[i], smooth(3.2, 1.3, np.abs(below)) * (.55, .8)[i])
    # The near forest, tree by tree. All of it is drawn large, and made small.
    K = 3; foot = 676 + 8 * np.sin(x / 140 + 1)
    masks = {n: Image.new('L', (SKY_W * K, 420 * K)) for n in ('dark', 'stem', 'crown')}; pens = {n: ImageDraw.Draw(m) for n, m in masks.items()}; TOP = 400; q = random.Random(4)
    def blob(n, cx, cy, a, b, fill=255): pens[n].ellipse([(cx - a) * K, (cy - b - TOP) * K, (cx + a) * K, (cy + b - TOP) * K], fill=fill)
    pens['dark'].polygon([(0, (foot[0] - TOP) * K)] + [(c * K, (590 + 8 * math.sin(c / 60) - TOP) * K) for c in range(0, SKY_W + 1, 8)] + [(c * K, (foot[min(c, SKY_W - 1)] - TOP) * K) for c in range(SKY_W, -1, -8)], fill=255)
    at = -8.0
    while at < SKY_W + 10:
        head = 548 + 16 * math.sin(at / 95) + q.uniform(-13, 13); base = foot[int(min(max(at, 0), SKY_W - 1))] - q.uniform(2, 12); lean = q.uniform(-5, 5); w = q.uniform(3.4, 6.2)
        pens['stem'].polygon([((at - w / 2) * K, (base - TOP) * K), ((at + w / 2) * K, (base - TOP) * K), ((at + lean + w * .28) * K, (head - TOP) * K), ((at + lean - w * .28) * K, (head - TOP) * K)], fill=255)
        for _ in range(6): blob('crown', at + lean + q.uniform(-20, 20), head + q.uniform(-6, 26), q.uniform(9, 16), q.uniform(6, 10))
        at += q.uniform(15, 30)
    def full(n, m=None): a = np.zeros((SKY_H, SKY_W)); a[TOP:TOP + 420] = np.asarray((m or masks[n]).resize((SKY_W, 420), Image.LANCZOS), np.float32) / 255; return a
    wide = lambda n: full(n, masks[n].filter(ImageFilter.MaxFilter(9)))
    dark = near * .62 + ink_ * .38; cuts = smooth(.1, .4, np.sin((yy * .9 + xx * .5 + wob * 14) * math.tau / 11))[..., None] * .30
    hills = over(hills, dark * (1 - cuts * .6) + ink_ * cuts * .6, full('dark')); hills = over(hills, ink_ * .9, wide('stem')); hills = over(hills, np.array(rgb('#ead9c0')), full('stem'))
    leaf = near * .85 + field * .15; hills = over(hills, ink_ * .85 + near * .15, wide('crown')); hills = over(hills, leaf * (1 - cuts) + ink_ * cuts, full('crown'))
    # Mist lies at the foot of the stems, in level strokes, and thins out over the paddock.
    below = yy - foot[None, :]; hills = over(hills, field, smooth(-2, 1, below))
    furrow = smooth(.75, .95, np.sin((below + wob * 16) * math.tau / 21)) * .16 * (below > 4); hills = over(hills, ink_, furrow)
    veil = np.exp(-((below + 6) / 26) ** 2) * smooth(-.5, .4, np.sin((yy + wob * 24) * math.tau / 12) + .35) * (.25 + .70 * much); hills = over(hills, white, veil)
    # The dam.
    turn = np.arctan2((yy - 742) / 17, (xx - 262) / 96); d = np.hypot((xx - 262) / 96, (yy - 742) / 17) / (1 + .10 * np.sin(2 * turn + .6) + .09 * np.sin(3 * turn + 2))
    # Red earth shows only on the far bank, where it is cut steep.
    bank = np.hypot((xx - 266) / 101, (yy - 737) / 18) / (1 + .10 * np.sin(2 * turn + .6) + .09 * np.sin(3 * turn + 2)); bank = np.where(turn < .1, bank, 9)
    hills = over(hills, ink_, smooth(1.07, 1.04, bank) * .8); hills = over(hills, np.array(rgb(EARTH)), smooth(1.03, 1.0, bank)); hills = over(hills, ink_, smooth(1.03, 1.0, d) * .8); hills = over(hills, high * .8 + white * .2, smooth(.99, .96, d))
    hills = over(hills, white, smooth(.97, .90, d) * smooth(.6, .9, np.sin((yy + wob * 6) * math.tau / 9)) * smooth(-.2, .4, np.sin(xx / 21 + yy / 5)) * .6)
    save(f'{out}/manjimup-hills-{season}.png', over(hills, np.array(rgb('#dfe3cc')), smooth(760, 1150, yy)))

def fence(out):
    """The back of the fence. Its own, as the shed is longer here, and two boxes stand beside the van."""
    fence_back(f'{out}/manjimup-fence-back.png', lambda: shed(-2.34, .95), (.55, .55, 1.86, 1.86), (.66, 1.66))

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: kind, _, rest = name.partition(':'); (lambda make: make(out, rest) if rest else make(out))({'land': land, 'sky': sky, 'strip': strip, 'tile': tile, 'tree': tree, 'box': crate, 'crate': small, 'evening': evening, 'fence': fence}[kind])
