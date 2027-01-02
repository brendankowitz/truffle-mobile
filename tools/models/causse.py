"""Six wild visitors of the limestone country of Quercy, for the camera: a jay, a red squirrel, a roe deer, a robin, a little owl and an ocellated lizard.

The birds follow the plan in birds.py. The other three are built here, as skins over simple solids. wild.py has the rules for all.
Usage: causse.py <out dir> <who>-<pose> ... [sheet]   who: jay squirrel deer robin owl lizard, pose: as in wild.py.
"""
import math, sys
import numpy as np
from press import *
import birds, wild
from bush import ear
from wild import eyes
from companions import V, axes, carve, egg, leaf, limb, pick, ripple, surface, turn, unit

GRASS = ('#7d9a45', '#94ae5a', '#a9b565')
def tuft(at, n, wide, high, seed):
    r = np.random.default_rng(seed); out = []
    for i in range(n): x, y = at[0] + r.uniform(-wide, wide), at[1] + r.uniform(-wide, wide); d = r.uniform(-.04, .04); z = r.uniform(.6, 1) * high; out.append(tube([(x, y, 0), (x + d * .4, y, z * .6), (x + d, y, z)], .0066, GRASS[i % 3], tip=.3))
    return out

# ---------------------------------------------------------------- the birds
def strong(b, H, R):
    tip = b + H[0] * .078 - H[2] * .010; return [tube([tuple(b - H[0] * .02 + H[2] * .003), tuple(b + H[0] * .036 + H[2] * .003), tuple(tip)], .0205, '#2f2d31', tip=.28)], tip
def fine(b, H, R):
    tip = b + H[0] * .062 - H[2] * .004; return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .024 + H[2] * .002), tuple(tip)], .0115, '#3a3230', tip=.25)], tip
def small(b, H, R):
    tip = b + H[0] * .020 - H[2] * .044; return [ball(.0155, tuple(b + H[2] * .002), '#c9bb6a', (1, .9, 1)), tube([tuple(b + H[2] * .004), tuple(b + H[0] * .019 - H[2] * .010), tuple(tip)], .0140, '#d3c56e', tip=.3)], tip

def cache(at, side):
    """Where the jay hides them: a tuft, and a leaf to put over it."""
    return tuft(at, 20, .075, .085, 7) + [ball(.044, tuple(V(at[0], at[1], .016) + side * .10), '#b5733a', (1.35, .8, .22), rough=.18, size=.5, seed=4)]
def acorn(tip, H, R, camera, alone=False):
    """It pushes an acorn down between the blades. A leaf to put over it lies ready."""
    c = tip + H[0] * .012; way = unit(H[0] - V(0, 0, .5)); side = unit(np.cross(V(0, 0, 1), camera))
    return [tube([tuple(c - way * .010), tuple(c + way * .022), tuple(c + way * .046)], .0225, '#b98a45', tip=.45), ball(.0255, tuple(c - way * .014), '#7d6242', (1, 1, .85), rough=.06, size=.4)] + ([] if alone else cache(V(c[0] + .02, c[1], 0), side))
def song(tip, H, R, camera):
    """The bill is open: the lower half of it hangs down from the corner."""
    b = tip - H[0] * .062; return [tube([tuple(b - H[0] * .012 - H[2] * .010), tuple(b + H[0] * .016 - H[2] * .024), tuple(b + H[0] * .036 - H[2] * .040)], .0095, '#3a3230', tip=.3), ball(.0125, tuple(b + H[0] * .006 - H[2] * .010), '#e39a4a', (1.1, .8, 1))]

def jay(c):
    front = (c['bz'] < .15 + c['soft'] + .4 * np.clip(c['bx'], 0, 1)) & ~c['wing']; w = c['wing']; low = c['bz'] < .34; x = c['bx']; blue = w & (x < .34) & (x > -.16) & low
    return ((~w, '#b98775'), (~w & (c['strokes'] > .60), '#ab7a69'), (front, '#c99c88'), ((c['bx'] < -.62) & ~w, '#f4eee2'), (w, '#a97c6d'), (w & (x < -.16), '#2a2a31'), (blue, '#4d9fd6'), (blue & (np.sin(x * 62) > .25), '#1f4f86'), (w & (x < -.22) & (x > -.60) & (c['bz'] < .20), '#f6f1e6'),
        (c['neck'], '#bb8b7a'), ((c['neck'] | c['head']) & (c['fore'] > .012) & (c['u'] < -.30), '#f4eee2'), (c['head'], '#bf917f'), (c['head'] & (c['u'] > .46 + c['soft']) & (c['f'] > -.55), '#ece2d6'), (c['head'] & (c['u'] > .46 + c['soft']) & (c['f'] > -.55) & (c['strokes'] > .25), '#3d3638'), (c['head'] & (np.abs(c['u'] + .40 + .10 * c['f']) < .21) & (c['w'] > .24) & (c['f'] > .02) & (c['f'] < .95), '#26242a'))
def robin(c):
    w = c['wing']; face = c['head'] & (c['f'] > .16 + .55 * np.clip(c['u'], 0, 1) - .25 * np.clip(-c['u'], 0, 1)) & (c['u'] < .52); bib = ~w & ((c['neck'] & (c['fore'] > -.005)) | ~c['neck'] & ~c['head'] & (c['bx'] > .30 + c['soft']) & (c['bz'] < .62)); belly = ~w & ~c['neck'] & ~c['head'] & (c['bz'] < .18 + c['soft'] + .4 * np.clip(c['bx'], 0, 1))
    return ((~w, '#8d7b59'), (~w & (c['strokes'] > .60), '#7f6e50'), (belly, '#f3ecdd'), (belly & (c['bz'] > -.10) & (c['bx'] < .30), '#cbb68f'), (~w & ~c['neck'] & ~c['head'] & (c['bx'] > .14) & (c['bz'] < .55), '#a9b0ac'), (belly & (c['bz'] < -.25), '#f3ecdd'), (w, '#85724f'), (w & (c['strokes'] > .5), '#6f5e41'), (w & (c['bx'] < -.55), '#65553c'),
        (c['neck'], '#8d7b59'), (c['head'], '#8d7b59'), ((c['head'] | c['neck']) & (np.hypot((c['f'] - .30) / .62, (c['u'] + .15) / .78) < 1 + c['soft']) & (c['w'] > .45), '#a9b0ac'), (bib, '#df7429'), (face, '#df7429'), ((bib | face) & (c['strokes'] > .66), '#cf6520'))
def owl(c):
    w, h = c['wing'], c['head']; front = ~w & ~h & (c['bz'] < .52 + c['soft']) & (c['bx'] > -.75); spots = ripple(c['p'], .036, 9); face = h & (c['f'] > .40) & (c['u'] < .50); brow = h & (c['f'] > .36) & (np.abs(c['u'] - .50 + .10 * c['w']) < .10) & (c['w'] > .08)
    return ((~w, '#80624a'), (~w & (spots > .72), '#e9dcc4'), (front, '#ecdfc8'), (front & (c['strokes'] > .18), '#8a6a50'), (w, '#7a5c45'), (w & (spots > .62), '#efe4cf'), (w & (c['bx'] < -.70) & (np.sin(c['bx'] * 22) > .5), '#cdb798'), (c['neck'], '#8a6b52'), (c['neck'] & (c['fore'] > .055), '#ecdfc8'), (h, '#80624a'), (h & (spots > .55), '#e9dcc4'), (face, '#cdb99d'), (face & (c['u'] < -.30), '#f1e8d6'), (brow, '#f6efe0'), (c['thigh'], '#ecdfc8'))

birds.KINDS |= {
    'jay': dict(lid='#8a7a78', body=(.180, .122, .124), head=.082, neck=(.080, .142), thick=(.94, .98), long=1.10, pitch=.42, leg=.120, coat='#b98775', paint=jay, bill=strong, eyes=.0205, iris='#a9c3d8', eye=(.56, .76, .10), tail=(.265, .034, '#26252b', '#34333b'), fan=.055, lift=.02, shank=.0115, feet='#a08472', toes=.075, walks=True, does=acorn, wing=1.22, own=dict(pitch=-.22, neck=(.160, -.010), nod=-.62, look=-.10, tilt=.06, step=.05), away=dict(look=-.30), face=dict(look=.10, tilt=.12), up=dict(look=.0, tall=.034)),
    'robin': dict(lid='#cf6a2a', body=(.140, .124, .126), head=.092, neck=(.060, .110), thick=(1.0, 1.02), long=1.04, pitch=.50, leg=.110, top=.085, coat='#8d7b59', paint=robin, bill=fine, eyes=.0265, eye=(.60, .76, .14), tail=(.190, .028, '#6f5e41', '#7d6a49'), fan=.05, lift=.06, shank=.0078, feet='#8a6048', toes=.052, does=song, wing=1.12, face=dict(look=.34, tilt=.14), up=dict(look=.30, tall=.032, pitch=.62), away=dict(look=-.55)),
    'owl': dict(lid='#b39c80', body=(.158, .150, .150), head=.142, neck=(.040, .108), thick=(1.0, .92), long=.92, pitch=.98, leg=.045, top=.20, coat='#80624a', paint=owl, bill=small, eyes=.0400, pupil=.66, iris='#f0cf45', eye=(.80, .46, .12), tail=(.120, .036, '#70543f', '#8f7359'), fan=.05, shank=.0190, feet='#dccbaa', toes=.052, wing=1.12, face=dict(look=-.18, tilt=.14, nod=.0), away=dict(look=-.75), up=dict(tall=.050, look=-.30, tilt=0, nod=.05, pitch=1.15)),
}
def starer(pose, camera):
    """The owl. When it stares it turns its face to us. With its back to us that is about three quarters of the way round, so that one sees it look over its shoulder."""
    k = birds.KINDS['owl']; far = math.atan2(camera[1], camera[0]); k = k | {'own': dict(look=far if abs(far) < 1.6 else math.copysign(min(abs(far), 2.08), far), nod=.10, tilt=0)}
    return birds.bird(k, pose, camera)

def singer(pose, camera):
    """The robin. It sings to one side, so that its open bill is seen from in front and from behind."""
    k = birds.KINDS['robin']; return birds.bird(k | {'own': dict(look=.62 if camera[0] > 0 else -.95, nod=.30, pitch=.54, tall=.014)}, pose, camera)

# ---------------------------------------------------------------- the squirrel
def squirrel(pose, camera):
    """It sits up on the branch, with its tail over its back. In its paws there is a nut, when nobody disturbs it."""
    s = dict(face=dict(pitch=.92, neck=(.062, .112), look=.05, nod=-.04, tilt=.12), away=dict(pitch=.80, neck=(.075, .105), look=-.80, nod=-.02, tilt=0), own=dict(pitch=.86, neck=(.078, .096), look=-.05 if camera[0] > 0 else -.55, nod=-.22, tilt=.06), up=dict(pitch=1.22, neck=(.040, .145), look=.0, nod=.06, tilt=0)); s = s[pose] if isinstance(pose, str) else pose
    # For moving.py a dict of numbers: paws is how high it holds them, reach how far down and ahead they go instead, nut whether there is one, whip how far the end of the tail flies forward.
    paws, reach, whip = s.get('paws', float(pose == 'own')), s.get('reach', 0), s.get('whip', 0); puff = 1 + s.get('puff', 0); top = .092; B = turn(np.eye(3), y=s['pitch']); hips = V(-.045, 0, top + .108); chest = hips + B[0] * .165; skull = chest + V(s['neck'][0], 0, s['neck'][1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .078; nose = skull + H[0] * .104 - H[2] * .030
    solids = [egg(hips, (.125, .112 * puff, .115 * puff), B, k=.05), egg(hips + B[0] * .085, (.110, .092, .095), B, k=.07), egg(chest, (.075, .074, .078), B, k=.06), limb(chest, skull - H[0] * .015, .064, .056, k=.05, tag=3), egg(skull, (R * 1.10, R * .92, R * .96), H, k=.035, tag=1), limb(skull + H[0] * .030 - H[2] * .012, nose, .052, .026, k=.04, tag=1)]
    hold = chest + V(.074, 0, -.082) * (1 - paws) + V(.098, 0, -.030) * paws + V(.050, 0, -.030) * reach
    for y in (-1, 1):
        knee = hips + V(.055, y * .088, .012); heel = V(-.050, y * .078, top + .022); toe = V(.085, y * .070, top + .016); solids += [egg(knee - V(.030, 0, .020), (.088, .050, .082), k=.03, tag=4), limb(heel, toe, .023, .017, k=.02, tag=6)]
        shoulder = chest + V(.010, y * .058, -.005); elbow = shoulder + V(.030, y * .022, -.062); paw = hold + V(0, y * .026, 0); solids += [limb(shoulder, elbow, .034, .023, k=.025, tag=7), limb(elbow, paw, .021, .015, k=.018, tag=7)]
    def paint(p, tags):
        h = (p - skull) @ H.T / R; q = (p - hips) @ B.T; hair = ripple(q * V(.35, 1, 1), .022, 3); soft = ripple(p, .06) * .010; under = ((tags == 0) | (tags == 3)) & (q[:, 2] < -.045 + soft) & (np.abs(q[:, 1]) < .058 + soft) & (q[:, 0] > -.02); head = tags == 1
        return pick(len(p), '#b9592b', (hair > .55, '#a34a22'), (under, '#f6ecda'), (head, '#b9592b'), (head & (h[:, 2] > .45), '#a34a22'), (head & (h[:, 2] < -.42) & (h[:, 0] > .1), '#f6ecda'), ((tags == 6) | (tags == 7) & (np.linalg.norm(p - hold, axis=1) < .062), '#d0773c'))
    out = [carve(solids, paint, fine=.0038)] + eyes(solids, skull, H, R, (.50, .82, .22), .0235, camera, k=.035, shut='#b9592b' if s.get('shut') else None); out.append(ball(.0125, tuple(nose + H[0] * .022 + H[2] * .006), '#4a2f2a', (.8, 1.1, .8)))
    for y in (-1, 1):
        root = skull + H[2] * R * .70 + H[1] * y * R * .50 - H[0] * R * .25; up = unit(H[2] + H[1] * y * .24 - H[0] * .08); out += ear(root, up, unit(H[0] + H[1] * y * .4), .092, .027, '#a04a24', '#e2b592', .60)
        e = root + up * .070; out.append(tube([tuple(e), tuple(e + up * .036), tuple(e + up * .074 - H[0] * .010)], .0165, '#7e3a1f', tip=.12))
        w = hold + V(.004, y * .024, 0)
        for j in (-1, 0, 1): out.append(tube([tuple(w), tuple(w + V(.014, y * -.004, j * .010)), tuple(w + V(.022, y * -.012, j * .010 - .008))], .0062, '#8f4a2a', tip=.5))
        for j in (-1, 0, 1): t = V(.082, y * .070, top + .014); out.append(tube([tuple(t), tuple(t + V(.020, j * .012, .004)), tuple(t + V(.036, j * .014, -.008))], .0080, '#a85c32', tip=.45))
    squirrel.tip = hold + V(.016, 0, .012)
    if s.get('nut', pose == 'own'): c = squirrel.tip; out += [ball(.036, tuple(c), '#b07a42', (1, 1, 1.12)), ball(.022, tuple(c + V(0, 0, .026)), '#d9b98a', (1, 1, .5))]
    # The tail: up behind the back, close to it, and away again at its end. It is as broad as the body.
    path = [V(-.130, 0, top + .036), V(-.215, 0, top + .060), V(-.285, 0, top + .130), V(-.288, 0, top + .225), V(-.245, 0, top + .315), V(-.250, 0, top + .400), V(-.320, 0, top + .455), V(-.405, 0, top + .440)]; path = [q + V(whip * (.030, .070, .120, .165)[i - 4], 0, -abs(whip) * (0, .006, .020, .050)[i - 4]) if i > 3 else q for i, q in enumerate(path)]; thick = (.034, .066, .094, .104, .098, .088, .068, .020)
    plume = [limb(a, b, ra, rb, flat=(V(0, 1, 0), .74), k=.06) for a, b, ra, rb in zip(path, path[1:], thick, thick[1:])]; line = np.array(path)
    def fur(p, tags):
        d = np.linalg.norm(p[:, None] - line[None], axis=2).min(1); hair = ripple(p * V(1, 1, .28), .030, 6); return pick(len(p), '#c4672f', (d < .050, '#a84e24'), (hair > .55, '#a84e24'), (hair < -.80, '#d98446'))
    out.append(carve(plume, fur, fine=.0046, tuft=lambda p: .006 * ripple(p * V(1, 1, .4), .040, 8))); return out, top

# ---------------------------------------------------------------- the deer
def deer(pose, camera):
    """A doe, as a buck has no antlers for a part of the year. When she listens, one forefoot is off the ground."""
    s = dict(face=dict(neck=(.130, .225), look=-.12, nod=-.10, tilt=.06), away=dict(neck=(.140, .215), look=-.35, nod=-.08, tilt=0), own=dict(neck=(.115, .240), look=.12, nod=-.02, tilt=0), up=dict(neck=(.085, .262), look=-.10, nod=.04, tilt=0)); s = s[pose] if isinstance(pose, str) else pose
    # For moving.py a dict of numbers: raised is how far the near forefoot is off the ground, air how far all four legs are drawn up in a leap.
    raised, air, puff = s.get('raised', float(pose == 'own')), s.get('air', 0), 1 + s.get('puff', 0); B = turn(np.eye(3), y=-.05); mid = V(-.06, 0, .455); chest = mid + V(.165, 0, .005); skull = chest + V(s['neck'][0], 0, s['neck'][1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .064; nose = skull + H[0] * .140 - H[2] * .052
    solids = [egg(mid, (.215, .100 * puff, .118 * puff), B, k=.05), egg(mid - V(.150, 0, -.018), (.120, .098, .118), k=.07), egg(chest, (.120, .092, .120), k=.07), limb(chest + V(.045, 0, .030), skull - H[0] * .030 - H[2] * .012, .078, .046, k=.06, tag=3), egg(skull, (R * 1.20, R * .92, R * .98), H, k=.03, tag=1), limb(skull + H[0] * .030 - H[2] * .010, nose, .048, .029, k=.04, tag=1)]
    feet = []
    for y in (-1, 1):
        # Behind: the thigh, the hock that points back, and the thin shank.
        hip = mid + V(-.170, y * .052, -.020); step = .030 * y; knee = hip + V(.045, y * .014, -.120); hock = V(-.285 + step, y * .066, .210) + V(-.030, 0, .050) * air; foot = V(-.245 + step, y * .066, .024) + V(-.050, 0, .085) * air; solids += [limb(hip, knee, .092, .058, k=.05, tag=4), limb(knee, hock, .050, .023, k=.03, tag=4), limb(hock, foot, .019, .0135, k=.015, tag=6)]; feet.append((foot, unit(V(1, 0, -.9 * air))))
        shoulder = chest + V(.015, y * .056, -.040)
        t = max(raised * (y == -1), air); knee = V(.128 - step, y * .062, .215) * (1 - t) + V(.200, y * .064, .285) * t; foot = V(.128 - step * 1.4, y * .062, .024); foot = foot * (1 - t) + V(.120, y * .064, .165) * t; ahead = V(.055, 0, .030) * y * air; knee, foot = knee + ahead * .5, foot + ahead; solids += [limb(shoulder, knee, .054, .022, k=.04, tag=5), limb(knee, foot, .0185, .0135, k=.015, tag=6)]; feet.append((foot, unit(V(1 - 1.35 * t, 0, -t))))
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; q = p - mid; hair = ripple(q * V(.35, 1, 1), .034, 3); soft = ripple(p, .06) * .012; head = tags == 1; trunk = tags == 0
        return pick(len(p), '#ad7446', (hair > .55, '#9a643a'), (trunk & (q[:, 2] < -.088 + soft * .5), '#ba8353'), ((q[:, 0] < -.200) & (np.hypot(q[:, 1] / .064, (q[:, 2] - .012) / .076) < 1 + soft * 9), '#f8f1e2'), ((tags == 6), '#8f6140'), (head, '#a06b43'), (head & (u > .30) & (f < .9), '#8a5936'), (head & (f > 1.95), '#5d463a'), (head & (u + .16 + .30 * np.clip(f - .47, 0, 9) < -.24 + soft * 4) & (f > .55), '#c39a74'))
    out = [carve(solids, paint, fine=.0048)] + eyes(solids, skull, H, R, (.42, .86, .24), .0215, camera, k=.03, shut='#a06b43' if s.get('shut') else None); n = nose + H[0] * .024; out += [ball(.0215, tuple(n + H[2] * .004), '#231d1c', (.70, 1.05, .80), rot=(0, 0, s['look']))]
    for y in (-1, 1): root = skull + H[2] * R * .58 + H[1] * y * R * .62 - H[0] * R * .55; out += ear(root, unit(H[2] + H[1] * y * .62 - H[0] * .20), unit(H[0] + H[1] * y * .40), .148, .038, '#8a5936', '#eadbc6', .74)
    for (foot, way) in feet:
        across = V(0, 1, 0); up = unit(np.cross(way, across)) * -1; up = up if up[2] >= 0 else -up; out += [tube([tuple(foot + across * j), tuple(foot + across * j * 1.1 + way * .016 - up * .008), tuple(foot + across * j * .9 + way * .034 - up * .018)], .0140, '#2b2422', tip=.5) for j in (-.008, .008)]
    return out, 0

# ---------------------------------------------------------------- the lizard
def lizard(pose, camera):
    """On a flat pale stone in the sun: up on its forelegs, or down on its belly when nobody disturbs it. The tail is longer than all the rest, and whole."""
    s = dict(face=dict(rise=.30, look=.10, nod=.12, tilt=.06), away=dict(rise=.24, look=-.45, nod=.10, tilt=0), own=dict(rise=.02, look=-.20, nod=.05, tilt=.0), up=dict(rise=.52, look=-.05, nod=.02, tilt=0)); moved = not isinstance(pose, str); s = pose if moved else s[pose]
    # For moving.py a dict of numbers: tongue is how far that is out, sway how the end of the tail bends, feet where each of the four stands and which way it points.
    sway, puff, toe_at = s.get('sway', 0), 1 + s.get('puff', 0), lambda name, at, way: s['feet'][name](at, way) if 'feet' in s else (at, way)
    top = .085; low = .056; hips = V(-.110, .0, top + low); B = turn(np.eye(3), y=s['rise'] * .8); chest = hips + B[0] * .255; skull = chest + unit(V(1, 0, s['rise'] * 1.1)) * .172 + V(0, 0, .012); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .058; nose = skull + H[0] * .118 - H[2] * .018
    flat = lambda a, b, ra, rb, t=.82: limb(a, b, ra, rb, flat=(B[2], t), k=.05); bend = (hips + chest) / 2 + V(0, .018, 0)
    solids = [flat(hips, bend, .066 * puff, .084 * puff), flat(bend, chest, .084 * puff, .070 * puff), limb(chest, skull - H[0] * .010, .064, .054, k=.045, tag=3), egg(skull, (R * 1.12, R * .92, R * .78), H, k=.03, tag=1), limb(skull + H[0] * .020 - H[2] * .004, nose, .046, .024, k=.035, tag=1)]
    # Seen from in front too, the tail comes out to the left and curls round towards us on the stone: stretched out it hung over the edge of the land.
    side = unit(np.cross(V(0, 0, 1), camera)); side = side if side[0] < 0 else -side; us = unit(V(camera[0], camera[1], 0)); a = hips - V(.050, 0, 0); on = lambda l, c, z: V(hips[0], 0, 0) + side * l + us * c + V(0, 0, z)
    tail = [a, on(.120, -.010, top + .034), on(.180, .030, top + .020), on(.205, .100, top + .004), on(.175, .170, top + .010), on(.100, .212, top + .008 + .004 * sway), on(.010 + .006 * sway, .228 + .010 * sway, top + .004 + .010 * sway), on(-.085 + .020 * sway, .222 + .026 * sway, top - .001 + .022 * sway), on(-.165 + .050 * sway, .198 + .055 * sway, top - .004 + .036 * sway)]; thick = (.054, .043, .035, .028, .022, .017, .013, .009, .003); solids += [limb(p, q, ra, rb, k=.03, tag=5) for p, q, ra, rb in zip(tail, tail[1:], thick, thick[1:])]
    toes = []
    for y in (-1, 1):
        hip = hips + V(.004, y * .044, -.006); knee = hip + V(.060, y * .074, .014); foot, way = toe_at((1, y), V(hip[0] - .020, y * .150, top + .010), .35 * y); solids += [limb(hip, knee, .034, .025, k=.025, tag=6), limb(knee, foot, .023, .014, k=.02, tag=6)]; toes.append((foot, way, .064))
        shoulder = chest + V(-.030, y * .044, -.014); elbow = shoulder + V(-.050, y * .060, .002 - s['rise'] * .06); foot, way = toe_at((0, y), V(hips[0] + .265, y * .128, top + .010) if moved else V(shoulder[0] + .040, y * .128, top + .010), .25 * y); solids += [limb(shoulder, elbow, .029, .022, k=.025, tag=7), limb(elbow, foot, .021, .013, k=.02, tag=7)]; toes.append((foot, way, .050))
    def paint(p, tags):
        q = (p - hips) @ B.T; h = (p - skull) @ H.T / R; body = (tags == 0) | (tags == 3); net = np.abs(ripple(p, .034, 5)) < .20; flank = np.abs(q[:, 2] + .004); spot = body & (np.hypot((q[:, 0] + .100) % .062 - .031, q[:, 2] - .012) < .0200) & (np.abs(q[:, 1]) > .040) & (q[:, 0] > -.02) & (q[:, 0] < .270); ring = body & (np.hypot((q[:, 0] + .100) % .062 - .031, q[:, 2] - .012) < .0265) & (np.abs(q[:, 1]) > .040) & (q[:, 0] > -.02) & (q[:, 0] < .270)
        return pick(len(p), '#8cab3f', (body & net, '#3f4a2c'), (body & (q[:, 2] < -.034), '#d5d893'), (ring, '#2c3a2c'), (spot, '#4a92d8'), (tags == 5, '#8c9150'), ((tags == 5) & net, '#585c38'), ((tags == 6) | (tags == 7), '#93b347'), (((tags == 6) | (tags == 7)) & net, '#6d8a38'), (tags == 1, '#98b04a'), ((tags == 1) & (h[:, 2] < -.18), '#c6cf7c'), ((tags == 1) & (np.abs(h[:, 2] + .20) < .035) & (h[:, 0] > .15), '#4d5630'))
    out = [carve(solids, paint, fine=.0040)] + eyes(solids, skull, H, R, (.46, .84, .34), .0150, camera, '#c79a3f', k=.03, shut='#aabf62' if s.get('shut') else None)
    if s.get('tongue'): b = nose + H[0] * .020 - H[2] * .008; l = .060 * s['tongue']; out += [tube([tuple(b), tuple(b + H[0] * l * .6), tuple(b + H[0] * l + H[1] * y * .010 + H[2] * .004)], .0052, '#7a3f55', tip=.4) for y in (-1, 1)]
    for y in (-1, 1): out.append(ball(.0042, tuple(nose + H[0] * .020 + H[1] * y * .012 + H[2] * .008), '#3a4022'))
    for foot, turned, long in toes:
        for j in range(5): b = turned + (j - 2) * .40; w = V(math.cos(b), math.sin(b), 0); l = long * (.62, .85, 1, .95, .7)[j]; out.append(tube([tuple(foot), tuple(foot + w * l * .55 + V(0, 0, .006)), tuple(foot + w * l - V(0, 0, .004))], .0068, '#8aa644', tip=.35))
    if not moved: out += stone(.060)
    return [group(out, tuple(-side * .030))], top

def stone(x, y=0, wide=.90, deep=1.02):
    """Worn flat, with the grass round it."""
    return [ball(.30, (x, y, .0357), '#ddd3bf', (wide, deep, .155), rough=.035, size=.7, seed=5)] + tuft(V(x + .20, y - .22, 0), 9, .05, .080, 3) + tuft(V(x - .18, y + .26, 0), 9, .07, .080, 6)

wild.WHO |= {'jay': (birds.one('jay'), 256, birds.turns(**{'away-doing': -.95})), 'robin': (singer, 300, birds.turns()), 'owl': (starer, 268, birds.turns()), 'squirrel': (squirrel, 268, birds.turns(**{'away-doing': -.70})), 'deer': (deer, 200, birds.turns(**{'away-doing': -.80})), 'lizard': (lizard, 216, birds.turns(**{'away': -.80, 'away-doing': -.62}))}
wild.GROUND |= {'jay', 'deer', 'lizard'}; wild.SEAT |= {'robin': wild.twig, 'squirrel': wild.twig, 'owl': birds.post}

if __name__ == '__main__':
    for a in sys.argv[2:]: wild.together(sys.argv[1]) if a == 'sheet' else wild.picture(sys.argv[1], *a.split('-', 1))
