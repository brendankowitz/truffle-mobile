"""What lies behind a wild animal in the camera: the place itself on a clear day, out of focus.

Every bird must stand out against it, the dark ones and those with a white head. So it has no ink and no hard edge, and all its tones lie between a white feather and a black one, nearer to the white.
The finder shows the lowest three quarters at most, over the full width. The ground begins at 70 % of the height.
Usage: backdrop.py <out dir> <place> ...   place: gisborne plenty canterbury manjimup cabbage quercy teruel
"""
import random, sys
import numpy as np
from PIL import Image, ImageFilter

SIZE, GROUND = 780, .70
PLACES = {
    # sky above and at the hills, the hills from far to near, the round trees at the foot of them, the meadow far and near, and lights in the grass
    'gisborne': dict(sky=('#b9d3d3', '#efe3c4'), hills=(('#d8cf9f', .47, .070, 1.3), ('#cdc583', .545, .050, 2.9), ('#bfbd76', .615, .032, 4.4)), trees='#a3b173', meadow=('#c8ca86', '#aeb768'), light='#dfdc9f'),
    # Mist lies between the hills after the rain.
    'plenty': dict(sky=('#bcd0d6', '#e3e6da'), hills=(('#aac5b8', .455, .060, .6), ('#9cbc9c', .535, .050, 3.6), ('#a5bf7c', .620, .030, 5.4)), mist=((.500, .022), (.590, .018)), trees='#7fa277', meadow=('#bccf8c', '#a0bc68'), light='#dbe3aa'),
    # Dry hills, and the mountains blue behind them, with a little snow.
    'canterbury': dict(sky=('#aecbdc', '#e8e6d4'), peaks=('#b0c4d2', .420, '#dde5ea'), hills=(('#e2d6ab', .520, .040, 2.2), ('#d9c994', .605, .036, 5.0)), trees='#9caa7c', meadow=('#e0d6a6', '#cfc088'), light='#efe7c2'),
    # A wall of forest in the morning mist, and before it the pale stems of the karri.
    'manjimup': dict(sky=('#c2cfd2', '#f0dfcb'), hills=(('#b3c4bd', .400, .022, 1.0), ('#9db49c', .470, .026, 3.2)), mist=((.450, .030), (.640, .050)), stems=('#ecdfca', .27), trees='#86a272', meadow=('#b4c987', '#9db768'), light='#dbe2a8'),
    # The sea with its level line, and before it the short turf with wild cabbage in flower.
    'cabbage': dict(sky=('#b7d0d2', '#f3ead0'), sea=('#8fb9b9', '#76a9ab', .435), hills=(('#b3c988', .640, .030, 4.2),), trees='#adc685', meadow=('#b6cc7e', '#98b761'), light='#e6d873'),
    # Pale limestone hills with oaks and juniper, and the low wall before them.
    'quercy': dict(sky=('#bccfd4', '#f1e4cc'), hills=(('#c9bfa6', .480, .034, 2.4), ('#b9b58c', .560, .030, 5.2), ('#c6bb95', .640, .020, .9)), trees='#94a077', wall='#dfd6c4', meadow=('#d0c79a', '#bdb683'), light='#eae2c4'),
    # Table mountains, one pale blue shape behind another with long level lines, and the bare plain before them.
    'teruel': dict(sky=('#a9cbe0', '#f0e6d4'), tables=(('#9fb6c8', .395, ((-.1, .22), (.50, .90))), ('#b3b0b4', .470, ((.20, .60), (.84, 1.2))), ('#cda888', .545, ((-.2, .30), (.56, .80)))), hills=(('#dcc19a', .640, .014, 2.2),), trees='#8b9a78', meadow=('#e2c8a3', '#d3b38a'), light='#eee0c2'),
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
    if 'peaks' in c:
        colour, at, snow = c['peaks']; saw = lambda f, o: np.abs((x * f + o) % 1 - .5) * 2; top = at - .055 * saw(3.1, .2) - .030 * saw(7.3, .6) - .012 * saw(17, .1); im = mix(im, colour, smooth(-.003, .003, y - top)); im = mix(im, snow, smooth(-.003, .003, y - top) * smooth(.030, .010, y - top) * smooth(at - .035, at - .055, top))
    if 'sea' in c:
        far, near, line = c['sea']; im = mix(im, far, smooth(-.002, .002, y - line)); im = mix(im, near, smooth(line, .66, y))
        for _ in range(26): b = r.uniform(line + .012, .66); im = mix(im, '#eef3ea', np.exp(-((x - r.random()) / (.03 + .5 * (b - line))) ** 2 - ((y - b) / (.0025 + .012 * (b - line))) ** 2) * .7)
    for colour, at, tables in c.get('tables', ()):
        # Flat on top, with a steep edge, and the long foot of each runs out into the next.
        top = np.full_like(x, at + .075)
        for left, right in tables: out_ = np.maximum(np.maximum(left - x, x - right), 0); top = np.minimum(top, at + np.minimum(.075, 1.6 * np.minimum(out_, .025) + .16 * np.maximum(out_ - .025, 0)))
        im = mix(im, colour, smooth(-.003, .003, y - top))
    for k, (colour, at, high, turn) in enumerate(c['hills']):
        top = at - high * (.6 * np.sin(x * 5.2 + turn) + .4 * np.sin(x * 9.7 + turn * 2.3)); im = mix(im, colour, smooth(-.004, .004, y - top))
        if k < len(c.get('mist', ())): b, s = c['mist'][k]; im = mix(im, '#e6ebe4', .75 * np.exp(-((y - b - .010 * np.sin(x * 8 + k * 2)) / s) ** 2) * (.65 + .35 * np.sin(x * 5 + k * 3)))
    im = blur(im, 9)
    for i in range(15):
        a, b, s = (i + r.uniform(-.3, .3)) / 14, GROUND - .012 + r.uniform(-.006, .006), r.uniform(.026, .046); im = mix(im, c['trees'], smooth(1.1, .9, np.hypot((x - a) / s, (y - b + s * .5) / (s * .8))) * .8)
    if 'wall' in c: im = mix(im, c['wall'], smooth(.004, -.004, np.abs(y - GROUND + .020) - .018 - .003 * np.sin(x * 60) * np.sin(x * 23)) * .9)
    if 'stems' in c:
        colour, crown = c['stems']
        for i in range(9):
            a, w, top = (i + r.uniform(-.28, .28)) / 8, r.uniform(.008, .015), crown + r.uniform(-.03, .05); lean = r.uniform(-.02, .02); im = mix(im, colour, smooth(w * 1.15, w * .85, np.abs(x - a - lean * (GROUND - y)) / (.6 + .5 * y)) * smooth(top, top + .02, y) * .85)
            for _ in range(5): p, q, s = a + r.uniform(-.055, .055), top + r.uniform(-.02, .07), r.uniform(.026, .044); im = mix(im, c['trees'], smooth(1.1, .9, np.hypot((x - p) / s, (y - q) / (s * .6))) * .55)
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
