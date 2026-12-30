"""Drafts for the sixth orchard, in Quercy in the south-west of France: a grove that somebody's grandfather planted, on thin ground over limestone, and the street of its market.

Nothing here is packed yet. The slab, the blocks and the hut have the places of Gisborne's land and shed. docs/plans/looks.md tells what the look goes back to.
Usage: quercy.py <out dir> <land:summer | sky:summer | oak:0-summer ... oak:2-summer | tile:ring | fence | street:few | street:some | street:many> ...
"""
import math, random, sys
from press import *
import press
from land import HX, HY, W, H, OX, OY, edge, fence_back, layer
from living import over, save, W as SKY_W, H as SKY_H, BACK

GRASS = {'summer': '#b7b284'}
BLADES = {'summer': ('#8f8f5e', '#d6cfa0')}
LEAF = {'summer': ('#66753f', '#78874a', '#59683a')}
STONE = ('#e2dccb', '#cfc8b4', '#f0ecdf')
BARK, DEAD = '#57493e', '#a79c8c'
CLAY, LIME = '#a2593a', '#dedacb'

def oak(x, y, size, r, season='summer', spread=1.0, bare=(-2.6,)):
    """An old one: a short thick trunk that leans, heavy limbs that start low, a crown with holes in it, and dead wood that nobody took out."""
    lx, ly = r.uniform(-.05, .05) * size, r.uniform(-.05, .05) * size; fork = (x + lx, y + ly, .36 * size)
    tube([(x, y, -.01), (x + lx * .2, y + ly * .2, .15 * size), fork], .070 * size, BARK, tip=.78); cyl(.105 * size, .06 * size, (x, y, 0), BARK, r2=.07 * size, n=10)
    n = 7; dead = {round((b % math.tau) / math.tau * n) % n for b in bare}
    for i in range(n):
        a = math.tau * i / n + r.uniform(-.25, .25); far = size * r.uniform(.30, .42) * spread; up = size * r.uniform(.54, .68); c, s = math.cos(a), math.sin(a)
        if i not in dead and math.cos(a + math.pi / 4) > .55: far *= .50; up = size * .74   # what grows towards us would hide the trunk and the ring
        elbow = (fork[0] + far * .55 * c, fork[1] + far * .55 * s, fork[2] + (up - .36 * size) * .35 + .03); tip = (fork[0] + far * c, fork[1] + far * s, up)
        if i in dead:
            top = (fork[0] + size * .40 * c, fork[1] + size * .40 * s, size * .86); tube([fork, elbow, top], .034 * size, DEAD, tip=.35)
            for b in (-.6, .7): tube([tuple(p + (q - p) * .55 for p, q in zip(elbow, top)), (top[0] + .09 * size * math.cos(a + b), top[1] + .09 * size * math.sin(a + b), size * .95)], .017 * size, DEAD, tip=.4)
            continue
        tube([fork, elbow, tip], .036 * size, BARK, tip=.45)
        ball(size * r.uniform(.120, .160), (*tip[:2], tip[2] + .03 * size), LEAF[season][i % 3], (1.15, 1.15, .66), rough=.36, size=.40, seed=i + r.random() * 9)
    for i in range(3):
        a = math.tau * i / 3 + r.uniform(0, 1); ball(size * r.uniform(.12, .155), (fork[0] + .16 * size * math.cos(a), fork[1] + .14 * size * math.sin(a), size * r.uniform(.76, .86)), LEAF[season][(i + 1) % 3], (1.1, 1.1, .70), rough=.36, size=.40, seed=r.random() * 9)

def block(out, rest):
    """One oak stands for a block here, as they are planted so far apart. Its ring is on the tile."""
    which, season = rest.split('-'); reset(); r = random.Random(5 + int(which)); stage(110, 112, 52, 82); oak(0, .02, .92, r, season, bare=((-2.5,), (.7,), (2.2,))[int(which)]); pull(f'{out}/quercy-oak-old-{which}-{season}.png', 110, 112, seed=6)

def stone(x, y, r, wide=.05, z=0): ball(wide, (x, y, z), r.choice(STONE), (1.35, 1.0, .55), rough=.25, size=.7, seed=x * 9 + y * 5, rot=(0, 0, r.uniform(0, 3)))

def tile(out):
    """Thin grass at the corners, and round the oak the bare ring in which nothing grows while there is truffle under it."""
    reset(); r = random.Random(3); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#a9a678')
    prism([((.415 + .022 * math.sin(a * 3 + 1) + r.uniform(-.008, .008)) * math.cos(a), (.415 + .022 * math.sin(a * 3 + 1)) * math.sin(a)) for a in (math.tau * i / 40 for i in range(40))], .008, (0, 0, .02), '#cdb99b')
    for i in range(9): a, d = r.uniform(0, math.tau), r.uniform(.05, .30); ball(r.uniform(.05, .09), (d * math.cos(a), d * math.sin(a), .024), r.choice(('#c2a583', '#d8c8ad', '#bd977a')), (1.4, 1, .08), rough=.3, size=.5, seed=i)
    for _ in range(20): a, d = r.uniform(0, math.tau), r.uniform(.10, .38); stone(d * math.cos(a), d * math.sin(a), r, r.uniform(.012, .026), .03)
    for _ in range(46):
        x, y = r.uniform(-.43, .43), r.uniform(-.43, .43)
        if math.hypot(x, y) < .455: continue
        for k in (-1, 0, 1): tube([(x, y, .02), (x + .02 * k, y + .012 * k, .075)], .009, r.choice(BLADES['summer']), tip=.4)
    pull(f'{out}/quercy-tile-ring.png', w, h, shadow=0, seed=11)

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
    oak(-2.18, 2.66, 1.30, r, season); oak(-.62, 2.72, 1.16, r, season, 1.05)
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

def sky(out, season):
    """Almost level: two long low lines of oak wood, crown by crown, under a pale still sky."""
    high, cloud, far, near, field = (np.array(rgb(c)) for c in ('#b9cbd2', '#eeece2', '#a6b0a0', '#7b8862', '#c2b985')); ink_ = np.array(rgb(INK))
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
TAKEN = {'few': (2, 5), 'some': (0, 2, 3, 5, 7), 'many': tuple(range(8))}

def person(x, y, turn, r, skin, coat, trousers='#3f434c', hair='#3b2c24', cut='short', hat=None, scarf=None, tall=1.0, wide=1.0, glasses=False, beard=None, hands='front', seat=False):
    """Somebody in a winter coat, facing us. Large enough for a face with ears, and no larger."""
    drop = -.40 if seat else 0; s = []
    if seat:
        for b in (-1, 1): s += [_wheel(.31, (b * .27, .02, .31)), tube([(b * .09, -.02, .47), (b * .10, -.34, .46), (b * .10, -.36, .10)], .070, trousers, tip=.8), ball(.065, (b * .10, -.41, .07), '#2c2623', (1, 1.5, .8))]
        s += [box((.42, .40, .05), (0, .02, .36), '#46505a'), box((.40, .04, .42), (0, .22, .40), '#46505a')]
    else:
        for b in (-1, 1): s += [cyl(.072 * wide, .62, (b * .092, 0, .06), trousers, r2=.082 * wide, n=14), ball(.075, (b * .097, -.045, .045), '#2c2623', (1, 1.55, .75))]
    s.append(lathe([(.205 * wide, .52), (.212 * wide, .60), (.196 * wide, .86), (.205 * wide, 1.08), (.165 * wide, 1.21), (.07, 1.275)], (0, 0, drop), coat, 26)); s[-1].scale = (1, .74, 1)
    s.append(tube([(0, -.158 * wide, .60 + drop), (0, -.152 * wide, 1.12 + drop)], .008, INK, smooth=False))
    for b in (-1, 1):
        sh = (b * .195 * wide, 0, 1.13 + drop)
        if hands == 'front': s += [tube([sh, (b * .275 * wide, -.05, .90 + drop), (b * .10, -.235, .80 + drop)], .060 * wide, coat, tip=.85), ball(.048, (b * .055, -.250, .795 + drop), skin)]
        elif hands == 'pockets': s.append(tube([sh, (b * .30 * wide, .02, .92 + drop), (b * .195 * wide, -.10, .74 + drop)], .062 * wide, coat, tip=.9))
        else: s += [tube([sh, (b * .25 * wide, -.02, .92 + drop), (b * .235 * wide, -.07, .66 + drop)], .058 * wide, coat, tip=.85), ball(.046, (b * .235 * wide, -.08, .625 + drop), skin)]
    z = 1.43 + drop; s += [cyl(.062, .14, (0, 0, 1.22 + drop), skin), ball(.158, (0, 0, z), skin, (.90, .92, 1.10)), ball(.033, (0, -.150, z - .015), skin, (1, 1.15, .95))]
    if hat != 'headscarf': s += [ball(.040, (b * .143, .005, z - .005), skin, (.55, .9, 1.25)) for b in (-1, 1)]
    for b in (-1, 1): s += [ball(.0170, (b * .055, -.139, z + .020), INK, (1, .6, 1.3)), tube([(b * .032, -.140, z + .076), (b * .058, -.138, z + .086), (b * .086, -.122, z + .074)], .0055, hair if hair != '#e3dccd' else '#a9a195')]
    s.append(tube([(-.060, -.128, z - .048), (-.03, -.140, z - .074), (0, -.143, z - .080), (.03, -.140, z - .074), (.060, -.128, z - .048)], .0080, '#7a3a30'))
    if glasses: s += [_hoop(.040, (b * .056, -.158, z + .022)) for b in (-1, 1)]
    if beard: s.append(ball(.120, (0, -.022, z - .096), beard, (.98, .92, .72), rough=.12, size=.4)); s.append(tube([(-.052, -.140, z - .050), (0, -.156, z - .076), (.052, -.140, z - .050)], .010, '#7a3a30'))
    if hat != 'headscarf' and cut != 'bald':
        s.append(ball(.166, (0, .030, z + .035), hair, (.94, .92, 1.02), rough=.07, size=.4))
        if cut == 'long': s += [ball(.10, (b * .118, .060, z - .11), hair, (.62, .9, 1.7), rough=.08) for b in (-1, 1)]
        elif cut == 'bun': s.append(ball(.075, (0, .05, z + .195), hair, rough=.08))
        elif cut == 'curls': s += [ball(.068, (.150 * math.cos(a), .045, z + .055 + .125 * math.sin(a)), hair, rough=.2, seed=a) for a in np.linspace(-.35, math.pi + .35, 9)]
    if hat == 'wool': s += [ball(.166, (0, .020, z + .100), scarf or '#a5492f', (.96, .96, 1.08)), _band(.158, z + .086, '#d8ccb0')]
    elif hat == 'bobble': s += [ball(.170, (0, .020, z + .088), '#c99a35', (.97, .97, .92)), _band(.158, z + .092, '#f0e6cd'), ball(.050, (0, .02, z + .245), '#f0e6cd', rough=.2)]
    elif hat == 'brim': s += [cyl(.215, .018, (0, .02, z + .112), '#6b5a45', n=30), cyl(.150, .115, (0, .02, z + .12), '#6b5a45', r2=.125, n=26)]
    elif hat == 'hood': s += [ball(.190, (0, .055, z + .015), coat, (1.0, .84, 1.10))]
    elif hat == 'headscarf': s += [ball(.182, (0, .038, z + .018), scarf, (.98, .86, 1.10)), ball(.155, (0, .000, z - .175), scarf, (1.05, .92, .62))]
    if scarf and hat not in ('headscarf', 'wool'): s += [ball(.120, (0, -.010, 1.265 + drop), scarf, (1.12, 1.02, .50)), box((.090, .035, .26), (.055, -.150, 1.02 + drop), scarf, rot=(.12, 0, 0))]
    return group(s, (x, y, 0), (0, 0, turn), (1, 1, tall))
def _hoop(r, loc): o = tube([(r * math.cos(a), 0, r * math.sin(a)) for a in (math.tau * i / 16 for i in range(17))], .0055, '#a8772a', smooth=False); o.location = loc; return o
def _band(r, z, col): o = tube([(r * math.cos(a), r * math.sin(a) + .008, 0) for a in (math.tau * i / 24 for i in range(25))], .026, col, smooth=False); o.location = (0, 0, z); return o
def _wheel(r, loc):
    o = [tube([(0, r * math.cos(a), r * math.sin(a)) for a in (math.tau * i / 26 for i in range(27))], .020, INK, smooth=False), *(tube([(0, 0, 0), (0, r * math.cos(a), r * math.sin(a))], .005, '#8d877a', smooth=False) for a in (math.tau * i / 8 for i in range(8)))]
    return group(o, loc)

def bench(x, y):
    """Low, of plain boards. Empty, all of its pale top is seen."""
    s = [box((STEP - .07, .40, .045), (0, 0, .40), '#e3c897')] + [box((.05, .32, .40), (b * (STEP / 2 - .15), 0, 0), '#b08a5d') for b in (-1, 1)]; group(s, (x, y, 0))
def basket(x, y, r, much=6):
    """Wicker, a checked cloth, and black truffles on it."""
    s = [lathe([(.115, 0), (.165, .145), (.176, .150)], (0, 0, 0), '#8a5f38', 24), *(_ringed(.122 + .012 * k, .028 + .040 * k, '#6d4727') for k in range(3)), ball(.186, (0, 0, .140), '#f6efe2', (1, 1, .42))]
    for k in (-1, 0, 1):
        d = k * .092; half = math.sqrt(.186 ** 2 - d * d) * .97; lift = lambda u, v: .140 + .42 * math.sqrt(max(0, .186 ** 2 - u * u - v * v)) + .002
        for flip in (0, 1): s.append(tube([((d, v) if flip else (v, d)) + (lift(d, v),) for v in np.linspace(-half, half, 9)], .021, '#c23b34', smooth=False))
    for i in range(much): a = i * 2.4; d = .030 * math.sqrt(i) * 1.15; s.append(ball(r.uniform(.034, .042), (d * math.cos(a), d * math.sin(a) - .01, .226 - d * .18), '#2f2723', rough=.22, size=.4, seed=i + x))
    s.append(tube([(-.165, 0, .14), (-.150, 0, .30), (0, 0, .385), (.150, 0, .30), (.165, 0, .14)], .015, '#8a5f38')); group(s, (x, y, .445), (0, 0, r.uniform(-.35, .35)))
def _ringed(rad, z, col): o = tube([(rad * math.cos(a), rad * math.sin(a), 0) for a in (math.tau * i / 24 for i in range(25))], .012, col, smooth=False); o.location = (0, 0, z); return o

SKINS = ('#edc4a0', '#d9a27c', '#a8703f', '#6e4430', '#f0ccae', '#c58a5e')
# Who stands at each place. They are the same people on every market day, so that only their number tells.
SELLERS = [
    dict(skin=SKINS[0], coat='#4d6272', hair='#e3dccd', cut='bun', scarf='#b5482f', glasses=True, tall=.93),
    dict(skin=SKINS[3], coat='#7d4a35', hair='#241a17', cut='short', beard='#241a17', hat='wool', scarf='#b5572f', tall=1.05, wide=1.08),
    dict(skin=SKINS[1], coat='#51613f', hair='#b9b0a2', cut='short', hat='brim', tall=1.02, wide=1.10, hands='pockets'),
    dict(skin=SKINS[5], coat='#6b4a63', scarf='#d3a24b', hat='headscarf', tall=.96),
    dict(skin=SKINS[4], coat='#39465c', hair='#b06a34', cut='long', scarf='#cfc3a4', tall=.99),
    dict(skin=SKINS[2], coat='#8a3f35', hair='#2a1d18', cut='curls', scarf='#e0c87f', tall=.97, hands='sides'),
    dict(skin=SKINS[0], coat='#5c5148', hair='#8d8278', cut='short', beard='#a59b8e', seat=True, scarf='#4f7a78'),
    dict(skin=SKINS[1], coat='#3f5a56', hair='#4a3426', cut='short', hat='bobble', tall=.90, wide=.94, hands='pockets'),
]
# Behind them when the street is full.
BEHIND = [
    dict(skin=SKINS[4], coat='#6a5a44', hair='#5a4030', cut='short', tall=1.10), dict(skin=SKINS[2], coat='#454f6b', hair='#1f1716', cut='long', tall=1.06, scarf='#c9793f'),
    dict(skin=SKINS[0], coat='#713f47', hair='#d9b56c', cut='bun', tall=1.09), dict(skin=SKINS[3], coat='#4f6a4a', hair='#1f1716', cut='curls', tall=1.12, glasses=True),
    dict(skin=SKINS[5], coat='#3d3f48', hair='#e3dccd', cut='short', tall=1.07, beard='#e3dccd'), dict(skin=SKINS[1], coat='#7a5c39', hair='#4a3426', cut='short', tall=1.13, hat='wool', scarf='#37546b'),
    dict(skin=SKINS[4], coat='#55707a', hair='#a5492f', cut='curls', tall=1.08),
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
        for bx, bz in apart(r, 40, (x0 + .2, x1 - .2), (.15, 3.6), (.34, .16)): box((r.uniform(.12, .26), .03, r.uniform(.07, .11)), (bx, y + (.07 if x0 > -1 else -.005), bz), r.choice(('#d8ccb0', '#cfc1a2', '#f1e9d6')))
    def window(x, z, col, back=0.0):
        s = [box((.46, .05, .66), (0, 0, 0), '#4d5a62'), box((.56, .07, .07), (0, -.01, -.07), '#f3ecda'), box((.56, .07, .08), (0, -.01, .66), '#f3ecda'), box((.03, .07, .66), (0, -.01, 0), '#f3ecda'), box((.46, .07, .03), (0, -.01, .36), '#f3ecda')]
        s += [box((.27, .05, .70), (b * .40, -.02, -.02), col) for b in (-1, 1)] + [box((.21, .06, .018), (b * .40, -.03, .08 + .09 * k), INK) for b in (-1, 1) for k in range(7)]; group(s, (x, y - .01 + back, z))
    def door(x, col, back=0.0): group([box((.74, .06, 1.50), (0, 0, 0), '#f3ecda'), box((.58, .08, 1.40), (0, -.01, 0), col), *(box((.018, .09, 1.40), (b, -.015, 0), INK) for b in (-.1, .1)), ball(.03, (.20, -.07, .72), '#d9a23a')], (x, y - .02 + back, 0))
    window(-3.55, 2.18, '#7f98a0'); window(-1.75, 2.18, '#7f98a0'); door(-2.65, '#6b7f86'); window(.75, 2.10, '#8d9c78', .08); window(2.55, 2.10, '#8d9c78', .08); door(1.65, '#7c6a4c', .08)
    # A step runs along under them.
    box((9.6, .42, .07), (0, y - .20, 0), '#c9bda0')

def street(out, full):
    """A village street in winter, just before the sale: the rope is up, and nobody who buys is in the picture, as the player does not know how many came. How full it is shows by the benches, the baskets and the people behind them, all of the same measure."""
    reset(); r = random.Random(31); stage(SW, SH, 178, 154, px=45.5, elev=math.radians(21), azim=80, ground=False, sun=(-.7, 1.7, 1.5))
    prism([(-9, -7), (9, -7), (9, 3), (-9, 3)], .02, (0, 0, -.02), '#cdc4b0')
    for bx, by in apart(r, 220, (-4.6, 4.6), (-2.6, 1.40), (.32, .24)): ball(r.uniform(.05, .10), (bx, by, 0), r.choice(('#bdb39c', '#d9d1be', '#b3a88f')), (1.4, 1, .10), rough=.2, seed=r.random() * 9)
    houses(r); taken = TAKEN[full]
    for i in range(PLACES):
        x = FIRST + STEP * i; q = random.Random(i); bench(x, 0)
        if i not in taken: continue
        person(x, .50, q.uniform(-.25, .25), q, **SELLERS[i])
        if full == 'many':
            basket(x - .22, .0, q, 5); basket(x + .22, -.02, q, 4)
        else: basket(x, .0, q, 5)
    if full == 'many':
        for i, who in enumerate(BEHIND): q = random.Random(i + 40); person(FIRST + STEP * (i + .5), .98, q.uniform(-.2, .2), q, **{**who, 'hands': 'sides'})
    # The rope, on iron posts, well before the benches, so that it hides none of them.
    posts = [FIRST - .55 + k * (STEP * PLACES + .16) / 3 for k in range(4)]; y = -.98
    for x in posts: cyl(.085, .03, (x, y, 0), '#4b4643', n=18); cyl(.022, .62, (x, y, 0), '#4b4643', n=10); ball(.040, (x, y, .64), '#4b4643')
    for a, b in zip(posts, posts[1:]): tube([(a + (b - a) * t, y - .01, .59 - .19 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 9)], .027, '#c8402f').visible_shadow = False
    pull(f'{out}/quercy-street-{full}.png', SW, SH, spp=32, shadow=0, seed=7, pitch=6.5)

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: kind, _, rest = name.partition(':'); {'land': land, 'sky': sky, 'oak': block, 'tile': lambda out, _: tile(out), 'fence': lambda out, _: fence(out), 'street': street}[kind](out, rest)
