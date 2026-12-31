"""Gaston at home in Quercy: an old truffle pig who has retired, is well fed, and lies on straw in the sun. He gives his opinion of a basket with his nose.

Usage: gaston.py <out dir> <lie | nose> ...   lie: his head rests, and he looks at the wall. nose: it is up.
"""
import math, random, sys
from press import *

PINK, DEEP, PALE, SPOT, SNOUT = '#e6b7a1', '#c4806c', '#f3dbcc', '#7b665c', '#cf7a70'

def head(up):
    """Long in the snout, as a grown pig is, with large ears that hang forward, and pale with age about the mouth."""
    p = [ball(.165, (0, 0, 0), PINK, (1.02, .98, 1.0)), ball(.115, (.02, -.06, -.075), PINK, (1.15, .85, .8)), tube([(-.08, 0, -.02), (-.20, 0, -.055), (-.305, 0, -.075)], .108, PINK, tip=.80), ball(.082, (-.255, 0, -.105), PALE, (1.15, .98, .62))]
    p += [cyl(.088, .030, (-.312, 0, -.078), SNOUT, n=26, rot=(0, -math.pi / 2 - .12, 0))] + [ball(.017, (-.345, y, -.070), '#7d413b', (.5, .8, 1.35)) for y in (-.034, .034)]
    p += [tube([(-.295, -.075, -.128), (-.23, -.093, -.140), (-.165, -.100, -.118)], .008, '#8a4b42')]
    # The eye is small and easy. With his nose up it is shut, as he thinks it over.
    if up: p.append(tube([(-.150, -.120, .028), (-.120, -.140, .014), (-.085, -.147, .026)], .009, INK))
    else: p += [ball(.019, (-.118, -.136, .028), '#2a1a18', (1.1, .6, 1)), ball(.0065, (-.128, -.150, .036), '#fffaf0'), tube([(-.150, -.122, .050), (-.118, -.142, .056), (-.082, -.148, .046)], .008, DEEP)]
    # The near ear hangs behind the eye, and the far one stands up over the brow before it folds, so that both are seen from here.
    p.append(prism([(-.050, 0), (.075, .02), (.105, -.08), (.070, -.175), (.015, -.205), (-.030, -.115)], .026, (.075, -.105, .135), DEEP, rot=(math.pi / 2 - .35, .10, 0)))
    p.append(prism([(-.070, -.02), (.075, -.02), (.070, .085), (.010, .135), (-.075, .125), (-.125, .060), (-.090, .045)], .026, (-.005, .095, .120), DEEP, rot=(math.pi / 2, 0, 0)))
    return p

def gaston(out, pose):
    reset(); r = random.Random(6); stage(92, 60, 45, 46, px=53, elev=math.radians(24), azim=90, scale=3, sun=(-.8, .7, 2.0)); up = pose == 'nose'
    ball(.60, (.12, .04, 0), '#dcbf74', (1.0, .62, .10), rough=.10, size=.3, seed=2)
    for i in range(46): a, d, t = i * 2.4, .60 * math.sqrt((i + .5) / 46), r.uniform(0, 3); x, y = .12 + d * math.cos(a), .04 + d * .62 * math.sin(a); tube([(x - .07 * math.cos(t), y - .05 * math.sin(t), .045), (x + .07 * math.cos(t), y + .05 * math.sin(t), .055)], .009, r.choice(('#e9d08c', '#c9a95c')), tip=.8)
    # A great soft barrel, on its belly, with the ham behind and a trotter before.
    ball(.265, (.14, .02, .245), PINK, (1.45, .98, .88)); ball(.235, (.42, .02, .225), PINK, (1.0, 1.02, .92)); ball(.215, (-.12, .02, .260), PINK, (1.0, .98, .95)); ball(.15, (.44, -.16, .135), PINK, (1.25, .70, .80))
    for x, y, z, k in ((.20, -.105, .395, (1.25, .75, .62)), (.47, -.02, .405, (.85, 1.0, .40))): ball(.115, (x, y, z), SPOT, k, rough=.12, size=.6, seed=x)
    for x0, y0, x1, y1 in ((-.16, -.15, -.36, -.23), (.40, -.24, .22, -.29)): tube([(x0, y0, .12), ((x0 + x1) / 2, (y0 + y1) / 2, .075), (x1, y1, .060)], .056, PINK, tip=.72); ball(.043, (x1 - .025, y1 - .004, .052), '#6b4d43', (1.2, .95, .85))
    tube([(.635, .02, .30), (.690, .0, .335), (.715, -.02, .295), (.680, -.035, .275), (.670, -.01, .320), (.715, .0, .375)], .020, DEEP, tip=.6)
    # The neck goes with the head, so that nothing opens between them.
    at, tilt, side = ((-.330, -.06, .455), .56, .34) if up else ((-.350, -.10, .320), -.10, .72); tube([(-.10, .0, .28), tuple((a + b) / 2 for a, b in zip((-.12, .0, .30), at)), at], .185, PINK, tip=.82); group(head(up), at, (0, tilt, side), 1.06)
    pull(f'{out}/quercy-gaston-{pose}.png', 92, 60, spp=40, seed=4, pitch=7, outline=2, shadow=.4)

if __name__ == '__main__':
    for name in sys.argv[2:]: gaston(sys.argv[1], name)
