# usage: .venv/bin/python production/scripts/sheet.py out.png scale cols img1 img2 ...   (contact sheet for visual QA)
import sys
from PIL import Image, ImageDraw
out, scale, cols, *imgs = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), *sys.argv[4:]
ims = [Image.open(p).convert("RGB") for p in imgs]
w, h = int(ims[0].width * scale), int(ims[0].height * scale)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w + (cols + 1) * 8, rows * h + (rows + 1) * 8), (30, 30, 36))
d = ImageDraw.Draw(sheet)
for i, (p, im) in enumerate(zip(imgs, ims)):
    x, y = 8 + (i % cols) * (w + 8), 8 + (i // cols) * (h + 8)
    sheet.paste(im.resize((w, h)), (x, y))
    d.text((x + 6, y + 6), p.split("/")[-1], fill=(255, 255, 0))
sheet.save(out)
