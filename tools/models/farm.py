"""What stands beside the orchard: a farm stand by the gate, and beehives, a trough with sheep, or shelter trees. They have the frame of a tree on a block, and look the same at every place.

Each has 0.42 by 0.75 of a block to stand on, long side along the strip, and its front to the road. Nothing is higher than 0.55, or it would lie over the blocks behind it.
Usage: farm.py <out dir> <stand-empty | stand-goods | hive-1 | hive-2 | hive-3 | sheep-<stand, graze>-<right, left, away> | sheep-walk-<right, left>-<1 to 4> | trough | shelter-young | shelter-grown> ...
"""
import math, random, sys
from press import *
import press

W, H, OX, OY = 104, 104, 52, 82
WOOD, PALE, DARK = '#b98a5a', '#d2a878', '#8a6240'

def box(size, at, colour, rot=(0, 0, 0)):
    """By its middle. press.box stands on its foot."""
    o = press.box(size, (0, 0, -size[2] / 2), colour); return group([o], at, rot)

def jar(x, y, z, label=False):
    """Tall, and amber nearly to the top, with a thin dark red lid: with a pale one it looks like a mug of beer."""
    cyl(.032, .078, (x, y, z), '#dd8f1f', n=18); cyl(.029, .013, (x, y, z + .078), '#8e2f22', n=18)
    if label: box((.006, .036, .034), (x + .031, y, z + .038), '#f6eeda')

def stand(state):
    """A counter with a striped awning behind it. The goods lie in front of the awning, where they can be seen."""
    for x in (-.17, .17):
        for y in (-.33, .33): box((.035, .035, .22 if x > 0 else .47), (x, y, .11 if x > 0 else .235), DARK)
    for i in range(3): box((.018, .68, .052), (.165, 0, .055 + i * .060), PALE if i % 2 else WOOD)          # boards in front
    for i in range(3): box((.33, .018, .052), (0, -.325, .055 + i * .060), WOOD if i % 2 else PALE)
    box((.42, .75, .026), (0, 0, .225), '#dcb98a')
    for i in range(2): box((.016, .66, .085), (-.17, 0, .30 + i * .095), WOOD if i else PALE)                # the board at the back
    # The awning: seven strips, each with a round end that hangs down.
    n = 7; wide = .76 / n; lean = math.radians(17)
    for i in range(n):
        y = -.38 + wide * (i + .5); c = '#c5452f' if i % 2 == 0 else '#f6eeda'
        box((.235, wide, .014), (-.105, y, .495), c, rot=(0, lean, 0))
        cyl(wide / 2, .012, (.006, y, .452), c, rot=(0, math.pi / 2, 0), n=20)
    if state == 'goods':
        for x, y in ((.055, -.285), (.055, -.195), (.055, -.105)): jar(x, y, .238)
        for y in (-.245, -.150): jar(.145, y, .238, True)
        box((.10, .15, .012), (.10, .03, .244), DARK)
        for i, c in enumerate(('#8fb9c9', '#e6c46a', '#94ae62')):                                              # postcards, leaning in a tray
            box((.008, .115, .085), (.070 + i * .030, .03, .292), '#fbf6e8', rot=(0, -.30, 0)); box((.004, .092, .062), (.0755 + i * .030, .03, .293), c, rot=(0, -.30, 0))
        cyl(.036, .058, (.10, .24, .238), '#5f8796', n=20); box((.010, .034, .004), (.10, .24, .298), INK)     # the tin for the money

def hive(boxes):
    """One hive. Every box more is a storey more, and the lid goes on top."""
    r = random.Random(3)
    for x in (-.085, .085):
        for y in (-.085, .085): box((.035, .035, .05), (x, y, .025), DARK)
    box((.27, .235, .018), (.015, 0, .055), WOOD)                                                             # the floor, with a sill to land on
    for i in range(boxes):
        z = .064 + .108 * i + .054; c = ('#f3e6c4', '#a9c6c4', '#efcf7c')[i]
        box((.215, .215, .104), (r.uniform(-.004, .004), r.uniform(-.004, .004), z), c)
        box((.010, .070, .016), (.111, 0, z + .018), DARK)                                                    # a grip
    box((.010, .120, .016), (.111, 0, .073), INK)                                                             # the door
    top = .064 + .108 * boxes; box((.245, .245, .030), (0, 0, top + .013), '#a4abab')
    ball(.030, (.03, -.04, top + .036), '#cfc7b4', (1.2, 1, .6), rough=.25, seed=2)                            # a stone, for the wind

WAYS = {'right': 20, 'left': -110, 'away': 80}   # which way it looks on the picture, in degrees on the ground
WOOL, FACE, LEG = '#f6f0e0', '#e4d3ba', '#7d6a58'

ALONG = {'right': 90, 'left': -90}   # a walk goes along the strip, up to the right or down to the left, so the sheep must look exactly that way
STRIDE = .12                         # of a block, how far it comes in its four frames: the feet slide if it is moved by more or less

def gait(frame):
    """How far each foot is forward and up: front left, front right, hind left, hind right. A sheep that walks has three feet on the ground, and sets them down in the order hind left, front left, hind right, front right."""
    feet = []
    for lag in (.25, .75, 0, .5):
        p = ((frame - 1) / 4 - lag + .125) % 1; feet.append(((.375 - p) * STRIDE, 0) if p < .75 else (((p - .875) * 3 * STRIDE), .022))
    return feet

def sheep(pose, heading, frame=1):
    """A white-faced sheep, 0.3 of a block long. It looks along +x, then the whole is turned, so that its shadow stays right."""
    out = [ball(.092, (0, 0, .148), WOOL, (1.32, .92, .90), rough=.17, size=.30, seed=4), ball(.016, (-.125, 0, .155), WOOL, (1, 1, 1.6), rough=.2, size=.3)]
    step = {'stand': (0, 0, 0, 0), 'graze': (.012, -.018, -.006, .016)}.get(pose); step = gait(frame) if pose == 'walk' else [(s, 0) for s in step]; bob = .004 * (-1) ** frame if pose == 'walk' else 0
    for (x, y), (s, up) in zip(((.066, .040), (.066, -.040), (-.070, .042), (-.070, -.042)), step): out.append(tube([(x, y, .10), (x + s * .5 + up * (.8 if x > 0 else -.3), y, .052 + up * .5), (x + s, y, .004 + up)], .0125, LEG, tip=.85))
    # The head: a long muzzle, ears straight out to the sides and a little down, a cap of wool.
    neck, skull, nod = {'stand': ((.108, 0, .200), (.152, 0, .238), .45), 'walk': ((.112, 0, .188 + bob * .5), (.160, 0, .214 + bob), .50), 'graze': ((.120, 0, .118), (.160, 0, .070), 1.15)}[pose]
    out.append(ball(.050, neck, WOOL, (1.1, .95, 1.1), rough=.15, size=.3, seed=6)); way, up = Vector((math.cos(nod), 0, -math.sin(nod))), Vector((math.sin(nod), 0, math.cos(nod))); c = Vector(skull)
    out.append(ball(.036, c + way * .018, FACE, (1.55, .88, .92), rot=(0, nod, 0))); out.append(ball(.034, c - way * .016 + up * .020, WOOL, (1, 1, .8), rough=.2, size=.3, seed=8)); out.append(ball(.0125, c + way * .070, '#5a463c', (.8, 1.3, .9)))
    for y in (-1, 1): out += [ball(.027, c + Vector((0, y * .052, 0)) - way * .010 + up * .010, '#c9a684', (.55, 1.3, .45), rot=(y * -.25, nod, 0)), ball(.0064, c + way * .030 + Vector((0, y * .0265, 0)) + up * .014, INK, n=12)]
    group(out, (0, 0, 0), (0, 0, math.radians(heading)))

def trough():
    """Water for the sheep, on two sleepers. It leaves half of its place free for them."""
    for y in (-.11, .11): box((.19, .05, .040), (0, y, .020), DARK)
    box((.19, .36, .105), (0, 0, .092), '#9aa5a6'); box((.145, .315, .006), (0, 0, .146), '#79aebd')
    for y in (-.176, .176): box((.205, .014, .018), (0, y, .143), '#b9c1c0')

def shelter(age):
    """Three kohuhu in a row, close enough to stop the wind: small pale leaves on black twigs. Young ones have a stake each."""
    r = random.Random(5)
    for i, y in enumerate((-.25, 0, .25)):
        if age == 'young':
            tube([(0, y, 0), (.006, y, .17)], .010, '#3a2f2a'); tube([(-.055, y + .03, 0), (-.055, y + .03, .23)], .012, PALE); ball(.066, (.004, y, .195), ('#a3bb6c', '#96b062', '#abc276')[i], (.9, .9, 1.35), rough=.28, size=.35, seed=i + 1)
        else:
            high = (.55, .60, .53)[i]; tube([(0, y, 0), (0, y, .24)], .020, '#4a3b32')
            for z, s in ((.235, .92), (.345, .84), (.45, .50)): ball(.118 * s, (r.uniform(-.012, .012), y + r.uniform(-.012, .012), z * high / .53), ('#8fa95c', '#86a154', '#99b266')[(i + int(z * 10)) % 3], (1, .98, .98), rough=.22, size=.32, seed=i * 3 + z * 9)

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, *rest = name.split('-'); reset(); stage(W, H, OX, OY)
        {'stand': stand, 'hive': lambda n: hive(int(n)), 'sheep': lambda pose, way, frame='1': sheep(pose, (ALONG if pose == 'walk' else WAYS)[way], int(frame)), 'trough': trough, 'shelter': shelter}[kind](*rest); pull(f'{out}/farm-{name}.png', W, H, seed=17)
