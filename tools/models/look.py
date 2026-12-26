"""Lays the living orchard's pictures out to be looked at. Usage: look.py <art dir> <out dir> [sky:season | walk:who] ...

A sky: beside today's in one piece, the three parts with the sun where it was, in the morning, at noon and in the evening (it goes from right to left), and with clouds.
A walk: every heading and frame at twice its size, then as small as on a phone."""
import json, os, sys
import numpy as np
from PIL import Image
art, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); frames = json.load(open(f'{art}/frames.json')); GRASS = '#a9b25e'

def load(name):
    """The whole picture, with the empty margins that were cut off."""
    x, y, w, h = map(round, frames[name]); im = Image.new('RGBA', (w, h)); im.paste(Image.open(f'{art}/{name}.webp').convert('RGBA'), (x, y)); return im
def sky(season):
    back, sun, hills = (load(n) for n in (f'sky-{season}-back', f'sun-{"winter" if season == "winter" else "spring"}', f'hills-{season}')); clouds = [load(f'cloud-{i}') for i in range(4)]
    def scene(x, y, *there):
        im = Image.new('RGBA', hills.size)
        for p, at in ((back, (0, 0)), (sun, (x - sun.width // 2, y - sun.height // 2)), *((clouds[i], at) for i, at in enumerate(there)), (hills, (0, 0))): layer = Image.new('RGBA', im.size); layer.paste(p, at); im = Image.alpha_composite(im, layer)
        return im.convert('RGB')
    whole = Image.open(f'{art}/sky-{season}.webp').convert('RGB'); same = scene(728, 300); d = np.abs(np.asarray(whole, int) - np.asarray(same, int)); print(f'sky {season}: {d.mean():.2f} of 255 away from the one in one piece')
    row = [whole, same, scene(900, 430), scene(520, 150), scene(150, 500), scene(728, 300, (30, 60), (640, 330), (420, 40), (60, 310))]; im = Image.new('RGB', (len(row) * 416, 480))
    for i, p in enumerate(row): im.paste(p.resize((416, 600), Image.LANCZOS), (i * 416, 0))
    im.save(f'{out}/sky-{season}.png')
def walk(who):
    s = load(f'walk-{who}'); im = Image.new('RGBA', (16 * 208, 8 * 208 + 8 * 60), GRASS)
    for c in range(8):
        for h in range(16):
            f = s.crop((c * 104, h * 104, c * 104 + 104, h * 104 + 104)); im.alpha_composite(f.resize((208, 208), Image.BICUBIC), (h * 208, c * 208)); im.alpha_composite(f.resize((52, 52), Image.LANCZOS), (h * 208 + 78, 8 * 208 + c * 60))
    im.convert('RGB').save(f'{out}/walk-{who}.png')
for a in sys.argv[3:]: kind, _, name = a.partition(':'); {'sky': sky, 'walk': walk}[kind](name)
