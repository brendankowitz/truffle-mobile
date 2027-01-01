"""The Island That Smells of Cabbage: granite in the sea, turf as short as a carpet, and cabbages.

It is a tale of one evening, so there is one of each picture. The slab and the blocks have the places and sizes of Gisborne's. docs/plans/looks.md tells what the look goes back to.
Usage: island.py <out dir> <land | sky | sea | steam | gust | dug-hole-1 | dug-spade-1 | patch-1 | patch-2 | puffins-left | puffins-ahead | puffins-right | fence | butterfly | card> ...
"""
import math, random, sys
from press import *
import press
from land import HX, HY, W, H, OX, OY, fence_back, layer
from living import drawn, over, save, shape, stroke, W as SKY_W, H as SKY_H, BACK

TURF, GRANITE = '#8fb05a', ('#a9a59d', '#b8b3a8', '#98958f', '#c3bdb0')
LEAF, HEART, RIB, FLOWER = ('#6c8f80', '#86a892', '#a2bf9d'), '#b4c79f', '#dfe6cf', '#f0d43c'

def cabbage(x, y, z, size, r, head=True):
    """Blue-green leaves in rings round a pale head. Each has a stout rib, and the outer ones lie almost on the ground."""
    for ring, (lean, n, long, off) in enumerate(((1.28, 7, .98, .2), (.92, 6, .92, .6), (.52, 5, .80, 0)) if head else ((1.30, 6, 1, .2), (.80, 5, .8, .5))):
        for i in range(n):
            t = math.tau * (i + off) / n + r.uniform(-.12, .12); q = lean + r.uniform(-.08, .08); l = size * long
            way = Vector((math.sin(q) * math.cos(t), math.sin(q) * math.sin(t), math.cos(q))); up = Vector((-math.cos(q) * math.cos(t), -math.cos(q) * math.sin(t), math.sin(q))); foot = Vector((x, y, z + size * .06)) + Vector((way.x, way.y, 0)) * size * .10
            ball(l * .5, foot + way * l * .5, LEAF[ring], (.11, .86, 1.0), rot=(0, q, t), rough=.13, size=.45 / size * .3, seed=i + size * 50)
            if size > .2: tube([foot + way * l * a + up * l * b for a, b in ((.10, .060), (.50, .078), (.92, .050))], size * .030, RIB, tip=.4)
    if head: ball(size * .46, (x, y, z + size * .42), HEART, (1, 1, .92), rough=.05, seed=3)
    if head and size > .2: [tube([(x + size * .10 * math.cos(a), y + size * .10 * math.sin(a), z + size * .82), (x + size * .36 * math.cos(a), y + size * .36 * math.sin(a), z + size * .66), (x + size * .45 * math.cos(a), y + size * .45 * math.sin(a), z + size * .44)], size * .024, RIB, tip=.4) for a in (-1.5, -.7, .2, 1.4)]

def giant(x, y, z, size):
    """The cabbage of the card. It is seen from near, so its leaves are smooth, and rib and veins lie on the side that we see."""
    sees = Vector((1, -1, .9)).normalized()
    for lean, n, long, off, colour in ((1.22, 8, 1.0, .1, '#5d8577'), (.86, 7, .92, .5, '#7ba18c'), (.50, 6, .80, .2, '#9dbd98')):
        for i in range(n):
            t = math.tau * (i + off) / n; q = lean + .06 * math.sin(i * 2.1); l = size * long; side = Vector((-math.sin(t), math.cos(t), 0))
            way = Vector((math.sin(q) * math.cos(t), math.sin(q) * math.sin(t), math.cos(q))); up = Vector((-math.cos(q) * math.cos(t), -math.cos(q) * math.sin(t), math.sin(q))); foot = Vector((x, y, z)) + Vector((way.x, way.y, 0)) * size * .16; up = up if up.dot(sees) > 0 else -up
            ball(l * .5, foot + way * l * .5, colour, (.13, .80, 1.0), rot=(0, q, t), rough=.045, size=.5, seed=i)
            on = lambda a, b: foot + way * l * a + side * l * b + up * l * (.065 * math.sqrt(max(0, 1 - (2 * a - 1) ** 2 - (b / .40) ** 2)) + .012)
            tube([on(a, 0) for a in (.06, .25, .5, .75, .95)], size * .030, RIB, tip=.4)
            for a in (.30, .52, .72): [tube([on(a, 0), on(a + .09, b * .12), on(a + .13, b * .22)], size * .015, RIB, tip=.5) for b in (-1, 1)]
    ball(size * .44, (x, y, z + size * .46), HEART, (1, 1, .95), n=30)
    for a in (-2.2, -1.35, -.75, -.1, .7): tube([(x + size * .45 * math.sin(b) * math.cos(a + b * .25), y + size * .45 * math.sin(b) * math.sin(a + b * .25), z + size * (.46 + .43 * math.cos(b))) for b in (.12, .5, .9, 1.3)], size * .016, RIB, tip=.5)

def wild(x, y, z, size, r):
    """The cabbage of the island itself: few leaves, and tall yellow flowers."""
    cabbage(x, y, z, size, r, head=False)
    for i in range(3):
        a = r.uniform(0, math.tau); h = size * r.uniform(1.7, 2.3); dx, dy = size * .4 * math.cos(a) + .04, size * .4 * math.sin(a); tube([(x, y, z), (x + dx, y + dy, z + h)], size * .045, '#8a9f62')
        for k in range(6): ball(size * .15, (x + dx * (.72 + .06 * k) + r.uniform(-.14, .14) * size, y + dy * (.72 + .06 * k) + r.uniform(-.14, .14) * size, z + h * (.66 + .075 * k)), FLOWER, n=10)

def thorn(x, y, h, r):
    """The wind has combed it flat, and to one side."""
    tube([(x, y, 0), (x + .02, y, h * .40), (x + .13, y + .02, h * .72), (x + .30, y + .04, h * .88)], .034, '#6f5f50', tip=.5)
    for i in range(6): t = i / 5; ball(.15 - .055 * t, (x + .10 + .62 * t, y + .03 * math.sin(i * 2), h * (.93 + .06 * math.sin(i * 1.7))), ('#5f7f4a', '#6e8e52')[i % 2], (1.5, 1.05, .50), rough=.35, size=.35, seed=i + x)

HUT, POT = (-.62, 3.00, .58), (-2.42, -.38, .78)
SIDE, VAN = (.50, .60, 1.45, 1.54), (-1.16, -.08)      # where the fence has its posts and its rails beside the house, and its posts beside the great cabbage
def behind_the_fence():
    """What stands in its line or close to it: the house, long and low, and the cabbages. The fence ends at the walls of the house and at the leaves of the one that is as big as a hut."""
    r = random.Random(5); cabbage(*HUT[:2], 0, HUT[2], r); cabbage(.62, 2.80, 0, .20, r); cabbage(1.62, 2.80, 0, .18, r)
    house = [box((.46, .92, .30), (0, 0, 0), '#b8b3a8'), prism([(-.28, 0), (.28, 0), (0, .19)], 1.0, (0, .50, .30), '#5f6870', rot=(math.pi / 2, 0, 0)), box((.02, .13, .22), (.232, .02, 0), '#3f6b73')]
    house += [box((.02, .10, .10), (.232, y, .13), '#f6f1e2') for y in (-.30, .30)] + [box((.13, .11, .20), (0, y, .42), '#a9a59d') for y in (-.42, .42)]
    group(house, (-2.27, 1.02, 0))

def land(out):
    reset(); r = random.Random(21); stage(W, H, OX, OY, ground=False)
    for z0, z1, col, i0, i1 in ((-.08, 0, TURF, .02, 0), (-.27, -.08, '#4a3a2e', .04, .02), (-1.46, -.27, '#5d5a56', .34, .09)): layer(z0, z1, col, r, i0, i1)
    # The granite stands in tall slabs, as in a sea cliff: long cracks go down, short ones across, never two at one height. In rows it would look built.
    for side in (False, True):
        end = (HY if side else HX) - .07; a = -end
        def slab(m, w, z0, z1, deep, lean, col):
            h, mid = z1 - z0, (z0 + z1) / 2; c = min(w, h) * .16; k = [r.uniform(.5, 1.5) * c for _ in range(4)]; tip = r.uniform(-.25, .25) * w
            front = [(w / 2, -h / 2 + k[0]), (w / 2, h / 2 - k[1]), (w / 2 - k[1], h / 2), (tip, h / 2 + .015), (-w / 2 + k[2], h / 2), (-w / 2, h / 2 - k[2]), (-w / 2, -h / 2 + k[3]), (-w / 2 + k[3] * .6, -h / 2), (w / 2 - k[0] * .6, -h / 2)]
            m = max(-end + w / 2, min(end - w / 2, m)); prism(front, deep, (HX - .13, m, mid) if side else (m, -HY + .13, mid), col, rot=(math.pi / 2, lean, math.pi / 2) if side else (math.pi / 2, lean, 0), top=.86)
        while a < end - .10:
            w = min(r.choice((.22, .30, .38, .46, .60, .85)) * r.uniform(.9, 1.1), end - a); w = end - a if end - a - w < .18 else w; deep = r.uniform(.02, .15); lean = r.uniform(-.035, .035); col = r.choice(GRANITE[:3])
            cut = r.choice((None, r.uniform(-.62, -.42), r.uniform(-1.18, -.92))) if w > .3 else None
            if cut: slab(a + w / 2, w - .02, cut + .012, -.27, deep, lean, col); slab(a + w / 2 + r.uniform(-.03, .03), w - .02, -1.46, cut - .012, deep + r.uniform(.03, .09), -lean, col)
            else: slab(a + w / 2, w - .02, -1.46, -.27, deep, lean, col)
            a += w
        for _ in range(7): m = r.uniform(-end + .2, end - .2); s = r.uniform(.10, .19); ball(s, (HX - .10, m, -1.40) if side else (m, -HY + .10, -1.40), r.choice(GRANITE), (1.1, 1.1, .85), rough=.22, size=.8, seed=m)
    for _ in range(16):
        side = r.random() < .5; a = r.uniform(-.92, .92); d = r.uniform(.12, .22); s = r.uniform(-.06, .06); p = (lambda u, z: (HX + .005, a * HY + u, z)) if side else (lambda u, z: (a * HX + u, -HY - .005, z)); tube([p(0, -.07), p(s, -.07 - d)], .011, '#cfc2a0', tip=.3)
    # Surf breaks round the foot of it.
    for side in (False, True):
        end = (HY if side else HX) - .20
        for i in range(17):
            a = -end + 2 * end * i / 16; s = r.uniform(.10, .17); ball(s, (HX + .02, a, -1.46) if side else (a, -HY - .02, -1.46), '#f4f5ec', (1.1, 1.1, .72), rough=.18, size=.6, seed=i + side * 20)
    for i in range(6): ball(.13, (HX + .03 - .02 * i, -HY - .03 + .02 * i, -1.45), '#f4f5ec', (1, 1, .8), rough=.18, seed=i + 50)
    # The slope behind, yellow with the wild ones, the thorns on it, and the wall.
    for x, y, s, high in ((-2.10, 3.06, .78, .42), (-1.20, 3.14, .70, .30), (-2.46, 2.42, .30, .20)):
        ball(1, (x, y, -.06), TURF, (s, s * .52, high), rough=.05, size=1.3, seed=x)
        # A line at its foot, as everything else has one, and blades of grass over it.
        foot = [(x + s * 1.05 * math.cos(q), y + s * .57 * math.sin(q), .035) for q in (math.pi * (1.13 + .74 * k / 24) for k in range(25))]
        tube(foot, .012, INK, tip=.4)
        for k in range(1, 24, 3): u, v, _ = foot[k]; tube([(u, v - .01, 0), (u + .03, v - .02, r.uniform(.07, .12))], .014, '#7d9a45', tip=.3)
    thorn(-2.10, 3.10, .92, r); thorn(-1.22, 3.16, .78, r)
    for x, y, z, s in ((-2.42, 2.74, .20, .14), (-2.12, 2.76, .22, .13), (-1.84, 2.82, .22, .14), (-1.56, 2.78, .15, .13), (-1.30, 2.84, .14, .14), (-2.48, 2.42, .12, .12), (-2.24, 2.92, .30, .12), (-1.68, 2.98, .24, .12), (-1.40, 3.04, .20, .12)): wild(x, y, z, s, r)
    for row in range(3):
        a = -.02 + row * .05
        while a < 2.40 - row * .06:
            w = r.uniform(.13, .24); box((w - .012, .19 - row * .025, .098), (a + w / 2, 2.97 + r.uniform(-.012, .012), row * .100), r.choice(GRANITE), rot=(0, r.uniform(-.05, .05), 0), taper=.93); a += w
    behind_the_fence()
    # Its fire is narrow, so that grass is seen between it and the fence. No spoon: it would show through the steam.
    others = set(bpy.data.objects); x = y = 0
    for i in range(9): a = math.tau * i / 9; tube([(x + .21 * math.cos(a), y + .21 * math.sin(a), .03), (x + .06 * math.cos(a), y + .06 * math.sin(a), .07)], .030, ('#7a5a40', '#8d6a4c')[i % 2])
    for i in range(11): a = math.tau * i / 11; ball(.050, (x + .165 * math.cos(a), y + .165 * math.sin(a), .09), ('#f0a13a', '#f6cf55')[i % 2], (.8, .8, 1.7), n=10)
    lathe([(.0, .13), (.17, .15), (.27, .27), (.29, .42), (.25, .55), (.275, .60), (.275, .63), (.235, .63), (.23, .56), (.0, .56)], (x, y, 0), '#4c5254')
    cyl(.235, .015, (x, y, .575), '#a9c07a')
    for dx, dy, s in ((-.08, .06, .08), (.07, -.05, .09), (.05, .11, .06), (-.09, -.09, .06)): ball(s, (x + dx, y + dy, .59), HEART, (1, 1, .55), rough=.10, seed=dx)
    for s in (-1, 1): tube([(x + .20, y + s * .20, .50), (x + .27, y + s * .27, .47), (x + .22, y + s * .24, .40)], .016, INK)
    group(list(set(bpy.data.objects) - others), (*POT[:2], 0), (0, 0, 0), POT[2])
    # Stones and flowers lie where nobody walks and nothing is built: the companion goes along the front on the left and round that corner, and the farm stands along the right.
    for i in range(13):
        u = (r.uniform(-2.3, 2.3), -3.0 + r.uniform(-.03, .03)) if i % 2 else (2.42 + r.uniform(-.07, .07), r.uniform(1.35, 2.7)); ball(r.uniform(.03, .065), (*u, -.01), r.choice(GRANITE), (1.2, 1.1, .6), rough=.12, seed=i)
    for x, y in ((2.45, 2.62), (2.46, 1.72), (1.10, -2.92)): wild(x, y, 0, .09, r)
    pull(f'{out}/cabbage-land.png', W, H, shadow=0, seed=3)

def fence(out):
    fence_back(f'{out}/cabbage-fence-back.png', behind_the_fence, SIDE, VAN)

def hole():
    """Just dug: its far wall is seen, and what came out lies round it and in a small heap behind."""
    r = random.Random(6); cyl(.150, .006, (0, 0, .004), '#7a5a45', n=26); cyl(.128, .006, (.012, -.012, .008), '#2b1f1a', n=26)
    for i in range(17): a = math.tau * i / 17; ball(r.uniform(.026, .038), (.158 * math.cos(a), .158 * math.sin(a), .010), ('#6b4c38', '#5b4131', '#7d5b44')[i % 3], (1.2, 1.2, .8), rough=.25, seed=i)
    for x, y, s in ((0, .235, .066), (.055, .215, .050), (-.050, .250, .046)): ball(s, (x, y, .01), '#6b4c38', (1.25, 1.1, .8), rough=.25, size=.5, seed=x + 1)

def spade():
    """Ferris's own, as smart as he is: it stands in the hole, with a purple band under the handle."""
    lean = lambda u, w=0: (.02 - .16 * u + w * .70, -.01 + .06 * u + w * .70, u)
    prism([(-.058, -.12), (.058, -.12), (.060, .075), (.030, .088), (-.030, .088), (-.060, .075)], .016, (.018, -.008, .02), '#8b959a', rot=(math.pi / 2 - .10, .13, math.pi / 4))
    tube([lean(.07), lean(.40)], .0165, '#c9a068', smooth=False); tube([lean(.40), lean(.47)], .0215, '#8c6fa0', smooth=False)
    tube([lean(.47), lean(.54, -.058), lean(.60, -.052)], .0135, '#c9a068', smooth=False); tube([lean(.47), lean(.54, .058), lean(.60, .052)], .0135, '#c9a068', smooth=False); tube([lean(.60, -.066), lean(.60, .066)], .0175, '#8c6fa0', smooth=False)

def dug(out, rest):
    """A block without its middle cabbage: hole-1, hole-2, spade-1 and spade-2, in the frame of the patch of that size."""
    what, _, size = rest.partition('-'); patch(out, size, what)

def patch(out, size, what=None):
    """A block of them, in place of its trees and with a tree's frame."""
    reset(); r = random.Random(int(size)); stage(104, 104, 52, 82)
    for x, y in ((-.24, .24), (.24, .24), (0, 0), (-.24, -.24), (.24, -.24)):
        big = (.105, .185)[int(size) - 1] * r.uniform(.92, 1.08)
        if (x, y) != (0, 0) or not what: cabbage(x, y, 0, big, r)
        else: cabbage(9, 9, 0, big, r)   # out of the picture, so that the others stay just as they were
    if what: hole()
    if what == 'spade': spade()
    pull(f'{out}/cabbage-{what or "patch"}-{size}.png', 104, 104, seed=7)

def puffin(at, body, head, size=1.0, eyes=False):
    """Upright and stout, with a pale cheek and a bill too big for it. body and head: which way they look, in degrees on the ground."""
    c, s = math.cos(math.radians(head - body)), math.sin(math.radians(head - body)); way = lambda f, w, u: (f * c - w * s, f * s + w * c, u)
    out = [ball(.050, (-.006, 0, .086), '#2c2a2d', (.92, .90, 1.28), rot=(0, .16, 0)), ball(.046, (.013, 0, .080), '#f8f4e6', (.90, .80, 1.22), rot=(0, .10, 0)), ball(.024, (-.046, 0, .040), '#2c2a2d', (1.2, .8, .7))]
    out += [ball(.022, (-.004, y * .043, .082), '#2c2a2d', (.9, .45, 1.9)) for y in (-1, 1)] + [ball(.012, (.022, y * .020, .007), '#e8762b', (1.7, 1, .5), n=10) for y in (-1, 1)]
    spin = (0, 0, math.radians(head - body))
    # Hardly ten pixels high: a black cap, a round pale face and a bright bill, and no eyes, which would only look cross.
    spin = (0, 0, math.radians(head - body)); out += [ball(.043, way(-.012, 0, .170), '#2c2a2d', (.95, .95, 1), rot=spin), ball(.043, way(.012, 0, .160), '#f4f0e4', (.95, 1.0, .84), rot=spin)]
    for f, r, colour in ((.048, .022, '#5a6570'), (.060, .022, '#f0a03a'), (.078, .017, '#e2542b')): out.append(ball(r, way(f, 0, .156 - (f - .05) * .2), colour, (.80, .60, 1.0), rot=spin, n=12))
    if eyes: out += [ball(.0085, way(.034, y * .033, .170), INK, n=12) for y in (-1, 1) if math.cos(math.radians(head + y * 65 + 45)) > .3] + [tube([(.004, y * .020, .045), (.016, y * .020, .008)], .008, '#e8762b') for y in (-1, 1)]   # no eye on the far side, where it would stand out as a bump
    group(out, at, (0, 0, math.radians(body)), size)

LOOKS = {'left': -118, 'ahead': -76, 'right': 24}
def puffins(out, look):
    """Three on top of the wall, at a 0.65, b 2.97 and 0.29 up, doing nothing: a fourth would be off the screen of a small phone. They are as large as geese, so that a phone shows which way they look. The wall is narrow, so they have no shadow on the ground. Only their heads turn, all together, after whoever walks by."""
    reset(); stage(124, 112, 62, 72)
    for i, (y, turned, size) in enumerate(((.02, -58, 2.75), (-.01, -40, 2.60), (.01, -52, 2.85))): puffin((-.52 + i * .52, y, 0), turned, LOOKS[look] + (i * 7) % 5 - 2, size, eyes=True)
    pull(f'{out}/cabbage-puffins-{look}.png', 124, 112, shadow=0, seed=9)

def card(out):
    """For the title: a block of the sea, a piece of the island in it, and on that one cabbage, larger than the house. Its near corner lies as high as that of the other cards, as the frame on a small phone ends right below it."""
    reset(); r = random.Random(33); size, half = 750, 2.55; stage(size // 3, size // 3, 125, 118, px=30, ground=False)
    box((half * 2, half * 2, 1.0), (0, 0, -1.55), '#5b9499'); box((half * 2, half * 2, .06), (0, 0, -.55), '#6aa5a8')
    for row in range(9):
        for k in range(5):
            u, v = (k - 2 + r.uniform(-.3, .3) + row % 2 * .5) * 1.0, (row - 4) * .56 + r.uniform(-.08, .08); x, y = u + v, u - v; l = r.uniform(.18, .30)   # u goes to the right on the picture, v towards us
            if max(abs(x), abs(y)) > half - .32 or math.hypot(x, y) < 1.92: continue
            tube([(x - l, y - l, -.50), (x, y, -.45), (x + l, y + l, -.50)], .040, '#f4f5ec', tip=.3)
    # The rock, in slabs as on the island itself, with surf round it.
    n = 16
    for k in range(n):
        q = math.tau * (k + r.uniform(-.15, .15)) / n; d = 1.42 + r.uniform(-.06, .08); wide = r.uniform(.52, .74); high = r.uniform(.46, .60)
        box((.42, wide, high), (d * math.cos(q), d * math.sin(q), -.56), r.choice(GRANITE), rot=(0, r.uniform(-.05, .05), q), taper=.90); a = q + .1; ball(r.uniform(.13, .19), (1.74 * math.cos(a), 1.74 * math.sin(a), -.47), '#f4f5ec', (1.15, 1.15, .6), rough=.18, size=.6, seed=k)
    cyl(1.56, .52, (0, 0, -.52), GRANITE[2], n=22); ball(1.62, (0, 0, -.02), TURF, (1, 1, .13), rough=.05, size=1.2, seed=3)
    giant(-.10, .18, .12, 1.16)
    house = [box((.22, .42, .16), (0, 0, 0), '#b8b3a8'), prism([(-.14, 0), (.14, 0), (0, .10)], .46, (0, .23, .16), '#5f6870', rot=(math.pi / 2, 0, 0)), box((.012, .07, .11), (.112, 0, 0), '#3f6b73')] + [box((.07, .06, .11), (0, y, .21), '#a9a59d') for y in (-.18, .18)]
    group(house, (1.18, -.10, .12), (0, 0, -.25), 1.15)
    for i, (x, y) in enumerate(((-.36, -1.26), (-.02, -1.34), (.32, -1.30))): puffin((x, y, .05), -60 + i * 8, (-110, -48, -100)[i], 1.9)
    for x, y in ((-1.32, -.52), (.86, -1.08), (-.86, -1.10)): wild(x, y, .06, .13, r)
    pull(f'{out}/cabbage-card.png', size // 3, size // 3, shadow=0, seed=3)

def butterfly(out):
    """The white one that every cabbage knows, with a grey tip and two spots. Drawn like the orange one of the other places."""
    for i, wide in enumerate((1, .42)):
        def draw(d, k):
            for s in (-1, 1):
                p = lambda *q: [(28 + s * x * wide, y) for x, y in q]
                shape(d, k, p((1, 23), (8, 26), (18, 27), (20, 35), (14, 42), (6, 38), (2, 30)), '#efe9cf'); shape(d, k, p((1, 22), (5, 12), (14, 5), (24, 6), (25, 15), (19, 24), (8, 26)), '#fbf7ec')
                shape(d, k, p((15, 6), (23, 7), (24, 13)), '#8d8a86', 0); shape(d, k, p((13, 14), (17, 14), (17, 18), (13, 18)), '#8d8a86', 0); stroke(d, k, [(28, 17), (28 + s * 3, 11), (28 + s * 7, 7)], 1.3)
            shape(d, k, [(28, 15), (30, 20), (30, 30), (28, 37), (26, 30), (26, 20)], '#5a5650', 1.2)
        drawn(f'{out}/cabbage-butterfly-{i}.png', 56, 48, draw)

def sky(out):
    """Pale and wet, drawn out long by the wind. Below, there is light over the sea."""
    top, low = np.array(rgb('#9fbfc4')), np.array(rgb('#f3ead0')); yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 120, 5)
    t = smooth(.36, .62, yy / 700 + np.sin((yy + xx * .05 + wob * 20) * math.tau / 23) * .22 + wob * .06)[..., None]
    Image.fromarray(((top * (1 - t) + low * t)[:BACK].clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/cabbage-sky-back.png')

HORIZON = 440
def sea(out):
    """It takes the place of the hills. The horizon is level, as nowhere else; towards us the waves grow longer and further apart."""
    ink_ = np.array(rgb(INK)); yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 70, 9); im = np.zeros((SKY_H, SKY_W, 4)); below = yy - HORIZON
    for y0, c in ((0, '#7fb0b0'), (62, '#6aa5a8'), (170, '#5b9499')): edge = below - y0 - (0 if y0 == 0 else 5 * np.sin(xx / 61 + y0) + wob * 3); im = over(im, np.array(rgb(c)), smooth(-1, 1, edge))
    im = over(im, ink_, smooth(3.2, 1.4, np.abs(below)) * .9)
    r = random.Random(8); y = 16
    while y < 620:
        # A comb: an arc of white foam with a line of ink under it, thin at both ends.
        far = y / 620; long = 26 + 150 * far; x = r.uniform(-90, 60)
        while x < SKY_W + 60:
            u = (xx - x) / long; inside = np.clip(1 - u * u, 0, 1); crest = HORIZON + y - (3 + 13 * far) * inside + wob * 2; thick = (1.6 + 7.5 * far) * inside
            m = np.abs(u) < 1; im = over(im, np.array(rgb('#f4f5ec')), smooth(1, -1, np.abs(yy - crest) - thick) * m); im = over(im, ink_, smooth(1, -.6, np.abs(yy - crest - thick - 1.2) - (.5 + 1.1 * far) * inside) * m * .8); x += long * r.uniform(2.6, 4.6)
        y += 15 + 46 * far
    # A rock with a green top, and a white lighthouse on it.
    def shape(points, colour):
        nonlocal im
        from PIL import ImageDraw
        m = Image.new('L', (SKY_W * 2, SKY_H * 2)); ImageDraw.Draw(m).polygon([(a * 2, b * 2) for a, b in points], fill=255); d = np.asarray(m.resize((SKY_W, SKY_H), Image.LANCZOS)) / 255.
        o = Image.new('L', (SKY_W * 2, SKY_H * 2)); ImageDraw.Draw(o).line([(a * 2, b * 2) for a, b in points + points[:2]], fill=255, width=7, joint='curve'); im = over(over(im, np.array(rgb(colour)), d), ink_, np.asarray(o.resize((SKY_W, SKY_H), Image.LANCZOS)) / 255.)
    x, y = 262, HORIZON + 20   # far enough in for a tall phone, which shows the sky only from 198 on, and still to the left of the steam
    shape([(x - 98, y), (x - 84, y - 26), (x - 58, y - 44), (x - 20, y - 60), (x + 22, y - 57), (x + 58, y - 34), (x + 82, y - 22), (x + 104, y)], '#a9a59d')
    shape([(x - 62, y - 43), (x - 20, y - 60), (x + 22, y - 57), (x + 60, y - 33), (x + 36, y - 36), (x + 16, y - 42), (x - 12, y - 40), (x - 34, y - 35)], '#8fb05a')
    for a, b, c, d in ((-52, -30, -44, -4), (-8, -38, -2, -6), (34, -34, 42, -4)): shape([(x + a, y + b), (x + c, y + d)], '#a9a59d')
    shape([(x - 13, y - 56), (x - 9, y - 112), (x + 9, y - 112), (x + 13, y - 56)], '#f8f4e6'); shape([(x - 12, y - 112), (x - 12, y - 117), (x + 12, y - 117), (x + 12, y - 112)], '#f8f4e6'); shape([(x - 7, y - 117), (x - 7, y - 130), (x + 7, y - 130), (x + 7, y - 117)], '#f0d43c'); shape([(x - 9, y - 130), (x, y - 140), (x + 9, y - 130)], '#c5452f')
    for k in range(9): a = x - 104 + 26 * k; u = np.hypot((xx - a) / 1.7, yy - y - 1) - 8 - 2 * math.sin(k * 2); im = over(over(im, np.array(rgb('#f4f5ec')), smooth(1, -1, u)), ink_, smooth(1.6, .4, np.abs(u)) * (yy > y) * .7)
    save(f'{out}/cabbage-hills.png', over(im, np.array(rgb('#4f858b')), smooth(860, 1200, yy)))

def gust(out):
    """The same steam while a gust has it: it still leaves the pot at the lower left, and is torn off low and far to the right, thinner and thinner."""
    steam(out, 'gust', 640, 260, [(36 + 560 * t ** 1.35, 226 - 172 * t ** .47 + (2 + 5 * t) * math.sin(i * 1.3), 18 + 13 * math.sin(min(1, t * 1.7) * math.pi * .5) + 7 * math.sin(i * 1.1) * min(1, t * 4) * (1 - t) - 24 * max(0, t - .45)) for i, t in ((i, i / 33) for i in range(34))])

def steam(out, name='steam', w=420, h=340, heads=None):
    """It leaves the pot at the lower left, and the wind takes it to the right. Paper and ink only, as the clouds."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); wob = press._wobble(h, w, 60, 4); x, y = xx + wob * 3, yy + press._wobble(h, w, 50, 14) * 3; ink_, white = np.array(rgb(INK)), np.array(rgb('#f1eee2'))
    heads = heads or [(36 + 330 * t ** 1.5, 306 - 250 * t ** .80 + 7 * math.sin(i * 2.3), 18 + 27 * math.sin(min(1, t * 1.2) * math.pi * .60) - 40 * max(0, t - .70)) for i, t in ((i, i / 13) for i in range(14))]
    rounds = [np.hypot(x - a, y - b) - c for a, b, c in heads]; body = np.minimum.reduce(rounds); fade = smooth(w - 20, w - 190, xx); im = over(np.zeros((h, w, 4)), white, smooth(1, -1, body) * fade); inside = smooth(0, -4, body)
    for i in range(1, len(heads) - 1, 2):
        a0, b0, c = heads[i]; a = np.arctan2(-(y - b0), x - a0); reach = np.clip(np.cos((a - 2.2) * .9), 0, 1) * (np.abs(a - 2.2) < 1.3); im = over(im, ink_, smooth(.6, -.6, np.abs(rounds[i] + 7) - 1.7 * reach) * (reach > .05) * inside * fade * .8)
    save(f'{out}/cabbage-{name}.png', over(im, ink_, smooth(.8, -.8, np.abs(body) - 1.9) * fade))

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: kind, _, rest = name.partition('-'); {'land': land, 'sky': sky, 'sea': sea, 'steam': steam, 'gust': gust, 'dug': dug, 'patch': patch, 'puffins': puffins, 'card': card, 'fence': fence, 'butterfly': butterfly}[kind](out, *([rest] if rest else []))
