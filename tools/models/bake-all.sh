#!/bin/sh
# Bakes every picture the game loads. Usage: bake-all.sh <python with bpy, numpy, pillow, fonttools, brotli> <out dir>
# Then pack.py <out dir> <art dir>. The small movements are cut from packed portraits, so they come after that:
# idle.py <art dir> <other out dir> mudge dachshund cavalier beagle biscotti piglet ferris pip okafor trevor sterling, and pack.py <other out dir> <art dir>. JOBS is how many bakes run at once. Fails if any of them failed.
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
island.py land fence butterfly
island.py sky sea steam gust dug-hole-1 dug-hole-2 dug-spade-1 dug-spade-2 patch-1 patch-2 puffins-left puffins-ahead puffins-right card
farm.py stand-empty stand-goods hive-1 hive-2 hive-3
farm.py trough shelter-young shelter-grown sheep-stand-right sheep-graze-right sheep-walk-right-1 sheep-walk-right-2 sheep-walk-right-3 sheep-walk-right-4 sheep-stand-left sheep-graze-left sheep-walk-left-1 sheep-walk-left-2 sheep-walk-left-3 sheep-walk-left-4
wild.py fantail-face fantail-face-doing fantail-away fantail-away-doing fantail-wary
wild.py weka-face weka-face-doing weka-away weka-away-doing weka-wary
birds.py kereru-face kereru-face-doing kereru-away kereru-away-doing kereru-wary
birds.py tui-face tui-face-doing tui-away tui-away-doing tui-wary
birds.py kingfisher-face kingfisher-face-doing kingfisher-away kingfisher-away-doing kingfisher-wary
birds.py pukeko-face pukeko-face-doing pukeko-away pukeko-away-doing pukeko-wary
birds.py shelduck-face shelduck-face-doing shelduck-away shelduck-away-doing shelduck-wary
birds.py harrier-face harrier-face-doing harrier-away harrier-away-doing harrier-wary
birds.py post
birds.py puffin-face puffin-face-doing puffin-away puffin-away-doing puffin-wary
bush.py parrot-face parrot-face-doing parrot-away parrot-away-doing parrot-wary
bush.py wren-face wren-face-doing wren-away wren-away-doing wren-wary
bush.py kangaroo-face kangaroo-face-doing kangaroo-away kangaroo-away-doing kangaroo-wary
bush.py quenda-face quenda-face-doing quenda-away quenda-away-doing quenda-wary
backdrop.py gisborne plenty canterbury manjimup cabbage
people.py ferris ferris:up
people.py pip
people.py okafor
people.py trevor
people.py sterling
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
