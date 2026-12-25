"""Writes what was baked as the small files the game loads. Usage: pack.py <bake dir> <art dir> [public dir]

Only what is in the bake directory is written. Pictures already in the art directory keep their files and their entries."""
import json, os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; public = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(out, exist_ok=True); frames = {}
if os.path.exists(f'{out}/frames.json'): frames = {k: v for k, v in json.load(open(f'{out}/frames.json')).items() if os.path.exists(f'{out}/{k}.webp')}
COMPANIONS = ('dachshund', 'cavalier', 'beagle', 'piglet')
for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or name.startswith('_') or name == 'app.png': continue
    im = Image.open(f'{src}/{name}').convert('RGBA'); key = name[:-4]; ox = oy = 0; w, h = im.size
    if key.startswith(('sky', 'face', 'hunt-ground')): im = im.convert('RGB')
    elif not key.startswith(('dog', 'icon', 'kennel', 'truffle')):
        # Empty margins cost memory on the graphics chip. What was cut off is written down.
        box = im.getbbox(); ox, oy = box[:2]; im = im.crop(box)
    if key.startswith(('land', 'fence', 'irrigation')): im = im.resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS); ox, oy, w, h = (v * 2 / 3 for v in (ox, oy, w, h))
    # There are many companions, and a phone keeps them all: their sheets are pressed harder, hardest where they never stand still.
    quality, alpha = 82, 90
    if key.startswith('dog') and key.split('-')[1] in COMPANIONS: quality, alpha = 28 if key.endswith(('trot', 'sniff')) else 40, 25
    im.save(f'{out}/{key}.webp', quality=quality, method=6, alpha_quality=alpha)
    frames[key] = [round(ox, 1), round(oy, 1), round(w, 1), round(h, 1)]
json.dump(frames, open(f'{out}/frames.json', 'w'), separators=(',', ':'), sort_keys=True)
if public:
    app = Image.open(f'{src}/app.png').convert('RGB')
    for size, name in ((192, 'icon-192'), (512, 'icon-512'), (180, 'apple-touch-icon')): app.resize((size, size), Image.LANCZOS).save(f'{public}/{name}.png')
    pad = Image.new('RGB', (512, 512), '#e6b956'); pad.paste(app.resize((410, 410), Image.LANCZOS), (51, 51)); pad.save(f'{public}/icon-maskable-512.png')
print(f'{len(frames)} pictures, {sum(os.path.getsize(f"{out}/{f}") for f in os.listdir(out)) / 1e6:.2f} MB')
