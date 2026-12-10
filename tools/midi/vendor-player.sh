#!/bin/bash
# Rebuild vendor/spessasynth/ from npm: the spessasynth_lib API bundled as one
# ES module (its spessasynth_core dependency inlined by esbuild) plus the
# AudioWorklet processor copied as shipped. The versions are pinned in
# tools/midi/package.json — midi.js is written against that API. Run from
# anywhere; needs node and npm.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HERE/../../vendor/spessasynth"

cd "$HERE"
npm install --no-audit --no-fund --silent
npx esbuild player-entry.js --bundle --format=esm --minify \
  --outfile="$DEST/spessasynth_lib.js"
cp node_modules/spessasynth_lib/dist/spessasynth_processor.min.js "$DEST/"
cp node_modules/spessasynth_lib/LICENSE "$DEST/LICENSE"
echo "spessasynth_lib $(node -p "require('./node_modules/spessasynth_lib/package.json').version")" \
     "(core $(node -p "require('./node_modules/spessasynth_core/package.json').version")) -> $DEST"
