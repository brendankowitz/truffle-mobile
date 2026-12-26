"""What moves over the orchard: the sky in three parts, clouds, small things for the air, and the companions small enough to walk between the trees.

The parts of a sky laid over one another, with the sun at SUN_AT, are the sky that things.py draws in one piece.
Usage: living.py <out dir> <sky:season | cloud:number | air | walk:who> ...
"""
import math, os, sys
from press import *
import press
from things import SKIES
from mathutils import Matrix, Vector
from companions import HEADINGS, KINDS, animal, axes, printing, seen_from, stance, turn, turned, unit
from PIL import ImageDraw

# ---------------------------------------------------------------- the sky, 1040 x 1500 as before
W, H = 1040, 1500
SUN_AT, DISC, REACH = (W * .70, H * .20), 105, 420   # how far the rays go beyond the disc
BACK = 640   # below this the hills hide everything, wherever they dip

def over(under, colour, amount):
    """Lays a colour over a picture whose colours are already multiplied by its alpha."""
    a = amount[..., None]; return under * (1 - a) + np.dstack([np.broadcast_to(colour, (*amount.shape, 3)), np.ones(amount.shape)]) * a
def save(path, im):
    a = im[..., 3:]; rgba = np.dstack([im[..., :3] / np.maximum(a, 1e-4), a]); Image.fromarray((rgba.clip(0, 1) * 255).round().astype(np.uint8), 'RGBA').save(path)

def sun(out, season, wob):
    """The disc and its rays all round, also where the hills hid them."""
    ink_, paper = np.array(rgb(INK)), np.array(rgb(PAPER))
    n = DISC + REACH + 5; py, px = np.mgrid[-n:n + 1, -n:n + 1].astype(np.float32); d = np.hypot(px, py); ang = np.arctan2(py, px); sx, sy = map(round, SUN_AT)
    pad = np.pad(wob, ((n, 0), (n, n)), mode='reflect'); shake = pad[sy:sy + 2 * n + 1, sx:sx + 2 * n + 1]
    im = over(np.zeros((*d.shape, 4)), paper, smooth(-.1, .1, np.sin(ang * 26 + shake * .3) - .1 - (d - DISC) / REACH) * (d > DISC + 16) * .55)
    im = over(im, np.array(rgb('#f6e3a8' if season != 'winter' else '#fbf6e8')), smooth(2, -2, d - DISC)); save(f'{out}/sun-{season}.png', over(im, ink_, smooth(4, 1, np.abs(d - DISC))))

def sky(out, season):
    top, low, far, near = (np.array(rgb(c)) for c in SKIES[season]); ink_ = np.array(rgb(INK)); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); wob = press._wobble(H, W, 90, 3)
    t = smooth(.40, .60, yy / 900 + np.sin((yy + wob * 26) * math.tau / 17) * .24 + wob * .05)[..., None]
    Image.fromarray(((top * (1 - t) + low * t)[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/sky-{season}-back.png')
    if season in ('spring', 'winter'): sun(out, season, wob)   # spring's serves summer and autumn too
    hills = np.zeros((H, W, 4)); x = xx[0]
    for i, (c, y0, amp) in enumerate(((far * .5 + low * .5, 470, 60), (far, 560, 48), (near, 660, 40))):
        ridge = y0 + amp * (np.sin(x / (150 + 37 * i) + i * 2.1) + .5 * np.sin(x / (61 + 9 * i) + i)); below = yy - ridge[None, :]
        lines = smooth(-.1, .15, np.sin((yy * .9 + xx * (.35 if i % 2 else -.35) + wob * 16) * math.tau / 15) - .35 - below / 520)[..., None]
        hills = over(over(hills, c * (1 - lines * .22) + ink_ * lines * .22, smooth(-1, 1, below)), ink_, smooth(4, 1.5, np.abs(below)))
    save(f'{out}/hills-{season}.png', over(hills, np.array(rgb('#e9dfc4')), smooth(720, 1150, yy)))

# ---------------------------------------------------------------- clouds. Paper and ink only, so that a tint gives them their season
# Each is some round heads (x, y above the base, radius) on a flat base, the ones at the back first.
CLOUDS = [
    (460, 210, [(150, 78, 62), (318, 70, 58), (232, 108, 82), (84, 38, 42), (384, 36, 40), (180, 40, 52), (290, 36, 50)]),
    (360, 150, [(128, 58, 50), (222, 74, 58), (70, 30, 34), (296, 32, 36), (168, 34, 42), (246, 30, 38)]),
    (560, 180, [(120, 48, 46), (246, 78, 66), (360, 64, 56), (456, 40, 42), (62, 26, 30), (180, 42, 50), (306, 38, 50), (510, 22, 26), (410, 30, 38)]),
    (250, 120, [(92, 44, 42), (160, 52, 46), (48, 24, 28), (206, 24, 28), (126, 26, 34)]),
]
def cloud(out, number):
    w, h, heads = CLOUDS[number]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); base = h - 14; wob, fine = press._wobble(h, w, 60, number + 11), press._wobble(h, w, 17, number + 21)
    x, y = xx + wob * 3 + fine * .8, yy + press._wobble(h, w, 50, number + 31) * 3
    def blob(cx, up, r):
        # A head that stands on the base; its foot is rounded, so that the cloud's ends are not cut square.
        d = np.hypot(x - cx, y - (base - up)) - r; return np.maximum(d, y - base)
    rounds = [blob(*c) for c in heads]; left, right = min(c[0] for c in heads), max(c[0] for c in heads); foot = 15
    body = np.minimum(np.minimum.reduce(rounds), np.hypot(np.maximum(np.abs(x - (left + right) / 2) - (right - left) / 2 - foot * .8, 0), y - base + foot) - foot)
    im = over(np.zeros((h, w, 4)), np.array(rgb('#fbf7ec')), smooth(1, -1, body)); ink_ = np.array(rgb(INK)); inside = smooth(0, -4, body)
    # Every head is cut out in front of the ones behind it: an arc of ink on its shoulder that thins out at both ends.
    for (cx, up, r), d, later in ((heads[i], rounds[i], rounds[i + 1:]) for i in range(1, len(heads))):
        a = np.arctan2(-(y - (base - up)), x - cx); reach = np.clip(np.cos((a - 1.75) * .95), 0, 1); reach = np.where(np.abs(a - 1.75) < 1.65, reach, 0); front = np.minimum.reduce(later) if later else np.full_like(d, 99)
        im = over(im, np.array(rgb('#fbf7ec')), smooth(1, -1, d) * inside * smooth(-1, 1, front)); im = over(im, ink_, smooth(.6, -.6, np.abs(d) - 2.0 * reach) * (reach > .05) * inside * smooth(-1, 1, front))
    # The underside is cut to lines, as the hills are.
    height = np.clip((base - y) / (h * .52), 0, 1); wave = np.sin((yy + wob * 9 + xx * .06) * math.tau / 11); lines = smooth(-.1, .15, wave + .15 - height * 1.55 + fine * .25)
    im = over(im, ink_, lines * .26 * smooth(-3, -7, body)); im = over(im, ink_, smooth(.8, -.8, np.abs(body) - 2.0 - .5 * wob)); save(f'{out}/cloud-{number}.png', im)

# ---------------------------------------------------------------- small things for the air, drawn large and made small
def drawn(path, w, h, draw, k=8):
    im = Image.new('RGBA', (w * k, h * k)); d = ImageDraw.Draw(im); draw(d, k); im = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); im.save(path)
def curve(points, steps=14):
    """A closed smooth line through the points."""
    n = len(points); f = lambda a, b, c, d, t: .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
    return [tuple(f(*(points[(i + j) % n][v] for j in (-1, 0, 1, 2)), s / steps) for v in (0, 1)) for i in range(n) for s in range(steps)]
def shape(d, k, points, fill, width=2.4):
    p = [(x * k, y * k) for x, y in curve(points)]; d.polygon(p, fill=fill)
    if width: d.line([*p, p[0], p[1]], fill=INK, width=round(width * k), joint='curve')
def stroke(d, k, points, width, fill=INK): d.line([(x * k, y * k) for x, y in points], fill=fill, width=round(width * k), joint='curve')

def air(out):
    def leaf(d, k):   # hazel: round, with a point and a toothed edge
        shape(d, k, [(4, 17), (9, 12), (11, 7), (17, 8), (22, 4), (27, 8), (33, 8), (36, 14), (44, 17), (36, 21), (34, 27), (28, 27), (23, 31), (18, 27), (11, 28), (9, 22)], '#dba43a')
        shape(d, k, [(7, 18), (20, 18.5), (40, 17.5), (33, 25), (28, 25), (23, 28), (18, 25), (12, 25)], '#c67a30', 0); stroke(d, k, [(1.5, 19), (12, 17.6), (38, 17.2)], 1.8)
        for x in (15, 23, 30): stroke(d, k, [(x, 17.4), (x + 4, 11)], 1.2); stroke(d, k, [(x, 17.4), (x + 4, 23.6)], 1.2)
    def petal(d, k): shape(d, k, [(3, 12), (9, 5), (18, 3), (25, 7), (23, 11), (26, 15), (19, 20), (10, 18)], '#fbeee6', 2.0); shape(d, k, [(5, 12), (10, 9.5), (14, 12), (10, 14.5)], '#e6a49a', 0)
    def butterfly(wide):
        def draw(d, k):
            for s in (-1, 1):
                p = lambda *q: [(28 + s * x * wide, y) for x, y in q]
                shape(d, k, p((1, 23), (8, 26), (18, 27), (20, 35), (14, 42), (6, 38), (2, 30)), '#d9793a'); shape(d, k, p((1, 22), (5, 12), (14, 5), (24, 6), (25, 15), (19, 24), (8, 26)), '#edb23f')
                shape(d, k, p((17, 8), (23, 8), (23, 14), (19, 17)), '#fbf7ec', 0); shape(d, k, p((11, 32), (15, 32), (15, 36), (11, 36)), '#fbf7ec', 0)
                stroke(d, k, [(28, 17), (28 + s * 3, 11), (28 + s * 7, 7)], 1.3)
            shape(d, k, [(28, 15), (30, 20), (30, 30), (28, 37), (26, 30), (26, 20)], '#5a413b', 1.2)
        return draw
    drawn(f'{out}/leaf-autumn.png', 48, 35, leaf); drawn(f'{out}/petal-spring.png', 29, 23, petal)
    for i, wide in enumerate((1, .42)): drawn(f'{out}/butterfly-{i}.png', 56, 48, butterfly(wide))

# ---------------------------------------------------------------- the companions, as large as they are among the trees
CELL_, COLUMNS = 104, [('trot', i) for i in range(6)] + [('sit', i) for i in range(2)]
LIGHT = (-.42, .35, 2.5)   # so high that every shadow stays in its cell
TILT = math.degrees(ELEV)   # as the land is seen, which is lower than in the hunt

TURN = .20, .45   # in profile, how far Mudge's near ear and his far one are turned about the skull, apart from each other

def ears(g, who, s, heading):
    """From this low the far ear hides behind the near one in profile, and pricked ears are thin from the side and stumps from behind. So they are set until both are seen as ears."""
    if who == 'piglet': return   # its ears are drawn for the camera as they are
    a = math.tau * heading / HEADINGS; profile, near = abs(math.cos(a)) ** 3, -1 if math.cos(a) > 0 else 1; R, swing = KINDS[who]['head'], s['ears']
    H, skull = turn(axes(np.array((1., 0, 0))), x=s['tilt'], y=s['nod'], z=s['look']), s['skull']; camera = seen_from(a, TILT); right = unit(np.cross((0, 0, 1), camera)); up = np.cross(camera, right); pricked = who == 'mudge'
    parts = sorted(g.children, key=lambda o: o.name); each = 2 if pricked else 1; about = lambda angle, axis, point: Matrix.Translation(point) @ Matrix.Rotation(angle, 4, axis) @ Matrix.Translation(-Vector(point))
    square = lambda d, n: (d, unit(n - d * (n @ d))); frame = lambda d, n: np.stack([d, n, np.cross(d, n)], 1)
    def put(root, old, place, new, size=1.0): return Matrix.Translation(place) @ Matrix((frame(*new) @ frame(*old).T * size).tolist()).to_4x4() @ Matrix.Translation(-Vector(root))
    for i, y in enumerate((-1, 1)):
        out = H[1] * y; m = Matrix(); side = math.copysign(1, out @ right)
        if pricked:
            root = skull + (H[0] * -.10 + H[2] * .66 + out * .5) * R
            if math.sin(a) > -.1: m = about((-TURN[0] if y == near else TURN[1]) * profile, 'Y', skull) @ about(near * .95 * profile, Vector(H[2]), root)
            else:
                # From behind they stand upright side by side on the top of the head, with their backs to us.
                old = square(unit(H[2] * .95 + out * .10 - H[0] * (.02 + .4 * swing)), H[0] + out * .10); new = square(unit(up + right * side * .20), -camera + right * side * .15)
                m = put(root, old, skull + (up * .62 + right * side * .46 + camera * .30 - H[0] * .12 * profile) * R, new, .82)
        elif y != near and abs(math.cos(a)) > .5 and math.sin(a) > -.5:
            # The far ear hangs out from behind the head: over the neck in profile (the cavalier's flies, or it is lost in the red of the back), beside the cheek when the face is half turned to us.
            lift, old_d = FAR[who], unit(unit(np.array((0, 0, -.8)) - H[2] * .45) + out * (.10 + swing) - H[0] * swing * .5); root = skull + (H[0] * -.22 + out * 1.08 + H[2] * (lift - .10)) * R
            half, high = math.sin(a) > .6, who == 'cavalier' and not s['sit']; blown = high and .3 < math.sin(a) < .6   # where the red of the back is right behind it
            way = right * math.copysign(1, H[0] @ right) * (1 if half else -1)
            new = square(unit(way * .80 - up * ((.75 if half else .14 if blown else .50 if high else .62) - .5 * swing)), camera + way * .25); m = put(root, square(old_d, out), skull + (way * (.62 if half else .52) + up * (.42 if half else .80 if blown else .66 if high else .50)) * R, new, .86 if high else 1)
        for o in parts[1 + i * each:1 + (i + 1) * each]: o.matrix_basis = m
FAR = {'dachshund': .42, 'cavalier': .46, 'beagle': .44}   # how high those ears are set on the head, as in companions.py

def walk(out, who, headings=range(HEADINGS), columns=COLUMNS):
    # Printed at twice the size with a thick outline, so that they are clear and even when it is halved.
    tmp, full, n = f'{out}/_walk-{who}.png', Image.new('RGBA', (CELL_ * len(columns), CELL_ * len(headings))), CELL_ * 2
    for i, (pose, frame) in enumerate(columns):
        s = stance(who, pose, frame)
        for row, j in enumerate(headings):
            if row == 0 or who == 'piglet': reset(); stage(CELL_, CELL_, 52, 72, px=80, elev=ELEV, azim=90, scale=2, sun=LIGHT); g = animal(who, s, camera=seen_from(math.tau * j / HEADINGS, TILT))
            ears(g, who, s, j); turned(g, j, KINDS[who]['shift'] * KINDS[who]['size']); printing(tmp, CELL_, (8, 8, 14, 8), spp=12, line=1, outline=2, pitch=9, shadow=.45)
            if np.asarray(Image.open(tmp))[6:-6, [*range(4), *range(-4, 0)], 3].max() > 40: raise SystemExit(f'{who} {pose} {frame}, heading {j}: the shadow is cut off')
            full.paste(Image.open(tmp).convert('RGBa').resize((CELL_, CELL_), Image.LANCZOS).convert('RGBA'), (i * CELL_, row * CELL_))
    full.save(f'{out}/walk-{who}.png'); os.unlink(tmp)

if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        kind, _, name = a.partition(':')
        if kind == 'air': air(out)
        else: {'sky': sky, 'cloud': lambda o, n: cloud(o, int(n)), 'walk': walk}[kind](out, name)
