"""Drafts for the sixth orchard, in Quercy in the south-west of France: a grove that somebody's grandfather planted, on thin ground over limestone, and the street of its market.

Nothing here is packed yet. The slab, the blocks and the hut have the places of Gisborne's land and shed. docs/plans/looks.md tells what the look goes back to.
Usage: quercy.py <out dir> <land:<season> | sky:<season> | oak:0-<season> ... oak:2-<season> | oak:k0-<season> ... oak:k2-<season> | oak:p0-<season> ... | oak:g0-<season> ... | tile:ring | tile:weeds | tile:gale | fence | basket:empty | basket:low | basket:half | basket:full | street:few | street:some | street:many | street:down | street:down-few | street:down-many> ...
"""
import math, random, sys
from press import *
import press
from land import HX, HY, W, H, OX, OY, edge, fence_back, layer
from living import over, save, W as SKY_W, H as SKY_H, BACK

GRASS = {'spring': '#adb983', 'summer': '#b7b284', 'autumn': '#b8ab7e', 'winter': '#adad8d'}
BLADES = {'spring': ('#7f9a56', '#cdd59c'), 'summer': ('#8f8f5e', '#d6cfa0'), 'autumn': ('#94875a', '#d8c797'), 'winter': ('#8b8b69', '#d3d0b4')}
# An oak here keeps its dead leaves until spring.
LEAF = {'spring': ('#8b9c4c', '#9dac58', '#7c8d45'), 'summer': ('#66753f', '#78874a', '#59683a'), 'autumn': ('#a98a40', '#b8984a', '#8f7c3e'), 'winter': ('#98704c', '#a57c56', '#856041')}
# The maple beyond the wall: fresh green, a paler green, a foxy red, and bare by winter.
MAPLE = {'spring': ('#c0cc7c', '#cdd78c', '#b1be6f'), 'summer': ('#a2b67c', '#b1c38b', '#94a870'), 'autumn': ('#c9704a', '#d58a58', '#b95f42')}
SILVER = '#d3ccbc'
STONE = ('#e2dccb', '#cfc8b4', '#f0ecdf')
BARK, DEAD, TORN, POLE = '#57493e', '#a79c8c', '#ecc58c', '#dcb683'
CLAY, LIME = '#a2593a', '#dedacb'

def oak(x, y, size, r, season='summer', spread=1.0, bare=(-2.6,), leaf=None, props=(), torn=None):
    """An old one: a short thick trunk that leans, heavy limbs that start low, a crown with holes in it, and dead wood that nobody took out. props are the limbs that stand on a pole, and torn is the one that the gale took: only its stump is left."""
    lx, ly = r.uniform(-.05, .05) * size, r.uniform(-.05, .05) * size; fork = (x + lx, y + ly, .36 * size)
    tube([(x, y, -.01), (x + lx * .2, y + ly * .2, .15 * size), fork], .070 * size, BARK, tip=.78); cyl(.105 * size, .06 * size, (x, y, 0), BARK, r2=.07 * size, n=10)
    n = 7; dead = {round((b % math.tau) / math.tau * n) % n for b in bare}
    for i in range(n):
        a = math.tau * i / n + r.uniform(-.25, .25); far = size * r.uniform(.30, .42) * spread; up = size * r.uniform(.54, .68); c, s = math.cos(a), math.sin(a)
        if i not in dead and math.cos(a + math.pi / 4) > .55: far *= .50; up = size * .74   # what grows towards us would hide the trunk and the ring
        elbow = (fork[0] + far * .55 * c, fork[1] + far * .55 * s, fork[2] + (up - .36 * size) * .35 + .03); tip = (fork[0] + far * c, fork[1] + far * s, up)
        if i in dead:
            top = (fork[0] + size * .40 * c, fork[1] + size * .40 * s, size * .86); tube([fork, elbow, top], .034 * size, DEAD, tip=.35)
            for b, k in ((r.uniform(-1.6, -.4), r.uniform(.40, .62)), (r.uniform(.4, 1.6), r.uniform(.62, .85))): tube([tuple(p + (q - p) * k for p, q in zip(elbow, top)), (top[0] + .12 * size * math.cos(a + b), top[1] + .12 * size * math.sin(a + b), size * r.uniform(.72, 1.0))], .017 * size, DEAD, tip=.4)
            continue
        if i == torn:
            stump = tuple(p + (q - p) * .62 for p, q in zip(fork, elbow)); tube([fork, stump], .040 * size, BARK, tip=.9); ball(.042 * size, stump, TORN, (.9, .9, 1.1), rough=.35, size=.4, seed=i); tube([stump, (stump[0] + .05 * size * c, stump[1] + .05 * size * s, stump[2] + .06 * size)], .016 * size, TORN, tip=.2)
            continue
        if i in props:
            # Leans in against the limb, and holds it in a fork.
            hold = (fork[0] + far * .72 * c, fork[1] + far * .72 * s, elbow[2] + .02 * size); base = (fork[0] + (far * .72 + .10 * size) * c, fork[1] + (far * .72 + .10 * size) * s, 0); tube([base, hold], .021 * size, POLE, smooth=False)
            for b in (-1, 1): tube([hold, (hold[0] - b * .045 * size * s, hold[1] + b * .045 * size * c, hold[2] + .07 * size)], .017 * size, POLE, smooth=False)
        tube([fork, elbow, tip], .036 * size, BARK, tip=.45)
        ball(size * r.uniform(.120, .160), (*tip[:2], tip[2] + .03 * size), LEAF[leaf or season][i % 3], (1.15, 1.15, .66), rough=.36, size=.40, seed=i + r.random() * 9)
    for i in range(3):
        a = math.tau * i / 3 + r.uniform(0, 1)
        if torn is not None and math.cos(a - math.tau * torn / n) > .35: continue   # the sky shows where the limb was
        ball(size * r.uniform(.12, .155), (fork[0] + .16 * size * math.cos(a), fork[1] + .14 * size * math.sin(a), size * r.uniform(.76, .86)), LEAF[leaf or season][(i + 1) % 3], (1.1, 1.1, .70), rough=.36, size=.40, seed=r.random() * 9)

def maple(x, y, size, r, season):
    """Not one of ours: a Montpellier maple. Several thin grey stems from one foot, and close above them one dense round dome."""
    foot = Vector((x, y, -.01)); across, up = Vector((1, 1, 0)).normalized(), Vector((0, 0, 1)); way = lambda a: across * math.sin(a) + up * math.cos(a)
    if season == 'winter':
        # Each stem forks twice, and all of it is spread out across the picture, as twigs one behind another would run into a black knot. The tips end on the outline of the dome.
        def limb(p, a, long, thick, forks):
            bend = a - .10 * a * (forks > 0); q = p + way(a) * long * .55 * size; e = q + way(bend) * long * .45 * size
            tube([tuple(p), tuple(q), tuple(e)], thick * size, SILVER, tip=.74)
            if forks:
                wide = r.uniform(.44, .58); lead = r.uniform(.35, .60)
                limb(e, bend - wide * lead, long * r.uniform(.62, .72), thick * .70, forks - 1); limb(e, bend + wide * (1 - lead), long * r.uniform(.56, .68), thick * .66, forks - 1)
        for a, long in ((-.44, .42), (-.06, .47), (.34, .43)): limb(foot, a, long, .030, 2)
        for a, t in ((-.90, .24), (.86, .22)): limb(foot + way(-.44 if a < 0 else .34) * t * size, a, .25, .020, 1)
        return
    for a in (-.50, -.05, .42): tube([tuple(foot), tuple(foot + way(a * .8) * .20 * size), tuple(foot + way(a) * .46 * size)], .034 * size, SILVER, tip=.8)
    # The dome is as high as wide, where our oaks are flat, but level below so that the stems are seen, and made of a few big bulges.
    leaf = MAPLE[season]; heart = foot + up * .56 * size
    for i, (a, d, h, big) in enumerate(((0, 0, .20, .25), (-1, .17, .02, .19), (1, .18, .04, .18), (-.60, .16, .24, .18), (.66, .16, .22, .17), (-.1, .10, .36, .17), (.05, .05, -.01, .19))):
        ball(big * size, tuple(heart + across * a * d * size + up * h * size), leaf[i % 3], (1, 1, .95), rough=.30, size=.30, seed=i + size * 3)

def block(out, rest):
    """One oak stands for a block here, as they are planted so far apart. Its ring is on the tile. With a k before the number it has been pruned, and the dead wood is out. With a p it has props besides, and with a g it stood in the gale."""
    which, season = rest.split('-'); how, which = which[:-1], int(which[-1]); reset(); r = random.Random(5 + which); stage(110, 112, 52, 82)
    oak(0, .02, .92, r, season, bare=() if how else ((-2.5,), (.7,), (2.2,))[which], props=(1, 4) if how == 'p' else (), torn=(4, 1, 5)[which] if how == 'g' else None)
    if how == 'g': fallen(*((-.03, -.38, .35), (.26, -.16, 1.2), (-.30, -.24, -.35))[which], .60, random.Random(which), season)
    pull(f'{out}/quercy-oak-{ {"": "old", "k": "kept", "p": "prop", "g": "gale"}[how]}-{which}-{season}.png', 110, 112, seed=6)
def fallen(x, y, turn, size, r, season):
    """A limb as it lies on the ground: pale where it broke off, and its leaves brown, and gone by spring."""
    s = [tube([(-.42 * size, 0, .05 * size), (-.08 * size, .03 * size, .06 * size), (.30 * size, -.02 * size, .05 * size)], .055 * size, BARK, tip=.5), ball(.058 * size, (-.43 * size, 0, .05 * size), TORN, (.6, 1, 1), rough=.35, size=.4)]
    for u, v, z in ((.10, .22, .12), (.22, -.20, .10), (.46, .10, .10), (.44, -.12, .16)):
        s.append(tube([(u * size * .45, 0, .06 * size), (u * size, v * size, z * size)], .024 * size, BARK, tip=.4))
        if season in ('autumn', 'winter'): s.append(ball(r.uniform(.10, .13) * size, (u * size, v * size, z * size), LEAF['winter'][r.randrange(3)], (1.2, 1.1, .62), rough=.38, size=.4, seed=u * 9))
        else: s += [tube([(u * size * .8, v * size * .8, z * size * .9), (u * size + .10 * size * math.cos(a), v * size + .10 * size * math.sin(a), z * size + .05 * size)], .013 * size, BARK, tip=.4) for a in (-.9, .2, 1.4)]
    group(s, (x, y, 0), (0, 0, turn))

def stone(x, y, r, wide=.05, z=0): ball(wide, (x, y, z), r.choice(STONE), (1.35, 1.0, .55), rough=.25, size=.7, seed=x * 9 + y * 5, rot=(0, 0, r.uniform(0, 3)))

def tile(out, name):
    """Thin grass at the corners, and round the oak the bare ring in which nothing grows while there is truffle under it. weeds: nobody has weeded it. gale: twigs and leaves lie on it."""
    reset(); r = random.Random(3); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#a9a678')
    prism([((.415 + .022 * math.sin(a * 3 + 1) + r.uniform(-.008, .008)) * math.cos(a), (.415 + .022 * math.sin(a * 3 + 1)) * math.sin(a)) for a in (math.tau * i / 40 for i in range(40))], .008, (0, 0, .02), '#cdb99b')
    for i in range(9): a, d = r.uniform(0, math.tau), r.uniform(.05, .30); ball(r.uniform(.05, .09), (d * math.cos(a), d * math.sin(a), .024), r.choice(('#c2a583', '#d8c8ad', '#bd977a')), (1.4, 1, .08), rough=.3, size=.5, seed=i)
    for _ in range(20): a, d = r.uniform(0, math.tau), r.uniform(.10, .38); stone(d * math.cos(a), d * math.sin(a), r, r.uniform(.012, .026), .03)
    for _ in range(46):
        x, y = r.uniform(-.43, .43), r.uniform(-.43, .43)
        if math.hypot(x, y) < .455: continue
        for k in (-1, 0, 1): tube([(x, y, .02), (x + .02 * k, y + .012 * k, .075)], .009, r.choice(BLADES['summer']), tip=.4)
    if name == 'weeds':
        for i in range(34):
            a, d = i * 2.4 + r.uniform(-.2, .2), .40 * math.sqrt(r.uniform(.05, 1)); x, y = d * math.cos(a), d * math.sin(a); col = r.choice(('#7f9a56', '#93aa62', '#6f8a4e'))
            for k in (-1, 0, 1): tube([(x, y, .025), (x + .020 * k, y + .014 * k, .075), (x + .045 * k, y + .030 * k, .10 if k else .125)], .0105, col, tip=.4)
            if i % 7 == 0: ball(.017, (x, y, .135), '#efe3a4')
    if name == 'gale':
        for i in range(30): a, d = i * 2.4, .42 * math.sqrt((i + .5) / 30); ball(.024, (d * math.cos(a), d * math.sin(a), .030), LEAF['winter'][i % 3], (1.5, .8, .35), rot=(0, 0, i * 1.7))
        for i in range(9):
            a, d, t = i * 2.1 + .5, r.uniform(.14, .36), r.uniform(0, 3); x, y = d * math.cos(a), d * math.sin(a); u, v = .085 * math.cos(t), .085 * math.sin(t)
            tube([(x - u, y - v, .035), (x + u, y + v, .040)], .010, BARK, tip=.5); tube([(x, y, .037), (x + u * .5 - v * .5, y + v * .5 + u * .5, .042)], .007, BARK, tip=.5)
    pull(f'{out}/quercy-tile-{name}.png', w, h, shadow=0, seed=11)

def hut(x, y):
    """Round, of stones laid without mortar, under a pointed roof of flat ones. Its door looks onto the grove."""
    r = random.Random(12); s = [cyl(.275, .27, (0, 0, 0), '#d5cdb8', r2=.265, n=40)]
    # Course upon course, each stone a little out of line.
    for k in range(5):
        for i in range(17):
            a = math.tau * (i + .5 * (k % 2)) / 17 + r.uniform(-.05, .05)
            if abs(math.atan2(math.sin(a + .45), math.cos(a + .45))) < .34 and k < 4: continue
            s.append(box((.03, r.uniform(.075, .098), .046), (.266 * math.cos(a), .266 * math.sin(a), .004 + .053 * k), r.choice(('#e2dccb', '#cfc8b4', '#d9d0ba', '#c4b99f')), rot=(0, 0, a)))
    n = 12
    for k in range(n):
        t = k / n; wide = .335 * (1 - t) ** .86 + .018; tilt = r.uniform(-.012, .012)
        s.append(lathe([(wide, 0), (wide * .985, .034), (wide * .80, .052)], (tilt, -tilt, .262 + .047 * k), ('#a49d8f', '#8f897d', '#b1a998')[k % 3], 22))
    s.append(ball(.030, (0, 0, .262 + .047 * n), '#cfc8b4', (1, 1, .8), rough=.2))
    for a, k in ((-1.9, 1), (-1.3, 0), (-.2, 1), (.1, 2), (-2.3, 2), (-.9, 3)): wide = .335 * (1 - k / n) ** .86; s.append(ball(.05, (wide * .97 * math.cos(a), wide * .97 * math.sin(a), .285 + .047 * k), '#b3a03c', (1, 1, .42), rough=.35, size=.5, seed=a))
    door = [box((.03, .13, .185), (.262, 0, 0), '#2f2622'), *(box((.05, .034, .19), (.268, b, 0), '#ece7d8') for b in (-.082, .082)), box((.055, .21, .040), (.268, 0, .187), '#ece7d8')]
    s.append(group(door, rot=(0, 0, -.45))); group(s, (x, y, 0))

def wall(points, r, gaps=()):
    """Low, of loose stones, and fallen in here and there."""
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        n = round(math.hypot(bx - ax, by - ay) / .105)
        for i in range(n):
            t = i / n; x, y = ax + (bx - ax) * t, ay + (by - ay) * t; low = any(a < (x if abs(bx - ax) > abs(by - ay) else y) < b for a, b in gaps)
            for k in range(1 if low else 3 if r.random() < .85 else 2): box((r.uniform(.085, .125), r.uniform(.085, .125), .052), (x + r.uniform(-.015, .015) + (r.uniform(-.06, .06) if low else 0), y + r.uniform(-.015, .015) + (r.uniform(-.06, .06) if low else 0), .050 * k), r.choice(STONE + ('#bdb49c',)), rot=(0, 0, r.uniform(-.25, .25)))

def juniper(x, y, high, r): ball(high * .24, (x, y, high * .46), r.choice(('#5e7460', '#6b8068')), (1, 1, 2.1), rough=.30, size=.35, seed=x * 3 + y)

def trailer(loc, turn):
    """A small farm trailer with the oak that was thinned out last winter."""
    s = [box((.54, .30, .035), (0, 0, .085), '#8a6a4c'), *(box((.54, .018, .075), (0, b, .12), '#a7825c') for b in (-.145, .145)), tube([(.27, 0, .10), (.44, 0, .05)], .013, '#5b5048', smooth=False)]
    s += [cyl(.075, .035, (-.03, b, .075), INK, rot=(-math.pi / 2, 0, 0), n=18) for b in (.150, -.185)] + [cyl(.035, .012, (-.03, .185, .075), '#c9b48c', rot=(-math.pi / 2, 0, 0), n=12)]
    for k, (b, z) in enumerate(((-.09, .155), (0, .155), (.09, .155), (-.045, .230), (.045, .230))): s += [cyl(.042, .46, (-.24 + .02 * (k % 2), b, z), '#6d5a49', rot=(0, math.pi / 2, 0), n=12), *(cyl(.034, .008, (u, b, z), '#dcbf8f', rot=(0, math.pi / 2, 0), n=12) for u in (-.246 + .02 * (k % 2), .220 + .02 * (k % 2)))]
    group(s, loc, (0, 0, turn))

def rock(z0, z1, i0, i1):
    """Red clay over pale limestone, and the line between them goes up and down: the clay has filled every hole in the rock."""
    fine = 6; inset = lambda z: i0 + (i1 - i0) * (z0 - z) / (z0 - z1)
    def ring(z): p = edge(None, z, inset(z)); return [tuple(a + (b - a) * k / fine for a, b in zip(p[i], p[(i + 1) % len(p)])) for i in range(len(p)) for k in range(fine)]
    rows = {}; total = len(ring(z0)); tooth = lambda u: abs(math.sin(u)) ** .55
    def border(i): u = i / total * math.tau; deep = .16 + .60 * (1 - tooth(u * 9.5 + .8 * math.sin(u * 5))) * (.62 + .38 * math.sin(u * 13 + 1)) + .13 * math.sin(u * 23 + 2) ** 2; return z0 - (z0 - z1) * min(.86, max(.08, deep))
    levels = [z0 + (z1 - z0) * k / 60 for k in range(61)]; rings = [ring(z) for z in levels]
    def at(i, z): k = min(59, int((z0 - z) / (z0 - z1) * 60)); t = (levels[k] - z) / (levels[k] - levels[k + 1]); a, b = rings[k][i % total], rings[k + 1][i % total]; return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z)
    for colour, top, low in ((CLAY, lambda i: z0, border), (LIME, border, lambda i: z1)):
        bm = bmesh.new(); grid = [[bm.verts.new(at(i, top(i) + (low(i) - top(i)) * k / 8)) for k in range(9)] for i in range(total)]
        for i in range(total):
            for k in range(8): bm.faces.new((grid[i][k], grid[(i + 1) % total][k], grid[(i + 1) % total][k + 1], grid[i][k + 1]))
        press._obj(bm, colour, sharp=70)
    return at, border, total

def land(out, season):
    reset(); r = random.Random(17); g = GRASS[season]; stage(W, H, OX, OY, ground=False)
    layer(-.09, 0, g, r, .02, 0); layer(-.27, -.09, '#7d6b58', r, .05, .02); at, border, total = rock(-.27, -1.50, .05, .28)
    def cut(a, z, side, off=0.0): back = .03 + max(0, -z - .27) * .185 - off; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    # Gravel in the thin earth, stones that the clay has swallowed, and cracks in the rock.
    for _ in range(100): z = -r.uniform(.11, .25); ball(r.uniform(.016, .036), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(STONE), (1.2, 1.2, .8), rough=.3, seed=z * 50)
    for i in range(0, total, 5):
        z = (-.27 + border(i)) / 2 + r.uniform(-.05, .05); x, y, _ = at(i, z)
        if (x > HX * .8 or y < -HY * .8) and x > -HX * .9 and y < HY * .9 and border(i) < -.55 and r.random() < .5: ball(r.uniform(.022, .045), (x, y, z), r.choice(STONE), (1.1, 1.1, .8), rough=.35, seed=i)
    for _ in range(26):
        a, side, z = r.uniform(-.92, .92), r.random() < .5, -r.uniform(1.0, 1.40); d = r.uniform(.05, .16); tube([cut(a, z, side, .02), cut(a + d * .5, z - r.uniform(-.02, .03), side, .02), cut(a + d, z - r.uniform(0, .05), side, .02)], .008, '#8d877a', tip=.5)
    for _ in range(18):
        a = r.uniform(-.93, .93); side = r.random() < .5; d = r.uniform(.2, .55); s = r.uniform(-.09, .09); tube([cut(a, -.09, side, .03), cut(a + s, -.09 - d * .5, side, .03), cut(a + s * .5, -.09 - d, side, .03)], .012, '#cbb79a', tip=.3)
    wall([(-2.52, 1.46), (-2.52, 2.98), (HX - .12, 2.98)], r, gaps=((.55, 1.6), (-1.05, -.72), (1.9, 2.15))); wall([(-2.52, -1.30), (-2.52, .50)], r, gaps=((-.75, -.45),))
    maple(-2.36, 3.06, .90, random.Random(2), season); maple(-.86, 3.08, .74, random.Random(8), season)   # beyond the wall, and of another kind, so that nobody takes them for two more of ours
    for x, y, high in ((-1.32, 2.78, .52), (.32, 2.80, .60), (1.92, 2.78, .50), (2.30, 2.74, .66), (-2.40, -1.55, .55)): juniper(x, y, high, r)
    hut(-2.34, .95); trailer((1.05, 2.72, 0), math.pi)
    for _ in range(330):
        x, y = r.uniform(-HX, HX) * .97, r.uniform(-HY, HY) * .97
        if (abs(x) < 2.12 and abs(y) < 2.62) or (x < -2.1 and .5 < y < 1.4): continue
        if r.random() < .5: stone(x, y, r, r.uniform(.022, .055))
        else:
            for k in (-1, 0, 1): tube([(x, y, 0), (x + .03 * k + .02, y + .03 * k, .07)], .008, r.choice(BLADES[season]), tip=.4)
    pull(f'{out}/quercy-land-{season}.png', W, H, shadow=0, seed=3)

def fence(out): fence_back(f'{out}/quercy-fence-back.png', lambda: hut(-2.34, .95), (.60, .74, 1.16, 1.30), (.66, 1.46))

SKY = {'spring': ('#b4ccd6', '#f0eee4', '#a9b69f', '#8c9c62', '#b7bd85'), 'summer': ('#b9cbd2', '#eeece2', '#a6b0a0', '#7b8862', '#c2b985'), 'autumn': ('#bccad0', '#f0eadb', '#b1a992', '#a48a50', '#bfae7c'), 'winter': ('#c7d0d3', '#eeeeea', '#b3afa6', '#a0815f', '#b5b397')}
def sky(out, season):
    """Almost level: two long low lines of oak wood, crown by crown, under a pale still sky."""
    high, cloud, far, near, field = (np.array(rgb(c)) for c in SKY[season]); ink_ = np.array(rgb(INK))
    yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    t = smooth(.42, .58, yy / 640 + np.sin((yy + wob * 16 + 6 * np.sin(xx / 240)) * math.tau / 21) * .20)[..., None]; im = high * (1 - t) + cloud * t
    Image.fromarray((im[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/quercy-sky-{season}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); rough = np.random.default_rng(6)
    for i, (y0, amp, tall, wood) in enumerate(((470, 5, 13, far), (532, 7, 25, near))):
        ridge = y0 + amp * np.sin(x / 260 + i * 2); crowns, at = np.zeros(SKY_W), -10.0
        while at < SKY_W: wide = rough.uniform(.9, 1.5) * tall; crowns = np.maximum(crowns, rough.uniform(.6, 1.1) * tall * np.sqrt(np.clip(1 - ((x - at) / wide) ** 2, 0, 1))); at += wide * rough.uniform(.9, 1.3)
        below = yy - (ridge - crowns)[None, :]; bow = np.abs(np.sin((xx + 31 * np.floor(below / (tall * 1.5))) * math.pi / (tall * 2.4) + wob * 2)) ** .6 * tall * .6
        line = (smooth(2.6, 1.0, np.abs(np.mod(below, tall * 1.5) - tall + bow)) * (below > tall * .6) * (.22, .34)[i])[..., None]
        hills = over(over(hills, wood * (1 - line) + ink_ * line, smooth(-1, 1, below)), ink_ * .6 + wood * .4, smooth(3.2, 1.3, np.abs(below)) * (.6, .85)[i])
    # Dry grass before the wood, with a wall across it.
    foot = 612 + 5 * np.sin(x / 170); below = yy - foot[None, :]; rows = (smooth(-.1, .2, np.sin((yy + wob * 20 + 7 * np.sin(xx / 130)) * math.tau / 34) - .62) * .20)[..., None]
    hills = over(over(hills, field * (1 - rows) + ink_ * rows, smooth(-1, 1, below)), ink_, smooth(3, 1.2, np.abs(below)) * .7)
    save(f'{out}/quercy-hills-{season}.png', hills)

# ---------------------------------------------------------------- the street of the market
SW, SH = 350, 200
STEP, FIRST, PLACES = .94, -3.29, 8            # eight places at the benches, and all of them are seen
# Which places are taken, by how full the street is. Nothing else in the picture changes with it.
TAKEN = {'few': (2, 5), 'some': (0, 2, 5, 7), 'many': tuple(range(8))}

def shade(colour, k): return '#' + ''.join(f'{min(255, round(c * k * 255)):02x}' for c in rgb(colour))
def person(x, y, turn=0.0, skin='#d9a27c', coat='#4d6272', legs='#3f434c', hair='#3b2c24', cut='short', hat=None, scarf=None, under=None, beard=None, tall=1.0, wide=1.0, long=False, lean=.0, look=(0, 0, 0), left=None, right=None, mouth=True, shift=0.0, lids=False, seat=False, cup=False, smile=.5, sleeve=None):
    """Somebody in a winter coat behind the benches, no larger than a thumbnail: a shape first, then a head that looks somewhere, and hardly a face.

    look is how far the head is turned, bowed and tilted. left and right say, on the street and not on the body, where the hands are: the side is the one we see.
    None is a hand in its pocket, 'down' an arm that hangs. An arm before the body needs a sleeve of another tone, or it has no edge there. shift puts the weight on one leg."""
    low = .28 if seat else 0; hip = .80; cs, sn = math.cos(turn), math.sin(turn); lower, upper = [], []
    bend = lambda p: (p[0] + shift, p[1] * math.cos(lean) - (p[2] - hip) * math.sin(lean), hip + (p[2] - hip) * math.cos(lean) + p[1] * math.sin(lean))
    mine = lambda p: ((p[0] - x) * cs + (p[1] - y) * sn, -(p[0] - x) * sn + (p[1] - y) * cs, p[2] / tall + low)
    for b in () if seat else (-1, 1):
        foot = (b * .085 * wide + (.03 * b if shift * b < 0 else 0), -.02 * b, .05); lower += [tube([(b * .075 * wide + shift, 0, hip + .02), (b * .080 * wide + shift * .5, -.015, .44), foot], .068 * wide, legs, tip=.72), ball(.052, (foot[0], -.05, .035), '#2f2925', (.95, 1.7, .70))]
    hem = .44 if long else .70
    upper.append(lathe([(.172 * wide, hem), (.166 * wide, .84), (.158 * wide, .98), (.170 * wide, 1.10), (.150 * wide, 1.19), (.092 * wide, 1.265), (.050, 1.31)], (0, 0, -hip), coat, 28)); upper[-1].scale = (1, .66, 1)
    front = lambda z: -.66 * wide * (.172 if z < .85 else .160 if z < 1.0 else .176 if z < 1.16 else .150) - .004
    if under: upper.append(prism([(-.052, .13), (.052, .13), (.012, 0)], .016, (0, front(1.1) + .020, 1.125 - hip), under, rot=(math.pi / 2 - .22, 0, 0)))
    upper += [tube([(.012, front(z), z - hip) for z in (hem + .02, .84, .98, 1.06, 1.13)], .0045, INK)] + [ball(.0095, (.034, front(z) - .002, z - hip), '#d8c8a4') for z in (.80, .92, 1.04)]
    for b in (-1, 1): upper += [ball(.062 * wide, (b * .128 * wide, .004, 1.172 - hip), coat, (1.05, .9, .85)), tube([(b * .062, .040, 1.315 - hip), (b * .070, -.030, 1.300 - hip), (b * .030, front(1.2) + .010, 1.225 - hip)], .020, coat, tip=.7)]
    if scarf and hat != 'headscarf': upper += [ball(.088, (0, -.006, 1.318 - hip), scarf, (1.05, .98, .52), rough=.08, size=.5), tube([(.030, front(1.2) - .014, 1.29 - hip), (.045, front(1.1) - .020, 1.17 - hip), (.038, front(1.1) - .018, 1.05 - hip)], .027, scarf, tip=1.15)]
    parts = lower + [group(upper, (shift, 0, hip), (lean, 0, 0))]
    # An arm is two straight parts and an elbow. Its hand is where it was told to be, or as near as it can come.
    for b, goal in ((-1, left), (1, right)):
        near = bool(sleeve) and goal == 'down'; a = Vector(bend((b * (.185 if near else .152) * wide, 0, 1.165))); hidden = goal is None; g = Vector((b * .168 * wide + shift, front(.8) * .60, .745)) if hidden else Vector((b * (.225 if near else .200) * wide + shift, -.20 if near else -.03, .640)) if goal == 'down' else Vector(mine(goal)); up, fore = .275, .265
        d = g - a; reach = min(d.length, (up + fore) * .985); d.normalize(); g = a + d * reach; k = (up * up - fore * fore + reach * reach) / (2 * reach); rise = math.sqrt(max(0, up * up - k * k))
        out = Vector((b * .30, .55, -1.0) if seat else (b * 1.0, .55, -.55)); out -= d * out.dot(d); out.normalize(); elbow = a + d * k + out * rise; cuff = elbow + (g - elbow) * .86
        arm = sleeve if near else coat; parts += [*([ball(.056 * wide, a, arm)] if near else []), tube([a, elbow], .050 * wide, arm, smooth=False, tip=.88), ball(.0445 * wide, elbow, arm), tube([elbow, cuff], .044 * wide, arm, smooth=False, tip=.86)]
        if not hidden: h = g - elbow; parts.append(ball(.034, g, skin, (.86, .95, 1.25), rot=h.to_track_quat('Z', 'Y').to_euler()))
    # The head. Its face is a brow, a nose and two short strokes.
    f = [cyl(.043, .12, (0, .008, -.085), skin, n=14), ball(.100, (0, .008, .112), skin, (.86, .98, 1.06)), ball(.066, (0, -.030, .052), skin, (.98, .92, .86)), tube([(0, -.086, .118), (0, -.112, .076), (0, -.092, .070)], .0145, skin, tip=1.15)]
    if hat != 'headscarf': f += [ball(.023, (b * .086, .012, .094), skin, (.5, .9, 1.35)) for b in (-1, 1)]
    # Any stroke gets an outline when it is printed. So an eye is one dot, and brow and mouth are hardly darker than the skin.
    dim = lambda k: shade(skin, k)
    f += [ball(.028, (b * .046, -.0640, .070), dim(1.06), (1.1, .9, .95)) for b in (-1, 1)]   # light on the cheeks
    for b in (-1, 1): f += [ball(.0072, (b * .034, -.0865, .100), '#2f2420', (1, .6, .7 if lids else 1.15)), tube([(b * .021, -.0860, .1345), (b * .038, -.0815, .1395), (b * .057, -.0700, .1335)], .0046, dim(.86))]
    if mouth and not beard: f.append(tube([(-.019, -.0875, .0350 + .008 * smile), (0, -.0920, .0335), (.019, -.0875, .0350 + .008 * smile)], .0042, dim(.84)))
    if beard: f.append(ball(.070, (0, -.028, .030), beard, (1.0, .94, .78), rough=.12, size=.5))
    if hat != 'headscarf' and cut != 'bald':
        f.append(ball(.106, (0, .030, .130), hair, (.92, .94, 1.0), rough=.08, size=.5))
        if cut == 'long': f += [ball(.060, (b * .070, .040, .045), hair, (.60, 1.0, 1.9), rough=.08) for b in (-1, 1)] + [ball(.085, (0, .065, .020), hair, (1.0, .6, 1.3))]
        elif cut == 'bun': f.append(ball(.044, (0, .085, .205), hair, rough=.08))
        elif cut == 'curls': f += [ball(.041, (.098 * math.cos(a), .034, .132 + .080 * math.sin(a)), hair, rough=.2, seed=a) for a in np.linspace(-.25, math.pi + .25, 9)]
        elif cut == 'side': f.append(ball(.060, (.030, -.045, .185), hair, (1.25, .8, .50), rough=.1))
    if hat == 'wool': f += [ball(.108, (0, .018, .158), '#5f7480', (.94, .98, .92)), _band(.100, .148, '#4c5f6a')]
    elif hat == 'bobble': f += [ball(.108, (0, .018, .158), '#b98a35', (.94, .98, .95)), _band(.100, .148, '#e6d9bb'), ball(.028, (0, .022, .272), '#e6d9bb', rough=.2)]
    elif hat == 'brim': f += [ball(.165, (0, .006, .165), '#75624b', (1, 1, .085)), lathe([(.100, 0), (.092, .070), (.060, .090), (0, .080)], (0, .010, .165), '#75624b', 26), tube([(.101 * math.cos(a), .010 + .101 * math.sin(a), .180) for a in np.linspace(0, math.tau, 25)], .009, '#3f342a')]
    elif hat == 'headscarf':
        # Cloth at first sight: it stands off the brow in two folds, crosses under the chin, and one end lies over the shoulder.
        dark = shade(scarf, .78); f += [ball(.120, (0, .046, .124), scarf, (.96, .92, 1.08), rough=.04, size=.6)]
        for k, col in ((0, scarf), (1, dark)): w = 1 + .10 * k; f.append(tube([(.076 * w * math.sin(a), -.040 + .020 * k + .012 * math.cos(a), .100 + .098 * w * math.cos(a)) for a in np.linspace(-2.6, 2.6, 17)], .013, col))
        f += [tube([(-.070, -.030, .030), (-.02, -.066, -.012), (.060, -.050, -.040), (.105, .0, -.050)], .030, scarf), tube([(.040, -.070, -.030), (.085, -.092, -.090), (.100, -.100, -.190), (.090, -.105, -.255)], .034, scarf, tip=1.25), tube([(.052, -.106, -.060), (.082, -.128, -.150), (.080, -.134, -.240)], .006, dark)]
    if cup: a, c = Vector(mine(left)), Vector(mine(right)); parts += [cyl(.030, .075, (*((a + c) / 2 + Vector((0, -.012, -.030))),), '#f1ead8', r2=.036, n=14)]
    at = bend((0, .004, 1.345)); parts.append(group(f, at, (look[1] + lean * .4, look[2], look[0]), 1.17))
    if seat: parts = [group(parts, (0, 0, -low)), *chair(legs)]
    return group(parts, (x, y, 0), (0, 0, turn), (1, 1, tall))
def chair(legs):
    """A light wheelchair, and the legs of whoever sits in it."""
    s = []; frame = '#3f6b8c'
    for b in (-1, 1):
        s += [tube([(b * .08, .02, .50), (b * .095, -.30, .52)], .070, legs, tip=.86), ball(.060, (b * .095, -.30, .515), legs), tube([(b * .095, -.30, .51), (b * .095, -.34, .13)], .056, legs, tip=.8), ball(.050, (b * .095, -.385, .105), '#2f2925', (.95, 1.7, .70))]
        wheel = [tube([(0, .30 * math.cos(a), .30 * math.sin(a)) for a in (math.tau * i / 30 for i in range(31))], .017, INK, smooth=False), *(tube([(0, 0, 0), (0, .29 * math.cos(a), .29 * math.sin(a))], .0045, '#8d877a', smooth=False) for a in (math.tau * i / 10 for i in range(10))), ball(.028, (0, 0, 0), frame)]
        s += [group(wheel, (b * .245, .06, .30)), tube([(b * .20, .19, .40), (b * .20, .21, .86), (b * .20, .31, .90)], .015, frame), tube([(b * .20, .19, .43), (b * .20, -.30, .42), (b * .16, -.38, .10)], .015, frame), tube([(b * .21, .17, .68), (b * .21, -.14, .68)], .020, '#2f2925', smooth=False)]
    return s + [box((.38, .40, .035), (0, 0, .415), '#2f3b45'), box((.38, .03, .36), (0, .20, .47), '#2f3b45'), box((.26, .13, .018), (0, -.39, .06), frame)]
def _band(r, z, col): o = tube([(r * .95 * math.cos(a), r * math.sin(a) + .012, 0) for a in (math.tau * i / 24 for i in range(25))], .019, col, smooth=False); o.location = (0, 0, z); return o

def bench(x, y, wide=STEP):
    """Two boards on trestles, low. Empty, all of its pale top is seen."""
    s = [box((wide - .06, .19, .035), (0, b * .100, .41), ('#e3c897', '#dcbf8c')[b > 0]) for b in (-1, 1)]
    for a in (-1, 1): s += [box((.05, .36, .04), (a * (wide / 2 - min(.15, wide * .2)), 0, .37), '#b08a5d'), *(tube([(a * (wide / 2 - min(.15, wide * .2)), b * .10, .38), (a * (wide / 2 - min(.15, wide * .2)), b * .17, 0)], .024, '#b08a5d', smooth=False) for b in (-1, 1))]
    group(s, (x, y, 0))
TOP = .445
def basket(x, y, r, much=6, turn=0.0, up=TOP, room=0):
    """Wicker, and in it a linen cloth in folds with a blue-grey border. room keeps the cloth off the rim, where one sees it large. The truffles lie on that. The top of its handle is at TOP + .33."""
    s = [lathe([(.110, 0), (.140, .060), (.155, .125), (.162, .130)], (0, 0, 0), '#9a6d42', 26), *(_ringed(.121 + .014 * k, .026 + .036 * k, '#76502f') for k in range(3)), _ringed(.160, .130, '#b98a58')]
    # A square cloth: it dips in the middle, comes over the rim, and its corners hang down outside, each in its own way.
    seed = r.uniform(0, 9); n, half = 44, .190; bm = bmesh.new(); grid = []
    def drop(u, v):
        d = math.hypot(u, v); a = math.atan2(v, u); fold = .012 * math.sin(a * 5 + seed) + .006 * math.sin(a * 9 + seed * 2)
        if d < .150: return (u, v, .150 + .020 * math.cos(d / .150 * math.pi) * -.6 + fold * d / .150)
        over = d - .150; out = .150 + (.028 + room) * (1 - math.exp(-over * 22)) + fold * 1.2; return (out * math.cos(a), out * math.sin(a), .162 + room * .6 + fold - over * .95)
    for i in range(n + 1): grid.append([bm.verts.new(drop((i / n * 2 - 1) * half, (k / n * 2 - 1) * half)) for k in range(n + 1)])
    linen, border = '#ece5d3', '#8b9ba6'; o = None
    for i in range(n):
        for k in range(n): f = bm.faces.new((grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1])); f.material_index = 1 if any(t in (4, 5, n - 6, n - 5) for t in (i, k)) else 0
    o = press._obj(bm, linen, sharp=80); o.data.materials.append(ink(border)); o.rotation_euler = (0, 0, r.uniform(.5, 1.1)); s.append(o)
    for i in range(much): a = i * 2.4 + seed; d = .054 * math.sqrt(i); s.append(ball(r.uniform(.032, .043), (d * math.cos(a), d * math.sin(a), .178 - d * .10), ('#3a302a', '#4a3d34', '#2f2723')[i % 3], (1, 1, .86), rough=.22, size=.4, seed=i + x))
    s.append(tube([(-.158, 0, .12), (-.150, 0, .24), (-.085, 0, .325), (.085, 0, .325), (.150, 0, .24), (.158, 0, .12)], .0135, '#9a6d42')); group(s, (x, y, up), (0, 0, turn))
def yours(out, name):
    """The player's own basket, in the frame of the boxes: empty, nearly empty, half full and full."""
    reset(); stage(92, 84, 44, 66, px=158, elev=math.radians(36), azim=62, sun=(-1, .7, 2.2)); basket(0, 0, random.Random(5), 0, 1.15, up=0, room=.050); q = random.Random(8)
    lies = {'empty': [], 'low': [(-.03, .02, 0), (.055, -.02, 0)], 'half': [(.08 * math.cos(a), .08 * math.sin(a), 0) for a in (.3, 1.6, 2.8, 4.0, 5.2)] + [(0, 0, .015)], 'full': [(.105 * math.cos(a), .105 * math.sin(a), .008) for a in (math.tau * i / 8 for i in range(8))] + [(.055 * math.cos(a), .055 * math.sin(a), .050) for a in (.4, 1.7, 2.9, 4.2, 5.4)] + [(0, .0, .088)]}[name]
    for i, (x, y, z) in enumerate(lies): ball(q.uniform(.036, .046), (x, y, .168 + z), ('#3a302a', '#4a3d34', '#2f2723')[i % 3], (1, 1, .88), rough=.22, size=.4, seed=i)
    pull(f'{out}/quercy-basket-{name}.png', 92, 84, spp=40, seed=3, pitch=6, outline=2, shadow=.4)
def _ringed(rad, z, col): o = tube([(rad * math.cos(a), rad * math.sin(a), 0) for a in (math.tau * i / 24 for i in range(25))], .010, col, smooth=False); o.location = (0, 0, z); return o

SKINS = ('#e6bd98', '#d09a76', '#a8703f', '#8a5a41', '#ecc9ab', '#c08a60')
at = lambda i: FIRST + STEP * i
# Who stands at each place, how, and where their basket is. The same people stand there on every market day.
GRIP = TOP + .335
GAP = .27           # the fifth bench is a short one, and beside it a wheelchair has room
SELLERS = {
    # Hands folded, and an eye on her basket.
    0: (.24, dict(turn=.10, skin=SKINS[0], coat='#4f6473', long=True, hair='#e3dccd', cut='bun', scarf='#a5563f', tall=.93, look=(.25, .34, .05), lean=.05, smile=1, left=(-.045, .20, .84), right=(.035, .18, .83), lids=True)),
    # Arms folded, and in no hurry.
    1: (-.21, dict(turn=-.12, skin=SKINS[2], coat='#7a5a3c', legs='#3b4350', hair='#241a17', hat='wool', beard='#2f2420', tall=1.03, wide=1.10, look=(.30, .02, -.05), left=(.10, .22, .97), right=(-.09, .19, .93))),
    # He tells her something, and has his thumb on the handle meanwhile.
    2: (-.17, dict(turn=.55, skin=SKINS[1], coat='#5b6445', legs='#5a4a3a', hair='#a59b8e', hat='brim', under='#d9cdb0', tall=1.04, wide=1.12, look=(.45, .04, -.06), smile=1, shift=.03, left=(-.17, .02, GRIP), right=(.26, .10, 1.02))),
    # She listens.
    3: (.18, dict(turn=-.42, skin=SKINS[5], coat='#6d5468', long=True, scarf='#4a7f86', hat='headscarf', tall=.97, look=(-.45, .02, .10), smile=1, left=(-.02, .20, 1.02), right=(.24, .02, GRIP), shift=.02)),
    # Has the basket in the lap, and turns to whoever stands at the next bench.
    4: (.27, dict(turn=.30, seat=True, skin=SKINS[0], coat='#8c6a34', legs='#41506a', hair='#8d8278', cut='short', under='#ece3cf', look=(.30, .06, -.05), left=(-.33, .02, .87), right=(.0, -.05, .84), smile=1)),
    # Puts the cloth straight.
    5: (-.10, dict(turn=-.06, skin=SKINS[3], coat='#8a4a3c', hair='#2a1d18', cut='curls', under='#d8c08a', tall=1.0, lean=.24, look=(-.12, .26, 0), smile=1, left=(-.24, -.03, TOP + .20), right=(.04, .0, GRIP - .03), lids=True)),
    # Something hot between two hands.
    6: (.22, dict(turn=.20, skin=SKINS[4], coat='#46587a', long=True, hair='#a8602f', cut='long', scarf='#d8cba6', tall=.98, look=(.10, .16, .06), left=(-.05, .10, 1.10), right=(.05, .10, 1.10), cup=True)),
    # Too young to stand still, and there is something to be seen up the street.
    7: (-.20, dict(turn=-.50, skin=SKINS[4], coat='#47665f', legs='#4b5a6e', hair='#6b4a33', hat='bobble', tall=.90, wide=.90, look=(-.55, -.06, .08), shift=-.035)),
}
# The second row, when the street is full. Each stands between two of the first.
BEHIND = [
    dict(turn=-.25, skin=SKINS[1], coat='#5a5348', hair='#4a372b', cut='side', tall=1.10, look=(-.35, .22, .04), left='down'),
    dict(turn=.50, skin=SKINS[5], coat='#7c4550', hair='#2a1d18', cut='long', tall=1.05, look=(.45, .04, .08), scarf='#c9b88e', left='down', right='down'),
    dict(turn=-.45, skin=SKINS[0], coat='#3f4c5c', hair='#d8d1c4', beard='#d8d1c4', tall=1.10, wide=1.05, look=(-.45, .02, -.04)),
    dict(turn=.10, skin=SKINS[4], coat='#6c7a55', hair='#c9a560', cut='bun', tall=1.07, look=(.55, -.02, 0), smile=1, right='down'),
    dict(turn=-.15, skin=SKINS[3], coat='#4a6670', hair='#241a17', cut='curls', tall=1.12, look=(-.20, .28, .05), under='#d9cdb0', left='down', right='down'),
    dict(turn=.05, skin=SKINS[1], coat='#5f4a60', hair='#8d8278', hat='wool', tall=1.09, wide=1.06, look=(-.50, .05, .06)),
    dict(turn=.40, skin=SKINS[2], coat='#8b6b45', hair='#1f1716', cut='short', tall=1.10, look=(.35, .20, -.05), under='#ece3cf', left='down'),
]

def apart(r, n, xs, zs, far):
    """Places for loose stones, none of them on another."""
    out = []
    for _ in range(n):
        p = (r.uniform(*xs), r.uniform(*zs))
        if all(abs(p[0] - a) > far[0] or abs(p[1] - b) > far[1] for a, b in out): out.append(p)
    return out

def houses(r):
    """Two plain fronts of pale stone with their shutters. No house of any real village."""
    y = 1.75; box((4.3, .5, 4.2), (-2.75, y + .25, 0), '#e9dfc8'); box((5.2, .5, 4.2), (2.02, y + .33, 0), '#ddd0b4')
    for x0, x1 in ((-4.8, -.7), (-.5, 4.6)):
        for bx, bz in apart(r, 40, (x0 + .2, x1 - .2), (.15, 3.6), (.34, .16)):
            if .30 < bz < 2.0: continue   # a pale stone behind a head takes its outline away
            box((r.uniform(.12, .26), .03, r.uniform(.07, .11)), (bx, y + (.07 if x0 > -1 else -.005), bz), r.choice(('#d8ccb0', '#cfc1a2', '#f1e9d6')))
    def window(x, z, col, back=0.0):
        s = [box((.46, .05, .66), (0, 0, 0), '#4d5a62'), box((.56, .07, .07), (0, -.01, -.07), '#f3ecda'), box((.56, .07, .08), (0, -.01, .66), '#f3ecda'), box((.03, .07, .66), (0, -.01, 0), '#f3ecda'), box((.46, .07, .03), (0, -.01, .36), '#f3ecda')]
        s += [box((.27, .05, .70), (b * .40, -.02, -.02), col) for b in (-1, 1)] + [box((.21, .06, .018), (b * .40, -.03, .08 + .09 * k), INK) for b in (-1, 1) for k in range(7)]; group(s, (x, y - .01 + back, z))
    def door(x, col, back=0.0): group([box((.74, .06, 1.50), (0, 0, 0), '#f3ecda'), box((.58, .08, 1.40), (0, -.01, 0), col), *(box((.018, .09, 1.40), (b, -.015, 0), INK) for b in (-.1, .1)), ball(.03, (.20, -.07, .72), '#d9a23a')], (x, y - .02 + back, 0))
    window(-3.55, 2.18, '#7f98a0'); window(-1.75, 2.18, '#7f98a0'); door(-2.65, '#6b7f86'); window(.75, 2.10, '#8d9c78', .08); window(2.55, 2.10, '#8d9c78', .08); door(1.65, '#7c6a4c', .08)
    # A step runs along under them.
    box((9.6, .42, .07), (0, y - .20, 0), '#c9bda0')

def _print(out, full):
    pull(f'{out}/quercy-street-{full}.png', SW, SH, spp=32, denoise=4, shadow=0, seed=7, pitch=13, outline=4, calm=tuple(shade(c, k) for c in SKINS for k in (1, 1.06, .80, .76)))
    # Printed at twice the size, as a face of thirty pixels breaks up otherwise.
    path = f'{out}/quercy-street-{full}.png'; Image.open(path).resize((SW * 3, SH * 3), Image.LANCZOS).save(path)

def down(out, full='some'):
    """The rope has dropped, and people bend over baskets. Seen from nearer than before, and as full as the street was: 'few' and 'many' have the same benches, light and rope, and sellers who stood there before."""
    reset(); r = random.Random(44); stage(SW, SH, 184, 150, px=61, elev=math.radians(21), azim=80, scale=6, ground=False, sun=(-.7, 1.7, 1.5))
    prism([(-9, -7), (9, -7), (9, 3), (-9, 3)], .02, (0, 0, -.02), '#cdc4b0')
    for bx, by in apart(r, 200, (-3.6, 3.6), (-2.4, 1.40), (.32, .24)): ball(r.uniform(.05, .10), (bx, by, 0), r.choice(('#bdb39c', '#d9d1be', '#b3a88f')), (1.4, 1, .10), rough=.2, seed=r.random() * 9)
    houses(r)
    for x in (-3.0, -2.06, -1.12, .30, 1.24, 2.18, 3.12): bench(x, 0)
    who = lambda i, **k: {**SELLERS[i][1], **k}
    # Those who look stand wholly before the benches and are seen from the side: the far hand is on the basket, and the near arm hangs beside the coat.
    mustard = lambda x: person(x - .53, -.38, turn=1.30, sleeve='#85632c', skin=SKINS[3], coat='#a07a3a', legs='#3c4656', hair='#241a17', cut='short', under='#ece3cf', lean=.42, look=(-.25, .10, 0), left='down', right=(x - .13, -.06, GRIP), tall=.98)
    plum = lambda x: person(x - .53, -.38, turn=1.30, sleeve='#543848', skin=SKINS[4], coat='#6a4a5c', legs='#41506a', hair='#8a5a34', cut='bun', lean=.44, look=(-.25, .10, 0), left='down', right=(x - .13, -.06, GRIP), tall=.95)
    green = lambda x: person(x + .53, -.38, turn=-1.30, sleeve='#375343', skin=SKINS[1], coat='#4c6b5a', legs='#4b4540', hair='#d8d1c4', cut='side', scarf='#b98a35', lean=.40, look=(.25, .10, 0), left=(x + .13, -.06, GRIP), right='down', tall=1.0)
    brim = lambda x: person(x + .40, .44, **who(2, turn=-.45, look=(-.40, .22, .04), left=(x + .06, .02, GRIP), right=None, shift=0))
    beside = lambda i, x: person(x - .50, .46, **who(i, turn=.35, look=(.35, .20, -.05), lean=0, lids=False, cup=False, left=None, right=(x - .08, .02, GRIP)))
    baskets = {'few': ((-1.42, 5, .2), (1.60, 5, .25)), 'some': ((-2.86, 5, -.2), (-1.42, 5, .2), (.26, 6, -.15), (1.60, 5, .25)),
               'many': ((-3.22, 4, .1), (-2.80, 5, -.2), (-2.26, 5, .2), (-1.86, 4, 0), (-1.34, 5, .2), (-.92, 4, -.1), (.12, 6, -.15), (.54, 4, .2), (1.03, 5, 0), (1.46, 5, .25), (1.98, 4, -.2), (2.40, 5, .1), (2.90, 5, .2), (3.32, 4, -.1))}[full]
    for x, n, turn in baskets: basket(x, 0, random.Random(n + int(x * 9)), n, turn)
    if full == 'few': brim(-1.42); beside(5, 1.60); mustard(-1.42); green(1.60)
    elif full == 'some': person(-2.66, .46, **who(0, lean=0, lids=False, turn=.25, look=(.30, .14, .0), left=None, right=(-2.86, .02, GRIP))); brim(-1.42); beside(5, 1.60); mustard(-1.42); plum(.26); green(1.60)
    else:
        brim(-1.34); beside(3, 1.46); beside(1, -1.86); beside(5, .54); beside(6, 2.40); mustard(-1.34); plum(.12); green(1.46)
        for i, (x, one) in enumerate(zip((-2.85, -1.66, -.42, .50, 1.44, 2.38, 3.05), BEHIND)): person(x, 1.08, **(one if i != 1 else {**one, 'left': None, 'right': None}))   # her hand hung at the mouth of the one before her
    # It hangs from its hooks and lies on the stones between the posts.
    posts = (-2.70, -.62, 1.46, 3.54); y = -.98
    for x in posts: cyl(.085, .03, (x, y, 0), '#4b4643', n=18); cyl(.022, .62, (x, y, 0), '#4b4643', n=10); ball(.040, (x, y, .64), '#4b4643')
    for k, (a, b) in enumerate(zip(posts, posts[1:])):
        wave = [(a + .10 + (b - a - .20) * t, y - .06 + .16 * math.sin(t * math.tau * 1.5 + k * 2) * math.sin(math.pi * t), .022) for t in np.linspace(0, 1, 17)]
        tube([(a, y - .02, .58), (a + .035, y - .05, .34), (a + .05, y - .06, .10), *wave, (b - .05, y - .06, .10), (b - .035, y - .05, .34), (b, y - .02, .58)] if k == 0 else [(a + .30, y - .16, .022), *wave[3:], (b - .05, y - .06, .10), (b - .035, y - .05, .34), (b, y - .02, .58)], .022, '#c8402f').visible_shadow = False
    _print(out, 'down' if full == 'some' else f'down-{full}')

def street(out, full):
    """A village street in winter, just before the sale: the rope is up, and nobody who buys is in the picture, as the player does not know how many came. How full it is shows by the benches, the baskets and the people behind them, all of the same measure."""
    if full.startswith('down'): return down(out, full[5:] or 'some')
    reset(); r = random.Random(31); stage(SW, SH, 178, 154, px=45.5, elev=math.radians(21), azim=80, scale=6, ground=False, sun=(-.7, 1.7, 1.5))
    prism([(-9, -7), (9, -7), (9, 3), (-9, 3)], .02, (0, 0, -.02), '#cdc4b0')
    for bx, by in apart(r, 220, (-4.6, 4.6), (-2.6, 1.40), (.32, .24)): ball(r.uniform(.05, .10), (bx, by, 0), r.choice(('#bdb39c', '#d9d1be', '#b3a88f')), (1.4, 1, .10), rough=.2, seed=r.random() * 9)
    houses(r); taken = TAKEN[full]
    for i in range(PLACES):
        bench(at(i) + GAP, 0, .38) if i == 4 else bench(at(i), 0)
        if i not in taken: continue
        beside, who = SELLERS[i]; move = lambda p: p if p in (None, 'down') else (at(i) + p[0], p[1], p[2]); person(*((at(i) - .16, .30) if i == 4 else (at(i), .43)), **{**who, 'left': move(who.get('left')), 'right': move(who.get('right'))}); turns = (.25, -.2, .1); basket(at(i) + beside, .0, random.Random(i + 3), 5, turns[i % 3])
        if full == 'many' and i == 4: basket(at(i) - .16, -.02, random.Random(33), 4, .30, up=.60)
        elif full == 'many': basket(at(i) + beside - math.copysign(.40, beside), .0, random.Random(i + 23), 4 + i % 2, turns[(i + 1) % 3])
    if full == 'many':
        for i, who in enumerate(BEHIND): person(at(i + .5) + (.06, -.05, .03)[i % 3], 1.08, **who)
    # The rope, on iron posts, well before the benches, so that it hides none of them.
    posts = [FIRST - .55 + k * (STEP * PLACES + .16) / 3 for k in range(4)]; y = -.98
    for x in posts: cyl(.085, .03, (x, y, 0), '#4b4643', n=18); cyl(.022, .62, (x, y, 0), '#4b4643', n=10); ball(.040, (x, y, .64), '#4b4643')
    for a, b in zip(posts, posts[1:]): tube([(a + (b - a) * t, y - .01, .59 - .19 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 9)], .027, '#c8402f').visible_shadow = False
    _print(out, full)


if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: kind, _, rest = name.partition(':'); {'land': land, 'sky': sky, 'oak': block, 'tile': tile, 'fence': lambda out, _: fence(out), 'street': street, 'basket': yours}[kind](out, rest)
