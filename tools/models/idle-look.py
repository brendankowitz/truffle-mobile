"""Lays the small movements on their portraits as the game does, and looks for seams. Usage: idle-look.py <art dir> <out dir> [mudge | pip | ...] ...

Writes <name>.png, the portrait and then every pose, large and as small as in the game, and <name>.gif, in which they move.
Fails if a patch differs from the portrait along its own edge by more than packing does, or if an entry in frames.json does not fit."""
import json, os, sys
import numpy as np
from PIL import Image
art, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); frames = json.load(open(f'{art}/frames.json')); PAPER = '#f4eedd'
MEAN, MOST = 4, 24   # of 255. Along an edge the pictures were packed twice, which alone changes them a little
strips = sorted({k.split(':')[0] for k in frames if ':' in k}); bad = []; total = 0
for name in strips:
    kind, who = name.split('-')[:2]
    if sys.argv[3:] and who not in sys.argv[3:]: continue
    plain = np.asarray(Image.open(f'{art}/{f"face-{who}-look" if kind == "face" else f"kennel-{who}"}.webp').convert('RGBA')); strip = np.asarray(Image.open(f'{art}/{name}.webp').convert('RGBA')); views = [plain]; size = os.path.getsize(f'{art}/{name}.webp'); total += size
    flat = lambda im: np.dstack([im[..., :3] * (im[..., 3:] / 255.), im[..., 3]])
    for key in [k for k in frames if k.startswith(name + ':')]:
        x, y, w, h, l, t = frames[key]
        if x + w > strip.shape[1] or y + h > strip.shape[0] or l + w > plain.shape[1] or t + h > plain.shape[0]: raise SystemExit(f'{key}: {frames[key]} does not fit')
        im = plain.copy(); im[t:t + h, l:l + w] = strip[y:y + h, x:x + w]; views.append(im); d = np.abs(flat(plain)[t:t + h, l:l + w] - flat(im)[t:t + h, l:l + w]).max(-1)
        edge = np.concatenate([d[:2].ravel(), d[-2:].ravel(), d[:, :2].ravel(), d[:, -2:].ravel()]); ok = edge.mean() <= MEAN and edge.max() <= MOST
        print(f'{key}: {w}x{h} at {l},{t}; along the edge {edge.mean():.1f} on average, {edge.max():.0f} at most{"" if ok else "  SEAM"}'); bad += [] if ok else [key]
    n, s = len(views), plain.shape[0]; sizes = (128,) if kind != 'face' else (92, 52); sheet = Image.new('RGBA', (n * s, s + sum(sizes) + 8 * len(sizes) + 8), PAPER)
    for i, im in enumerate(map(Image.fromarray, views)): sheet.alpha_composite(im, (i * s, 0))
    # As small as in the game, and side by side: what cannot be told apart here is not seen there.
    for i, im in enumerate(map(Image.fromarray, views)):
        for j, small in enumerate(sizes): sheet.alpha_composite(im.convert('RGBa').resize((small, small), Image.LANCZOS).convert('RGBA'), (8 + i * (small + 8), s + 8 + sum(sizes[:j]) + 8 * j))
    sheet.convert('RGB').save(f'{out}/{name}.png'); still = [Image.alpha_composite(Image.new('RGBA', (s, s), PAPER), Image.fromarray(v)).convert('RGB') for v in views]
    show = [f for v in still[1:] for f in (v, still[0])]; show[0].save(f'{out}/{name}.gif', save_all=True, append_images=show[1:], duration=[260, 500] * (len(show) // 2), loop=0); print(f'{name}: {size / 1000:.1f} KB')
print(f'{total / 1000:.1f} KB in all')
if bad: raise SystemExit('a seam: ' + ', '.join(bad))
