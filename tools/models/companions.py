"""The animals that find truffles: Mudge, the hired Biscotti, and a dachshund, a cavalier, a beagle and a piglet. Baked at sixteen headings.

Every piece is a smooth blend of simple solids, and its markings are
painted by where a point lies on the animal, so that a blaze or a saddle stays where it belongs in every pose.
Usage: companions.py <out dir> <id>-<pose or kennel> ...
"""
import math, os, sys
import numpy as np
from press import *
from press import _emission, _linear

SIZE, OX, OY, HEADINGS = 104, 52, 66, 16
POSES = {'trot': 6, 'sniff': 6, 'sit': 2, 'dig': 2}   # how many frames each has

V = lambda *p: np.array(p, np.float64)
WHITE, BLACK = '#f6ecda', '#3b2b28'
KINDS = {
    'mudge': dict(r=(.128, .108, .114), long=.30, stand=(.285, .297), leg=.040, head=.130, neck=(.105, .195), shift=-.045, collar='#2f8a88', nose='#1d1615', eye=.034, eyes=(.76, .48, .14),
                  muzzle=(.108, .068, .052, -.30), tail=.27, sit=(.115, .335, .20), size=1.13, paw=1.42, near=.83),
    'biscotti': dict(r=(.134, .124, .126), long=.27, stand=(.268, .280), leg=.044, head=.138, neck=(.085, .195), shift=-.02, collar='#c2371f', nose='#5a3427', eye=.034, eyes=(.80, .44, .08),
                     muzzle=(.066, .080, .072, -.34), tail=.19, sit=(.125, .325, .19), size=1.12, near=.90),
    # r: chest, belly and hip. long: from hip to chest. leg: how far the hip and the chest stand above the ground, and how thick a leg is.
    # head: how big the skull is. neck: where the skull is from the chest, forward and up. size: how big it stands in its frame. shift: moves the animal to the middle of its frame.
    # paw: how large a foot is for its leg. near: how close the Kennel's picture is taken.
    'dachshund': dict(r=(.112, .100, .104), long=.44, stand=(.170, .178), leg=.036, head=.122, neck=(.115, .150), shift=-.085, collar='#f6e6bd', nose='#1d1615', eye=.029, eyes=(.74, .50, .20),
                      muzzle=(.150, .066, .042, -.25), tail=.25, sit=(.105, .285, .33), size=.95),
    'cavalier': dict(r=(.122, .108, .112), long=.27, stand=(.235, .245), leg=.036, head=.142, neck=(.085, .185), shift=-.02, collar='#3f6f9c', nose='#1d1615', eye=.041, eyes=(.76, .52, .02),
                     muzzle=(.052, .066, .056, -.38), tail=.24, sit=(.115, .300, .19), size=1.16),
    'beagle': dict(r=(.122, .106, .110), long=.29, stand=(.270, .280), leg=.038, head=.132, neck=(.100, .185), shift=-.04, collar='#4f8a4c', nose='#1d1615', eye=.034, eyes=(.76, .48, .12),
                   muzzle=(.090, .070, .057, -.34), tail=.26, sit=(.115, .325, .20), size=1.14),
    'piglet': dict(near=.96, r=(.158, .172, .158), long=.19, stand=(.235, .235), leg=.044, head=.150, neck=(.120, .115), shift=-.03, collar='#7d5ba6', nose='#eda394', eye=.034, eyes=(.80, .50, .16),
                   muzzle=(.056, .076, .062, -.22), tail=.10, sit=(.150, .285, .15), size=1.17),
}

# ---------------------------------------------------------------- carving
def unit(v): return v / (np.linalg.norm(v) + 1e-12)
def axes(forward, side=V(0, 1, 0)):
    """Forward, side and up as rows."""
    f = unit(np.asarray(forward, float)); s = unit(side - f * np.dot(side, f)); return np.array([f, s, np.cross(f, s)])
def turn(a, x=0, y=0, z=0):
    """Turns a set of axes about its own: x tilts it, y nods it up, z looks to the side."""
    for i, t in ((2, z), (1, -y), (0, x)):
        if t:
            u, c, s = a[i].copy(), math.cos(t), math.sin(t); a = np.array([v * c + np.cross(u, v) * s + u * np.dot(u, v) * (1 - c) for v in a])
    return a

def limb(a, b, ra, rb, flat=None, k=None, tag=0):
    """A round bar from a to b. flat is (axis, how thin): 1 is round, .3 is a leaf."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    def d(p):
        q, o, e = p, a, b
        if flat:
            n, t = unit(flat[0]), flat[1]; squeeze = lambda v: v + np.multiply.outer(v @ n, n) * (1 / t - 1); q, o, e = squeeze(p - a), np.zeros(3), squeeze(b - a)
        w = e - o; h = np.clip(((q - o) @ w) / max(w @ w, 1e-9), 0, 1); return (np.linalg.norm(q - o - h[..., None] * w, axis=-1) - (ra + (rb - ra) * h)) * (flat[1] ** .5 if flat else 1)
    m = max(ra, rb); return dict(d=d, lo=np.minimum(a, b) - m, hi=np.maximum(a, b) + m, k=k, tag=tag)
def egg(c, r, frame=np.eye(3), k=None, tag=0):
    c, r = np.asarray(c, float), np.asarray(r, float)
    def d(p):
        q = (p - c) @ frame.T; n = np.linalg.norm(q / r, axis=-1); return n * (n - 1) / (np.linalg.norm(q / r ** 2, axis=-1) + 1e-9)
    return dict(d=d, lo=c - r.max(), hi=c + r.max(), k=k, tag=tag)

def blend(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)

def skin(value):
    """The surface where a block of distances crosses nought: one point in every cell it passes through, one face on every edge."""
    s = value < 0; cell = np.zeros(np.array(value.shape) - 1, np.int8); near = np.zeros(cell.shape + (3,)); count = np.zeros(cell.shape)
    corners = [np.array(c) for c in np.ndindex(2, 2, 2)]; at = lambda a, c: a[tuple(slice(i, n - 1 + i) for i, n in zip(c, a.shape))]
    for c in corners: cell += at(s, c)
    for c in corners:
        for ax in range(3):
            if c[ax]: continue
            e = c.copy(); e[ax] = 1; u, w = at(value, c), at(value, e); hit = (u < 0) != (w < 0); t = np.where(hit, u / np.where(hit, u - w, 1), 0)
            for i in range(3): near[..., i] += np.where(hit, t if i == ax else c[i], 0)
            count += hit
    live = (cell > 0) & (cell < 8); index = -np.ones(cell.shape, np.int64); index[live] = np.arange(live.sum()); points = near[live] / count[live][:, None] + np.argwhere(live); faces = []
    for ax in range(3):
        o1, o2 = (ax + 1) % 3, (ax + 2) % 3; first, last = [slice(None)] * 3, [slice(None)] * 3; first[ax], last[ax] = slice(0, -1), slice(1, None); a, b = s[tuple(first)], s[tuple(last)]
        for way, hit in ((1, a & ~b), (-1, ~a & b)):
            g = np.argwhere(hit); g = g[(g[:, o1] > 0) & (g[:, o2] > 0)]; ring = []
            for d1, d2 in ((0, 0), (1, 0), (1, 1), (0, 1))[::way]:
                q = g.copy(); q[:, o1] -= d1; q[:, o2] -= d2; ring.append(index[tuple(q.T)])
            faces.append(np.stack(ring, 1))
    return points, np.concatenate(faces)

def carve(solids, paint, k=.03, fine=.008, tuft=None):
    """Blends solids into one skin. paint gives every point its colour from where it is and the tag of the solid it is nearest to."""
    lo = np.min([s['lo'] for s in solids], 0) - .03; hi = np.max([s['hi'] for s in solids], 0) + .03; n = np.ceil((hi - lo) / fine).astype(int) + 1
    p = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * fine for i in range(3)], indexing='ij'), -1); value = np.ones(n)
    for s in solids:
        # A solid only matters near itself.
        reach = (s['k'] or k) * 2 + .02; near = tuple(slice(max(0, int((a - reach - o) / fine)), int((b + reach - o) / fine) + 2) for a, b, o in zip(s['lo'], s['hi'], lo)); value[near] = blend(value[near], s['d'](p[near]), s['k'] or k)
    if tuft: skin_ = np.abs(value) < .05; value[skin_] -= tuft(p[skin_])
    points, faces = skin(value); points = points * fine + lo; tags = np.array([s['tag'] for s in solids])[np.argmin([s['d'](points) for s in solids], 0)]
    colours = {c: _linear(c) for c in {*paint(points, tags)}}; col = np.array([colours[c] for c in paint(points, tags)], np.float32)
    me = bpy.data.meshes.new('skin'); me.from_pydata(points.tolist(), [], faces.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool)); me.color_attributes.new('coat', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', col.ravel())
    if '_coat' not in bpy.data.materials:
        m, t, e = _emission('_coat'); a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'coat'; t.links.new(a.outputs['Color'], e.inputs[0])
    me.materials.append(bpy.data.materials['_coat']); o = bpy.data.objects.new('skin', me); bpy.context.collection.objects.link(o); return o

def pick(n, base, *layers):
    """Colours, the later over the earlier."""
    out = np.full(n, base, object)
    for where, colour in layers: out[where] = colour
    return out
def ripple(p, size, seed=0):
    """Smooth and uneven, between about -1 and 1: for the edge of a patch, or a coat."""
    r = np.random.default_rng(seed); out = 0
    for _ in range(5): out = out + np.sin(p @ (unit(r.normal(size=3)) * math.tau / size * r.uniform(.7, 1.4)) + r.uniform(0, math.tau))
    return out / 2.6

def knots(p, size, seed=11):
    """Round lumps side by side, 1 at the middle of each and 0 in the creases between them."""
    q = p / size; cell = np.floor(q).astype(np.int64); best = np.full(len(p), 9.); shake = np.random.default_rng(seed).uniform(.15, .85, (4096, 3))
    for step in np.ndindex(3, 3, 3): c = cell + np.array(step) - 1; best = np.minimum(best, ((q - c - shake[(c @ np.array([73, 179, 283])) % 4096]) ** 2).sum(-1))
    return np.clip(1 - best / .55, 0, 1)

# ---------------------------------------------------------------- poses
def stance(who, name, i):
    """Where the hip, chest and skull are, how the head is held, and what legs, ears and tail do."""
    c = KINDS[who]; t = math.tau * i / POSES[name]; hz, cz = c['stand']; L = c['long']; nx, nz = c['neck']; short = c['stand'][0] < .2; w = 1 if i else -1
    s = dict(hip=V(-L / 2, 0, hz), chest=V(L / 2, 0, cz), skull=V(L / 2 + nx, 0, cz + nz), nod=.10, tilt=0., look=0., legs=[0., 0, 0, 0], lift=[0., 0, 0, 0], ears=0., tail=(.6, 0.), sit=False)
    if name in ('trot', 'sniff'):
        swing = (.55 if short else .45) if name == 'trot' else .24
        s['legs'] = [swing * math.sin(t + p) for p in (0, math.pi, math.pi, 0)]; s['lift'] = [max(0., math.cos(t + p)) * (.035 if name == 'trot' else .015) for p in (0, math.pi, math.pi, 0)]
    if name == 'trot':
        bob = .014 * math.sin(2 * t); s['hip'][2] += bob; s['chest'][2] -= bob * .5; s['skull'][2] += bob * .8; s['ears'] = .22 + .20 * math.sin(2 * t + 1); s['tail'] = (.75, .45 * math.sin(t))
    if name == 'sniff':
        s['chest'][2] -= .03; s['skull'] = s['chest'] + V(nx + .055, .02 * math.sin(t), -.010 if not short else .035); s['skull'][2] = max(s['skull'][2], c['head'] * 1.0 + .035); s['nod'] = -.55; s['look'] = .16 * math.sin(t); s['tail'] = (1.0, .9 * math.sin(2 * t))
    if name == 'sit':
        a, b, d = c['sit']; s.update(hip=V(-d / 2, 0, a), chest=V(d / 2, 0, b), sit=True, nod=.36, tilt=.13, look=.0, tail=(.25, .75 * w)); s['skull'] = s['chest'] + V(nx * .62, 0, nz + .035)
    if who == 'biscotti' and s['sit']: s.update(nod=.24, tilt=0.); s['skull'][2] += .012   # a professional does not tilt the head
    if name == 'dig':
        low = c['head'] * .9 + .04; s['chest'][2] = max(c['r'][0] + .012, cz - .085); s['hip'][2] += .02; s['skull'] = s['chest'] + V(nx + .035, 0, .02); s['skull'][2] = max(low, s['skull'][2]); s['nod'] = -.42; s['tilt'] = .08 * w
        s['legs'] = [.75 if i else -.1, -.1 if i else .75, -.1, -.1]; s['lift'] = [.05 if i else 0, 0 if i else .05, 0, 0]; s['tail'] = (1.15, .6 * w); s['ears'] = .15
    return s

# ---------------------------------------------------------------- the animals
def animal(who, s, fine=.008):
    c = KINDS[who]; pig, curly = who == 'piglet', who == 'biscotti'; R = c['head']; hip, chest, skull = s['hip'], s['chest'], s['skull']; rc, rb, rh = c['r']; parts = []; add = lambda *a, **k: parts.append(carve(*a, fine=k.pop('fine', fine), **k))
    spine = axes(chest - hip); H = turn(axes(V(1, 0, 0)), x=s['tilt'], y=s['nod'], z=s['look']); at = lambda f, y, u: skull + (H[0] * f + H[1] * y + H[2] * u) * R; long = np.linalg.norm(chest - hip)
    # ---- the coat: body, legs, neck and head in one skin. Tags: 0 body, 1 head, 2 to 5 legs (front left and right, back left and right), 6 tail
    belly = (hip + chest) / 2 - spine[2] * (.012 if not s['sit'] else -.008); solids = [limb(hip, belly, rh, rb), limb(belly, chest, rb, rc), egg(chest + spine[0] * .02 - V(0, 0, .02), (rc * .98, rc * .92, rc * 1.08))]
    if s['sit']: solids.append(egg((hip + chest) / 2 * V(1, 1, 0) + V(0, 0, hip[2] * .95), (long * .42, rb * .80, hip[2] * .72), k=.04))   # no daylight under the belly
    for i, (o, y) in enumerate(((chest, .62 * rc), (chest, -.62 * rc), (hip, .66 * rh), (hip, -.66 * rh))):
        a, up, T, back = s['legs'][i], s['lift'][i], c['leg'], i > 1; paw = T * c.get('paw', 1.18 if not pig else 1.0)
        if s['sit'] and back:
            side = math.copysign(1, y); foot = V(hip[0] + rh * .95 + .035, y + side * .050, paw * .8); knee = V(hip[0] + rh * .30, y + side * .035, hip[2] * .98)
            solids += [egg(knee - V(.012, 0, .015), (rh * .80, rh * .52, rh * .82), k=.02, tag=2 + i), limb(knee - V(0, -side * .01, hip[2] * .6), foot, T * 1.05, T, tag=2 + i, k=.02)]
        else:
            top = o + V(.012 if not back else -.015, y, -.03); length = top[2] - paw * .8; foot = V(top[0] + length * math.sin(a) + (.02 if s['sit'] else 0), y, paw * .8 + up); knee = (top + foot) / 2 + V((.018 if not back else -.028) + .03 * up / .035 * (1 if not back else .3), 0, .01)
            solids += [limb(top, knee, T * (1.35 if back else 1.2), T * 1.02, tag=2 + i, k=.025), limb(knee, foot, T * 1.02, T * .95, tag=2 + i, k=.02)]
            if back: solids.append(egg(top + V(.012, 0, .0), (rh * .62, rh * .42, rh * .78), k=.03, tag=2 + i))
        solids.append(egg(foot + V(.016 if not pig else .004, 0, 0), (paw * (1.45 if not pig else 1.12), paw * 1.08, paw * .80), k=.012, tag=2 + i))
        if who == 'cavalier' and not s['sit']: solids.append(limb((top + foot) / 2 + V(-.028, 0, .02), foot + V(-.035, 0, .025), .026, .012, tag=2 + i, k=.02))
    solids.append(limb(chest + V(.01, 0, .035), skull - H[0] * R * .15 - H[2] * R * .2, rc * .80, R * .66, k=.05))
    ml, m0, m1, drop = c['muzzle']; bridge = at(.55, 0, drop); tip = at(.72, 0, drop - .08) + H[0] * ml
    solids += [egg(skull, (R * 1.02, R * .98, R * .96), H, k=.03, tag=1), egg(at(.30, .42, -.30), (R * .58,) * 3, H, k=.03, tag=1), egg(at(.30, -.42, -.30), (R * .58,) * 3, H, k=.03, tag=1)]
    if pig: solids.append(limb(bridge, tip, m0, m1, k=.035, tag=1))
    else:
        # The lips hang a little on either side, which is where the smile is.
        solids += [limb(bridge, tip, m0, m1, k=.035, tag=1)] + [limb(bridge + H[1] * y * .024 - H[2] * .018, tip + H[1] * y * .022 - H[2] * .016 - H[0] * .010, m0 * .72, m1 * .74, k=.012, tag=1) for y in (-1, 1)]
    if who == 'cavalier': solids += [egg(at(.05, 0, .42), (R * .72, R * .68, R * .56), H, k=.03, tag=1), egg(chest + V(.055, 0, -.055), (.062, .072, .098), k=.03)]   # a domed brow, and a ruff
    if curly: solids += [egg(at(-.02, 0, .52), (R * .74, R * .74, R * .58), H, k=.03, tag=1), egg(at(.92, 0, -.62), (R * .46, R * .52, R * .40), H, k=.03, tag=1)]   # a topknot, and a beard
    if pig: solids += [egg(at(-.05, y * .52, -.52), (R * .52, R * .46, R * .44), H, k=.03, tag=1) for y in (-1, 1)]   # jowls
    # ---- tail
    lift, wag = s['tail']; root = hip - spine[0] * rh * .80 + V(0, 0, rh * .42); T = c['tail']
    if pig:
        curl = [root + V(-.004 - T * .85 * u, .034 * math.sin(u * 9.4 + wag), .030 + .034 * math.cos(u * 9.4 + wag) - .034 + .04 * u) for u in np.linspace(0, 1, 13)]; tail = [limb(a, b, .015 - .006 * j / 12, .015 - .006 * (j + 1) / 12, k=.004) for j, (a, b) in enumerate(zip(curl, curl[1:]))]
    else:
        lift = {'beagle': lift * .55 + .95, 'cavalier': lift * .8 + .02, 'dachshund': lift * .7 - .02, 'mudge': lift * .75 + .10, 'biscotti': lift * .6 + .45}[who]; bend = {'beagle': -.5, 'cavalier': -.6, 'dachshund': .7, 'mudge': .9, 'biscotti': 1.3}[who]
        if s['sit']: lift = {'beagle': 1.05, 'cavalier': .22, 'dachshund': .30, 'mudge': .40, 'biscotti': .75}[who]
        pts, d = [root], 8
        for j in range(d): u = j / (d - 1); l = lift + bend * (u - .3); y = wag * (.5 + .6 * u); pts.append(pts[-1] + V(-math.cos(l) * math.cos(y), math.sin(y) * max(.45, math.cos(l)), math.sin(l)) * T / d)
        for q in pts: q[2] = max(q[2], .03)
        thick = {'beagle': (.029, .021), 'cavalier': (.026, .022), 'dachshund': (.030, .011), 'mudge': (.034, .015), 'biscotti': (.036, .028)}[who]; tail = [limb(a, b, thick[0] + (thick[1] - thick[0]) * j / d, thick[0] + (thick[1] - thick[0]) * (j + 1) / d, k=.01, tag=6) for j, (a, b) in enumerate(zip(pts, pts[1:]))]
        if who == 'cavalier': tail += [limb(a - V(0, 0, .010), a + V(-.030, 0, -.045 * math.sin(math.pi * (j + 1.5) / 9)), .020, .008, k=.014, tag=6) for j, a in enumerate(pts[1:-1])]
        solids += tail
    # ---- markings
    def places(p):
        q = (p - hip) @ spine.T; h = (p - skull) @ H.T / R; return q[:, 0] / long, q[:, 1] / rc, q[:, 2] / rc, h[:, 0], h[:, 1], h[:, 2]
    def coat(p, tag):
        t, y, z, f, hy, hu = places(p); body, head, leg, tl = tag == 0, tag == 1, (tag >= 2) & (tag <= 5), tag == 6; e = ripple(np.stack([t, y, z], 1), 1.4, 3) * .10; ay, g = np.abs(hy), p[:, 2]; n = len(p); front = t > .55
        if who == 'mudge':
            tan, cream = '#d79a5c', '#f0d3a2'
            return pick(n, '#ad5a2b', (body & (((t - .27) / .46) ** 2 + (y / .92) ** 2 + ((z - .95) / .80) ** 2 < 1 + e * 2), '#4a3029'), (head & (f > .80 + .25 * np.clip(hu + .1, 0, 1)) & (hu < .10), tan),
                        (head & (f > .15) & (hu < -.42), tan), (body & (t > 1.02) & (np.abs(y) < .62 + e) & (z < .10 + e), cream), (leg & (g < np.where((tag > 3) & s['sit'], .062, .125) + e * .15), tan), (tl, '#4a3029'), (tl & (np.linalg.norm(p - pts[-1], axis=1) < T * .14), cream))
        if curly: return pick(n, '#ead6ae', (head & (((f - .02) / .62) ** 2 + (hy / .60) ** 2 + ((hu - 1.0) / .42) ** 2 < 1 + e * 3), '#d6b57e'), (head & (f > .74) & (hu < .08), '#f8eed8'), (tl, '#d6b57e'), (leg & (g < np.where((tag > 3) & s['sit'], .062, .11) + e * .15), '#f8eed8'),
                              ((f < .55) & (g > .13) & (knots(p - chest, .062) < knots(p - chest + V(.004, 0, .016), .062) - .20), '#d6bb88'))   # the shaded side of every curl
        if who == 'dachshund':
            tan = '#dc9450'; brow = ((f - .74) / .17) ** 2 + ((ay - .36) / .15) ** 2 + ((hu - .56) / .17) ** 2 < 1
            return pick(n, '#44322d', (head & (hu < -.12 + .10 * np.clip(f - .9, 0, 1)) & (f > .15), tan), (head & (f > .95) & (ay > .16) & (hu < .02), tan), (head & brow, tan), (leg & (g < .105), tan), ((body | leg) & (t < -.02) & (((y / .72) ** 2 + ((z + .15) / .62) ** 2) < 1 + e), tan), (body & front & (z < -.12) & (np.abs(y) < .95) & (t > 1.0), tan), (body & (z < -.72), tan))
        if who == 'cavalier':
            red = '#b2562a'; blot = lambda ct, cy, cz, r: ((t - ct) / .42) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 * .8 < (r + e) ** 2
            return pick(n, WHITE, (body & (blot(.42, .35, .85, .72) | blot(-.18, -.35, .5, .78) | blot(.75, -.75, .75, .55) | blot(.12, -1.0, .25, .50)), red), ((tag == 5) & (g > .135 + e * .12 + .25 * np.clip(t - .2, 0, 1)), red),
                        (head & (ay > .24 - .10 * np.clip(hu, 0, 1) + .5 * np.clip(-hu - .25, 0, 1)) & (hu > -.50 + .25 * np.clip(f, 0, 1)) & (f < 1.05), red), (head & (ay < .13) & (hu > .80) & (np.abs(f + .02) < .16), red), (tl & (p @ -spine[0] < (root + V(-.06, 0, 0)) @ -spine[0]), red))
        if who == 'beagle':
            tan = '#c97a36'; q = np.linalg.norm(p - pts[-1], axis=1)
            return pick(n, WHITE, (body & (z > -.42 + e) & (t < 1.0 + e), tan), (body & (z > .10 + e * 1.5 - .25 * np.clip(.5 - np.abs(t - .45), 0, .5)) & (t < .98 + e) & (t > -.30), BLACK), (leg & (g > .150 + e * .1) & (tag > 3), tan), (leg & (g > .23) & (tag < 4), tan),
                        (head & (ay > .22 - .11 * np.clip(hu, 0, 1) + .4 * np.clip(-hu - .15, 0, 1)) & (f < 1.05) & (hu > -.52 + .24 * np.clip(f, 0, 1)), tan), (tl, BLACK), (tl & (q < T * .36), WHITE))
        ginger, cream, dark = '#d47d3a', '#f1dcb8', '#40302c'; blot = lambda ct, cy, cz, r: ((t - ct) * long / rc) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < (r + e * 1.3) ** 2
        return pick(n, ginger, ((body | leg) & (t > .72 + e * 1.2) & (t < 1.35), cream), (body & (blot(.12, .55, .70, .56) | blot(-.35, -.75, .40, .50)), dark), (((tag == 5) | body) & blot(.02, -1.05, .10, .52), dark), (leg & (tag < 4), cream), (head & (ay < .16 + .10 * np.clip(f, 0, 1) - .1 * np.clip(hu - .5, 0, 1)) & (f > .1), cream), (head & (f > .86) & (hu < .18), cream), (leg & (g < .038), dark))
    # A collar, so that anybody can see whose it is; and a smile, in the picture that is big enough for one.
    low = chest + V(.01, 0, .035); neck = skull - H[0] * R * .15 - H[2] * R * .2; mid = low * .50 + neck * .50; u = unit(neck - low); wide = rc * .40 + R * .33
    round_ = lambda p: (np.abs((p - mid) @ u) < (.025 if who == 'dachshund' else .017)) & (np.linalg.norm(p - mid, axis=-1) < wide * 1.9)
    front = (tip - skull) @ H[0] / R + m1 / R; line = (tip - skull) @ H[2] / R - m1 / R * .42
    def paint(p, tag):
        out = coat(p, tag); out[round_(p) & ((tag < 2) | (tag > 5))] = c['collar']
        if fine < .006:
            _, _, _, f, _, hu = places(p); x = np.clip((front - f) / (front - .62), 0, 1.0); out[(tag == 1) & (f > .62) & (np.abs(hu - line + .16 * x - (.60 if pig else .42) * x ** 3) < .022)] = INK
        return out
    # The piglet's coat stands up in tufts, and Biscotti's is all curls.
    def curls(p):
        if not curly: return 0
        face = np.clip(((p - skull) @ H[0] / R - .25) / .35, 0, 1) * np.clip((.75 - (p - skull) @ H[2] / R) / .2, 0, 1); return .024 * knots(p - chest, .062) * (1 - .92 * face)   # but not over the eyes
    hair = lambda p: .007 * round_(p) + (.0050 * ripple(p - skull, .050, 4) * (p[..., 2] > .06) if pig else curls(p))
    add(solids, paint, tuft=hair)
    flat = lambda colour: lambda p, tag: pick(len(p), colour)
    if pig: add(tail, flat('#e8a48f'), fine=fine * .7)
    # ---- ears hang from the head, but straight down
    down = V(0, 0, -1)
    for y in (-1, 1):
        out = H[1] * y; hang = unit(down * .8 - H[2] * .45); swing = s['ears']
        if pig:
            # Big soft triangles, upright so that the near one is not foreshortened from above, with tips that nod forward.
            base, d = at(-.04, y * .54, .66), unit(H[2] * .95 + out * .14 + H[0] * (.06 - .4 * swing)); tall, bend = .94, .16
            if s['nod'] < 0: base, d, tall, bend = at(-.24, y * .54, .70), unit(V(-.25, 0, .95) + out * .02), 1.08, 0   # head down: up and back, or they look like cross eyebrows
            n_ = unit(H[0] + out * .45); n_ = unit(n_ - d * np.dot(n_, d)); half, peak = base + d * R * .38, base + d * R * tall + n_ * R * bend
            add([limb(base, half, R * .34, R * .36, flat=(n_, .50), k=.02), limb(half, peak, R * .36, R * .09, flat=(n_, .50), k=.03)], flat('#4a302a'), fine=fine * .8)
            add([limb(base + d * R * .16 + n_ * R * .20, half + d * R * .32 + n_ * R * .26, R * .25, R * .09, flat=(n_, .30))], flat('#f0b3a0'), fine=fine * .7); continue
        if who == 'mudge':
            # Two big pricked ears, upright so that the near one is not foreshortened from above.
            base, d = at(-.10, y * .50, .66), unit(H[2] * .95 + out * .10 - H[0] * (.02 + .4 * swing)); n_ = unit(H[0] + out * .10); n_ = unit(n_ - d * np.dot(n_, d)); half, peak = base + d * R * .36, base + d * R * 1.20
            add([limb(base, half, R * .36, R * .37, flat=(n_, .36), k=.02), limb(half, peak, R * .37, R * .06, flat=(n_, .36), k=.03)], flat('#d79a5c'), fine=fine * .8)
            add([limb(base + d * R * .12 + n_ * R * .16, half + d * R * .34 + n_ * R * .17, R * .24, R * .08, flat=(n_, .30))], flat('#eab09a'), fine=fine * .7); continue
        lift, reach, w0, w1, fold = {'dachshund': (.42, 1.45, .26, .40, .10), 'cavalier': (.46, 1.62, .30, .46, .20), 'beagle': (.44, 1.38, .28, .42, .16), 'biscotti': (.44, 1.02, .30, .44, 0)}[who]
        base = at(-.22, y * .74, lift); shoulder = base + (out * .34 - H[2] * .10) * R; d = unit(hang + out * (.10 + swing) - H[0] * swing * .5); end = shoulder + d * R * reach; n_ = unit(out - d * np.dot(out, d)); fl = (n_, .34); colour = {'dachshund': '#74452f', 'cavalier': '#93411f', 'beagle': '#a85a26', 'biscotti': '#c79a5c'}[who]
        ear = [limb(base, shoulder, R * w0 * .8, R * w0, k=.03), limb(shoulder, (shoulder + end) / 2, R * w0, R * w1, flat=fl, k=.03), limb((shoulder + end) / 2, end - d * R * w1 * .5, R * w1, R * w1 * .86, flat=fl, k=.02)]
        if who == 'cavalier': ear += [limb(end - d * R * .55 + H[0] * R * x, end + d * R * (.24 - abs(x) * .6) + H[0] * R * x * 1.35 + out * R * .05, R * .17, R * .04, flat=(n_, .5), k=.014) for x in (-.34, -.12, .12, .34)]   # feathers
        add(ear, flat(colour), fine=fine * .8, tuft=curls if curly else None)
    # ---- eyes, nose, mouth
    ex, ey, ez = c['eyes']; er = c['eye']
    for y in (-1, 1):
        e = unit(V(ex, y * ey, ez)); spot = at(*(e * V(1.0, .97, .95))) - (H.T @ e) * er * .25; look = unit(H.T @ e * .7 + H[0] * .5)
        if who in EYES: add([egg(spot - look * er * .52, (er * 1.30,) * 3)], flat(EYES[who]), fine=fine * .6)
        add([egg(spot, (er,) * 3)], flat('#17100f'), fine=fine * .5)
        g = spot + look * er * .56 + H[2] * er * .40 + H[1] * er * .16; add([egg(g, (er * .42,) * 3)], flat('#fffaf0'), fine=fine * .35)
    if pig:
        face = unit(H[0] + H[2] * .22); disc = tip + H[0] * m1 * .78; F = axes(face, H[1]); add([egg(disc, (.030, m1 * 1.08, m1 * .90), F)], flat(c['nose']), fine=fine * .6)
        for y in (-1, 1): add([egg(disc + face * .023 + F[1] * y * m1 * .40, (.012, m1 * .17, m1 * .30), turn(F, x=y * .25))], flat('#7c3a35'), fine=fine * .4)
        # Two little tassels under the chin, which only this breed wears.
        for y in (-1, 1): r0 = at(.34, y * .50, -.84); add([limb(r0, r0 + V(.010, y * .010, -.052), .013, .018), egg(r0 + V(.010, y * .010, -.060), (.021, .021, .024))], flat('#f1dcb8'), fine=fine * .6)
        lock = [limb(at(-.10 + .10 * j, .10 * x, .86), at(.10 + .22 * j, .34 * x, 1.32 - .10 * abs(x)), R * .13, R * .025, k=.014) for j, x in enumerate((-1.1, .1, 1.0))]; add(lock, flat(ginger_), fine=fine * .7)
        crest = [limb(hip + (chest - hip) * u + spine[2] * rb * .93, hip + (chest - hip) * (u - .16) + spine[2] * rb * 1.17, .024, .006, k=.012) for u in (.0, .35, .7, 1.0)]; add(crest, flat('#8a4a22'), fine=fine * .7)
    else:
        nose = tip + H[0] * m1 * .82 + H[2] * m1 * .42; nr = m1 * (.46 if who != 'dachshund' else .56); add([egg(nose, (nr * .85, nr * 1.25, nr * .85), H)], flat(c['nose']), fine=fine * .5); add([egg(nose + H[0] * nr * .45 + H[2] * nr * .62 + H[1] * nr * .3, (nr * .28, nr * .40, nr * .22), H)], flat('#cbbfb4'), fine=fine * .35)
        if s['sit'] and who == 'beagle': add([limb(tip - H[2] * m1 * .95 + H[0] * .012, tip - H[2] * m1 * 1.62 + H[0] * .022, .022, .021, flat=(H[0], .45))], flat('#e0776c'), fine=fine * .6)
    across = axes(u)[2]; across = across if across @ V(1, 0, -1) > 0 else -across; tag = mid + across * (rc * .66 + R * .33 + .016); add([egg(tag, (.017, .019, .019))], flat('#f0c04a'), fine=fine * .5)
    return group(parts, scale=c['size'])
ginger_ = '#c06a2c'
EYES = {'cavalier': '#7a3a1c', 'dachshund': '#94602f', 'mudge': '#6e3517'}   # a rim, where the coat is dark
SUN = (-.8, .3, 2.3)   # higher than in the orchard, so that no shadow is cut off

def turned(g, heading, shift):
    a = -math.tau * heading / HEADINGS; g.rotation_euler = (0, 0, a); g.location = (shift * math.cos(a), shift * math.sin(a), 0)

def printing(path, size, room, **k):
    """Prints one picture. Shadows fade out before the edge, and an animal that comes too near it is an error."""
    pull(path, size, size, **{'seed': 7, **k}); im = np.asarray(Image.open(path)).astype(np.float32); left, top, right, bottom = room; h, w = im.shape[:2]; a = im[..., 3]
    ramp = lambda n, before, after: np.clip(np.minimum(np.arange(n) / max(before, 1e-3), np.arange(n)[::-1] / max(after, 1e-3)), 0, 1)
    for name, edge in (('left', a[:, :2]), ('right', a[:, -2:]), ('top', a[:2]), ('bottom', a[-2:])):
        if edge.max() > 160: raise SystemExit(f'{path}: cut off at the {name}')
    solid = a > 160; fade = np.minimum(ramp(h, top, bottom)[:, None], ramp(w, left, right)[None]); im[..., 3] = np.where(solid, a, a * fade); Image.fromarray(im.astype(np.uint8), 'RGBA').save(path)

def sheet(out, who, name, headings=range(HEADINGS), columns=None):
    tmp, n = f'{out}/_{who}-{name}.png', columns or POSES[name]; full = Image.new('RGBA', (SIZE * 2 * n, SIZE * 2 * len(headings)))
    for i in range(n):
        reset(); stage(SIZE, SIZE, OX, OY, px=80, elev=math.radians(48), azim=90, scale=2, sun=SUN); g = animal(who, stance(who, name, i))
        for row, j in enumerate(headings):
            # Heading 0 walks to the right, and they go round clockwise, as on a screen.
            turned(g, j, KINDS[who]['shift'] * KINDS[who]['size']); printing(tmp, SIZE, (8, 8, 14, 8), spp=10, outline=1, pitch=6, shadow=.45); full.paste(Image.open(tmp), (i * SIZE * 2, row * SIZE * 2))
    full.save(f'{out}/dog-{who}-{name}.png'); os.unlink(tmp)

def sitting(out, who):
    """The picture for the kennel."""
    reset(); stage(200, 200, 96, 168, px=250 * KINDS[who].get('near', 1), elev=math.radians(14), azim=90, scale=2, sun=SUN); s = stance(who, 'sit', 0); s['nod'] = .14; g = animal(who, s, fine=.0045); g.scale = (1, 1, 1); g.rotation_euler = (0, 0, -1.0); printing(f'{out}/kennel-{who}.png', 200, (8, 0, 50, 0), spp=40)

if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        who, _, name = a.partition('-'); sitting(out, who) if name == 'kennel' else sheet(out, who, name)
