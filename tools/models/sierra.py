"""Six wild visitors of the high plain of Teruel, for the camera: a griffon vulture, an Iberian hare, an Iberian ibex, a black redstart, a pair of red-billed choughs and a Dupont's lark.

The birds follow the plan in birds.py. The others are built here, as skins over simple solids. How each of them moves stands below its model. wild.py and gait.py have the rules for all.
Usage: sierra.py <out dir> <who>-<pose> ... [sheet]   who: redstart hare lark chough vulture ibex, pose: as in wild.py.
"""
import math, sys
import numpy as np
from press import *
import birds, causse, gait, wild
from gait import add, bow, ease, glance, line, move, part, rests, round_by_hop, round_by_steps, there
from wild import HIGH, eyes
from bush import ear
from companions import V, axes, carve, egg, leaf, limb, pick, ripple, seen_from, surface, turn, unit

DRY = ('#a9a35e', '#c2b673', '#d3c68a')
def straw(at, n, wide, high, seed):
    """A tuft of the hard grass of the plain. Its blades bend out from one root, which may be up on a rock."""
    r = np.random.default_rng(seed); out = []
    for i in range(n): a = r.uniform(0, math.tau); way = V(math.cos(a), math.sin(a) * .7, 0) * r.uniform(.25, 1) * wide; z = r.uniform(.60, 1) * high; q = V(*at) + way * .30; out.append(tube([tuple(q), tuple(q + way * .30 + V(0, 0, z * .62)), tuple(q + way + V(0, 0, z))], .0080, DRY[i % 3], tip=.3))
    return out
def pebbles(points):
    return [ball(r, (x, y, r * .25), '#e3d9c4', (1.25, 1, .62), rough=.08, size=.6, seed=i) for i, (x, y, r) in enumerate(points)]

# ---------------------------------------------------------------- the black redstart
def redstart(c):
    """A cock: slate, black in the face and on the breast, a pale panel in the wing, and the tail and all before it orange."""
    w, h = c['wing'], c['head']; body = ~w & ~h & ~c['neck']; breast = body & (c['bx'] > .18 + c['soft']) & (c['bz'] < .50) | c['neck'] & (c['fore'] > -.012); belly = body & (c['bz'] < -.10 + c['soft']) & (c['bx'] < .22)
    return ((~w, '#73767d'), (~w & (c['strokes'] > .60), '#64676e'), (body & (c['bz'] < .16 + c['soft']) & (c['bx'] < .30), '#85878c'), (belly, '#a6a7a9'), (body & (c['bx'] < -.86), '#de7030'), (w, '#4b4a50'), (w & (c['strokes'] > .5), '#3b3a40'), (w & (c['bx'] < -.10) & (c['bx'] > -.95) & (np.abs(c['bz'] - .17 - .10 * c['bx']) < .075), '#c3c2c0'),
        (c['neck'], '#73767d'), (breast, '#38373c'), (breast & (c['strokes'] > .55), '#2d2c31'), (h, '#73767d'), (h & (c['u'] < .34 + .20 * np.clip(-c['f'], 0, 1)) & (c['f'] > -.10 + c['soft']), '#38373c'))
birds.KINDS['redstart'] = dict(lid='#57565c', body=(.150, .116, .118), head=.082, neck=(.062, .122), thick=(.98, .98), long=1.06, pitch=.62, leg=.125, top=.135, coat='#73767d', paint=redstart, bill=causse.fine, eyes=.0220, iris='#7a5540', eye=(.58, .78, .14), tail=(.215, .030, '#de7030', '#c85f26'), middle='#57443a', fan=.05, lift=.04, shank=.0082, feet='#2f2b2b', toes=.056, walks=True, wing=1.26, face=dict(look=.34, tilt=.10), up=dict(look=.16, tall=.030, pitch=.76), away=dict(look=-.60), own=dict(look=.10))
def redstart_moves():
    """It sits on its stone, curtsies and shivers its tail. When nobody disturbs it, it leans out with the tail spread."""
    R = rests('redstart', .95, -1.0); f = {}
    for k, side in (('face', .34), ('away', .20)):
        a = f[k] = dict(R[k]) | dict(hold=0); d = f[f'{k}-doing'] = a | dict(pitch=.36, nx=.104, nz=.086, nod=.0, lift=-.16 if k == 'face' else -.24, wag=.22 if k == 'face' else 0, fan=.215, look=.40 if k == 'face' else -.60, tilt=.06, open=.10); glance(f, k, a, side, (.5, 1), -.08)
        f[f'{k}:n1'], f[f'{k}:n2'] = add(a, tall=-.022, pitch=-.12, nz=-.008, nod=.06, lift=.10), add(a, tall=.006, pitch=.03, lift=-.14)
        for n, wag, by in (('t1', .075, .05), ('t2', -.075, -.03)): f[f'{k}:{n}'] = add(a, lift=by, wag=wag, fan=.025)
        for n, wag, by in (('s1', .085, .07), ('s2', -.085, -.05)): f[f'{k}-doing:{n}'] = add(d, wag=wag, lift=by)
        f[f'{k}-doing:b1'] = add(d, pitch=-.12, nz=-.020, nod=-.05, fan=-.05, tall=-.012); f[f'{k}-doing:g1'], f[f'{k}-doing:g2'] = add(d, look=-side * .35, nz=.010), add(d, look=-side * .75, nz=.018, tilt=.08)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), fan=part(t, .25, 1)))
    f['wary'] = dict(R['wary']) | dict(hold=0); f['wary:n1'] = add(f['wary'], tall=-.018, pitch=-.10, lift=.16)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 6): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 6, .080, .34, .07, crouch=.12)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    dip = lambda k: line(k, ('n1', 1), ('n2', 1), ('', 2), ('t1', 1), ('t2', 1), ('t1', 1), ('t2', 1)); shiver = lambda k: line(k, *[(n, 1) for n in ('s1', 's2') * 4]); low = lambda k: line(k, ('b1', 2), ('', 1), ('s1', 1), ('s2', 1), ('s1', 1), ('s2', 1))
    return f, {'face': [dip('face'), there('face', 'g', 2, 6), line('face', ('shut', 1))], 'away': [dip('away'), there('away', 'g', 2, 6)], **{k: [shiver(k), there(k, 'g', 2, 5), low(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('n1', 1), ('', 2), ('n1', 1)), line('wary', ('shut', 1))]}, {}
def white_stone():
    """Limestone, worn, with a little dry grass at its foot."""
    return [ball(.27, (0, 0, .062), '#e6ddca', (.92, .84, .275), rough=.07, size=.42, seed=8), ball(.115, (.235, -.11, .034), '#d9ceb7', (1.1, .9, .50), rough=.10, size=.5, seed=3), ball(.075, (-.235, -.13, .020), '#efe7d6', (1.2, .9, .50), rough=.10, size=.5, seed=5)] + straw(V(-.27, .06, 0), 11, .075, .115, 3) + straw(V(.31, .04, 0), 9, .065, .090, 6)

# ---------------------------------------------------------------- Dupont's lark
def long_bill(b, H, R):
    tip = b + H[0] * .108 - H[2] * .016; return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .040 + H[2] * .004), tuple(b + H[0] * .078 - H[2] * .003), tuple(tip)], .0135, '#a87c5c', tip=.20)], tip
def open_bill(tip, H, R, camera):
    """The lower half hangs down from the corner of the mouth."""
    b = tip - H[0] * .108 + H[2] * .016; return [tube([tuple(b - H[0] * .010 - H[2] * .008), tuple(b + H[0] * .030 - H[2] * .030), tuple(b + H[0] * .072 - H[2] * .062)], .0108, '#c1936f', tip=.25), ball(.0130, tuple(b + H[0] * .008 - H[2] * .010), '#d98a66', (1.15, .75, 1))]
def lark(c):
    w, h, n = c['wing'], c['head'], c['neck']; body = ~w & ~h & ~n; front = body & (c['bz'] < .22 + c['soft'] + .50 * np.clip(c['bx'], 0, 1)) | n & (c['fore'] > -.004); chest = front & (c['bx'] > .10) | n; streak = ripple(c['p'] * V(1, 1, .34), .026, 7) > .46; scale = ripple(c['p'] * V(1, 1, .6), .034, 5)
    return ((~w, '#a07c56'), (~w & (c['strokes'] > .30), '#6b4f38'), (front, '#f3e9d6'), (front & (c['bz'] < -.10 + c['soft']) & (c['strokes'] > .15), '#e6d7ba'), (w, '#96724e'), (w & (scale > .25), '#614731'), (w & (scale < -.62), '#dfc9a3'), (w & (c['bx'] < -.62), '#73573e'), (n, '#a88660'), (n & (c['fore'] > -.004), '#f3e9d6'), (chest & streak & (c['bz'] > -.45), '#80603f'), (c['thigh'], '#eadfc9'),
        (h, '#a07c56'), (h & (c['strokes'] > .25) & (c['u'] > .4), '#6b4f38'), (h & (c['w'] < .15) & (c['u'] > .3), '#ead9b8'), (h & (c['u'] < -.10) & (c['f'] > -.35), '#f0e4cd'), (h & (np.abs(c['u'] - .47) < .10) & (c['w'] > .30) & (c['f'] > -.55), '#f0e4cd'), (h & (np.abs(c['u'] + .28) < .08) & (c['f'] > -.5) & (c['f'] < .5), '#80603f'))
birds.KINDS['lark'] = dict(lid='#c9ab82', body=(.168, .116, .120), head=.076, neck=(.066, .168), thick=(.88, .96), long=1.14, pitch=.72, leg=.150, coat='#a07c56', paint=lark, bill=long_bill, eyes=.0195, iris='#3f2b20', eye=(.50, .82, .18), tail=(.185, .032, '#6f5640', '#efe4cd'), fan=.05, lift=.02, shank=.0100, feet='#cf9a80', toes=.066, walks=True, does=open_bill, wing=1.16, face=dict(look=.34, tilt=.06), up=dict(look=.10, tall=.036, pitch=.88), away=dict(look=-.60), own=dict(look=.44, nod=.30, pitch=.80))
def lark_moves():
    """It stands upright among the grass, sings, and when it turns it runs, with short quick steps."""
    R = rests('lark', .95, -1.0); f = {}
    for k, side in (('face', -.55), ('away', .50)):
        a = f[k] = dict(R[k]) | dict(hold=0); d = f[f'{k}-doing'] = a | dict(pitch=.84, look=.46 if k == 'face' else -.85, nod=.30, tall=.012, nz=a['nz'] + .008, tilt=0, hold=1); glance(f, k, a, side, (.5, 1), -.06)
        f[f'{k}:u1'] = add(a, tall=.018, nz=.020, pitch=.05); f[f'{k}:c1'] = add(a, tall=-.030, nz=-.045, pitch=-.16); f[f'{k}:c2'] = add(a, tall=-.050, nz=-.075, pitch=-.28, nx=.014)   # it ducks behind the grass, and looks over it
        f[f'{k}-doing:s1'] = add(d, nod=-.07, hold=-1, puff=.02); f[f'{k}-doing:s2'] = add(d, nod=.07, nz=.008, puff=.05); f[f'{k}-doing:s3'] = add(d, look=-side * .30, nod=.05, puff=.04); f[f'{k}-doing:s4'] = add(d, look=-side * .30, nod=-.05, hold=-1); f[f'{k}-doing:q1'] = add(d, nod=-.24, tilt=.14, hold=-1, tall=-.010)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t))) | dict(hold=0)
    f['wary'] = dict(R['wary']) | dict(hold=0); f['wary:n1'] = add(f['wary'], tall=-.022, nz=-.018)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_steps(f['face'], f['away'], i / 7, .050, .40)
    for i, t in enumerate((.45, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    duck = lambda k: line(k, ('c1', 1), ('c2', 4), ('c1', 1), ('u1', 3)); sing = lambda k: line(k, ('s2', 2), ('s1', 1), ('s2', 1), ('s1', 1), ('', 1), ('s3', 2), ('s4', 1), ('s3', 2)); hear = lambda k: line(k, ('s1', 1), ('q1', 6), ('s1', 1))
    return f, {'face': [there('face', 'g', 2, 6), duck('face'), line('face', ('shut', 1))], 'away': [there('away', 'g', 2, 6), duck('away')], **{k: [sing(k), hear(k), sing(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('n1', 2)), line('wary', ('shut', 1))]}, {}
def esparto(): return straw(V(-.20, .16, 0), 26, .12, .25, 4) + straw(V(.25, .14, 0), 20, .10, .20, 9) + straw(V(.10, -.20, 0), 9, .07, .075, 12) + pebbles([(-.12, -.19, .030), (.23, -.12, .024), (-.26, -.04, .020)])

# ---------------------------------------------------------------- the Iberian hare
def hare_ear(root, H, y):
    """Long, black at the tip, and pale in the hollow. It stands on the head and moves with it alone."""
    up = unit(H[2] + H[1] * y * .20 - H[0] * .26); front = unit(H[0] * .75 + H[1] * y * .66); F = axes(up, unit(np.cross(front, up))); n = F[2] if F[2] @ front > 0 else -F[2]; long, wide = .262, .038; mid = root + up * long * .52
    def paint(p, tags): q = (p - root) @ up / long; a = np.abs((p - mid) @ F[1]) / wide; hollow = (p - mid) @ n > wide * .08; return pick(len(p), '#8f7453', (q < .30, '#a98258'), (hollow & (a < .64) & (q > .08), '#e9d5c0'), (q > .86, '#2b2422'))
    return [carve([egg(mid, (long * .54, wide, wide * .42), F, k=.02), limb(root - up * .03, mid, wide * .55, wide * .70, k=.03)], paint, fine=.0036)]
def hare(pose, camera):
    """A dict of numbers, as all of them move: pitch is how steep its back is, tall how far its forefeet have left the ground."""
    s = HARE[pose] if isinstance(pose, str) else pose; neck = s.get('neck', (s['nx'], s['nz'])); tall, puff = s['tall'], 1 + s['puff']; B = turn(np.eye(3), y=s['pitch']); hips = V(-.130, 0, .172 + .020 * tall); chest = hips + B[0] * .262; skull = chest + V(neck[0], 0, neck[1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .070; nose = skull + H[0] * .108 - H[2] * .036
    solids = [egg(hips, (.150, .122 * puff, .140), B, k=.05), egg(hips + B[0] * .130, (.150, .100 * puff, .112 * puff), B, k=.08), egg(chest, (.092, .084, .100), B, k=.07), limb(chest, skull - H[0] * .020, .070, .052, k=.06, tag=3), egg(skull, (R * 1.22, R * .84, R * 1.0), H, k=.03, tag=1), limb(skull + H[0] * .030 - H[2] * .010, nose, .050, .034, k=.045, tag=1)]
    claws = []
    for y in (-1, 1):
        knee = V(-.060, y * .098, .135); heel, toe = V(-.215, y * .098, .024), V(.030, y * .112, .020); solids += [egg(knee - V(.040, 0, -.010), (.118, .056, .108), k=.03, tag=4), limb(knee + V(.02, 0, -.05), V(-.01, y * .108, .045), .040, .026, k=.03, tag=4), limb(heel, toe, .024, .019, k=.02, tag=6)]
        shoulder = chest + V(-.005, y * .050, -.030); stand = V(.118 + .016 * y, y * .050, .020); hang = shoulder + V(.082, y * -.010, -.095); paw = stand * (1 - tall) + hang * tall; elbow = (shoulder + paw) / 2 + V(-.022, y * .006, 0) * (1 - tall) + V(-.012, 0, -.032) * tall; solids += [limb(shoulder, elbow, .044, .025, k=.035, tag=7), limb(elbow, paw, .023, .0165, k=.02, tag=7)]; claws += [(paw, V(.030, 0, -.004 - .030 * tall), .0092), (toe, V(.034, 0, -.004), .0110)]
    tail = [hips - B[0] * .135 - B[2] * .020, hips - B[0] * .190 - B[2] * .050 + V(0, 0, .010)]; solids.append(limb(tail[0], tail[1], .042, .026, k=.02, tag=5))
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; q = (p - hips) @ B.T; soft = ripple(p, .06) * .014; hair = ripple(q * V(.45, 1, 1), .024, 3); trunk = (tags == 0) | (tags == 3); under = trunk & (q[:, 2] < -.070 + soft * .5) & (q[:, 0] < .238 - 11 * q[:, 1] ** 2) & (np.abs(q[:, 1]) < .085); side = trunk & (q[:, 2] < -.030 + soft); head = tags == 1
        return pick(len(p), '#a5855e', (hair > .36, '#7c6044'), (hair < -.72, '#cdae82'), (side, '#c08a55'), (trunk & (q[:, 0] > .20) & (q[:, 2] < .01 + soft), '#c08a55'), (under, '#f7f0e3'), (tags == 4, '#b18a5d'), ((tags == 4) & (hair > .55), '#8d6d4b'), ((tags == 4) & (q[:, 0] < -.085 + soft), '#c08a55'), ((tags == 6) | (tags == 7), '#c48f5b'), ((tags == 7) & (p[:, 2] < .045) & (tall < .5), '#ecd9ba'), ((tags == 5), '#f7f0e3'), ((tags == 5) & ((p - tail[0]) @ B[2] > .004), '#2f2826'),
            (head, '#a5855e'), (head & (hair > .45) & (u > -.1), '#84674a'), (head & (np.hypot((f - .46) / .62, (u - .26) / .46) < 1) & (w > .40), '#e6cfa9'), (head & (u < -.38 - .10 * f), '#f3e8d6'), (head & (f > 1.25) & (u < -.15), '#ead9bf'))
    out = [carve(solids, paint, fine=.0042)] + eyes(solids, skull, H, R, (.46, .86, .28), .0215, camera, '#b9772f', k=.03, pupil=.70, back=-.95, shut='#c9a676' if s.get('shut') else None); out.append(ball(.0130, tuple(nose + H[0] * .030 + H[2] * .010), '#8d5f52', (.75, 1.15, .75), rot=(0, 0, s['look'])))
    for y in (-1, 1): out += hare_ear(skull + H[2] * R * .74 + H[1] * y * R * .40 - H[0] * R * .42, H, y)
    for at, way, r in claws: out += [tube([tuple(at + V(0, j, 0)), tuple(at + V(0, j * 1.3, .003) + way * .5), tuple(at + V(0, j * 1.3, 0) + way)], r, '#dcc39c', tip=.5) for j in (-.010, .010)]
    hare.tip = nose + H[0] * .03; return out, 0
def hare_moves():
    """It sits like a stone that has ears. It nibbles, stands up on its hind legs to see, and turns in one hop."""
    far = dict(face=dict(pitch=.74, nx=.060, nz=.150, look=-.06, nod=-.06, tilt=.08), away=dict(pitch=.66, nx=.070, nz=.145, look=-.42, nod=-.04, tilt=0), own=dict(pitch=.06, nx=.120, nz=-.030, look=-.06, nod=-.50, tilt=.08), up=dict(pitch=1.26, nx=.042, nz=.142, look=.02, nod=.02, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): f[k] = far[stance] | dict(tall=float(stance == 'up'), puff=0, hop=0, turned=-1.00 if k.startswith('away') else .95)
    f['away-doing']['look'] = -.36
    for k, side in (('face', -.20), ('away', -.26)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:n1'], f[f'{k}:n2'] = add(a, nod=.055, nz=.003), add(a, nod=-.045, nz=-.003); f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.030), add(a, puff=.055); glance(f, k, a, side, (.25, .75, 1), -.04)
        # It nibbles with small quick bites, and lifts its head to chew.
        f[f'{k}-doing:c1'], f[f'{k}-doing:c2'] = add(d, nod=-.06, nz=-.007), add(d, nod=.05, nz=.007, nx=-.004); f[f'{k}-doing:u1'] = add(d, nz=.060, nod=.22, pitch=.05); f[f'{k}-doing:u2'] = add(d, nz=.110, nod=.40, pitch=.09, nx=-.018); f[f'{k}-doing:u3'] = add(f[f'{k}-doing:u2'], nod=-.055)
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), pitch=part(t, 0, .85), nz=part(t, .05, 1), nod=part(t, .15, 1)))
    w = f['wary']; f['wary:n1'], f['wary:n2'] = add(w, nod=.050), add(w, nod=-.040)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=part(t, .16, .86), look=part(t, .4, 1))); s['look'] += .30 * bow(t, 0, .6); s['hop'] = .070 * bow(t, .16, .86); s['pitch'] += .05 * bow(t, .1, .6) - .16 * (bow(t, 0, .3) + bow(t, .74, 1)); f[f'face>away:{i}'] = s
    for i, t in enumerate((.20, .60, .95)): f[f'face>wary:{i+1}'] = add(move(f['face'], w, dict(all=t)), pitch=.04 * (i == 2))
    sniff = lambda k: line(k, *[(n, 1) for n in ('n1', 'n2', 'n1', 'n2')], ('', 2), ('n1', 1), ('n2', 1)); breathe = lambda k: line(k, ('b1', 3), ('b2', 4), ('b1', 3)); nibble = lambda k: line(k, *[(n, 1) for n in ('c1', 'c2') * 4]); chew = lambda k: line(k, ('u1', 1), *[(n, 1) for n in ('u2', 'u3') * 4], ('u1', 1))
    return f, {'face': [sniff('face'), there('face', 'g', 3, 6), breathe('face'), line('face', ('shut', 1))], 'away': [there('away', 'g', 3, 6), sniff('away'), breathe('away')], **{k: [nibble(k), chew(k), nibble(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('n1', 1), ('n2', 1), ('n1', 1), ('n2', 1)), line('wary', ('', 4), ('shut', 1))]}, {}
HARE = {stance: hare_moves()[0][k] for k, stance in wild.STANCE.items()}
def hare_grass():
    f = hare_moves()[0]; at = {}
    for k in ('face', 'away'): reset(); gait.PLACE['hare'](f[f'{k}-doing']); at[k] = gait.build.tip
    p = sum(at.values()) / 2
    def still(): straw(V(p[0] + .045, p[1] + .02, 0), 17, .085, .125, 5); pebbles([(-.30, .02, .026), (.02, -.24, .022)])
    return still

def rock(wide, deep, high, seed, at=(0, 0), colour='#dfd5c0'):
    """A boulder of limestone with a flat top, so that whoever stands on it stands on all its feet."""
    r = np.random.default_rng(seed); c = V(at[0], at[1], high * .35); body = egg(c, (wide, deep, high * 1.15), k=.01); cuts = [(unit(V(math.cos(a), math.sin(a), r.uniform(.10, .45))), r.uniform(.80, .94)) for a in np.linspace(0, math.tau, 8)[:-1] + r.uniform(0, 1)]
    def d(p):
        v = np.maximum(np.maximum(body['d'](p), p[..., 2] - high), .002 - p[..., 2])
        for n, far in cuts: v = np.maximum(v, (p - c) @ n - far * math.hypot(n[0] * wide, n[1] * deep))
        return v
    return [carve([dict(body, d=d)], lambda p, t: pick(len(p), colour, (p[:, 2] > high - .006, '#ece4d3'), (np.abs(ripple(p * V(1, 1, 1.6), .22, seed)) < .030, '#b9ad96')), fine=.0060)]

# ---------------------------------------------------------------- the red-billed choughs, always two
def red_bill(b, H, R):
    tip = b + H[0] * .106 - H[2] * .036; return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .038 + H[2] * .004), tuple(b + H[0] * .078 - H[2] * .010), tuple(tip)], .0185, '#d5402e', tip=.24)], tip
def chough(c):
    w = c['wing']; gloss = c['strokes'] > .52; return ((~w, '#37363e'), (~w & gloss, '#403f4a'), (w, '#35363f'), (w & gloss, '#424656'), (w & (c['bx'] < -.60), '#2a2a33'), (c['neck'] | c['head'], '#33323a'), ((c['neck'] | c['head']) & (c['strokes'] > .60), '#40404f'))
birds.KINDS['chough'] = dict(lid='#5a5864', body=(.195, .128, .130), head=.074, neck=(.092, .142), thick=(.94, 1.0), long=1.12, pitch=.46, leg=.130, coat='#37363e', paint=chough, bill=red_bill, eyes=.0185, iris='#8a5a3e', eye=(.54, .80, .18), tail=(.215, .038, '#2f3039', '#3a3d4c'), fan=.05, lift=.04, shank=.0135, feet='#d5402e', toes=.078, walks=True, wing=1.34, face=dict(look=.34, tilt=.06), up=dict(look=.06, tall=.034, pitch=.60), away=dict(look=-.50), own=dict(pitch=-.16, neck=(.196, -.062), nod=-.66, look=.16, tilt=.04, step=.05))
FAR, NEAR = (-.245, .26, 0), (.215, -.10, 0)
def two(s): gait.build('chough', s[0], FAR); tip = gait.build('chough', s[1], NEAR); return tip
def chough_moves():
    """One probes the soil with its long bill while the other watches, and now and then they look at each other."""
    a, b = rests('chough', .90, -1.0), rests('chough', .84, -1.06); f = {}
    for k in a: a[k] |= dict(hold=0); b[k] |= dict(hold=0)
    for k in ('face', 'away'): a[f'{k}-doing'] = add(a[k], tall=.014, nod=.08, look=-.50 if k == 'face' else .20); b[f'{k}-doing'] = add(b[f'{k}-doing'], lift=-.42)   # he keeps watch
    f = {k: (a[k], b[k]) for k in a}; far = lambda k, **by: (add(a[k], **by), b[k]); near = lambda k, **by: (a[k], add(b[k], **by))
    for k, side in (('face', -.55), ('away', .20)):
        d = f'{k}-doing'
        for i, t in enumerate((.5, 1)): f[f'{k}:g{i+1}'] = near(k, look=side * t, tilt=-.06 * t); f[f'{k}:h{i+1}'] = far(k, look=-.50 * t if k == 'face' else .20 * t, nod=.05 * t)
        for n, by in (('w1', dict(open=.16, lift=.14, nz=-.012)), ('w2', dict(open=.05, lift=-.04))): f[f'{k}:{n}'] = far(k, **by)   # he flicks his wings and his tail
        f[f'{d}:c1'], f[f'{d}:c2'] = near(d, nz=.026, nod=.08, nx=-.014), near(d, nz=-.014, nod=-.06, nx=.008); f[f'{d}:m1'], f[f'{d}:m2'] = near(d, nz=.020, nod=.06, look=.20), near(d, nz=-.006, look=.36)
        f[f'{d}:u1'], f[f'{d}:u2'] = near(d, nz=.100, nod=.34, pitch=.16, nx=-.030), near(d, nz=.170, nod=.62, pitch=.30, nx=-.070)
        for i in range(1, 5): t = i / 5; f[f'{k}>{d}:{i}'] = (move(a[k], a[d], dict(all=ease(t))), move(b[k], b[d], dict(all=ease(t), pitch=part(t, 0, .8), nz=part(t, .05, 1), nod=part(t, .15, 1))))
    for k in ('face', 'wary'): f[f'{k}:shut'] = tuple(x[k] | dict(shut=True) for x in (a, b))
    f['wary:w1'] = far('wary', open=.12, lift=.12)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = (round_by_hop(a['face'], a['away'], min(1, t * 1.12), .070, .34, .07, crouch=.10), round_by_hop(b['face'], b['away'], max(0, (t - .12) / .88), .060, .30, .07, crouch=.10))
    for i, t in enumerate((.5, 1.1)): f[f'face>wary:{i+1}'] = (move(a['face'], a['wary'], dict(all=t)), move(b['face'], b['wary'], dict(all=t)))
    flick = lambda k: line(k, ('w1', 1), ('w2', 1), ('w1', 1), ('w2', 1)); probe = lambda k: line(k, ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 2), ('m1', 1), ('m2', 2), ('m1', 1)); up = lambda k: line(k, ('u1', 1), ('u2', 5), ('u1', 1))
    return f, {'face': [there('face', 'g', 2, 5), flick('face'), there('face', 'h', 2, 5), line('face', ('shut', 1))], 'away': [there('away', 'h', 2, 5), flick('away'), there('away', 'g', 2, 5)], **{k: [probe(k), up(k), probe(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('w1', 1), ('', 1), ('w1', 1)), line('wary', ('shut', 1))]}, {}
def turf():
    f = chough_moves()[0]; at = []
    for k in ('face-doing', 'away-doing'): reset(); at.append(two(f[k])(birds.bird.tip))
    p = sum(at) / 2
    def still(): straw(V(p[0] + .035, p[1] + .05, 0), 13, .070, .090, 7); straw(V(-.36, .10, 0), 12, .070, .120, 2); pebbles([(.02, -.26, .026), (-.16, -.16, .020), (p[0] + .10, p[1] - .06, .020)])
    return still

# ---------------------------------------------------------------- the griffon vulture
def heavy(b, H, R):
    """Deep and hooked, grey, with a dark fold at its root."""
    tip = b + H[0] * .046 - H[2] * .038; return [ball(.0235, tuple(b - H[0] * .002), '#5d6068', (1.0, .80, .95)), tube([tuple(b + H[0] * .004 + H[2] * .004), tuple(b + H[0] * .036 + H[2] * .002), tuple(b + H[0] * .049 - H[2] * .014), tuple(tip)], .0200, '#a3a8a8', tip=.28)], tip
def vulture(c):
    w = c['wing']; quill = w & (c['bx'] < -.34 + .25 * c['bz']); scale = ripple(c['p'] * V(1, 1, .7), .050, 4); white = c['neck'] | c['head']
    return ((~w, '#b0875e'), (~w & (c['strokes'] > .35), '#936d4b'), (w, '#a9825b'), (w & (scale > .30), '#876445'), (w & (scale < -.70), '#d3b288'), (quill, '#4b3f3a'), (quill & (np.sin(c['bz'] * 15) > .35), '#5f5149'), (c['thigh'], '#b9936a'), (white, '#f1ebde'), (white & (c['strokes'] > .45), '#dcd3c3'), (c['head'] & (c['f'] > .62) & (c['u'] < .30), '#cfc8bd'))
birds.KINDS['vulture'] = dict(lid='#d8cfc1', body=(.225, .165, .170), head=.070, neck=(.100, .205), thick=(.58, .84), long=1.22, pitch=.84, leg=.080, top=.150, coat='#b0875e', paint=vulture, bill=heavy, eyes=.0165, iris='#c9943f', eye=(.50, .84, .14), tail=(.150, .050, '#4b3f3a', '#5f5149'), fan=.08, lift=.0, shank=.0200, feet='#8b8c8d', toes=.095, walks=True, wing=1.34, face=dict(look=.34, tilt=.05, nod=-.04), up=dict(look=.16, tall=.036, pitch=.96), away=dict(look=-.60, nod=-.02))
def ruff(s):
    """The pale down round the foot of its neck."""
    k = birds.KINDS['vulture']; rx, ry, rz = k['body']; B = turn(np.eye(3), y=s['pitch']); chest = V(0, 0, k['top'] + k['leg'] + rz * .75) + B[0] * rx * .52 + B[2] * .008; way = unit(V(s['nx'], 0, s['nz'] + s['tall'])); F = axes(way); c = chest + way * .098
    down = [egg(c + F[1] * math.cos(a) * .084 + F[2] * math.sin(a) * .074, (.040, .040, .042), k=.030) for a in np.linspace(0, math.tau, 15)[:-1]]
    return [carve(down, lambda p, t: pick(len(p), '#f3ecdd', (ripple(p * V(1, 1, .5), .030, 4) > .45, '#e2d6bf')), fine=.0046, tuft=lambda p: .0040 * ripple(p * V(1, 1, .45), .034, 9))]
AIR = dict(air=1, up=math.radians(10), hand=.16, rise=.62, roll=.16, look=-.10, nod=-.16, legs=0, fan=.14, x=0, z=0, size=.60)
def soar(s, camera):
    """High up on long broad wings, without a beat. The outer quills stand apart like fingers, and the white head is drawn in."""
    mid = V(0, 0, 0); skull = V(.215, 0, .016); R = .056; H = turn(np.eye(3), z=s['look'], y=s['nod'] - s['rise'] * .6); k = birds.KINDS['vulture']; out = []
    solids = [egg(mid, (.215, .098, .092), k=.05), limb(V(.12, 0, .01), skull, .070, .046, k=.05, tag=3), egg(skull, (R * 1.20, R * .92, R * .95), H, k=.03, tag=1), limb(V(-.10, 0, 0), V(-.24, 0, -.004), .062, .034, k=.04)]
    for y in (-1, 1):
        arm, bent = (V(0, y * math.cos(a), math.sin(a)) for a in (s['up'], s['up'] + s['hand'])); a = V(.075, y * .060, .030); wrist = a + arm * .300 + V(.040, 0, 0); solids.append(limb(a, wrist, .050, .028, flat=(unit(np.cross(V(1, 0, 0), arm)), .55), k=.03, tag=2))
        for i in range(21):
            hand = i < 9; on = bent if hand else arm; over = unit(np.cross(V(1, 0, 0), on)) * y; t = i / 8 if hand else (i - 9) / 11
            if hand: turned = math.radians(-6 + 84 * t); way = unit(on * math.cos(turned) - V(1, 0, 0) * math.sin(turned) + over * .10 * (1 - t)); root = wrist - on * .010 * i + V(-.004 * i, 0, 0); long, wide = .360 - .095 * t, .0165 + .016 * t * t
            else: way = unit(-V(1, 0, 0) + on * (.10 - .10 * t)); root = wrist + (a - wrist) * (.08 + .92 * t) - V(.01, 0, 0); long, wide = .262 - .020 * t, .038
            for side in (-1, 1): out += wild.feather(root - over * .0016 * i, way, unit(np.cross(over, way)), long, wide * side, '#57493f' if i % 2 else '#4b3f3a', '#3b312d')
        # The sandy coverts over the roots of the quills.
        over = unit(np.cross(V(1, 0, 0), arm)) * y
        for i in range(10): t = i / 9; root = wrist + (a - wrist) * t + over * (.010 + .001 * i) + V(.012, 0, 0); way = unit(-V(1, 0, 0) + arm * .34 * (1 - t)); [out.extend(wild.feather(root, way, unit(np.cross(over, way)), .078 + .062 * t, .032 * side, ('#b88f64', '#a98059')[i % 2], '#bd966b')) for side in (-1, 1)]
    def paint(p, tags): st = ripple(p * V(.30, 1, 1), .034, 3); white = (tags == 1) | (tags == 3); return pick(len(p), '#b0875e', (st > .35, '#936d4b'), (tags == 2, '#b88f64'), (p[:, 0] < -.190, '#57493f'), (white, '#f1ebde'), ((tags == 3) & (p[:, 0] < .135), '#e6dac4'))
    out = [carve(solids, paint, fine=.0044)] + eyes(solids, skull, H, R, k['eye'], .0135, camera, k['iris'], k=.03) + heavy(surface(solids, skull, unit(H[0] - H[2] * .12), .03)[0], H, R)[0] + out
    for i in range(9): d = i - 4; a = d * s['fan']; way = unit(V(-math.cos(a), math.sin(a), .02)); [out.extend(wild.feather(V(-.205, 0, -.0016 * abs(d)), way, unit(np.cross(V(0, 0, 1), way)), .165, .030 * side, '#57493f' if i % 2 else '#4b3f3a', '#3b312d')) for side in (-1, 1)]
    if s['legs']:
        for y in (-1, 1): hip = V(-.070, y * .046, -.060); knee = hip + V(.022, 0, -.044) * s['legs']; toe = hip + V(-.026, 0, -.092) * s['legs']; out += [ball(.046, tuple(hip - V(0, 0, .012)), '#b9936a', (1, 1, 1.35)), tube([tuple(hip), tuple(knee), tuple(toe)], .0165, '#8b8c8d', smooth=True)] + [tube([tuple(toe), tuple(toe + V(.022, d * .014, -.020)), tuple(toe + V(.040, d * .022, -.044))], .0105, '#8b8c8d', tip=.4) for d in (-1, 0, 1)]
    return group(out)
def place_vulture(s):
    if 'air' not in s: q = dict(s); objects = ruff(q); g = group(objects); out = gait.build('vulture', s); g.rotation_euler = (0, 0, -s['turned']); g.location = (0, 0, s['hop']); return out
    from mathutils import Matrix
    g = soar(s, seen_from(s['turned'], HIGH)); at = V(s['x'], 0, .50 + s['z']); g.matrix_basis = Matrix.Translation(tuple(at)) @ Matrix.Rotation(-s['turned'], 4, 'Z') @ Matrix.Rotation(-s['rise'], 4, 'Y') @ Matrix.Rotation(s['roll'], 4, 'X') @ Matrix.Scale(s['size'], 4)
def vulture_moves():
    """It sits on its rock and looks about, shakes out its feathers, and lets itself be carried in a circle."""
    R = rests('vulture', 1.02, -1.0); f = {}
    for k, side in (('face', -.34), ('away', .22)):
        a = f[k] = dict(R[k]) | dict(hold=0); d = f[f'{k}-doing'] = AIR | (dict(turned=1.00, rise=.55, roll=.02) if k == 'face' else dict(turned=-.90, rise=.52, roll=.26)); glance(f, k, a, side, (.25, .75, 1), -.04)
        f[f'{k}:p1'], f[f'{k}:p2'] = add(a, puff=.05, nz=-.010, open=.06), add(a, puff=.09, nz=-.018, open=.12, wag=.10); f[f'{k}:d1'], f[f'{k}:d2'] = add(a, nx=.012, nz=-.024, nod=.02), add(a, nx=.022, nz=-.048, nod=.03)   # it draws its head in
        # Round a small circle: it leans into it, sinks a little and is lifted again.
        for i in range(1, 11): t = math.tau * i / 11; f[f'{k}-doing:c{i}'] = add(d, x=.052 * math.sin(t), z=-.020 * (1 - math.cos(t)), roll=.15 * math.sin(t), turned=-.13 * math.sin(t), look=.10 * math.sin(t), hand=-.04 * (1 - math.cos(t)))
        way = f'{k}>{k}-doing'; low = add(a, pitch=-.24, nx=.040, nz=-.060, nod=-.08); f[f'{way}:1'] = add(low, open=.14); t = d['turned'] - a['turned']
        for i, (up, hand, rise, legs, z, size) in enumerate(((40, -.20, .46, 1, -.075, .86), (4, .10, .52, .9, -.050, .80), (-26, -.22, .58, .6, -.014, .73), (24, .10, .62, .25, .006, .66))): f[f'{way}:{i+2}'] = d | dict(up=math.radians(up), hand=hand, rise=rise, legs=legs, z=z, size=size, turned=d['turned'] - t * (1 - i / 4))
    w = f['wary'] = dict(R['wary']) | dict(hold=0); f['wary:g1'] = add(w, look=.22)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 7, .060, .55, .06, crouch=.16)
    for i, t in enumerate((.35, .80, 1.05)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    shake = lambda k: line(k, ('p1', 1), ('p2', 2), ('p1', 1), ('p2', 1), ('p1', 2)); draw = lambda k: line(k, ('d1', 1), ('d2', 7), ('d1', 1)); circle = lambda k: line(k, *[(f'c{i}', 1) for i in range(1, 11)])
    return f, {'face': [there('face', 'g', 3, 6), shake('face'), draw('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 6), draw('away'), shake('away')], **{k: [circle(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 5), ('g1', 5)), line('wary', ('shut', 2))]}, {}
def crag(): return rock(.30, .25, .150, 3) + rock(.13, .10, .075, 8, (.29, -.13), '#d3c8b1') + straw(V(-.31, -.02, 0), 12, .070, .120, 3)

# ---------------------------------------------------------------- the Iberian ibex
IBEX_TOP = .130
def horn(root, H, y):
    """Like a lyre: up and back from the brow, far out, and the tips turned up again. It stands on the head and moves with it alone."""
    path = [root + H[0] * a + H[1] * y * b + H[2] * c for a, b, c in ((0, 0, -.02), (-.020, .018, .060), (-.065, .060, .130), (-.125, .112, .178), (-.190, .150, .202), (-.245, .160, .232))]; thick = (.0300, .0285, .0250, .0205, .0150, .0060); line_ = np.array([a + (b - a) * t for a, b in zip(path, path[1:]) for t in np.linspace(0, 1, 12, endpoint=False)])
    def paint(p, tags): at = np.linalg.norm(p[:, None] - line_[None], axis=2).argmin(1); return pick(len(p), '#8d7a63', (at % 7 < 2, '#5b4c3f'), (at > 50, '#4f4339'))
    return carve([limb(a, b, ra, rb, k=.012) for a, b, ra, rb in zip(path, path[1:], thick, thick[1:])], paint, fine=.0042)
def ibex(pose, camera):
    """A young billy. A dict of numbers, as all of them move: air is how far all four legs are drawn up in a leap."""
    s = IBEX[pose] if isinstance(pose, str) else pose; neck = s.get('neck', (s['nx'], s['nz'])); air, puff, top = s['air'], 1 + s['puff'], IBEX_TOP; B = turn(np.eye(3), y=s['pitch']); mid = V(-.035, 0, top + .375); chest = mid + B[0] * .165; skull = chest + V(neck[0], 0, neck[1]); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt']); R = .062; nose = skull + H[0] * .142 - H[2] * .052
    solids = [egg(mid, (.225, .118 * puff, .132 * puff), B, k=.05), egg(mid - B[0] * .135 + V(0, 0, .010), (.125, .108, .125), k=.07), egg(chest, (.125, .104, .134), k=.07), limb(chest + V(.030, 0, .025), skull - H[0] * .030 - H[2] * .014, .094, .054, k=.06, tag=3), egg(skull, (R * 1.20, R * .94, R * 1.0), H, k=.03, tag=1), limb(skull + H[0] * .030 - H[2] * .010, nose, .050, .034, k=.04, tag=1)]
    feet = []
    for y in (-1, 1):
        hip = mid + V(-.150, y * .060, -.030); step = .026 * y; knee = hip + V(.050, y * .012, -.105); hock = V(-.235 + step, y * .072, top + .160) + V(-.020, 0, .055) * air; foot = V(-.205 + step, y * .072, top + .022) + V(-.030, 0, .095) * air; solids += [limb(hip, knee, .088, .060, k=.05, tag=4), limb(knee, hock, .052, .027, k=.03, tag=4), limb(hock, foot, .0235, .0175, k=.015, tag=6)]; feet.append((foot, unit(V(1, 0, -.9 * air))))
        shoulder = chest + V(.005, y * .066, -.050); knee = V(.140 - step, y * .068, top + .165) * (1 - air) + V(.195, y * .068, top + .225) * air; foot = V(.140 - step, y * .068, top + .022) * (1 - air) + V(.130, y * .068, top + .120) * air; solids += [limb(shoulder, knee, .058, .027, k=.04, tag=5), limb(knee, foot, .0235, .0180, k=.015, tag=6)]; feet.append((foot, unit(V(1 - 1.2 * air, 0, -air))))
    beard = nose - H[0] * .050 - H[2] * .030; solids.append(limb(beard, beard - H[2] * .052 - H[0] * .006, .020, .006, k=.015, tag=8)); rump = mid - B[0] * .245 + V(0, 0, .075); solids.append(limb(rump, rump + V(-.055, 0, -.030), .024, .012, k=.02, tag=8))
    def paint(p, tags):
        h = (p - skull) @ H.T / R; f, w, u = h[:, 0], np.abs(h[:, 1]), h[:, 2]; q = (p - mid) @ B.T; hair = ripple(q * V(.35, 1, 1), .034, 3); soft = ripple(p, .06) * .012; head = tags == 1; trunk = (tags == 0) | (tags == 3); leg = (tags == 4) | (tags == 5); flank = trunk & (np.abs(q[:, 2] + .072 + soft) < .020) & (q[:, 0] < .14); front = trunk & (q[:, 0] > .165 + soft) & (q[:, 2] < .030 + .5 * (q[:, 0] - .165))
        return pick(len(p), '#a98260', (hair > .48, '#93704f'), (trunk & (q[:, 2] > .098) & (q[:, 0] < .2), '#6f5540'), (trunk & (q[:, 2] < -.090 + soft), '#f0e7d6'), (flank, '#4c3d34'), (front, '#73583f'), (leg, '#9b7656'), (leg & (p[:, 2] < top + .215 + soft), '#4c3d34'), (tags == 6, '#43362f'), ((q[:, 0] < -.190) & (np.hypot(q[:, 1] / .070, (q[:, 2] + .020) / .078) < 1) & (tags != 8), '#f0e7d6'), (head, '#9b7656'), (head & (w < .42) & (f > .5) & (u > -.6), '#6f5540'), (head & (f > 1.9), '#c9ae8d'), (head & (u < -.50 - .30 * np.clip(f - .47, 0, 9)) & (f < 1.6), '#c9ae8d'), (tags == 8, '#43362f'))
    out = [carve(solids, paint, fine=.0050)] + eyes(solids, skull, H, R, (.44, .86, .26), .0195, camera, '#b98a45', k=.03, pupil=.70, shut='#b39170' if s.get('shut') else None); n = nose + H[0] * .026; out += [ball(.0210, tuple(n + H[2] * .006), '#3a2f2b', (.60, 1.05, .70), rot=(0, 0, s['look']))]
    for y in (-1, 1): out.append(horn(skull + H[2] * R * .78 + H[1] * y * R * .36 + H[0] * R * .06, H, y)); root = skull + H[2] * R * .34 + H[1] * y * R * .74 - H[0] * R * .62; out += ear(root, unit(H[1] * y * .95 + H[2] * .26 - H[0] * .30), unit(H[0] + H[2] * .35), .112, .030, '#8a6a4e', '#ead9c2', .74)
    for (foot, way) in feet:
        across = V(0, 1, 0); up = unit(np.cross(way, across)) * -1; up = up if up[2] >= 0 else -up; out += [tube([tuple(foot + across * j), tuple(foot + across * j * 1.1 + way * .018 - up * .006), tuple(foot + across * j * .9 + way * .036 - up * .016)], .0165, '#2b2422', tip=.5) for j in (-.010, .010)]
    ibex.tip = nose + H[0] * .02 - H[2] * .02; return out, 0
def ibex_moves():
    """It stands on the one boulder there is, chews, looks far over the plain, and turns in a leap on the spot."""
    far = dict(face=dict(pitch=.06, nx=.105, nz=.205, look=-.04, nod=-.10, tilt=.06), away=dict(pitch=.06, nx=.110, nz=.200, look=-.42, nod=-.08, tilt=0), own=dict(pitch=-.14, nx=.200, nz=-.120, look=-.02, nod=-.62, tilt=.06), up=dict(pitch=.10, nx=.072, nz=.245, look=.0, nod=.02, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): f[k] = far[stance] | dict(air=0, puff=0, hop=0, turned=-.96 if k.startswith('away') else .92)
    f['away-doing']['look'] = -.22
    for k, side in (('face', -.28), ('away', -.24)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.025, nz=.003), add(a, puff=.045, nz=.006); glance(f, k, a, side, (.25, .75, 1)); f[f'{k}:c1'], f[f'{k}:c2'] = add(a, nod=-.05, nx=.004, tilt=.03), add(a, nod=.03, tilt=-.03)   # it chews
        f[f'{k}-doing:c1'], f[f'{k}-doing:c2'] = add(d, nod=-.05, nz=-.008), add(d, nod=.06, nz=.012, nx=-.006); f[f'{k}-doing:u1'], f[f'{k}-doing:u2'] = add(d, nz=.060, nod=.14, nx=-.004), add(d, nz=.120, nod=.28, nx=-.012); f[f'{k}-doing:u3'] = add(f[f'{k}-doing:u2'], nod=-.05, tilt=.04)
        for i in range(1, 6): t = i / 6; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), pitch=part(t, 0, .8), nz=part(t, .05, 1), nod=part(t, .15, 1)))
    w = f['wary']; f['wary:o1'] = add(w, nz=-.022, nx=.014, nod=-.05)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=part(t, .18, .86), look=part(t, .4, 1))); s['look'] += .30 * bow(t, 0, .65); s['hop'] = .080 * bow(t, .18, .86); s['air'] = .60 * bow(t, .18, .86); s['pitch'] += .10 * bow(t, .08, .5) - .10 * bow(t, .55, 1); s['nz'] += .024 * bow(t, .1, .6) - .026 * bow(t, .7, 1); f[f'face>away:{i}'] = s
    for i, t in enumerate((.5, 1.08)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    breathe = lambda k: line(k, ('b1', 3), ('b2', 4), ('b1', 3)); chew = lambda k: line(k, *[(n, 1) for n in ('c1', 'c2') * 4]); eat = lambda k: line(k, ('u1', 1), *[(n, 1) for n in ('u2', 'u3') * 4], ('u1', 1))
    return f, {'face': [chew('face'), there('face', 'g', 3, 6), breathe('face'), line('face', ('shut', 1))], 'away': [there('away', 'g', 3, 6), chew('away'), breathe('away')], **{k: [chew(k), eat(k), chew(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 5), ('o1', 2)), line('wary', ('shut', 1))]}, {}
IBEX = {stance: ibex_moves()[0][k] for k, stance in wild.STANCE.items()}
def boulder():
    f = ibex_moves()[0]; at = []
    for k in ('face-doing', 'away-doing'): reset(); gait.PLACE['ibex'](f[k]); at.append(gait.build.tip)
    p = sum(at) / 2
    def still(): rock(.40, .36, IBEX_TOP, 5); rock(.15, .12, .065, 9, (-.40, -.12), '#d3c8b1'); straw(V(p[0] + .03, p[1], IBEX_TOP - .03), 15, .070, .130, 5); straw(V(.43, -.10, 0), 12, .065, .110, 2)
    return still

# ---------------------------------------------------------------- who they are, for the others
wild.WHO |= {'redstart': (birds.one('redstart'), 292, birds.turns()), 'lark': (birds.one('lark'), 272, birds.turns()), 'hare': (hare, 214, birds.turns()), 'chough': (None, 196, birds.turns()), 'vulture': (None, 244, birds.turns()), 'ibex': (ibex, 176, birds.turns())}
wild.GROUND |= {'redstart', 'lark', 'hare', 'chough', 'vulture', 'ibex'}
gait.PLACE |= {'redstart': lambda s: gait.build('redstart', s), 'lark': lambda s: gait.build('lark', s), 'hare': gait.put(hare, lambda: hare.tip), 'chough': two, 'vulture': place_vulture, 'ibex': gait.put(ibex, lambda: ibex.tip)}
gait.GAIT |= {'redstart': (redstart_moves, lambda: white_stone), 'lark': (lark_moves, lambda: esparto), 'hare': (hare_moves, hare_grass), 'chough': (chough_moves, turf), 'vulture': (vulture_moves, lambda: crag), 'ibex': (ibex_moves, boulder)}

if __name__ == '__main__':
    for a in sys.argv[2:]: wild.together(sys.argv[1]) if a == 'sheet' else wild.picture(sys.argv[1], *a.split('-', 1))
