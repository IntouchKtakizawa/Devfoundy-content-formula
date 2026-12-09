"""Build a 3-column contact sheet from frame stills.
usage: python3 scripts/contact-sheet.py <stills_dir> <out.png> <frame> <frame> ...
(needs Pillow:  python3 -m venv .venv && .venv/bin/pip install pillow)
"""
import sys
from PIL import Image

src, out, frames = sys.argv[1], sys.argv[2], sys.argv[3:]
cols, tw, th = 3, 640, 360
rows = (len(frames) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * th))
for i, f in enumerate(frames):
    im = Image.open(f"{src}/f{int(f):04d}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
    sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
sheet.save(out)
