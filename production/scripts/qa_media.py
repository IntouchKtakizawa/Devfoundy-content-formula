# usage: qa_media.py <audio.wav> <frames_dir> -> JSON {peak_db, rms_db, silent_pct, min_luma, black_frames:[...], sheet:path-less}
import sys, json, glob, wave
import numpy as np
from PIL import Image
wav, frames = sys.argv[1], sys.argv[2]
w = wave.open(wav); n = w.getnframes(); sr = w.getframerate(); ch = w.getnchannels()
a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32).reshape(-1, ch) / 32768.0
peak = float(np.abs(a).max()); rms = float(np.sqrt((a ** 2).mean()))
blk = int(sr * 0.1); m = a.mean(axis=1)[: (len(a) // blk) * blk].reshape(-1, blk)
silent = float((np.abs(m).max(axis=1) < 0.003).mean() * 100)
db = lambda x: round(20 * np.log10(max(x, 1e-9)), 1)
files = sorted(glob.glob(frames + "/f*.jpg"))
lumas = []
for f in files:
    im = np.asarray(Image.open(f).convert("L").resize((108, 192)), dtype=np.float32)
    lumas.append(float(im.mean()))
black = [i for i, l in enumerate(lumas) if l < 4.0]
print(json.dumps({"peak_db": db(peak), "rms_db": db(rms), "silent_pct": round(silent, 1), "frames": len(files), "min_luma": round(min(lumas), 1), "max_luma": round(max(lumas), 1), "black_frame_idx": black}))
