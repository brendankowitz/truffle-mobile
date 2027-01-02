"""The wild visitors as they move, for the camera: a strip of cells and the numbers to play it.

Every frame is a pose of the model that lies between two others, printed like the stills. Nothing is warped or faded.
Around the five poses of wild.py, which are the places of rest, there are: small movements that begin and end at a rest (a breath, a glance, a blink, a bite), and ways from one rest to the next. A way is played backwards for the way back.
Usage: moving.py frames <out dir> <who> [name ...]   prints the frames, or only those named
       moving.py strip <frames dir> <out dir> <who>  packs them
       moving.py sheet <frames dir> <out file> <who>  shows all frames in the order in which they are played
       moving.py film <art dir> <strip dir> <out dir> <who> <place>  shows a visit with them
       moving.py <out dir> <who>:<quality> ...        all that the game has of an animal, for bake-all.sh: the frames in <out dir>/moving, the strip and the stills beside what else is baked
Writes moving-<who>-strip.webp, moving-<who>-ground.webp (what stands still: the twig, the grass) and moving-<who>-strip.json:
  tick: seconds of one step.  size: how large the square of a still is in these pixels.
  ground: [x, y, width, height] of the ground picture. All places are counted from the left top of that square, and may lie outside it.
  frames: name: [[left, top, width, height, x, y], ...]   the first cell is drawn; each that follows clears its rectangle and takes its place.
  rests: pose: {still: [[frame, steps], ...], small: [[[frame, steps], ...], ...]}   small movements, to be played one after the other with a pause between.
  ways: "from>to": [frame, ...]   one step each. All others lead over these.
"""
import json, math, os, shutil, sys
import numpy as np
from press import *
import wild, bush, gait, sierra
from gait import ease, move, part
from wild import HIGH, FOOT, SIZE
from companions import V, seen_from, unit

TICK, FILM, WIDE, TALL, LEFT, TOP = .075, 320, 330, 262, 45, 20   # the square of a still lies LEFT and TOP inside a larger one, as a tail needs room in a turn

def tail_way(turned):
    side = unit(np.cross(V(0, 0, 1), seen_from(turned, HIGH))); side = side * (1 if side[0] > 0 else -1); return math.atan2(*(-V(-1, 0, 0) + side * .55)[[1, 0]])   # as an angle from straight back

# ---------------------------------------------------------------- the kangaroo
K = {
    'face': dict(turned=.95, lean=.74, far=.231, up=1.194, look=.06, nod=-.04, tilt=.09, prick=.34, down=0),
    'away': dict(turned=-1.00, lean=.66, far=.220, up=1.046, look=-.10, nod=-.04, tilt=0, prick=.30, down=0),
    'wary': dict(turned=.95, lean=1.18, far=.233, up=1.310, look=-.05, nod=.02, tilt=0, prick=.20, down=0)}
for k, v in K.items(): v.update(tail=tail_way(v['turned']), dip=0, puff=0, lift=0)
GRAZE = dict(lean=-.10, far=.201, up=-.464, look=-.20, nod=-.72, tilt=.06, prick=.62, down=1)
K['face-doing'] = K['face'] | GRAZE; K['away-doing'] = K['away'] | GRAZE

def stoop(a, b, t):
    """The back leans first, the hands reach the ground, and the head comes last, in a round path."""
    return move(a, b, dict(all=ease(t), lean=part(t, 0, .85), down=part(t, .05, .9), up=part(t, .10, 1), far=part(t, .1, 1), nod=part(t, .2, 1), look=part(t, .3, 1))) | dict(dip=.018 * math.sin(math.pi * t))
def hop(a, b, t, high=.060):
    """It sinks a little, looks where it will go, springs, and comes round through the side view in the air, so that no foot slides. Its tail follows."""
    air = part(t, .20, .80); up = max(0, math.sin(math.pi * min(1, max(0, (t - .20) / .60)))); s = move(a, b, dict(all=ease(t), turned=air, tail=part(t, .30, 1)))
    s['look'] += -.42 * math.sin(math.pi * min(1, t / .75)) * (1 if t < .75 else 0); s['lift'] = high * up; s['dip'] = .030 * (max(0, 1 - abs(t - .13) / .13) + max(0, 1 - abs(t - .88) / .12)) - .008 * up; s['lean'] -= .10 * s['dip'] / .030; return s

def kangaroo_frames():
    f = {k: dict(v) for k, v in K.items()}
    for k in ('face', 'away', 'wary'): f[f'{k}:b1'], f[f'{k}:b2'] = K[k] | dict(puff=.050, lean=K[k]['lean'] + .016), K[k] | dict(puff=.095, lean=K[k]['lean'] + .034)
    f['face:shut'] = K['face'] | dict(shut=True); f['wary:shut'] = K['wary'] | dict(shut=True)
    for i, t in enumerate((.25, .70, 1)): f[f'face:g{i+1}'] = K['face'] | dict(look=.06 + .46 * t, tilt=.09 - .07 * t, nod=-.04 + .05 * t); f[f'away:g{i+1}'] = K['away'] | dict(look=-.10 + .52 * t, nod=-.04 + .06 * t, tilt=.05 * t)
    f['face:g3s'] = f['face:g3'] | dict(shut=True)
    for k in ('face', 'away'):
        # A bite: the head goes forward into the grass, is pulled back with a jerk, and wanders on to the next tuft.
        for n, d in dict(c1=dict(nod=.07, up=.035), c2=dict(nod=.16, up=.085, far=-.010), c3=dict(nod=-.03, up=-.02, far=.006), m1=dict(look=.10, nod=.05, up=.03), m2=dict(look=.22, tilt=-.05)).items(): f[f'{k}-doing:{n}'] = K[f'{k}-doing'] | {q: K[f'{k}-doing'][q] + v for q, v in d.items()}
        for i in range(1, 6): f[f'{k}>{k}-doing:{i}'] = stoop(K[k], K[f'{k}-doing'], i / 6)
    for i in range(1, 7): f[f'face>away:{i}'] = hop(K['face'], K['away'], i / 7)
    for i, (t, more) in enumerate(((.45, 0), (.92, .05), (1.0, .03))): f[f'face>wary:{i+1}'] = move(K['face'], K['wary'], dict(all=t)) | dict(lean=K['face']['lean'] + .44 * t + more)
    return f
breath = lambda k: [[f'{k}:b1', 3], [f'{k}:b2', 4], [f'{k}:b1', 3]]
def kangaroo_small():
    bite = lambda k: [[f'{k}:c3', 2], [f'{k}:c1', 1], [f'{k}:c2', 2], [f'{k}:c1', 1], [f'{k}:c3', 2], [k, 1], [f'{k}:c1', 1], [f'{k}:c2', 3], [f'{k}:c1', 1]]; on = lambda k: [[f'{k}:m1', 1], [f'{k}:m2', 3], [f'{k}:m1', 1], [f'{k}:m2', 2], [f'{k}:m1', 1]]
    return {'face': [[['face:g1', 1], ['face:g2', 1], ['face:g3', 4], ['face:g3s', 2], ['face:g3', 4], ['face:g2', 1], ['face:g1', 1]], breath('face'), [['face:shut', 2], ['face', 2], *breath('face')]],
        'away': [[['away:g1', 1], ['away:g2', 1], ['away:g3', 7], ['away:g2', 1], ['away:g1', 1]], breath('away')], 'face-doing': [bite('face-doing'), on('face-doing')], 'away-doing': [bite('away-doing'), on('away-doing')],
        'wary': [[['wary', 9], ['wary:shut', 2]], breath('wary')]}

def kangaroo(s, camera):
    a = s['tail']; return bush.kangaroo(s | dict(neck=(s['far'] * math.cos(s['up']), s['far'] * math.sin(s['up'])), way=V(-math.cos(a), -math.sin(a), 0)), camera)[0]
def tufts():
    """The grass it eats, one tuft where its nose is when it faces us, and one where it is when it is turned away."""
    for who in ('face', 'away'):
        s = K[f'{who}-doing']; r = np.random.default_rng(5); out = []; D = turn_y(s['lean']); skull = V(-.10, 0, .335) + D * .345 + V(s['far'] * math.cos(s['up']), 0, s['far'] * math.sin(s['up'])); nose = skull + V(math.cos(s['look']) * .075, math.sin(s['look']) * .075, 0)
        for i in range(9): x, y = nose[0] + .165 * (i % 3) / 2 + r.uniform(-.02, .02), nose[1] + (i // 3 - 1) * .085 + r.uniform(-.02, .02); d = r.uniform(-.05, .05); up = r.uniform(.07, .12); out.append(tube([(x, y, 0), (x + d * .4, y, up * .6), (x + d, y, up)], .0135, ('#9dbb5c', '#b3c96e', '#c2cf7c')[i % 3], tip=.3))
        g = group(out); g.rotation_euler = (0, 0, -s['turned'])
def turn_y(a): return V(math.cos(a), 0, math.sin(a))

# ---------------------------------------------------------------- the fantail
F = {'face': dict(turned=1.02, pitch=.30, look=-.42, nod=-.02, tilt=.16, spread=.20, lift=.80), 'away': dict(turned=-1.02, pitch=.22, look=-.05, nod=.04, tilt=.04, spread=.24, lift=.70),
    'face-doing': dict(turned=1.30, pitch=.06, look=-.22, nod=.04, tilt=.20, spread=1.25, lift=1.22, drop=.05), 'away-doing': dict(turned=-.88, pitch=.06, look=-.22, nod=.04, tilt=.20, spread=1.25, lift=1.22, drop=.05),
    'wary': dict(turned=1.00, pitch=.52, look=-.44, nod=.10, tilt=.04, spread=.16, lift=1.62, tall=.034)}
for k, v in F.items(): F[k] = dict(tall=0, drop=0, puff=0, yaw=0, hop=0) | v
def twist(s, by): return dict(turned=s['turned'] + by, yaw=s['yaw'] - by, look=s['look'] + by * .8)   # over its feet, which stay, while the face stays with whatever it watches
def open_up(a, b, t):
    """The tail is thrown up and open while it gives one little hop."""
    return move(a, b, dict(all=ease(t), spread=part(t, .10, 1), lift=part(t, 0, .75), turned=part(t, .2, .75))) | dict(hop=.026 * max(0, math.sin(math.pi * min(1, max(0, (t - .12) / .70)))))
def flit(a, b, t):
    """Round on the twig in one hop, the head first and the tail last, a little open for balance."""
    s = move(a, b, dict(all=ease(t), turned=part(t, .15, .85), look=part(t, .45, 1))); s['look'] -= .55 * math.sin(math.pi * min(1, t / .8)) if t < .8 else 0; s['hop'] = .080 * max(0, math.sin(math.pi * min(1, max(0, (t - .15) / .70)))); s['spread'] += .34 * math.sin(math.pi * t); s['drop'] = .05 * math.sin(math.pi * t); s['pitch'] += .10 * math.sin(math.pi * t); return s
def fantail_frames():
    f = {k: dict(v) for k, v in F.items()}
    for k in ('face', 'away'):
        a = F[k]; f[f'{k}:b1'] = a | dict(puff=.030)
        # The head goes in jerks, with one frame on the way, and stays there.
        side = .62 if k == 'face' else -.50
        for i, t in enumerate((.62 if k == 'face' else .5, 1)): f[f'{k}:g{i+1}'] = a | dict(look=a['look'] + side * t, tilt=a['tilt'] - .24 * t, nod=a['nod'] + .05 * t)
        for i, (up, out) in enumerate(((.16, .05), (.34, .16), (-.12, .02))): f[f'{k}:t{i+1}'] = a | dict(lift=a['lift'] + up, spread=a['spread'] + out, pitch=a['pitch'] - .02 * (i < 2))
        d = F[f'{k}-doing']
        for i, t in enumerate((.35, .75, 1)): f[f'{k}-doing:f{i+1}'] = d | dict(spread=1.25 - .55 * t, lift=1.22 - .16 * t, drop=.05 - .05 * t, pitch=.06 + .06 * t)
        for i, t in enumerate((.5, 1)): f[f'{k}-doing:w{i+1}'] = d | twist(d, -.30 * t) | dict(tilt=.20 - .22 * t)
        for i in range(1, 5): f[f'{k}>{k}-doing:{i}'] = open_up(a, d, i / 5)
    for k in ('face', 'wary'): f[f'{k}:shut'] = F[k] | dict(shut=True)
    for i in range(1, 6): f[f'face>away:{i}'] = flit(F['face'], F['away'], i / 6)
    for i, t in enumerate((.5, 1.0)): f[f'face>wary:{i+1}'] = move(F['face'], F['wary'], dict(all=t)) | (dict(tall=.044, lift=1.74) if i else {})
    f['wary:t1'] = F['wary'] | dict(lift=1.50, spread=.20); return f
def fantail_small():
    flick = lambda k: [[f'{k}:t1', 1], [f'{k}:t2', 1], [f'{k}:t1', 1], [f'{k}:t3', 1]]; glance = lambda k: [[f'{k}:g1', 1], [f'{k}:g2', 6], [f'{k}:g1', 1]]; fan = lambda k: [[f'{k}:f1', 1], [f'{k}:f2', 1], [f'{k}:f3', 1], [f'{k}:f2', 1], [f'{k}:f1', 1]]; round_ = lambda k: [[f'{k}:w1', 1], [f'{k}:w2', 5], [f'{k}:w1', 1]]
    return {'face': [flick('face'), glance('face'), [['face:shut', 2]], [['face:b1', 4]]], 'away': [glance('away'), flick('away'), [['away:b1', 4]]], 'face-doing': [fan('face-doing'), round_('face-doing')], 'away-doing': [fan('away-doing'), round_('away-doing')], 'wary': [[['wary', 6], ['wary:shut', 2]], [['wary:t1', 1]]]}
def fantail(s, camera): return wild.fantail({k: v for k, v in s.items() if k not in ('hop', 'turned')}, camera)[0]

WHO = {'kangaroo': (kangaroo, kangaroo_frames, kangaroo_small, tufts, 'lift'), 'fantail': (fantail, fantail_frames, fantail_small, lambda: wild.twig(0), 'hop')}
HERE = {who: (*(lambda f=f, i=i: f()[i] for i in (0, 1)), lambda f=f: f()[2], still) for who, (f, still) in gait.GAIT.items()}   # frames, small movements, ways of their own, and what stands still
frames_of = lambda who: (WHO[who][1] if who in WHO else HERE[who][0])()
small_of = lambda who: (WHO[who][2] if who in WHO else HERE[who][1])()
WAYS = ('face>face-doing', 'away>away-doing', 'face>away', 'face>wary')

def scene(out, who, name, s, spp=40):
    ground = WHO[who][3] if who in WHO else HERE[who][3](); on = who in wild.GROUND; reset(); stage(WIDE, TALL, LEFT + SIZE / 2, TOP + FOOT, px=wild.WHO[who][1], elev=math.radians(HIGH), azim=90, scale=3, sun=(-.75, 1.0, 2.0), ground=on)
    if s and who in WHO: make, high = WHO[who][0], WHO[who][4]; g = group(make(s, seen_from(s['turned'], HIGH))); g.rotation_euler = (0, 0, -s['turned']); g.location = (0, 0, s[high])
    elif s: gait.PLACE[who](s)
    ground(); path = f'{out}/{name.replace(">", "-to-").replace(":", ".")}.png'; pull(path, WIDE, TALL, spp=spp, seed=4, line=2, outline=3, pitch=9, hatch=.8, shadow=.42 if on else 0)
    im = np.asarray(Image.open(path)).astype(np.float32); a = im[..., 3]
    if on: x = np.arange(a.shape[1]) - LEFT * 3; far = np.clip(np.minimum(x, SIZE * 3 - x) / 70, 0, 1); im[..., 3] = np.where(a > 160, a, a * far[None])
    solid = np.nonzero(im[..., 3] > 160)
    if min(solid[1].min(), solid[0].min(), a.shape[1] - 1 - solid[1].max()) < 3: print(who, name, 'runs over the edge')
    if name in wild.STANCE and not (isinstance(s, dict) and s.get('fly')):   # the still is the same picture, cut to its square, so that the two never differ
        b = [LEFT * 3, TOP * 3, (LEFT + SIZE) * 3, (TOP + SIZE) * 3]; os.makedirs(f'{out}/still', exist_ok=True); Image.fromarray(im.astype(np.uint8), 'RGBA').crop(b).resize((wild.LARGE,) * 2, Image.LANCZOS).save(f'{out}/still/wild-{who}-{name}.png')
        if solid[1].min() < b[0] + 3 or solid[1].max() > b[2] - 4: print(who, name, 'runs over the edge of its still')
    k = FILM / (SIZE * 3); Image.fromarray(im.astype(np.uint8), 'RGBA').resize((round(a.shape[1] * k), round(a.shape[0] * k)), Image.LANCZOS).save(path)

# ---------------------------------------------------------------- the strip
def box_of(m, room=3):
    ys, xs = np.nonzero(m); return None if not len(ys) else [max(0, xs.min() - room), max(0, ys.min() - room), min(m.shape[1], xs.max() + 1 + room), min(m.shape[0], ys.max() + 1 + room)]
flat = lambda x: np.dstack([x[..., :3] * (x[..., 3:] / 255), x[..., 3]])
from press import _blur, _grow

def strip(src, out, who, quality=38):
    names = list(frames_of(who)); own = HERE[who][2]() if who in HERE else {}; load = lambda n: np.asarray(Image.open(f'{src}/{n.replace(">", "-to-").replace(":", ".")}.png').convert('RGBA')).astype(np.float32); ground = load('ground'); cells, places = [], {}
    def cut(im, rest=None):
        """What is not the ground, and with rest only the rectangle in which something moved."""
        same = np.abs(flat(im) - flat(ground)).max(-1) < 20; own = _grow((~same & (im[..., 3] > 6) & (_blur((~same).astype(np.float32), 1) > .3)).astype(np.float32), 2) > 0; im = np.where(own[..., None], im, 0)
        if rest is None: return im, box_of(own)
        moved = np.abs(flat(im) - flat(rest)).max(-1) > 24; return im, box_of(_blur(moved.astype(np.float32), 2) > .22, 5)
    rests = {}
    for n in names:
        im, box = cut(load(n)) if ':' not in n or '>' in n else cut(load(n), rests[n.split(':')[0]])
        if ':' not in n: rests[n] = im
        l, t, r, b = box; places[n] = (len(cells), l, t); cells.append(im[t:b, l:r])
    # Shelves, the highest cells first.
    order = sorted(range(len(cells)), key=lambda i: -cells[i].shape[0]); wide, x, y, row, at = 2000, 0, 0, 0, {}
    for i in order:
        h, w = cells[i].shape[:2]
        if x + w > wide: x, y, row = 0, y + row + 4, 0
        at[i] = (x, y); x += w + 4; row = max(row, h)
    full = Image.new('RGBA', (wide, y + row))
    for i, (x, y) in at.items(): full.paste(Image.fromarray(cells[i].astype(np.uint8), 'RGBA'), (x, y))
    k = FILM / SIZE; ox, oy = round(LEFT * k), round(TOP * k); entry = lambda n: [*map(int, (*at[places[n][0]], cells[places[n][0]].shape[1], cells[places[n][0]].shape[0], places[n][1] - ox, places[n][2] - oy))]
    gl, gt, gr, gb = box_of(ground[..., 3] > 6); Image.fromarray(ground[gt:gb, gl:gr].astype(np.uint8), 'RGBA').save(f'{out}/moving-{who}-ground.webp', quality=58, method=6, alpha_quality=60); path = f'{out}/moving-{who}-strip.webp'; full.save(path, quality=quality, method=6, alpha_quality=50)
    data = dict(tick=TICK, size=FILM, ground=[int(v) for v in (gl - ox, gt - oy, gr - gl, gb - gt)], frames={n: [entry(n)] if ':' not in n or '>' in n else [entry(n.split(':')[0]), entry(n)] for n in names},
        rests={k: dict(still=[[k, 1]], small=v) for k, v in small_of(who).items()}, ways={w: own.get(w) or sorted(n for n in names if n.startswith(w + ':')) for w in WAYS})
    json.dump(data, open(f'{out}/moving-{who}-strip.json', 'w'), separators=(',', ':'))
    # Among the game's pictures every one has its place written down, as pack.py does it.
    if os.path.exists(f'{out}/frames.json'):
        known = json.load(open(f'{out}/frames.json')); known |= {f'moving-{who}-{n}': [0, 0, *Image.open(f'{out}/moving-{who}-{n}.webp').size] for n in ('strip', 'ground')}; json.dump(known, open(f'{out}/frames.json', 'w'), separators=(',', ':'), sort_keys=True)
    print(who, len(names), 'frames', full.size, *(f'{n} {os.path.getsize(f"{out}/moving-{who}-{n}") / 1000:.1f} kB' for n in ('strip.webp', 'ground.webp', 'strip.json')))

# ---------------------------------------------------------------- a visit, as the camera shows it
class Player:
    """What the game would do with the numbers. After a change it takes the ways to the new rest, and there plays the small movements in turn, with pauses that are never the same twice running."""
    PAUSES = (3, 6, 2, 5)
    def __init__(self, data, pose): self.d, self.pose, self.queue, self.count, self.turns = data, pose, [], 0, {}
    def road(self, a, b):
        ways = {}
        for w, f in self.d['ways'].items(): x, y = w.split('>'); ways.setdefault(x, []).append((y, f)); ways.setdefault(y, []).append((x, f[::-1]))
        todo, seen = [(a, [])], {a}
        for at, f in todo:
            if at == b: break
            for to, g in ways[at]:
                if to not in seen: seen.add(to); todo.append((to, f + g))
        return f if len(f) <= 7 else [f[round(i * (len(f) - 1) / 6)] for i in range(7)]   # never longer than half a second
    def go(self, pose):
        if pose != self.pose: self.queue = self.road(self.pose, pose); self.pose = pose
    def step(self):
        if not self.queue:
            small = self.d['rests'][self.pose]['small']; self.queue = [self.pose] * self.PAUSES[self.count % 4] + [f for f, n in small[self.turns.get(self.pose, 0) % len(small)] for _ in range(n)]; self.count += 1; self.turns[self.pose] = self.turns.get(self.pose, 0) + 1
        return self.queue.pop(0)

def sheet(src, out, who, across=8):
    """All of them in the order in which they are played: every way, then every small movement, from rest to rest."""
    from PIL import ImageDraw
    names = list(frames_of(who)); own = HERE[who][2]() if who in HERE else {}; rows = []
    for w in WAYS: a, b = w.split('>'); rows.append((w, [a, *(own.get(w) or sorted(n for n in names if n.startswith(w + ':'))), b]))
    for k, v in small_of(who).items(): rows += [(k, [k, *(f for f, _ in m), k]) for m in v]
    load = lambda n: Image.open(f'{src}/{n.replace(">", "-to-").replace(":", ".")}.png').convert('RGBA'); pics = {n: load(n) for n in {n for _, r in rows for n in r}}; boxes = [im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox() for im in pics.values()]; l, t, r, b = (f(x) for f, x in zip((min, min, max, max), zip(*boxes))); w, h = r - l, b - t
    lines = [(t if i == 0 else '', r[i:i + across]) for t, r in rows for i in range(0, len(r), across)]; full = Image.new('RGB', (across * (w + 4), len(lines) * (h + 16)), '#dce3c6'); d = ImageDraw.Draw(full)
    for y, (title, row) in enumerate(lines):
        for x, n in enumerate(row): im = pics[n].crop((l, t, r, b)); full.paste(im, (x * (w + 4), y * (h + 16) + 14), im); d.text((x * (w + 4) + 3, y * (h + 16) + 1), n.split(':')[-1] if ':' in n else n, fill='#3a3a30')
    full.save(out, quality=70, method=6)

VISIT = [('face', 0), ('face-doing', 0), ('face', 0), ('away', 0), ('away-doing', 0), ('away', 1), ('face', 0), ('wary', 0), ('face-doing', 0), ('away', 0), ('face', 0), ('wary', 0)]   # and 1 for half out of the picture
def film(art, src, out, who, back):
    """390 by 245 points, two pixels each, as in the game on a phone. The camera swings, the land with it, where the animal is half out of the picture, and is a step nearer from the sixth moment."""
    import subprocess; W, H, Z, stay = 390, 246, 2, 1.8; data = json.load(open(f'{src}/moving-{who}-strip.json')); cells, ground = (Image.open(f'{src}/moving-{who}-{n}.webp').convert('RGBA') for n in ('strip', 'ground')); player = Player(data, VISIT[0][0]); size = data['size']
    land = Image.open(f'{art}/wild-back-{back}.webp').convert('RGBA').resize((W * Z, W * Z), Image.LANCZOS); mirror = land.transpose(Image.FLIP_LEFT_RIGHT); wide = Image.new('RGB', (3 * W * Z, W * Z), '#cfe0dc'); [wide.paste(im, (i * W * Z, 0), im) for i, im in enumerate((mirror, land, mirror))]
    rate = 1 / data['tick'] * 2; n = round(len(VISIT) * stay * rate); frame = None; off = near = 0; os.makedirs(f'{out}/_{who}', exist_ok=True)
    for i in range(n):
        t = i / rate; m = int(t / stay + 1e-6); since = t - m * stay; pose, half = VISIT[m]; player.go(pose)
        if i % 2 == 0: frame = player.step()
        was = VISIT[m - 1][1] if m else 0; off = was + (half - was) * ease(min(1, since / .55)); near = ease(min(1, max(0, (t - 5 * stay) / .6)))
        room = Image.new('RGBA', (size + 300, size + 120)); ox, oy = 150, 90; g = data['ground']; room.paste(ground, (ox + g[0], oy + g[1])); top = Image.new('RGBA', room.size)
        for l, a, w, h, x, y in data['frames'][frame]: top.paste(cells.crop((l, a, l + w, a + h)), (ox + x, oy + y))
        room.alpha_composite(top); k = H * (.58 + .30 * near) * Z / size; room = room.resize((round(room.width * k), round(room.height * k)), Image.LANCZOS); shift = -W / 2 * off * Z
        view = wide.crop((round(W * Z - shift), (W - H) * Z, round(W * Z - shift) + W * Z, W * Z)).convert('RGBA'); view.paste(room, (round(W * Z / 2 + shift - (ox + size / 2) * k), round(H * Z * .97 - (oy + size) * k)), room); view.convert('RGB').save(f'{out}/_{who}/{i:04}.png')
    run = lambda *a: subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(rate), '-i', f'{out}/_{who}/%04d.png', *a], check=True)
    run('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', f'{out}/moving-{who}.mp4')
    small = [Image.open(f'{out}/_{who}/{i:04}.png').resize((W, H), Image.LANCZOS) for i in range(0, n, 2)]; small[0].save(f'{out}/moving-{who}.webp', save_all=True, append_images=small[1:], duration=round(data['tick'] * 1000), loop=0, quality=60, method=4)

if __name__ == '__main__':
    if sys.argv[1] == 'strip': strip(*sys.argv[2:5], *(int(q) for q in sys.argv[5:]))
    elif sys.argv[1] == 'sheet': sheet(*sys.argv[2:5])
    elif sys.argv[1] == 'film': film(*sys.argv[2:7])
    elif sys.argv[1] != 'frames':
        for name in sys.argv[2:]:
            who, quality = name.split(':'); own = f'{sys.argv[1]}/moving/{who}'; os.makedirs(own, exist_ok=True)
            for n, s in {'ground': None, **frames_of(who)}.items(): scene(own, who, n, s, 40)
            strip(own, sys.argv[1], who, int(quality))
            # The kangaroo's stills were approved before it moved, and bush.py prints them.
            for still in () if who == 'kangaroo' else os.listdir(f'{own}/still'): shutil.copy(f'{own}/still/{still}', sys.argv[1])
    else:
        out, who, only = sys.argv[2], sys.argv[3], sys.argv[4:]; os.makedirs(out, exist_ok=True)
        for n, s in {'ground': None, **frames_of(who)}.items():
            if not only or n in only: scene(out, who, n, s, int(os.environ.get('SPP', 40)))
