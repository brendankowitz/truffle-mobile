"""What stands beside the orchard: a farm stand by the gate, and beehives. They have the frame of a tree on a block, and look the same at every place.

Each has 0.42 by 0.75 of a block to stand on, long side along the strip, and its front to the road. Nothing is higher than 0.55, or it would lie over the blocks behind it.
Usage: farm.py <out dir> <stand-empty | stand-goods | hive-1 | hive-2 | hive-3> ...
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

if __name__ == '__main__':
    out = sys.argv[1]
    for name in sys.argv[2:]:
        kind, state = name.split('-'); reset(); stage(W, H, OX, OY); stand(state) if kind == 'stand' else hive(int(state)); pull(f'{out}/farm-{name}.png', W, H, seed=17)
