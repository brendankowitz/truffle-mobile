"""What lies behind a wild bird in the camera: the place itself on a clear day, out of focus.

Every bird must stand out against it, the dark ones and those with a white head. So it has no ink and no hard edge, and all its tones lie between a white feather and a black one, nearer to the white.
The finder shows the lowest three quarters at most, over the full width. The ground begins at 70 % of the height.
Usage: backdrop.py <out dir> <gisborne> ...
"""
import random, sys
import numpy as np
from PIL import Image, ImageFilter

SIZE, GROUND = 780, .70
PLACES = {
    # sky above and at the hills, the hills from far to near, the round trees at the foot of them, the meadow far and near, and lights in the grass
    'gisborne': dict(sky=('#b9d3d3', '#efe3c4'), hills=(('#d8cf9f', .47, .070, 1.3), ('#cdc583', .545, .050, 2.9), ('#bfbd76', .615, .032, 4.4)), trees='#a3b173', meadow=('#c8ca86', '#aeb768'), light='#dfdc9f'),
}

rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def blur(im, r):
    """Out of focus. The edges go on outside the picture, so that none of them darkens."""
    p = r * 3; wide = np.pad(im, ((p, p), (p, p), (0, 0)), mode='edge'); return np.asarray(Image.fromarray(wide.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)[p:-p, p:-p]

def backdrop(out, place):
    c = PLACES[place]; r = random.Random(place); yy, xx = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32); x, y = xx / SIZE, yy / SIZE
    mix = lambda im, colour, amount: im * (1 - amount[..., None]) + rgb(colour) * amount[..., None]
    im = np.zeros((SIZE, SIZE, 3), np.float32) + rgb(c['sky'][0]); im = mix(im, c['sky'][1], smooth(.24, .56, y + .012 * np.sin(x * 7)))
    for colour, at, high, turn in c['hills']:
        top = at - high * (.6 * np.sin(x * 5.2 + turn) + .4 * np.sin(x * 9.7 + turn * 2.3)); im = mix(im, colour, smooth(-.004, .004, y - top))
    im = blur(im, 9)
    for i in range(15):
        a, b, s = (i + r.uniform(-.3, .3)) / 14, GROUND - .012 + r.uniform(-.006, .006), r.uniform(.026, .046); im = mix(im, c['trees'], smooth(1.1, .9, np.hypot((x - a) / s, (y - b + s * .5) / (s * .8))) * .8)
    im = blur(im, 7); meadow = np.zeros_like(im) + rgb(c['meadow'][0]); meadow = mix(meadow, c['meadow'][1], smooth(GROUND, 1, y)); edge = smooth(-.008, .008, y - GROUND - .006 * np.sin(x * 6 + 1))[..., None]; im = im * (1 - edge) + meadow * edge
    # Grass, longer and softer towards us, and a few round lights, as a lens makes them.
    for i in range(150):
        t = r.random() ** .7; b = GROUND + .02 + .30 * t; a = r.uniform(-.05, 1.05); s = .010 + .030 * t; im = mix(im, r.choice((c['light'], c['meadow'][1], c['trees'])), np.exp(-((x - a) / (s * 2.4)) ** 2 - ((y - b) / (s * .55)) ** 2) * .55)
    im = blur(im, 4)
    for i in range(16):
        b = r.uniform(GROUND + .03, .97); im = mix(im, c['light'], smooth(1.08, .92, np.hypot(x - r.random(), y - b) / (.010 + .05 * (b - GROUND))) * .38)
    im = blur(im, 2) + np.random.default_rng(3).normal(0, .8, (SIZE, SIZE, 1)); Image.fromarray(im.clip(0, 255).round().astype(np.uint8)).save(f'{out}/wild-back-{place}.png')

if __name__ == '__main__':
    for name in sys.argv[2:]: backdrop(sys.argv[1], name)
