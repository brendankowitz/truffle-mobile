"""The orchard: a slab of Gisborne cut out of the ground, with its layers showing. The blocks and trees are drawn on it by the game."""
import math, random, sys
from press import *
import press

GRASS = {'spring': '#9db866', 'summer': '#bdb55e', 'autumn': '#b3a25a', 'winter': '#98a681'}
# The camera looks from +x and -y: that corner is the front one, and (-x, +y) is the back.
W, H, OX, OY = 500, 500, 250, 236
X, Y = 4, 5                       # blocks each way
HX, HY = 2.62, 3.12               # half the slab

def sign_font():
    """Blender reads no woff2, so the game's own headline face is unpacked for it."""
    import os, tempfile
    from fontTools.ttLib import TTFont
    path = os.path.join(tempfile.gettempdir(), 'vollkorn-900.ttf')
    if not os.path.exists(path):
        f = TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../node_modules/@fontsource/vollkorn/files/vollkorn-latin-900-normal.woff2')); f.flavor = None; f.save(path)
    return path

def edge(r, z=0.0, inset=0.0):
    """The outline of the slab, a little ragged."""
    pts = []
    for (ax, ay), (bx, by) in zip(((-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)), ((HX, -HY), (HX, HY), (-HX, HY), (-HX, -HY))):
        n = 16
        for i in range(n):
            t = i / n; x, y = ax + (bx - ax) * t, ay + (by - ay) * t; k = noise.noise(Vector((x * 1.7, y * 1.7, z * 2.3))) * .11
            l = math.hypot(x, y); pts.append((x * (1 + (k - inset) / l), y * (1 + (k - inset) / l)))
    return pts

def layer(z0, z1, col, r, i0, i1):
    a, b = edge(r, z0, i0), edge(r, z1, i1); bm = bmesh.new(); lo = [bm.verts.new((x, y, z0)) for x, y in a]; hi = [bm.verts.new((x, y, z1)) for x, y in b]; n = len(a)
    bm.faces.new(lo[::-1]); bm.faces.new(hi)
    for i in range(n): bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    return press._obj(bm, col)

def poplar(x, y, h, season, r):
    leaf = {'spring': '#a9c05a', 'summer': '#5d8a45', 'autumn': '#e0b03c', 'winter': '#8d7458'}[season]
    cyl(.02, h * .3, (x, y, 0), '#6a5342', n=8)
    ball(.11 * h, (x, y, h * .58), leaf, (1, 1, 4.0), rough=.25, size=.35, seed=x + y)

def caravan(loc, turn):
    """Ferris's."""
    c = [box((.62, .34, .27), (0, 0, .09), '#e9dfc4'), box((.63, .35, .07), (0, 0, .14), '#8c6fa0'), box((.54, .30, .06), (0, 0, .36), '#e9dfc4', taper=.8),
         box((.13, .02, .11), (-.16, .175, .22), '#3c5563'), box((.11, .02, .23), (.1, .175, .10), '#7a4a35'), box((.02, .18, .10), (.312, 0, .22), '#3c5563'),
         cyl(.07, .03, (-.12, .17, .07), INK, rot=(-math.pi / 2, 0, 0)), cyl(.07, .03, (.14, .17, .07), INK, rot=(-math.pi / 2, 0, 0)), cyl(.018, .12, (-.18, -.05, .40), '#6b6259', n=8), tube([(.31, 0, .1), (.46, 0, .08)], .014, INK)]
    group(c, loc, (0, 0, turn))

def shed(loc, turn, wall='#a5492f', roof='#76706a'):
    s = [box((.62, .46, .30), (0, 0, 0), wall), prism([(-.27, 0), (.27, 0), (0, .17)], .70, (-.35, 0, .30), roof, rot=(math.pi / 2, 0, math.pi / 2)),
         box((.02, .18, .22), (.315, .05, 0), '#5a3a2b'), box((.02, .10, .09), (.315, -.14, .13), '#f0d58a'), box((.16, .02, .10), (-.1, .235, .13), '#f0d58a')]
    group(s, loc, (0, 0, turn))

def land(out, season):
    reset(); r = random.Random(4); g = GRASS[season]
    # The one hinted ground plane is not wanted: the slab hangs over nothing.
    stage(W, H, OX, OY, ground=False)
    for z0, z1, col, i0, i1 in ((-.10, 0, g, .02, 0), (-.42, -.10, '#5b4131', .05, .02), (-.80, -.42, '#9a6b43', .10, .05), (-1.18, -.80, '#c9a66b', .17, .10), (-1.50, -1.18, '#e6dcc0', .30, .17)): layer(z0, z1, col, r, i0, i1)
    for _ in range(54):
        # Stones and roots in the cut, on the two sides that can be seen.
        a = r.uniform(-1, 1); z = -r.uniform(.5, 1.4); back = .02 + max(0, -z - .4) * .13; col = r.choice(['#d8cba9', '#7d6a55', '#f0e8d2'])
        ball(r.uniform(.03, .075), (HX - back, a * HY * .93, z) if r.random() < .5 else (a * HX * .93, -HY + back, z), col, (1.2, 1.2, .8), rough=.3, seed=a)
    for _ in range(26):
        a = r.uniform(-.93, .93); side = r.random() < .5; d = r.uniform(.2, .62); s = r.uniform(-.16, .16)
        p = (lambda u, z: (HX + .01, a * HY + u, z)) if side else (lambda u, z: (a * HX + u, -HY - .01, z))
        tube([p(0, -.08), p(s, -.08 - d * .5), p(s * .4, -.08 - d)], .013, '#ead9b0', tip=.3)
        tube([p(s * .8, -.08 - d * .4), p(s * 1.7, -.08 - d * .8)], .008, '#ead9b0', tip=.3)
    # The rise behind, and the shelter belt on it.
    for x, y, s, h in ((-2.35, 2.85, .60, .55), (-2.62, 1.95, .45, .34), (-1.35, 3.08, .55, .42), (-.35, 3.14, .40, .24)): ball(s, (x, y, -.08), g, (1, 1, h / s), rough=.12, seed=x)
    for x, y, h in ((-2.50, 2.50, 1.05), (-2.46, 2.86, 1.3), (-2.12, 3.02, 1.15), (-1.74, 3.04, .95), (-2.58, 2.14, .9)): poplar(x, y, h, season, r)
    shed((-2.34, .95, 0), 0); caravan((1.05, 2.86, 0), math.pi)
    for i in range(3): box((.10, .30, .05), (-2.20 - i * .13, 1.55, 0), '#c49a5a')
    for i in range(9):
        t = i / 8; ball(.10, (2.38, -2.7 + t * 5.3, -.03), '#d9c79a', (1.1, 1.6, .35), rough=.2, seed=i)
    for _ in range(90):
        x, y = r.uniform(-HX, HX) * .98, r.uniform(-HY, HY) * .98
        if abs(x) < 2.08 and abs(y) < 2.58: continue
        for k in (-1, 0, 1): tube([(x, y, 0), (x + .03 * k, y + .03 * k, .08)], .008, '#5e7a3c' if season != 'summer' else '#8a8440', tip=.4)
    pull(f'{out}/land-{season}.png', W, H, shadow=0, seed=3)

# The rails hang above the ground, and what hangs is higher up on the picture. So on the ground the fence is nearer to the blocks at the back than in front, and as much bare grass is seen on all four sides.
RAILS, POST, CLEAR = (.05, .13), .155, 7.0             # how high they are, and how many pixels of grass are seen between the blocks and the rails
DOWN, UP = 52, 46.6                                    # pixels for one block outwards, and for one upwards
EDGE, THICK = (X / 2 - .045, Y / 2 - .045), .02        # where the blocks end, and how high their ground lies
near, far = (CLEAR + RAILS[-1] * UP) / DOWN, (CLEAR + (THICK - RAILS[0]) * UP) / DOWN
FRONT, BACK = (round(EDGE[0] + near, 3), round(-EDGE[1] - near, 3)), (round(-EDGE[0] - far, 3), round(EDGE[1] + far, 3))
GAP = .35                                              # half the way through it

def post(x, y, wide=.05, high=POST): box((wide, wide, high), (x, y, 0), '#c9a877')
def rails(ax, ay, bx, by):
    for z in RAILS: tube([(ax, ay, z), (bx, by, z)], .007, '#8f8578', smooth=False)
def posts(ax, ay, bx, by):
    n = round(math.dist((ax, ay), (bx, by)) / .5)
    for i in range(n + 1): post(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)

def fence_back(path, building=lambda: shed((-2.34, .95, 0), 0), side=(.66, .73, 1.17, 1.33), van=(.66, 1.54)):
    """The building stands in the line of the fence, and its end wall looks onto the orchard. side is, along the fence, the last post before it, where the rails go into its walls, and the first post after it. It is not drawn, but what goes on behind it is hidden. The rails go on before the caravan, below its door, and van is the last post before it and the first after it."""
    reset(); stage(W, H, OX, OY, ground=False); (x, y), before, near, far, after = BACK, *side
    posts(x, FRONT[1], x, before); rails(x, FRONT[1], x, near); rails(x, far, x, y); posts(x, after, x, y)
    posts(x, y, van[0], y); posts(van[1], y, FRONT[0], y); rails(x, y, FRONT[0], y)
    others = set(bpy.data.objects); building()
    for one in set(bpy.data.objects) - others: one.is_holdout = True
    pull(path, W, H, shadow=0, seed=6)

def fence(out):
    """Drawn over the land once it is paid for. The back goes behind the trees, the front before them. In front on the left there is a way through, round the middle lane, and what closes it is a picture of its own."""
    x, y = FRONT
    def front():
        posts(x, y, x, BACK[1]); rails(x, y, x, BACK[1])
        for corner, end in ((BACK[0], -GAP - .045), (x, GAP + .045)):
            # The stout ones stand on either side of the way through.
            post(end, y, .09, .20); n = round(abs(corner - end) / .5)
            for i in range(n): post(corner + (end - corner) * i / n, y)
            rails(corner, y, end, y)
    def leaf(at, turn):
        """Hangs on the post at the right, which is on the side that nobody walks along."""
        long = 2 * GAP - .07; wood = '#c9a877'; low, high = RAILS[0], RAILS[-1]
        group([box((.04, .035, high + .005), (-u, 0, .02), wood) for u in (.02, long - .02)] + [tube([(0, 0, z), (-long, 0, z)], .012, wood, smooth=False) for z in RAILS] + [tube([(-.02, 0, low), (.02 - long, 0, high)], .011, wood, smooth=False)], at, (0, 0, turn))
    # Open it lies along the fence outside, as straight out it would reach over the edge of the land.
    fence_back(f'{out}/fence-back.png')
    for name, draw in (('front', front), ('gate-shut', lambda: leaf((GAP - .035, y, 0), 0)), ('gate-open', lambda: leaf((GAP + .05, y - .065, 0), math.radians(168)))):
        reset(); stage(W, H, OX, OY, ground=False); draw()
        pull(f'{out}/fence-{name}.png', W, H, shadow=0, seed=6)

def irrigation(out):
    """The pipes lie in the lanes, and round the outside under the edge of the blocks, so that the grass before the fence stays bare. One goes under the fence to the tank."""
    reset(); stage(W, H, OX, OY, ground=False); main, end = -1.92, 2.42
    cyl(.24, .40, (-2.36, -.32, 0), '#5d8f94'); cyl(.25, .05, (-2.36, -.32, .40), '#3f6a70', r2=.05)
    for y in (-end, -1.5, -.5, .5, 1.5, end): tube([(main, y, .015), (1.92, y, .015)], .012, '#3f6a70', smooth=False)
    tube([(main, -end, .015), (main, end, .015)], .016, '#3f6a70', smooth=False); tube([(-2.2, -.5, .015), (main, -.5, .015)], .016, '#3f6a70', smooth=False)
    pull(f'{out}/irrigation.png', W, H, shadow=0, seed=6)

def letters(text, size, mat, gap, font):
    """Each letter by itself, all the same distance apart: how far along it stands, and the letter, which has its middle where it is put."""
    made = []; at = 0
    for one in text:
        o = words(one, size, (0, 0, 0), mat, rot=(math.pi / 2, 0, math.pi), font=font); bpy.context.view_layer.update(); xs, ys = [[v[i] for v in o.bound_box] for i in (0, 1)]
        o.location = ((min(xs) + max(xs)) / 2, 0, -(min(ys) + max(ys)) / 2); wide = max(xs) - min(xs); made.append((at + wide / 2, o)); at += wide + gap
    return [(x - (at - gap) / 2, o) for x, o in made]

def gate(out, state):
    """The name on the gate. It faces whoever comes in."""
    reset(); w, h, ox, oy = 150, 104, 75, 84; stage(w, h, ox, oy, azim=-90, elev=math.radians(12), px=118, ground=False)
    if state == 'old': neglected()
    else:
        for x in (-.52, .52): box((.07, .07, .62), (x, 0, 0), '#6d5038')
        group([box((1.06, .05, .25), (0, .05, -.125), '#8a5a35'), words('TRUFFLEWICK', .155, (0, .082, .0), '#f4eedd', rot=(math.pi / 2, 0, math.pi), font=sign_font())], (0, 0, .47))
        for x in (-.52, .52): ball(.055, (x, 0, .65), '#d9a23a')
        for i in range(5): ball(.05, (-.55 + .03 * i, .08, .04 + .02 * (i % 2)), ['#5f8f3c', '#b8662c'][i % 2], rough=.4, seed=i)
    pull(f'{out}/gate-{state}.png', w, h, shadow=0, seed=9, hatch=.3 if state == 'old' else 1)

def neglected():
    """Nobody has looked after it for years, but the name can still be read. Whoever looks at it has +x on their left."""
    grey, moss, green = '#a89d8a', ('#7f9148', '#94a556', '#6c7f3e'), ('#5f7f3a', '#789647')
    box((.07, .07, .62), (-.52, 0, 0), '#7d7263'); box((.07, .07, .62), (.52, 0, 0), '#7d7263', rot=(0, .05, 0))
    board = [box((1.06, .05, .25), (0, .05, -.125), grey)]
    for i, (x, o) in enumerate(letters('TRUFFLEWICK', .138, '#40322a', .014, sign_font())):
        if i != 4: board.append(group([o], (-x, .082, .03))); continue
        # This one hangs from its last nail. The wood behind it never saw the sun.
        board.append(group([o], (-x + .002, .09, -.042), (0, math.radians(-24), 0)))
        board.append(group([letters('F', .138, '#cfc6b2', 0, sign_font())[0][1]], (-x, .0665, .03)))
        board += [ball(.007, (-x + .018, .078, .058), INK), ball(.009, (-x + .006, .105, -.012), '#d8d0c0')]
    # A split, from the end inwards.
    board.append(prism([(.531, -.075), (.531, -.092), (.43, -.088)], .004, (0, .079, 0), INK, rot=(math.pi / 2, 0, 0)))
    for i, (x, r) in enumerate(((.47, .034), (.42, .042), (.36, .030), (.10, .026), (.05, .034), (-.01, .024))): board.append(ball(r, (x, .055, .125), moss[i % 3], (1.35, .9, .62), rough=.25, size=.5, seed=i))
    group(board, (0, 0, .47), (0, math.radians(7), 0))
    for i, (x, z, r) in enumerate(((.555, .02, .036), (.51, .03, .046), (.46, .015, .032), (.53, .07, .028))): ball(r, (x, .045, z), moss[i % 3], (1.2, .9, .8), rough=.25, size=.5, seed=i + 9)
    # A vine goes up the other post, round it, and over the corner of the board.
    turn = [(-.52 + .055 * math.sin(i * 1.25), .06, i * .05) for i in range(9)]; over = [(-.55, .09, .46), (-.515, .09, .55), (-.50, .10, .635), (-.45, .09, .672), (-.38, .09, .66), (-.32, .09, .632)]
    tube(turn + over, .009, '#5c5a34', tip=.6)
    for i, (x, y, z) in enumerate((turn + over)[1:]):
        if z in (.55, .672): continue   # clear of the K, and of the bend
        side = 1 if i % 2 else -1; leaf = [(0, 0), (.022, .018), (.020, .038), (0, .062), (-.020, .038), (-.022, .018)]
        prism(leaf, .006, (x, y + .012, z), green[i % 2], rot=(math.pi / 2, side * 1.1, 0))

def tile(out, name):
    """What lies on one block, under its trees."""
    reset(); r = random.Random(name); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    base = {'bare': '#8a6a48', 'lime1': '#a48c68', 'lime2': '#c4b594', 'lime3': '#e8e0c8', 'planted': '#8f9a5a', 'weedy': '#6f8a3e'}.get(name, '#8a6a48')
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), base)
    if name in ('bare', 'lime1', 'lime2', 'lime3'):
        for i in range(7): tube([(-s + .04, -s + .07 + i * .13, .02), (0, -s + .07 + i * .13 + r.uniform(-.01, .01), .035), (s - .04, -s + .07 + i * .13, .02)], .020, base)
    if name.startswith('lime'):
        for _ in range(9 * int(name[-1])): ball(r.uniform(.012, .03), (r.uniform(-.4, .4), r.uniform(-.4, .4), .03), '#fffaf0', (1, 1, .4))
    if name in ('planted', 'weedy'):
        for _ in range(60 if name == 'weedy' else 16):
            x, y = r.uniform(-.42, .42), r.uniform(-.42, .42); k = 1.7 if name == 'weedy' else 1
            tube([(x, y, .02), (x + r.uniform(-.03, .03), y + r.uniform(-.03, .03), .02 + .05 * k)], .008, r.choice(['#4c6b2e', '#7d9a45']), tip=.3)
    pull(f'{out}/tile-{name}.png', w, h, shadow=0, seed=11)

def brule(out):
    """A bare, burnt ring round each tree, where truffle has taken the ground for itself."""
    reset(); r = random.Random(2); w, h = 92, 60; stage(w, h, 46, 30, ground=False)
    for x, y in ((-.24, -.24), (.24, -.24), (0, 0), (-.24, .24), (.24, .24)):
        prism([((.165 + r.uniform(-.012, .012)) * math.cos(math.tau * i / 22), (.165 + r.uniform(-.012, .012)) * math.sin(math.tau * i / 22)) for i in range(22)], .024, (x, y, 0), '#cfa873')
        for _ in range(5): ball(.014, (x + r.uniform(-.12, .12), y + r.uniform(-.12, .12), .03), '#7a5336', (1, 1, .5))
    pull(f'{out}/brule.png', w, h, shadow=0, seed=12)

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, _, rest = name.partition('-')
        {'land': land, 'gate': gate, 'tile': tile}[kind](out, rest) if rest else {'fence': fence, 'irrigation': irrigation, 'brule': brule}[kind](out)
