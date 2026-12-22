#!/usr/bin/env bash
# Rebuilds ../../app/index.html from the sources in this folder. Needs python3 and node (syntax check only).
set -e
cd "$(dirname "$0")"
python3 build_mod.py >/dev/null && node --check .build/kloze_mod.js
python3 patch_v2.py >/dev/null
python3 patch_v3.py
python3 ../tools/gen_csp.py
