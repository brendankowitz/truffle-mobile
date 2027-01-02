"""Writes what was baked as the small files the game loads. Usage: pack.py <bake dir> <art dir> [public dir]

Only what is in the bake directory is written. A picture of one place only (plenty-…, canterbury-…, manjimup-…, quercy-…, teruel-…, cabbage-…) is packed like the one it stands for. Pictures already in the art directory keep their files and their entries, and icons in the public directory stay when theirs were not baked."""
import json, os, shutil, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; public = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(out, exist_ok=True); frames = {}

def flat(im, colours=20, rare=6, steps=6):
    """A small print in few flat colours. Kept exactly, it is smaller than a blurred one, and its lines stay clean."""
    a = np.asarray(im); solid = a[..., 3] > 200; row = lambda pixels: Image.fromarray(pixels[None]); common = lambda pixels, n: row(pixels).quantize(n, method=Image.Quantize.MEDIANCUT, kmeans=4)
    inks = a[solid][:, :3]; palette = common(inks, colours); off = np.abs(np.asarray(palette.convert('RGB'), int)[0] - inks).max(-1) > 40
    # What the common colours serve badly, a collar above all, gets a few of its own.
    if off.any(): both = Image.new('P', (1, 1)); both.putpalette(palette.getpalette()[:colours * 3] + common(inks[off], rare).getpalette()[:rare * 3]); palette = both
    out = np.dstack([np.asarray(Image.fromarray(a[..., :3]).quantize(palette=palette, dither=0).convert('RGB')), (np.round(a[..., 3] / 255 * steps) / steps * 255).astype(np.uint8)])
    out[~solid, :3] = (35, 27, 24); out[out[..., 3] == 0] = 0; return Image.fromarray(out)   # all that shines through is shadow or the edge of a line

if os.path.exists(f'{out}/frames.json'): frames = {k: v for k, v in json.load(open(f'{out}/frames.json')).items() if os.path.exists(f'{out}/{k.split(":")[0]}.webp')}
for name in sorted(os.listdir(src)):
    if not name.endswith('.png') or name.startswith('_') or name.startswith('app'): continue
    im = Image.open(f'{src}/{name}').convert('RGBA'); key = name[:-4]
    # The card of a place that has a picture made for it goes to the others, which tools/cards.py puts together.
    if key.endswith('-card'): os.makedirs(f'{out}/../cards', exist_ok=True); im.save(f'{out}/../cards/{key[:-5]}.webp', quality=80, method=6); continue
    what = key.removeprefix('plenty-').removeprefix('canterbury-').removeprefix('manjimup-').removeprefix('quercy-').removeprefix('teruel-').removeprefix('cabbage-'); ox = oy = 0; w, h = im.size
    if what.startswith(('sky', 'face', 'hunt-ground')): im = im.convert('RGB')
    elif not what.startswith(('basket', 'box', 'dog', 'flag', 'forecast', 'gaston', 'idle', 'icon', 'kennel', 'kitchen', 'nest', 'trap-gilded', 'truffle', 'walk', 'wild')):
        # Empty margins cost memory on the graphics chip. What was cut off is written down.
        box = im.getbbox(); ox, oy = box[:2]; im = im.crop(box)
    if what.startswith(('land', 'fence', 'irrigation')): im = im.resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS); ox, oy, w, h = (v * 2 / 3 for v in (ox, oy, w, h))
    # There are many animals, and a phone keeps them all: their sheets are pressed harder, hardest where they never stand still.
    quality, alpha = 82, 90
    if what.startswith('dog'): quality, alpha = 28 if what.endswith(('trot', 'sniff')) else 40, 25
    if what.startswith(('sun', 'hills', 'cloud')) or what.startswith('sky') and what.endswith('back'): quality, alpha = 50, 20 if what.startswith('sun') else 60
    if what.startswith('wild'): quality, alpha = 58, 60   # large, and many of them
    if what.startswith('street'): quality = 75   # there are six, and an orchard may weigh two megabytes
    if os.path.exists(f'{src}/{key}.json'): quality, alpha = 95, 100   # a patch lies in a picture that was packed before, and may not show
    if what.startswith('walk'): flat(im).save(f'{out}/{key}.webp', lossless=True, quality=100, method=6)
    else: im.save(f'{out}/{key}.webp', quality=quality, method=6, alpha_quality=alpha)
    frames[key] = [round(ox, 1), round(oy, 1), round(w, 1), round(h, 1)]
    # A strip of patches says where each of them belongs.
    if os.path.exists(f'{src}/{key}.json'): frames = {k: v for k, v in frames.items() if not k.startswith(key + ':')} | json.load(open(f'{src}/{key}.json'))
# moving.py has pressed the strips of the wild animals already.
for name in sorted(os.listdir(src)):
    if not name.startswith('moving-') or not name.endswith(('.webp', '.json')): continue
    shutil.copy(f'{src}/{name}', f'{out}/{name}')
    if name.endswith('.webp'): frames[name[:-5]] = [0, 0, *Image.open(f'{src}/{name}').size]
json.dump(frames, open(f'{out}/frames.json', 'w'), separators=(',', ':'), sort_keys=True)
if public and os.path.exists(f'{src}/app.png'):
    app = Image.open(f'{src}/app.png').convert('RGB')
    for size, name in ((192, 'icon-192'), (512, 'icon-512'), (180, 'apple-touch-icon')): app.resize((size, size), Image.LANCZOS).save(f'{public}/{name}.png')
if public and os.path.exists(f'{src}/app-maskable.png'): Image.open(f'{src}/app-maskable.png').convert('RGB').save(f'{public}/icon-maskable-512.png')
print(f'{len(frames)} pictures, {sum(os.path.getsize(f"{out}/{f}") for f in os.listdir(out)) / 1e6:.2f} MB')
