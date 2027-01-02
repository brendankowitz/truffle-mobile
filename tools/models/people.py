"""The four people of the first orchard, and Sterling Vance, who comes at the fourth, from the chest up. Each is printed three times: looking, blinking and talking."""
import math, random, sys
from press import *
SIZE = 220

def head(skin, dark, wide=1.0, tall=1.0, jaw=1.0, nose=(1, 1, 1), eyes='open', mouth='shut', brow=INK, lid=None, smile=.03, iris='#4a3423', gaze=(0, 0), front=0, brows=.035, ahead=(0, 0)):
    p = [ball(.5, (0, 0, 0), skin, (.86 * wide, .84, 1.04 * tall)), ball(.36, (0, .10, -.30 * tall), skin, (.98 * jaw, .86, .80)),
         cyl(.19, .5, (0, -.04, -.95), skin), ball(.115, (-.43 * wide, 0, -.05), skin, (.5, .8, 1.2)), ball(.115, (.43 * wide, 0, -.05), skin, (.5, .8, 1.2))]
    nx, ny, nz = nose
    p += [ball(.085, (0, .455 + .05 * ny, -.11 * nz), skin, (1.15 * nx, 1.2 * ny, 1.0)), tube([(0, .39, .12), (0, .46 + .03 * ny, .0), (0, .47 + .06 * ny, -.10 * nz)], .045 * nx, skin, tip=1.4)]
    for x in (-1, 1):
        ex = .175 * wide * x
        if eyes == 'open':
            p += [ball(.092, (ex, .345, .07), '#fbf6e8', (1.1, .8, .92)), *pupil(ex, (gaze[0] + ahead[x > 0], gaze[1]), iris), ball(.100, (ex, .338, .098 + (.024 if any(gaze) else 0)), lid or skin, (1.12, .82, .78), rot=(-.2, 0, 0))]
        else: p += [ball(.098, (ex, .345, .07), lid or skin, (1.12, .82, .92)), tube([(ex - .085, .405, .055), (ex, .432, .030), (ex + .085, .405, .055)], .010, INK)]
        up = brows if any(gaze) else .012 if mouth == 'smile' else 0   # the brows go up with a glance, unless a hat sits on them
        p.append(tube([(ex - .10, .385, .235 + up - (.03 if x < 0 else -.0)), (ex, .43, .265 + up), (ex + .10, .385, .235 + up - (.03 if x > 0 else -.0))], .026, brow))
        if mouth == 'smile': p.append(ball(.105, (ex * 1.06, .352, -.050), skin, (1.15, .82, .82)))   # a cheek that pushes the lower lid up
    z = -.315 * tall
    if mouth == 'shut': p.append(tube([(-.125, .395, z + smile), (0, .44, z), (.125, .395, z + smile)], .017, dark))
    elif mouth == 'smile': p += grin(z + smile, front)
    elif mouth == 'wide': p += [ball(.092, (0, .385 + front, z - .008), dark, (1.10, .60, 1.16)), ball(.092, (0, .400 + front, z - .008), '#4a1a19', (.86, .60, .92)), ball(.05, (0, .428 + front, z - .058), '#d9706c', (1.05, .5, .55))]
    else: p += [ball(.085, (0, .385, z - .01), '#5a2320', (1.25, .6, .80)), ball(.05, (0, .425, z + .032), '#fbf6e8', (1.3, .4, .45))]
    return p
def grin(z, front):
    """A broad smile with a row of teeth: seen as small as a stamp, it still has to be one."""
    at = lambda x, v: (x, .452 + front - 2.0 * x * x, z + v); top = [at(x, .058 * (x / .19) ** 2 - .012) for x in np.linspace(-.19, .19, 9)]; low = [at(x, .125 * (x / .19) ** 2 - .079) for x in np.linspace(-.19, .19, 9)]
    return [tube([tuple(a + (b - a) * u for a, b in zip(q, r)) for q, r in zip(top, low)], .013, '#fbf6e8') for u in (.2, .5, .8)] + [tube(top, .014, '#5a2320'), tube(low, .016, '#5a2320')]
def pupil(ex, gaze, iris):
    """The coloured part of an eye. gaze moves it over the white: up, and for a negative x to our right, where the land is. ahead, in head, moves each of them by itself, so that somebody whose head is turned still looks at us."""
    x, z = gaze; back = (x * x + z * z) * 2.2; return [ball(.052, (ex * .97 + x, .409 - back, .068 + z), iris, (1, .5, 1)), ball(.027, (ex * .97 + x * 1.06, .434 - back, .068 + z * 1.06), INK, (1, .4, 1))]
def shoulders(col, wide=1.0, z=-1.02): return [ball(.62, (0, -.08, z - .34), col, (1.28 * wide, .72, .82)), ball(.30, (-.62 * wide, -.06, z - .34), col, (1, .9, 1.3)), ball(.30, (.62 * wide, -.06, z - .34), col, (1, .9, 1.3))]

def ferris(**k):
    s = '#e8bd98'; p = head(s, '#8a4636', .86, 1.12, .86, (1.5, 3.6, 1.25), brow='#a9a195', smile=.05, iris='#5b7f8f', **k)
    p += [ball(.42, (0, -.12, .26), '#d8d2c4', (.95, .92, .80), rough=.16, size=.3), ball(.17, (.12, .22, .50), '#d8d2c4', (1.9, 1.0, .75), rough=.2, size=.4), ball(.14, (-.34, -.02, .22), '#d8d2c4', (.7, 1, 1.5), rough=.2, size=.4), ball(.14, (.34, -.02, .22), '#d8d2c4', (.7, 1, 1.5), rough=.2, size=.4)]
    p += [tube([(-.17, .43, -.235), (-.07, .52, -.215), (0, .50, -.235), (.07, .52, -.215), (.17, .43, -.235)], .026, '#c9c2b2', tip=.6)]
    p += shoulders('#6f5488', .92) + [ball(.17, (0, .30, -.82), '#d9a23a', (1.35, .8, .85), rough=.2, size=.4), ball(.10, (.05, .40, -.93), '#d9a23a', (.8, .6, 1.5), rough=.2, size=.4)]
    p += [prism([(0, 0), (.30, .05), (.12, -.46)], .05, (.12, .34, -.92), '#553d6c', rot=(math.pi / 2 - .35, 0, 0)), prism([(0, 0), (-.30, .05), (-.12, -.46)], .05, (-.12, .34, -.92), '#553d6c', rot=(math.pi / 2 - .35, 0, 0))]
    # The strip of scent paper that is always behind one ear.
    p.append(box((.03, .015, .34), (.42, .06, .02), '#fbf6e8', rot=(-.35, .25, 0))); return p

def pip(**k):
    s = '#a86c43'; p = head(s, '#6a2f22', .94, 1.0, .92, (1.2, 1.1, 1.0), brow='#2a1d18', smile=.045, **k)
    p += [ball(.47, (0, -.10, .16), '#33231d', (.98, .94, .94), rough=.06, size=.5), ball(.20, (.03, -.20, .66), '#33231d', (1.1, 1, .9), rough=.12, size=.4), ball(.24, (-.20, .16, .36), '#33231d', (1.1, .9, .55), rot=(0, -.5, 0)), ball(.24, (.20, .16, .36), '#33231d', (1.1, .9, .55), rot=(0, .5, 0)),
          tube([(-.22, -.16, .74), (.30, -.20, .62)], .020, '#d9a23a', smooth=False), ball(.026, (.31, -.20, .617), '#e58f7b')]
    for x in (-1, 1): p.append(_ring(.135, .014, (.175 * .94 * x, .455, .06), '#d9a23a'))
    p.append(tube([(-.05, .47, .08), (0, .49, .09), (.05, .47, .08)], .012, '#d9a23a'))
    p += shoulders('#5f7f45', .95) + [ball(.24, (0, .02, -.90), '#f0e6cd', (1.15, 1.0, .55)), tube([(-.20, .30, -.85), (-.12, .42, -1.12), (0, .46, -1.24), (.12, .42, -1.12), (.20, .30, -.85)], .010, INK), _ring(.085, .02, (0, .50, -1.30), '#8f8578'), box((.22, .03, .16), (.36, .34, -1.22), '#4d6a37', rot=(-.2, 0, 0))]
    return p

def okafor(**k):
    s = '#6b402b'; p = head(s, '#3d1d18', .90, 1.08, .86, (1.25, .95, 1.0), brow='#1b1211', lid='#5a3322', smile=.028, iris='#2d1a12', **k)
    p += [ball(.46, (0, -.12, .20), '#1f1716', (.96, .92, .92), rough=.05, size=.12), ball(.31, (0, -.16, .70), '#1f1716', (1.1, 1.0, .82), rough=.09, size=.14), _ring(.28, .035, (0, -.14, .50), '#b5482f', flat=True)]
    for x in (-1, 1): p += [ball(.030, (.41 * x, .03, -.16), '#e0b03c'), tube([(.41 * x, .03, -.17), (.41 * x, .03, -.30)], .010, '#e0b03c'), ball(.042, (.41 * x, .03, -.32), '#e0b03c', (1, .6, 1.2))]
    p.append(tube([(-.115, .40, -.335), (0, .452, -.352), (.115, .40, -.335)], .024, '#8f3a35')) if k.get('mouth', 'shut') == 'shut' else None
    p += shoulders('#2f4358', .90) + [prism([(-.17, 0), (.17, 0), (0, -.42)], .04, (0, .375, -.86), '#fbf6e8', rot=(math.pi / 2 - .30, 0, 0)), prism([(0, .02), (.34, .06), (.06, -.56)], .05, (.05, .37, -.90), '#243546', rot=(math.pi / 2 - .30, 0, 0)), prism([(0, .02), (-.34, .06), (-.06, -.56)], .05, (-.05, .37, -.90), '#243546', rot=(math.pi / 2 - .30, 0, 0)), ball(.045, (-.42, .36, -1.10), '#e0b03c')]
    return [q for q in p if q]

def trevor(**k):
    s = '#dc9a7a'; p = head(s, '#7a3326', 1.10, .94, 1.16, (1.6, 1.3, 1.0), brow='#a5633a', smile=.06, iris='#5f7f45', front=.055, brows=0, **k)
    p += [ball(.37, (0, .13, -.36), '#b9703f', (1.12, .84, .74), rough=.13, size=.22), ball(.12, (-.10, .43, -.225), '#b9703f', (1.2, .6, .5), rough=.15, size=.3), ball(.12, (.10, .43, -.225), '#b9703f', (1.2, .6, .5), rough=.15, size=.3)]
    if k.get('mouth') == 'open': p += [ball(.075, (0, .455, -.335), '#5a2320', (1.2, .5, .7))]
    elif k.get('mouth', 'shut') == 'shut': p += [tube([(-.09, .465, -.300), (0, .485, -.315), (.09, .465, -.300)], .016, '#7a3326')]
    p += [ball(.50, (0, -.04, .22), '#e9dfc4', (1.0, .96, .72), rough=.03, size=.4), lathe([(.42, 0), (.74, -.07), (.76, -.045), (.44, .07)], (0, .02, .26), '#d8cba9', 40, rot=(-.10, 0, 0)), _ring(.485, .022, (0, .0, .32), '#8c7a5c', flat=True)]
    p += shoulders('#d9702c', 1.12) + [ball(.27, (0, .04, -.86), '#4d5f6b', (1.2, 1, .5))]
    for x in (-1, 1): p.append(tube([(.34 * x, .20, -.86), (.36 * x, .42, -1.10), (.36 * x, .50, -1.5)], .055, '#f3ecc0'))
    # Lime gets everywhere.
    for i in range(16): p.append(ball(.016 + .012 * (i % 3), (.62 * math.cos(i * 2.4), .33 + .08 * math.sin(i), -1.1 - .03 * (i % 7)), '#fffaf0'))
    return p

def sterling(**k):
    """He sells what is not there yet. All about him is smooth: the hair, the collar, the smile."""
    s = '#d9a277'; hair, grey = '#5b4a40', '#c9c4ba'; p = head(s, '#7d3d2e', .88, 1.10, 1.02, (1.05, 1.9, 1.05), brow='#4a3a31', smile=.052, iris='#6d8f86', **k)
    p += [ball(.44, (0, -.13, .22), hair, (.98, .96, .93)), ball(.105, (0, .16, -.52), s, (1.15, 1, .75)), ball(.21, (.07, .20, .475), hair, (1.45, .85, .62), rot=(-.35, .16, 0)), ball(.15, (-.22, .19, .42), hair, (1.0, .85, .75), rot=(-.3, -.5, 0))]
    # Combed back, and every line of the comb can be seen.
    for i in range(7):
        x = (i - 3) * .105; arc = [(x * (1 - .05 * k), -.13 + .428 * math.cos(u) * math.sqrt(1 - (x / .46) ** 2), .22 + .415 * math.sin(u) * math.sqrt(1 - (x / .46) ** 2)) for k, u in enumerate((1.05, 1.35, 1.7, 2.1, 2.5))]
        p.append(tube(arc, .013, '#3d302a', tip=.5))
    # The whole ear stands before the hair, which is grey above it and behind.
    for x in (-1, 1): p += [*[tube([(.352 * x, .20 - .05 * n, .205 - .055 * n), (.405 * x, .06, .215 - .050 * n), (.405 * x, -.10, .185 - .050 * n), (.34 * x, -.27, .11 - .05 * n)], .040, grey, tip=.6) for n in range(3)], ball(.118, (.418 * x, .035, -.025), s, (.48, .80, 1.25)), ball(.062, (.462 * x, .055, -.02), '#c08560', (.35, .75, 1.25))]
    if k.get('eyes', 'open') == 'open': p += [ball(.102, (.154 * x, *((.376, .158) if any(k.get('gaze', (0, 0))) else (.360, .125))), s, (1.12, .86, .80), rot=(-.2, 0, 0)) for x in (-1, 1)]
    p += shoulders('#8b8f98', .96) + [prism([(-.17, 0), (.17, 0), (0, -.46)], .04, (0, .37, -.84), '#fbf6e8', rot=(math.pi / 2 - .30, 0, 0)), prism([(-.055, 0), (.055, 0), (.085, -.38), (0, -.50), (-.085, -.38)], .05, (0, .41, -.90), '#d2a02f', rot=(math.pi / 2 - .30, 0, 0)), ball(.062, (0, .44, -.89), '#d2a02f', (1.1, .8, .85))]
    p += [prism([(0, .03), (x * .36, .07), (x * .20, -.16), (x * .26, -.20), (x * .06, -.60)], .05, (.055 * x, .36, -.88), '#6f737d', rot=(math.pi / 2 - .30, 0, 0)) for x in (-1, 1)]
    return p + [prism([(-.07, 0), (.08, -.01), (.05, .12), (.0, .07), (-.05, .13)], .03, (.42, .40, -1.10), '#fbf6e8', rot=(math.pi / 2 - .30, 0, 0))]

def buyer(high=False, **k):
    """Whoever buys in the street of Quercy, in a grey cap and a warm coat. Good at the work, and friendly. Eyes open and straight at us, so that nobody looks sly. With a high offer they are a little too calm: the brows a touch higher, and a smile that is held. No more than that, as the face may not tell more than the offer."""
    s = '#c99470'; hair = '#7d7469'; p = head(s, '#7a3f30', .92, 1.04, .96, (1.25, 1.3, 1.05), brow=s if high else '#5f554c', smile=.075 if high else .045, iris='#4f5d4a', **k)
    p += [ball(.43, (0, -.14, .10), hair, (.98, .94, 1.02), rough=.10, size=.35)] + [ball(.13, (.375 * x, .06, .13), hair, (.60, .95, 1.25), rough=.15, size=.4) for x in (-1, 1)]
    # The cap: soft and full behind, drawn down to a short stiff peak.
    p += [ball(.47, (0, -.10, .425), '#8b9094', (1.05, 1.0, .58), rough=.04, size=.5), ball(.36, (0, .20, .425), '#8b9094', (1.10, .72, .40)), ball(.33, (0, .300, .385), '#6f757a', (1.10, .66, .16), rot=(.12, 0, 0)), ball(.045, (0, -.08, .70), '#6f757a', (1, 1, .5))]
    if high: p += [tube([(x * .080, .425, .262), (x * .165, .435, .290), (x * .265, .375, .262)], .026, '#5f554c') for x in (-1, 1)]
    p += [ball(.10, (x * .215, .335, -.115), s, (1.1, .75, .8)) for x in (-1, 1)]
    p += shoulders('#5d4a3a', 1.0) + [ball(.29, (0, .02, -.80), '#a9b98a', (1.12, 1.02, .52), rough=.10, size=.35), ball(.13, (-.13, .28, -.93), '#a9b98a', (.95, .55, 1.35), rough=.10, size=.35)]
    for x in (-1, 1): p.append(prism([(0, .05), (x * .40, .08), (x * .26, -.30), (x * .05, -.62)], .06, (.10 * x, .33, -.93), '#4a3a2d', rot=(math.pi / 2 - .32, 0, 0)))
    return p

def bea(**k):
    """Beetle Bea, a retired entomologist with strong views on traps. She looks at us over half-moon glasses, one brow a little higher than the other, and is on the side of both. No beetle is on her, as none is ever shown at Teruel."""
    s, grey = '#d8a182', '#dcd8ce'; p = head(s, '#8a4034', 1.0, .96, 1.06, (1.15, 1.25, .95), brow=s, smile=.062, iris='#4f6f5a', ahead=(.004, .024) if any(k.get('gaze', (0, 0))) else (-.030, -.012), **k); up = .035 if any(k.get('gaze', (0, 0))) else 0
    for x, out, mid, low in ((-1, .222, .236, .212), (1, .262, .332, .300)): p.append(tube([(x * .262, .385, out + up), (x * .175, .440, mid + up), (x * .080, .432, low + up)], .023, '#a39c90'))
    # Soft lids that lie over the upper part of both irises, and a fold at the outer corner, where the white would show.
    if k.get('eyes', 'open') == 'open': p += [ball(.104, (.175 * x, .372, .156 + up * .55), s, (1.14, .90, .78), rot=(-.2, 0, 0)) for x in (-1, 1)]
    p += [ball(.115, (x * .225, .325, -.135), '#dda389', (1.1, .78, .85)) for x in (-1, 1)]
    # Short silver curls, that leave both ears free.
    p += [ball(.455, (0, -.13, .17), grey, (1.02, .92, .96), rough=.07, size=.3)]
    for i, a in enumerate(np.linspace(-.18, math.pi + .18, 11)): p.append(ball(.135 + .018 * (i % 2), (.415 * math.cos(a), .10 - .05 * (i % 2), .235 + .315 * math.sin(a)), (grey, '#cbc6ba')[i % 2], (1, .95, .95), rough=.16, size=.3, seed=i * 2.3))
    p += [ball(.145, (x, .215, z), grey, (1.1, .8, .8), rough=.16, size=.3, seed=x * 7) for x, z in ((-.24, .500), (-.03, .545), (.19, .510))]
    p += [q for x in (-1, 1) for q in (ball(.030, (.455 * x, .045, -.200), '#2f8f86'),)]
    # Half moons, low on the nose: she needs them for what is small, and not for you.
    for x in (-1, 1):
        rim = [(.178 * x + .116 * math.cos(a), .530 - .9 * (.178 * x + .116 * math.cos(a)) ** 2, -.040 + .118 * math.sin(a)) for a in np.linspace(math.pi, math.tau, 15)]; p += [tube(rim, .0125, '#3d5f78', smooth=False), tube([rim[0], rim[-1]], .0125, '#3d5f78', smooth=False), tube([(.294 * x, .452, -.040), (.43 * x, .12, .0)], .011, '#3d5f78', smooth=False)]
    p.append(tube([(-.062, .526, -.040), (0, .570, -.028), (.062, .526, -.040)], .0125, '#3d5f78'))
    p += shoulders('#c08a2f', 1.02) + [prism([(0, .03), (x * .30, .05), (x * .27, -.17), (x * .07, -.25)], .05, (.03 * x, .37, -.84), '#f4ead2', rot=(math.pi / 2 - .30, 0, 0)) for x in (-1, 1)]
    p += [tube([(-.27, .32, -.90), (-.16, .47, -.95), (-.05, .52, -.975)], .012, INK), tube([(.27, .32, -.90), (.16, .47, -.95), (.05, .52, -.975)], .012, INK), _ring(.072, .020, (0, .55, -1.045), '#3d5f78'), ball(.066, (0, .55, -1.045), '#cfe3e2', (1, .25, 1))]
    return p

def _ring(r, t, loc, col, flat=False):
    pts = [(r * math.cos(a), r * math.sin(a), 0) if flat else (r * math.cos(a), 0, r * math.sin(a)) for a in (math.tau * i / 28 for i in range(29))]
    o = tube(pts, t, col, smooth=False); o.location = loc; return o

WHO = {'ferris': (ferris, '#cdbfd8', -.52), 'pip': (pip, '#c7d3a4', .42), 'okafor': (okafor, '#e6c79a', -.40), 'trevor': (trevor, '#b9cdd0', .42), 'sterling': (sterling, '#dfb9a6', -.42), 'buyer-low': (buyer, '#c9ccb8', -.40), 'buyer-high': (lambda **k: buyer(True, **k), '#c9ccb8', -.40), 'bea': (bea, '#eed692', -.38)}
FRAMES = {'look': {}, 'blink': {'eyes': 'closed'}, 'talk': {'mouth': 'open'}}
MORE = {'glance': {'gaze': (-.058, .026)}, 'smile': {'mouth': 'smile'}, 'talk2': {'mouth': 'wide'}}   # printed by idle.py, which keeps only what moves
UP = {'up': {'gaze': (-.006, .040)}}   # over the land, at whatever the wind brings
def bake(out, name, frames=FRAMES):
    make, back, turn = WHO[name]
    for frame, k in frames.items():
        reset(); stage(SIZE, SIZE, 110, 104, px=104, elev=math.radians(4), azim=-90, ground=False, scale=2, sun=(-1.0, .9, 1.1))
        if turn > 0 and 'gaze' in k: k = {**k, 'gaze': (-.044, .024)}   # they are turned towards the land already, so their pupils have less way to go
        group(make(**k), rot=(0, 0, turn))
        path = f'{out}/_{name}.png'; pull(path, SIZE, SIZE, spp=40, shadow=0, seed=5, pitch=7, outline=2, turn=(.34, .62)); im = Image.open(path); os.unlink(path)
        # Rays behind each of them, cut like the rest.
        n = SIZE * 2; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); a = np.arctan2(yy - n * .52, xx - n * .5) + press_wobble(n) * .02; ray = smooth(-.12, .12, np.sin(a * 22) - .25 + .5 * (1 - np.hypot(xx - n / 2, yy - n / 2) / n))
        b = np.array(rgb(back)); p = np.array(rgb(PAPER)); bg = p * (1 - ray[..., None]) + b * ray[..., None]; img = Image.fromarray((bg * 255).astype(np.uint8)).convert('RGBA'); img.alpha_composite(im); img.save(f'{out}/face-{name}-{frame}.png')
def press_wobble(n):
    import press; return press._wobble(n, n, 40, 8)

if __name__ == '__main__':
    for name in sys.argv[2:]:
        who, _, up = name.partition(':'); bake(sys.argv[1], who, UP if up else FRAMES)
        if up: os.replace(f'{sys.argv[1]}/face-{who}-up.png', f'{sys.argv[1]}/cabbage-face-{who}-up.png')   # only the island shows it
