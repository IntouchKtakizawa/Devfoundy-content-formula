#!/usr/bin/env python3
"""Rebuild src/vo_map.json: convert public/audio/vo/*.mp3 to 48 kHz mono wav (needs `npx remotion ffmpeg`) is done by the
caller; this script reads the wavs and writes per-clip phrase windows (10 ms RMS, 0.22 s gap). usage: vo_map.py"""
import wave, json, glob, pathlib
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
out = {}
for f in sorted(glob.glob(str(ROOT / "public/audio/vo/v0*.wav"))):
    w = wave.open(f); a = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0; sr = w.getframerate()
    hop = int(.01 * sr); e = np.array([np.sqrt((a[i:i + hop] ** 2).mean()) for i in range(0, len(a) - hop, hop)])
    act = e > max(e.max() * .04, 1e-4); segs = []; s = None; gap = 0; last = 0
    for i, x in enumerate(act):
        if x:
            if s is None: s = i
            gap = 0; last = i
        elif s is not None:
            gap += 1
            if gap > 22: segs.append((s * .01, (last + 1) * .01)); s = None
    if s is not None: segs.append((s * .01, (last + 1) * .01))
    out[pathlib.Path(f).stem] = {"dur": len(a) / sr, "peak": float(abs(a).max()), "segs": [(round(x, 2), round(y, 2)) for x, y in segs]}
json.dump(out, open(ROOT / "src/vo_map.json", "w"), indent=1)
