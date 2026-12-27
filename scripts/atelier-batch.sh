#!/usr/bin/env bash
# Rebuild the compact lighting data, all 62 animated GLBs and the scene sources.
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist/atelier
case "${1:-all}" in
  bake|all)
    node scripts/atelier-paint.mjs
    node scripts/atelier.mjs source
    seq 0 62 | grep -vx 53 | xargs -n 8 -P 6 blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/atelier-blender.py -- bake
    node scripts/atelier.mjs pack
    node scripts/atelier.mjs glb
    ;;
  render) ;;
  *) echo "Use bake, render or all"; exit 1 ;;
esac
if [[ ${1:-all} != bake ]]; then
  blender -b --factory-startup -t 8 --python-exit-code 1 -P scripts/atelier-blender.py -- render
fi
