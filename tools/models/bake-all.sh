#!/bin/sh
# Bakes every picture the game loads. Usage: bake-all.sh <python with bpy, numpy, pillow, fonttools, brotli> <out dir>
# Then pack.py <out dir> <art dir>, and ../cards.py for the cards of the places. The small movements are cut from packed portraits, so they come after that:
# idle.py <art dir> <other out dir> mudge dachshund cavalier beagle biscotti piglet ferris pip okafor trevor sterling bea, and pack.py <other out dir> <art dir>. A wild animal takes longest by far: moving.py prints some fifty pictures of each, its five stills are among them (but for the kangaroo's, and the harrier's in flight), and the number behind its name is the quality of its strip. JOBS is how many bakes run at once. Fails if any of them failed.
PY=$(command -v "$1") OUT=$2
# Both are meant from where the caller is, and not from the folder of this script.
case $PY in ''|/*) ;; *) PY=$PWD/$PY ;; esac
case $OUT in ''|/*) ;; *) OUT=$PWD/$OUT ;; esac
LOG=$OUT/log
cd "$(dirname "$0")" || exit 1
export PY OUT LOG
[ -n "$PY" ] && [ -n "$OUT" ] || { echo "usage: bake-all.sh <python with bpy> <out dir>" >&2; exit 2; }
mkdir -p "$OUT" "$LOG"
cat <<'BAKES' | xargs -P "${JOBS:-3}" -L 1 sh -c 'script=$1; shift; "$PY" "$script" "$OUT" "$@" > "$LOG/$script-$1.txt" 2>&1 || { echo "FAILED $script $*" >&2; exit 1; }' _
land.py land-spring land-summer
land.py land-autumn land-winter
land.py fence irrigation gate-old gate-new brule tile-lime1 tile-lime2 tile-lime3 tile-planted tile-weedy
trees.py hazel-0-spring hazel-0-summer hazel-0-autumn hazel-0-winter hazel-1-spring hazel-1-summer hazel-1-autumn hazel-1-winter
trees.py hazel-2-spring hazel-2-summer hazel-2-autumn hazel-2-winter hazel-3-spring hazel-3-summer hazel-3-autumn hazel-3-winter
trees.py oak-0-spring oak-0-summer oak-0-autumn oak-0-winter oak-1-spring oak-1-summer oak-1-autumn oak-1-winter
trees.py oak-2-spring oak-2-summer oak-2-autumn oak-2-winter oak-3-spring oak-3-summer oak-3-autumn oak-3-winter
bay.py land:spring land-old:spring
bay.py land:summer land-old:summer
bay.py land:autumn land-old:autumn
bay.py land:winter land-old:winter
bay.py sky:spring sky:summer sky:autumn sky:winter tile-old:spring tile-old:summer tile-old:autumn tile-old:winter
bay.py old:hazel-0-spring old:hazel-0-summer old:hazel-0-autumn old:hazel-0-winter old:hazel-1-spring old:hazel-1-summer old:hazel-1-autumn old:hazel-1-winter
bay.py old:hazel-2-spring old:hazel-2-summer old:hazel-2-autumn old:hazel-2-winter old:hazel-3-spring old:hazel-3-summer old:hazel-3-autumn old:hazel-3-winter
bay.py old:oak-0-spring old:oak-0-summer old:oak-0-autumn old:oak-0-winter old:oak-1-spring old:oak-1-summer old:oak-1-autumn old:oak-1-winter
bay.py old:oak-2-spring old:oak-2-summer old:oak-2-autumn old:oak-2-winter old:oak-3-spring old:oak-3-summer old:oak-3-autumn old:oak-3-winter
canterbury.py land:spring land:summer
canterbury.py land:autumn land:winter
canterbury.py sky:spring sky:summer sky:autumn sky:winter tile:straw tile:dry pond:empty pond:full
manjimup.py land:spring land:summer
manjimup.py land:autumn land:winter
manjimup.py mown:spring mown:summer
manjimup.py fence sky:spring sky:summer sky:autumn sky:winter evening
manjimup.py tile:scorched tile:after tree:hazel-1 tree:hazel-2 tree:hazel-3 tree:oak-1 tree:oak-2 tree:oak-3 box:empty box:half box:full box:shut crate:empty crate:half crate:full crate:shut
quercy.py land:spring land:summer
quercy.py land:autumn land:winter
quercy.py fence sky:spring sky:summer sky:autumn sky:winter tile:ring tile:weeds tile:gale
quercy.py oak:0-spring oak:0-summer oak:0-autumn oak:0-winter oak:1-spring oak:1-summer oak:1-autumn oak:1-winter oak:2-spring oak:2-summer oak:2-autumn oak:2-winter
quercy.py oak:k0-spring oak:k0-summer oak:k0-autumn oak:k0-winter oak:k1-spring oak:k1-summer oak:k1-autumn oak:k1-winter oak:k2-spring oak:k2-summer oak:k2-autumn oak:k2-winter
quercy.py oak:g0-spring oak:g0-summer oak:g0-autumn oak:g0-winter oak:g1-spring oak:g1-summer oak:g1-autumn oak:g1-winter oak:g2-spring oak:g2-summer oak:g2-autumn oak:g2-winter
quercy.py oak:p0-autumn oak:p0-winter oak:p1-autumn oak:p1-winter oak:p2-autumn oak:p2-winter
quercy.py basket:empty basket:low basket:half basket:full
quercy.py street:few street:some street:many
quercy.py street:down-few street:down street:down-many
gale.py calm about gale props nod rope evening
gaston.py lie nose
teruel.py land:spring land:summer
teruel.py land:autumn land:winter
teruel.py fence sky:spring sky:summer sky:autumn sky:winter oak:spring oak:summer oak:autumn oak:winter tile:raked tile:frost tile:weedy brule
teruel.py trap:0 trap:1 trap:2 trap:3 flag:1 flag:2 flag:3 truffle:spoiled forecast:cold forecast:mild forecast:warm gilded hunt:oak hunt:ground nest
island.py land fence butterfly
island.py sky sea steam gust dug-hole-1 dug-hole-2 dug-spade-1 dug-spade-2 patch-1 patch-2 puffins-left puffins-ahead puffins-right card
farm.py stand-empty stand-goods hive-1 hive-2 hive-3
farm.py trough shelter-young shelter-grown sheep-stand-right sheep-graze-right sheep-walk-right-1 sheep-walk-right-2 sheep-walk-right-3 sheep-walk-right-4 sheep-stand-left sheep-graze-left sheep-walk-left-1 sheep-walk-left-2 sheep-walk-left-3 sheep-walk-left-4
birds.py post
moving.py fantail:31
moving.py weka:42
moving.py kereru:42
moving.py tui:42
moving.py kingfisher:42
moving.py pukeko:42
moving.py shelduck:42
moving.py harrier:32
birds.py harrier-face-doing harrier-away-doing
moving.py puffin:41
moving.py parrot:42
moving.py wren:42
moving.py kangaroo:40
bush.py kangaroo-face kangaroo-face-doing kangaroo-away kangaroo-away-doing kangaroo-wary
moving.py quenda:42
moving.py jay:42
moving.py squirrel:42
moving.py deer:42
moving.py robin:42
moving.py owl:42
moving.py lizard:42
moving.py redstart:40
moving.py lark:30
moving.py hare:32
moving.py vulture:30
moving.py ibex:32
moving.py chough:34
backdrop.py gisborne plenty canterbury manjimup cabbage quercy teruel
people.py ferris ferris:up
people.py pip
people.py okafor
people.py trevor
people.py sterling
people.py buyer-low buyer-high
people.py bea
things.py truffle:extra truffle:good truffle:nicked truffle:pieces app
things.py icon:lime icon:plant icon:soil icon:roots icon:tend icon:traps icon:fence icon:water icon:work icon:tour icon:clear icon:dog icon:basket icon:bank icon:book
things.py icon:send icon:fill icon:mow icon:forest-quiet icon:forest-dry icon:forest-windy
things.py kitchen:butter kitchen:honey kitchen:cheese
things.py hunt:hazel hunt:oak ground sky:spring sky:summer sky:autumn sky:winter roots:0 roots:1 roots:2
companions.py mudge-kennel biscotti-kennel
companions.py mudge-sit mudge-dig
companions.py biscotti-sit biscotti-dig
companions.py mudge-trot
companions.py mudge-sniff
companions.py biscotti-trot
companions.py biscotti-sniff
companions.py dachshund-kennel dachshund-sit dachshund-dig
companions.py dachshund-trot
companions.py dachshund-sniff
companions.py cavalier-kennel cavalier-sit cavalier-dig
companions.py cavalier-trot
companions.py cavalier-sniff
companions.py beagle-kennel beagle-sit beagle-dig
companions.py beagle-trot
companions.py beagle-sniff
companions.py piglet-kennel piglet-sit piglet-dig
companions.py piglet-trot
companions.py piglet-sniff
living.py sky:spring sky:summer sky:autumn sky:winter cloud:0 cloud:1 cloud:2 cloud:3 air
living.py lie:mudge lie:dachshund lie:cavalier lie:beagle lie:piglet lie:biscotti
living.py walk:mudge
living.py walk:dachshund
living.py walk:cavalier
living.py walk:beagle
living.py walk:piglet
BAKES
