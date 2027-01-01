"""The gale in Quercy and what stands beside it on the screen: its three forecasts, the props, the evening after it, and the two answers to a buyer.

No tree falls here and nobody is hurt: an oak loses a limb, and stands.
Usage: gale.py <out dir> <calm | about | gale | props | nod | rope | evening> ...
"""
import math, os, random, sys
from press import *
import press
import quercy
from quercy import BARK, LEAF, POLE, STONE, fallen, hut, juniper, oak, wall
from living import W as SKY_W, H as SKY_H

def forecast(kind):
    """One old oak before three skies. They differ in outline too: a round one and a tree that stands, one bar of wind and a tree that leans, and three curls with leaves flying off."""
    lean, crown = {'calm': (0, ((-.24, .62, .17), (.24, .63, .17), (0, .78, .22))), 'about': (.10, ((-.16, .62, .16), (.34, .64, .17), (.10, .78, .20))), 'gale': (.24, ((.06, .60, .13), (.50, .58, .15), (.29, .72, .17)))}[kind]
    if kind == 'calm': cyl(.52, .04, (0, .5, .56), '#c9d6d8', n=48, rot=(math.pi / 2, 0, 0))
    at = lambda z: (lean * z * z * 1.7, 0, z); tube([at(z) for z in (0, .18, .36, .50)], .075, BARK, tip=.62); cyl(.11, .06, (0, 0, -.01), BARK, r2=.07, n=12)
    for x, z, s in crown: tube([at(.40), (x, 0, z)], .032, BARK, tip=.6)
    for i, (x, z, s) in enumerate(crown): ball(s, (x, 0, z), LEAF['autumn'][i], (1.25, .8, .72), rough=.3, size=.5, seed=z * 9)
    wind = {'calm': (), 'about': ((-.58, -.22, .44, .075),), 'gale': ((-.60, -.16, .86, .085), (-.64, -.10, .58, .085), (-.60, -.16, .28, .075))}[kind]
    for x0, x1, z, c in wind: tube([(x0, .3, z), ((x0 + x1) / 2, .3, z + .02), (x1, .3, z)] + [(x1 + c * math.sin(u), .3, z + c - c * math.cos(u)) for u in (.8, 1.6, 2.4, 3.2, 4.0, 4.7)], .028, '#8fb0ba')
    if kind == 'gale':
        for x, z, a in ((.56, .84, .5), (.62, .36, -.4), (.40, .24, .9)): ball(.055, (x, -.1, z), LEAF['autumn'][1], (1.5, .4, .6), rot=(0, a, 0))
    ball(.30, (0, 0, -.02), '#a9ab74', (1.6, .8, .22))

def props():
    """A heavy limb, and the pole that holds it up."""
    tube([(-.30, 0, -.02), (-.28, 0, .30), (-.20, 0, .52)], .125, BARK, tip=.72); cyl(.17, .07, (-.30, 0, -.02), BARK, r2=.12, n=12)
    tube([(-.22, 0, .46), (.10, 0, .60), (.44, 0, .60)], .070, BARK, tip=.6); tube([(-.20, 0, .50), (-.24, 0, .78)], .07, BARK, tip=.7)
    for i, (x, z, s) in enumerate(((-.36, .84, .17), (-.06, .90, .19), (.26, .82, .17), (.52, .70, .14))): ball(s, (x, .05, z), LEAF['autumn'][i % 3], (1.2, .8, .72), rough=.3, size=.5, seed=i)
    tube([(.40, -.10, -.03), (.30, -.10, .50)], .042, POLE, smooth=False)
    for b in (-1, 1): tube([(.30, -.10, .48), (.29 + b * .085, -.10, .62)], .034, POLE, smooth=False)
    ball(.30, (0, 0, -.03), '#a9ab74', (1.9, .8, .20))

def nod():
    """Somebody from the side, whose head goes down once. Two strokes show how it goes."""
    skin, turn = '#c98f66', -.30
    head = [ball(.21, (0, 0, .17), skin, (.98, .85, 1.08)), ball(.045, (-.205, 0, .14), skin, (1.1, .8, .9)), ball(.045, (.045, -.175, .14), skin, (.8, .5, 1.25)), ball(.018, (-.125, -.150, .20), INK, (1, .5, 1.2)),
            tube([(-.155, -.09, .045), (-.12, -.12, .040), (-.08, -.14, .060)], .012, '#7a3d2e'), ball(.205, (.055, 0, .225), '#4a372b', (.98, .96, .92), rough=.08, size=.5), ball(.12, (-.09, -.03, .335), '#4a372b', (1.2, 1, .55), rough=.12, size=.5)]
    # Shoulders in a coat, cut off by the lower edge. The near sleeve has a tone of its own, as it has no edge before the body, and the collar stands up at the back.
    coat = lathe([(.30, -.50), (.285, -.16), (.275, .02), (.225, .13), (.135, .205), (.090, .24)], (.10, 0, 0), '#8a4a3c', 30); coat.scale = (.92, 1.15, 1)
    ball(.115, (.13, -.20, .045), '#743b30', (1, .8, 1)); tube([(.13, -.23, .05), (.17, -.27, -.18), (.16, -.27, -.50)], .105, '#743b30', smooth=False)
    cyl(.10, .20, (.05, 0, .20), skin, n=16); tube([(.04 + .135 * math.cos(t), .135 * math.sin(t), .205 + .045 * math.cos(t)) for t in np.linspace(0, math.tau, 25)], .050, '#743b30')
    group(head, (.04, 0, .36), (0, turn, 0), 1.12)
    for r, a0, a1 in ((.44, 2.35, 3.30), (.56, 2.50, 3.20)): tube([(.10 + r * math.cos(a), 0, .52 + r * math.sin(a)) for a in np.linspace(a0, a1, 9)], .026, '#d9762c')

def rope():
    """The rope between its two posts, still up."""
    for x in (-.46, .46): cyl(.13, .05, (x, 0, -.02), '#4b4643', n=24); cyl(.040, .74, (x, 0, 0), '#4b4643', n=14); ball(.070, (x, 0, .77), '#4b4643')
    tube([(-.46 + .92 * t, -.03, .66 - .30 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 13)], .055, '#c8402f')

def icon(out, name):
    reset(); stage(64, 64, 32, 55, px=50, elev=math.radians(6), azim=90, scale=3, sun=(-1, .8, 1.8), ground=False)
    before = set(bpy.data.objects)
    if name in ('calm', 'about', 'gale'): forecast(name)
    else: {'props': props, 'nod': nod, 'rope': rope}[name]()
    x, size = {'gale': (-.03, .86), 'about': (-.03, .94), 'calm': (0, .94), 'props': (-.05, .86), 'nod': (0, .94), 'rope': (0, 1)}[name]; group([o for o in bpy.data.objects if o not in before and o.parent is None], (x, 0, .10 if name == 'nod' else 0), scale=size)
    pull(f'{out}/icon-{"wind-" if name in ("calm", "about", "gale") else ""}{name}.png', 64, 64, spp=32, seed=3, pitch=6, outline=2, shadow=0)

def evening(out):
    """The evening after the gale: limbs on the ground, the hut and every trunk still standing, and the air at rest. Only a band of this picture is seen, from 286 to 595."""
    reset(); r = random.Random(9); w, h = 520, 210; stage(w, h, 260, 167, px=62, elev=math.radians(13), azim=90, scale=2, ground=False, sun=(-.7, .8, 1.6))
    prism([(-6, -4), (6, -4), (6, 4.1), (-6, 4.1)], .02, (0, 0, -.02), quercy.GRASS['winter'])
    for i in range(150): x, y = r.uniform(-4.6, 4.6), r.uniform(-1.6, 3.4); quercy.stone(x, y, r, r.uniform(.03, .07)) if i % 2 else ball(.035, (x, y, .01), LEAF['winter'][i % 3], (1.6, .9, .35), rot=(0, 0, i))
    wall([(-4.8, 3.3), (4.8, 3.3)], r, gaps=((1.6, 2.2),))
    for x, y, high in ((-4.1, 3.6, .8), (.2, 3.7, .7), (3.9, 3.6, .9), (4.4, 2.9, .6)): juniper(x, y, high, r)
    # As large as a house, or nobody would see it.
    before = set(bpy.data.objects); hut(0, 0); group([o for o in bpy.data.objects if o not in before and o.parent is None], (-2.9, 2.3, 0), (0, 0, -1.25), 1.75)
    # The windward side is on the left: there each oak has lost a limb.
    for x, y, torn, lies in ((-1.30, 2.1, 4, (-.10, -.80, .20)), (.45, 2.2, None, None), (2.15, 2.0, None, None), (3.85, 2.2, None, None), (-.45, .15, 4, (-1.45, -.30, .22)), (1.40, .10, 1, (.85, -.55, 2.8)), (3.25, .05, None, None)):
        ball(.62, (x, y, .0), '#cdb99b', (1, 1, .012), n=40); oak(x, y, 1.36, r, 'winter', bare=(), torn=torn)
        if lies: fallen(x + lies[0], y + lies[1], lies[2], .92, r, 'winter')
    path = f'{out}/_quercy-evening.png'; pull(path, w, h, shadow=0, seed=9); front = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255; os.unlink(path)
    # What is left of the cloud draws off in long level strokes, and it is light again low down.
    yy, xx = np.mgrid[0:SKY_H, 0:SKY_W].astype(np.float32); wob = press._wobble(SKY_H, SKY_W, 90, 3); c = lambda h: np.array(rgb(h)); t = smooth(.4, .6, (yy - 250) / 200 + np.sin((yy + wob * 20 + 5 * np.sin(xx / 210)) * math.tau / 19) * .22)[..., None]; im = c('#93a1ab') * (1 - t) + c('#dccdb6') * t
    for y0, amp, tall, col in ((410, 4, 9, '#9a9a94'), (432, 5, 15, '#8a7560')):
        ridge = y0 + amp * np.sin(xx[0] / 210 + y0) - tall * np.abs(np.sin(xx[0] / (tall * 1.5) + np.sin(xx[0] / 67))); below = yy - ridge[None, :]; m = smooth(-1, 1, below)[..., None]; im = im * (1 - m) + c(col) * m; e = smooth(3, 1.2, np.abs(below))[..., None] * .6; im = im * (1 - e) + c(INK) * e
    low = smooth(600, 640, yy)[..., None]; im = im * (1 - low) + c('#8d8c72') * low
    a = front[..., 3:]; dusk = front[..., :3] * c('#d3cbd0') * .99; at = 640 - front.shape[0]; part = im[at:at + front.shape[0]]; im[at:at + front.shape[0]] = part * (1 - a) + dusk * a
    Image.fromarray((im.clip(0, 1) * 255).round().astype(np.uint8)).save(f'{out}/quercy-sky-gale.png')

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]: evening(out) if name == 'evening' else icon(out, name)
