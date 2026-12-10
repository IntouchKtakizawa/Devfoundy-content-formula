"""Copy the StageWrite captures into public/img and cut individual chord cards (git-ignored output).
Usage: .venv/bin/python examples/stagewrite-trailer/scripts/prep-assets.py <capture-dir>
The capture dir comes from scripts/capture-stagewrite.mjs (live app, origin/main build)."""
import os, shutil, sys
from PIL import Image
src = sys.argv[1]
dst = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "img")
os.makedirs(dst, exist_ok=True)
for f in sorted(os.listdir(src)):
    if f.endswith(".png"):
        shutil.copy(os.path.join(src, f), os.path.join(dst, f))
# card_chords_N.png is 2200x1198 @2x; four cue cards across the top row
BOXES = [(30, 128, 556, 492), (566, 120, 1092, 492), (1108, 128, 1634, 492), (1646, 128, 2172, 492)]
n = 0
for i in range(0, 7):
    im = Image.open(os.path.join(src, f"card_chords_{i}.png")).convert("RGB")
    for j, b in enumerate(BOXES):
        im.crop(b).save(os.path.join(dst, f"cc_{i}_{j}.png")); n += 1
print("copied + cut", n, "chord cards")
