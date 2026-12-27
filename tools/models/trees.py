"""Hazel and oak, from whip to full grown, in four seasons. Each sprite is one block of twenty trees, drawn as five."""
import math, random
from press import *

LEAF = {'hazel': {'spring': '#a3bf58', 'summer': '#5f8f3c', 'autumn': '#dba43a'}, 'oak': {'spring': '#8fae4c', 'summer': '#3f6e3b', 'autumn': '#b8662c'}}
BARK = {'hazel': '#8a6547', 'oak': '#6a5342'}
SPOTS = [(-.27, -.27), (.27, -.27), (0, 0), (-.27, .27), (.27, .27)]
W, H, OX, OY = 104, 112, 52, 82

def whip(x, y, r, kind, season):
    """A young tree in its guard."""
    cyl(.045, .16, (x, y, 0), '#e6dcc0', n=8)
    tube([(x, y, .1), (x + r.uniform(-.02, .02), y, .24)], .010, BARK[kind])
    if season != 'winter':
        for i in range(3): ball(.034, (x + r.uniform(-.03, .03), y + r.uniform(-.03, .03), .2 + .035 * i), LEAF[kind][season], (1, 1, .8))

def tree(x, y, size, r, kind, season):
    bark, tall = BARK[kind], size * (.50 if kind == 'hazel' else .62)
    limbs = []
    if kind == 'hazel':
        # A hazel is a bush of many stems.
        for i in range(6):
            a = math.tau * i / 6 + r.uniform(-.3, .3); far = size * r.uniform(.17, .27)
            tip = (x + far * math.cos(a), y + far * math.sin(a), tall * r.uniform(.8, 1.05)); limbs.append(tip)
            tube([(x + .015 * math.cos(a), y + .015 * math.sin(a), 0), (x + far * .4 * math.cos(a), y + far * .4 * math.sin(a), tall * .5), tip], .016 * size + .006, bark, tip=.4)
    else:
        tube([(x, y, 0), (x + .01, y, tall * .35), (x, y + .01, tall * .6)], .042 * size + .008, bark, tip=.7)
        for i in range(6):
            a = math.tau * i / 6 + r.uniform(-.3, .3); far = size * r.uniform(.2, .30)
            tip = (x + far * math.cos(a), y + far * math.sin(a), tall * r.uniform(.75, 1.15)); limbs.append(tip)
            tube([(x, y, tall * .38), (x + far * .5 * math.cos(a), y + far * .5 * math.sin(a), tall * .7), tip], .020 * size + .004, bark, tip=.35)
    if season == 'winter':
        for tx, ty, tz in limbs:
            for _ in range(3):
                a = r.uniform(0, math.tau); tube([(tx, ty, tz), (tx + .07 * size * math.cos(a), ty + .07 * size * math.sin(a), tz + size * r.uniform(.06, .14))], .007, bark, tip=.5)
                # Catkins hang on a bare hazel.
                if kind == 'hazel' and size > .6: tube([(tx + .05 * math.cos(a), ty + .05 * math.sin(a), tz + .02), (tx + .05 * math.cos(a), ty + .05 * math.sin(a), tz - .05)], .011, '#d9b64a')
                elif kind == 'oak': ball(.030 * size, (tx + .05 * math.cos(a), ty + .05 * math.sin(a), tz + .05), '#9a6a3f', rough=.3)
        return
    leaf = LEAF[kind][season]; big = size * (.155 if kind == 'hazel' else .18)
    for i, (tx, ty, tz) in enumerate(limbs): ball(big * r.uniform(.8, 1.1), (tx, ty, tz), leaf, (1, 1, .82), rough=.34, size=.42, seed=i + r.random() * 9)
    ball(big * 1.25, (x, y, tall * 1.18), leaf, (1, 1, .85), rough=.34, size=.42, seed=r.random() * 9)

def bake(out, kind, size, season):
    # The shadow of a full-grown oak falls further to the right.
    w = 110 if kind == 'oak' and size == 3 else W
    reset(); r = random.Random(f'{kind}{size}'); stage(w, H, OX, OY)
    for x, y in SPOTS:
        x += r.uniform(-.02, .02); y += r.uniform(-.02, .02)
        if size == 0: whip(x, y, r, kind, season)
        else: tree(x, y, [0, .36, .56, .76][size] * r.uniform(.92, 1.08), r, kind, season)
    pull(f'{out}/{kind}-{size}-{season}.png', w, H, seed=size + 3)

if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, size, season = name.split('-'); bake(out, kind, int(size), season)
