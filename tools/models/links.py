"""The orchard under the golf course, at night. First looks only: nothing of it is in the game."""
import math, random, sys
from press import *
import press, trees
from land import layer, edge, W, H, OX, OY, HX, HY

# Night is mixed into the colours, not laid over them: blue greens of a middle depth, so that the ink still reads on them in daylight.
ROUGH, FAIR, MOWN, GREEN, SAND = '#3d6f70', '#5b9788', '#6dab97', '#93cdaa', '#e9dcb4'
LEAVES, BARK, LAMP, CHALK = ('#2c5a68', '#356a72', '#274f60'), '#7a6a78', '#ffc453', '#f4f1e6'
FREE = {0, 4, 5, 8, 9, 10, 14, 18}   # where nothing is planted, and the fairway shows

def golf(r, loc, seed=0, mud=0.0, fine=5, col=CHALK):
    """A ball with real dimples. Mud covers the lower part of it, and never so much that no white is left."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=fine, radius=1); n = 170
    pits = [Vector((math.sqrt(1 - z * z) * math.cos(i * 2.39996 + seed), math.sqrt(1 - z * z) * math.sin(i * 2.39996 + seed), z)) for i in range(n) for z in (1 - 2 * (i + .5) / n,)]
    for v in bm.verts:
        d = v.co.normalized(); near = max(d.dot(p) for p in pits); far = math.acos(min(1, near)); v.co = d * r * (1 - .075 * max(0, 1 - (far / .100) ** 2))
    o = press._obj(bm, col, loc, sharp=80); o.data.materials.append(ink('#8a6549')); o.data.materials.append(ink('#d8d3c5'))
    # Each dimple is a shade darker at its bottom, or a print as small as this loses them all.
    if fine > 5:
        for f in o.data.polygons: f.material_index = 2 if max(f.center.normalized().dot(p) for p in pits) > math.cos(.072) else 0
    if mud:
        for f in o.data.polygons: f.material_index = 1 if f.center.z / r + .5 * noise.noise(f.center / r * 2.2 + Vector((seed, 3, 1))) < -1 + 2 * mud else f.material_index
    return o

def blob(x, y, a, b, seed, turn=0.0, n=40):
    """A kidney, as a bunker or a green is cut."""
    out = []
    for i in range(n):
        t = math.tau * i / n; k = 1 + .16 * math.sin(2 * t + seed) + .08 * math.sin(3 * t + seed * 2); u, v = a * k * math.cos(t), b * k * math.sin(t); out.append((x + u * math.cos(turn) - v * math.sin(turn), y + u * math.sin(turn) + v * math.cos(turn)))
    return out

def flat(points, z, col): prism(points, .006, (0, 0, z), col)

def clubhouse(loc):
    """Long and low, with a porch. Two windows are lit: somebody is still up."""
    x, y = loc; box((.34, 1.24, .30), (x, y, 0), '#b9bccb'); prism([(-.25, 0), (.25, 0), (0, .24)], 1.36, (x, y + .68, .29), '#4d4a66', rot=(math.pi / 2, 0, 0))
    for v in (-.42, -.14, .40): box((.012, .15, .13), (x + .172, y + v, .10), LAMP if v != -.14 else '#55607a')
    box((.014, .13, .22), (x + .172, y + .13, 0), '#6b4a4e')

def lantern(x, y, high=.80):
    for k, col in ((.58, '#8fb984'), (.34, '#c9d184')): flat(blob(x, y, k * .52, k * .9, 1), .010 + (.58 - k) * .02, col)
    tube([(x, y, 0), (x, y, high), (x + .10, y - .10, high + .04)], .018, BARK, smooth=False); u, v, z = x + .10, y - .10, high - .24
    cyl(.078, .15, (u, v, z), LAMP, n=14); cyl(.090, .022, (u, v, z - .022), INK, n=14); cyl(.096, .06, (u, v, z + .15), INK, r2=.022, n=14)

def land(out, trees_too):
    reset(); r = random.Random(23); stage(W, H, OX, OY, ground=False, sun=(.9, .2, 1.9))
    for z0, z1, col, i0, i1 in ((-.08, 0, ROUGH, .02, 0), (-.34, -.08, '#4b3d55', .05, .02), (-.80, -.34, '#655070', .11, .05), (-1.18, -.80, '#82698a', .17, .11), (-1.50, -1.18, '#a58aa4', .24, .17)): layer(z0, z1, col, r, i0, i1)
    def cut(a, z, side): back = .02 + max(0, -z - .2) * .19; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    # What gives the place away: the ground is full of lost balls.
    for i in range(34): z = -r.uniform(.17, 1.28); ball(.052, [c + d for c, d in zip(cut(r.uniform(-.97, .97), z, i % 2), (.03 * (i % 2), -.03 * (1 - i % 2), 0))], CHALK)
    for _ in range(26): z = -r.uniform(.3, 1.3); ball(r.uniform(.016, .034), cut(r.uniform(-1, 1), z, r.random() < .5), '#b9a3b6', (1.3, 1.3, .8), rough=.3, seed=z * 40)
    # The fairway is mown in bands, and the bands run between the trees.
    for i in range(10): y = -2.62 + i * .524; flat([(-2.1, y), (2.1, y), (2.1, y + .524), (-2.1, y + .524)], .001, (FAIR, MOWN)[i % 2])
    flat(blob(-2.14, 2.72, .46, .36, 1.1, -.6), .008, GREEN); flat(blob(-1.10, 2.90, .34, .13, 2.0), .004, SAND); flat(blob(2.36, .62, .13, .42, .4), .004, SAND); flat(blob(.95, -2.86, .46, .13, 2.6), .004, SAND)
    cyl(.045, .004, (-2.12, 2.74, .013), INK, n=18); tube([(-2.12, 2.74, 0), (-2.12, 2.74, 1.30)], .020, CHALK); prism([(0, 0), (.52, .15), (0, .30)], .02, (-2.12, 2.74, .98), '#e2533f', rot=(math.pi / 2, 0, math.radians(18)))
    clubhouse((-2.38, .55)); lantern(2.34, -2.52)
    for x, y in ((-.15, 2.84), (.5, 2.98), (1.3, 2.82), (2.0, 2.9), (2.42, 1.9), (2.45, -.9), (2.3, -1.7), (-.6, -2.9), (-1.8, -2.8), (-2.4, -1.3), (2.38, .5), (.8, -2.84), (-2.0, 2.45)): ball(.042, (x, y, .045), CHALK)
    for x, y, big in ((.15, 3.0, .15), (.85, 2.98, .12), (1.7, 3.0, .17), (2.48, 2.7, .15), (2.5, 1.4, .10), (-2.46, -.5, .14), (-2.44, -2.2, .11), (-2.3, -2.95, .13)): ball(big, (x, y, .04), r.choice(LEAVES), (1.1, 1.1, .8), rough=.4, size=.3, seed=x * 3)
    if trees_too:
        for b in range(20):
            x0, y0 = (b % 4 - 1.5) * 1.05, (2 - b // 4) * 1.05
            if b in FREE:
                for _ in range(2): ball(.042, (x0 + r.uniform(-.35, .35), y0 + r.uniform(-.35, .35), .045), CHALK)
                continue
            for u, v in trees.SPOTS:
                trees.LEAF['oak']['summer'] = r.choice(LEAVES); trees.BARK['oak'] = BARK; trees.tree(x0 + u, y0 + v, .60 * r.uniform(.9, 1.1), r, 'oak', 'summer')
    pull(f'{out}/links-land.png', W, H, shadow=0, seed=3)

def one(out, name):
    """The ball and the truffle, as they come out of the ground."""
    reset(); stage(120, 120, 60, 64, px=88, elev=math.radians(28), azim=-90, scale=3, sun=(-1, .8, 1.5), ground=False); golf(.50, (0, 0, 0), 2, {'clean': 0, 'muddy': .34}[name], fine=7); pull(f'{out}/links-ball-{name}.png', 120, 120, spp=32, shadow=0, seed=4, pitch=6, turn=(.30, .62), hatch=.6)

def dug(out, what):
    """A hole with the earth thrown round it, as the light of the lantern finds it, and what came out of it."""
    import things
    reset(); stage(64, 56, 32, 32, px=52, elev=math.radians(48), ground=False, scale=4); r = random.Random(7)
    if what == 'lantern':
        cyl(.19, .05, (0, 0, 0), '#4a4048', n=18); cyl(.175, .34, (0, 0, .05), LAMP, n=18); cyl(.08, .20, (0, 0, .10), '#fff0c0', n=12); cyl(.19, .04, (0, 0, .39), '#4a4048', n=18); cyl(.15, .09, (0, 0, .43), '#4a4048', r2=.05, n=18); tube([(-.15, .15, .42), (-.12, .12, .66), (.12, -.12, .66), (.15, -.15, .42)], .018, INK)
        for a in range(4): cyl(.012, .34, (.18 * math.cos(a * 1.57), .18 * math.sin(a * 1.57), .05), INK, n=6)
    else:
        prism(blob(0, 0, .36, .33, 1), .01, (0, 0, 0), '#4b3326')
        for i in range(34): a = i * 2.4; d = r.uniform(.33, .50); ball(r.uniform(.035, .095), (d * math.cos(a), d * math.sin(a), .02), r.choice(('#8a6549', '#775238', '#9c7856')), (1.1, 1.1, .8), rough=.4, size=.4, seed=i)
        if what == 'ball': golf(.215, (0, 0, .17), 2, .22, fine=5)
        else: things.truffle_shape(.25, (0, 0, .17), 2)
    pull(f'{out}/links-dug-{what}.png', 64, 56, shadow=0, seed=4, pitch=6, turn=(.45, .8))

if __name__ == '__main__':
    for name in sys.argv[2:]: land(sys.argv[1], name == 'land') if name in ('land', 'bare') else (one if name in ('clean', 'muddy') else dug)(sys.argv[1], name)
