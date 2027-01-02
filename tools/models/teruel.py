"""The eighth orchard, on the high plain near Teruel in Spain: dark evergreen oaks in straight rows on bare earth, and the traps that are set for what eats the truffle.

The slab, the blocks and the shed have the places of Gisborne's land and shed. docs/plans/looks.md tells what the look goes back to.
Usage: teruel.py <out dir> <land:<season> | sky:<season> | oak:<season> | tile:raked | tile:frost | tile:weedy | brule | fence | trap:0 ... trap:3 | flag:1 | flag:2 | flag:3 | truffle:spoiled | forecast:cold|mild|warm | gilded | hunt:oak | hunt:ground | nest> ...
"""
import math, random, sys
from press import *
import press
from land import HX, HY, W, H, OX, OY, edge, fence_back, layer
from living import over, save, W as SKY_W, H as SKY_H, BACK

EARTH = {'spring': '#d8b48d', 'summer': '#dfb38e', 'autumn': '#d6ad86', 'winter': '#e3d8d0'}
HERB = {'spring': ('#a3a67a', '#b9a6b4'), 'summer': ('#c2a765', '#b3a47e'), 'autumn': ('#b59a6a', '#a8967c'), 'winter': ('#a79e8c', '#c3bdb0')}
# A holm oak is green all the year. Only its young leaves are paler, and frost greys it.
LEAF = {'spring': ('#5c7650', '#6d8658', '#4f6647'), 'summer': ('#4b6146', '#577050', '#40543d'), 'autumn': ('#4a5d44', '#55694c', '#3f513b'), 'winter': ('#5d7567', '#8fa398', '#4a6053')}
BARK, SILVER, NEEDLE = '#5b5148', '#cfc9bd', ('#7d9a94', '#8ba7a0', '#6e8b86')
STONE = ('#f1ead9', '#e6dcc6', '#d9ccb3')
CLAY, WOOD = '#bd6a45', '#a98a66'
RAG = ('#f6ecd4', '#dfa545', '#b93a28')   # light, middle and dark, so that they differ without any colour too

def oak(x, y, size, r, season):
    """Several thin trunks from one foot, and low on them a wide dense crown, more a great bush than a tree."""
    for i, a in enumerate((-2.35, -1.2, .2, 1.1)):   # spread across the picture, with daylight between them
        u = (-.13, -.04, .05, .14)[i] + r.uniform(-.015, .015); c, t = u * .7071, r.uniform(-.03, .03)
        tube([(x + c * .35 * size, y + c * .35 * size, -.01), (x + (c + t) * size, y + (c - t) * size, .20 * size), (x + (c * 1.7 + t) * size, y + (c * 1.7 - t) * size, .44 * size)], .021 * size + .004, BARK, tip=.75)
    leaf = LEAF[season]; z = .58 * size; turn = r.uniform(0, math.tau)
    ball(.29 * size, (x, y, z), leaf[0], (1, 1, .74), rough=.22, size=.30, seed=r.random() * 9)
    for i in range(7): a = math.tau * i / 7 + turn + r.uniform(-.25, .25); far = r.uniform(.20, .28); ball(r.uniform(.11, .17) * size, (x + far * size * math.cos(a), y + far * size * math.sin(a), z + r.uniform(-.07, .05) * size), leaf[i % 3], (1.1, 1.1, .82), rough=.34, size=.30, seed=i + r.random() * 9)
    for i in range(3): a = math.tau * i / 3 + turn; far = r.uniform(.07, .15); ball(r.uniform(.12, .16) * size, (x + far * size * math.cos(a), y + far * size * math.sin(a), z + r.uniform(.12, .19) * size), leaf[(i + 1) % 3], (1.1, 1.1, .8), rough=.34, size=.30, seed=i + r.random() * 9)

def block(out, season):
    """Three stand for a block, as far from those next door as from each other, so that the rows run straight through the whole orchard. The fourth place, in front, is free: there the trap stands, and nothing hides it."""
    reset(); r = random.Random(8); stage(110, 112, 52, 82)
    for x, y, size in ((-.25, .25, .50), (-.25, -.25, .55), (.25, .25, .52)): oak(x, y, size, r, season)
    pull(f'{out}/teruel-oak-{season}.png', 110, 112, seed=6)

def stone(x, y, r, wide, z=0): ball(wide, (x, y, z), r.choice(STONE), (1.3, 1.0, .6), rough=.25, size=.7, seed=x * 9 + y * 5, rot=(0, 0, r.uniform(0, 3)))

def tile(out, how):
    """Bare and raked, as the growers keep it, with white stones that come up every year. frost: rime lies in the furrows. weedy: nobody has raked it this year, and thin dry stalks stand on it, so few that the earth shows everywhere."""
    reset(); r = random.Random(3); w, h, s = 92, 60, .455; stage(w, h, 46, 30, ground=False)
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#cdae9c' if how == 'frost' else '#cf9a72')
    for k in range(9 if how != 'weedy' else 0):
        x = -.40 + .10 * k; tube([(x + r.uniform(-.006, .006), -.43 + .86 * i / 10, .018) for i in range(11)], .011, ('#e4bd97', '#b9805a')[k % 2 == 0] if how == 'raked' else ('#f6f4f0', '#eae4de')[k % 2])
    for _ in range(26): stone(r.uniform(-.42, .42), r.uniform(-.42, .42), r, r.uniform(.010, .022), .025)
    for _ in range(30 if how == 'weedy' else 0):
        x, y = r.uniform(-.38, .38), r.uniform(-.38, .38)
        for _ in range(r.choice((2, 3))): a, b = r.uniform(-.07, .07), r.uniform(-.07, .07); tube([(x, y, .02), (x + a * .4, y + b * .4, .08), (x + a, y + b, r.uniform(.15, .24))], .0095, r.choice(['#7f8a4a', '#9a9354', '#c2ad6c']), tip=.4)
    pull(f'{out}/teruel-tile-{how}.png', w, h, shadow=0, seed=11)

def brule(out, _):
    """The ground that truffle has taken for itself. On bare earth a pale patch with a line round it reads as a loaf, so here it is darker than the rest, without a line, and it fades out."""
    from PIL import ImageFilter
    reset(); r = random.Random(2); w, h = 92, 60; stage(w, h, 46, 30, ground=False); path = f'{out}/teruel-brule.png'
    for x, y in ((-.25, .25), (-.25, -.25), (.25, .25)): prism([((.215 + r.uniform(-.015, .015)) * math.cos(math.tau * i / 22) + x, (.215 + r.uniform(-.015, .015)) * math.sin(math.tau * i / 22) + y) for i in range(22)], .024, (0, 0, 0), '#a8744f')
    pull(path, w, h, shadow=0, seed=12); im = Image.open(path).convert('RGBA'); a = im.getchannel('A').filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(5)); im.putalpha(a.point(lambda v: round(v * .72))); im.save(path)

def shed(x, y):
    """Long and low, of ochre stone, under a roof of tiles that is nearly flat."""
    r = random.Random(4); long, deep, high = 1.62, .40, .215; s = [box((deep, long, high), (0, 0, 0), '#d9b27e')]
    for _ in range(44): b, z = r.uniform(-long / 2 + .05, long / 2 - .05), r.uniform(.02, high - .05); s.append(box((.012, r.uniform(.05, .09), .030), (deep / 2 + .002, b, z), r.choice(('#e6c795', '#c79c69', '#edd7ad'))))
    for _ in range(9): a, z = r.uniform(-deep / 2 + .04, deep / 2 - .04), r.uniform(.02, high - .05); s.append(box((r.uniform(.05, .08), .012, .030), (a, -long / 2 - .002, z), r.choice(('#e6c795', '#c79c69'))))
    s.append(box((deep + .07, long + .08, .022), (0, 0, high), '#9d5a3c', rot=(0, .11, 0)))
    for k in range(19): b = -long / 2 + long * k / 18; s.append(tube([(-deep / 2 - .03, b, high + .052), (deep / 2 + .03, b, high + .004)], .017, ('#c98058', '#b96f4a', '#d69470')[k * 7 % 3], smooth=False))
    for b, wide in ((-.52, .17), (.06, .17), (.56, .11)): s += [box((.016, wide, .165 if wide > .12 else .075), (deep / 2 + .004, b, 0 if wide > .12 else .085), '#4d6b73'), box((.020, wide + .05, .020), (deep / 2 + .004, b, .165), '#8a6a4c')]
    group(s, (x, y, 0))

def old_juniper(x, y, size, r, lean=1):
    """Hundreds of years old: a thick twisted trunk, one half dead and silver, and the living half blown to the side."""
    at = lambda u, v, z: (x + u * size * .7071, y + u * size * .7071, z * size)   # all of it is spread across the picture
    tube([at(0, 0, -.02), at(.05 * lean, 0, .14), at(-.03 * lean, 0, .28), at(.06 * lean, 0, .44)], .075 * size, SILVER, tip=.7); cyl(.12 * size, .05 * size, (x, y, 0), '#b9b3a6', r2=.08 * size, n=9)
    for u, z in ((.012, .10), (-.022, .22)): tube([at(u * lean, 0, z), at((u + .05) * lean, 0, z + .16)], .016 * size, '#8f887b', tip=.5)
    for path in (((.02, .30), (-.14, .48), (-.20, .70), (-.16, .88)), ((-.15, .50), (-.30, .58), (-.38, .72)), ((-.19, .68), (-.30, .80)), ((.05, .42), (.02, .66), (.08, .86))): tube([at(u * lean, 0, z) for u, z in path], .034 * size, SILVER, tip=.25)
    for path in (((.05, .42), (.20, .52), (.38, .56)), ((.05, .44), (.16, .64), (.30, .72))): tube([at(u * lean, 0, z) for u, z in path], .036 * size, '#a79d8e', tip=.5)
    for i, (u, z, big) in enumerate(((.20, .56, .085), (.34, .55, .100), (.50, .58, .085), (.62, .62, .055), (.17, .74, .075), (.31, .78, .085), (.43, .75, .060))): ball(big * size, at(u * lean, 0, z), NEEDLE[i % 3], (1.3, 1.3, .50), rough=.5, size=.26, seed=i * 3.1)

def basin(x, y, season):
    """Round and open, of concrete. The water of the village comes by it."""
    lathe([(.285, 0), (.285, .10), (.245, .10), (.245, .055)], (x, y, 0), '#d8d2c4', 40); cyl(.246, .004, (x, y, .072), '#dfe9ea' if season == 'winter' else '#6ea7b4', n=40); tube([(x + .30, y - .10, .0), (x + .30, y - .10, .15), (x + .20, y - .06, .15)], .013, '#7b746a', smooth=False)

def tanker(loc, turn):
    """A water barrel on two wheels. Ferris has borrowed it, and not asked."""
    s = [cyl(.115, .46, (-.23, 0, .185), '#c9ced0', rot=(0, math.pi / 2, 0), n=22), *(cyl(.120, .018, (u, 0, .185), '#8c9496', rot=(0, math.pi / 2, 0), n=22) for u in (-.15, .02, .17)), cyl(.040, .035, (0, 0, .295), '#8c9496', n=14), box((.50, .16, .025), (0, 0, .060), '#a8482f'), tube([(.25, 0, .07), (.42, 0, .04)], .014, '#a8482f', smooth=False), tube([(-.24, .05, .13), (-.30, .05, .11), (-.31, .05, .03)], .013, '#3c4a50')]
    s += [cyl(.072, .035, (0, b, .072), INK, rot=(-math.pi / 2, 0, 0), n=18) for b in (.095, -.130)] + [cyl(.032, .012, (0, .130, .072), '#d9c79a', rot=(-math.pi / 2, 0, 0), n=12)]; group(s, loc, (0, 0, turn))

def land(out, season):
    reset(); r = random.Random(17); g = EARTH[season]; stage(W, H, OX, OY, ground=False)
    # A thin pale layer full of stones, red clay, and under it bands of cream and orange in turn, each as level as a ruler.
    for z0, z1, col, i0, i1 in ((-.07, 0, g, .02, 0), (-.21, -.07, '#b98e69', .04, .02), (-.56, -.21, '#b95f38', .08, .04), (-.72, -.56, '#eddcbb', .11, .08), (-.86, -.72, '#d98650', .14, .11), (-1.06, -.86, '#f0e2c6', .17, .14), (-1.16, -1.06, '#cf7646', .20, .17), (-1.34, -1.16, '#ecd9b6', .24, .20), (-1.50, -1.34, '#dd955f', .28, .24)): layer(z0, z1, col, r, i0, i1)
    def cut(a, z, side, off=0.0): back = .02 + max(0, -z - .2) * .19 - off; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    for _ in range(120): z = -r.uniform(.09, .20); ball(r.uniform(.016, .034), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(STONE), (1.2, 1.2, .8), rough=.3, seed=z * 50)
    for _ in range(18): z = -r.uniform(.28, .50); ball(r.uniform(.016, .030), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(('#d98a5a', '#8f4426')), (1.5, 1.5, .7), rough=.3, seed=z * 30)
    for _ in range(20):
        a = r.uniform(-.93, .93); side = r.random() < .5; d = r.uniform(.2, .48); s = r.uniform(-.09, .09); tube([cut(a, -.07, side, .03), cut(a + s, -.07 - d * .5, side, .03), cut(a + s * .5, -.07 - d, side, .03)], .012, '#dcb692', tip=.3)
    # The track goes straight past the back of it: two pale ruts, and a comb of earth between them.
    for y in (2.80, 2.98): prism([(-2.0, y - .035), (HX - .04, y - .035), (HX - .04, y + .035), (-2.0, y + .035)], .004, (0, 0, .001), '#eed3b2')
    # Raked, with long lines that run as the rows do.
    comb = '#cfa17c' if season != 'winter' else '#f4f0ec'
    for x in (2.28, 2.36, 2.44): prism([(x, -2.9), (x + .022, -2.9), (x + .022, 2.6), (x, 2.6)], .002, (0, 0, .001), comb)
    for y in (-2.76, -2.84, -2.92): prism([(-2.4, y), (2.28, y), (2.28, y + .022), (-2.4, y + .022)], .002, (0, 0, .001), comb)
    old_juniper(-2.34, 2.66, 1.34, r, 1); old_juniper(2.22, 2.88, .84, r, -1)
    basin(-1.30, 2.86, season); tanker((1.05, 2.86, 0), math.pi); shed(-2.37, .95)
    for x, y, big in ((-2.44, 2.16, .12), (-2.30, 2.34, .09), (-.72, 2.98, .09), (-.10, 2.93, .11), (.34, 3.0, .08), (1.72, 2.94, .10), (-2.46, -.30, .11), (-2.38, -.55, .08), (-2.46, -1.55, .10), (2.48, 2.45, .09)):
        ball(big, (x, y, .02), r.choice(HERB[season]), (1.15, 1.15, .62), rough=.5, size=.25, seed=x * 3)
    for _ in range(230):
        x, y = r.uniform(-HX, HX) * .97, r.uniform(-HY, HY) * .97
        if (abs(x) < 2.12 and abs(y) < 2.62) or (x < -2.1 and .05 < y < 1.85): continue
        stone(x, y, r, r.uniform(.016, .046))
    pull(f'{out}/teruel-land-{season}.png', W, H, shadow=0, seed=3)

def fence(out, _): fence_back(f'{out}/teruel-fence-back.png', lambda: shed(-2.37, .95), (.06, .13, 1.77, 1.85), (.66, 1.46))

def rags(x, y, high, n, k=1.0, hem=True):
    """A stick with strips of cloth tied to it, in one, two or three knots. From each knot hang two ends, cut like a swallow's tail. With none it bears the plain flag that only says: here is a trap."""
    tube([(x, y, -.01), (x + .006 * k, y, high)], .013 * k, WOOD, smooth=False); u = lambda a, z, near=0: (x + a * .7071 + near, y + a * .7071 - near, z)   # a runs across the picture
    if not n: _sheet([u(.008, high - .01), u(.27, high - .09), u(.19, high - .115), u(.25, high - .20), u(.008, high - .20)], RAG[0])
    for i in range(n):
        z = high - (.060 + .190 * i) * k; col = RAG[n - 1]
        for b, long, low in ((-1, 1.0, .100), (1, .86, .135)):
            # On the land they have a pale hem, or the darker ones are lost before an oak for whoever sees no colour.
            for cloth, near, cut in ((RAG[0], -.02, ((.00, .046), (.095, .040), (.262, -low + .066), (.196, -low + .012), (.168, -low - .092), (.050, -.066), (.00, -.048))), (col, .012, ((.00, .030), (.085, .020), (.195, -low + .046), (.155, -low + .026), (.138, -low - .036), (.055, -.045), (.00, -.030))))[not hem:]:
                _sheet([u(b * v * k * long, z + w * k, near * k) for v, w in cut], cloth)
        ball(.050 * k, u(0, z, .03 * k), col, (1, 1, 1.05)); tube([u(-.030 * k, z + .030 * k, .065 * k), u(.028 * k, z - .026 * k, .065 * k)], .0075 * k, INK)

def _sheet(points, colour):
    """A piece of cloth, flat to the picture."""
    bm = bmesh.new(); off = Vector((.006, -.006, 0)); a, b = [bm.verts.new(Vector(p) + off) for p in points], [bm.verts.new(Vector(p) - off) for p in points]; bm.faces.new(a); bm.faces.new(b[::-1]); n = len(a)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return press._obj(bm, colour)

def trap(out, n):
    """A lid of clay on three short legs, in the free place of its block. What is under it is not seen, and nothing is drawn there. Only the knots on the stick tell."""
    n = int(n); reset(); w, h = 92, 60; stage(w, h, 46, 39); x, y, z = .05, -.27, .120   # a step to the left of the middle, as the farm stand is in front of the nearest block
    for a in (-2.2, -.78, .60): tube([(x + .150 * math.cos(a), y + .150 * math.sin(a), -.005), (x + .105 * math.cos(a), y + .105 * math.sin(a), z + .01)], .019, WOOD, smooth=False)
    cyl(.088, z, (x, y, 0), '#4a3128', n=26)   # in the shade under the lid
    lathe([(0, z), (.176, z - .006), (.182, z + .010), (.100, z + .082), (.026, z + .150), (0, z + .156)], (x, y, 0), CLAY, 36)
    for i in range(12): a = math.tau * i / 12; tube([(x + d * math.cos(a), y + d * math.sin(a), z + q) for d, q in ((.030, .148), (.104, .080), (.182, .006))], .0085, '#d5815a', tip=1.3)   # ribs, as a roof has them
    rags(x + .15, y + .18, .90, n); pull(f'{out}/teruel-trap-{n}.png', w, h, seed=5)

def flag(out, n): reset(); stage(64, 64, 32, 60, px=64, ground=False); rags(0, 0, 1.14, int(n), 1.62, hem=False); pull(f'{out}/teruel-flag-{n}.png', 64, 64, shadow=0, seed=5)

def spoiled(out, _):
    """A truffle cut open: pale veins in brown flesh, and through it the winding tunnels of something that has eaten there, in from the rind. No round holes, as two of them would look back at us. Who did it is nowhere to be seen."""
    from things import truffle_shape
    reset(); stage(120, 120, 60, 60, px=84, elev=math.radians(30), azim=-90, ground=False, sun=(-1, .8, 1.5)); truffle_shape(.50, (0, 0, .03), 4, scale=(1.20, 1, .86)); r = random.Random(6)
    d = Vector((0, math.cos(math.radians(30)), math.sin(math.radians(30)))); up = Vector((0, -d.z, d.y)); lie = d.to_track_quat('Z', 'Y').to_euler()
    at = lambda u, v, near: tuple(Vector((-u, 0, .03)) + up * v + d * near)   # u to the right and v up, as the picture shows it
    n = 48; rind = [1 + .035 * math.sin(3 * a + 1) + .025 * math.sin(8 * a) + .015 * math.sin(13 * a + 2) for a in (math.tau * i / n for i in range(n))]; cut = lambda k: [(.475 * k * q * math.cos(math.tau * i / n), .375 * k * q * math.sin(math.tau * i / n)) for i, q in enumerate(rind)]
    prism(cut(1.06), .04, at(0, 0, .53), '#1c1512', rot=lie); prism(cut(1), .03, at(0, 0, .55), '#85634b', rot=lie)
    line = lambda points, near: [at(a, b, near) for a, b in points]
    # The veins run from the rind inwards, and fork.
    for k in range(17):
        a = math.tau * k / 17 + r.uniform(-.1, .1); p = (.43 * math.cos(a), .335 * math.sin(a)); far = r.uniform(.25, .65); w = r.uniform(-.07, .07); m = (p[0] * (1 - far * .5) - w * math.sin(a), p[1] * (1 - far * .5) + w * math.cos(a)); e = (p[0] * (1 - far), p[1] * (1 - far)); tube(line((p, m, e), .583), .0075, '#ecdfc8', tip=.5)
        if k % 2: tube(line((m, (m[0] * .8 - .07 * math.sin(a), m[1] * .8 + .07 * math.cos(a))), .583), .006, '#ecdfc8', tip=.5)
    for path, wide in ((((-.47, .09), (-.33, .15), (-.22, .07), (-.10, .13), (.02, .07), (.06, -.05), (.17, -.10)), .036), (((.34, .28), (.25, .20), (.27, .09), (.38, .04)), .030), (((-.25, -.34), (-.20, -.22), (-.29, -.13), (-.20, -.06)), .030), (((.17, -.10), (.27, -.13), (.33, -.24)), .030)):
        tube(line(path, .590), wide * 1.30, '#5d4334'); tube(line(path, .622), wide, '#15100e')
    for u, v, q in ((-.30, -.50, .030), (-.20, -.535, .038), (-.09, -.50, .026), (.02, -.54, .030), (.12, -.515, .020), (-.39, -.47, .020)): ball(q, at(u, v, .30), ('#85634b', '#3a2c26')[round(q * 1000) % 3 == 0], (1.3, 1, .8), rough=.3, seed=u * 30)
    pull(f'{out}/teruel-truffle-spoiled.png', 120, 120, spp=32, shadow=0, seed=4, pitch=6)

def forecast(out, name):
    """What the autumn promises, in three things that have a shape of their own: breath in the air, a coat carried over an arm, a chair in the sun. x runs to the right, and what is nearer has less y."""
    reset(); stage(64, 64, {'cold': 29, 'mild': 33, 'warm': 29}[name], 57 if name == 'warm' else 55, px={'cold': 47, 'mild': 46, 'warm': 45}[name], elev=math.radians(6), azim=90, scale=3, sun=(-1, .8, 1.8), ground=False); flat = (math.pi / 2, 0, 0)
    if name == 'cold':
        # Somebody wrapped up, seen from the side, and the cloud of their breath.
        ball(.25, (-.24, 0, .50), '#c98e68', (1, .9, 1.05)); ball(.062, (.020, 0, .50), '#c98e68', (1.3, .8, .9)); ball(.022, (-.075, -.215, .555), INK)
        lathe([(0, .30), (.13, .27), (.235, .15), (.262, 0), (.25, -.02)], (-.255, 0, .60), '#3f6a70', 30, rot=(0, -.16, 0)); tube([(-.255 + .262 * math.cos(a), .262 * math.sin(a), .60 + .042 * math.cos(a)) for a in (math.tau * i / 20 for i in range(21))], .055, '#f0e4cb'); ball(.085, (-.31, 0, .93), '#f0e4cb', rough=.25, size=.3)
        prism([(-.56, -.02), (.06, -.02), (-.02, .13), (-.44, .13)], .40, (0, .20, -.02), '#7a5336', rot=flat)
        for z, r in ((.13, .225), (.24, .215)): tube([(-.24 + r * math.cos(a), r * math.sin(a), z + .02 * math.cos(a)) for a in (math.tau * i / 20 for i in range(21))], .072, RAG[2])
        tube([(-.40, -.20, .20), (-.45, -.27, .08), (-.43, -.28, -.06)], .060, RAG[2])
        for x, z, r in ((.17, .41, .060), (.31, .46, .100), (.47, .50, .125), (.42, .36, .090), (.60, .42, .080)): ball(r, (x, 0, z), '#f4f6f2', (1.1, .7, .92))
    elif name == 'mild':
        # A forearm with the sleeve turned up, and the coat that is not needed.
        tube([(-.66, .02, .70), (-.36, .02, .72)], .125, '#f0e4cb', smooth=False); tube([(-.38, .02, .72), (-.32, .02, .722)], .145, '#f0e4cb', smooth=False); tube([(-.34, .02, .72), (.36, .02, .74)], .085, '#a86d48', smooth=False, tip=.8)
        ball(.105, (.44, .02, .745), '#a86d48', (1.15, .8, 1)); [tube([(.44 + .03 * i, -.07, .80 - .052 * i), (.545 + .005 * i, -.05, .79 - .052 * i)], .030, '#a86d48') for i in range(3)]; tube([(.40, -.06, .81), (.47, -.10, .835)], .034, '#a86d48')
        # Folded over once: the lining shows behind, the collar at the top, and a sleeve hangs out below the hem, or it is a towel.
        coat, deep = '#5d7f86', '#41606a'; prism([(-.30, .78), (.22, .80), (.34, .10), (.22, .05), (.06, .10), (-.12, .04)], .05, (0, .16, 0), '#d9b46a', rot=flat)
        prism([(-.34, .84), (.20, .855), (.24, .70), (.20, .20), (.06, .16), (-.10, .21), (-.26, .16), (-.42, .21), (-.38, .70)], .06, (0, -.10, 0), coat, rot=flat); tube([(-.33, -.02, .80), (.20, -.02, .815)], .115, coat, smooth=False)
        tube([(.02, -.20, .74), (.10, -.24, .50), (.07, -.25, .24), (.11, -.25, -.02)], .090, deep, tip=.92); tube([(.104, -.25, .05), (.112, -.25, -.04)], .100, '#d9b46a', smooth=False)
        prism([(-.33, .92), (-.10, .93), (-.06, .74), (-.16, .62), (-.24, .74), (-.37, .66)], .05, (0, -.17, 0), deep, rot=flat); [ball(.032, (-.27, -.19, z), '#e0b03c', (1, .6, 1)) for z in (.52, .36)]
    else:
        # A rush chair, turned a little, before a large sun.
        cyl(.47, .04, (.06, .60, .56), '#f0bd4a', n=48, rot=flat); [tube([(.06 + .53 * math.cos(a), .58, .56 + .53 * math.sin(a)), (.06 + .62 * math.cos(a), .58, .56 + .62 * math.sin(a))], .022, '#f0bd4a', smooth=False) for a in (math.tau * (i + .5) / 14 for i in range(14)) if math.sin(a) > -.35]
        wood = '#9a5a34'; p = [(x, y, 0) for x in (-.21, .21) for y in (-.21, .21)]; legs = [tube([(x, y, -.10), (x, y, .30 if x > 0 else .92)], .034, wood, smooth=False) for x, y, _ in p]
        bars = [tube([(-.21, -.21, z), (-.21, .21, z + .0)], .030, wood, smooth=False) for z in (.56, .72, .87)] + [tube([a, b], .020, wood, smooth=False) for z in (.06,) for a, b in (((-.21, -.21, z), (.21, -.21, z)), ((.21, -.21, z), (.21, .21, z)), ((-.21, .21, z), (.21, .21, z)))]
        group(legs + bars + [box((.50, .50, .075), (0, 0, .28), '#e6cd8f')], (-.02, 0, .02), (0, 0, .62))
    pull(f'{out}/teruel-forecast-{name}.png', 64, 64, spp=32, seed=3, pitch=6, outline=2, shadow=0)

def gilded(out, _):
    """One of the four traps, gilded, on a cushion in a shop window, with the initials of the one who pays for it. A lid and three legs, as on the land, and no more under it."""
    reset(); stage(92, 84, 46, 75, px=61, elev=math.radians(10), azim=90, scale=3, sun=(-1, .8, 1.8), ground=False); flat = (math.pi / 2, 0, 0); gold, dark = '#e2b13c', '#3a2c4a'
    box((1.24, .04, 1.10), (0, .98, -.10), dark); [prism([(s * .60, 0), (s * .60, .98), (s * .20, .98), (s * .40, .70), (s * .44, .36), (s * .40, 0)], .05, (0, .92, -.08), '#7c5f96', rot=flat) for s in (-1, 1)]
    frame = '#8a4a30'; [box((.09, .10, 1.10), (x, .02, 0), frame) for x in (-.62, .62)]; box((1.42, .16, .11), (0, 0, -.06), frame); box((1.42, .14, .10), (0, 0, 1.04), frame)
    lathe([(.34, 0), (.41, .04), (.39, .09), (.27, .12), (0, .125)], (0, .46, .00), '#8f2f3c', 36); z = .30; y = .46
    for a in (-2.35, -.79, 1.57): tube([(.27 * math.cos(a), y + .27 * math.sin(a), .11), (.20 * math.cos(a), y + .20 * math.sin(a), z + .01)], .026, '#b8842a', smooth=False)
    cyl(.16, z, (0, y, 0), '#4a3520', n=26); lathe([(0, z), (.370, z - .01), (.382, z + .022), (.212, z + .175), (.054, z + .318), (0, z + .330)], (0, y, 0), gold, 40)
    for i in range(12): a = math.tau * i / 12; tube([(d * math.cos(a), y + d * math.sin(a), z + q) for d, q in ((.058, .315), (.219, .171), (.382, .018))], .015, '#f6d878', tip=1.3)
    box((.44, .03, .155), (0, -.10, -.085), '#f4eedd'); line = lambda pts: tube([(a * 1.15, -.125, b * 1.15 - .083) for a, b in pts], .014, INK)
    line([(-.045 + .034 * math.cos(t), .088 + .022 * math.sin(t)) for t in (.5, 1.2, 1.9, 2.6, 3.3, 4.0, 4.7)] + [(-.045 + .034 * math.cos(t), .044 + .022 * math.sin(t)) for t in (1.57, .8, 0, -.8, -1.5, -2.2, -2.8)]); line([(.028, .114), (.070, .020), (.070, .020), (.070, .020), (.112, .114)])
    for x, q, k in ((-.25, .72, .055), (.30, .60, .040)): prism([(k * (1 if i % 2 == 0 else .28) * math.cos(math.pi * i / 4), k * (1 if i % 2 == 0 else .28) * math.sin(math.pi * i / 4)) for i in range(8)], .02, (x, 0, q), '#fff6dc', rot=flat)
    pull(f'{out}/teruel-trap-gilded.png', 92, 84, spp=32, seed=5, pitch=6, outline=2, shadow=0)

def hunt(out, what):
    """The winter morning from high up. oak: one tree of a row, with a crown that is small enough for a dog to be seen behind it. ground: bare earth, raked along the rows, with white stones and no leaf on it, as these oaks keep theirs. It is drawn flat, and tiled by the game."""
    if what == 'oak':
        reset(); stage(182, 190, 75, 150, px=150, elev=math.radians(48)); oak(0, 0, .56, random.Random(5), 'winter'); pull(f'{out}/teruel-hunt-oak.png', 182, 190, seed=4, shadow=.4); return
    from PIL import ImageDraw
    n, r = 768, np.random.default_rng(5); base, dark, pale = (np.array(rgb(c)) for c in ('#cfa88a', '#c0957a', '#d8b79b'))
    def field(size, seed):
        g = np.random.default_rng(seed).uniform(-1, 1, (size, size)); g = np.pad(g, ((1, 2), (1, 2)), mode='wrap').astype(np.float32); k = n // size
        return np.asarray(Image.fromarray(g).resize(((size + 3) * k, (size + 3) * k), Image.BICUBIC))[k:k + n, k:k + n]
    yy, xx = np.mgrid[0:n, 0:n]; rake = np.sin(xx * math.tau / 24 + field(6, 3) * .7); patch = field(6, 1) * .6 + field(24, 2) * .4; worn = field(12, 7) * .5 + field(48, 8) * .6
    a, b = (np.maximum(.6 * smooth(.15, .55, k * patch), smooth(.90, .97, k * rake - np.maximum(0, worn * 1.5)))[..., None] for k in (1, -1)); im = Image.fromarray((((base * (1 - b) + dark * b) * (1 - a) + pale * a) * 255).clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for _ in range(120):
        x, y, s, t = r.uniform(14, n - 14), r.uniform(14, n - 14), r.uniform(3, 8), r.uniform(0, 6.28); pts = [(x + s * 1.3 * q * math.cos(t + k * 1.05), y + s * .85 * q * math.sin(t + k * 1.05)) for k, q in enumerate(r.uniform(.8, 1.15, 6))]; d.polygon([(u + 2, v + 3) for u, v in pts], fill='#9a6f54'); d.polygon(pts, fill=STONE[r.integers(3)], outline=INK)
    im.save(f'{out}/teruel-hunt-ground.png')

def nest(out, _):
    """Where there was a nest: a ring of crumbs of earth, as something that came out of the ground leaves it. Only for the boards at the end."""
    reset(); stage(24, 24, 12, 12, px=21, elev=math.radians(62), azim=90, scale=4, sun=(-1, .8, 1.8), ground=False)
    # Loose and of many sizes, with gaps between them, or it is a ring to eat.
    for i, (deg, d, q) in enumerate(((8, .40, .105), (50, .37, .070), (84, .41, .095), (128, .38, .115), (172, .42, .065), (205, .37, .100), (246, .41, .080), (284, .38, .115), (327, .42, .070), (28, .50, .040), (106, .25, .040), (226, .52, .045), (306, .24, .035))): a = math.radians(deg); ball(q, (d * math.cos(a), d * math.sin(a), 0), ('#6b4227', '#8a5a35', '#a8713f')[i % 3], (1.1, .95, .8), rough=.3, size=.5, seed=i)
    pull(f'{out}/teruel-nest.png', 24, 24, spp=32, seed=3, pitch=6, outline=1, shadow=0)

SKY = {'spring': ('#8fbbd9', '#eaf0ea', '#b9ccd6', '#9bb0b7', '#c9a584', '#e6d3b4'), 'summer': ('#86b4d8', '#f3ead6', '#bccbd1', '#a3afae', '#cf9f78', '#ecd3b2'), 'autumn': ('#8db4d2', '#f1e7d6', '#bcc8cc', '#a5a8a4', '#c79570', '#e4cbab'), 'winter': ('#7fb0da', '#eef3f3', '#a9c1d2', '#8ea6b5', '#c2a08a', '#e9e1d8')}
def mesas(x, base, rough, high, wide, gap):
    """A line of mountains with flat tops: level, a steep side, a ledge, level again."""
    top = np.full_like(x, base); at = -rough.uniform(.2, .8) * wide
    while at < SKY_W + wide:
        long, up = rough.uniform(.7, 1.3) * wide, rough.uniform(.65, 1.0) * high; away = np.maximum(at - x, x - at - long)   # how far outside the flat top
        top = np.minimum(top, base - up * (1 - .62 * smooth(0, .07 * wide, away) - .10 * smooth(.07 * wide, .17 * wide, away) - .28 * smooth(.16 * wide, .30 * wide, away))); at += long + rough.uniform(.5, 1.2) * gap
    return top

def sky(out, season):
    """The only horizon that is ruled: flat tops one row behind another, and the plain before them in level lines, under a thin clear blue."""
    high, low, far, mid, near, plain = (np.array(rgb(c)) for c in SKY[season]); ink_ = np.array(rgb(INK)); yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    t = smooth(.10, .98, yy / 560)[..., None] ** 1.3; im = high * (1 - t) + low * t
    Image.fromarray((im[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/teruel-sky-{season}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); rough = np.random.default_rng(11)
    for i, (base, tall, wide, gap, col) in enumerate(((540, 84, 330, 250, far), (560, 52, 260, 340, mid), (593, 44, 190, 520, near))):
        ridge = mesas(x, base, rough, tall, wide, gap); below = yy - ridge[None, :]; body = np.broadcast_to(col, (SKY_H, SKY_W, 3)).copy()
        if i == 2:   # the nearest shows what it is made of
            bands = smooth(-.2, .25, np.sin((yy + wob * 2) * math.tau / 17)) * .45; body = body * (1 - bands[..., None]) + np.array(rgb('#efdcbc')) * bands[..., None]
        if i == 0 and season == 'winter': snow = smooth(20, 13, below + wob * 9)[..., None]; body = body * (1 - snow) + np.array(rgb('#f7f8f5')) * snow
        side = (smooth(.55, .85, np.sin((xx + yy * .55 + wob * 5) * math.tau / 11)) * smooth(tall * .55, tall * .15, below) * (np.gradient(ridge) > .12) * .45)[..., None]   # the sides that turn from the sun are hatched
        body = body * (1 - side) + ink_ * side; hills = over(over(hills, body, smooth(-1, 1, below)), ink_ * .55 + col * .45, smooth(3.0, 1.2, np.abs(below)) * (.5, .65, .85)[i])
    below = yy - 592; rule = np.zeros_like(yy); y = 600.0
    while y < SKY_H: rule = np.maximum(rule, smooth(1.9, .8, np.abs(yy - y - wob * 1.2)) * smooth(-.75, -.2, np.sin(xx / 97 + y * 1.7) + np.sin(xx / 41 + y))); y += 8 + (y - 592) * .22
    dim = (.30 - .20 * smooth(600, 760, yy)) * rule; field = plain * (1 - dim[..., None]) + ink_ * dim[..., None]; hills = over(over(hills, field, smooth(-1, 1, below)), ink_, smooth(2.6, 1.1, np.abs(below)) * .7)
    save(f'{out}/teruel-hills-{season}.png', hills)

if __name__ == '__main__':
    for name in sys.argv[2:]: kind, _, rest = name.partition(':'); {'land': land, 'sky': sky, 'oak': block, 'tile': tile, 'brule': brule, 'fence': fence, 'trap': trap, 'flag': flag, 'truffle': spoiled, 'forecast': forecast, 'gilded': gilded, 'hunt': hunt, 'nest': nest}[kind](sys.argv[1], rest)
