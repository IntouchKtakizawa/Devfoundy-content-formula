"""Contact sheet: python sheet.py <dir> <out.jpg> [cols]"""
import sys, glob, os
from PIL import Image, ImageDraw
fs = sorted(glob.glob(os.path.join(sys.argv[1], "*.png")))
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
im0 = Image.open(fs[0]); W = 640 if im0.width > im0.height else 300; H = int(W * im0.height / im0.width)
rows = (len(fs) + cols - 1) // cols
s = Image.new("RGB", (cols * W, rows * (H + 18)), (40, 40, 40)); d = ImageDraw.Draw(s)
for i, f in enumerate(fs):
    x, y = (i % cols) * W, (i // cols) * (H + 18)
    s.paste(Image.open(f).convert("RGB").resize((W, H)), (x, y + 18)); d.text((x + 4, y + 3), os.path.basename(f), fill=(255, 255, 0))
s.save(sys.argv[2], quality=85)
