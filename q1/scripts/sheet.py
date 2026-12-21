# usage: .venv/bin/python q1/scripts/sheet.py <id> [cols]  -> q1/work/stills/<id>/sheet.png (all stills side by side, scaled)
import sys, glob, os
from PIL import Image
id = sys.argv[1]; d = os.path.join(os.path.dirname(__file__), "..", "work", "stills", id)
fs = sorted(glob.glob(os.path.join(d, "0*.png")))
im0 = Image.open(fs[0]); w, h = im0.size; s = 640 / max(w, h) if h >= w else 640 / w * (h / w) * (w / h)
tw, th = (int(w * 640 / h), 640) if h >= w else (640, int(h * 640 / w))
cols = int(sys.argv[2]) if len(sys.argv) > 2 else (len(fs) if h >= w else 3)
rows = (len(fs) + cols - 1) // cols
W = Image.new("RGB", (tw * cols, th * rows))
for i, f in enumerate(fs): W.paste(Image.open(f).convert("RGB").resize((tw, th)), ((i % cols) * tw, (i // cols) * th))
out = os.path.join(d, "sheet.png"); W.save(out); print(out)
