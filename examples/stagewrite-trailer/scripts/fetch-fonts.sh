#!/usr/bin/env bash
# Fetch the trailer's OFL fonts (StageWrite's own typefaces) from github.com/google/fonts into public/fonts/.
# Fonts are git-ignored; run this once after cloning.
set -euo pipefail
cd "$(dirname "$0")/../public" && mkdir -p fonts
B=https://raw.githubusercontent.com/google/fonts/main/ofl
get() { curl -fsSL -o "fonts/$1" "$B/$2"; echo "fonts/$1"; }
get Fraunces.ttf        "fraunces/Fraunces%5BSOFT,WONK,opsz,wght%5D.ttf"
get Fraunces-Italic.ttf "fraunces/Fraunces-Italic%5BSOFT,WONK,opsz,wght%5D.ttf"
get InstrumentSans.ttf  "instrumentsans/InstrumentSans%5Bwdth,wght%5D.ttf"
get DMMono-Medium.ttf   "dmmono/DMMono-Medium.ttf"
