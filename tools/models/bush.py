"""Four wild visitors of the karri country, for the camera: a red-capped parrot, a splendid fairy-wren, a western grey kangaroo and a quenda.

The two birds follow the plan in birds.py. The kangaroo and the quenda are built here, as skins over simple solids. wild.py has the rules for all.
Usage: bush.py <out dir> <who>-<pose> ... [sheet]   who: parrot wren kangaroo quenda, pose: as in wild.py.
"""
import math, sys
import numpy as np
from press import *
import birds, wild
from wild import EYE, eyes
from companions import V, axes, carve, egg, limb, pick, ripple, surface, turn, unit

# ---------------------------------------------------------------- the birds
def nutcracker(b, H, R):
    """A long, pale hook, made to reach into the gum nuts of the marri."""
    tip = b + H[0] * .026 - H[2] * .062
    return [ball(.0230, tuple(b + H[0] * .001 - H[2] * .004), '#c3ccd1', (1.0, .86, 1.0)), tube([tuple(b + H[0] * .006 + H[2] * .004), tuple(b + H[0] * .030 - H[2] * .010), tuple(b + H[0] * .034 - H[2] * .036), tuple(tip)], .0185, '#d5dde0', tip=.22), ball(.0125, tuple(b + H[0] * .006 - H[2] * .034), '#9aa6ad')], tip
def needle(b, H, R):
    tip = b + H[0] * .066 - H[2] * .008; return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .030 + H[2] * .002), tuple(tip)], .0135, '#211f24', tip=.20)], tip
def nut(tip, H, R, camera):
    """A gum nut, round with a rim, held in the bill."""
    c = tip + H[0] * .014 - H[2] * .008; return [ball(.034, tuple(c), '#8a6242', (1, 1, 1.12)), cyl(.021, .018, tuple(c + V(0, 0, .026)), '#a87c56', n=16), cyl(.013, .020, tuple(c + V(0, 0, .027)), '#4a3226', n=14)]
def petal(tip, H, R, camera):
    """He carries a petal to her, in the colour that sets off his own."""
    c = tip - H[0] * .004; side = unit(np.cross(V(0, 0, 1), camera)); return [ball(.030, tuple(c + side * .020 + V(0, 0, -.012)), '#d873a8', (1.0, .5, .62), rot=(0, .5, 0)), ball(.022, tuple(c + side * .040 + V(0, 0, -.022)), '#e99cc3', (1.0, .5, .6), rot=(0, .5, 0))]

def parrot(c):
    front = ~c['wing'] & ~c['head'] & (c['bz'] < .30 + c['soft'] + .5 * np.clip(c['bx'], 0, 1)); cheek = (c['head'] | c['neck'] & (c['up'] > .52 + c['soft'])); cap = (c['head'] | c['neck']) & (c['u'] > .16 + .14 * c['f'] + c['soft'] * .5)
    return ((c['strokes'] > .62, '#35854a'), (~c['wing'] & (c['bx'] < -.55) & (c['bz'] > 0), '#d3dc4a'), (front | c['neck'], '#6468a8'), ((front | c['neck']) & (c['strokes'] > .55), '#565a98'), (front & (c['bx'] < -.34 + c['soft']), '#d6452f'), (c['wing'], '#43975a'), (c['wing'] & (c['strokes'] > .60), '#36824b'), (c['wing'] & (c['bx'] < -.40) & (c['bz'] < .15), '#3a5fa8'),
        (cheek, '#b9d146'), (cap, '#ab2f2e'), (cap & (c['strokes'] > .60), '#932726'))
def wren(c):
    head = c['head'] | c['neck'] & (c['u'] > -.55) & (c['up'] > .5); line = np.abs(c['u'] - .10 - .06 * np.clip(-c['f'], 0, 1)) < .15
    collar = ~c['wing'] & ~head & (np.abs(c['up'] - .22 + .5 * np.abs(c['bz'] * 0)) < .16) & (c['fore'] > -.09)
    return ((~c['wing'], '#4a86d2'), (~c['wing'] & (c['strokes'] > .58), '#3d74c2'), (c['wing'], '#2f5f8a'), (c['wing'] & (c['strokes'] > .45), '#274e74'), (c['neck'], '#3b45b8'), (collar, '#1e1f2a'), (head, '#3b45b8'),
        (head & (c['u'] > .28), '#3f8fe0'), (head & (c['u'] > .28) & (c['strokes'] > .55), '#62a9ec'), (head & (c['u'] <= .0) & (c['u'] > -.62) & (c['w'] > .40) & (c['f'] < .58) & (c['f'] > -.62), '#9ad6f3'), (head & (c['u'] <= .0) & (c['u'] > -.62) & (c['w'] > .40) & (c['f'] < .58) & (c['f'] > -.62) & (c['strokes'] > .5), '#7cc3ea'), (head & line, '#1e1f2a'), (head & (c['f'] < -.62) & (c['u'] < .42), '#1e1f2a'))

birds.KINDS |= {
    'parrot': dict(lid='#c9cfa0', grip=(.002, -.020, -.050), body=(.185, .118, .122), head=.082, neck=(.062, .150), thick=(.96, .98), long=1.06, pitch=.50, lift=.14, leg=.042, top=.085, coat='#3f9455', paint=parrot, bill=nutcracker, eyes=.0195, iris='#5a4030', eye=(.52, .80, .02), tail=(.330, .040, '#3a8a6a', '#4a78b8'), fan=.035, shank=.0120, feet='#8d8580', toes=.060, does=nut, wing=1.30, up=dict(pitch=.64, tall=.036, look=-.10), own=dict(nod=-.06, look=.10, tilt=.06, neck=(.075, .140)), face=dict(look=.14, tilt=.14, nod=.02)),
    'wren': dict(lid='#35507a', body=(.128, .108, .110), head=.080, neck=(.062, .112), thick=(.98, 1.0), long=1.04, pitch=.42, leg=.125, top=.085, coat='#4a86d2', paint=wren, bill=needle, eyes=.0230, iris='#b9d2ee', eye=(.62, .74, .10), tail=(.300, .024, '#2f6fb4', '#8fb8dc'), fan=.05, lift=1.02, shank=.0072, feet='#54433c', toes=.052, does=petal, wing=1.05, own=dict(pitch=.30, look=.12, tilt=.10), face=dict(look=.12, tilt=.16), up=dict(look=.12, nod=.14, tall=.034, pitch=.62)),
}

# ---------------------------------------------------------------- the two with fur
def ear(root, up, front, long, wide, coat, inside, deep=.74, rim=0):
    """An ear like a spoon: fur behind, and pale in the hollow that looks to the front. rim is the width of a dark edge all round, for one that lies against a back of its own colour, where the press finds no line to draw."""
    F = axes(up, unit(np.cross(front, up))); n = F[2] if F[2] @ front > 0 else -F[2]; mid = root + F[0] * long * .5
    skin = [egg(mid, (long * .56, wide, wide * .42), F, k=.02), limb(root - F[0] * long * .12, mid, wide * .55, wide * .70, k=.03)]
    def paint(p, tags):
        q = (p - mid) @ F.T / V(long * .56, wide, 1); hollow = ((p - mid) @ n > wide * .10) & (np.hypot(q[:, 0] + .02, q[:, 1]) < deep)
        return pick(len(p), coat, (hollow, inside))
    edge = [carve([egg(mid, (long * .56 + rim, wide + rim, wide * .20), F, k=.01)], lambda p, tags: pick(len(p), INK), fine=.0026)] if rim else []
    return [carve(skin, paint, fine=.0036)] + edge

def kangaroo(pose, camera):
    """lean is how far the back rises from level. It stands, looks up from its grass, or has its head down in it.

    pose is the name of one of those, or a dict of its numbers with what lies between them, for moving.py: down is how far it is on its hands, way where the tail points, dip how low the hips sink, and puff a breath."""
    s = pose if isinstance(pose, dict) else dict(face=dict(lean=.74, neck=(.085, .215), look=.06, nod=-.04, tilt=.09, prick=.34), away=dict(lean=.66, neck=(.110, .190), look=-.10, nod=-.04, tilt=0, prick=.30), own=dict(lean=-.10, neck=(.180, -.090), look=-.20, nod=-.72, tilt=.06, prick=.62),
        up=dict(lean=1.18, neck=(.060, .225), look=-.05, nod=.02, tilt=0, prick=.20))[pose]
    low = s.get('down', float(pose == 'own')); down = low == 1; between = 0 < low < 1; mix = lambda a, b: a + (b - a) * low; puff = 1 + s.get('puff', 0); hips = V(-.10, 0, .335 - s.get('dip', 0)); D = turn(np.eye(3), y=s['lean']); chest = hips + D[0] * .345; skull = chest + V(s['neck'][0], 0, s['neck'][1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .084
    nose = skull + H[0] * .142 - H[2] * .048
    solids = [egg(hips, (.200, .150, .165), D, k=.07), egg(hips + D[0] * .17 - D[2] * .012, (.190, .122 * puff, .128 * puff), D, k=.08), egg(chest, (.115, .098 * puff, .108 * puff), D, k=.07), limb(chest + unit(skull - chest) * .03, skull - H[0] * .020 - H[2] * .010, .082, .056, k=.06, tag=3),
        egg(skull, (R * 1.12, R * .90, R * .98), H, k=.04, tag=1), limb(skull + H[0] * .040 - H[2] * .016, nose - H[0] * .012, .059, .040, k=.045, tag=1)]
    # The tail is thick at its root and lies on the ground: it carries weight like a fifth leg.
    side = unit(np.cross(V(0, 0, 1), camera)); side = side * (1 if side[0] > 0 else -1); way = s['way'] if 'way' in s else unit(V(-1, 0, 0) - side * .55); a = hips - D[0] * .10 - V(0, 0, .03); l = mix(.70, .54) if between else .54 if down else .70; b, c = V(-.10, 0, .088) + way * l * .43, V(-.10, 0, .036) + way * l; solids += [limb(a, b, .118, .070, k=.07, tag=5), limb(b, c, .070, .030, k=.05, tag=5)]
    wrists = []
    for y in (-1, 1):
        hip = hips + V(.00, y * .095, -.01); knee = V(.085, y * .150, .215); heel = V(-.115, y * .135, .060); toe = V(.150, y * .150, .022)
        solids += [limb(hip, knee, .118, .076, k=.05, tag=4), limb(knee, heel, .064, .034, k=.035, tag=4), limb(heel, toe, .034, .021, k=.03, tag=6)]
        shoulder = chest + D[0] * .010 + V(0, y * .082, -.02)
        hangs, stands = (shoulder + V(-.015, y * .022, -.130), shoulder + V(.085, y * -.016, -.205)), (shoulder + V(-.030, y * .020, -.105), V(chest[0] + .050, y * .075, .030)); elbow, wrist = stands if down else hangs if not between else (mix(a, b) for a, b in zip(hangs, stands)); wrists.append(wrist)
        solids += [limb(shoulder, elbow, .044, .030, k=.03, tag=7), limb(elbow, wrist, .029, .019, k=.02, tag=7)]
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; q = (p - hips) @ D.T; soft = ripple(p, .06) * .012; head = tags == 1
        hair = ripple((p - hips) @ D.T * V(.35, 1, 1), .036, 3); trunk = (tags == 0) | (tags == 3); axis = unit(skull - chest); t = (p - chest) @ axis; fore = (p - chest - np.multiply.outer(t, axis)) @ unit(D[0] * .8 - D[2] - axis * ((D[0] * .8 - D[2]) @ axis))
        pale = (tags == 0) & (np.abs(q[:, 1]) < .080 + soft) & (q[:, 2] < -.050 + soft + .06 * np.clip(q[:, 0] / .3, 0, 1)) & (q[:, 0] < (mix(.56, .26) if between else .26 if down else 9)) | (tags == 3) & (fore > .012 + soft + low * .05) & (not down)
        return pick(len(p), '#92765f', (hair > .55, '#7f6552'), (tags == 5, '#876c57'), ((tags == 5) & ((p - V(-.10, 0, 0)) @ way > l - .20 + soft), '#54423a'), (pale, '#dccfba'), (pale & (hair > .60), '#cbbca6'), ((trunk | (tags == 7)) & ~pale & (q[:, 2] + .035 * hair > .115), '#7f6552'),
            (tags == 6, '#8a7160'), ((tags == 6) & (p[:, 0] > .080), '#4c3c35'), ((tags == 7) & (hair > .55), '#7f6552'), ((tags == 7) & (np.minimum(*(np.linalg.norm(p - w, axis=1) for w in wrists)) < .050 if between else ((p - (chest + V(.085, 0, -.225))) @ V(0, 0, 1) < .03) if not down else p[:, 2] < .075), '#4c3c35'),
            (head, '#84695a'), (head & (f > .75) & (u > -.42), '#6b5347'), (head & (u < -.50 + .12 * np.clip(f, 0, 2)) & (f > (mix(-1.2, .25) if between else .25 if down else -9)), '#d6c8b4'), (head & (f > 1.40) & (u < -.45), '#cdbfab'))
    out = [carve(solids, paint, fine=.0050)] + eyes(solids, skull, H, R, (.52, .80, .26), .0245, camera, k=.04, shut='#6b5347' if s.get('shut') else None)
    n = surface(solids, skull, unit(nose - skull), .045)[0]; out.append(ball(.0265, tuple(n - H[0] * .008 + H[2] * .010), '#2b2321', (.75, 1.0, .72), rot=(0, 0, s['look'])))
    for y in (-1, 1):
        root = skull + H[2] * R * .72 + H[1] * y * R * .50 - H[0] * R * .30; out += ear(root, unit(H[2] + H[1] * y * s['prick'] - H[0] * .10), unit(H[0] + H[1] * y * .35), .150, .038, '#75594b', '#e4d3c2')
        # Small dark hands, with claws that hang down.
        w = V(chest[0] + .050, y * .075, .030) if down else chest + D[0] * .010 + V(.085, y * .066, -.225) if not between else wrists[(y + 1) // 2]
        for k in (-1, 0, 1): out.append(tube([tuple(w), tuple(w + V(.022, k * .012, -.012)), tuple(w + V(.034, k * .016, mix(-.040, -.022) if between else -.022 if down else -.040))], .0085, '#3d302b', tip=.45))
        for k, l in ((-.018, .040), (.008, .058)): t = V(.140, y * .150 + k, .020); out.append(tube([tuple(t), tuple(t + V(l * .6, 0, .004)), tuple(t + V(l, 0, -.010))], .0140, '#3d302b', tip=.45))
    if down and 'down' not in s:
        r = np.random.default_rng(5)
        for i in range(26): x, y = nose[0] + r.uniform(-.12, .15), nose[1] + r.uniform(-.13, .13); d = r.uniform(-.05, .05); up = r.uniform(.07, .14); out.append(tube([(x, y, 0), (x + d * .4, y, up * .6), (x + d, y, up)], .0066, ('#7d9a45', '#94ae5a', '#a9b565')[i % 3], tip=.3))
    return out, 0

def quenda(pose, camera):
    """A bandicoot: a round back, a long pointed snout, small round ears, and front claws for digging."""
    s = dict(face=dict(pitch=.10, neck=(.155, .035), look=.10, nod=-.16, tilt=.10), away=dict(pitch=.02, neck=(.165, .010), look=-.12, nod=-.25, tilt=0), own=dict(pitch=-.20, neck=(.150, -.015), look=-.22, nod=-.62, tilt=.10), up=dict(pitch=.95, neck=(.090, .130), look=.34, nod=.04, tilt=0)); moved = not isinstance(pose, str); s = pose if moved else s[pose]
    # A dict of numbers between them, for moving.py: tall is how far it stands up, and dig where each front paw is, against its place on the ground.
    tall = s['tall'] if moved else float(pose == 'up'); dig = s['dig'] if moved else {1: V(0, 0, 0), -1: V(0, 0, 0)}; puff = 1 + s.get('puff', 0); sat = 0 if moved else tall; B = turn(np.eye(3), y=s['pitch']); mid = V(-.04, 0, .192 + .048 * tall); chest = mid + B[0] * .140 - B[2] * .020; skull = chest + V(s['neck'][0] * .85, 0, s['neck'][1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .076
    nose = skull + H[0] * .178 - H[2] * .034
    solids = [egg(mid - B[0] * .045, (.205, .150 * puff, .162 * puff), B, k=.06), egg(chest, (.125, .108, .112), B, k=.08), limb(chest, skull - H[0] * .02, .092, .064, k=.07, tag=3), egg(skull, (R * 1.15, R * .92, R * .94), H, k=.045, tag=1), limb(skull + H[0] * .030 - H[2] * .006, nose, .058, .0165, k=.045, tag=1)]
    for y in (-1, 1):
        hip = mid - B[0] * .085 + V(0, y * .085, -.050); heel = V(-.125 + .010 * sat, y * .118, .024); toe = V(.045 + .015 * sat, y * .134, .016); solids += [limb(hip, (hip + V(.06, y * .035, -.045)), .098, .066, k=.05, tag=4), limb(heel, toe, .024, .016, k=.03, tag=6)]
        shoulder = chest + V(0, y * .070, -.045); paw = (V(chest[0] + .040, y * .068, .022) + dig[y]) * (1 - tall) + (shoulder + V(.080, y * -.022, -.060)) * tall; solids.append(limb(shoulder, paw, .040, .017, k=.035, tag=7))
    tail = [mid - B[0] * .215 - V(0, 0, .05), V(-.36, .02, .060), V(-.50, .05, .030)]; solids += [limb(tail[0], tail[1], .034, .017, k=.03, tag=5), limb(tail[1], tail[2], .017, .008, k=.02, tag=5)]
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; q = (p - mid) @ B.T; soft = ripple(p, .06) * .014; head = tags == 1; hair = ripple(q * V(.30, 1, 1), .013, 3); under = ((tags == 0) | (tags == 3)) & (q[:, 2] < -.088 + soft)
        return pick(len(p), '#94784f', (hair > .42, '#7a6242'), (hair < -.62, '#a98c5e'), (under, '#e6dbc3'), (head, '#8a7252'), (head & (hair > .60), '#756148'), (head & (f > 1.25), '#8d7a66'), (head & (u < -.36 - .05 * f), '#dccfb6'), (tags == 5, '#6a5746'), ((tags == 6) | (tags == 7) & (p[:, 2] < .09 if tall < .5 else (p - chest) @ V(1, 0, 0) > .03), '#b59a80'))
    out = [carve(solids, paint, fine=.0042)] + eyes(solids, skull, H, R, (.72, .72, .24), .0200, camera, k=.045, shut='#a98c5e' if s.get('shut') else None)
    out.append(ball(.0185, tuple(nose + H[0] * .010), '#5a3b3a', (1.0, 1.0, .85), rot=(0, 0, s['look'])))
    for y in (-1, 1):
        root = skull + H[2] * R * .74 + H[1] * y * R * .62 - H[0] * R * .22; out += ear(root, unit(H[2] + H[1] * y * .62 - H[0] * .06), unit(H[0] + H[1] * y * .5), .098, .040, '#8a7252', '#d9ab94', .60, rim=.0035)   # high enough to stand over its round back
        w = (V(chest[0] + .040, y * .068, .022) + dig[y]) * (1 - tall) + (chest + V(.080, y * .048, -.105)) * tall
        for k in (-1, 0, 1): out.append(tube([tuple(w), tuple(w + V(.024, k * .012, .002)), tuple(w + V(.046, k * .016, -.012 - .014 * tall))], .0075, '#d8c6ae', tip=.35))
        t = V(.040 + .014 * sat, y * .134, .014)
        for k in (-1, 1): out.append(tube([tuple(t), tuple(t + V(.026, k * .010, .002)), tuple(t + V(.048, k * .014, -.008))], .0095, '#b59a80', tip=.4))
    quenda.nose = nose
    if not moved and pose == 'own':
        # It has dug a small round pit, and found what it could smell.
        c = V(nose[0] + .012, nose[1], 0); out += [ball(.085, tuple(c + V(.01, 0, -.004)), '#5b4030', (1, .9, .12)), ball(.032, tuple(c + V(.030, .012, .016)), '#c9a676', rough=.16, size=.5, seed=3)] + [ball(.018, tuple(c + V(.095 * math.cos(a), .080 * math.sin(a), .004)), ('#7a5640', '#8d6a50')[i % 2], (1.2, 1.2, .7), rough=.3, seed=i) for i, a in enumerate(math.tau * k / 9 for k in range(9))]
    return out, 0

wild.WHO |= {'parrot': (birds.one('parrot'), 262, birds.turns(**{'away-doing': -.62})), 'wren': (birds.one('wren'), 292, birds.turns()), 'kangaroo': (kangaroo, 178, birds.turns(**{'face-doing': .80})), 'quenda': (quenda, 262, birds.turns())}
wild.GROUND |= {'kangaroo', 'quenda'}; wild.SEAT |= {'parrot': wild.twig, 'wren': wild.twig}

if __name__ == '__main__':
    for a in sys.argv[2:]: wild.together(sys.argv[1]) if a == 'sheet' else wild.picture(sys.argv[1], *a.split('-', 1))
