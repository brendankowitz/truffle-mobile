"""The wild visitors, large, as the camera sees them: a fantail and a weka.

They are built like the companions: a skin blended from simple solids, painted by where a point lies on the animal. Feathers of the tail are single leaves.
Usage: wild.py <out dir> <who>-<pose> ... [sheet]   who: fantail weka, pose: face face-doing away away-doing wary (it has seen us, and will be gone). sheet puts all that is in <out dir> on one picture, wild.png, to look at.
"""
import math, os, sys
import numpy as np
from press import *
from mathutils import Matrix
from companions import V, axes, carve, egg, leaf, limb, pick, ripple, seen_from, surface, turn, unit

SIZE, FOOT, LARGE = 240, 211, 520   # the picture as it is built, how far down in it the ground is (88 %), and its width in pixels when it is done
STANCE = {'face': 'face', 'face-doing': 'own', 'away': 'away', 'away-doing': 'own', 'wary': 'up'}   # the five pictures of a kind, and how it holds itself in each
HIGH = 9                # from how far above we look, in degrees
EYE, SHINE = '#1b1412', '#fffaf0'

def feather(root, along, across, length, wide, colour, edge=None, tip=.72):
    """One long feather, lying in the plane of along and across. edge is the colour of its outer half, away from the middle of the tail."""
    side = 1 if wide > 0 else -1; wide = abs(wide); normal = unit(np.cross(along, across)); out = []
    half = lambda t: wide * (.34 + .66 * min(1, t / tip)) * (1 if t < .88 else math.sqrt(max(0, 1 - ((t - .88) / .12) ** 2)))
    rail = [(t * length, half(t)) for t in (0, .3, .6, .72, .82, .88, .91, .94, .965, .985, .996, 1)]
    # The last is a thin dark border, so that white feathers side by side stay single feathers.
    for part, c in (((-1, 0), colour), ((0, .93), edge or colour), ((.93, 1), '#4a4040')):
        pts = [(x, w * part[1] * side) for x, w in rail] + [(x, w * part[0] * side) for x, w in rail[::-1]]
        o = prism(pts, .003, (0, 0, 0), c); o.matrix_basis = Matrix.Translation(root) @ Matrix(np.stack([along, across, normal], 1).tolist()).to_4x4(); out.append(o)
    return out

def eyes(solids, skull, H, R, at, r, camera, iris=None, k=.03, pupil=.84, shut=None, back=-.55):
    """shut is the colour of the lids while it blinks. back is how far it may turn away before no eye is drawn: further for one with a pale ring, which must never be seen empty."""
    out = []
    if H[0] @ camera < back: return out   # it has turned its back: no part of an eye, so that one glance is enough
    seen = {y: surface(solids, skull, unit(H[0] * at[0] + H[1] * at[1] * y + H[2] * at[2]), k) for y in (-1, 1)}; near = max((-1, 1), key=lambda y: seen[y][1] @ camera)
    for y in (-1, 1):
        spot, n = seen[y]
        if n @ camera < (.12 if y == near else .30): continue   # at the edge of the head, where it would stand out as a bump, and the far one sooner
        c = spot - n * r * (.60 if iris else .42)
        if shut:
            ahead = unit(H[0] - n * (H[0] @ n)); down = unit(np.cross(n, ahead)); down = down if down @ H[2] < 0 else -down; line = [c + unit(n + ahead * a * .85 + down * (.42 - .30 * a * a)) * r * 1.02 for a in np.linspace(-1, 1, 7)]
            out += [ball(r, c, shut), tube([tuple(q) for q in line], r * .16, EYE)]; continue
        if iris: out += [ball(r * 1.0, c, iris), ball(r * pupil, c + n * r * (.27 + (.84 - pupil) * .95), EYE)]
        else: out.append(ball(r, c, EYE))
        up = unit(n + camera * .9 + V(0, 0, .55)); out.append(ball(r * .27, c + (n * r * .27 if iris else 0) + up * r * (.76 if iris else .90), SHINE))
    return out

def foot(at, ahead, r, colour, long=.10, grip=False):
    """Three toes in front and one behind."""
    a = math.atan2(ahead[1], ahead[0]); out = []
    for d, l in ((-.55, .9), (0, 1), (.55, .9), (math.pi, .55)):
        w = V(math.cos(a + d), math.sin(a + d), 0); l *= long; down = -.030 if grip else .002
        out.append(tube([tuple(at + V(0, 0, r)), tuple(at + w * l * .55 + V(0, 0, r * 1.2)), tuple(at + w * l + V(0, 0, down + r * .4))], r, colour, tip=.55))
    return out

# ---------------------------------------------------------------- the fantail
def fantail(pose, camera):
    """pose is the name of a stance, or a dict of its numbers with what lies between them, for moving.py. There yaw turns the bird over its feet, which stay where they are."""
    s = pose if isinstance(pose, dict) else dict(face=dict(pitch=.30, look=-.42, nod=-.02, tilt=.16, spread=.20, lift=.80), away=dict(pitch=.22, look=-.05, nod=.04, tilt=.04, spread=.24, lift=.70), own=dict(pitch=.06, look=-.22, nod=.04, tilt=.20, spread=1.25, lift=1.22),
        up=dict(pitch=.52, look=-.44, nod=.10, tilt=.04, spread=.16, lift=1.62, tall=.034))[pose]   # alarmed: on straight legs, with a long neck and its tail straight up
    B = turn(np.eye(3), y=s['pitch']); tall = s.get('tall', 0); puff = 1 + s.get('puff', 0); mid = V(0, 0, .272 + tall); R = .108
    chest = mid + B[0] * .075 + B[2] * .02; skull = mid + B[0] * .150 + V(.012, 0, .098 + tall * .8); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt'])
    solids = [egg(mid, (.170, .128 * puff, .126 * puff), B, k=.05), egg(chest - V(0, 0, .012), (.112, .118 * puff, .112 * puff), B, k=.05), egg(skull, (R * 1.04, R * .98, R * .96), H, k=.055, tag=1), limb(mid - B[0] * .10, mid - B[0] * .20 + B[2] * .02, .075, .040, k=.05)]
    drop = s.get('drop', .05 if pose == 'own' else 0); feet = turn(np.eye(3), z=-s.get('yaw', 0))
    for y in (-1, 1):
        a, b = mid + B[0] * .075 + V(0, y * .106, .030), mid - B[0] * (.255 - drop) + V(0, y * (.088 + drop * 1.2), -.045 - drop); solids.append(limb(a, b, .070, .020, flat=(V(.16, y, .25), .42), k=.012, tag=2))
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; b = (p - mid) @ B.T; soft = ripple(p, .05) * .010; head = tags == 1
        neck = (p - skull) @ unit(V(.30, 0, -1)) / R; front = b[:, 0] > .015
        belly = (b[:, 2] < .012 + soft + .20 * np.clip(b[:, 0], 0, 1)) & (tags != 2)
        return pick(len(p), '#6d5140', (belly, '#dfa662'), (head | (np.linalg.norm(p - skull, axis=1) < R * 1.22 + soft) & (tags != 2), '#4b403b'),
            ((neck > .30) & (neck < .86 + soft * 4) & (f > -.05) & (w < 1.05) & (tags != 2) & (u < -.18), '#f6efe0'), ((neck >= .84 + soft * 4) & (neck < 1.16 + soft * 6) & front & (tags != 2), '#2b2422'),
            (head & (np.abs(u - .47 - .16 * f + 1.5 * (w - .60) ** 2) < .066) & (f > .22) & (w > .26), '#f6efe0'),
            (tags == 2, '#4a372c'), ((tags == 2) & (np.abs(b[:, 0] + .03 + .5 * (b[:, 2] + .03)) < .008), '#e9dcc4'), ((tags == 2) & (np.abs(b[:, 0] + .085 + .5 * (b[:, 2] + .03)) < .007), '#e9dcc4'))
    out = [carve(solids, paint, fine=.0042)]; out += eyes(solids, skull, H, R, (.66, .66, .16), .0275, camera, shut='#5d504a' if s.get('shut') else None)
    beak = surface(solids, skull, unit(H[0] - H[2] * .10))[0]
    out += [tube([tuple(beak - H[0] * .02), tuple(beak + H[0] * .024), tuple(beak + H[0] * .062 - H[2] * .008)], .0205, '#1f1816', tip=.20), ball(.0050, tuple(beak + H[0] * .026 + H[2] * .0165 - H[1] * .004), '#b9aca0', (1.7, .7, .6), rot=(0, 0, s['look']))]
    for y in (-1, 1): out += [tube([tuple(beak - H[0] * .004 + H[1] * y * .012), tuple(beak + H[0] * .012 + H[1] * y * .030 - H[2] * .004)], .0016, EYE)]   # the bristles that help it to catch flies
    # The tail: the two feathers in the middle are dark, and the further out, the whiter.
    along = turn(B, y=-s['lift'])[0] * -1; root = mid - B[0] * .165 + B[2] * .030; n = 6; normal = unit(np.cross(along, V(0, 1, 0)))
    for i in range(n * 2):
        d = i - n + .5; a = d / (n - .5) * s['spread']; w = along * math.cos(a) + V(0, 1, 0) * math.sin(a); x = unit(np.cross(normal, w)); m = abs(d)
        length = .40 - .035 * (m / n) ** 2; colour, edge = ('#2b2321', '#2b2321') if m < 1 else ('#4a4040', '#f6efe0') if m < 3 else ('#f6efe0', '#f6efe0') if m < 5 else ('#e6dccb', '#f6efe0')
        out += feather(root + normal * m * .0070, w, x if np.dot(x, V(0, 1, 0)) > 0 else -x, length, .040 * (1 if d > 0 else -1), colour, edge)
    # The twig it sits on, and its thin black legs.
    top = .085
    for y in (-1, 1): hip = mid + V(-.005, y * .045, -.080); toe = V(.012, y * .050, 0) @ feet + V(0, 0, top); out += [tube([tuple(hip), tuple((hip + toe) / 2 + V(-.018, 0, 0)), tuple(toe)], .0075, '#2b2220')] + foot(toe, V(1, 0, 0) @ feet, .0070, '#2b2220', .050, True)
    return out, top

def twig(turned, leaves=((.31, .15, -.5), (.25, .09, -1.2), (-.24, .062, .7))):
    """Across the picture, whichever way the bird looks. leaves: where each grows, and how it leans."""
    r = V(math.cos(turned), math.sin(turned), 0); q = lambda x, z: tuple(r * x + V(0, 0, z))
    out = [tube([q(-.36, .036), q(-.18, .052), q(0, .058), q(.18, .048), q(.36, .072)], .030, '#8a6a4c', tip=.66), tube([q(.17, .05), q(.26, .10), q(.31, .15)], .013, '#8a6a4c', tip=.6)]
    for x, z, lean in leaves:
        root = V(*q(x, z)); up = unit(r * math.sin(lean) + V(0, 0, math.cos(lean))); side = unit(np.cross(up, V(0, 0, 1)) + r * .3)
        L, _ = leaf([(0, 0), (.040, .05), (.034, .12), (0, .165), (-.034, .12), (-.040, .05)], root, unit(np.cross(up, unit(np.cross(r, up)))), up, .005); out.append(carve([L], lambda p, t: pick(len(p), '#84a24c'), fine=.004))
    return out

# ---------------------------------------------------------------- the weka
def weka(pose, camera):
    s = dict(face=dict(pitch=.20, neck=(.110, .225), look=.46, nod=.04, tilt=.10, step=.05), away=dict(pitch=.05, neck=(.215, .130), look=-.12, nod=-.05, tilt=0, step=.105), own=dict(pitch=-.20, neck=(.225, -.075), look=-.16, nod=-.62, tilt=.10, step=.06),
        up=dict(pitch=.26, neck=(.080, .275), look=-.16, nod=.12, tilt=.05, step=.03)); s = s[pose] if isinstance(pose, str) else pose; puff = 1 + s.get('puff', 0)   # or a dict of numbers between them, as for birds.bird
    B = turn(np.eye(3), y=s['pitch']); mid = V(0, 0, .345); chest = mid + B[0] * .135 + B[2] * .010; skull = chest + V(s['neck'][0], 0, s['neck'][1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .090
    solids = [egg(mid - B[0] * .02, (.235, .150 * puff, .152 * puff), B, k=.05), egg(chest, (.130, .124 * puff, .128 * puff), B, k=.06), limb(chest + unit(skull - chest) * .05, skull - H[0] * .015, .092, .054, k=.06, tag=3), egg(skull, (R * 1.18, R * .92, R * .95), H, k=.035, tag=1),
              limb(mid - B[0] * .16 + B[2] * .02, mid - B[0] * .30 + B[2] * .015, .085, .030, k=.05)]
    for y in (-1, 1):
        a, b = mid + B[0] * .10 + V(0, y * .125, .018), mid - B[0] * .215 + V(0, y * .098, .010); solids.append(limb(a, b, .078, .026, flat=(V(.05, y, .30), .40), k=.014, tag=2))
        hip = mid + V(-.025 + s['step'] * y * .4, y * .078, -.075); solids.append(limb(hip, hip + V(s['step'] * y * .3, 0, -.085), .066, .034, k=.03, tag=4))
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; b = (p - mid) @ B.T; head = tags == 1; soft = ripple(p, .07) * .016
        axis = unit(skull - chest); t = (p - chest) @ axis; under = B[0] * .3 - B[2]; fore = (p - chest - np.multiply.outer(t, axis)) @ unit(under - axis * (under @ axis))
        # Every feather of the back is black in the middle: short strokes from the head towards the tail.
        streak = ripple((p - mid) @ B.T * V(.30, 1, 1), .034, 3) > .36; back = b[:, 2] > -.035 + soft
        grey = (tags != 2) & (tags != 4) & (b[:, 0] > -.05 + soft) & (np.where(t > .02, fore > .010 + soft, b[:, 2] < -.045 + soft + .42 * np.clip(b[:, 0] + .03, 0, .4)))
        bars = np.sin((b[:, 0] + b[:, 2] * .5) * math.tau / .034) > .2
        return pick(len(p), '#8f5b34', (streak & (back | (tags == 2)), '#3a2820'), ((tags == 2) & (b[:, 0] < -.10), '#7a4a2b'), ((tags == 2) & (b[:, 0] < -.10) & bars, '#33231c'), (~back & (tags != 2) & (b[:, 0] < -.05), '#6a4a37'), (grey, '#99948c'), (grey & (ripple((p - chest) * V(1, 1, .34), .030, 5) > .40), '#8a857d'), (tags == 4, '#6a4a37'),
            (head, '#8a5733'), (head & (u < -.18), '#a8a39a'), (head & (np.abs(u - .50 - .10 * f + .30 * (w - .6) ** 2) < .075) & (f > -.35) & (w > .30), '#beb7aa'), (head & (np.abs(u - .10) < .16) & (w > .35) & (f > -.2), '#6f4227'))
    out = [carve(solids, paint, fine=.0046)]; out += eyes(solids, skull, H, R, (.62, .74, .16), .0265, camera, '#b5562f', k=.035, shut='#7a4c30' if s.get('shut') else None)
    beak = surface(solids, skull, unit(H[0] - H[2] * .12), .035)[0]; tip = beak + H[0] * .098 - H[2] * .020
    out += [tube([tuple(beak - H[0] * .03 + H[2] * .004), tuple(beak + H[0] * .045 + H[2] * .006), tuple(tip)], .0245, '#b08a7c', tip=.30), tube([tuple(beak - H[0] * .02 - H[2] * .014), tuple(beak + H[0] * .04 - H[2] * .017), tuple(tip - H[0] * .010 - H[2] * .004)], .016, '#8d6a60', tip=.35)]
    # A short, loose tail that is never quite still.
    along = turn(B, z=s.get('wag', 0), y=s.get('lift', -.10 if pose != 'away' else .16))[0] * -1; root = mid - B[0] * .215 + B[2] * .030; normal = unit(np.cross(along, V(0, 1, 0)))
    for i in range(7): a = (i - 3) * .15; w = along * math.cos(a) + V(0, 1, 0) * math.sin(a) - V(0, 0, .02 * abs(i - 3)); w = unit(w); out += feather(root + normal * abs(i - 3) * .006, w, unit(np.cross(normal, w)) * -1, .225 - .012 * abs(i - 3), .038, '#5a3a28' if i % 2 else '#3a2820')
    for y in (-1, 1):
        hip = mid + V(-.025 + s['step'] * y * .7, y * .078, -.150); toe, ahead = s['feet'][y] if 'feet' in s else (V(.012 + s['step'] * y * 1.1, y * .074, .012), V(1, y * -.05, 0)); knee = (hip + toe) / 2 + V(-.030, 0, .012); out += [tube([tuple(hip), tuple(knee), tuple(toe)], .0165, '#a3705a', smooth=True)] + foot(toe, ahead, .0115, '#a3705a', .115)
    weka.tip = tip
    if pose == 'own' or not isinstance(pose, str) and s['hold'] > 0:
        # It turns a leaf over with its bill, to see who lives under it.
        across = unit(np.cross(V(0, 0, 1), camera)); up = unit(across * .75 - V(0, 0, .62)); L, _ = leaf([(x * .78, y * .78) for x, y in ((0, -.02), (.055, .02), (.080, .085), (.045, .105), (.048, .165), (0, .225), (-.048, .165), (-.045, .105), (-.080, .085), (-.055, .02))], tip - up * .012, unit(np.cross(up, camera)), up, .005)
        out.append(carve([L], lambda p, t: pick(len(p), '#c9843a', (np.abs((p - tip) @ unit(np.cross(up, camera))) < .0045, '#8a5527')), fine=.004))
    return out, 0

WHO = {   # px of a unit, so that all it does stays inside the picture, and how far each pose is turned: towards us, or away
    'fantail': (fantail, 256, {'face': 1.02, 'face-doing': 1.30, 'away': -1.02, 'away-doing': -.88, 'wary': 1.00}),
    'weka': (weka, 222, {'face': .95, 'face-doing': .92, 'away': -.98, 'away-doing': -1.10, 'wary': .98}),
}
GROUND, SEAT = {'weka'}, {'fantail': twig}   # who walks, and what the others sit on

def picture(out, who, pose):
    make, px, turned = WHO[who]; px = px * .80 if who == 'harrier' and STANCE[pose] == 'own' else px   # its wings need the room
    reset(); stage(SIZE, SIZE, SIZE / 2, FOOT, px=px, elev=math.radians(HIGH), azim=90, scale=3, sun=(-.75, 1.0, 2.0), ground=who in GROUND)
    objects, _ = make(STANCE[pose], seen_from(turned[pose], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -turned[pose])
    if who in SEAT: SEAT[who](who, pose) if who == 'harrier' else SEAT[who](0)
    path = f'{out}/wild-{who}-{pose}.png'
    pull(path, SIZE, SIZE, spp=48, seed=4, line=2, outline=3, pitch=9, hatch=.8, shadow=.42 if who in GROUND else 0)
    if who in GROUND:
        # A long shadow fades out before the edge of the picture.
        im = np.asarray(Image.open(path)).astype(np.float32); a = im[..., 3]; far = np.minimum(np.arange(a.shape[1]), np.arange(a.shape[1])[::-1]) / 70; im[..., 3] = np.where(a > 160, a, a * np.clip(far, 0, 1)[None]); Image.fromarray(im.astype(np.uint8), 'RGBA').save(path)
    im = Image.open(path).convert('RGBA'); left, top, right, bottom = im.getchannel('A').point(lambda v: 255 * (v > 160)).getbbox()   # a shadow may fade out there
    if min(left, top, im.width - right) < 3: print(f'{who}-{pose} runs over the edge: {left} {top} {im.width - right}')
    im.resize((LARGE, LARGE), Image.LANCZOS).save(path)

def together(out):
    who = [w for w in WHO if os.path.exists(f'{out}/wild-{w}-face.png')]; full = Image.new('RGB', (2590, 515 * len(who) + 15), PAPER)
    for y, w in enumerate(who):
        for x, pose in enumerate(STANCE):
            one = Image.open(f'{out}/wild-{w}-{pose}.png').resize((500, 500), Image.LANCZOS); back = Image.new('RGB', one.size, '#dce3c6'); back.paste(one, (0, 0), one); full.paste(back, (15 + x * 515, 15 + y * 515))
    full.save(f'{out}/wild.png')

if __name__ == '__main__':
    for a in sys.argv[2:]: together(sys.argv[1]) if a == 'sheet' else picture(sys.argv[1], *a.split('-', 1))
