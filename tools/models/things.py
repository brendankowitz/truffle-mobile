"""Smaller things: truffles, tools for the buttons, trees and ground for the hunt, skies, and roots in watercolour."""
import math, random, sys
from press import *
import press
from PIL import ImageDraw, ImageFilter

def truffle_shape(r, loc, seed, col='#2e2420', cut=False, scale=(1.1, 1, .92)):
    p = [ball(r, loc, col, scale, rough=.13, size=.55, seed=seed)]; q = random.Random(seed)
    # The black truffle's skin is covered in small pyramids.
    for i in range(150):
        z = 1 - 2 * (i + .5) / 150; a = i * 2.39996; f = math.sqrt(1 - z * z); d = Vector((f * math.cos(a) * scale[0], f * math.sin(a) * scale[1], z * scale[2]))
        k = 1 + .13 * noise.noise(Vector((f * math.cos(a), f * math.sin(a), z)) * (1.6 / .55) + Vector((seed * 7.1, seed * 3.3, seed))) * 2
        p.append(ball(r * .115, Vector(loc) + d * r * k * .97, '#4a3a32', (1, 1, .8), n=8))
    return p

def truffle(out, kind):
    reset(); stage(120, 120, 60, 64, px=78 if kind in ('good', 'nicked') else 88, elev=math.radians(28), azim=-90, scale=3, sun=(-1, .8, 1.5), ground=False); seed = {'extra': 2, 'good': 5, 'nicked': 8, 'pieces': 3}[kind]
    if kind == 'pieces':
        for i, (x, y, r) in enumerate(((-.24, .05, .26), (.22, .12, .21), (.02, -.2, .19), (.06, .33, .13))): truffle_shape(r, (x, y, -.1), seed + i)
    else:
        truffle_shape(.50, (0, 0, 0), seed, scale={'extra': (1.05, 1, .95), 'good': (1.25, 1, .82), 'nicked': (1.2, 1, .85)}[kind])
        if kind == 'nicked':
            # Where the skin is broken, white veins show.
            ball(.19, (.22, .40, .12), '#6a4c3e', (1.1, .5, .8)); 
            for i in range(5): tube([(.08 + .06 * i, .50, .0), (.12 + .06 * i, .51, .12), (.07 + .07 * i, .50, .24)], .010, '#f4eedd')
    pull(f'{out}/truffle-{kind}.png', 120, 120, spp=32, shadow=0, seed=seed, pitch=6)

def icon(out, name):
    reset(); stage(64, 64, 31, 40, px=43, elev=math.radians(30), azim=60, scale=3, sun=(-1, .6, 2.4)); bpy.data.objects['ground'].location.z = -.1
    if name == 'lime': lathe([(.30, 0), (.36, .1), (.34, .46), (.24, .56), (.28, .66)], (0, 0, -.1), '#e9dfc4'); ball(.24, (0, 0, .50), '#fffaf0', (1, 1, .5)); box((.02, .30, .18), (.35, -.02, .10), '#4f7a3a', rot=(0, 0, -.3)); ball(.22, (.10, -.45, -.1), '#fffaf0', (1.2, 1.2, .5), rough=.2)
    elif name == 'plant': lathe([(.20, 0), (.28, .34)], (0, 0, -.1), '#b5482f'); tube([(0, 0, .2), (.02, 0, .5), (0, .02, .75)], .025, '#6a5342'); [ball(.15, (x, y, z), '#6f9a45', (1, .7, .9), rough=.2, size=.4, seed=z) for x, y, z in ((-.12, .1, .62), (.12, -.1, .70), (0, .02, .86))]
    elif name == 'soil': cyl(.15, .60, (0, .12, -.1), '#cfe0dd', n=20, rot=(-.12, 0, 0)); cyl(.152, .32, (0, .12, -.1), '#8a5a3a', n=20, rot=(-.12, 0, 0)); cyl(.165, .10, (0, .195, .49), '#b5482f', n=20, rot=(-.12, 0, 0)); ball(.18, (0, -.36, -.08), '#7a5336', (1.3, 1, .5), rough=.25)
    elif name == 'roots': o = press_ring(.27, .045, (0, .02, .42), '#8a5a35'); ball(.24, (0, .02, .42), '#dbe8df', (.25, 1, 1)); tube([(0, .24, .22), (0, .42, .0), (0, .54, -.1)], .05, '#8a5a35'); tube([(.08, -.16, .30), (.1, .0, .44), (.1, .14, .56)], .022, '#c98a4d'); tube([(.1, 0, .44), (.1, .14, .36)], .016, '#c98a4d')
    elif name == 'tend': tube([(0, -.42, -.05), (0, .20, .80)], .035, '#a5763f', smooth=False); tube([(0, .20, .80), (0, .34, .72), (0, .40, .50)], .05, '#76706a', tip=.5); [tube([(.2, -.3 + i * .12, -.1), (.2 + .03 * (i % 2), -.3 + i * .14, .18)], .022, '#5f8f3c', tip=.3) for i in range(5)]
    elif name == 'traps': [cyl(.13, .06, (x, y, -.08), '#6a4a35', r2=.15) for x, y in ((-.2, -.3), (.2, .0), (-.15, .32))]; [ball(.07, (x, y, .02), '#2e2420', rough=.2) for x, y in ((-.2, -.3), (.2, .0), (-.15, .32))]; [ball(.018, (.2 + .1 * math.sin(i * 2), .0 + .13 * math.cos(i * 3), .2 + i * .06), '#e0b03c') for i in range(9)]
    elif name == 'fence': [box((.09, .09, .62), (0, y, -.1), '#c9a877') for y in (-.42, 0, .42)]; [tube([(.05, -.55, z), (.05, .55, z)], .018, '#76706a', smooth=False) for z in (.05, .22, .39)]
    elif name == 'water': cyl(.32, .46, (0, 0, -.1), '#5d8f94', n=30); cyl(.34, .10, (0, 0, .36), '#3f6a70', r2=.06, n=30); tube([(.3, 0, .02), (.5, -.06, .02), (.52, -.08, -.08)], .035, '#76706a')
    elif name == 'work': lathe([(.30, 0), (.30, .04), (.20, .08), (.22, .30), (0, .38)], (0, 0, .1), '#e0b03c'); box((.5, .62, .05), (0, 0, -.08), '#8a5a35'); [tube([(.12, y, -.02), (.14, y, .16)], .03, '#76706a') for y in (-.24, .24)]
    elif name == 'tour': [cyl(.05, .60, (0, y, -.1), '#8a5a35', n=10) for y in (-.0,)]; box((.05, .62, .20), (.03, .06, .42), '#4f7a3a', rot=(0, 0, 0)); box((.05, .46, .16), (.03, -.05, .18), '#e0b03c'); ball(.1, (0, 0, .70), '#b5482f')
    elif name == 'clear': group([tube([(0, -.40, .05), (0, .22, .82)], .04, '#a5763f', smooth=False), prism([(-.14, 0), (.16, -.05), (.20, .26), (-.12, .18)], .05, (.02, .26, .72), '#76706a', rot=(math.pi / 2, 0, math.pi / 2)), cyl(.22, .16, (.1, -.12, 0), '#a5763f', n=20)], (0, 0, -.1), scale=.84)
    elif name == 'send':
        # A small plane, a little nose up.
        group([ball(.15, (0, 0, 0), '#f6f3ea', (1, 3.3, 1)), prism([(-.68, -.10), (-.68, .02), (0, .22), (.68, .02), (.68, -.10), (0, -.02)], .035, (0, -.02, -.05), '#5d8f94'), prism([(-.25, .02), (-.25, .10), (0, .16), (.25, .10), (.25, .02), (0, .02)], .03, (0, -.50, .04), '#5d8f94'), prism([(0, 0), (.20, 0), (.05, .24), (-.03, .24)], .035, (.018, -.53, .05), '#b5482f', rot=(math.pi / 2, 0, -math.pi / 2)),
               *[box((.10, .07, .06), (x, .30, .07), '#3c5563') for x in (-.05, .05)], *[ball(.065, (x, .10, -.09), '#e0b03c', (1, 1.7, 1)) for x in (-.33, .33)]], (0, 0, .34), (.20, -.10, 2.35))
    elif name == 'fill':
        group([box((.66, .06, .36), (0, y, 0), '#f6f5f0') for y in (-.42, .42)] + [box((.06, .80, .36), (x, 0, 0), '#f6f5f0') for x in (-.30, .30)] + [box((.56, .78, .16), (0, 0, .04), '#b9c4c9')] + [ball(.15, (x, y, z), '#2e2420', rough=.2, seed=x * 9 + y) for x, y, z in ((-.08, -.22, .28), (.06, .10, .29), (-.14, .22, .27), (.12, -.10, .33))], (0, 0, -.1))
    elif name == 'mow':
        group([box((.44, .56, .15), (0, 0, .07), '#b5482f', taper=.9), cyl(.14, .15, (0, .04, .21), '#4a4641', n=18), cyl(.09, .05, (0, .04, .36), '#8f8a82', n=16), *[cyl(.105, .06, (x, y, .10), '#2b2623', rot=(0, math.pi / 2, 0), n=18) for x in (-.29, .23) for y in (-.21, .21)], *[tube([(x, -.24, .16), (x, -.62, .66)], .026, '#76706a', smooth=False) for x in (-.15, .15)], tube([(-.17, -.62, .66), (.17, -.62, .66)], .038, '#2b2623', smooth=False)], (-.16, .10, -.1), (0, 0, 1.15), 1.22)
    elif name.startswith('forest-'):
        # A karri before three skies. They differ in outline too: a round one, one in level bars, and none at all where the wind curls.
        reset(); stage(64, 64, 32, 55, px=50, elev=math.radians(6), azim=90, scale=3, sun=(-1, .8, 1.8), ground=False); kind = name[7:]; lean = .22 if kind == 'windy' else 0; flat = (math.pi / 2, 0, 0)
        if kind == 'quiet': cyl(.50, .04, (0, .5, .52), '#a9d0dc', n=48, rot=flat)
        elif kind == 'dry': [box((w, .04, .125), (x, .5, z), c) for w, x, z, c in ((.62, .02, .90, '#ecd9b0'), (.98, -.03, .72, '#e3c994'), (1.10, .03, .54, '#ecd9b0'), (.94, -.04, .36, '#e3c994'), (1.08, .02, .18, '#ecd9b0'))]
        at = lambda z: (lean * (z * z - .5), 0, z); tube([at(z) for z in (0, .25, .5, .8)], .050, '#efe3d0', tip=.5)
        for x, z, s in ((-.17, .76, .13), (.17, .80, .14), (0, .93, .16)): far = lean * 1.1; tube([at(.55), (x * .6 + far * .2, 0, z - .08)], .018, '#efe3d0'); ball(s, (x + far * .5 + (.05 if lean and x > 0 else 0), 0, z - lean * .25), '#56724a', (1.45 if lean else 1.15, .8, .62), rough=.3, size=.5, seed=z * 9)
        if lean:
            # Wind that curls, and leaves that fly with it. There is no ground of colour behind it: a yellow one looked like a fire.
            for x0, x1, z, c in ((-.60, -.26, .80, .085), (-.62, -.06, .52, .085), (-.58, .28, .24, .075)): tube([(x0, .3, z), ((x0 + x1) / 2, .3, z + .02), (x1, .3, z)] + [(x1 + c * math.sin(u), .3, z + c - c * math.cos(u)) for u in (.8, 1.6, 2.4, 3.2, 4.0, 4.7)], .026, '#8fb0ba')
            for x, z, a in ((.44, .56, .5), (.54, .34, -.4), (.50, .14, .9)): ball(.055, (x, -.1, z), '#6f8f54', (1.5, .4, .6), rot=(0, a, 0))
        ball(.30, (0, 0, -.02), '#7fa04c' if kind == 'quiet' else '#c2ae62', (1.5, .8, .22)); return pull(f'{out}/icon-{name}.png', 64, 64, spp=32, seed=3, pitch=6, outline=2, shadow=0)
    elif name == 'dog':
        from companions import animal, printing, stance
        # Half turned to us, or one ear is all that shows.
        group([animal('mudge', {**stance('mudge', 'sit', 0), 'nod': .12, 'look': 0})], (0, 0, -.1), (0, 0, -.5), 1.18); return printing(f'{out}/icon-dog.png', 64, (0, 0, 24, 0), spp=32, seed=3, pitch=6, outline=2, shadow=.4)
    elif name == 'basket': lathe([(.24, 0), (.36, .28)], (0, 0, -.1), '#c98a4d'); [tube([(.36 * math.cos(a), .36 * math.sin(a), .18) for a in (math.pi * i / 8 for i in range(17))], .03, '#a5662f')]; tube([(0, -.35, .18), (0, -.28, .62), (0, .28, .62), (0, .35, .18)], .03, '#a5662f'); [ball(.13, (x, y, .22), '#2e2420', rough=.2, seed=x) for x, y in ((0, -.14), (.1, .1), (-.12, .08))]
    elif name == 'bank': box((.46, .66, .30), (0, 0, -.1), '#d8cba9'); [cyl(.045, .30, (.25, y, -.1), '#fbf6e8', n=10) for y in (-.26, -.09, .09, .26)]; prism([(-.40, 0), (.40, 0), (0, .24)], .54, (.28, 0, .20), '#b5482f', rot=(math.pi / 2, 0, -math.pi / 2))
    elif name == 'book': box((.44, .60, .14), (0, 0, .0), '#4f6a3a', rot=(0, -.35, .1)); box((.41, .57, .10), (.02, 0, .02), '#f4eedd', rot=(0, -.35, .1)); box((.45, .10, .15), (0, -.20, .0), '#b5482f', rot=(0, -.35, .1)) if False else None
    pull(f'{out}/icon-{name}.png', 64, 64, spp=32, seed=3, pitch=6, outline=2, shadow=.4)
def kitchen(out, name):
    """What is made of the small and torn truffles, for the tiles of the sale. The same frame and light as the icons."""
    reset(); stage(64, 64, 31, 40, px=43, elev=math.radians(30), azim=60, scale=3, sun=(-1, .6, 2.4)); bpy.data.objects['ground'].location.z = -.1; dark = '#2e2420'; q = random.Random(4)
    # In a group x goes to the right and y away from us.
    faced = lambda parts, x=0, scale=1: group(parts, (x * math.cos(math.pi / 6), x * math.sin(math.pi / 6), -.1), (0, 0, math.pi / 6), scale)
    speck = lambda x, y, z, s=1: ball(.021 * s, (x, y, z), dark, (1.2, 1.2, .9), rough=.2, seed=x * 9 + z * 5)
    if name == 'butter':
        # The pat lies a little askew, so that two sides of it are seen. Small specks, close together: big ones look like the holes of a cheese.
        l, w, h = .54, .32, .24; pat = [box((l, w, h), (0, 0, 0), '#f6dd84', taper=.95), box((.045, w, h * .96), (-l / 2 - .13, -.01, .0), '#f6dd84', rot=(0, -.75, 0), taper=.95)]
        pat += [speck(q.uniform(-.44, .44) * l, -w / 2 + .004, (.14 + .72 * (i + .5) / 11) * h, q.uniform(.7, 1.15)) for i in range(11)] + [speck((-.42 + .84 * (i + .5) / 10) * l, (-.30, .22, -.05, .36, -.38)[i % 5] * w, h, q.uniform(.7, 1.15)) for i in range(10)] + [speck(l / 2 - .006, y * w, z * h, .9) for y, z in ((-.25, .3), (.1, .7), (.3, .35))]
        # The slice is of the same butter.
        pat.append(group([speck(.021, y * w, z * h, s) for y, z, s in ((-.24, .30, .7), (.22, .20, .8), (-.12, .76, .8), (.26, .66, .6))], (-l / 2 - .13, -.01, 0), (0, -.75, 0)))
        faced([box((.92, .56, .06), (-.10, -.14, 0), '#a5763f', rot=(0, 0, -.22)), group(pat, (-.06, -.13, .06), (0, 0, -.22)),
               # Salt, with the same specks in it, under a cork.
               cyl(.185, .30, (.36, .28, 0), '#fffaf0', n=30), cyl(.187, .16, (.36, .28, .30), '#a9cdd0', n=30), cyl(.145, .13, (.36, .28, .44), '#b98a52', r2=.165, n=24), *[speck(.36 + .185 * math.sin(a), .28 - .185 * math.cos(a), z, .8) for a, z in ((-.5, .25), (.2, .20), (.7, .26), (-.05, .27), (.45, .12), (1.0, .17))]], -.06, .97)
    elif name == 'honey':
        def shaving(a, z, r, turn):
            """A slice against the glass, seen a little from the side: dark at its skin, brown within, with pale veins."""
            c, s = math.cos(turn), math.sin(turn); at = lambda u, v, k: ((.335 + k) * math.sin(a + (u * c - v * s) / .335), -(.335 + k) * math.cos(a + (u * c - v * s) / .335), z + u * s + v * c)
            def leaf(k, size, col):
                rim = [(size * math.cos(v) * (1 + .07 * math.sin(3 * v + a * 4)), size * .88 * math.sin(v) * (1 + .07 * math.cos(2 * v + a))) for v in (math.tau * i / 20 for i in range(20))]; bm = bmesh.new(); mid = bm.verts.new(at(0, 0, k)); ring = [bm.verts.new(at(*one, k)) for one in rim]
                for i in range(20): bm.faces.new((mid, ring[i], ring[(i + 1) % 20]))
                return press._obj(bm, col)
            return [leaf(.006, r, dark), leaf(.012, r * .82, '#5a4034'), *[tube([at(x * r, y * r, .016) for x, y in line], .008, '#ecdcc0') for line in (((-.66, .22), (-.25, .10), (.05, .30), (.30, .62)), ((-.25, .10), (-.05, -.25), (-.30, -.62)), ((-.05, -.25), (.35, -.15), (.68, -.30)))]]
        faced([lathe([(.29, 0), (.335, .05), (.335, .56), (.27, .66)], (0, 0, 0), '#e8a330'), cyl(.29, .12, (0, 0, .67), '#b5482f', n=36),
               # One above the other like leaves that sink, never two side by side with one below: that was a face.
               *shaving(-.50, .43, .125, .4), *shaving(.34, .33, .150, 2.2), *shaving(-.42, .155, .110, 4.0), *shaving(1.02, .15, .10, 1.2)], -.06, .97)
    elif name == 'cheese':
        r, h, a0, a1 = .45, .25, -2.40, -1.40; paste, rind = '#f8e6b0', '#e8b95a'; rim = lambda k, a, b, n=30: [(k * math.cos(a + (b - a) * i / n), k * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]
        def part(a, b, n):
            """From one angle to another: the paste, its rind, and specks on both cut faces."""
            out = [prism([(0, 0)] + rim(r - .02, a, b, n), h - .01, (0, 0, .005), paste), prism(rim(r, a, b, n) + rim(r - .045, b, a, n), h, (0, 0, 0), rind), prism([(0, 0)] + rim(r - .03, a, b, n), .012, (0, 0, h - .006), rind)]
            for i in range(8): out += [speck(k * r * math.cos(c), k * r * math.sin(c), z * h, q.uniform(.8, 1.3)) for c in (a, b) for k, z in ((.14 + .74 * (i + .5) / 8, .18 + .62 * ((i * 3 % 8) / 7)),)]
            return out
        faced([cyl(.55, .05, (-.02, .10, 0), '#a5763f', n=40), group(part(a1, a0 + math.tau, 30), (-.02, .16, .05)), group(part(a0 + .08, a1 - .08, 10), (.10, -.40, 0), (0, 0, 2.02), .96)], -.05, .92)
    pull(f'{out}/kitchen-{name}.png', 64, 64, spp=32, seed=3, pitch=6, outline=2, shadow=.4)
def press_ring(r, t, loc, col):
    o = tube([(0, r * math.cos(a), r * math.sin(a)) for a in (math.tau * i / 24 for i in range(25))], t, col, smooth=False); o.location = loc; return o

def hunt_tree(out, kind):
    """One bare winter tree, seen from high up, for the morning's hunt."""
    from trees import tree
    reset(); stage(182, 190, 75, 150, px=150, elev=math.radians(48)); tree(0, 0, 1.0, random.Random(kind), kind, 'winter'); pull(f'{out}/hunt-{kind}.png', 182, 190, seed=4, shadow=.4)

def ground(out):
    """Winter grass and leaves. Drawn flat, and tiled by the game."""
    w = h = 768; r = np.random.default_rng(5); base = np.array(rgb('#a8a873')); dark = np.array(rgb('#77794a')); pale = np.array(rgb('#c4bf8c'))
    def field(size, seed):
        g = np.random.default_rng(seed).uniform(-1, 1, (size, size)); g = np.pad(g, ((1, 2), (1, 2)), mode='wrap').astype(np.float32); k = w // size
        return np.asarray(Image.fromarray(g).resize(((size + 3) * k, (size + 3) * k), Image.BICUBIC))[k:k + h, k:k + w]
    yy, xx = np.mgrid[0:h, 0:w]; n = field(6, 1) * .6 + field(24, 2) * .4; wave = np.sin((xx + yy * 2) * math.tau / 12 + field(12, 3) * 2.2)
    a = smooth(.35, .5, n + wave * .22)[..., None]; b = smooth(.35, .5, -n + wave * .22)[..., None]; im = Image.fromarray(((base * (1 - a) * (1 - b) + pale * a + dark * b * (1 - a)) * 255).clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for _ in range(260):
        x, y, t, s = r.uniform(12, w - 12), r.uniform(12, h - 12), r.uniform(0, 6.28), r.uniform(5, 10); c = ['#b8662c', '#dba43a', '#8d5a34'][r.integers(3)]
        pts = [(x + s * math.cos(t + q) * k, y + s * math.sin(t + q) * k * .8) for q, k in ((0, 1.3), (.9, .7), (2.4, .7), (3.14, 1), (3.9, .7), (5.4, .7))]; d.polygon(pts, fill=c, outline=INK); d.line([pts[0], pts[3]], fill=INK, width=1)
    for _ in range(420):
        x, y = r.uniform(6, w - 6), r.uniform(8, h - 6); d.line([(x, y), (x + r.uniform(-3, 3), y - r.uniform(4, 9))], fill='#4c5a2e', width=2)
    im.save(f'{out}/hunt-ground.png')

SKIES = {'spring': ('#cfe0dd', '#e7ecd6', '#8fb06a', '#6f9a55'), 'summer': ('#f1d79a', '#f6ead0', '#b7ad5c', '#8c9450'), 'autumn': ('#e9b98d', '#f4e3cc', '#b58a4c', '#94623a'), 'winter': ('#b9c6cd', '#e6e8e4', '#8a9a90', '#64786f')}
def sky(out, season):
    """Hills and a cut sun behind the slab. 520 x 640, drawn at twice that."""
    w, h = 1040, 1500; top, low, far, near = (np.array(rgb(c)) for c in SKIES[season]); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); p = np.array(rgb(PAPER)); wob = press._wobble(h, w, 90, 3)
    sx, sy, sr = w * .70, h * .20, 105; d = np.hypot(xx - sx, yy - sy); ang = np.arctan2(yy - sy, xx - sx)
    t = smooth(.40, .60, yy / 900 + np.sin((yy + wob * 26) * math.tau / 17) * .24 + wob * .05)[..., None]; im = top * (1 - t) + low * t
    rays = (smooth(-.1, .1, np.sin(ang * 26 + wob * .3) - .1 - (d - sr) / 420) * (d > sr + 16))[..., None]; im = im * (1 - rays * .55) + p * rays * .55
    disc = smooth(2, -2, d - sr)[..., None]; col = np.array(rgb('#f6e3a8' if season != 'winter' else '#fbf6e8')); im = im * (1 - disc) + col * disc; rim = (smooth(4, 1, np.abs(d - sr)))[..., None]; im = im * (1 - rim) + np.array(rgb(INK)) * rim
    x = xx[0]
    for i, (c, y0, amp) in enumerate(((far * .5 + low * .5, 470, 60), (far, 560, 48), (near, 660, 40))):
        ridge = y0 + amp * (np.sin(x / (150 + 37 * i) + i * 2.1) + .5 * np.sin(x / (61 + 9 * i) + i)); below = yy - ridge[None, :]; m = smooth(-1, 1, below)[..., None]
        lines = smooth(-.1, .15, np.sin((yy * .9 + xx * (.35 if i % 2 else -.35) + wob * 16) * math.tau / 15) - .35 + below / 520 * -1)[..., None]; body = c * (1 - lines * .22) + np.array(rgb(INK)) * lines * .22
        im = im * (1 - m) + body * m; e = smooth(4, 1.5, np.abs(below))[..., None]; im = im * (1 - e) + np.array(rgb(INK)) * e
    fade = smooth(720, 1150, yy)[..., None]; im = im * (1 - fade) + np.array(rgb('#e9dfc4')) * fade
    Image.fromarray((im.clip(0, 1) * 255).astype(np.uint8)).save(f'{out}/sky-{season}.png')

def roots(out, level):
    """What Dr Pip paints of the ground under one block. Watercolour: soft inside, darker at the edge."""
    # The bigger ones are painted on a bigger sheet and made smaller, or their ends are cut off.
    size = 92 * 4, 76 * 4; w, h = (round(v * (1, 1.07, 1.17)[level]) for v in size); r = random.Random(level + 4); im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); tips = []
    def grow(x, y, a, s, depth):
        for _ in range(5):
            a += r.uniform(-.34, .34); nx, ny = x + math.cos(a) * s, y + math.sin(a) * s * .62; d.line([(x, y), (nx, ny)], fill=255, width=max(2, int(depth * 2.3))); x, y = nx, ny
            if depth > 1 and r.random() < .5: grow(x, y, a + r.choice((-1, 1)) * r.uniform(.5, 1.0), s * .75, depth - 1)
        tips.append((x, y))
        if depth > 1: grow(x, y, a + r.uniform(-.6, .6), s * .8, depth - 1)
    for i in range((3, 5, 7)[level]): grow(w / 2, h / 2, math.tau * i / (3, 5, 7)[level] + r.uniform(-.3, .3), 15 + level * 1.2, 3)
    for x, y in tips:
        if level and r.random() < .45 * level: k = r.uniform(3, 7); d.ellipse([x - k, y - k * .8, x + k, y + k * .8], fill=255)
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32) / 255; soft = np.asarray(im.filter(ImageFilter.GaussianBlur(13))).astype(np.float32) / 255; wob = press._wobble(h, w, 40, 2)
    wash = smooth(.10, .16, soft + wob * .025); ring = wash * (1 - smooth(.16, .24, soft + wob * .025)); body = smooth(.35, .6, m)
    alpha = np.clip(wash * (.30 + .12 * wob) + ring * .30 + body * .75, 0, 1); val = 1 - body * .12 - ring * .1
    Image.fromarray((np.dstack([val, val, val, alpha]).clip(0, 1) * 255).astype(np.uint8), 'RGBA').resize(size, Image.LANCZOS).save(f'{out}/roots-{level}.png')

def appicon(out):
    reset(); stage(128, 128, 64, 72, px=84, elev=math.radians(28), azim=-90, scale=4, sun=(-1, .8, 1.5), ground=False); truffle_shape(.50, (0, 0, .02), 2)
    for x in (-1, 1): tube([(0, 0, .40), (.05 * x, 0, .60), (.10 * x, 0, .66)], .022, '#8a5a35'); ball(.17, (.21 * x, 0, .70), '#6f9a45', (1.3, .35, .75), rot=(0, -.45 * x, 0), rough=.1)
    path = f'{out}/_app.png'; pull(path, 128, 128, spp=48, shadow=0, seed=2, pitch=9, outline=3); im = Image.open(path); os.unlink(path); n = 512; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    # Phones cut the second one to a shape of their own. They leave a circle as wide as 80% of it, and all of the truffle is in that.
    small = 400; padded = Image.new('RGBA', (n, n)); padded.paste(im.resize((small, small), Image.LANCZOS), ((n - small) // 2, 64))
    for name, picture, middle in (('app', im, 270), ('app-maskable', padded, 64 + 270 * small / n)):
        a = np.arctan2(yy - middle, xx - 256); ray = smooth(-.08, .08, np.sin(a * 18))[..., None]; bg = np.array(rgb('#e6b956')) * (1 - ray) + np.array(rgb('#f4dfa6')) * ray
        img = Image.fromarray((bg * 255).astype(np.uint8)).convert('RGBA'); img.alpha_composite(picture); img.save(f'{out}/{name}.png')

if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        kind, _, name = a.partition(':'); f = {'truffle': truffle, 'icon': icon, 'kitchen': kitchen, 'hunt': hunt_tree, 'ground': ground, 'sky': sky, 'roots': roots, 'app': appicon}[kind]
        f(out) if not name else f(out, int(name) if kind == 'roots' else name)
