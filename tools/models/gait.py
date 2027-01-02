"""How each of the wild visitors moves: its five rests, what lies between them, and its small movements. moving.py prints and packs them, and has the kangaroo and the fantail.

A pose is a dict of numbers for the model. Feet that stand keep their place on the ground whatever the body does over them: each has a heading of its own, tl and tr, and a height, ul and ur.
What each kind does, and where that was read, is in docs/plans/looks.md.
"""
import json, math
import numpy as np
from press import *
import birds, bush, causse, wild
from wild import HIGH
from companions import V, seen_from, unit

ease = lambda t: t * t * (3 - 2 * t)
part = lambda t, a, b: ease(min(1, max(0, (t - a) / (b - a))))    # a part of the body that moves only from a to b of the way
bow = lambda t, a=0, b=1: math.sin(math.pi * min(1, max(0, (t - a) / (b - a))))    # up and down again
def move(a, b, when):
    """Between two poses, every number with its own share of the way."""
    return {k: a[k] + (b[k] - a[k]) * (when[k] if k in when else when['all']) for k in a if k != 'shut'}
def add(a, **by): return a | {k: a[k] + v for k, v in by.items()}
def spin(t): return np.array([[math.cos(t), math.sin(t), 0], [-math.sin(t), math.cos(t), 0], [0, 0, 1]])   # for rows: v @ spin(t) is v turned by t

def rests(kind, front, back, same=False):
    """The five rests of a bird, the three that look to us with one heading and the two that look away with the other, so that its feet stay. same turns the head until it looks where it does in the still."""
    k = birds.KINDS[kind]; out = {}
    for name, stance in wild.STANCE.items():
        s = dict(pitch=k['pitch'], neck=k['neck'], tilt=0, step=0, open=0, legs=2, tall=0) | (birds.WALK if k.get('walks') else birds.PERCH)[stance] | k.get(stance, {}); turned = back if name.startswith('away') else front
        s |= dict(nx=s['neck'][0], nz=s['neck'][1], raised=1. if s['legs'] == 1 else 0., lift=k.get('lift', 0), fan=k.get('fan', .09), wag=0, puff=0, hop=0, turned=turned, tl=turned, tr=turned, ul=0, ur=0, hold=float(stance == 'own')); del s['neck'], s['legs']; s['look'] += turned - wild.WHO[kind][2][name] if same else 0; out[name] = s
    return out
def build(kind, s, at=(0, 0, 0), **more):
    """Puts a bird in its pose on the ground. Returns the way from its body to the picture, for what it holds."""
    k = birds.KINDS[kind]; top = k.get('top', 0); q = dict(s) | dict(neck=(s['nx'], s['nz'])) | more
    q['feet'] = {y: (V(.012 + s['step'] * y, y * k['body'][1] * .46, top + .010) @ spin(s['turned'] - t) + V(0, 0, u), V(1, y * -.05, 0) @ spin(s['turned'] - t)) for y, t, u in ((1, s['tl'], s['ul']), (-1, s['tr'], s['ur']))}
    if 'mx' in s and s['mx'] is not None and not s.get('own'): q['meal'] = (s['mx'], s['my'], s['mz'])
    objects, _ = birds.one(kind)(q, seen_from(s['turned'], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); g.location = tuple(V(*at) + V(0, 0, s['hop']))
    out = lambda p: V(*p) @ spin(-s['turned']) + V(*at) + V(0, 0, s['hop']); build.tip = out(birds.bird.tip); return out

def over(s, by, face=.8):
    """The body turns over its feet, which stay, and the head mostly stays with what it watches."""
    return s | dict(turned=s['turned'] + by, look=s['look'] + by * face)
def round_by_steps(a, b, t, high=.045, lead=.45):
    """Round on the spot: the head goes first, the inner foot opens the way, and the other follows."""
    s = move(a, b, dict(all=ease(t), turned=part(t, .08, .95), tl=part(t, .05, .52), tr=part(t, .48, .97), look=part(t, .35, 1))); s['ul'], s['ur'] = high * bow(t, .05, .52), high * bow(t, .48, .97); s['look'] += lead * bow(t, 0, .7); return s
def round_by_hop(a, b, t, high, open=0, fan=0, lead=.5, crouch=.05):
    """Round in one hop, so that no foot slides: it sinks, springs, and is round when it lands."""
    air = part(t, .18, .84); s = move(a, b, dict(all=ease(t), turned=air, tl=air, tr=air, look=part(t, .40, 1))); up = bow(t, .18, .84)
    s['look'] += lead * bow(t, 0, .65); s['hop'] = high * up; s['open'] += open * up; s['fan'] += fan * up; s['pitch'] -= crouch * (bow(t, 0, .3) + bow(t, .78, 1)); s['nz'] -= .3 * crouch * (bow(t, 0, .3) + bow(t, .78, 1)); return s
def glance(f, k, a, side, steps, tilt=0, nod=0, name='g'):
    for i, t in enumerate(steps): f[f'{k}:{name}{i+1}'] = add(a, look=side * t, tilt=tilt * t, nod=nod * t)
there = lambda k, name, n, hold: [[f'{k}:{name}{i}', 1] for i in range(1, n)] + [[f'{k}:{name}{n}', hold]] + [[f'{k}:{name}{i}', 1] for i in range(n - 1, 0, -1)]
# The camera stays for 24 steps with a moment. The longest way there takes 7 of them and the longest pause 6, so a small movement of a busy animal has 11 at most, or it is never seen after some ways.
def line(k, *steps): return [[k if n == '' else f'{k}:{n}', t] for n, t in steps]

def sward(points, seed=5, tall=1):
    """A tuft to graze on at each of them, of blades that bend out from one root. They always stand there, so that no grass comes out of nothing."""
    r = np.random.default_rng(seed)
    for p in points:
        for i in range(9): a = i * 2.4; out = V(math.cos(a), math.sin(a), 0) * r.uniform(.03, .075); up = tall * r.uniform(.075, .125); q = V(p[0], p[1], 0) + out * .35; tube([tuple(q), tuple(q + out * .25 + V(0, 0, up * .6)), tuple(q + out + V(0, 0, up))], .011, ('#7f9f4a', '#98b75a', '#aac468')[i % 3], tip=.3)
TIPS = {}
def tips(who, poses, own=False):
    """Where its bill is in these poses, in the picture or from its own body. They are built for that, and cleared away."""
    if (who, *poses) not in TIPS:
        at = TIPS[who, *poses] = {}
        for n, s in poses.items(): reset(); PLACE[who.split()[0]](s); at[n] = birds.bird.tip if own else build.tip
    return TIPS[who, *poses]

# ---------------------------------------------------------------- the New Zealand pigeon: heavy and slow, sits for hours, swallows its berries whole
def kereru():
    R = rests('kereru', .95, -1.0); R['face-doing']['look'] = .40; f = {k: dict(v) for k, v in R.items()}
    for k, side in (('face', -.62), ('away', .50)):
        f[f'{k}:b1'], f[f'{k}:b2'] = add(R[k], puff=.030, pitch=.006), add(R[k], puff=.058, pitch=.012); glance(f, k, R[k], side, (.25, .72, 1), -.06)
        # It bends down to the berries, has one, holds it clear of its face, throws its head back, and it is gone.
        d = R[f'{k}-doing']; down = add(d, look=-.52 * (k == 'face')); f[f'{k}-doing:d1'] = add(down, pitch=-.14, nx=.025, nz=-.035, nod=-.16, hold=-1); f[f'{k}-doing:d2'] = add(down, pitch=-.28, nx=.050, nz=-.075, nod=-.34, hold=-1, lift=.10); f[f'{k}-doing:d3'] = add(down, pitch=-.28, nx=.050, nz=-.075, nod=-.34, lift=.10); f[f'{k}-doing:d4'] = add(d, look=-.16 * (k == 'face'), pitch=-.13, nx=.025, nz=-.035, nod=-.14)
        f[f'{k}-doing:u1'] = add(d, nz=.012, nod=.24); f[f'{k}-doing:u2'] = add(d, nz=.022, nod=.46, hold=-.5); f[f'{k}-doing:u3'] = add(d, nz=.006, nod=.20, hold=-1, puff=.03)
    for k in ('face', 'wary'): f[f'{k}:shut'] = R[k] | dict(shut=True)
    f['wary:n1'], f['wary:n2'] = add(R['wary'], nz=-.018, nod=-.05), add(R['wary'], nz=.010, nod=.03)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_hop(R['face'], R['away'], i / 7, .050, .22, .07, crouch=.12)
    for i, t in enumerate((.45, 1.08)): f[f'face>wary:{i+1}'] = move(R['face'], R['wary'], dict(all=t))
    eat = lambda k: line(k, ('u1', 1), ('u2', 2), ('u3', 2), ('d1', 1), ('d2', 1), ('d3', 2), ('d4', 1)); breathe = lambda k: line(k, ('b1', 3), ('b2', 5), ('b1', 3))
    small = {'face': [there('face', 'g', 3, 9), breathe('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 8), breathe('away')], 'face-doing': [eat('face-doing')], 'away-doing': [eat('away-doing')], 'wary': [line('wary', ('n1', 1), ('n2', 2)), line('wary', ('', 5), ('shut', 2))]}
    return f, small, {f'{k}>{k}-doing': [f'{k}-doing:d{i}' for i in range(1, 5)] for k in ('face', 'away')}
def berries():
    """A few of them on the twig, where it bends down to."""
    f, _, _ = kereru(); t = tips('kereru', {k: f[f'{k}-doing:d3'] for k in ('face', 'away')}); return lambda: [wild.twig(0)] + [ball(.027, tuple(p + V(x, y, z)), c) for p in t.values() for x, y, z, c in ((.050, .0, -.010, '#93324f'), (.020, .02, -.048, '#7d2a44'), (.078, -.01, -.046, '#a23c58'))] + [tube([tuple(p + V(.05, 0, -.02)), tuple(p + V(.06, 0, -.07)), (p[0] + .05, 0, .06)], .007, '#8a6a4c') for p in t.values()]

# ---------------------------------------------------------------- the kingfisher: a hunched shape that waits, bobs, and looks straight down
def kingfisher():
    R = rests('kingfisher', .95, -1.0); f = {k: dict(v) for k, v in R.items()}
    for k, side in (('face', -.50), ('away', .60)):
        a = R[k]; f[f'{k}:n1'], f[f'{k}:n2'] = add(a, nz=-.026, nod=-.07, pitch=-.05), add(a, nz=.014, nod=.06); glance(f, k, a, side, (.45, 1), -.05); f[f'{k}:t1'] = add(a, lift=.26); f[f'{k}:t2'] = add(a, lift=.50)
        d = R[f'{k}-doing']; f[f'{k}-doing:c1'] = add(d, pitch=-.07, nx=.008, nz=-.016, open=.05, lift=.14); f[f'{k}-doing:c2'] = add(d, pitch=.05, nz=.010, open=-.05); f[f'{k}-doing:g1'] = add(d, look=.26, tilt=.10)
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = add(move(a, d, dict(all=ease(t), pitch=part(t, 0, .85), nz=part(t, .1, .9), nod=part(t, .2, 1), open=part(t, .25, 1))), hop=0)
    for k in ('face', 'wary'): f[f'{k}:shut'] = R[k] | dict(shut=True)
    for i in range(1, 6): f[f'face>away:{i}'] = round_by_hop(R['face'], R['away'], i / 6, .075, .42, .10, crouch=.10)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(R['face'], R['wary'], dict(all=t))
    bob = lambda k: line(k, ('n1', 1), ('n2', 1), ('', 3), ('n1', 1), ('n2', 1)); tail = lambda k: line(k, ('t1', 1), ('t2', 1), ('t1', 2)); aim = lambda k: line(k, ('c1', 2), ('c2', 1), ('', 2), ('c1', 1), ('c2', 1)); look = lambda k: line(k, ('g1', 5))
    return f, {'face': [bob('face'), there('face', 'g', 2, 9), tail('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 2, 8), bob('away'), tail('away')], 'face-doing': [aim('face-doing'), look('face-doing')], 'away-doing': [aim('away-doing'), look('away-doing')], 'wary': [line('wary', ('', 7), ('shut', 2))]}, {}

# ---------------------------------------------------------------- the paradise shelducks: she grazes, he keeps watch, and neither is ever far
HIS, HERS = (-.20, .26, 0), (.20, -.10, 0)
def both(s): build('drake', s[0], HIS); build('duck', s[1], HERS)
def shelduck():
    a, b = rests('drake', .88, -1.0), rests('duck', .88, -1.0); f = {k: (a[k], b[k]) for k in a}; him = lambda k, **by: (add(a[k], **by), b[k]); her = lambda k, **by: (a[k], add(b[k], **by))
    for k in ('face', 'away'):
        side = -.60 if k == 'face' else .55
        for i, t in enumerate((.3, .8, 1)): f[f'{k}:g{i+1}'] = her(k, look=side * t, tilt=-.05 * t)
        f[f'{k}:h1'], f[f'{k}:h2'] = him(k, nz=.022, nod=.16), him(k, nz=-.020, nx=.010, nod=-.12)   # he pumps his head
        f[f'{k}:w1'], f[f'{k}:w2'] = him(k, wag=.34), him(k, wag=-.34)
        d = f'{k}-doing'; f[f'{d}:c1'], f[f'{d}:c2'] = her(d, nz=-.016, nod=-.06, nx=.008), her(d, nz=.020, nod=.05, nx=-.014); f[f'{d}:m1'], f[f'{d}:m2'] = her(d, look=.18, nz=.012), her(d, look=.34, nz=-.006)
        for i, t in enumerate((.5, 1)): f[f'{d}:g{i+1}'] = him(d, look=-side * .9 * t)
        for i in range(1, 5): t = i / 5; f[f'{k}>{d}:{i}'] = (move(a[k], a[d], dict(all=ease(t))), move(b[k], b[d], dict(all=ease(t), pitch=part(t, 0, .8), nx=part(t, 0, .75), nz=part(t, .12, 1), nod=part(t, .15, 1))))
    f['face:shut'] = tuple(x['face'] | dict(shut=True) for x in (a, b)); f['wary:shut'] = tuple(x['wary'] | dict(shut=True) for x in (a, b)); f['wary:g1'] = him('wary', look=.30)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = (round_by_steps(a['face'], a['away'], min(1, t * 1.15), .040), round_by_steps(b['face'], b['away'], max(0, (t - .13) / .87), .040))
    for i, t in enumerate((.35, .75, 1)): f[f'face>wary:{i+1}'] = (move(a['face'], a['wary'], dict(all=min(1.1, t * 1.5))), move(b['face'], b['wary'], dict(all=max(0, t * 1.55 - .5))))
    nibble = lambda k: line(k, ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 1)); on = lambda k: line(k, ('m1', 1), ('m2', 3), ('m1', 1), ('m2', 2), ('m1', 1)); watch = lambda k: line(k, ('g1', 1), ('g2', 6), ('g1', 1)); wag = lambda k: line(k, ('w1', 1), ('w2', 1), ('w1', 1), ('w2', 1)); nods = lambda k: line(k, ('h1', 1), ('h2', 1), ('h1', 1), ('h2', 1))
    return f, {'face': [there('face', 'g', 3, 6), nods('face'), wag('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 6), wag('away'), nods('away')], **{k: [nibble(k), on(k), watch(k), nibble(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 4), ('g1', 6)), line('wary', ('shut', 2))]}, {}
def meadow(who, kinds): return lambda: (lambda t: lambda: sward([V(p[0] - .02, p[1], 0) for p in t.values()]))(tips(who, {k: kinds()[0][k] for k in ('face-doing', 'away-doing')}))

# ---------------------------------------------------------------- the tui: quick and never long still. It bows to the flowers, drinks, and looks who else comes to them
def tui():
    R = rests('tui', .95, -1.0); f = {}
    for k, s in R.items(): f[k] = s | dict(hold=0)
    for k in ('face', 'away'):
        # It leans out until the bill is in the flowers: two tries are near enough.
        d = f[f'{k}-doing'] = f[f'{k}-doing'] | dict(pitch=.16)
        for _ in range(2): p = tips('tui', {json.dumps(d): d})[json.dumps(d)]; d['nx'] += (SPRAY[0] - p[0]) / math.sin(abs(d['turned'])); d['nz'] += SPRAY[2] - p[2] - p[1] * math.tan(math.radians(HIGH))   # what is nearer to us is seen lower
    for k, side in (('face', -.70), ('away', .55)):
        a, d = f[k], f[f'{k}-doing']; glance(f, k, a, side, (.55, 1), -.08); glance(f, k, a, -side * .45, (1,), .22, .05, 'q'); f[f'{k}:p1'], f[f'{k}:p2'] = add(a, puff=.07, nz=-.010, lift=.10), add(a, puff=.11, nz=-.018, lift=.22, wag=.20)   # it shakes itself out
        # It drinks: draws back a little, puts the bill in again, a little deeper.
        f[f'{k}-doing:c1'], f[f'{k}-doing:c2'] = add(d, nx=-.022, nz=.004, nod=.05), add(d, nx=.007, nz=.012, nod=.07, pitch=.03); f[f'{k}-doing:b1'] = add(d, nx=-.055, nz=.020, look=side * .45, tilt=-.10, pitch=.05)
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), pitch=part(t, 0, .75), nz=part(t, 0, .7), nx=part(t, .15, .95), nod=part(t, .3, 1)))
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:n1'] = add(f['wary'], nz=-.016, tilt=.16)
    for i in range(1, 6): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 6, .060, .30, .09, crouch=.10)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    sip = lambda k: line(k, ('c1', 1), ('c2', 2), ('', 1), ('c1', 1), ('c2', 3)); up = lambda k: line(k, ('c1', 1), ('b1', 6), ('c1', 1)); look = lambda k: there(k, 'g', 2, 6) + line(k, ('', 1), ('q1', 5)); shake = lambda k: line(k, ('p1', 1), ('p2', 1), ('p1', 1), ('p2', 1), ('p1', 2))
    return f, {'face': [look('face'), shake('face'), line('face', ('shut', 2))], 'away': [look('away'), shake('away')], **{k: [sip(k), up(k), sip(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('n1', 5)), line('wary', ('shut', 2))]}, {}
SPRAY = V(.340, 0, .305)   # where the bill goes in. A spray of the kowhai bends over from the twig, far enough away for the bird to sit up beside it
def blossom(): return [wild.twig(0, ((.25, .09, -1.2), (-.24, .062, .7))), *birds.bells(SPRAY, None, None, None)[1:], tube([(.27, .01, .07), (.405, .02, .20), (.435, .025, .37), (.405, .02, .465), (.34, .01, .455), (.30, .01, .435)], .013, '#7d6650', smooth=True, tip=.6)]

# ---------------------------------------------------------------- the pukeko: flicks the white under its tail at every step, and holds its food in one foot, as a parrot does
def pukeko():
    R = rests('pukeko', .90, -1.0); f = {k: dict(v) for k, v in R.items()}
    for k, side in (('face', -.55), ('away', .55)):
        a, d = f[k], f[f'{k}-doing']; m = tips('pukeko', {k: d}, True)[k]; d |= dict(mx=m[0], my=m[1], mz=m[2])
        for n in (k, 'wary'): f[n] |= dict(mx=m[0], my=m[1], mz=m[2])
        a = f[k]; f[f'{k}:f1'], f[f'{k}:f2'] = add(a, lift=.55), add(a, lift=-.15); glance(f, k, a, side, (.5, 1)); f[f'{k}:n1'], f[f'{k}:n2'] = add(a, nx=.030, nz=-.012), add(a, nx=-.014, nz=.008)
        # It bites off a piece of what the foot holds, and chews with its head up.
        f[f'{k}-doing:c1'], f[f'{k}-doing:c2'] = add(d, nod=.16, nz=.022, nx=-.008), add(d, nod=-.10, nz=-.014, nx=.006); f[f'{k}-doing:u1'] = add(d, nod=.34, nz=.050, nx=-.020, look=side * .3); f[f'{k}-doing:u2'] = add(f[f'{k}-doing:u1'], nod=-.07, nz=-.006)
        # Down to the reeds, pulls one out, and the foot takes it.
        low = a | dict(pitch=a['pitch'] - .42, nx=.215, nz=-.055, nod=-.72, look=-.10, tilt=0, lift=.62, step=d['step'], hold=0); rise = lambda t: move(low, d, dict(all=t, raised=part(t, .30, 1), nx=part(t, 0, .8)))
        f[f'{k}>{k}-doing:1'] = move(a, low, dict(all=.38, lift=1)); f[f'{k}>{k}-doing:2'] = move(a, low, dict(all=.82)); f[f'{k}>{k}-doing:3'] = low; f[f'{k}>{k}-doing:4'] = rise(.34) | dict(hold=1, own=1); f[f'{k}>{k}-doing:5'] = rise(.72) | dict(hold=1, own=1)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:f1'] = add(f['wary'], lift=.50)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = round_by_steps(f['face'], f['away'], t, .085); f[f'face>away:{i}']['lift'] += .5 * (i in (2, 5))
    for i, t in enumerate((.45, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    flick = lambda k: line(k, ('f1', 1), ('f2', 1), ('f1', 1), ('', 2), ('f1', 1), ('f2', 1)); bite = lambda k: line(k, ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 1), ('c1', 1)); pull = lambda k: line(k, ('c1', 1), ('u1', 2), ('u2', 1), ('u1', 1), ('u2', 1), ('u1', 2), ('c1', 1)); nods = lambda k: line(k, ('n1', 1), ('n2', 1), ('', 1))
    return f, {'face': [flick('face'), there('face', 'g', 2, 7), nods('face') + flick('face'), line('face', ('shut', 2))], 'away': [flick('away'), there('away', 'g', 2, 7), flick('away')], **{k: [pull(k), bite(k), pull(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 4), ('f1', 1), ('', 3), ('f1', 1)), line('wary', ('shut', 2))]}, {}
def reeds():
    """Where its bill comes down it finds shoots, and they stand there all the time."""
    f, _, _ = pukeko(); t = tips('pukeko low', {k: f[f'{k}>{k}-doing:3'] for k in ('face', 'away')}); return lambda: sward([p + V(.02, 0, 0) for p in t.values()], 7, 1.45)

# ---------------------------------------------------------------- the weka: bold and busy, the tail flicks all the time, the bill throws leaves about and the feet do not
def leaves(at):
    """Dead leaves, where it works, each leaning on the next so that we see its shape."""
    for i, (x, y, r) in enumerate(((-.055, .02, 2.0), (.020, .06, 1.15), (.105, .03, .55), (.055, -.05, -.25), (-.035, -.07, 2.75))):
        flat = unit(V(0, -.62, .78)); up = V(0, .78, .62); along = V(1, 0, 0) * math.cos(r) + up * math.sin(r); side = np.cross(along, flat); c = ('#c9843a', '#a9672f', '#d39a4c', '#b87434', '#a5683a')[i]; root = V(at[0] + x, at[1] + y, .030) - along * .05
        L, _ = wild.leaf([(x * .62, y * .62) for x, y in ((0, -.02), (.055, .02), (.080, .085), (.045, .105), (.048, .165), (0, .225), (-.048, .165), (-.045, .105), (-.080, .085), (-.055, .02))], root + V(0, 0, max(0, -along[2] * .15)), side, along, .005); wild.carve([L], lambda p, t, c=c, q=root, n=side: wild.pick(len(p), c, (np.abs((p - q) @ n) < .0045, '#7a4a25')), fine=.004)
def weka():
    far = dict(face=dict(pitch=.20, nx=.110, nz=.225, look=.46, nod=.04, tilt=.10, step=.05), away=dict(pitch=.05, nx=.215, nz=.130, look=-.12, nod=-.05, tilt=0, step=.105), own=dict(pitch=-.20, nx=.225, nz=-.075, look=-.16, nod=-.62, tilt=.10, step=.06), up=dict(pitch=.26, nx=.080, nz=.275, look=-.16, nod=.12, tilt=.05, step=.03)); f = {}
    for k, stance in wild.STANCE.items(): turned = -1.02 if k.startswith('away') else .94; f[k] = far[stance] | dict(lift=.16 if stance == 'away' else -.10, wag=0, puff=0, hop=0, hold=float(stance == 'own'), turned=turned, tl=turned, tr=turned, ul=0, ur=0)
    for k, side in (('face', -.60), ('away', .55)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:f1'], f[f'{k}:f2'] = add(a, lift=.38), add(a, lift=.10, wag=.10); glance(f, k, a, side, (.5, 1), -.08)
        f[f'{k}:s1'] = add(a, nx=.050, nz=-.060, nod=-.16, pitch=-.05); f[f'{k}:s2'] = add(a, nx=.075, nz=-.100, nod=-.28, pitch=-.08, lift=.30)   # it stretches its neck to see what that is
        # Takes a leaf, throws it aside with its head, pecks where it lay.
        f[f'{k}-doing:t1'] = add(d, look=.34, nz=.045, nod=.20, tilt=.14, lift=.20); f[f'{k}-doing:t2'] = add(d, look=.52, nz=.030, nod=.10, tilt=.10, hold=-1); f[f'{k}-doing:p1'] = add(d, nz=-.006, nx=-.016, nod=-.02, hold=-1, lift=.35); f[f'{k}-doing:p2'] = add(d, nz=-.040, nod=-.14, pitch=-.03, hold=-1); f[f'{k}-doing:p3'] = add(d, nz=-.040, nod=-.14, pitch=-.03) if k == 'away' else add(d, nz=.006, nx=-.010, nod=-.02, pitch=-.01)   # no leaf goes into the ground
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), pitch=part(t, 0, .8), nz=part(t, 0, .9), nod=part(t, .15, 1), look=part(t, 0, .6))) | dict(hold=0)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:f1'] = add(f['wary'], lift=.45)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = round_by_steps(f['face'], f['away'], t, .060); f[f'face>away:{i}']['lift'] += .35 * (i in (2, 5))
    for i, t in enumerate((.45, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    flick = lambda k: line(k, ('f1', 1), ('f2', 1), ('f1', 1), ('', 3), ('f1', 1), ('f2', 1)); see = lambda k: line(k, ('s1', 1), ('s2', 6), ('s1', 1)); throw = lambda k: line(k, ('t1', 1), ('t2', 1), ('p1', 1), ('p2', 1), ('p1', 1), ('p2', 1), ('p1', 2), ('p2', 1), ('p3', 1))
    return f, {'face': [flick('face'), see('face'), there('face', 'g', 2, 6) + flick('face'), line('face', ('shut', 2))], 'away': [flick('away'), there('away', 'g', 2, 6), see('away')], 'face-doing': [throw('face-doing')], 'away-doing': [throw('away-doing')], 'wary': [line('wary', ('', 4), ('f1', 1)), line('wary', ('shut', 2))]}, {}
def place_weka(s):
    q = dict(s) | dict(neck=(s['nx'], s['nz'])); q['feet'] = {y: (V(.012 + s['step'] * y * 1.1, y * .074, .012) @ spin(s['turned'] - t) + V(0, 0, u), V(1, y * -.05, 0) @ spin(s['turned'] - t)) for y, t, u in ((1, s['tl'], s['ul']), (-1, s['tr'], s['ur']))}
    objects, _ = wild.weka(q, seen_from(s['turned'], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); build.tip = wild.weka.tip @ spin(-s['turned'])
def litter():
    f, _, _ = weka(); t = tips('weka', {k: f[f'{k}-doing:p2'] for k in ('face', 'away')}); return lambda: leaves(sum(t.values()) / 2)

# ---------------------------------------------------------------- the harrier: sits on a post, drops off it, and hangs low over the grass with its wings in a shallow V
FLY = dict(fly=1, up=math.radians(20), hand=0, rise=.50, roll=.10, look=-.12, nod=-.34, legs=0, fan=.115, x=0, z=.045)
def harrier():
    R = rests('harrier', 1.10, -1.0); f = {}
    for k, side in (('face', -.75), ('away', .55)):
        a = f[k] = R[k] | dict(hold=0); d = f[f'{k}-doing'] = FLY | dict(turned=1.20 if k == 'face' else -1.05); glance(f, k, a, side, (.35, .85, 1), -.05); f[f'{k}:p1'], f[f'{k}:p2'] = add(a, puff=.06, nz=-.008, open=.05), add(a, puff=.10, nz=-.014, open=.10, wag=.16)
        # It rocks on the wind, and now and then beats its wings, slowly and deep.
        f[f'{k}-doing:r1'] = add(d, roll=.07, z=.008, look=.10); f[f'{k}-doing:r2'] = add(d, roll=.12, z=.014, look=.22, fan=.02); f[f'{k}-doing:l1'] = add(d, roll=-.08, z=-.006, look=-.10); f[f'{k}-doing:l2'] = add(d, roll=-.13, z=-.010, look=-.20, fan=.02)
        for n, up, hand, z in (('w1', 24, -.20, -.010), ('w2', 20, -.45, -.018), ('w3', -4, .10, .010), ('w4', -24, .30, .030), ('w5', -14, -.20, .030)): f[f'{k}-doing:{n}'] = add(d, up=math.radians(up), hand=hand, z=z)
        # Off the post: it sinks, opens, and the first strokes carry it up. The legs hang until it is clear of it.
        low = add(a, pitch=-.30, nx=.050, nz=-.050, nod=-.10); f[f'{k}>{k}-doing:1'] = add(low, open=.10); t = d['turned'] - a['turned']
        f[f'{k}>{k}-doing:2'] = add(d, up=math.radians(26), hand=-.45, rise=.45, legs=.9, z=-.015, x=-.02, turned=-t * .8); f[f'{k}>{k}-doing:3'] = add(d, up=math.radians(-18), hand=.10, rise=.34, legs=.75, z=-.005, x=-.01, turned=-t * .5, fan=.05)
        f[f'{k}>{k}-doing:4'] = add(d, up=math.radians(-34), hand=.25, rise=.18, legs=.45, z=.016, fan=.05); f[f'{k}>{k}-doing:5'] = add(d, up=math.radians(16), hand=-.40, rise=.06, legs=.2, z=.010)
    w = f['wary'] = R['wary'] | dict(hold=0); f['wary:g1'] = add(w, look=.24)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 7, .070, .55, .12, crouch=.16)
    for i, t in enumerate((.45, 1.08)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    # To one side, a beat, and to the other, each short enough to be seen after it has taken off. The next one comes before long, so that it never hangs in the air without moving.
    rock = lambda k, to, a, b, c: line(k, (f'{to}1', a), (f'{to}2', b), (f'{to}1', c)); beat = lambda k: line(k, ('w1', 2), ('w2', 1), ('w3', 2), ('w4', 2), ('w5', 2)); shake = lambda k: line(k, ('p1', 1), ('p2', 2), ('p1', 1), ('p2', 1), ('p1', 2))
    return f, {'face': [there('face', 'g', 3, 11), shake('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 9), shake('away')], **{k: [rock(k, 'r', 2, 4, 2), beat(k), rock(k, 'l', 3, 4, 2)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 5), ('g1', 6)), line('wary', ('shut', 2))]}, {}
def place_harrier(s):
    if 'fly' not in s: return build('harrier', s)
    objects, _ = birds.glide(seen_from(s['turned'], HIGH), s); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); g.location = tuple(V(s['x'], 0, 0) @ spin(-s['turned']) + V(0, 0, s['z']))
def rough_grass():
    """The post stands in the long grass that it hunts over."""
    birds.post(0); birds.perch('harrier', 'face-doing')

# ---------------------------------------------------------------- the puffin: upright, on quick small feet. It shakes its wings, and gathers grass for its burrow
def puffin():
    R = rests('puffin', .95, -.85, True); R['face-doing']['look'] = .08; f = {}   # or what it holds would hang across its face like a moustache
    for k, side in (('face', -.60), ('away', .60)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = R[f'{k}-doing'] | dict(step=a['step']); glance(f, k, a, side, (.5, 1), -.10)
        for i, o in enumerate((.10, .30, .46)): f[f'{k}:v{i+1}'] = add(a, open=o, nz=.014, lift=.06 * i, puff=.02)   # the small wings whirr
        f[f'{k}:s1'], f[f'{k}:s2'] = add(a, look=.24, tilt=.12), add(a, look=-.24, tilt=-.12)   # shakes its head
        f[f'{k}-doing:n1'] = add(d, nod=-.14, nz=-.014); f[f'{k}-doing:n2'] = add(d, nod=.10, nz=.010); f[f'{k}-doing:g1'] = add(d, look=.20); f[f'{k}-doing:g2'] = add(d, look=.42, tilt=.06); f[f'{k}-doing:u1'] = add(d, ul=.030); f[f'{k}-doing:u2'] = add(d, ur=.030)
        low = a | dict(pitch=.14, nx=.175, nz=-.030, nod=-.80, look=-.10, tilt=0, lift=.55, hold=0); f[f'{k}>{k}-doing:1'] = move(a, low, dict(all=.35)); f[f'{k}>{k}-doing:2'] = move(a, low, dict(all=.80)); f[f'{k}>{k}-doing:3'] = low; f[f'{k}>{k}-doing:4'] = move(low, d, dict(all=.40)) | dict(hold=1); f[f'{k}>{k}-doing:5'] = move(low, d, dict(all=.80)) | dict(hold=1)
    f['wary'] = dict(R['wary'])
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:g1'] = add(f['wary'], look=.28)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = round_by_steps(f['face'], f['away'], t, .040) | dict(tilt=.07 * math.sin(math.tau * t))
    for i, t in enumerate((.45, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    whirr = lambda k: line(k, ('v1', 1), ('v2', 1), ('v3', 1), ('v1', 1), ('v3', 1), ('v1', 1), ('v3', 1), ('v2', 1), ('v1', 1)); shake = lambda k: line(k, ('s1', 1), ('s2', 1), ('s1', 1), ('s2', 1)); show = lambda k: line(k, ('g1', 1), ('g2', 6), ('g1', 1)); nod = lambda k: line(k, ('n1', 1), ('n2', 1), ('', 1), ('n1', 1), ('n2', 1)); tread = lambda k: line(k, ('u1', 1), ('', 1), ('u2', 1), ('', 1), ('u1', 1), ('', 1), ('u2', 1))
    return f, {'face': [there('face', 'g', 2, 8), whirr('face'), shake('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 2, 7), whirr('away'), shake('away')], **{k: [nod(k), show(k), tread(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 4), ('g1', 5)), line('wary', ('shut', 2))]}, {}
def turf():
    """Where it pulls its grass, one of the yellow flowers stands too."""
    f, _, _ = puffin(); t = tips('puffin', {k: f[f'{k}>{k}-doing:3'] for k in ('face', 'away')}); p = sum(t.values()) / 2
    def still(): sward([p], 9); tube([(p[0] + .06, p[1], 0), (p[0] + .07, p[1], .08), (p[0] + .085, p[1], .15)], .008, '#7d9a45'); [ball(.016, (p[0] + .085 + .022 * math.cos(a), p[1] - .01, .158 + .020 * math.sin(a)), '#f0cf3c', (1, .6, 1)) for a in np.linspace(0, math.tau, 5)[:-1]]
    return still

# ---------------------------------------------------------------- the red-capped parrot: upright, slow to leave its food, and turns its nut with care
def parrot():
    R = rests('parrot', .95, -1.0, True); f = {}
    for k, side in (('face', -.26), ('away', .55)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = dict(R[f'{k}-doing']) | dict(raised=1.); m = tips('parrot', {k: d}, True)[k]; d |= dict(mx=m[0], my=m[1], mz=m[2]); a |= dict(mx=m[0], my=m[1], mz=m[2]); glance(f, k, a, side, (.35, .85, 1), .06); f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.035), add(a, puff=.065, pitch=.01); f[f'{k}:t1'], f[f'{k}:t2'] = add(a, wag=.14, lift=.06), add(a, wag=-.14, lift=.06)
        f[f'{k}-doing:c1'], f[f'{k}-doing:c2'] = add(d, nod=-.09, nz=-.008), add(d, nod=.05, nz=.005); f[f'{k}-doing:c3'] = add(d, nod=-.05, nz=-.006, tilt=.26); f[f'{k}-doing:c4'] = add(d, nod=.04, nz=.004, tilt=.20); f[f'{k}-doing:g1'] = add(d, look=side * .55, nz=.016, nod=.05)
        f[f'{k}>{k}-doing:1'] = add(a, pitch=-.16, nx=.035, nz=-.050, nod=-.22, lift=.10); low = f[f'{k}>{k}-doing:2'] = add(a, pitch=-.32, nx=.065, nz=-.095, nod=-.42, lift=.24, tilt=-.10); f[f'{k}>{k}-doing:3'] = low | dict(hold=1, own=1); f[f'{k}>{k}-doing:4'] = move(low, d, dict(all=.55)) | dict(hold=1, own=1)
    f['wary'] = dict(R['wary']) | dict(mx=m[0], my=m[1], mz=m[2]); f['wary:g1'] = add(f['wary'], tilt=.24, look=.10)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 7, .050, .26, .05, crouch=.10)
    for i, t in enumerate((.45, 1.08)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    breathe = lambda k: line(k, ('b1', 3), ('b2', 5), ('b1', 3)); tail = lambda k: line(k, ('t1', 1), ('t2', 1), ('t1', 1), ('t2', 1)); gnaw = lambda k: line(k, ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 1), ('c1', 1), ('c4', 2), ('c3', 1), ('c4', 1), ('c3', 1), ('c4', 1)); look = lambda k: line(k, ('g1', 5), ('c2', 1))
    return f, {'face': [there('face', 'g', 3, 8), breathe('face'), tail('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 7), tail('away'), breathe('away')], **{k: [gnaw(k), look(k), gnaw(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 4), ('g1', 7)), line('wary', ('shut', 2))]}, {}
def nuts():
    """Gum nuts on the twig, where it bends down to."""
    f, _, _ = parrot(); t = tips('parrot', {k: f[f'{k}>{k}-doing:3'] for k in ('face', 'away')}); H = np.eye(3)
    def still():
        wild.twig(0)
        for p in t.values(): bush.nut(p + V(.048, .01, -.012), H, 1, None); bush.nut(p + V(.108, 0, -.040), H, 1, None); tube([tuple(p + V(.05, .01, -.06)), (p[0] + .05, .01, .06)], .008, '#8a6a4c')
    return still

# ---------------------------------------------------------------- the splendid fairy-wren: hops and bounces, and the tail is hardly ever at rest. He shows a petal to her, turning from side to side
def wren():
    R = rests('wren', .95, -1.0); f = {}
    for k, side in (('face', -.70), ('away', .55)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = dict(R[f'{k}-doing']); glance(f, k, a, side, (1,), -.10); f[f'{k}:q1'] = add(a, tilt=.30, look=.12)
        f[f'{k}:t1'], f[f'{k}:t2'], f[f'{k}:t3'] = add(a, lift=.26, wag=.08), add(a, lift=-.24, wag=-.05), add(a, wag=.24)
        f[f'{k}:j1'] = add(a, tall=-.012, pitch=-.07, nz=-.014, lift=-.16); f[f'{k}:j2'] = add(a, hop=.060, pitch=.05, lift=.20, open=.12)   # a bounce on the spot
        f[f'{k}-doing:o1'] = over(add(d, tilt=.14, wag=-.20), .30, .5); f[f'{k}-doing:o2'] = over(add(d, tilt=-.14, wag=.20), -.30, .5); f[f'{k}-doing:b1'] = add(d, pitch=-.18, nz=-.030, nod=-.14, lift=.16, puff=.05)
        f[f'{k}>{k}-doing:1'] = add(a, pitch=-.24, nx=.030, nz=-.040, nod=-.26, lift=.10); low = f[f'{k}>{k}-doing:2'] = add(a, pitch=-.48, nx=.055, nz=-.080, nod=-.52, lift=.22, tilt=-.08); f[f'{k}>{k}-doing:3'] = low | dict(hold=1); f[f'{k}>{k}-doing:4'] = move(low, d, dict(all=.55)) | dict(hold=1)
    f['wary'] = dict(R['wary']); f['wary:t1'] = add(f['wary'], lift=.24)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 6): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 6, .085, .34, .06, crouch=.14)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    tail = lambda k: line(k, ('t1', 1), ('t2', 1), ('t1', 1), ('', 3), ('t3', 1), ('t2', 1), ('t1', 1)); bounce = lambda k: line(k, ('j1', 1), ('j2', 2), ('j1', 1), ('j2', 2), ('j1', 1)); look = lambda k: line(k, ('g1', 5), ('t1', 1), ('', 2), ('q1', 5)); show = lambda k: line(k, ('o1', 4), ('', 1), ('o2', 4), ('', 1), ('o1', 3), ('', 1), ('o2', 3)); bow_ = lambda k: line(k, ('b1', 5), ('', 1))
    return f, {'face': [tail('face'), look('face'), bounce('face'), line('face', ('shut', 1))], 'away': [look('away'), tail('away'), bounce('away')], **{k: [show(k), bow_(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('t1', 1), ('', 1), ('t1', 1)), line('wary', ('shut', 1))]}, {}
def petals():
    """The flowers that he picks from, where he bends down to."""
    f, _, _ = wren(); t = tips('wren', {k: f[f'{k}>{k}-doing:3'] for k in ('face', 'away')}); p = sum(t.values()) / 2 + V(.045, 0, -.012)
    return lambda: [wild.twig(0), tube([(p[0] + .02, p[1], .06), tuple(p + V(.008, 0, -.05)), tuple(p)], .008, '#8a9a5a'), ball(.017, tuple(p + V(0, -.02, 0)), '#f2d27a')] + [ball(.030, tuple(p + V(math.cos(a), 0, math.sin(a)) * .034), ('#d873a8', '#e184b4')[i % 2], (1, .5, .62), rot=(0, -a, 0)) for i, a in enumerate(np.linspace(0, math.tau, 6)[:-1])]

# ---------------------------------------------------------------- the quenda: nose to the ground, sniffs, digs with one forepaw after the other, and sits up when it hears something
def quenda():
    far = dict(face=dict(pitch=.10, nx=.155, nz=.035, look=.10, nod=-.16, tilt=.10), away=dict(pitch=.02, nx=.165, nz=.010, look=-.12, nod=-.25, tilt=0), own=dict(pitch=-.20, nx=.150, nz=-.015, look=-.22, nod=-.62, tilt=.10), up=dict(pitch=.95, nx=.090, nz=.130, look=.34, nod=.04, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): f[k] = far[stance] | dict(tall=float(stance == 'up'), puff=0, hop=0, turned=-1.02 if k.startswith('away') else .95, lx=0, lz=0, rx=0, rz=0)
    for k, side in (('face', -.40), ('away', .40)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:n1'], f[f'{k}:n2'] = add(a, nod=.10, nz=.006), add(a, nod=-.07, nz=-.008); f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.03), add(a, puff=.055); glance(f, k, a, side, (.5, 1)); f[f'{k}:s1'] = add(a, nx=.020, nz=.040, nod=.26, pitch=.05); f[f'{k}:s2'] = add(f[f'{k}:s1'], nod=.07, nz=.005)   # it lifts its nose into the wind
        # One paw reaches ahead while the other pulls the soil back; then the nose goes in.
        f[f'{k}-doing:l1'] = add(d, lx=.060, lz=.085, rx=-.050, rz=.006, nz=.050, nod=.16); f[f'{k}-doing:r1'] = add(d, rx=.060, rz=.085, lx=-.050, lz=.006, nz=.050, nod=.16); f[f'{k}-doing:l2'] = add(d, lx=.030, lz=.010, rx=-.015, rz=.045, nz=.042, nod=.13); f[f'{k}-doing:r2'] = add(d, rx=.030, rz=.010, lx=-.015, lz=.045, nz=.042, nod=.13); f[f'{k}-doing:p1'] = add(d, nz=-.010, nod=-.07, nx=.010) | dict(shut=True); f[f'{k}-doing:p2'] = add(d, nz=.006, nod=.05) | dict(shut=True)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t)))
    w = f['wary']; f['wary:n1'], f['wary:n2'] = add(w, nod=.07), add(w, nod=-.05)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7):
        t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=part(t, .16, .86))); s['look'] += .35 * bow(t, 0, .6); s['hop'] = .060 * bow(t, .16, .86); s['pitch'] += .16 * bow(t, .05, .55) - .12 * bow(t, .5, 1); s['nz'] -= .012 * bow(t, 0, .25); f[f'face>away:{i}'] = s
    for i, t in enumerate((.20, .62, 1)): f[f'face>wary:{i+1}'] = add(move(f['face'], w, dict(all=t)), pitch=.05 * (i == 2), nod=.06 * (i == 2))
    sniff = lambda k: line(k, ('n1', 1), ('n2', 1), ('n1', 1), ('n2', 1), ('', 2), ('n1', 1), ('n2', 1)); wind = lambda k: line(k, ('s1', 2), ('s2', 1), ('s1', 1), ('s2', 1), ('s1', 1), ('s2', 2)); breathe = lambda k: line(k, ('b1', 2), ('b2', 4), ('b1', 2)); dig = lambda k: line(k, ('l1', 1), ('l2', 1), ('r1', 1), ('r2', 1), ('l1', 1), ('l2', 1), ('r1', 1), ('r2', 1), ('l1', 1), ('l2', 1)); nose = lambda k: line(k, ('p1', 2), ('p2', 1), ('p1', 1), ('p2', 1), ('p1', 3))
    return f, {'face': [sniff('face'), wind('face'), there('face', 'g', 2, 6), line('face', ('shut', 2))], 'away': [sniff('away'), breathe('away'), wind('away'), there('away', 'g', 2, 5)], **{k: [dig(k), nose(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('n1', 1), ('n2', 1), ('n1', 1), ('n2', 1)), line('wary', ('', 4), ('shut', 2))]}, {}
def place_quenda(s):
    q = dict(s) | dict(neck=(s['nx'], s['nz']), dig={1: V(s['lx'], 0, s['lz']), -1: V(s['rx'], 0, s['rz'])})
    objects, _ = bush.quenda(q, seen_from(s['turned'], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); g.location = (0, 0, s['hop']); build.tip = bush.quenda.nose @ spin(-s['turned'])
def pit():
    """The small round pit that it is at work on, with the soil it threw out."""
    f, _, _ = quenda(); t = tips('quenda', {k: f[f'{k}-doing'] for k in ('face', 'away')}); c = sum(t.values()) / 2; c = V(c[0] + .045, c[1] - .04, 0)
    return lambda: [ball(.095, tuple(c + V(0, 0, -.004)), '#5b4030', (1.1, 1, .12))] + [ball(.018 + .004 * (i % 3), tuple(c + V(.110 * math.cos(a), .095 * math.sin(a), .004)), ('#7a5640', '#8d6a50')[i % 2], (1.2, 1.2, .7), rough=.3, seed=i) for i, a in enumerate(math.tau * k / 11 for k in range(11))]

# ---------------------------------------------------------------- the jay: hops and never walks, always on the watch. It pushes an acorn into the ground and hammers it home
def jay():
    R = rests('jay', .95, -1.0); f = {}
    for k, side in (('face', .42), ('away', .60)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = R[f'{k}-doing'] | (dict(lift=-.66, fan=.11) if k == 'away' else dict(lift=.10, fan=.075)); glance(f, k, a, side, (.5, 1), -.08); f[f'{k}:t1'], f[f'{k}:t2'] = add(a, lift=.34, open=.05), add(a, lift=.10, fan=.05)
        f[f'{k}:j1'] = add(a, tall=-.018, pitch=-.08, nz=-.020, lift=.10); f[f'{k}:j2'] = add(a, hop=.065, pitch=.04, lift=-.06, open=.10)
        f[f'{k}-doing:c1'] = add(d, pitch=.10, nz=.040, nx=-.012, nod=.08); f[f'{k}-doing:c2'] = add(d, pitch=-.03, nz=-.014, nod=-.05); f[f'{k}-doing:u1'] = add(d, pitch=.30, nz=.090, nx=-.050, nod=.42, look=.16); f[f'{k}-doing:u2'] = add(d, pitch=.36, nz=.110, nx=-.060, nod=.52, look=.44 if k == 'face' else .20)
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), pitch=part(t, 0, .8), nz=part(t, .05, .9), nod=part(t, .15, 1))) | dict(hold=float(i > 1))
    f['wary'] = dict(R['wary']); f['wary:t1'] = add(f['wary'], lift=.30)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 7, .075, .34, .07, crouch=.12)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    tail = lambda k: line(k, ('t1', 1), ('t2', 1), ('t1', 1), ('t2', 1)); hops = lambda k: line(k, ('j1', 1), ('j2', 2), ('j1', 1), ('', 2), ('t1', 1)); push = lambda k: line(k, ('c1', 1), ('c2', 1), ('c1', 1), ('c2', 2), ('c1', 1), ('c2', 1)); watch = lambda k: line(k, ('u1', 1), ('u2', 5), ('u1', 1))
    return f, {'face': [there('face', 'g', 2, 6), hops('face'), tail('face'), line('face', ('shut', 1))], 'away': [there('away', 'g', 2, 6), tail('away'), hops('away')], **{k: [push(k), watch(k), push(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 4), ('t1', 1), ('', 1), ('t1', 1)), line('wary', ('shut', 1))]}, {}
birds.KINDS['jay']['does'] = lambda *a: causse.acorn(*a, alone=True)
def hiding():
    """One tuft for both ways in which it stands, as their places are close together in the picture."""
    f, _, _ = jay(); t = tips('jay', {k: f[f'{k}-doing:c2'] for k in ('face', 'away')}); p = sum(t.values()) / 2; return lambda: causse.cache(V(p[0] + .03, p[1], 0), V(1, 0, 0))

# ---------------------------------------------------------------- the robin: curtsies, flicks its tail, and sings to one side and to the other
def robin():
    R = rests('robin', .95, -1.0); f = {}
    for k, side in (('face', -.20), ('away', .55)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = R[f'{k}-doing'] | dict(look=.62 if k == 'face' else -.95, nod=.30, pitch=.54, tall=.014, tilt=0, hold=1); glance(f, k, a, side, (.5, 1), -.10)
        f[f'{k}:n1'] = add(a, tall=-.020, pitch=-.13, nz=-.010, nod=.06, lift=.16); f[f'{k}:n2'] = add(a, tall=.006, pitch=.03, lift=.34)   # a curtsy, and the tail goes up after it
        # The bill opens and shuts with the notes, the throat swells, the tail trembles; then it listens.
        f[f'{k}-doing:s1'] = add(d, nod=-.06, hold=-1, puff=.02); f[f'{k}-doing:s2'] = add(d, nod=.07, nz=.008, puff=.05, lift=-.05); f[f'{k}-doing:s3'] = add(d, look=-.26 if k == 'face' else .22, nod=.05, puff=.04, lift=.05); f[f'{k}-doing:s4'] = add(d, look=-.26 if k == 'face' else .22, nod=-.05, hold=-1); f[f'{k}-doing:q1'] = add(d, nod=-.24, tilt=.16, hold=-1, tall=-.010)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t))) | dict(hold=0)
    f['wary'] = dict(R['wary']); f['wary:n1'] = add(f['wary'], tall=-.016, pitch=-.10, lift=.20)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 6): f[f'face>away:{i}'] = round_by_hop(f['face'], f['away'], i / 6, .080, .34, .06, crouch=.14)
    for i, t in enumerate((.5, 1.12)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    dip = lambda k: line(k, ('n1', 1), ('n2', 1), ('', 3), ('n1', 1), ('n2', 1)); sing = lambda k: line(k, ('s2', 2), ('s1', 1), ('s2', 1), ('s1', 1), ('s2', 1), ('s1', 1), ('', 1), ('s3', 2), ('s4', 1), ('s3', 1), ('s4', 1), ('s3', 2)); hear = lambda k: line(k, ('s1', 1), ('q1', 8), ('s1', 1))
    return f, {'face': [dip('face'), there('face', 'g', 2, 6), line('face', ('shut', 1))], 'away': [dip('away'), there('away', 'g', 2, 6)], **{k: [sing(k), hear(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 3), ('n1', 1), ('', 2), ('n1', 1)), line('wary', ('shut', 1))]}, {}

# ---------------------------------------------------------------- the little owl: sits quite still, and then the whole bird bobs while its eyes stay on you
def owl():
    R = rests('owl', .95, -1.0); f = {}
    for k, side in (('face', -.55), ('away', .60)):
        a = f[k] = dict(R[k]); d = f[f'{k}-doing'] = R[f'{k}-doing'] | dict(look=-.62 if k == 'face' else -2.08, nod=.10, tilt=0); glance(f, k, a, side, (.25, .75, 1)); f[f'{k}:p1'], f[f'{k}:p2'] = add(a, puff=.05), add(a, puff=.09, tall=-.006)
        f[f'{k}-doing:h1'] = add(d, tall=-.030, nod=.03); f[f'{k}-doing:h2'] = add(d, tall=-.052, nod=.05, puff=.03); f[f'{k}-doing:h3'] = add(d, tall=.034, nod=-.03); f[f'{k}-doing:t1'] = add(d, tilt=.20, tall=-.008); f[f'{k}-doing:t2'] = add(d, tilt=.36, tall=-.016); f[f'{k}-doing:shut'] = d | dict(shut=True)
        for i in range(1, 5): t = i / 5; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t)))
    f['wary'] = dict(R['wary'])
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:h1'], f['wary:h2'] = add(f['wary'], tall=-.040, nod=.04), add(f['wary'], tall=-.070, nod=.06, puff=.03)
    for i in range(1, 7): t = i / 7; f[f'face>away:{i}'] = round_by_steps(f['face'], f['away'], t, .030, .30); f[f'face>away:{i}']['open'] += .22 * bow(t)
    for i, t in enumerate((.35, .8, 1.06)): f[f'face>wary:{i+1}'] = move(f['face'], f['wary'], dict(all=t))
    bob = lambda k: line(k, ('h1', 1), ('h2', 2), ('h1', 1), ('', 1), ('h3', 3), ('', 1), ('h1', 1), ('h2', 2), ('h1', 1)); lean = lambda k: line(k, ('t1', 1), ('t2', 8), ('t1', 1)); fluff = lambda k: line(k, ('p1', 1), ('p2', 4), ('p1', 2))
    return f, {'face': [there('face', 'g', 3, 10), line('face', ('shut', 4)), fluff('face')], 'away': [there('away', 'g', 3, 9), fluff('away')], **{k: [bob(k), line(k, ('shut', 3)), lean(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('h1', 1), ('h2', 2), ('h1', 1)), line('wary', ('', 5), ('shut', 2))]}, {}

# ---------------------------------------------------------------- the squirrel: sits up, turns a nut in its paws while it gnaws, and its tail twitches
def squirrel():
    far = dict(face=dict(pitch=.92, nx=.062, nz=.112, look=.05, nod=-.04, tilt=.12), away=dict(pitch=.80, nx=.075, nz=.105, look=-.80, nod=-.02, tilt=0), own=dict(pitch=.86, nx=.078, nz=.096, look=-.05, nod=-.22, tilt=.06), up=dict(pitch=1.22, nx=.040, nz=.145, look=.0, nod=.06, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): f[k] = far[stance] | dict(paws=float(stance == 'own'), nut=float(stance == 'own'), reach=0, whip=0, puff=0, hop=0, turned=-1.0 if k.startswith('away') else .95)
    f['away-doing']['look'] = -.55
    for k, side in (('face', -.26), ('away', .45)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:w1'], f[f'{k}:w2'] = add(a, whip=.55), add(a, whip=-.35); glance(f, k, a, side, (.5, 1), -.06); f[f'{k}:n1'], f[f'{k}:n2'] = add(a, nod=.07, nz=.004), add(a, nod=-.05)
        f[f'{k}-doing:c1'] = add(d, nod=-.06, nz=-.004, paws=.08); f[f'{k}-doing:c2'] = add(d, nod=.04, nz=.004, paws=-.05); f[f'{k}-doing:c3'] = add(d, nod=-.04, tilt=.12, paws=.06); f[f'{k}-doing:u1'] = add(d, nod=.20, nz=.014, paws=-.32, look=side * .4); f[f'{k}-doing:u2'] = add(f[f'{k}-doing:u1'], nod=-.05, nz=-.004, whip=.45)
        low = a | dict(pitch=.30, nx=.100, nz=.030, nod=-.50, look=-.05, tilt=0, reach=1, paws=.2); f[f'{k}>{k}-doing:1'] = move(a, low, dict(all=.42)); f[f'{k}>{k}-doing:2'] = move(a, low, dict(all=.85)); f[f'{k}>{k}-doing:3'] = low | dict(nut=1); f[f'{k}>{k}-doing:4'] = move(low, d, dict(all=.45)) | dict(nut=1)
        f[f'{k}>{k}-doing:5'] = move(low, d, dict(all=.85)) | dict(nut=1)
    w = f['wary']; f['wary:w1'], f['wary:w2'] = add(w, whip=.65), add(w, whip=-.35)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=part(t, .16, .86), look=part(t, .4, 1))); s['look'] += .40 * bow(t, 0, .65); s['hop'] = .070 * bow(t, .16, .86); s['pitch'] -= .22 * (bow(t, 0, .34) + bow(t, .74, 1)) + .10 * bow(t); s['whip'] = .50 * bow(t, .3, 1) - .30 * bow(t, 0, .4); f[f'face>away:{i}'] = s
    for i, t in enumerate((.5, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    twitch = lambda k: line(k, ('w1', 1), ('w2', 1), ('w1', 1), ('', 2), ('w1', 1), ('w2', 1)); sniff = lambda k: line(k, ('n1', 1), ('n2', 1), ('n1', 1), ('n2', 1), ('n1', 1)); gnaw = lambda k: line(k, *[(n, 1) for n in ('c1', 'c2', 'c1', 'c2', 'c3', 'c2', 'c3', 'c2', 'c1', 'c2', 'c1')]); look = lambda k: line(k, ('u1', 2), ('u2', 1), ('u1', 1), ('u2', 1), ('u1', 2))
    return f, {'face': [sniff('face') + twitch('face'), there('face', 'g', 2, 7), line('face', ('shut', 1))], 'away': [twitch('away'), there('away', 'g', 2, 6), sniff('away')], **{k: [gnaw(k), look(k), gnaw(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('w1', 1), ('w2', 1), ('w1', 1), ('w2', 1)), line('wary', ('', 4), ('shut', 1))]}, {}
def put(make, tip=None):
    """For the animals with models of their own: in its pose, turned, and as high as its leap is."""
    def place(s):
        q = dict(s) | dict(neck=(s.get('nx', 0), s.get('nz', 0))); objects, _ = make(q, seen_from(s['turned'], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); g.location = (0, 0, s['hop'])
        if tip: build.tip = tip() @ spin(-s['turned'])
    return place
def hazel():
    """Nuts in their husks on the branch, where it reaches down to."""
    f, _, _ = squirrel(); t = tips('squirrel', {k: f[f'{k}>{k}-doing:3'] for k in ('face', 'away')}); p = sum(t.values()) / 2
    def still():
        wild.twig(0)
        for x, z, c in ((.030, -.010, '#b07a42'), (.085, .022, '#bd8a50'), (.095, -.038, '#a8723c')): q = p + V(x, 0, z); ball(.034, tuple(q), c, (1, 1, 1.1)); ball(.028, tuple(q - V(0, 0, .020)), '#9ab35c', (1.15, 1.1, .7), rough=.2, size=.4)
        tube([tuple(p + V(.07, .01, -.03)), (p[0] + .06, .01, .06)], .010, '#8a6a4c')
    return still

# ---------------------------------------------------------------- the roe deer: listens with one forefoot up, stamps it, lowers and lifts its head to make you out
def deer():
    far = dict(face=dict(nx=.130, nz=.225, look=-.12, nod=-.10, tilt=.06), away=dict(nx=.140, nz=.215, look=-.35, nod=-.08, tilt=0), own=dict(nx=.115, nz=.240, look=.12, nod=-.02, tilt=0), up=dict(nx=.085, nz=.262, look=-.10, nod=.04, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): f[k] = far[stance] | dict(raised=float(stance == 'own'), air=0, puff=0, hop=0, turned=-.96 if k.startswith('away') else .95)
    for k, side in (('face', -.60), ('away', .50)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.030, nz=.003), add(a, puff=.055, nz=.006); glance(f, k, a, .50, (.25, .75, 1)); f[f'{k}:c1'], f[f'{k}:c2'] = add(a, nod=-.06, nx=.004), add(a, nod=.03)   # it chews
        f[f'{k}:d1'], f[f'{k}:d2'], f[f'{k}:d3'] = add(a, nx=.030, nz=-.040, nod=-.07), add(a, nx=.075, nz=-.120, nod=-.18), add(a, nx=.095, nz=-.170, nod=-.24)
        f[f'{k}-doing:s1'] = add(d, raised=-.45, nz=.006); f[f'{k}-doing:s2'] = add(d, raised=-1, nz=-.004, nod=-.04); f[f'{k}-doing:o1'] = add(d, nx=.030, nz=-.045, nod=-.05); f[f'{k}-doing:o2'] = add(d, nx=.050, nz=-.085, nod=-.06); f[f'{k}-doing:g1'] = add(d, look=side * .35); f[f'{k}-doing:g2'] = add(d, look=side * .70)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t), raised=part(t, .15, 1)))
    w = f['wary']; f['wary:o1'] = add(w, nz=-.030, nx=.020, nod=-.04)
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    for i in range(1, 7): t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=part(t, .18, .86), look=part(t, .4, 1))); s['look'] += .35 * bow(t, 0, .65); s['hop'] = .085 * bow(t, .18, .86); s['air'] = .55 * bow(t, .18, .86); s['nz'] += .030 * bow(t, .1, .6) - .030 * bow(t, .7, 1); s['nx'] += .02 * bow(t); f[f'face>away:{i}'] = s
    for i, t in enumerate((.5, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    breathe = lambda k: line(k, ('b1', 3), ('b2', 4), ('b1', 3)); chew = lambda k: line(k, *[(n, 1) for n in ('c1', 'c2') * 4]); sniff = lambda k: line(k, ('d1', 1), ('d2', 2), ('d3', 6), ('d2', 2), ('d1', 1)); stamp = lambda k: line(k, ('s1', 1), ('s2', 2), ('s1', 1), ('', 4), ('s1', 1), ('s2', 2), ('s1', 1)); bob = lambda k: line(k, ('o1', 1), ('o2', 3), ('o1', 1), ('', 3), ('o1', 1), ('o2', 2), ('o1', 1)); hear = lambda k: line(k, ('g1', 1), ('g2', 8), ('g1', 1))
    return f, {'face': [chew('face'), sniff('face'), there('face', 'g', 3, 8), line('face', ('shut', 2))], 'away': [there('away', 'g', 3, 7), breathe('away'), sniff('away')], **{k: [hear(k), stamp(k), bob(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('', 6), ('o1', 2)), line('wary', ('shut', 2))]}, {}

# ---------------------------------------------------------------- the ocellated lizard: flat on its warm stone, the tongue comes out, and a turn is a quick scuttle
LEFT0 = (lambda side: side if side[0] < 0 else -side)(unit(np.cross(V(0, 0, 1), seen_from(0, HIGH))))
def lizard():
    far = dict(face=dict(rise=.30, look=.10, nod=.12, tilt=.06), away=dict(rise=.24, look=-.45, nod=.10, tilt=0), own=dict(rise=.02, look=-.20, nod=.05, tilt=.0), up=dict(rise=.52, look=-.05, nod=.02, tilt=0)); f = {}
    for k, stance in wild.STANCE.items(): t = -.80 if k.startswith('away') else .95; f[k] = far[stance] | dict(tongue=0, sway=0, puff=0, hop=0, turned=t, t0=t, t1=t, u0=0, u1=0)
    f['face-doing']['look'], f['wary']['look'] = .16, .12   # its snout aside, as it has no shape from straight ahead
    for k, side in (('face', .34), ('away', .40)):
        a, d = f[k], f[f'{k}-doing']; f[f'{k}:b1'], f[f'{k}:b2'] = add(a, puff=.04), add(a, puff=.08); glance(f, k, a, side, (.5, 1)); f[f'{k}:n1'], f[f'{k}:n2'] = add(a, rise=-.12, nod=-.05), add(a, rise=.10, nod=.05)
        for p, q in ((k, a), (f'{k}-doing', d)): f[f'{p}:l1'], f[f'{p}:l2'] = add(q, tongue=.55), add(q, tongue=1, nod=-.05)
        f[f'{k}-doing:b1'], f[f'{k}-doing:b2'] = add(d, puff=.06), add(d, puff=.11); f[f'{k}-doing:g1'], f[f'{k}-doing:g2'] = add(d, look=side * .4, rise=.03), add(d, look=side * .9, rise=.06); f[f'{k}-doing:w1'], f[f'{k}-doing:w2'] = add(d, sway=.5), add(d, sway=1)
        for i in range(1, 4): t = i / 4; f[f'{k}>{k}-doing:{i}'] = move(a, d, dict(all=ease(t)))
    w = f['wary']
    for k in ('face', 'wary'): f[f'{k}:shut'] = f[k] | dict(shut=True)
    f['wary:b1'] = add(w, puff=.06)
    # Two of its feet, across from each other, hold on while the other two go ahead.
    for i in range(1, 7):
        t = i / 7; s = move(f['face'], f['away'], dict(all=ease(t), turned=t, t0=(part(t, 0, .28) + part(t, .50, .76)) / 2, t1=(part(t, .26, .52) + part(t, .74, 1)) / 2, look=part(t, .4, 1))); s['look'] += .25 * bow(t, 0, .6); s['rise'] -= .10 * bow(t); s['sway'] = .6 * math.sin(math.tau * t); s['u0'] = .026 * (bow(t, 0, .28) + bow(t, .50, .76)); s['u1'] = .026 * (bow(t, .26, .52) + bow(t, .74, 1)); f[f'face>away:{i}'] = s
    for i, t in enumerate((.5, 1.1)): f[f'face>wary:{i+1}'] = move(f['face'], w, dict(all=t))
    lick = lambda k: line(k, ('l1', 1), ('l2', 1), ('l1', 1), ('l2', 1), ('l1', 1)); breathe = lambda k: line(k, ('b1', 2), ('b2', 3), ('b1', 2), ('', 1), ('b1', 2), ('b2', 3), ('b1', 1)); nods = lambda k: line(k, ('n1', 1), ('n2', 1), ('n1', 1), ('n2', 1)); tail = lambda k: line(k, ('w1', 2), ('w2', 4), ('w1', 2))
    return f, {'face': [lick('face'), there('face', 'g', 2, 8), nods('face'), line('face', ('shut', 2))], 'away': [there('away', 'g', 2, 8), lick('away'), breathe('away')], **{k: [breathe(k), lick(k), there(k, 'g', 2, 7), tail(k)] for k in ('face-doing', 'away-doing')}, 'wary': [line('wary', ('b1', 2), ('', 2), ('b1', 2)), line('wary', ('shut', 2))]}, {}
STONE = .150 + .095 * LEFT0[0], .095 * LEFT0[1]   # as far to the left as the lizard has moved there, now that its tail is no longer in the way
def place_lizard(s):
    hold = lambda t, u: lambda at, way: (V(*at) @ spin(s['turned'] - t) + V(0, 0, u), way + t * -1 + s['turned'])
    q = dict(s) | dict(feet={(h, y): hold(*((s['t0'], s['u0']) if (h == 1) == (y == 1) else (s['t1'], s['u1']))) for h in (0, 1) for y in (-1, 1)}); objects, _ = causse.lizard(q, seen_from(s['turned'], HIGH)); g = group(objects); g.rotation_euler = (0, 0, -s['turned']); g.location = (0, 0, s['hop'])

PLACE = {'kereru': lambda s: build('kereru', s), 'kingfisher': lambda s: build('kingfisher', s), 'shelduck': both, 'tui': lambda s: build('tui', s), 'pukeko': lambda s: build('pukeko', s), 'weka': place_weka, 'harrier': place_harrier, 'puffin': lambda s: build('puffin', s), 'parrot': lambda s: build('parrot', s), 'wren': lambda s: build('wren', s), 'quenda': place_quenda,
    'jay': lambda s: build('jay', s), 'robin': lambda s: build('robin', s), 'owl': lambda s: build('owl', s), 'squirrel': put(causse.squirrel, lambda: causse.squirrel.tip), 'deer': put(causse.deer), 'lizard': place_lizard}
# How it moves, and what stands still with it: a function that gives a function, as the first may have to try a pose before the picture is begun.
GAIT = {'kereru': (kereru, berries), 'kingfisher': (kingfisher, lambda: lambda: birds.post(0)), 'shelduck': (shelduck, meadow('shelduck', shelduck)), 'tui': (tui, lambda: blossom), 'pukeko': (pukeko, reeds), 'weka': (weka, litter),
    'harrier': (harrier, lambda: rough_grass), 'puffin': (puffin, turf), 'parrot': (parrot, nuts), 'wren': (wren, petals), 'quenda': (quenda, pit),
    'jay': (jay, hiding), 'robin': (robin, lambda: lambda: wild.twig(0)), 'owl': (owl, lambda: lambda: birds.post(0)), 'squirrel': (squirrel, hazel), 'deer': (deer, lambda: lambda: sward([V(.30, -.10, 0), V(-.34, .12, 0)], 4)), 'lizard': (lizard, lambda: lambda: causse.stone(*STONE))}
