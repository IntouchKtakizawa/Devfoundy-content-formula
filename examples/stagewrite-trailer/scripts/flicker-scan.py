"""Find single-frame dropouts in a rendered MP4: a tile that differs from both neighbours while the neighbours agree.
Catches local losses (a word missing for one frame) that a whole-frame glitch scan averages away.
Usage: .venv/bin/python examples/stagewrite-trailer/scripts/flicker-scan.py <frames-dir>
(frames: extract with the bundled ffmpeg, e.g. -vf scale=480:-1 <dir>/%05d.jpg)"""
import glob
import sys

import numpy as np
from PIL import Image

T = 24  # tile size in pixels at the extracted resolution
fs = sorted(glob.glob(sys.argv[1] + "/*.jpg"))


def tiles(p):
    a = np.asarray(Image.open(p).convert("L"), dtype=np.float32)
    h, w = (a.shape[0] // T) * T, (a.shape[1] // T) * T
    return a[:h, :w].reshape(h // T, T, w // T, T).mean(axis=(1, 3))


prev, cur = tiles(fs[0]), tiles(fs[1])
bad = []
for i in range(1, len(fs) - 1):
    nxt = tiles(fs[i + 1])
    spike = np.abs(cur - (prev + nxt) / 2)  # how far this frame sits from its neighbours' average
    agree = np.abs(prev - nxt)  # how much the neighbours differ from each other
    score = float(np.max(spike - 2 * agree))
    if score > 12:
        bad.append((i, round(score, 1)))
    prev, cur = cur, nxt
print(len(fs), "frames;", len(bad), "suspect:", bad)
