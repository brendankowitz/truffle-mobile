"""The third orchard, in North Canterbury: dry hills the colour of straw, and white limestone under a hand of earth.

Its pictures are called canterbury-<name>, by the name of Gisborne's that each of them stands for; the slab, the blocks and
the buildings have the same places and sizes. docs/plans/looks.md tells what the look goes back to.
Usage: canterbury.py <out dir> <land:season | sky:season | tile:straw | tile:dry | pond:empty | pond:full> ...
"""
import math, random, sys
from press import *
import press
from land import HX, HY, W, H, OX, OY, caravan, layer, shed
from living import over, save, W as SKY_W, H as SKY_H, BACK

GRASS = {'spring': '#c6c177', 'summer': '#d9c07a', 'autumn': '#cdb377', 'winter': '#b4b080'}
BLADES = {'spring': ('#93984c', '#a9a95c'), 'summer': ('#b0924c', '#a5864a'), 'autumn': ('#a88d52', '#8f8a4c'), 'winter': ('#8f915c', '#a39a68')}
STONE = ('#ece5d2', '#e3dac3', '#f3eddd')
PINE = ('#3d5a45', '#47664c', '#35503f')

def slope(x, y, wide, deep, high, g, seed):
    """A soft rise of the ground, wider than it is high."""
    ball(1, (x, y, -.06), g, (wide, deep, high), rough=.05, size=1.4, seed=seed)

def ledge(r, g):
    """A long wall of limestone in level beds, along the back. Frost has split each bed upright into blocks, the soft seams between the beds have worn back, and the hill comes down over both ends of it."""
    left, right = -2.62, -.52
    # The hill it stands in, a little higher than the rock, and the ground that rises to it at both ends.
    slope(-1.72, 3.20, 1.16, .30, .86, g, 1); slope(-2.32, 3.12, .46, .24, .82, g, 2); slope(-2.62, 2.80, .22, .50, .50, g, 3); slope(-.60, 3.08, .40, .20, .30, g, 4)
    # The cracks go down through all the beds, as frost knows no courses: in line, or it would be a wall that somebody built.
    cracks = [left]
    while cracks[-1] < right - .5: cracks.append(cracks[-1] + r.uniform(.22, .50))
    out = [r.uniform(-.05, .035) for _ in cracks]
    for bed, (z, h, a, b, front) in enumerate(((-.02, .25, left, right, 2.79), (.255, .16, left, right - .28, 2.82), (.435, .20, left, right - .62, 2.84))):
        # What shows in the cracks and in the seams lies in the shade.
        box((b - a - .06, .20, h + .02), ((a + b) / 2, front + .17, z), '#8f8269')
        ends = [a] + [c + r.uniform(-.018, .018) for c in cracks[1:] if c < b - .12] + [b]
        for k, (x0, x1) in enumerate(zip(ends, ends[1:])):
            j = lambda: r.uniform(-.012, .012); w, d = (x1 - x0) / 2 - .008, out[k] + r.uniform(-.012, .012); col = STONE[(k * 2 + bed) % 3]
            prism([(-w + j(), -.14 + d + j()), (w + j(), -.14 + d + j()), (w + j(), .14), (-w + j(), .14)], h - .010, ((x0 + x1) / 2, front + .14, z), col, top=.98)
        # Turf lies on every bed as far as the next one leaves it free, and hangs down over the edge here and there.
        back = front + .26; prism([(a + .10, back), (a + .03, front + .05)] + [(a + (b - a) * k / 11, front + r.uniform(.0, .06)) for k in range(1, 11)] + [(b - .05, front + .06), (b - .03, back)], .045, (0, 0, z + h - .012), g)
        for _ in range(2): x = r.uniform(a + .3, b - .1); ball(r.uniform(.025, .04), (x, front - .01, z + h), g, (1.5, 1, .6), rough=.3, seed=x)
    # One block has slid down and leans.
    group([box((.22, .17, .20), (0, 0, 0), STONE[2], taper=.93)], (-1.30, 2.70, .0), (.12, -.34, .3))
    for x, y, s in ((-1.05, 2.72, .05), (-1.66, 2.70, .045), (-.72, 2.74, .04), (-2.36, 2.30, .05)): box((s * 2, s * 1.6, s * 1.3), (x, y, -.01), r.choice(STONE), rot=(.1, .08, x * 7), taper=.85)

def pine(x, y, high, r):
    """Dark, ragged and leaning a little away from the north-west."""
    cyl(.04, high * .4, (x, y, 0), '#7a5f49', n=8); col = r.choice(PINE)
    for t, s, at in ((.36, 1, (.05, -.04)), (.54, .82, (-.04, .03)), (.72, .60, (.03, 0)), (.90, .32, (.05, -.02))): ball(.17 * s, (x + at[0] + .05 * t, y + at[1] - .03 * t, high * t), col, (1.1, 1.1, .80 * high), rough=.38, size=.42, seed=x * 7 + t * 5)

def tussock(x, y, r, dry):
    """A head of fine, stiff leaves that falls outwards."""
    for i in range(20):
        a = math.tau * i / 20 + r.uniform(-.2, .2); far = r.uniform(.05, .15); up = r.uniform(.12, .20)
        tube([(x, y, 0), (x + far * .4 * math.cos(a), y + far * .4 * math.sin(a), up), (x + far * math.cos(a), y + far * math.sin(a), up * .75)], .011, r.choice(('#d8c184', '#c7a868', '#e3d19a') if dry else ('#c2b872', '#a9aa60', '#d3c888')), tip=.3)

def land(out, season):
    reset(); r = random.Random(12); g = GRASS[season]; dry = season in ('summer', 'autumn'); stage(W, H, OX, OY, ground=False)
    # "A scant six inches of topsoil", then broken stone, then the rock in thick beds.
    for z0, z1, col, i0, i1 in ((-.09, 0, g, .02, 0), (-.24, -.09, '#4b3b2f', .04, .02), (-.50, -.24, '#c9b48e', .07, .05), (-.80, -.50, '#eee7d5', .09, .06), (-.85, -.80, '#a99c83', .14, .13), (-1.17, -.85, '#e6decb', .16, .11), (-1.22, -1.17, '#a99c83', .22, .21), (-1.50, -1.22, '#f1ebdb', .30, .19)): layer(z0, z1, col, r, i0, i1)
    def cut(a, z, side, off=0.0): back = .03 + max(0, -z - .3) * .20 - off; return (HX - back, a * HY * .95, z) if side else (a * HX * .95, -HY + back, z)
    for _ in range(120): z = -r.uniform(.23, .52); ball(r.uniform(.025, .06), cut(r.uniform(-1, 1), z, r.random() < .5), r.choice(STONE), (1.3, 1.3, .75), rough=.35, seed=z * 40)
    for _ in range(26): z = -r.uniform(.10, .20); ball(r.uniform(.014, .03), cut(r.uniform(-1, 1), z, r.random() < .5), STONE[1], (1.2, 1.2, .8), rough=.3, seed=z * 90)
    # The rock has cracked upright. Earth has washed down some cracks, and roots have followed it.
    for z0, z1 in ((-.50, -.80), (-.85, -1.17), (-1.22, -1.47)):
        for side in (False, True):
            for i in range(9):
                a = -1 + (i + r.uniform(.2, .8)) / 4.5; s = r.uniform(-.02, .02); tube([cut(a, z0, side, .02), cut(a + s, (z0 + z1) / 2, side, .02), cut(a + s * .3, z1, side, .02)], r.choice((.009, .013)), '#8d7f68', tip=.5)
    for _ in range(20):
        a = r.uniform(-.93, .93); side = r.random() < .5; d = r.uniform(.3, .8); s = r.uniform(-.09, .09)
        tube([cut(a, -.09, side, .03), cut(a + s, -.09 - d * .5, side, .03), cut(a + s * .5, -.09 - d, side, .03)], .013, '#b98f5f', tip=.3)
    ledge(r, g)
    for x, h in ((-.26, 1.10), (.09, .92), (.43, 1.04)): pine(x, 3.02 - .03 * math.sin(x * 9), h, r)
    shed((-2.34, .95, 0), 0, '#eadcb2', '#a4553c'); caravan((1.05, 2.86, 0), math.pi)
    for x, y, turn in ((-2.30, 1.52, .3), (-2.05, 1.72, .9)): cyl(.13, .24, (x, y - .12, .13), '#d2ae62', rot=(-math.pi / 2, 0, turn), n=20)
    for i in range(24):
        # The stones lie where the plough left them.
        side = r.random() < .5; ball(r.uniform(.03, .085), (2.36 + r.uniform(-.1, .12), r.uniform(-2.9, 2.6), -.01) if side else (r.uniform(-2.4, 2.3), -2.86 + r.uniform(-.1, .1), -.01), r.choice(STONE), (1.2, 1.1, .6), rough=.28, seed=i)
    for x, y in ((2.40, 2.78), (2.18, 2.92), (1.80, 2.90), (2.42, 1.60), (2.44, -.20), (2.38, -1.90), (-1.95, -2.90), (-.95, -2.92), (1.55, -2.88), (-2.42, .28), (-2.44, -1.40), (-2.36, -2.55), (.62, 2.92)): tussock(x, y, r, dry)
    for _ in range(170):
        x, y = r.uniform(-HX, HX) * .98, r.uniform(-HY, HY) * .98
        if abs(x) < 2.08 and abs(y) < 2.58: continue
        for k in (-1, 0, 1): tube([(x, y, 0), (x + .03 * k + .02, y + .03 * k, .07)], .008, r.choice(BLADES[season]), tip=.4)
    pull(f'{out}/canterbury-land-{season}.png', W, H, shadow=0, seed=3)

TRUNKS = ((-.24, -.24), (.24, -.24), (0, 0), (-.24, .24), (.24, .24))
def tile(out, name):
    """What a dry summer leaves on a block. Straw lies thick, bright and tousled, with a ring left open round each trunk. Without it the bare earth is pale and has cracked into plates."""
    reset(); r = random.Random(name); w, h = 92, 60; stage(w, h, 46, 30, ground=False); s = .455
    prism([(-s, -s), (s, -s), (s, s), (-s, s)], .02, (0, 0, 0), '#dba936' if name == 'straw' else '#7c6248')
    if name == 'straw':
        for a, b in TRUNKS: cyl(.075, .006, (a, b, .018), '#6b4f38', n=16)
        for i in range(120):
            x, y = r.uniform(-.44, .44), r.uniform(-.44, .44)
            if min(math.hypot(x - a, y - b) for a, b in TRUNKS) < .085: continue
            a = r.gauss(.5, .75); l = r.uniform(.07, .12); z = .03 + r.uniform(0, .035); dx, dy = l * math.cos(a), l * math.sin(a)
            tube([(x - dx, y - dy, z), (x, y, z + .025), (x + dx, y + dy, z)], .016, r.choice(('#f0c647', '#eac04a', '#f7da74', '#f3cf5c')), tip=.7)
    else:
        # Plates of earth: every point belongs to the nearest of some scattered middles, and shrinks towards it.
        middles = [((i + .5 + r.uniform(-.3, .3)) / 5 * .9 - .45, (k + .5 + r.uniform(-.3, .3)) / 5 * .9 - .45) for i in range(5) for k in range(5)]
        for m in middles:
            plate = [(-s, -s), (s, -s), (s, s), (-s, s)]
            for o in middles:
                if o == m: continue
                nx, ny = o[0] - m[0], o[1] - m[1]; c = (o[0] ** 2 + o[1] ** 2 - m[0] ** 2 - m[1] ** 2) / 2; cut = []
                for p, q in zip(plate, plate[1:] + plate[:1]):
                    u, v = p[0] * nx + p[1] * ny - c, q[0] * nx + q[1] * ny - c
                    if u <= 0: cut.append(p)
                    if u * v < 0: k = u / (u - v); cut.append((p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k))
                plate = cut
            prism([((x - m[0]) * .87, (y - m[1]) * .87) for x, y in plate], .022, (*m, .018), r.choice(('#d3b98f', '#cbb086', '#dac39c')), top=.95)
        for _ in range(9):
            x, y = r.uniform(-.40, .40), r.uniform(-.40, .40)
            for k in (-1, 0, 1): tube([(x, y, .03), (x + .025 * k, y + .02 * k, .075), (x + .06 * k + .02, y + .05 * k, .055)], .008, '#a98a4e', tip=.4)
    pull(f'{out}/canterbury-tile-{name}.png', w, h, shadow=0, seed=11)

def pond(out, state):
    """A long, narrow pond for the strip before the fence in front, between the gate and the near corner. Empty, there is a cracked bottom and one last puddle."""
    reset(); r = random.Random(5); w, h = 92, 64; stage(w, h, 46, 32, ground=False)
    ring = lambda a, b, seed=0: [(a * math.cos(t) * (1 + .06 * math.sin(3 * t + seed)), b * math.sin(t) * (1 + .05 * math.sin(2 * t + seed))) for t in (math.tau * i / 40 for i in range(40))]
    prism(ring(.600, .220), .022, (0, 0, 0), '#b79b6c'); prism(ring(.555, .178), .004, (0, 0, .021), '#8b6c4b' if state == 'empty' else '#4f8fa6')
    if state == 'full':
        prism(ring(.505, .146, 1), .003, (0, 0, .025), '#6fb0c2')
        for x, y, l in ((.20, -.035, .12), (-.06, .045, .15), (-.28, -.03, .09)): tube([(x - l, y, .030), (x, y + .012, .030), (x + l, y, .030)], .017, '#e6f1ee', tip=.3)
    else:
        prism(ring(.455, .128, 1), .003, (0, 0, .025), '#a38560')
        for _ in range(13): x, y = r.uniform(-.38, .38), r.uniform(-.075, .075); a = r.uniform(0, math.pi); tube([(x, y, .029), (x + .05 * math.cos(a), y + .05 * math.sin(a), .029), (x + .08 * math.cos(a + .6), y + .08 * math.sin(a + .6), .029)], .006, '#5b4531')
        prism(ring(.130, .055, 2), .004, (-.10, .01, .028), '#6b9aa3')
    for i in range(22):
        t = math.tau * i / 22 + r.uniform(-.08, .08); ball(r.uniform(.026, .044), (.585 * math.cos(t), .210 * math.sin(t), .02), r.choice(STONE), (1.1, 1.1, .7), rough=.25, seed=i)
    for x, y in ((-.50, .15), (-.38, .19), (-.59, .04)):
        for k in (-1, 0, 1): tube([(x, y, .02), (x + .012 * k, y + .015 * k, .15), (x + .03 * k, y + .045 * k, .22 - .02 * abs(k))], .009, '#7d8f4a' if state == 'full' else '#b89a58', tip=.35)
    pull(f'{out}/canterbury-pond-{state}.png', w, h, shadow=0, seed=13)

# The sky and the clouds in it, the mountains far off, the hills in light and in shade, pines, and the edge of the paddocks in front.
SKIES = {
    'spring': ('#a9cbd6', '#eef0e2', '#a9bccb', '#cdc588', '#a2a26c', '#486552', '#c9c37d'), 'summer': ('#98c4d8', '#f2eedd', '#a6b6c6', '#dfc684', '#b99a62', '#45604e', '#dcc27c'),
    'autumn': ('#adc6cf', '#f1ead6', '#abb5c0', '#d3b87c', '#ab9062', '#48604f', '#cdb277'), 'winter': ('#b3c5cf', '#eceee9', '#c4cfd8', '#bdb58a', '#929274', '#48604f', '#b3b083'),
}
def sky(out, season):
    """Bare hills with sharp folds, and pines on them in patches as straight as a field. Over it the arch of cloud that comes with the north-wester, and clear sky under the arch."""
    high, cloud, far, light, shade, pines, field = (np.array(rgb(c)) for c in SKIES[season]); ink_ = np.array(rgb(INK))
    yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); x = xx[0]
    arch = 262 - 78 * np.sin(np.clip((xx + 60) / 1160, 0, 1) * math.pi) + wob * 12; up = arch - yy
    strokes = smooth(-.15, .25, np.sin((yy + (xx - 520) ** 2 / 9000 + wob * 22) * math.tau / 21) + wob * .5 + .15)
    t = (smooth(0, 5, up) * np.maximum(strokes, smooth(26, 8, up)) + smooth(-4, 0, up) * 0)[..., None]
    Image.fromarray(((high * (1 - t) + cloud * t)[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/canterbury-sky-{season}-back.png')
    hills = np.zeros((SKY_H, SKY_W, 4)); rough = np.random.default_rng(6)
    def put(ridge, body, edge, much, wide=3.4): nonlocal hills; below = yy - ridge[None, :]; hills = over(over(hills, body, smooth(-1, 1, below)), edge, smooth(wide, 1.3, np.abs(below)) * much)
    # The mountains, pale and pointed, with snow in the cold half of the year.
    peak = lambda wide, at: 1 - np.abs(((x + 24 * np.sin(x / 170) + at) / wide % 2) - 1) ** .85
    jag = 384 - 44 * peak(118, 30) * (.7 + .3 * np.sin(x / 200)) - 20 * peak(47, 9) - 7 * peak(17, 0); below = yy - jag[None, :]
    snow = (smooth(30, 22, below + wob * 16 + 9 * np.sin(xx / 9)) if season in ('winter', 'spring') else np.zeros_like(yy))[..., None] * .75
    lines = smooth(.35, .6, np.sin((xx * .8 + yy * .7 + wob * 20) * math.tau / 17))[..., None] * .16
    put(jag, (far * (1 - snow) + cloud * snow) * (1 - lines) + ink_ * lines * .5 + far * lines * .5, ink_ * .4 + far * .6, .6, 2.8)
    for i, (y0, amp) in enumerate(((432, 34), (552, 34), (668, 22))):
        ridge = y0 + amp * (np.sin(x / (170 + 34 * i) + i * 2.1 + .8) + .42 * np.sin(x / (63 + 8 * i) + i * 1.7)); below = yy - ridge[None, :]
        # Spurs run down from the ridge. Between them lie gullies that open downhill, with one side in the shade; the two sides meet in an edge.
        deep = np.clip(below / (150, 170, 1)[i], 0, 1); u = xx / (74 + 16 * i) + .55 * np.sin(xx / 83 + i * 2) + i * .4 + deep * (.45 * np.sin(xx / 150 + i * 2.4) + .12 * np.sin(below / 26 + xx / 60)); fold = u % 1.0
        wide = .05 + .40 * deep ** .8 * (.75 + .25 * np.sin(np.floor(u) * 2.4)); dark = smooth(.94 - wide, .96 - wide, fold) * smooth(.95, .93, fold) * smooth(3, 14, below + 9 * np.sin(np.floor(u) * 4.1)) * smooth(1, .72, deep) * (i < 2)
        hatch = smooth(.05, .30, np.sin((yy * .8 + xx * .55 + wob * 10) * math.tau / 11)) * dark
        grain = smooth(.80, .95, np.sin((below + wob * 14) * math.tau / 19)) * (1 - dark) * .20
        ground = light * (.82, .92, 0)[i] + far * (.18, .08, 0)[i] + field * (0, 0, 1)[i]; cold = shade * (.80, .94, 1)[i] + far * (.20, .06, 0)[i]
        body = ground * (1 - dark[..., None]) + cold * dark[..., None]; k = (hatch * (.16, .26, .22)[i] + grain)[..., None]; body = body * (1 - k) + ink_ * k
        rim = (smooth(.028, .010, np.abs(fold - .945)) * smooth(4, 16, below) * smooth(.95, .6, deep))[..., None] * (.35, .55, 0)[i]; body = body * (1 - rim) + ink_ * rim
        put(ridge, body, (ink_ * .55 + shade * .45, ink_ * .8 + shade * .2, ink_)[i], (.65, .9, 1)[i])
        # Pines, planted: straight sides, and treetops only along the upper edge.
        for left, right, top, deep, lean in (((96, 190, 26, 34, 14), (610, 742, 18, 30, -20), (880, 938, 40, 26, 10)), ((262, 420, 24, 40, 22), (842, 1010, 16, 44, -18)), ((-10, 150, -20, 24, 0), (600, 770, -18, 22, 0)))[i]:
            at = np.clip(((xx - left) - lean * (below - top) / deep) / (right - left), -1, 2); saw = np.abs(np.sin((xx + 5 * np.sin(xx / 13)) * math.pi / (11, 15, 21)[i])) ** .8 * (-6, -9, -13)[i] + (6, 9, 13)[i]
            inside = np.minimum(np.minimum(at, 1 - at) * (right - left), np.minimum(below - top - saw, top + deep + wob * 5 - below)); wood = pines * (.78, .95, 1)[i] + far * (.22, .05, 0)[i]
            cuts = smooth(.2, .5, np.sin((yy + xx * .4 + wob * 8) * math.tau / 9))[..., None] * .22; hills = over(over(hills, wood * (1 - cuts) + ink_ * cuts, smooth(-1, 1, inside)), ink_ * .7 + wood * .3, smooth(2.2, .8, np.abs(inside)) * (.6, .85, 1)[i])
    save(f'{out}/canterbury-hills-{season}.png', over(hills, np.array(rgb('#e6dfc2')), smooth(740, 1120, yy)))

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: kind, _, rest = name.partition(':'); {'land': land, 'sky': sky, 'tile': tile, 'pond': pond}[kind](out, rest)
