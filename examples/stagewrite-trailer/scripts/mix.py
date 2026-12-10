"""StageWrite Studio trailer — deterministic audio mix.

Inputs  (audio-src/, WAV 48 kHz stereo, converted from the ElevenLabs / StageWrite sources listed in ATTRIBUTION.md)
Outputs public/audio/stagewrite-trailer.wav  (git-ignored, regenerated)
        src/cues.json                         (VO line timings + hit times; the film reads this so picture and sound share one table)

Structure (120 BPM, beat = 0.5 s = 30 frames @ 60 fps):
  0–8    piano notes (StageWrite's own FluidR3 piano) over a near-silent bed
  8      sub impact on "idea"
  16–26  bed rises, riser into 26
  26     reveal hit under "StageWrite" (Introducing StageWrite Studio)
  32–45  driving section, VO ducked over the bed
  45     hard drop: bed low-passed to a ghost, one piano note, silence for "Don't just write music"
  56.5   final orchestral impact after "Make the unheard, heard", bed resumes and rings out
Usage: .venv/bin/python examples/stagewrite-trailer/scripts/mix.py
"""
import json
import os

import numpy as np
import scipy.io.wavfile as wavfile
from scipy.signal import butter, sosfilt, fftconvolve, resample

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "audio-src")
SR = 48000
DUR = 60.0
N = int(DUR * SR)


def load(name):
    sr, x = wavfile.read(os.path.join(SRC, name + ".wav"))
    assert sr == SR, (name, sr)
    x = x.astype(np.float64) / 32768.0
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    return x


def place(buf, x, t, gain=1.0):
    i = int(round(t * SR))
    if i < 0:
        x, i = x[-i:], 0
    j = min(len(buf), i + len(x))
    if j > i:
        buf[i:j] += x[: j - i] * gain


def db(g):
    return 10 ** (g / 20)


def fade(x, fin=0.0, fout=0.0):
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a)[:, None]
    if b:
        x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x


def lp(x, hz, order=4):
    return sosfilt(butter(order, hz, "low", fs=SR, output="sos"), x, axis=0)


def hp(x, hz, order=2):
    return sosfilt(butter(order, hz, "high", fs=SR, output="sos"), x, axis=0)


def reverb(x, secs=3.2, wet=0.45, seed=7):
    rng = np.random.default_rng(seed)
    n = int(secs * SR)
    env = np.exp(-np.linspace(0, 7, n))
    ir = np.stack([rng.standard_normal(n) * env, rng.standard_normal(n) * env], 1)
    ir = lp(ir, 6000)
    ir /= np.sqrt((ir ** 2).sum(0))
    out = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in range(2)], 1)
    dry = np.zeros_like(out)
    dry[: len(x)] = x
    return dry * (1 - wet) + out * wet * 3.0


def piano(semitones, base="piano_C4", secs=5.0):
    """StageWrite's piano sample, re-pitched by resampling (deterministic)."""
    x = load(base)
    ratio = 2 ** (semitones / 12)
    y = resample(x, int(len(x) / ratio), axis=0)
    y = y[: int(secs * SR)]
    return fade(y, 0.002, min(1.0, len(y) / SR * 0.4))


# --------------------------------------------------------------------------- VO
# Lines from the narration take (ElevenLabs eleven_v4, voice "David - Deep, Cinematic, Documentary", take A),
# cut at the word timestamps ElevenLabs returned, then re-spaced onto the film's grid. `at` = where the line starts in the film.
VO_TAKE = "vo_takeA"
LINES = [
    # text, src_start, src_end, film_start
    ("Before the first note.", 0.16, 1.48, 1.00),
    ("Before the first chord.", 2.40, 3.56, 3.00),
    ("Before the world hears anything…", 4.48, 6.20, 5.00),
    ("There is an idea.", 7.60, 8.58, 7.60),
    ("But ideas were never meant to stay silent.", 10.16, 12.92, 10.50),
    ("Music isn't built by limitations.", 13.58, 15.56, 16.00),
    ("It's built by imagination.", 15.897, 17.56, 18.40),
    ("So why should your tools stand in its way?", 18.16, 20.347, 21.00),
    ("Introducing StageWrite Studio.", 21.44, 23.88, 25.04),
    ("A new space for musical creation.", 24.16, 26.40, 28.30),
    ("Where complexity becomes clarity.", 26.688, 28.80, 32.00),
    ("Where imagination becomes composition.", 29.097, 31.44, 35.00),
    ("And where silence becomes something extraordinary.", 31.737, 34.68, 38.50),
    ("Don't just write music.", 35.44, 36.84, 46.00),
    ("Give your ideas a voice.", 37.12, 38.84, 48.50),
    ("StageWrite Studio.", 39.60, 41.08, 52.80),
    ("Make the unheard, heard.", 41.36, 43.16, 54.50),
    ("Developed by DevFoundy.", 44.093, 45.52, 57.60),
]
PRE, POST = 0.05, 0.16

HITS = {"idea": 8.0, "rise": 16.0, "reveal": 26.0, "drive": 32.0, "drop": 45.0, "final": 56.5}
WHOOSH = [11.95, 15.8, 21.9, 28.1, 31.8, 34.8, 38.3, 41.3, 42.3, 43.3, 50.3]
PIANO_NOTES = [(0.25, 2, "piano_C4"), (2.25, 9, "piano_C4"), (4.25, 5, "piano_C5"), (6.25, 2, "piano_C5"), (45.0, 2, "piano_C3")]


def main():
    vo_src = load(VO_TAKE)
    vo = np.zeros((N, 2))
    words = []
    for text, s, e, at in LINES:
        a, b = int((s - PRE) * SR), int((e + POST) * SR)
        seg = fade(vo_src[a:b], 0.01, 0.06)
        place(vo, seg, at - PRE)
        words.append({"text": text, "start": round(at, 3), "end": round(at + (e - s), 3)})
    vo = hp(vo, 70)

    # ---------------------------------------------------------------- score bed (ElevenLabs Music take B)
    bed_src = load("music_B")
    OFFSET = 0.12  # measured downbeat phase of take B; shifting puts beats on the 0.5 s grid
    bed = np.zeros((N, 2))
    place(bed, bed_src[int(OFFSET * SR):], 0)
    t = np.arange(N) / SR
    g = np.ones(N)
    drop, final = HITS["drop"], HITS["final"]
    # drop: hard cut to a low-passed ghost of the bed, which swells back just before the final hit
    ghost = lp(bed, 380) * db(-14)
    inside = (t >= drop) & (t < final)
    g[inside] = 0.0
    g[(t >= final)] = 1.0
    tail = t >= final
    g[tail] *= np.clip(1 - (t[tail] - 57.6) / 2.4, 0, 1) ** 1.3  # ring out by 60 s
    bed = bed * g[:, None]
    gh = np.zeros(N)
    gh[inside] = 1.0
    gh[(t >= drop) & (t < drop + 0.35)] = 0.0  # 350 ms of true silence after the cut
    gh = np.convolve(gh, np.ones(2400) / 2400, "same")
    bed += ghost * gh[:, None]
    # intro: keep the bed very low under the piano
    intro = np.clip((t - 6.0) / 2.0, 0, 1) * 0.6 + 0.4
    bed[t < 8.0] *= intro[t < 8.0, None]

    # ---------------------------------------------------------------- SFX & piano
    fx = np.zeros((N, 2))
    for at, semi, base in PIANO_NOTES:
        place(fx, reverb(piano(semi, base)), at, db(-9 if at < 40 else -7))
    place(fx, load("sub_B"), HITS["idea"] - 0.09, db(-3))
    place(fx, fade(load("riser_B"), 0.5, 0.0), HITS["reveal"] - 3.97, db(-5))
    place(fx, load("impact_A"), HITS["reveal"] - 0.22, db(-2))
    place(fx, load("sub_A"), HITS["reveal"] - 0.04, db(-4))
    place(fx, fade(load("riser_A"), 1.2, 0.0), final - 4.0, db(-10))
    place(fx, load("impact_B"), final - 0.14, db(0))
    place(fx, load("sub_B"), final - 0.09, db(-3))
    for i, w in enumerate(WHOOSH):
        place(fx, load("whoosh_A" if i % 2 == 0 else "whoosh_B"), w - 0.3, db(-13))

    # ---------------------------------------------------------------- sidechain ducking (bed under VO)
    env = np.abs(vo).max(1)
    k = int(0.02 * SR)
    env = np.convolve(env, np.ones(k) / k, "same")
    gate = (env > db(-40)).astype(float)
    # attack 60 ms, release 380 ms
    duck = np.zeros(N)
    a_att, a_rel = 1 / (0.06 * SR), 1 / (0.38 * SR)
    v = 0.0
    for i in range(0, N, 48):  # 1 ms control rate
        target = gate[i]
        v += (target - v) * (48 * (a_att if target > v else a_rel))
        v = min(max(v, 0.0), 1.0)
        duck[i:i + 48] = v
    bed *= (1 - duck * (1 - db(-7.5)))[:, None]

    mix = bed * db(-2) + fx + vo * db(2.5)

    # ---------------------------------------------------------------- master: target loudness, soft limit at -1 dBFS
    loud = (t > 16) & (t < 45)
    rms = np.sqrt((mix[loud] ** 2).mean())
    mix *= db(-15.0) / rms
    ceiling = db(-1.0)
    mix = np.tanh(mix / ceiling) * ceiling
    mix = fade(mix, 0.0, 0.25)
    out = os.path.join(ROOT, "public", "audio")
    os.makedirs(out, exist_ok=True)
    wavfile.write(os.path.join(out, "stagewrite-trailer.wav"), SR, (mix * 32767).astype(np.int16))
    # stems for QA only
    with open(os.path.join(ROOT, "src", "cues.json"), "w") as f:
        json.dump({"bpm": 120, "duration": DUR, "lines": words, "hits": HITS, "whoosh": WHOOSH}, f, indent=1)
    print("peak dBFS %.2f, loud-section RMS dBFS %.2f" % (20 * np.log10(np.abs(mix).max()), 20 * np.log10(np.sqrt((mix[loud] ** 2).mean()))))
    for w in words:
        print(f"{w['start']:6.2f}-{w['end']:6.2f}  {w['text']}")


if __name__ == "__main__":
    main()
