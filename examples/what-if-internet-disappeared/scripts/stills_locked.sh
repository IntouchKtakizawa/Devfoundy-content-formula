#!/bin/bash
# Serialises still renders across parallel agents (16 GB machine): only one Chrome/WebGL render at a time.
# usage: ONLY=s2 scripts/stills_locked.sh FilmPreview <outDir> <t…>
LOCK=/private/tmp/wiid-render.lock
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
for i in $(seq 1 600); do mkdir "$LOCK" 2>/dev/null && break; sleep 2; done
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
cd "$ROOT" && node examples/what-if-internet-disappeared/scripts/stills.mjs "$@"
