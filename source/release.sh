#!/bin/sh
# Rebuild the game and the wiki, then copy both into the site folders.
# Usage: sh source/release.sh 1.1        (run from the repository root; needs python3 + playwright for the wiki data)
set -e
VER="$1"; [ -n "$VER" ] || { echo "usage: sh source/release.sh <version>"; exit 1; }
sed -i "s/const GAME_VERSION = '[^']*';/const GAME_VERSION = '$VER';/" source/game/src/06b_menus.js
python3 source/game/build.py
cp source/game/dist/index.html play/index.html
cp source/game/web/* play/
mkdir -p "versions/v$VER" && cp play/* "versions/v$VER/"
python3 source/wiki/extract.py play/index.html
python3 source/wiki/trim.py
python3 source/wiki/standalone.py "$VER"
cp source/wiki/standalone/index.html index.html
echo "Built v$VER — now update CHANGELOG.md, and commit"
