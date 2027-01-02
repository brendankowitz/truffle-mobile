"""Small movements for the pictures that stand still: the animals of the Kennel and the faces of the advisers.

A pose is printed like its portrait, and only the part that moved is kept. That patch takes the place of the same part of the portrait, so its edge is the portrait's own.
What lies on the ground stays as it is, the shadow too. Writes <name>.png, a strip of patches, and <name>.json, which pack.py adds to frames.json:
  "idle-mudge:blink": [left and top in the strip, width, height, left and top on the portrait]
Usage: idle.py <art dir with the portraits> <out dir> <mudge | pip | ...> ...
"""
import json, math, os, sys
from press import *
import companions, people
from companions import V

BLOCK = 16   # patches lie on the squares in which a picture is packed, in the strip and on the portrait, so that packing changes both in the same way
FACES = ('ferris', 'pip', 'okafor', 'trevor', 'sterling', 'bea')

def tail(by): return {'tail': lambda t: (t[0], t[1] + by)}
def tilt(by): return {'tilt': lambda t: t + by, 'skull': lambda p: p - V(0, 0, by * .13)}   # it sinks a little, or the higher ear would leave the picture
def poses(wag=.60, lean=.20, sway=.34):
    """No ear moves by itself: the ears move because the head does. tilt1 is the way there, tilt2 the head tilted and tilt3 the way back."""
    half = lean * .55
    return {'blink': {'eyes': 'closed'}, 'tail1': tail(-wag), 'tail2': tail(wag), 'tilt1': {**tilt(half), 'sway': sway}, 'tilt2': tilt(lean), 'tilt3': {**tilt(half), 'sway': -sway}}
POSES = {'mudge': poses(sway=.16), 'piglet': poses(1.0, sway=.16), **{who: poses() for who in ('dachshund', 'cavalier', 'beagle', 'biscotti')}}

def grown(m, n): return _grow(m.astype(np.float32), n) > 0
from press import _grow, _blur

def main(m, least):
    """The larger pieces, against the largest. The faint shade that a tail throws on a flank far below isn't worth a patch down to the feet."""
    left, pieces = m.copy(), []
    while left.any():
        i = np.unravel_index(left.argmax(), left.shape); piece = np.zeros_like(m); piece[i] = True; n = 0
        while piece.sum() > n: n = piece.sum(); piece = grown(piece, 3) & left
        pieces.append(piece); left &= ~piece
    most = max(p.sum() for p in pieces); return np.any([p for p in pieces if p.sum() > most * least], axis=0)

def patch(portrait, still, pose, solid=True, single=False):
    """The portrait with what moved between the two prints, still and pose, laid into it, and the rectangle in which it did. With single, hardly more than the largest piece counts: a tail."""
    a, b = still.astype(np.float32), pose.astype(np.float32); flat = lambda x: np.dstack([x[..., :3] * x[..., 3:] / 255, x[..., 3]])
    moved = np.abs(flat(a) - flat(b)).max(-1) > 14
    if solid: moved &= (a[..., 3] > 200) | (b[..., 3] > 200)
    # Single dots are the light's noise. What is left is taken with a little room about it.
    moved &= _blur(moved.astype(np.float32), 2) > .30; most = main(moved, .25 if single else .03); ys, xs = np.nonzero(most); room = np.zeros_like(most); room[max(0, ys.min() - 8):ys.max() + 9, max(0, xs.min() - 8):xs.max() + 9] = True; near = grown(moved & room, 8)   # within its rectangle all that moved is taken, or specks of the old picture would stay
    if solid: near &= grown((a[..., 3] > 200) | (b[..., 3] > 200), 6)
    ys, xs = np.nonzero(near); box = [int(v) for v in (xs.min() // BLOCK * BLOCK, ys.min() // BLOCK * BLOCK, -(-(xs.max() + 1) // BLOCK) * BLOCK, -(-(ys.max() + 1) // BLOCK) * BLOCK)]
    # A little of the portrait must be left all round, or a seam would show.
    h, w = near.shape
    if near[:, max(box[0], 0)].any() and box[0]: box[0] -= BLOCK
    if near[max(box[1], 0)].any() and box[1]: box[1] -= BLOCK
    if box[2] < w and near[:, box[2] - 1].any(): box[2] += BLOCK
    if box[3] < h and near[box[3] - 1].any(): box[3] += BLOCK
    box = [max(0, box[0]), max(0, box[1]), min(w, box[2]), min(h, box[3])]; out = np.where(near[..., None], b, portrait); out[out[..., 3] == 0] = 0; return out.astype(np.uint8), box, near

def strip(art, out, who):
    face = who in FACES; name = f'{"face" if face else "idle"}-{who}{"-more" if face else ""}'; portrait = np.asarray(Image.open(f'{art}/{f"face-{who}-look" if face else f"kennel-{who}"}.webp').convert('RGBA')).astype(np.float32); prints = {}; tmp = f'{out}/_{name}.png'
    if face:
        people.bake(out, who, {'look': {}, **people.MORE})
        for pose in ('look', *people.MORE): path = f'{out}/face-{who}-{pose}.png'; prints[pose] = np.asarray(Image.open(path).convert('RGBA')); os.unlink(path)
        still = prints.pop('look')
    else:
        grid = []; companions.sitting(out, who, grid=grid, path=tmp); still = np.asarray(Image.open(tmp))
        for pose, moved in POSES[who].items(): companions.sitting(out, who, moved, grid, path=tmp); prints[pose] = np.asarray(Image.open(tmp))
        os.unlink(tmp)
    # Round every patch lies one more square of the portrait, which the game never shows: packing smears whatever lies next to it into its edge.
    done = {pose: patch(portrait, still, p, not face, pose[:3] == 'tai') for pose, p in prints.items()}; height = max(b[3] - b[1] for _, b, _ in done.values()) + 2 * BLOCK; entries, at, cells = {}, 0, []
    for pose, (im, (l, t, r, b), near) in done.items():
        w = r - l + 2 * BLOCK; cell = np.pad(im, ((BLOCK, height), (BLOCK, BLOCK * 2), (0, 0)), mode='edge')[t:t + height, l:l + w]; cell[b - t + 2 * BLOCK:] = 0; entries[f'{name}:{pose}'] = [at + BLOCK, BLOCK, r - l, b - t, l, t]; cells.append((at, cell)); at += w
        print(name, pose, [l, t, r, b], f'{near.mean():.1%} of the picture')
    full = Image.new('RGBA', (at, height))
    for x, im in cells: full.paste(Image.fromarray(im, 'RGBA'), (x, 0))
    full.save(f'{out}/{name}.png'); json.dump(entries, open(f'{out}/{name}.json', 'w'))

if __name__ == '__main__':
    for who in sys.argv[3:]: strip(sys.argv[1], sys.argv[2], who)
