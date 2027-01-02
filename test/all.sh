#!/bin/bash
# Runs every part of the rules test at the same time.
cd "$(dirname "$0")/.."; T=$(mktemp -d); P="rules forts hold assault war events" N="towers defense saves craft village air systems under more clarity maps big arms bases theater station gear marks power upkeep contest learn share light store words voice score sessions tidy looks sentry elite lab motion shapes fight backup"
for p in $P; do (node --no-warnings test/sim.mjs $p > $T/$p 2>&1; echo $? > $T/$p.rc) & done; for p in $N; do (node --no-warnings test/new.mjs $p > $T/$p 2>&1; echo $? > $T/$p.rc) & done; wait; R=0
for p in $P $N; do echo "== $p"; cut -c1-${W:-420} $T/$p; [ "$(cat $T/$p.rc)" = 0 ] || R=1; done; rm -r "$T"; exit $R
