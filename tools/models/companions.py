"""The animals that find truffles: Mudge, the hired Biscotti, and a dachshund, a cavalier, a beagle and a piglet. Baked at sixteen headings.

Every piece is a smooth blend of simple solids, and its markings are
painted by where a point lies on the animal, so that a blaze or a saddle stays where it belongs in every pose.
Usage: companions.py <out dir> <id>-<pose or kennel> ...
"""
import math, os, sys
import numpy as np
from press import *
from press import _emission, _linear
from mathutils import Matrix

SIZE, OX, OY, HEADINGS = 104, 52, 66, 16
POSES = {'trot': 6, 'sniff': 6, 'sit': 2, 'dig': 2, 'lie': 1}   # how many frames each has

V = lambda *p: np.array(p, np.float64)
WHITE, BLACK = '#f6ecda', '#3b2b28'
KINDS = {
    'mudge': dict(r=(.128, .108, .114), long=.30, stand=(.285, .297), leg=.040, head=.134, neck=(.100, .212), shift=-.045, collar='#2f8a88', nose='#1d1615', eye=.024, eyes=(.88, .36, .10),
                  muzzle=(.108, .068, .052, -.36), tail=.27, sit=(.115, .335, .20), size=1.13, paw=1.42, near=.83),
    'biscotti': dict(r=(.134, .124, .126), long=.27, stand=(.268, .280), leg=.044, head=.138, neck=(.085, .195), shift=-.02, collar='#c2371f', nose='#5a3427', eye=.024, eyes=(.89, .36, .07),
                     muzzle=(.066, .080, .072, -.36), tail=.19, sit=(.125, .325, .19), size=1.12, near=.90),
    # r: chest, belly and hip. long: from hip to chest. leg: how far the hip and the chest stand above the ground, and how thick a leg is.
    # head: how big the skull is. neck: where the skull is from the chest, forward and up. size: how big it stands in its frame. shift: moves the animal to the middle of its frame.
    # paw: how large a foot is for its leg. near: how close the Kennel's picture is taken. middle: where the animal stands in it, from the left.
    'dachshund': dict(r=(.112, .100, .104), long=.44, stand=(.170, .178), leg=.036, head=.122, neck=(.115, .150), shift=-.085, collar='#f6e6bd', nose='#1d1615', eye=.027, eyes=(.80, .43, .19),
                      muzzle=(.150, .066, .042, -.25), tail=.25, sit=(.105, .285, .33), size=.95),
    'cavalier': dict(r=(.122, .108, .112), long=.27, stand=(.235, .245), leg=.036, head=.142, neck=(.085, .185), shift=-.02, collar='#3f6f9c', nose='#1d1615', eye=.027, eyes=(.88, .37, .07),
                     muzzle=(.052, .066, .056, -.38), tail=.24, sit=(.115, .300, .19), size=1.16),
    'beagle': dict(r=(.122, .106, .110), long=.29, stand=(.270, .280), leg=.038, head=.132, neck=(.100, .185), shift=-.04, collar='#4f8a4c', nose='#1d1615', eye=.026, eyes=(.88, .37, .09),
                   muzzle=(.090, .070, .057, -.34), tail=.26, sit=(.115, .325, .20), size=1.14),
    'piglet': dict(near=.93, middle=74, r=(.160, .182, .166), long=.24, stand=(.262, .258), leg=.034, head=.158, neck=(.150, .070), shift=-.080, collar='#7d5ba6', eye=.028, eyes=(.72, .64, .10),
                   muzzle=(.040, .070, .066, -.20), sit=(.150, .270, .17), size=1.07),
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

def surface(solids, start, way, k=.03):
    """Where a ray from inside leaves the blended solids, and which way the surface faces there."""
    def value(p):
        v = np.ones(len(p))
        for s in solids: v = blend(v, s['d'](p), s['k'] or k)
        return v
    t = np.linspace(0, .5, 1001); v = value(start + np.multiply.outer(t, unit(way))); spot = start + unit(way) * t[np.nonzero(v < 0)[0].max()]
    return spot, unit(np.array([value((spot + d)[None])[0] - value((spot - d)[None])[0] for d in np.eye(3) * .003]))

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

def leaf(points, root, right, up, thick, tag=0):
    """A flat leaf with a soft outline, drawn on the plane of right and up. Its 'rim' says how far a point is inside the outline."""
    q = np.array(points, float)
    for _ in range(3): n = np.roll(q, -1, 0); q = np.stack([q * .75 + n * .25, q * .25 + n * .75], 1).reshape(-1, 2)
    n = np.roll(q, -1, 0); e = n - q; face = np.cross(right, up); world = root + q[:, :1] * right + q[:, 1:] * up
    def rim(p):
        w = p - root; w = np.stack([w @ right, w @ up], -1); best, inside = np.full(w.shape[:-1], 1e9), np.zeros(w.shape[:-1], bool)
        for a, b, d in zip(q, n, e):
            v = w - a; h = np.clip((v @ d) / (d @ d), 0, 1); best = np.minimum(best, ((v - h[..., None] * d) ** 2).sum(-1))
            inside ^= ((a[1] > w[..., 1]) != (b[1] > w[..., 1])) & (w[..., 0] < d[0] * (w[..., 1] - a[1]) / (d[1] if d[1] else 1e-9) + a[0])
        return np.where(inside, 1, -1) * np.sqrt(best)
    return dict(d=lambda p: np.maximum(-rim(p), np.abs((p - root) @ face) - thick), lo=world.min(0) - thick, hi=world.max(0) + thick, k=.002, tag=tag), rim

def carve(solids, paint, k=.03, fine=.008, tuft=None, grid=None):
    """Blends solids into one skin. paint gives every point its colour from where it is and the tag of the solid it is nearest to.
    grid keeps where the first of several skins began, so that the others have their points in the same places."""
    lo = np.min([s['lo'] for s in solids], 0) - .03
    if grid: lo = grid[0] + np.floor((lo - grid[0]) / fine) * fine
    elif grid is not None: grid.append(lo)
    hi = np.max([s['hi'] for s in solids], 0) + .03; n = np.ceil((hi - lo) / fine).astype(int) + 1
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
    if who in SOFT and name in ('trot', 'sit'): s['nod'] -= .11 if who != 'mudge' else .24   # with a long snout: or, from behind, the nose stands up over the head like a third ear
    if name == 'dig':
        low = c['head'] * .9 + .04; s['chest'][2] = max(c['r'][0] + .012, cz - .085); s['hip'][2] += .02; s['skull'] = s['chest'] + V(nx + .035, 0, .02); s['skull'][2] = max(low, s['skull'][2]); s['nod'] = -.42; s['tilt'] = .08 * w
        s['legs'] = [.75 if i else -.1, -.1 if i else .75, -.1, -.1]; s['lift'] = [.05 if i else 0, 0 if i else .05, 0, 0]; s['tail'] = (1.15, .6 * w); s['ears'] = .15
    if name == 'lie':
        # On its belly, with the paws in front of it and the head up: it rests, and is well.
        rc, _, rh = c['r']; s['hip'][2], s['chest'][2] = rh * .96, rc * 1.0; s['skull'] = s['chest'] + V(nx * .95, 0, nz * .86); s['reach'] = [.10, .10, .05, .05]; s['tail'] = (0, .7); s['nod'] = .12 if who != 'dachshund' else .34   # or the dark brow hides its eyes
    if who in SOFT and s['nod'] < 0:
        # A long snout touches the ground, but doesn't go into it.
        snout, r1 = SOFT[who]; s['skull'][2] = max(s['skull'][2], .004 - c['head'] * (math.sin(s['nod']) * (.72 + snout + r1 * .6) + math.cos(s['nod']) * (c['muzzle'][3] - .04 - r1)))
    return s

# ---------------------------------------------------------------- the animals
def animal(who, s, fine=.008, camera=None):
    if who == 'piglet': return piglet(s, fine, camera)
    c = KINDS[who]; curly = who == 'biscotti'; R = c['head']; hip, chest, skull = s['hip'], s['chest'], s['skull']; rc, rb, rh = c['r']; parts = []; add = lambda *a, **k: parts.append(carve(*a, fine=k.pop('fine', fine), **k))
    on = s.get('on', skull)   # where the neck ends, which stays when the head moves in the kennel
    spine = axes(chest - hip); H = turn(axes(V(1, 0, 0)), x=s['tilt'], y=s['nod'], z=s['look']); nape = turn(axes(V(1, 0, 0)), x=s.get('nape', s['tilt']), y=s['nod'], z=s['look']); at = lambda f, y, u: skull + (H[0] * f + H[1] * y + H[2] * u) * R; long = np.linalg.norm(chest - hip)
    # ---- the coat: body, legs, neck and head in one skin. Tags: 0 body, 1 head, 2 to 5 legs (front left and right, back left and right), 6 tail
    belly = (hip + chest) / 2 - spine[2] * (.012 if not s['sit'] else -.008); solids = [limb(hip, belly, rh, rb), limb(belly, chest, rb, rc), egg(chest + spine[0] * .02 - V(0, 0, .02), (rc * .98, rc * .92, rc * 1.08))]
    if s['sit']: solids.append(egg((hip + chest) / 2 * V(1, 1, 0) + V(0, 0, hip[2] * .95), (long * .42, rb * .80, hip[2] * .72), k=.04))   # no daylight under the belly
    feet = []
    for i, (o, y) in enumerate(((chest, .62 * rc), (chest, -.62 * rc), (hip, .66 * rh), (hip, -.66 * rh))):
        a, up, T, back = s['legs'][i], s['lift'][i], c['leg'], i > 1; paw = T * c.get('paw', 1.18)
        if s['sit'] and back:
            side = math.copysign(1, y); foot = V(hip[0] + rh * .95 + .035, y + side * .050, paw * .8); knee = V(hip[0] + rh * .30, y + side * .035, hip[2] * .98)
            solids += [egg(knee - V(.012, 0, .015), (rh * .80, rh * .52, rh * .82), k=.02, tag=2 + i), limb(knee - V(0, -side * .01, hip[2] * .6), foot, T * 1.05, T, tag=2 + i, k=.02)]
        else:
            top = o + V(.012 if not back else -.015, y, -.03); length = top[2] - paw * .8; foot = V(top[0] + length * math.sin(a) + (.02 if s['sit'] else 0) + s.get('reach', (0,) * 4)[i], y, paw * .8 + up); knee = (top + foot) / 2 + V((.018 if not back else -.028) + .03 * up / .035 * (1 if not back else .3), 0, .01)
            solids += [limb(top, knee, T * (1.35 if back else 1.2), T * 1.02, tag=2 + i, k=.025), limb(knee, foot, T * 1.02, T * .95, tag=2 + i, k=.02)]
            if back: solids.append(egg(top + V(.012, 0, .0), (rh * .62, rh * .42, rh * .78), k=.03, tag=2 + i))
        feet.append((foot + V(.016, 0, 0), paw)); solids.append(egg(foot + V(.016, 0, 0), (paw * 1.45, paw * 1.08, paw * .80), k=.012, tag=2 + i))
        if who == 'cavalier' and not s['sit']: solids.append(limb((top + foot) / 2 + V(-.028, 0, .02), foot + V(-.035, 0, .025), .026, .012, tag=2 + i, k=.02))
    solids.append(limb(chest + V(.01, 0, .035), on - nape[0] * R * .15 - nape[2] * R * .2, rc * .80, R * .66, k=.05))
    soft = who in SOFT; ml, m0, m1, drop = c['muzzle']; bridge = at(.55, 0, drop); tip = at(.72, 0, drop - .08) + H[0] * ml
    solids += [egg(skull, (R * 1.02, R * .98, R * .96), H, k=.03, tag=1), egg(at(.30, .42, -.30), (R * .58,) * 3, H, k=.03, tag=1), egg(at(.30, -.42, -.30), (R * .58,) * 3, H, k=.03, tag=1)]
    if soft:
        full = 1.0 if who == 'mudge' else 1.08   # how broad the head is
        solids += [egg(at(0, 0, .02), (R * .98, R * full, R * .95), H, k=.03, tag=1)] + [egg(at(.28, y * (full - .56), -.30), (R * .58,) * 3, H, k=.03, tag=1) for y in (-1, 1)]
        # A muzzle that comes out of the face: a bridge that narrows to the nose, two soft lips along its sides, and a jaw under them that is a little shorter.
        snout, r1 = SOFT[who]; f1 = .72 + snout; low_ = drop - .04
        solids += [limb(at(.50, 0, drop + .02), at(f1, 0, low_ + .05), R * .42, R * r1, k=.025, tag=1), limb(at(.50, 0, drop - .24), at(f1 - .16, 0, low_ - .20), R * .30, R * r1 * .62, k=.02, tag=1)]
        solids += [limb(at(.60, y * .16, drop - .08), at(f1, y * r1 * .42, low_ - .05), R * .30, R * r1 * .86, k=.018, tag=1) for y in (-1, 1)]
    # The lips hang a little on either side, which is where the smile is.
    else: solids += [limb(bridge, tip, m0, m1, k=.035, tag=1)] + [limb(bridge + H[1] * y * .024 - H[2] * .018, tip + H[1] * y * .022 - H[2] * .016 - H[0] * .010, m0 * .72, m1 * .74, k=.012, tag=1) for y in (-1, 1)]
    if who == 'cavalier': solids += [egg(at(.05, 0, .42), (R * .72, R * .68, R * .56), H, k=.03, tag=1), egg(chest + V(.055, 0, -.055), (.062, .072, .098), k=.03)]   # a domed brow, and a ruff
    if curly: solids += [egg(at(-.02, 0, .52), (R * .74, R * .74, R * .58), H, k=.03, tag=1), egg(at(.55, 0, -.56), (R * .50, R * .56, R * .40), H, k=.03, tag=1)]   # a topknot, and a beard
    # ---- tail
    lift, wag = s['tail']; root = hip - spine[0] * rh * .80 + V(0, 0, rh * .42); T = c['tail']
    lift = {'beagle': lift * .55 + .95, 'cavalier': lift * .8 + .02, 'dachshund': lift * .7 - .02, 'mudge': lift * .75 + .10, 'biscotti': lift * .6 + .45}[who]; bend = {'beagle': -.5, 'cavalier': -.6, 'dachshund': .7, 'mudge': .9, 'biscotti': 1.3}[who]
    if 'reach' in s: lift, bend = -.42, .35   # it lies on the ground behind
    if s['sit']: lift = {'beagle': 1.05, 'cavalier': .22, 'dachshund': .30, 'mudge': .40, 'biscotti': .75}[who]
    d = 8
    def bones(wag):
        pts = [root]
        for j in range(d): u = j / (d - 1); l = lift + bend * (u - .3); y = wag * (.5 + .6 * u); pts.append(pts[-1] + V(-math.cos(l) * math.cos(y), math.sin(y) * max(.45, math.cos(l)), math.sin(l)) * T / d)
        for q in pts: q[2] = max(q[2], .03)
        return pts
    pts = bones(wag)
    def held(p):
        """Where a point of the tail would be if the tail were at rest, so that a marking stays where it is when the tail wags."""
        if s.get('rest', wag) == wag: return p
        now, rest = np.array(pts), np.array(bones(s['rest'])); j = np.linalg.norm(p[:, None] - now, axis=-1).argmin(1); return p - now[j] + rest[j]
    thick = {'beagle': (.029, .021), 'cavalier': (.026, .022), 'dachshund': (.030, .011), 'mudge': (.034, .015), 'biscotti': (.036, .028)}[who]; tail = [limb(a, b, thick[0] + (thick[1] - thick[0]) * j / d, thick[0] + (thick[1] - thick[0]) * (j + 1) / d, k=.01, tag=6) for j, (a, b) in enumerate(zip(pts, pts[1:]))]
    if who == 'cavalier': tail += [limb(a - V(0, 0, .010), a + V(-.030, 0, -.045 * math.sin(math.pi * (j + 1.5) / 9)), .020, .008, k=.014, tag=6) for j, a in enumerate(pts[1:-1])]
    solids += tail
    # ---- markings
    def places(p):
        q = (p - hip) @ spine.T; h = (p - skull) @ H.T / R; return q[:, 0] / long, q[:, 1] / rc, q[:, 2] / rc, h[:, 0], h[:, 1], h[:, 2]
    def coat(p, tag):
        t, y, z, f, hy, hu = places(p); body, head, leg, tl = tag == 0, tag == 1, (tag >= 2) & (tag <= 5), tag == 6; e = ripple(np.stack([t, y, z], 1), 1.4, 3) * .10; ay, g = np.abs(hy), p[:, 2]; n = len(p); front = t > .55
        muzzle = head & (f > .45) & ((hy / .52) ** 2 + ((hu - drop - .02) / .40) ** 2 < 1 + e * .6)   # round, so that its colour has no hard edge across the cheek
        if soft: muzzle |= head & (f > 1.02)
        if who == 'mudge':
            # From above, the cream of the chest shows on both sides of the nose and looks like tusks: so it is left out in the hunt (plain).
            tan, cream = '#d79a5c', '#f0d3a2'
            return pick(n, '#ad5a2b', (body & (((t - .27) / .46) ** 2 + (y / .92) ** 2 + ((z - .95) / .80) ** 2 < 1 + e * 2), '#4a3029'), (muzzle, tan),
                        (body & (t > 1.02) & (np.abs(y) < .62 + e) & (z < .10 + e) & (not s.get('plain')), cream), (leg & (g < np.where((tag > 3) & s['sit'], .062, .125) + e * .15), tan), (tl, '#4a3029'), (tl & (np.linalg.norm(p - pts[-1], axis=1) < T * .14), cream))
        if curly: return pick(n, '#ead6ae', (head & (((f - .02) / .62) ** 2 + (hy / .60) ** 2 + ((hu - 1.0) / .42) ** 2 < 1 + e * 3), '#d6b57e'), (muzzle, '#f8eed8'), (tl, '#d6b57e'), (leg & (g < np.where((tag > 3) & s['sit'], .062, .11) + e * .15), '#f8eed8'),
                              ((f < .55) & (g > .13) & (knots(p - chest, .062) < knots(p - chest + V(.004, 0, .016), .062) - .20), '#d6bb88'))   # the shaded side of every curl
        if who == 'dachshund':
            tan = '#dc9450'; brow = ((f - .74) / .17) ** 2 + ((ay - .36) / .15) ** 2 + ((hu - .56) / .17) ** 2 < 1
            return pick(n, '#44322d', (head & (hu < -.12 + .10 * np.clip(f - .9, 0, 1)) & (f > .15), tan), (head & (f > .95) & (ay > .16) & (hu < .02), tan), (head & brow, tan), (leg & (g < .105), tan), ((body | leg) & (t < -.02) & (((y / .72) ** 2 + ((z + .15) / .62) ** 2) < 1 + e), tan), (body & front & (z < -.12) & (np.abs(y) < .95) & (t > 1.0), tan), (body & (z < -.72), tan))
        if who == 'cavalier':
            # When its ear is lifted in the kennel, the patch on the shoulder is left out (bare): a red sliver of it would look like a piece of the ear.
            red = '#b2562a'; blot = lambda ct, cy, cz, r: ((t - ct) / .42) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 * .8 < (r + e) ** 2
            return pick(n, WHITE, (body & (blot(.42, .35, .85, .72) | blot(-.18, -.35, .5, .78) | (blot(.75, -.75, .75, .55) & (not s.get('bare'))) | blot(.12, -1.0, .25, .50)), red), ((tag == 5) & (g > .135 + e * .12 + .25 * np.clip(t - .2, 0, 1)), red),
                        (head & ~muzzle & (ay > .15 + .55 * np.clip(.10 - hu, 0, 1) ** 1.3 + e * .3) & (hu > -.98) & (f < 1.05) | head & (f < -.05), red), (head & (ay < .13) & (hu > .80) & (np.abs(f + .02) < .16), red), (tl & (held(p) @ -spine[0] < (root + V(-.06, 0, 0)) @ -spine[0]), red))
        if who == 'beagle':
            tan = '#c97a36'; q = np.linalg.norm(p - pts[-1], axis=1)
            return pick(n, WHITE, (body & (z > -.42 + e) & (t < 1.0 + e), tan), (body & (z > .10 + e * 1.5 - .25 * np.clip(.5 - np.abs(t - .45), 0, .5)) & (t < .98 + e) & (t > -.30), BLACK), (leg & (g > .150 + e * .1) & (tag > 3), tan), (leg & (g > .23) & (tag < 4), tan),
                        (head & ~muzzle & (ay > .09 + .55 * np.clip(.06 - hu, 0, 1) ** 1.3 + e * .3) & (hu > -.98) & (f < 1.05) | head & (f < -.35), tan), (tl, BLACK), (tl & (q < T * .36), WHITE))
    # A collar, so that anybody can see whose it is; and a smile, in the picture that is big enough for one.
    low = chest + V(.01, 0, .035); neck = on - nape[0] * R * .15 - nape[2] * R * .2; mid = low * .50 + neck * .50; u = unit(neck - low); wide = rc * .40 + R * .33
    round_ = lambda p: (np.abs((p - mid) @ u) < (.025 if who == 'dachshund' else .017)) & (np.linalg.norm(p - mid, axis=-1) < wide * 1.9)
    sunk = lambda p: (p - mid) @ u < 0
    front = (tip - skull) @ H[0] / R + m1 / R; line = (tip - skull) @ H[2] / R - m1 / R * .42
    def paint(p, tag):
        if np.any(on != skull): tag = np.where((tag == 1) & sunk(p), 0, tag)   # what sinks below the collar has the colour of the chest
        # The dachshund's collar is pale: from in front, right under its jaw, it looks like teeth when it is small. There it is left out (throat).
        out = coat(p, tag); out[round_(p) & ((tag < 2) | (tag > 5)) & ((p - mid) @ V(1, 0, 0) < (.0 if s.get('throat') and who == 'dachshund' else 9))] = c['collar']
        if fine < .006:
            _, _, _, f, hy, hu = places(p)
            if soft and s['sit']:
                # Where a leg lies against the body, and between the toes: a sitting puppy, not a bag.
                own = {i: np.min([q['d'](p) for q in solids if q['tag'] == i], 0) for i in range(6)}
                for i, high in ((2, .56), (3, .56), (4, .95), (5, .95)):
                    rest = np.min([own[j] for j in own if j != i], 0); out[(np.abs(own[i] - rest) < .0045) & (own[i] < .04) & (tag != 1) & (tag < 6) & (p[:, 2] < chest[2] * high) & (p[:, 2] > .012)] = INK
                if who == 'cavalier':
                    # Tufts of long hair down the chest.
                    q = (p - chest) / rc
                    for yc, zc in ((-.62, -.18), (-.16, -.42), (-.74, -.72)): u = (q[:, 1] - yc) / .22; out[(tag == 0) & (q[:, 0] > 0) & (np.abs(u) < 1) & (np.abs(q[:, 2] - zc - .13 * np.abs(2 * np.abs(u) - 1)) < .030)] = INK
                for foot, wide_ in feet: q = p - foot; out[(tag > 1) & (tag < 6) & (q[:, 0] > wide_ * .75) & (p[:, 2] < wide_ * .95) & (np.abs(np.abs(q[:, 1]) - wide_ * .34) < .0035)] = INK
            if soft:
                # From under the nose a short line down, and from there a line back along either lip, with a corner that turns up well before the eye.
                end_ = f1 + r1 * .86; v = np.hypot(hy, np.clip(end_ - f, 0, None)) / (.42 + snout * .30); curve = low_ - r1 * .62 - .05 * np.sin(np.pi * np.clip(v, 0, 1)) + .24 * np.clip(v - .55, 0, 1) ** 1.3
                out[(tag == 1) & (f > .80) & ((v < 1) & (np.abs(hu - curve) < .020) | (np.abs(hy) < .017) & (f > f1) & (hu > low_ - r1 * .62) & (hu < low_ + .08))] = INK
            else:
                v = (front - f) / (front - .62) / .66; out[(tag == 1) & (v < 1) & (np.abs(hu - line + .06 * np.sin(np.pi * np.clip(v, 0, 1)) - .26 * np.clip(v - .55, 0, 1) ** 1.3) < .022)] = INK
        return out
    # Biscotti's coat is all curls.
    def curls(p):
        if not curly: return 0
        face = np.clip(((p - skull) @ H[0] / R - .25) / .35, 0, 1) * np.clip((.75 - (p - skull) @ H[2] / R) / .2, 0, 1); return .024 * knots(p - chest, .062) * (1 - .92 * face)   # but not over the eyes
    hair = lambda p: .007 * round_(p) + curls(p)
    add(solids, paint, tuft=hair, grid=s.get('grid'))
    flat = lambda colour: lambda p, tag: pick(len(p), colour)
    # ---- ears hang from the head, but straight down
    # When the head tilts in the kennel they stay as heavy things do: they hang as they did (nape), and on the way there and back they trail behind the head by sway.
    down = V(0, 0, -1); sway = s.get('sway', 0); behind_ = lambda v, a: v * math.cos(a) + np.cross(H[0], v) * math.sin(a) + H[0] * (H[0] @ v) * (1 - math.cos(a)) if a else v
    for y in (-1, 1):
        out = H[1] * y; hang = unit(down * .8 - nape[2] * .45); swing = s['ears']
        if who == 'mudge':
            # Two big pricked ears, upright so that the near one is not foreshortened from above.
            base, d = at(-.10, y * .50, .66), unit(H[2] * .95 + out * .10 - H[0] * (.02 + .4 * swing)); n_ = unit(H[0] + out * .10); n_ = unit(n_ - d * np.dot(n_, d)); half = base + d * R * .36; peak = half + behind_(d, -sway) * R * .84
            add([limb(base, half, R * .36, R * .37, flat=(n_, .36), k=.02), limb(half, peak, R * .37, R * .06, flat=(n_, .36), k=.03)], flat('#d79a5c'), fine=fine * .8)
            add([limb(base + d * R * .12 + n_ * R * .16, half + behind_(d, -sway) * R * .34 + n_ * R * .17, R * .24, R * .08, flat=(n_, .30))], flat('#eab09a'), fine=fine * .7); continue
        if who != 'mudge':
            # A wide leaf that starts at the top corner of the head, swells out and hangs beside the cheek. It is turned half to the front, so that it is not a strip from there.
            reach, ws, colour = {'dachshund': (1.36, (.26, .34, .46, .50), '#74452f'), 'cavalier': (1.62, (.26, .36, .50, .46), '#93411f'), 'beagle': (1.16, (.26, .36, .46, .44), '#a85a26'), 'biscotti': (.86, (.30, .38, .44, .42), '#c79a5c')}[who]
            reach *= s.get('far', 1) if y > 0 else 1; d = behind_(unit(hang + nape[1] * y * (.12 + swing) - H[0] * swing * .5), sway * (.3 if sway * y < 0 else .45 if y > 0 else 1)); a = at(-.14, y * .62, .66); b = a + (out * .42 - H[2] * .10) * R; m = b + (d * reach * .5 + out * .06) * R; end = b + d * reach * R; n_ = unit(out * .55 + H[0] * .85); n_ = unit(n_ - d * (n_ @ d)); side = np.cross(d, n_); fl = (n_, .30)
            ear = [limb(p, q, R * v, R * w, flat=fl, k=.03) for p, q, v, w in zip((a, b, m), (b, m, end), ws, ws[1:])]
            if who == 'cavalier': ear += [limb(end + (d * .10 + side * x) * R, end + (d * (.72 - abs(x) * .7) + side * (x * 1.25 + .06)) * R, R * .20, R * .05, flat=(n_, .5), k=.014) for x in (-.34, -.12, .12, .34)]   # feathers
            add(ear, flat(colour), fine=fine * .8, tuft=(lambda p: curls(p) * .5) if curly else None); continue
    # ---- eyes, nose, mouth
    ex, ey, ez = c['eyes']; er = c['eye']
    for y in (-1, 1):
        # Set into the face: a shallow dome, dark, on the front of it. A closed one is the lid, with a line that bends down.
        spot, out = surface(solids, skull, H.T @ unit(V(ex, y * ey, ez))); E_ = axes(unit(out + H[0] * .35), H[1]); across_ = lambda p: (p - spot) @ E_[1] * y / er
        shut = s.get('eyes') == 'closed'
        if who in EYES and not shut: add([egg(spot - E_[0] * er * .22, (er * .46, er * 1.12, er * 1.26), E_)], flat(EYES[who]), fine=fine * .5)   # a rim, so that it is not lost in a black coat
        if shut: add([egg(spot - E_[0] * er * .10, (er * .46, er * .98, er * 1.08), E_)], lambda p, tag: pick(len(p), LIDS[who], (np.abs((p - spot) @ E_[2] / er + .40 - .40 * across_(p) ** 2) < .13, INK if soft else EYES[who])), fine=fine * .4)   # ink is lost on black
        else: add([egg(spot - E_[0] * er * .10, (er * .46, er * .94, er * 1.12), E_)], flat('#241510'), fine=fine * .4)
        if not shut: add([egg(spot + E_[0] * er * .30 + E_[2] * er * .34 - E_[1] * er * .24, (er * .10, er * .26, er * .28), E_)], flat('#fffaf0'), fine=fine * .3)
        if not soft: continue   # the dachshund has its two spots
        # A brow, higher towards the middle: that is the kind look.
        a, b, d_ = (surface(solids, skull, H.T @ unit(V(ex, y * q, ez + w)))[0] for q, w in ((ey - .10, BROW + .05), (ey + .05, BROW + .05), (ey + .17, BROW - .04))); add([limb(a, b, er * .17, er * .24, k=.004), limb(b, d_, er * .24, er * .13, k=.004)], flat(BROWS[who]), fine=fine * .4)
    if soft:
        # Broad above and narrow below, on top of the lips.
        n0, out = surface(solids, at(.55, 0, low_ + r1 * .55), H[0]); add([egg(n0 + H[2] * R * .02, (R * .10, R * .22, R * .12), H, k=.012), egg(n0 - H[2] * R * .08, (R * .09, R * .12, R * .10), H, k=.012)], flat(c['nose']), fine=fine * .5)
        add([egg(n0 + H[0] * R * .07 + H[2] * R * .075 - H[1] * R * .05, (R * .022, R * .06, R * .024), H)], flat('#8d7c74'), fine=fine * .35)
    else:
        nose = tip + H[0] * m1 * .82 + H[2] * m1 * .42
        nr = m1 * (.46 if who != 'dachshund' else .56); add([egg(nose, (nr * .85, nr * 1.25, nr * .85), H)], flat(c['nose']), fine=fine * .5)
        add([egg(nose + H[0] * nr * .45 + H[2] * nr * .62 + H[1] * nr * .3, (nr * .28, nr * .40, nr * .22), H)], flat('#cbbfb4'), fine=fine * .35)
    across = axes(u)[2]; across = across if across @ V(1, 0, -1) > 0 else -across; tag = mid + across * (rc * .66 + R * .33 + .016); add([egg(tag, (.017, .019, .019))], flat('#f0c04a'), fine=fine * .5)
    return group(parts, scale=c['size'])

def piglet(s, fine, camera):
    """A kunekune piglet: a barrel on short legs, hardly a neck, and bent ears at the corners of a wide head. camera is the way to it."""
    c = KINDS['piglet']; R = c['head']; hip, chest, skull = s['hip'], s['chest'], s['skull']; rc, rb, rh = c['r']; parts = []; add = lambda *a, **k: parts.append(carve(*a, fine=k.pop('fine', fine), **k)); flat = lambda colour: lambda p, tag: pick(len(p), colour)
    spine = axes(chest - hip); H = turn(axes(V(1, 0, 0)), x=s['tilt'], y=s['nod'], z=s['look']); at = lambda f, y, u: skull + (H[0] * f + H[1] * y + H[2] * u) * R; long = np.linalg.norm(chest - hip); pink = '#e98a84'
    # ---- the coat. Tags: 0 body, 1 head, 2 to 5 legs (front left and right, back left and right)
    belly = (hip + chest) / 2 - spine[2] * .022; solids = [limb(hip, belly, rh, rb), limb(belly, chest, rb, rc)]; hooves = []
    for i, (o, y) in enumerate(((chest, .56 * rc), (chest, -.56 * rc), (hip, .60 * rh), (hip, -.60 * rh))):
        a, up, T, back = s['legs'][i], s['lift'][i], c['leg'], i > 1; low = .034
        if s['sit'] and back:
            side = math.copysign(1, y); foot = V(hip[0] + rh * 1.05, y + side * .055, low); knee = V(hip[0] + rh * .25, y + side * .045, hip[2] * .80)
            solids += [egg(knee, (rh * .82, rh * .50, rh * .80), k=.03, tag=2 + i), limb(knee - V(0, 0, hip[2] * .40), foot, T * 1.15, T * .92, tag=2 + i, k=.02)]
        else:
            top = o + V(.02 if not back else -.03, y, -.05); length = top[2] - low; foot = V(top[0] + length * math.sin(a) + s.get('reach', (0,) * 4)[i], y, low + up); knee = (top + foot) / 2 + V(.006 if not back else -.018, 0, .0)
            solids += [limb(top, knee, T * (1.75 if back else 1.5), T * 1.08, tag=2 + i, k=.03), limb(knee, foot, T * 1.08, T * .86, tag=2 + i, k=.02)]
        # A split hoof: two toes side by side.
        hooves += [egg(foot + V(.008, d * .0145, -.014), (.027, .0165, .021), k=.002) for d in (-1, 1)]
    solids.append(limb(chest + V(.02, 0, .01), skull - H[0] * R * .25, rc * .92, R * .86, k=.05))
    ml, m0, m1, drop = c['muzzle']; face = unit(H[0] + H[2] * .16); bridge = at(.62, 0, drop); tip = bridge + (H[0] * .30 * R + face * ml)
    solids += [egg(skull, (R * .96, R * 1.08, R * 1.0), H, k=.03, tag=1), limb(bridge, tip, m0, m1, k=.028, tag=1)] + [egg(at(.20, y * .58, -.38), (R * .66, R * .66, R * .60), H, k=.03, tag=1) for y in (-1, 1)]
    def coat(p, tag):
        q = (p - hip) @ spine.T; t, y, z = q[:, 0] / long, q[:, 1] / rc, q[:, 2] / rc; h = (p - skull) @ H.T / R; e = ripple(np.stack([t, y, z], 1), 1.3, 3) * .24; body = (tag != 1) & (p[:, 2] > .10); blot = lambda ct, cy, cz, r: ((t - ct) * long / rc) ** 2 + (y - cy) ** 2 + (z - cz) ** 2 < (r + e) ** 2
        return pick(len(p), '#f6c8b6', ((tag == 1) & (((h[:, 0] - .62) / .30) ** 2 + ((np.abs(h[:, 1]) - .80) / .34) ** 2 + ((h[:, 2] + .42) / .20) ** 2 < 1), '#f0a99b'), (body & (blot(-.35, .55, .80, .62) | blot(.62, -.85, .62, .50)), '#dd9150'), (body & (blot(.55, .80, .62, .36) | blot(-.05, -.95, .35, .40)), '#5a413b'), ((tag == 1) & (h[:, 0] > .98) & (np.abs(h[:, 1]) < .7), '#f1ad9f'))
    low, neck = chest + V(.02, 0, .01), skull - H[0] * R * .25; u = unit(neck - low); mid = low + (neck - low) * .62
    round_ = lambda p: (np.abs((p - mid) @ u) < .017) & (np.linalg.norm(p - mid, axis=-1) < rc * 1.9)
    hidden = skull[2] + R * .70 if s['tilt'] != s.get('nape', s['tilt']) else 9   # behind a head that tilts, the top of the collar would peep out as a sliver
    def paint(p, tag): out = coat(p, tag); out[round_(p) & (tag < 2) & (p[:, 2] < hidden)] = c['collar']; return out
    add(solids, paint, tuft=lambda p: .007 * round_(p) + .0025 * ripple(p - skull, .045, 4) * (p[..., 2] > .08)); add(hooves, flat('#7a564b'), fine=fine * .6)
    # ---- a curl of a tail
    lift, wag = s['tail']; root = hip - spine[0] * rh * .86 + V(0, 0, rh * .46); curl = [root + V(.02 - .095 * v, .040 * math.sin(v * 9.4 + wag), .026 - .038 * math.cos(v * 9.4 + wag) + .045 * v) for v in np.linspace(0, 1, 17)]
    add([limb(a, b, .019 - .008 * j / 16, .019 - .008 * (j + 1) / 16, k=.004) for j, (a, b) in enumerate(zip(curl, curl[1:]))], flat('#eba795'), fine=fine * .7)
    # ---- ears: broad rounded triangles that grow out of the corners of the head. The outer half folds over a soft crest and hangs down beside the brow, with a wedge of the pink inside under the fold.
    # Seen from the side and from above, solid ears lie on the cheek like spots or stand behind the head like sticks. So they are drawn leaves that turn their broad side to the camera: open from in front and from behind, folded shut from the side.
    level = axes(unit(H[0] * (1, 1, 0))); right = unit(np.cross(V(0, 0, 1), camera)); up = np.cross(camera, right); above = float(np.clip((camera[2] - .3) / .4, 0, 1)); in_front = camera[:2] @ level[0][:2] > -.05; behind = max(0., -float(camera[:2] @ level[0][:2])); size = R * 1.10; ink = .003 if fine < .006 else .004; lag = s.get('sway', 0)
    for y in (-1, 1):
        out = level[1] * y; across = float(out @ right); opened = abs(across) ** .6; mirror = math.copysign(1, across); to_us = float(out @ camera) / math.hypot(*camera[:2]) * above; near, far = max(0., to_us), max(0., -to_us)
        spot = V(-.22, .29, .90) * near + V(.34, .36, .52) * far + V(-.95, 1.05, -.05) * near * behind
        root = skull + (at(-.05, y * .72, .62) - skull) * (1 - near - far) + (spot * (1, y, 1) @ level) * R + camera * R * (near * 1.1 - far * .3) + right * mirror * R * .40 * near * behind
        less = 1 - 1.6 * near   # on the forehead the open inside would look like a mouth
        shape = lambda shut, open_: [(size * mirror * (a * (1 - opened) + c * opened), size * (b * (1 - opened) + (d + .10 * s['ears'] * max(0, c)) * opened)) for (a, b), (c, d) in zip(shut, open_)]
        # In the kennel the fold trails behind a head that tilts, turned by sway about the crest.
        trail = lambda points: [(math.cos(lag) * x - math.sin(lag) * (z - size * .4), size * .4 + math.sin(lag) * x + math.cos(lag) * (z - size * .4)) for x, z in points] if lag else points
        flap, rim = leaf(trail(shape(((-.46, .30), (-.34, .72), (0, .88), (.34, .72), (.46, .30), (.12, -.50), (-.12, -.50), (-.36, -.02)), ((-.26, .36), (-.14, .72), (.24, .88), (.72, .72), (1.07, .10), (1.03, -.24), (.70, -.02), (.20, .18)))), root + camera * R * .10, right, up, R * .045)
        base, edge = leaf(shape(((-.36, 0), (-.34, .38), (-.22, .60), (.22, .60), (.34, .38), (.36, 0), (.22, -.2), (-.22, -.2)), ((-.42, -.30 * less), (-.30, .20), (-.10, .62), (.30, .74), (.62, .40), (.62, -.10 * less), (.40, -.45 * less), (0, -.50 * less))), root, right, up, R * .045)
        # Their pink is too near the coat's for the press to draw a line between them, so the edge is inked here.
        add([flap], lambda p, tag: pick(len(p), '#ec9f90', (rim(p) < ink, INK)), fine=fine * .5)
        if in_front or near < .2: add([base], lambda p, tag: pick(len(p), '#ec9f90', (edge(p) < ink, INK), ((edge(p) > R * (.16 + .34 * near)) & in_front, '#d9706c')), fine=fine * .5)
    # ---- small eyes far apart, a flat round snout, and a small mouth under it
    ex, ey, ez = c['eyes']; er = c['eye']
    for y in (-1, 1):
        e = unit(V(ex, y * ey, ez)); spot = at(*(e * V(.96, 1.08, 1.0))) - (H.T @ e) * er * .10; look = unit(H.T @ e); E_ = turn(axes(look, H[1]), x=-y * .25)
        if s.get('eyes') == 'closed':
            over = lambda q: spot + unit(look + E_[1] * q[0] + E_[2] * q[1]) * er * 1.02; line_ = [over(v) for v in ((-1.3, .16), (-.75, -.22), (0, -.40), (.75, -.22), (1.3, .16))]
            add([limb(a, b, er * .15, er * .15, k=.002) for a, b in zip(line_, line_[1:])], flat(INK), fine=fine * .28); continue
        add([egg(spot, (er * .8, er * 1.18, er), E_)], flat('#2a1a18'), fine=fine * .4); add([egg(spot + look * er * .44 + H[0] * er * .22 + H[2] * er * (.40 if fine < .006 else .62), (er * (.34 if fine < .006 else .27),) * 3)], flat('#fffaf0'), fine=fine * .28)
    disc = tip + face * m1 * .74; F = axes(face, H[1]); add([egg(disc, (.026, m1 * 1.16, m1 * 1.0), F)], flat(pink), fine=fine * .6)
    if fine < .006: add([egg(disc - face * .006, (.022, m1 * 1.22, m1 * 1.055), F)], flat(INK), fine=fine * .6)
    for y in (-1, 1): add([egg(disc + face * .021 + F[1] * y * m1 * .42, (.010, m1 * .17, m1 * .30), turn(F, x=y * .2))], flat('#84403b'), fine=fine * .4)
    if fine < .006:
        smile = [tip + H[0] * R * x + H[1] * R * v - H[2] * (m1 * 1.02 + R * z) for x, v, z in ((-.10, -.27, -.03), (-.03, -.15, .045), (.0, 0, .07), (-.03, .15, .045), (-.10, .27, -.03))]; add([limb(a, b, .0036, .0036, k=.002) for a, b in zip(smile, smile[1:])], flat(INK), fine=fine * .4)
    # Two little tassels under the jaw.
    for y in (-1, 1): r0 = at(.24, y * .62, -.80); add([limb(r0, r0 + V(.004, y * .012, -.052), .009, .013), egg(r0 + V(.004, y * .012, -.056), (.0145, .0145, .018))], flat('#dd9150'), fine=fine * .6)
    under = V(0, 0, -1); under = unit(under - u * (under @ u)); tag = mid + under * (rc * 1.02) + u * .012; add([egg(tag, (.019, .019, .021))], flat('#f0c04a'), fine=fine * .5)
    return group(parts, scale=c['size'])

LIDS = {'mudge': '#ad5a2b', 'biscotti': '#ead6ae', 'dachshund': '#44322d', 'cavalier': '#b2562a', 'beagle': '#c97a36'}
BROW, BROWS = .50, {'mudge': '#6e3517', 'biscotti': '#a87b42', 'cavalier': '#6b2d14', 'beagle': '#7d431b'}   # how high above the eye, and what colour
SOFT = {'mudge': (.80, .25), 'cavalier': (.70, .31), 'beagle': (.96, .29), 'biscotti': (.80, .30)}   # dogs with eyes set into the face, how far the muzzle stands out of it, and how thick it is at the nose
EYES = {'dachshund': '#94602f'}   # a rim, where the coat is black
SUN = (-.8, .3, 2.3)   # for the Kennel's pictures

def turned(g, heading, shift):
    a = -math.tau * heading / HEADINGS; g.rotation_euler = (0, 0, a); g.location = (shift * math.cos(a), shift * math.sin(a), 0)

def printing(path, size, room, **k):
    """Prints one picture. Shadows fade out before the edge, and an animal that comes too near it is an error."""
    pull(path, size, size, **{'seed': 7, **k}); im = np.asarray(Image.open(path)).astype(np.float32); left, top, right, bottom = room; h, w = im.shape[:2]; a = im[..., 3]
    ramp = lambda n, before, after: np.clip(np.minimum(np.arange(n) / max(before, 1e-3), np.arange(n)[::-1] / max(after, 1e-3)), 0, 1)
    for name, edge in (('left', a[:, :2]), ('right', a[:, -2:]), ('top', a[:2]), ('bottom', a[-2:])):
        if edge.max() > 160: raise SystemExit(f'{path}: cut off at the {name}')
    solid = a > 160; fade = np.minimum(ramp(h, top, bottom)[:, None], ramp(w, left, right)[None]); im[..., 3] = np.where(solid, a, a * fade); Image.fromarray(im.astype(np.uint8), 'RGBA').save(path)

def seen_from(turned_by, height):
    """The way to the camera, for an animal that is turned so far clockwise from facing right."""
    a, h = turned_by - math.pi / 2, math.radians(height); return V(math.cos(a) * math.cos(h), math.sin(a) * math.cos(h), math.sin(h))

TILT = 48   # how steeply a hunt is seen, in degrees
LIGHT = (-.42, .35, 2.5)   # so high that every shadow stays in its cell

def ears(g, who, s, heading, tilt=TILT):
    """From above the far ear hides behind the near one in profile, and pricked ears are thin from the side and stumps from behind. So they are set for each heading until both are seen as ears."""
    if who == 'piglet': return   # its ears are drawn for the camera as they are
    a = math.tau * heading / HEADINGS; ahead, front = math.cos(a), math.sin(a); profile, near = abs(ahead) ** 3, -1 if ahead > 0 else 1; R, swing = KINDS[who]['head'], s['ears']; low, open_ = s['nod'] < -.3, 1 if front > -.1 else -1
    H, skull = turn(axes(V(1, 0, 0)), x=s['tilt'], y=s['nod'], z=s['look']), s['skull']; camera = seen_from(a, tilt); right = unit(np.cross((0, 0, 1), camera)); up = np.cross(camera, right); along = right * math.copysign(1, ahead)
    parts = sorted(g.children, key=lambda o: o.name); each = 2 if who == 'mudge' else 1
    square = lambda d, n: (d, unit(n - d * (n @ d))); frame = lambda d, n: np.stack([d, n, np.cross(d, n)], 1)
    def put(root, old, place, new, size=1.0): return Matrix.Translation(skull + place * R) @ Matrix((frame(*new) @ frame(*old).T * size).tolist()).to_4x4() @ Matrix.Translation(-Vector(root))
    for i, y in enumerate((-1, 1)):
        out = H[1] * y; m = Matrix()
        if who == 'mudge':
            # Two upright ears side by side on the screen: open to us from in front, their backs to us from behind.
            root = skull + (H[0] * -.10 + H[2] * .66 + out * .5) * R; old = square(unit(H[2] * .95 + out * .10 - H[0] * (.02 + .4 * swing)), H[0] + out * .10)
            apart = right * math.copysign(1, y * open_) * (1 - profile) + along * profile * open_ * (-1 if y == near else 1); lean = apart * .22 - along * profile * (.20 + .4 * swing * (not low))
            if open_ < 0: place = up * (.55 if low else .66) + apart * (.42 if low else .46 + .12 * (1 - profile)) + along * profile * .12 * low + camera * (.45 if low else .30) - H[0] * .12 * profile * (not low)
            elif low: place = up * .42 + apart * .42 + along * profile * .40 + camera * (.52 + .26 * profile)
            else: place = up * .60 + apart * .44 - along * profile * .12 + camera * (.40 + .20 * profile)
            m = put(root, old, place, square(unit(up + lean), camera * open_ + apart * .15), .86 if low else .82 if open_ < 0 else .90)
        elif y != near and (abs(ahead) > .5 and front > -.5 or low and abs(ahead) > .3 and front < -.5):
            # The far ear hangs out from behind the head: over the neck in profile, beside the cheek when the face is half turned to us. With the nose on the ground it falls forward over the brow's far side and hangs there, behind the snout: a heavy ear doesn't stand up.
            root = skull + (H[0] * -.14 + out * 1.04 + H[2] * .56) * R; old = square(unit(unit(V(0, 0, -.8) - H[2] * .45) + out * (.12 + swing) - H[0] * swing * .5), out * .55 + H[0] * .85)   # as in animal()
            half, high = front > .6, who == 'cavalier' and not s['sit']; blown = high and .3 < front < .6; above, fall = (.80, .14) if tilt > 45 else (.86, .42)   # where the red of the back is right behind it
            way = along * (1 if half else -1); clear = .14 if who == 'dachshund' and tilt < 45 else 0   # seen from lower, its two ears would run together
            if low and front < -.5:
                # Half from behind, that far side is up and away from the way it goes: there the ear hangs out over the neck, and a long one hangs the more the nearer we are to straight behind.
                droop = -.70 if who in ('cavalier', 'beagle') and abs(ahead) < .5 else -.45
                m = put(root, old, up * .74 - along * (.52 if abs(ahead) > .5 else .40) + camera * .45, square(unit(up * droop - along), camera), {'cavalier': .84, 'biscotti': 1.05}.get(who, .96))
            elif low and who == 'cavalier': m = put(root, old, up * .70 + along * .45 - camera * .50, square(unit(along * .60 - up * .80), camera), .84)
            elif low: m = put(root, old, up * .72 + along * .66 - camera * .30, square(unit(along * .75 - up * .65), camera))
            else: m = put(root, old, way * ((.62 if half else .52) + clear) + up * ((.42 if half else above if blown else .66 if high else .50) + clear), square(unit(way * .80 - up * ((.75 if half else fall if blown else .50 if high else .62) - .5 * swing)), camera + way * .25), .72 if high else .92)
        elif who != 'mudge':
            # A leaf is thin from its edge, so it turns about its own length until its broad side is to us.
            root = skull + (H[0] * -.14 + out * 1.04 + H[2] * .56) * R; d = unit(unit(V(0, 0, -.8) - H[2] * .45) + out * (.12 + swing) - H[0] * swing * .5); broad = out * .55 + H[0] * .85
            if broad @ camera < 0: broad = -broad
            low_ = .10 if who == 'beagle' and s['sit'] and tilt < 45 else 0   # seen from lower, too much of it would lie on the head
            m = put(root, square(d, broad), (root - skull) / R - up * low_, square(d, camera + broad * .35))
        for o in parts[1 + i * each:1 + (i + 1) * each]: o.matrix_basis = m

# The fewest pixels of the lesser ear, and the least way between the highest points of the two, at which a sheet is still printed. The numbers lie just under the least of the
# sheets that were looked at and found to have two ears everywhere; the same ears, when ears() doesn't set them, fail in profile. They say that enough of either ear is in sight,
# not that it is well drawn: look at contact.py's pictures for that. The piglet isn't measured, as its ears are drawn for the camera.
CLEAR, APART = {'mudge': 64, 'dachshund': 215, 'cavalier': 385, 'beagle': 215, 'biscotti': 285}, 12

def seen(g, who, s, heading, tilt=TILT):
    """How much of each ear stands out from the head and from the other ear, in the pixels of a sheet, and how far apart their tips are."""
    camera = seen_from(math.tau * heading / HEADINGS, tilt); right = unit(np.cross((0, 0, 1), camera)); up = np.cross(camera, right); each = 2 if who == 'mudge' else 1; parts = sorted(g.children, key=lambda o: o.name); R = KINDS[who]['head']; scale = 160 * KINDS[who]['size']; shapes = []
    def flat(points):
        """How near the camera each pixel is. The points lie closer together than two pixels."""
        q = (points - s['skull']) @ np.stack([right, up, camera], 1); x, y = np.rint(q[:, 0] * scale + 100).astype(int), np.rint(q[:, 1] * scale + 100).astype(int); depth = np.full((200, 200), -9.); keep = (x > 1) & (x < 198) & (y > 1) & (y < 198)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1): np.maximum.at(depth, (y[keep] + i, x[keep] + j), q[keep, 2])
        return depth
    where = lambda o: np.array([v.co for v in o.data.vertices]) @ np.array(o.matrix_basis.to_3x3()).T + np.array(o.matrix_basis.translation)
    body = where(parts[0]); everything, head = flat(body), flat(body[np.linalg.norm(body - s['skull'], axis=1) < R * 1.15]); both = [flat(where(parts[1 + i * each])) for i in (0, 1)]; out = []; tips = []
    for a, b in (both, both[::-1]): free = (a > -9) & (a > everything) & (a > b) & (head == -9); out.append(int(free.sum())); y, x = np.nonzero(a > -9); tips.append((x[y.argmax()], y.max()))
    return min(out), math.dist(*tips)

def sheet(out, who, name, headings=range(HEADINGS), columns=None):
    tmp, n = f'{out}/_{who}-{name}.png', columns or POSES[name]; full = Image.new('RGBA', (SIZE * 2 * n, SIZE * 2 * len(headings)))
    for i in range(n):
        for row, j in enumerate(headings):
            if row == 0 or who == 'piglet': reset(); stage(SIZE, SIZE, OX, OY, px=80, elev=math.radians(TILT), azim=90, scale=2, sun=LIGHT); s = stance(who, name, i); s.update(plain=True, throat=name in ('trot', 'sit')); g = animal(who, s, camera=seen_from(math.tau * j / HEADINGS, TILT))
            # Heading 0 walks to the right, and they go round clockwise, as on a screen.
            ears(g, who, s, j)
            if who != 'piglet' and (seen(g, who, s, j)[0] < CLEAR[who] or seen(g, who, s, j)[1] < APART): raise SystemExit(f'{who} {name} {i}, heading {j}: one ear is lost')
            turned(g, j, KINDS[who]['shift'] * KINDS[who]['size']); printing(tmp, SIZE, (8, 8, 14, 8), spp=10, outline=1, pitch=6, shadow=.45)
            if np.asarray(Image.open(tmp))[6:-6, [*range(4), *range(-4, 0)], 3].max() > 40: raise SystemExit(f'{who} {name} {i}, heading {j}: the shadow is cut off')
            full.paste(Image.open(tmp), (i * SIZE * 2, row * SIZE * 2))
    full.save(f'{out}/dog-{who}-{name}.png'); os.unlink(tmp)

def sitting(out, who, moved={}, grid=None, path=None):
    """The picture for the kennel. moved is what differs from how it sits there."""
    reset(); stage(200, 200, KINDS[who].get('middle', 96), 168, px=250 * KINDS[who].get('near', 1), elev=math.radians(14), azim=90, scale=2, sun=SUN if who != 'piglet' else (-.45, .3, 2.3)); s = stance(who, 'sit', 0); s['nod'] = .14
    if who in ('dachshund', 'cavalier'): s['far'] = .62   # or the tip of the far ear shows under the chin, like a lump
    if who == 'dachshund': s['look'] = -.10
    if who in SOFT: s.update(nod=.12, look=.02, tilt=s['tilt'] * .8)   # it looks at us
    if who == 'piglet': s = stance(who, 'trot', 0); s.update(nod=.14, tilt=.08, look=-.42, ears=0, legs=[.10, -.12, -.10, .12], lift=[0, 0, 0, 0])   # it stands: sitting up straight is for dogs
    s.update(nape=s['tilt'], rest=s['tail'][1], on=s['skull'], grid=grid); s.update({k: v(s[k]) if callable(v) else v for k, v in moved.items()}); g = animal(who, s, fine=.0045, camera=seen_from(1.0, 14))
    g.scale = (1, 1, 1); g.rotation_euler = (0, 0, -1.0); printing(path or f'{out}/kennel-{who}.png', 200, (8, 0, 50, 0), spp=40)

if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        who, _, name = a.partition('-'); sitting(out, who) if name == 'kennel' else sheet(out, who, name)
