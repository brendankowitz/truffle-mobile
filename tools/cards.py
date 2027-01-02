"""Puts the approved pictures of each place together into the one small picture of its land on the title: python3 tools/cards.py

It is what a card shows before its place is open or its pictures are here. Nothing is drawn anew. Only the island of the cabbages has a picture made for its card, with the sea round it: tools/models/island.py bakes it and pack.py puts it here. Needs Pillow.
"""
import json
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent.parent / 'design'
FRAMES = json.loads((HERE / 'art/frames.json').read_text())
# As in src/render/framed.ts and layout.ts: the land lies in a frame of 500 by 500 around its own point.
SIZE, OWN, FINE = 750, (250, 236), 3
HALF, ACROSS, ALONG = (42, 26), 4, 5
KINDS = {'land': (2, 250, 236), 'tile': (3, 46, 30), 'tree': (3, 52, 82), 'pond': (3, 46, 32)}
# In the grass before the fence in front, between the gate and the near corner, where neither the companion nor the farm needs the room.
POND = (-52, 120)
FOUND = {2: 'oak-3', 4: 'hazel-0', 6: 'hazel-2', 8: 'hazel-3', 11: 'oak-2', 13: 'hazel-1', 15: 'oak-1', 17: 'hazel-3'}


def place_of(block):
    x, y = block % ACROSS - (ACROSS - 1) / 2, (ALONG - 1) / 2 - block // ACROSS
    return (x + y) * HALF[0], (x - y) * HALF[1]


def put(card, name, kind, at=(0, 0)):
    fine, x, y = KINDS[kind]
    left, top = FRAMES[name][:2]
    one = Image.open(HERE / f'art/{name}.webp').convert('RGBA')
    by = SIZE / 500
    size = (round(one.width / fine * by), round(one.height / fine * by))
    spot = (round((OWN[0] + at[0] + left / fine - x) * by), round((OWN[1] + at[1] + top / fine - y) * by))
    layer = Image.new('RGBA', card.size)
    layer.paste(one.resize(size, Image.LANCZOS), spot)
    card.alpha_composite(layer)


def bake(place, land, tiles, trees, pond=None):
    card = Image.new('RGBA', (SIZE, SIZE))
    put(card, land, 'land')
    order = sorted(range(ACROSS * ALONG), key=lambda block: place_of(block)[1])
    for names, kind in ((tiles, 'tile'), (trees, 'tree')):
        for block in order:
            if block in names:
                put(card, names[block], kind, place_of(block))
    if pond:
        put(card, pond, 'pond', POND)
    path = HERE / f'cards/{place}.webp'
    card.save(path, quality=80, method=6)
    print(path.name, path.stat().st_size)


every = range(ACROSS * ALONG)
bake('gisborne', 'land-summer', dict.fromkeys(every, 'tile-planted'), {block: f"{'oak' if block % 3 == 1 else 'hazel'}-2-summer" for block in every})
bake('plenty', 'plenty-land-old-summer', dict.fromkeys(FOUND, 'plenty-tile-old-summer'), {block: f'plenty-old-{tree}-summer' for block, tree in FOUND.items()})
bake('canterbury', 'canterbury-land-summer', dict.fromkeys(every, 'canterbury-tile-dry'), {block: f"{'oak' if block % 3 == 1 else 'hazel'}-1-summer" for block in every}, 'canterbury-pond-full')
bake('manjimup', 'manjimup-land-summer', dict.fromkeys(every, 'tile-planted'), {block: f"{'oak' if block % 7 == 3 else 'hazel'}-1-summer" for block in every})
# In winter, as its oaks keep their brown leaves then. The rings lie bare under them.
bake('quercy', 'quercy-land-winter', dict.fromkeys(every, 'quercy-tile-ring'), {block: f'quercy-oak-old-{block * 7 % 3}-winter' for block in every})
bake('teruel', 'teruel-land-summer', dict.fromkeys(every, 'teruel-tile-raked'), dict.fromkeys(every, 'teruel-oak-summer'))
