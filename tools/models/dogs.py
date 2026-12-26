"""Mudge, a one-eared Kelpie cross, and Biscotti, a hired Lagotto. Baked at sixteen headings, so that ears, tail and pace can be read."""
import math, random, sys
from press import *

COAT = {'mudge': dict(body='#a5602f', back='#4a3020', leg='#c98a4d', chest='#e0b681', nose=INK, curly=False),
        'biscotti': dict(body='#dcc59c', back='#c7a873', leg='#e8d8b6', chest='#f0e6cd', nose='#5a3a2b', curly=True)}
SIZE, OX, OY, HEADINGS = 104, 52, 66, 16
# Each pose is a list of frames. ears and tail are what the player reads.
POSES = {'trot': 6, 'sniff': 6, 'sit': 2, 'dig': 2}
def pose(name, i):
    t = math.tau * i / POSES[name]
    if name == 'trot': return dict(legs=[.42 * math.sin(t + p) for p in (0, math.pi, math.pi, 0)], bob=.012 * math.sin(2 * t), head=.10, ears=0, tail=(.35, .25 * math.sin(t)), sit=0)
    if name == 'sniff': return dict(legs=[.22 * math.sin(t + p) for p in (0, math.pi, math.pi, 0)], bob=0, head=-.75, ears=1, tail=(1.05, .75 * math.sin(2 * t)), sit=0)
    if name == 'sit': return dict(legs=[0, 0, 0, 0], bob=0, head=.30, ears=1, tail=(-.1, .5 * (1 if i else -1)), sit=1)
    return dict(legs=[.65 if i else -.2, -.2 if i else .65, 0, 0], bob=-.02, head=-.55, ears=1, tail=(1.2, .4 * (1 if i else -1)), sit=-.35)

def dog(who, p, big=1.0):
    c = COAT[who]; k = dict(rough=.16, size=.22) if c['curly'] else {}
    parts, tilt = [], p['sit'] * .62; hip, front = Vector((-.17, 0, .33)), Vector((.17, 0, .35))
    if p['sit'] > 0: hip = Vector((-.16, 0, .17)); front = Vector((.11, 0, .38))
    if p['sit'] < 0: front = Vector((.17, 0, .25))
    hip.z += p['bob']; front.z += p['bob']; mid = (hip + front) / 2; pitch = math.atan2(front.z - hip.z, front.x - hip.x)
    long = (front - hip).length
    parts += [ball(.145, mid, c['body'], (long * 2.9 + .25, .92, 1.0), rot=(0, -pitch, 0), **k), ball(.155, front, c['body'], (1, .95, 1.12), **k), ball(.135, hip, c['body'], (1.05, 1, 1.05), **k),
              ball(.125, mid + Vector((-.02, 0, .055)), c['back'], (long * 3.0 + .15, .80, .85), rot=(0, -pitch, 0), **k), ball(.10, front + Vector((.09, 0, -.03)), c['chest'], (.7, .8, 1.1), **k)]
    for i, (at, y) in enumerate(((front, .085), (front, -.085), (hip, .09), (hip, -.09))):
        a = p['legs'][i]; foot = Vector((at.x + .30 * math.sin(a) + (.10 if p['sit'] > 0 and i > 1 else 0), y, .025 + .05 * max(0, math.cos(a) < .93 and a > 0)))
        knee = (at + foot) / 2 + Vector((-.045 if i > 1 else .02, y * .5, 0))
        if p['sit'] > 0 and i > 1: parts.append(ball(.09, (hip.x + .05, y * 1.25, .11), c['body'], (1.3, .8, 1), **k))
        parts += [tube([(at.x, y, at.z - .03), knee, foot], .042 if c['curly'] else .036, c['leg'] if i < 2 else c['body'], tip=.75), ball(.045, foot + Vector((.02, 0, 0)), c['leg'], (1.35, 1, .65))]
    # Neck and head.
    h = p['head']; skull = front + Vector((.17 + .06 * math.cos(h) - (.02 if h > 0 else -.05), 0, .19 * math.sin(h * .9 + .55) + .09 * (h > 0)))
    parts.append(tube([front + Vector((.0, 0, .05)), (front + skull) / 2 + Vector((.0, 0, .03)), skull], .085, c['body'], tip=.8))
    ang = h * .75 - .18; fwd = Vector((math.cos(ang), 0, math.sin(ang))); up = Vector((-math.sin(ang), 0, math.cos(ang)))
    parts += [ball(.105, skull, c['body'], (1.05, .95, .92), **k), ball(.062, skull + fwd * .125 - up * .022, c['chest'] if c['curly'] else c['leg'], (1.35, .85, .8), rot=(0, -ang, 0)), ball(.027, skull + fwd * .212 - up * .006, c['nose'], (1, 1.2, .9))]
    for y in (-1, 1):
        parts.append(ball(.019, skull + fwd * .073 + up * .040 + Vector((0, y * .058, 0)), INK))
        base = skull + up * .065 - fwd * .025 + Vector((0, y * .065, 0))
        if c['curly']: parts.append(ball(.055, base + Vector((-.01, y * .045, -.05 + .04 * p['ears'])), c['back'], (.75, .5, 1.3), **k))
        elif y > 0: parts.append(lathe([(.045, 0), (.03, .07), (0, .13)], base, c['back'], 10, rot=(y * -.35, -ang + (.25 if p['ears'] else -.75), 0)))
        else: parts.append(ball(.030, base, c['back'], (1, .7, .6)))   # the one that is missing
    lift, wag = p['tail']; root = hip + Vector((-.13, 0, .06))
    pts = [root] + [root + Vector((-s * math.cos(lift), s * math.sin(wag * s * 3.2), s * math.sin(lift) + (.5 * s * s if lift > 0 else -.1 * s))) for s in (.12, .24, .34)]
    parts.append(tube([tuple(q) for q in pts], .038, c['back'], tip=.45 if not c['curly'] else .9))
    # A collar, so that anybody can see whose dog it is.
    parts.append(ball(.092, (front * .45 + skull * .55) + Vector((-.005, 0, .02)), '#3f6a70' if who == 'mudge' else '#b5482f', (.42, 1.04, 1.04), rot=(0, -.6 - h * .2, 0)))
    return parts

def sheet(out, who, name):
    tmp, n = f'{out}/_{who}-{name}.png', POSES[name]; full = Image.new('RGBA', (SIZE * 2 * n, SIZE * 2 * HEADINGS))
    for j in range(HEADINGS):
        for i in range(n):
            reset(); stage(SIZE, SIZE, OX, OY, px=80, elev=math.radians(48), azim=90, scale=2); group(dog(who, pose(name, i)), rot=(0, 0, -math.tau * j / HEADINGS))
            # Heading 0 walks to the right, and they go round clockwise, as on a screen.
            pull(tmp, SIZE, SIZE, spp=10, seed=7, outline=1, pitch=6, shadow=.45); full.paste(Image.open(tmp), (i * SIZE * 2, j * SIZE * 2))
    full.save(f'{out}/dog-{who}-{name}.png'); os.unlink(tmp)

def sitting(out, who):
    """The picture for the kennel."""
    reset(); stage(200, 200, 92, 168, px=205, elev=math.radians(14), azim=90, scale=2, ground=True); group(dog(who, {**pose('sit', 0), 'head': .34}), rot=(0, 0, -.62)); pull(f'{out}/kennel-{who}.png', 200, 200, spp=40, seed=7)

if __name__ == '__main__':
    out = sys.argv[1]
    for a in sys.argv[2:]:
        who, _, name = a.partition('-'); sitting(out, who) if name == 'kennel' else sheet(out, who, name)
