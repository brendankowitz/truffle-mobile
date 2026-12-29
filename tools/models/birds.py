"""Six more wild visitors for the camera: kereru, tui, kingfisher, pukeko, a pair of paradise shelducks, and a swamp harrier.

wild.py has the fantail and the weka, and the rules for all. These share one plan of a bird: body, neck, head, two wings, a tail of single feathers. What is their own is its sizes, its colours and its bill.
Usage: birds.py <out dir> <who>-<pose> ... [sheet]   who: kereru tui kingfisher pukeko shelduck harrier, pose: as in wild.py.
"""
import math, random, sys
import numpy as np
from press import *
from mathutils import Matrix, Vector
import wild
from wild import EYE, eyes, feather, foot
from companions import V, axes, carve, egg, leaf, limb, pick, ripple, surface, turn, unit

PERCH = dict(face=dict(look=.46, nod=.03, tilt=.10), away=dict(look=-.05, nod=.04), own=dict(look=-.12, nod=-.05), up=dict(look=-.14, nod=.12, tilt=.06, tall=.030))
WALK = {k: dict(v, step=s) for (k, v), s in zip(PERCH.items(), (.04, .09, .05, .03))}

def bird(k, pose, camera):
    s = dict(pitch=k['pitch'], neck=k['neck'], tilt=0, step=0, open=0, legs=2, tall=0) | (WALK if k.get('walks') else PERCH)[pose] | k.get(pose, {})
    rx, ry, rz = k['body']; R = k['head']; top = k.get('top', 0); B = turn(np.eye(3), y=s['pitch']); mid = V(0, 0, top + k['leg'] + rz * .75)
    chest = mid + B[0] * rx * .52 + B[2] * .008; skull = chest + V(s['neck'][0], 0, s['neck'][1] + s['tall']); H = turn(np.eye(3), z=s['look'], y=s['nod'], x=s['tilt'])
    thick = k.get('thick', (.85, .80)); solids = [egg(mid, (rx, ry, rz), B, k=.05), egg(chest, (rx * .62, ry * .88, rz * .88), B, k=.06), limb(chest + unit(skull - chest) * .03, skull - H[0] * R * .1, ry * thick[0] * .80, R * thick[1], k=.06, tag=3),
        egg(skull, (R * k.get('long', 1.12), R * .94, R * .95), H, k=.035, tag=1), limb(mid - B[0] * rx * .6, mid - B[0] * rx * 1.25 + B[2] * .012, rz * .58, .030, k=.05)]
    for y in (-1, 1):
        a = mid + B[0] * rx * .42 + V(0, y * ry * .92, .012); b = mid - B[0] * rx * (k.get('wing', 1.25) - s['open'] * .5) + V(0, y * (ry * .66 + s['open'] * .26), -.004 + s['open'] * .10); m = (a + b) / 2 + V(0, y * ry * .17, 0); solids.append(limb(a, m, rz * .56, rz * .46, flat=(V(.05, y, .28), .42), k=.014, tag=2)); solids.append(limb(m, b, rz * .46, .022, flat=(V(.05, y, .28), .40), k=.014, tag=2))
        if k.get('walks'): hip = mid + V(-.02 + s['step'] * y * .4, y * ry * .5, -rz * .55); solids.append(limb(hip, hip + V(s['step'] * y * .3, 0, -rz * .52), rz * .42, .030, k=.03, tag=4))
    axis = unit(skull - chest); under = B[0] * .3 - B[2]
    def paint(p, tags):
        h = (p - skull) @ H.T / R; b = (p - mid) @ B.T / V(rx, ry, rz); t = (p - chest) @ axis; fore = (p - chest - np.multiply.outer(t, axis)) @ unit(under - axis * (under @ axis))
        c = dict(p=p, f=h[:, 0], w=np.abs(h[:, 1]), u=h[:, 2], bx=b[:, 0], bz=b[:, 2], up=(p - chest) @ axis / max(np.linalg.norm(skull - chest), 1e-6), fore=fore, head=tags == 1, wing=tags == 2, neck=tags == 3, thigh=tags == 4, soft=ripple(p, .06) * .06, strokes=ripple((p - mid) @ B.T * V(.30, 1, 1), .034, 3))
        return pick(len(p), k['coat'], *k['paint'](c))
    out = [carve(solids, paint, fine=.0044)] + eyes(solids, skull, H, R, k.get('eye', (.60, .76, .16)), k['eyes'], camera, k.get('iris'), k=.035)
    beak = surface(solids, skull, unit(H[0] - H[2] * .12), .035)[0]; more, tip = k['bill'](beak, H, R); out += more
    along = turn(B, y=-k.get('lift', 0))[0] * -1; root = mid - B[0] * rx * .92 + B[2] * rz * .16; normal = unit(np.cross(along, V(0, 1, 0))); long, wide, tail, edge = k['tail']
    for i in range(7): m = abs(i - 3); a = (i - 3) * k.get('fan', .09); w = unit(along * math.cos(a) + V(0, 1, 0) * math.sin(a)); out += feather(root + normal * m * .006, w, unit(np.cross(normal, w)) * -1, long - .010 * m, wide, tail, edge if m == 3 else None)
    # Legs. One of them may be up, with something in its toes.
    for y in (-1, 1):
        hip = mid + V(-.02 + s['step'] * y * .7, y * ry * .48, -rz * (.80 if k.get('walks') else .55)); toe = V(.012 + s['step'] * y, y * ry * .46, top + .010); r = k['shank']
        if s['legs'] == 1 and y == -1: toe = tip + V(-.028, -.012, -.105); knee = hip + V(.004, -.012, -.085)   # the joint of a raised leg points back and down
        else: knee = (hip + toe) / 2 + V(-.026 if k.get('walks') else -.012, 0, .010)
        out.append(tube([tuple(hip), tuple(knee), tuple(toe)], r, k['feet'], smooth=not (s['legs'] == 1 and y == -1))); held = s['legs'] == 1 and y == -1; out += [ball(r * 1.12, tuple(knee), k['feet'], n=14)] if held else []; out += foot(toe, V(1, y * -.05, 0), r * .75, k['feet'], k['toes'] * (.45 if held else 1), held or not k.get('walks'))
    if pose == 'own' and 'does' in k: out += k['does'](tip, H, R, camera)
    return out, top

# ---------------------------------------------------------------- bills. Each gives what it is made of, and where its point is
def pigeon(b, H, R):
    tip = b + H[0] * .058 - H[2] * .016
    return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .026 + H[2] * .002), tuple(b + H[0] * .034)], .0185, '#c8453b', tip=.85), tube([tuple(b + H[0] * .026), tuple(b + H[0] * .046 - H[2] * .002), tuple(tip)], .0175, '#f0a040', tip=.35)], tip
def curved(b, H, R):
    tip = b + H[0] * .098 - H[2] * .030; return [tube([tuple(b - H[0] * .02), tuple(b + H[0] * .035 + H[2] * .004), tuple(b + H[0] * .072 - H[2] * .008), tuple(tip)], .0165, '#23201f', tip=.22)], tip
def dagger(b, H, R):
    tip = b + H[0] * .150 + H[2] * .002
    return [tube([tuple(b - H[0] * .03 + H[2] * .010), tuple(b + H[0] * .06 + H[2] * .010), tuple(tip)], .0225, '#2b2b2f', tip=.16), tube([tuple(b - H[0] * .02 - H[2] * .010), tuple(b + H[0] * .06 - H[2] * .008), tuple(tip - H[0] * .010 - H[2] * .004)], .0170, '#c9b9a6', tip=.16)], tip
def shield(b, H, R):
    # Deep at the root, and it runs on up the forehead as a plate.
    tip = b + H[0] * .088 - H[2] * .030; red = '#d2382b'
    return [ball(.040, tuple(b + H[0] * .008 + H[2] * .002), red, (1.05, .62, 1.0)), tube([tuple(b + H[0] * .004), tuple(b + H[0] * .050 - H[2] * .008), tuple(tip)], .031, red, tip=.18),
            tube([tuple(b + H[0] * .010 + H[2] * .018), tuple(b - H[0] * .006 + H[2] * .050), tuple(b - H[0] * .040 + H[2] * .074)], .023, '#dc4a39', tip=.72)], tip
def flat(b, H, R):
    tip = b + H[0] * .078 - H[2] * .020; return [tube([tuple(b - H[0] * .02 + H[2] * .004), tuple(b + H[0] * .040 - H[2] * .006), tuple(tip)], .0215, '#35343a', tip=.72), ball(.0150, tuple(tip), '#35343a', (.9, 1.35, .55), rot=(0, 0, 0))], tip

def hook(b, H, R):
    # Yellow at the root, and the point turned down.
    tip = b + H[0] * .034 - H[2] * .034
    return [ball(.0165, tuple(b + H[0] * .002 + H[2] * .004), '#e3bf52', (1.05, .95, .85)), tube([tuple(b + H[0] * .004 + H[2] * .002), tuple(b + H[0] * .026 - H[2] * .003), tuple(b + H[0] * .036 - H[2] * .018), tuple(tip)], .0140, '#3a3638', tip=.25)], tip

# ---------------------------------------------------------------- what each does when nobody looks
def fruit(tip, H, R, camera): return [ball(.034, tuple(tip + H[0] * .010 - H[2] * .010), '#93324f'), ball(.006, tuple(tip + H[0] * .042 - H[2] * .012), '#4d2233', n=10)]
def shoot(tip, H, R, camera):
    c = tip + V(-.012, -.004, -.010); return [tube([tuple(c + V(-.03, 0, -.15)), tuple(c + V(-.012, 0, -.06)), tuple(c + V(.012, 0, .05))], .011, '#9cbf5c', tip=.5)] + [tube([tuple(c + V(-.012, 0, -.06)), tuple(c + V(d * .5, 0, .02)), tuple(c + V(d, 0, .05))], .007, '#7fa646', tip=.3) for d in (-.075, .075)]
def bells(tip, H, R, camera):
    """The golden flowers of the kowhai hang down in a bunch, and the bill goes in from below or from the side."""
    out = [tube([tuple(tip + V(.095, .03, .175)), tuple(tip + V(.045, .01, .150)), tuple(tip + V(-.02, 0, .13))], .012, '#7d6650', tip=.6)]
    for x, z, lean in ((-.030, .128, -.10), (.012, .134, .06), (.054, .146, -.04)):
        a = tip + V(x, .012, z); way = V(math.sin(lean), 0, -math.cos(lean)); out += [tube([tuple(a), tuple(a + way * .035)], .0055, '#8a9a4a'), ball(.016, tuple(a + way * .038), '#a9a24a'), tube([tuple(a + way * .036), tuple(a + way * .075), tuple(a + way * .125)], .0265, ('#f2c230', '#eab420')[int(x * 100) % 2], tip=.62), tube([tuple(a + way * .12), tuple(a + way * .148)], .009, '#f7dc6a', tip=.5)]
    return out

# ---------------------------------------------------------------- colours, the later over the earlier
def kereru(c):
    vest = (c['bz'] < .10 + c['soft'] + .45 * np.clip(c['bx'], 0, 1)) & ~c['wing'] & ~c['head'] & ~(c['neck'] & (c['up'] > .25)); bib = ~c['wing'] & ((c['up'] > .10 + c['soft']) & (c['bx'] > .1) | c['neck'])
    return ((~vest & ~c['wing'], '#7c5866'), (c['wing'], '#5f7f7d'), (c['wing'] & (c['bx'] < -.55), '#3f5a5c'), (c['wing'] & (c['bz'] > .30 + c['soft']), '#7c5866'), (vest, '#f6f0e2'), (bib, '#3f7a66'), (bib & (c['strokes'] > .62), '#35675c'), (c['head'], '#47786c'), (c['bx'] < -1.05, '#3b4a4c'))
def tui(c):
    lace = (c['neck'] | c['head'] & (c['f'] < -.45)) & (c['fore'] < .035) & (c['strokes'] > .50)
    return ((~c['wing'] & (c['bx'] < .1) & (c['bz'] > .1), '#5a463a'), ((c['bx'] > .15) & ~c['wing'], '#24606a'), (c['wing'], '#28384a'), (c['wing'] & (np.abs(c['bx'] - .10 + .3 * c['bz']) < .055), '#f4efe2'), (c['wing'] & (c['bx'] < -.55), '#1f5560'), (c['neck'], '#1f5358'), (c['head'], '#20484e'), (~c['wing'] & (c['strokes'] > .62) & (c['bx'] > -.4), '#1c4653'), (lace, '#e9eae0'))
def kingfisher(c):
    cap = c['head'] | c['neck'] & (c['u'] > -.30)
    band = cap & (np.abs(c['u'] - .06 - .10 * np.clip(-c['f'], 0, 1)) < .24)
    collar = (c['neck'] | c['head']) & (c['u'] < -.20); belly = ~c['wing'] & (c['bz'] < .22 + c['soft'] + .5 * np.clip(c['bx'], 0, 1))
    return ((~c['wing'], '#3f7f6b'), (c['wing'], '#2f8299'), (c['wing'] & (c['bz'] > .35 + c['soft']), '#3f7f6b'), (c['wing'] & (c['bx'] < -.55), '#246a86'), (belly, '#efc48a'), (belly & (c['bx'] > .45), '#f4d9ae'), (c['neck'], '#f7f0de'), (collar, '#f7f0de'), (cap & (c['u'] > .10), '#2f7470'), (band, '#25282b'), (c['head'] & (np.abs(c['u'] - .40) < .10) & (c['f'] > .55) & (c['w'] > .2), '#efc48a'))
def pukeko(c):
    front = (c['bx'] > -.15 + c['soft'] + .9 * np.clip(c['bz'], -1, 1)) & ~c['wing'] | c['neck']
    return ((front, '#3a50a8'), (c['wing'], '#262833'), (c['wing'] & (c['bx'] > .05 + c['soft']) & (c['bz'] < .30), '#3f62b0'), (front & (c['strokes'] > .60), '#32459a'), (c['neck'] & (c['up'] > .62 + c['soft']), '#22242e'), (c['head'], '#22242e'), (c['thigh'], '#2b3468'), ((c['bx'] < -.80) & (c['bz'] < .05), '#f6f1e4'))
def drake(c):
    grey = c['strokes'] > .50
    return ((grey, '#57585c'), (c['wing'], '#4d4e53'), (c['wing'] & (c['bz'] > -.10 + c['soft']) & (c['bx'] > -.45), '#3b3a40'), (c['wing'] & (c['bx'] < -.25) & (c['bz'] < .0), '#2f7a5c'), (c['wing'] & (c['bx'] < -.62), '#b5673a'), (c['thigh'] | (c['bx'] < -.85), '#a9592f'), (c['neck'], '#2f2f35'), (c['neck'] & (c['up'] > .5), '#26272d'), (c['head'], '#26292e'))
def duck(c):
    return ((c['strokes'] > .50, '#8a4526'), (c['wing'], '#7a5a4c'), (c['wing'] & (c['bz'] < .22) & (c['bx'] > -.35), '#f3efe4'), (c['wing'] & (c['bx'] < -.28) & (c['bz'] < .05), '#2f7a5c'), (c['wing'] & (c['bx'] < -.62), '#4a4147'), (c['neck'] & (c['up'] > .48 + c['soft']), '#f8f4ea'), (c['head'], '#f8f4ea'))

def harrier(c):
    # A round face, paler than the hood, with a dark rim: it listens for what moves in the grass.
    disc = c['head'] & (c['f'] > .28); rim = c['head'] & (np.abs(c['f'] - .22) < .09); under = ~c['wing'] & (c['bz'] < .20 + c['soft'] + .45 * np.clip(c['bx'], 0, 1))
    return ((~c['wing'], '#6b4d38'), (c['wing'], '#5d4231'), (c['wing'] & (c['strokes'] > .55), '#46322a'), (c['wing'] & (c['bx'] > .20) & (c['bz'] < .25 + c['soft']), '#7f5c40'), (under | c['neck'] & (c['fore'] > .01), '#c99f72'), ((under | c['neck']) & (c['strokes'] > .42), '#7a5239'), (c['head'], '#7a5840'), (rim, '#553c2e'), (disc, '#b08a66'), (c['bx'] < -1.0, '#e6d6b8'))

KINDS = {
    'kereru': dict(up=dict(look=-.36, nod=.10), body=(.205, .148, .150), head=.070, neck=(.070, .185), thick=(.92, .95), pitch=.62, leg=.050, top=.085, coat='#f6f0e2', paint=kereru, bill=pigeon, eyes=.0225, iris='#b8483a', tail=(.225, .046, '#36474a', '#36474a'), fan=.07, lift=.10, shank=.0115, feet='#c4434a', toes=.060, does=fruit, wing=1.20, own=dict(nod=.05)),
    'tui': dict(up=dict(look=-.04, nod=.10), body=(.180, .112, .112), head=.066, neck=(.085, .145), thick=(.92, .95), pitch=.42, leg=.070, top=.085, coat='#26444c', paint=tui, bill=curved, eyes=.0210, iris='#6a4430', tail=(.245, .040, '#1f4a56', '#1f4a56'), fan=.08, shank=.0100, feet='#3a3634', toes=.058, does=bells, own=dict(neck=(.150, .095), nod=.12, pitch=.22)),
    'kingfisher': dict(up=dict(look=-.04, nod=.10), body=(.150, .112, .118), head=.088, neck=(.050, .148), thick=(.98, .98), long=1.14, pitch=.66, leg=.026, top=.20, coat='#efc48a', paint=kingfisher, bill=dagger, eyes=.0235, tail=(.125, .030, '#2f7f9c', '#2a6f8c'), fan=.05, shank=.0090, feet='#6a5a50', toes=.045, own=dict(pitch=-.30, neck=(.135, .045), nod=-.62, open=.55)),
    'pukeko': dict(body=(.205, .145, .150), head=.066, neck=(.110, .230), thick=(.80, .90), pitch=.14, leg=.215, coat='#2c2e3a', paint=pukeko, bill=shield, eyes=.0220, iris='#c8553a', eye=(.42, .86, .10), tail=(.130, .040, '#22242e', '#22242e'), lift=.45, shank=.0165, feet='#d0694a', toes=.150, walks=True, does=shoot, own=dict(neck=(.120, .190), nod=-.42, legs=1, step=0), away=dict(step=.11)),
    'drake': dict(body=(.235, .150, .148), head=.068, neck=(.090, .235), thick=(.74, .84), pitch=.10, leg=.130, coat='#44454a', paint=drake, bill=flat, eyes=.0200, iris='#7a5a44', tail=(.120, .042, '#242429', '#242429'), shank=.0150, feet='#4a4a4e', toes=.085, walks=True),
    'duck': dict(body=(.222, .145, .142), head=.066, neck=(.085, .225), thick=(.74, .84), pitch=.10, leg=.125, coat='#a4552f', paint=duck, bill=flat, eyes=.0180, tail=(.115, .040, '#242429', '#242429'), shank=.0145, feet='#4a4a4e', toes=.085, walks=True, own=dict(neck=(.220, -.035), nod=-.54, pitch=-.10), away=dict(look=.10)),
    'harrier': dict(body=(.190, .128, .130), head=.074, neck=(.055, .150), thick=(.95, .98), long=1.02, pitch=.80, leg=.060, top=.20, coat='#6b4d38', paint=harrier, bill=hook, eyes=.0200, iris='#d9b24a', eye=(.66, .60, .12), tail=(.250, .044, '#7a5b43', '#8c6b50'), fan=.05, shank=.0130, feet='#e0b84c', toes=.062, wing=1.45, up=dict(pitch=.42, neck=(.095, .105), tall=0)),
}

def glide(camera):
    """The harrier low over the grass: wings held up in a shallow V, tail half open, and its face down to the ground."""
    B = turn(np.eye(3), y=.02); rise = .50; mid = V(0, 0, .42); skull = mid + V(.195, 0, .022); H = turn(np.eye(3), z=-.12, y=-.34 - rise); R = .070; k = KINDS['harrier']
    solids = [egg(mid, (.185, .082, .080), B, k=.05), limb(mid + V(.10, 0, .01), skull, .066, .058, k=.05, tag=3), egg(skull, (R * 1.02, R * .94, R * .95), H, k=.035, tag=1), limb(mid - V(.10, 0, 0), mid - V(.23, 0, -.005), .050, .026, k=.04)]
    lift = math.radians(20); out = []
    for y in (-1, 1):
        arm = V(0, y * math.cos(lift), math.sin(lift)); a = mid + V(.055, y * .050, .035); wrist = a + arm * .215 + V(.030, 0, 0); solids.append(limb(a, wrist, .036, .022, k=.03, tag=2))
        # Ten feathers of the hand, the outer ones apart like fingers, and nine of the arm, which point back.
        up = unit(np.cross(V(1, 0, 0), arm)) * y
        for i in range(19):
            hand = i < 9; t = i / 8 if hand else (i - 9) / 9
            if hand: a2 = math.radians(4 + 78 * t); way = unit(arm * math.cos(a2) - V(1, 0, 0) * math.sin(a2)); root = wrist - arm * .012 * i * .5; long = .270 - .085 * t; wide = .022 + .010 * t
            else: way = unit(-V(1, 0, 0) + arm * (.10 - .10 * t)); root = wrist + (a - wrist) * (.10 + .90 * t) - V(.01, 0, 0); long = .190 - .010 * t; wide = .032
            for s in (-1, 1): out += feather(root - up * .0016 * i, way, unit(np.cross(up, way)), long, wide * s, '#7a5b43' if i % 2 else '#6b4d38', '#5a4131')
    def paint(p, tags):
        h = (p - skull) @ H.T / R; b = (p - mid); st = ripple(b * V(.30, 1, 1), .034, 3); head = tags == 1; belly = (b[:, 2] < .012) & (tags != 2)
        return pick(len(p), '#6b4d38', (belly, '#c99f72'), (belly & (st > .42), '#7a5239'), ((tags == 2) & (st > .5), '#4d382c'), (b[:, 0] < -.150, '#e6d6b8'), (head, '#7a5840'), (head & (np.abs(h[:, 0] - .22) < .09), '#553c2e'), (head & (h[:, 0] > .28), '#b08a66'))
    out = [carve(solids, paint, fine=.0044)] + eyes(solids, skull, H, R, k['eye'], .0190, camera, k['iris'], k=.035) + hook(surface(solids, skull, unit(H[0] - H[2] * .12), .035)[0], H, R)[0] + out
    for i in range(9): d = i - 4; a = d * .115; way = unit(V(-math.cos(a), math.sin(a), .02)); [out.extend(feather(mid - V(.200, 0, 0) - V(0, 0, .0016 * abs(d)), way, unit(np.cross(V(0, 0, 1), way)), .235, .026 * s, '#8c6b50' if i % 2 else '#a07d5e', '#6b4d38')) for s in (-1, 1)]
    # It hangs in the wind with its breast a little up, so that the width of the wings is seen, and leans into a turn.
    e = group(out); e.matrix_basis = Matrix.Translation(mid) @ Matrix.Rotation(-rise, 4, 'Y') @ Matrix.Rotation(.10, 4, 'X') @ Matrix.Translation(-Vector(mid)); return [e], 0

def one(who):
    def make(pose, camera):
        if who == 'harrier' and pose == 'own': return glide(camera)
        out, top = bird(KINDS[who], pose, camera)
        if who == 'tui':
            # Two white tufts at the throat, curled like a parson's bands.
            k = KINDS[who]; s = dict(pitch=k['pitch'], neck=k['neck'], tilt=0, tall=0) | PERCH[pose] | k.get(pose, {}); B = turn(np.eye(3), y=s['pitch']); rx, ry, rz = k['body']; mid = V(0, 0, top + k['leg'] + rz * .75); skull = mid + B[0] * rx * .52 + B[2] * .008 + V(s['neck'][0], 0, s['neck'][1] + s['tall']); H = turn(np.eye(3), z=s['look'], y=s['nod'] * .4, x=s['tilt'])
            for y in (-1, 1): c = skull + H[0] * .050 + H[1] * y * .024 - H[2] * .072; out += [ball(.0225, tuple(c), '#fbf8ee', (1, .9, 1.15), rough=.14, size=.35, seed=y + 2), ball(.0165, tuple(c - H[2] * .024 + H[0] * .004), '#fbf8ee', (1, .9, 1.1), rough=.16, size=.35, seed=y + 5)]
        return out, top
    return make

def pair(pose, camera):
    """They stay together for years, and are hardly ever seen apart: he has the dark head, she the white one."""
    side = unit(np.cross(V(0, 0, 1), camera)); far = unit(V(-camera[0], -camera[1], 0)); him, _ = bird(KINDS['drake'], pose, camera); her, _ = bird(KINDS['duck'], pose, camera); a, b = -side * .20 + far * .26, side * .20 - far * .10
    return [group(him, tuple(a)), group(her, tuple(b))], 0

def perch(who, pose):
    """The harrier leaves its post when it hunts. Under it there is grass."""
    if not (who == 'harrier' and wild.STANCE[pose] == 'own'): return post(0)
    r = random.Random(4)
    for i in range(64):
        x, y = r.uniform(-.40, .40), r.uniform(-.10, .10); x = -.40 + .8 * i / 63; h = r.uniform(.07, .15) * (1.15 - abs(x)); d = r.uniform(-.04, .05); tube([(x, y, 0), (x + d * .4, y, h * .6), (x + d, y, h)], .0105, r.choice(('#7d9a45', '#94ae5a', '#a9b565')), tip=.3)

def post(turned):
    """The post of a fence, with two splits, and grass round its foot."""
    cyl(.088, .195, (0, 0, 0), '#a58762', r2=.082, n=24); cyl(.082, .006, (0, 0, .195), '#cdb086', n=24)
    for x, z in ((-.03, .15), (.035, .10)): tube([(x, -.086, z), (x + .008, -.088, z * .5), (x - .004, -.090, .01)], .0045, '#5b4636', tip=.4)
    for i in range(16): a = math.pi * (1 + i / 15); x, y = .096 * math.cos(a), .096 * math.sin(a); tube([(x, y, 0), (x * 1.15, y * 1.15, .035 + .02 * (i % 3)), (x * 1.5, y * 1.4, .055 + .025 * (i % 3))], .0075, ('#7d9a45', '#94ae5a')[i % 2], tip=.3)

def stake(out):
    """An old post in the grass, for a bird that sits on the land and not before the camera. It is drawn first and the bird over it, 120 of 520 higher, so that the branch lies on its top. The shadow is that of the post and the bird: that of the branch would be a mere line."""
    path = f'{out}/wild-post.png'; prints = []
    for whole in (False, True):
        reset(); wild.stage(wild.SIZE, wild.SIZE, wild.SIZE / 2, wild.FOOT, px=256, elev=math.radians(wild.HIGH), azim=90, scale=3, sun=(-.75, 1.0, 2.0)); wide, high = .094, .272
        cyl(wide, high, (0, 0, 0), '#988467', r2=wide * .93, n=20); cyl(wide * .93, .006, (0, 0, high), '#c9b592', n=20)
        for x, z, low in ((-.045, high - .01, .09), (.034, .20, .03), (-.004, .13, .02), (.060, high - .01, .19)): y = -math.sqrt(wide * wide - x * x); tube([(x, y, z), (x + .006, y - .001, (z + low) / 2), (x - .003, y - .001, low)], .0055, '#5b4636', tip=.4)
        for i in range(19): a = math.pi * (1 + i / 18); x, y = wide * 1.08 * math.cos(a), wide * 1.08 * math.sin(a); tube([(x, y, 0), (x * 1.15, y * 1.15, .035 + .02 * (i % 3)), (x * 1.5, y * 1.4, .055 + .025 * (i % 3))], .0095, ('#7d9a45', '#94ae5a')[i % 2], tip=.3)
        if whole: ball(.15, (0, 0, .50), '#988467', (1, .9, 1.2))
        wild.pull(path, wild.SIZE, wild.SIZE, spp=48, seed=4, line=2, outline=3, pitch=9, hatch=.8, shadow=.42); prints.append(np.asarray(wild.Image.open(path).convert('RGBA')))
    # Of the bird only the shadow is kept, which lies on the grass, well below it.
    old, new = prints; rows = np.arange(old.shape[0])[:, None] > old.shape[0] * .70; dark = rows & (old[..., 3] < 160) & (new[..., 3] < 160) & (new[..., 3] > old[..., 3])
    wild.Image.fromarray(np.where(dark[..., None], new, old)).resize((wild.LARGE, wild.LARGE), wild.Image.LANCZOS).save(path)

turns = lambda **k: {'face': .95, 'face-doing': .94, 'away': -1.00, 'away-doing': -1.05, 'wary': 1.00} | k
wild.WHO |= {'kereru': (one('kereru'), 268, turns()), 'tui': (one('tui'), 256, turns()), 'kingfisher': (one('kingfisher'), 292, turns()), 'pukeko': (one('pukeko'), 230, turns(**{'away-doing': -.86})), 'shelduck': (pair, 182, turns(face=.80)),
    'harrier': (one('harrier'), 268, turns(**{'face': 1.10, 'face-doing': 1.20, 'away-doing': -1.05, 'wary': 1.12}))}
wild.GROUND |= {'pukeko', 'shelduck'}; wild.SEAT |= {'kereru': wild.twig, 'tui': wild.twig, 'kingfisher': post, 'harrier': perch}

if __name__ == '__main__':
    for a in sys.argv[2:]: wild.together(sys.argv[1]) if a == 'sheet' else stake(sys.argv[1]) if a == 'post' else wild.picture(sys.argv[1], *a.split('-', 1))
