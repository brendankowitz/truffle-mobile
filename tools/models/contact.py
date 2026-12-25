"""Lays baked companions out to be looked at. Usage: contact.py <art dir> <out dir> <id> ...

For each, every heading and frame at full size; then all of them on the hunt's ground at the size of a hunt, below Mudge;
then the Kennel's pictures at the size of a phone. Says so if a picture and its entry in frames.json do not agree."""
import json, os, sys
from PIL import Image
art, out, ids = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(out, exist_ok=True)
PIXELS, HEADINGS, POSES = 208, 16, {'trot': 6, 'sniff': 6, 'sit': 2, 'dig': 2}; HUNT = .56   # the scale in Morning.ts
frames = json.load(open(f'{art}/frames.json')); tile = Image.open(f'{art}/hunt-ground.webp').convert('RGBA')

def ground(w, h, scale=1.0):
    t = tile.resize((int(tile.width * scale), int(tile.height * scale)), Image.LANCZOS); im = Image.new('RGBA', (w, h))
    for x in range(0, w, t.width):
        for y in range(0, h, t.height): im.paste(t, (x, y))
    return im
def load(name):
    im = Image.open(f'{art}/{name}.webp').convert('RGBA')
    if frames.get(name) != [0, 0, *im.size]: raise SystemExit(f'{name}: the picture is {im.size}, but frames.json says {frames.get(name)}')
    return im

sheets = {(who, pose): load(f'dog-{who}-{pose}') for who in ['mudge', *ids] for pose in POSES}
for (who, pose), im in sheets.items():
    if im.size != (PIXELS * POSES[pose], PIXELS * HEADINGS): raise SystemExit(f'dog-{who}-{pose}: {im.size}')
def frame(who, pose, heading, column): return sheets[who, pose].crop((column * PIXELS, heading * PIXELS, (column + 1) * PIXELS, (heading + 1) * PIXELS))

for who in ids:
    for pose, n in POSES.items():
        # Eight headings across, so that a sheet can be read on one screen.
        im = ground(PIXELS * 8, PIXELS * 2 * n)
        for c in range(n):
            for h in range(HEADINGS): im.alpha_composite(frame(who, pose, h, c), (h % 8 * PIXELS, (c * 2 + h // 8) * PIXELS))
        im.convert('RGB').save(f'{out}/{who}-{pose}.png')
small = int(PIXELS * HUNT); im = ground(small * HEADINGS, small * (len(ids) + 1) * len(POSES), .5)
for p, pose in enumerate(POSES):
    for w, who in enumerate(['mudge', *ids]):
        for h in range(HEADINGS): im.alpha_composite(frame(who, pose, h, h % POSES[pose]).resize((small, small), Image.LANCZOS), (h * small, (p * (len(ids) + 1) + w) * small))
im.convert('RGB').save(f'{out}/hunt.png')
im = Image.new('RGBA', (224 * (len(ids) + 2), 256), '#f4eedd')
for i, who in enumerate(['mudge', 'biscotti', *ids]): im.alpha_composite(load(f'kennel-{who}').resize((224, 224), Image.LANCZOS), (i * 224, 16))
im.convert('RGB').save(f'{out}/kennel.png')
for who in ids: print(who, round(sum(os.path.getsize(f'{art}/{n}.webp') for n in [f'kennel-{who}', *(f'dog-{who}-{p}' for p in POSES)]) / 1000), 'KB')
