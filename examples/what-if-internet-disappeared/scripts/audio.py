#!/usr/bin/env python3
"""Original score + synthesised SFX + mix + loudnorm for "What If the Internet Disappeared?".
Everything is generated procedurally here (no third-party samples/loops). Deterministic (seeded).
usage (repo root): .venv/bin/python examples/what-if-internet-disappeared/scripts/audio.py [score|sfx|mix|all]
  score -> audio-src/stems/music.wav   sfx -> audio-src/stems/sfx.wav   mix -> premaster + public/audio/what-if-internet-disappeared_master.wav
"""
import json, pathlib, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

R = pathlib.Path(__file__).resolve().parent.parent
REPO = R.parent.parent
SR = 48000
TL = json.load(open(R / "src/timeline.json"))
DUR = TL["duration"]; N = int(DUR * SR)
SC = {s["id"]: s for s in TL["scenes"]}
TITLE, OUTRO = TL["title"], TL["outro"]
WORDS = TL["words"]
STEMS = R / "audio-src/stems"; STEMS.mkdir(parents=True, exist_ok=True)
norm = lambda s: "".join(c for c in s.lower() if c.isalnum())

def cue(sc, word, nth=0, default=None):
    ws = [w for w in WORDS[sc] if norm(w[0]) == norm(word)]
    return ws[nth][1] if len(ws) > nth else default

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x).astype(np.float32)
def lp(x, f, order=2): return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x).astype(np.float32)
def hp(x, f, order=2): return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x).astype(np.float32)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def add(buf, x, t0, pan=0.0, gain=1.0):
    i = int(t0 * SR)
    if i >= buf.shape[1] or i + len(x) <= 0: return
    j0 = max(0, -i); i0 = max(0, i); n = min(len(x) - j0, buf.shape[1] - i0)
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    buf[0, i0:i0 + n] += x[j0:j0 + n] * gain * l; buf[1, i0:i0 + n] += x[j0:j0 + n] * gain * r
def window(a, b, fi, fo):
    t = np.arange(int((b - a) * SR)) / SR
    return (np.clip(t / max(fi, 1e-3), 0, 1) * np.clip(((b - a) - t) / max(fo, 1e-3), 0, 1)).astype(np.float32)

# ------------------------------------------------------------------ voices
def pad(notes, dur, bright=1.0, att=1.6, rel=1.8, rng=None):
    n = int((dur + rel) * SR); t = np.arange(n) / SR; y = np.zeros(n, np.float32)
    for m in notes:
        f = mtof(m)
        for det in (-0.07, 0.0, 0.07):
            ff = f * 2 ** (det / 12)
            for h in range(1, 6):
                y += (np.sin(2 * np.pi * ff * h * t + h * 1.3) / h ** (1.0 + 0.5 / bright)).astype(np.float32) * 0.18
    env = np.clip(t / att, 0, 1) * np.clip((dur + rel - t) / rel, 0, 1)
    return y * env.astype(np.float32) / max(1, len(notes)) ** 0.5
def pluck(m, dur=1.6, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m); y = np.zeros(n, np.float32)
    for h in range(1, 9):
        y += (np.sin(2 * np.pi * f * h * t) * np.exp(-t * (2.2 + h * 1.6 / bright)) / h).astype(np.float32)
    return y * np.clip(t / 0.004, 0, 1).astype(np.float32) * 0.5
def bell(m, dur=3.0):
    n = int(dur * SR); t = np.arange(n) / SR; f = mtof(m)
    y = np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 4) * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t * 1.4)
    y += 0.3 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 2.5)
    return (y * np.clip(t / 0.003, 0, 1) * 0.35).astype(np.float32)
def thump(f0=70, dur=0.7):
    n = int(dur * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * (f0 * 0.6 + f0 * 1.4 * np.exp(-t * 18)).cumsum() / SR) * np.exp(-t * 7)
    return (y * 0.9).astype(np.float32)
def tick(f=2800, dur=0.03):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 180) * 0.35).astype(np.float32)
def noise_hit(dur=0.25, lo=1500, hi=9000, decay=14, rng=None):
    n = int(dur * SR); t = np.arange(n) / SR
    return (bp(rng.standard_normal(n).astype(np.float32), lo, hi) * np.exp(-t * decay)).astype(np.float32)
def riser(dur, rng):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = bp(rng.standard_normal(n).astype(np.float32), 600, 7000)
    return (nz * (t / dur) ** 2.2 * 0.5).astype(np.float32)
def reverb(st, wet=0.28, tail=2.6, seed=3):
    r = np.random.default_rng(seed); n = int(tail * SR); t = np.arange(n) / SR
    out = np.zeros_like(st)
    for c in range(2):
        ir = lp(r.standard_normal(n).astype(np.float32), 5500) * np.exp(-t * 2.4).astype(np.float32)
        ir[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR)).astype(np.float32)
        out[c] = fftconvolve(st[c], ir / np.sqrt((ir ** 2).sum()), mode="full")[:st.shape[1]].astype(np.float32)
    return st * (1 - wet * 0.6) + out * wet

# ------------------------------------------------------------------ score
# progressions as lists of MIDI chords (bass first)
CH = {
    "warm": [[48, 55, 59, 64], [45, 52, 60, 64], [41, 48, 57, 64], [43, 50, 59, 62]],      # Cmaj7 Am7 Fmaj7 G
    "cafe": [[50, 57, 60, 64], [46, 53, 57, 62], [41, 48, 57, 60], [48, 55, 60, 64]],      # Dm9 Bb F C
    "tense": [[45, 52, 57, 60], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 55, 62]],     # Am F C Gsus
    "dark": [[40, 52, 59, 64], [36, 48, 55, 64], [45, 52, 60, 64], [47, 54, 59, 63]],      # Em C Am B
    "awe": [[38, 50, 57, 64], [38, 50, 57, 66], [34, 46, 53, 62], [38, 50, 57, 69]],       # D (sus/add)
    "urgent": [[38, 50, 57, 62], [34, 46, 53, 58], [41, 48, 57, 60], [45, 52, 57, 61]],    # Dm Bb F A
    "reflect": [[41, 48, 57, 64], [45, 52, 60, 64], [38, 50, 57, 62], [48, 55, 60, 64]],   # Fmaj7 Am7 Dm C
    "hope": [[43, 50, 55, 62], [38, 50, 57, 62], [40, 52, 59, 64], [36, 48, 55, 64]],      # G D Em C
    "night": [[45, 52, 57, 64], [41, 48, 57, 64], [48, 55, 60, 64], [43, 50, 55, 62]],     # Am F C G
}
def build_score():
    rng = np.random.default_rng(11)
    M = np.zeros((2, N), np.float32)
    def section(sc, prog, bpm, chord_s, pad_gain, pluck_pat=None, pluck_gain=0.0, bass=None, extra=None, bright=1.0, oct_=12):
        a, b = SC[sc]["a"], SC[sc]["b"]
        t = a; k = 0
        while t < b - 0.2:
            ch = CH[prog][k % 4]; d = min(chord_s, b - t) + 0.1
            add(M, pad(ch[1:], d, bright), t, 0.0, pad_gain)
            if bass is not None:
                add(M, lp(pad([ch[0]], d, 0.6, att=0.8), 220), t, 0.0, bass)
            beat = 60.0 / bpm
            if pluck_pat is not None:
                steps = int(d / (beat / 2))
                for s in range(steps):
                    pat = pluck_pat[s % len(pluck_pat)]
                    if pat is None: continue
                    m = ch[1:][pat % 3] + (oct_ if pat >= 3 else 0)
                    add(M, pluck(m, 1.4, bright), t + s * beat / 2, rng.uniform(-0.5, 0.5), pluck_gain * rng.uniform(0.7, 1.0))
            if extra: extra(t, d, ch, k, beat)
            t += chord_s; k += 1
    # s1 warm waking
    section("s1", "warm", 66, 6.0, 0.55, pluck_pat=[0, None, 1, None, 2, None, 4, None], pluck_gain=0.30, bass=0.5)
    # title: riser + hit + signature (placed below)
    # s2 café — light, rhythmic
    section("s2", "cafe", 104, 4.6, 0.38, pluck_pat=[0, 2, 1, 2, 0, 3, 1, 2], pluck_gain=0.27, bass=0.45, bright=1.3)
    # s3 tension grows
    def ticks(t, d, ch, k, beat):
        for s in range(int(d / (beat / 2))):
            add(M, tick(2200 + 300 * (s % 3)), t + s * beat / 2, rng.uniform(-0.6, 0.6), 0.28 + 0.1 * min(1, (t - SC["s3"]["a"]) / 25))
    section("s3", "tense", 96, 6.2, 0.5, pluck_pat=[None, 1, None, None, 2, None, None, None], pluck_gain=0.18, bass=0.7, extra=ticks, bright=0.7)
    # s4 darker pulse
    def pulses(t, d, ch, k, beat):
        for s in range(int(d / beat)):
            add(M, thump(52 + 4 * (k % 4), 0.55), t + s * beat, 0.0, 0.5)
    section("s4", "dark", 92, 6.0, 0.48, pluck_pat=[None, None, 2, None, None, 1, None, None], pluck_gain=0.16, bass=0.6, extra=pulses, bright=0.7)
    # s5 awe — wide slow pads + deep swells
    def swell(t, d, ch, k, beat):
        add(M, lp(riser(d, rng), 2600), t, 0.0, 0.5 if k % 2 == 0 else 0.3)
        add(M, thump(40, 1.4), t + d * 0.0, 0.0, 0.7)
    section("s5", "awe", 60, 6.0, 0.62, pluck_pat=[None, None, None, None, 5, None, None, None], pluck_gain=0.2, bass=0.75, extra=swell, bright=1.6)
    # s6 urgency
    def drive(t, d, ch, k, beat):
        b = ch[0] + 12
        for s in range(int(d / (beat / 2))):
            add(M, lp(pluck(b if s % 4 != 3 else b + 7, 0.25, 0.6), 700), t + s * beat / 2, 0.0, 0.55)
            if s % 4 == 2: add(M, noise_hit(0.18, 2200, 9000, 22, rng), t + s * beat / 2, rng.uniform(-0.3, 0.3), 0.32)
    section("s6", "urgent", 126, 4.8, 0.45, pluck_pat=[0, 1, 2, 1, 0, 1, 2, 4], pluck_gain=0.2, bass=0.0, extra=drive, bright=1.5)
    # s7 reflective
    section("s7", "reflect", 72, 6.6, 0.45, pluck_pat=[0, 1, 2, 4, 2, 1, 0, None], pluck_gain=0.34, bass=0.5, bright=0.9)
    # s8 hope — bells
    def bells(t, d, ch, k, beat):
        for j, m in enumerate([ch[3] + 12, ch[2] + 12, ch[3] + 19]):
            add(M, bell(m, 3.2), t + 1.0 + j * 1.3, 0.4 * (-1) ** j, 0.55)
    section("s8", "hope", 80, 6.0, 0.6, pluck_pat=[0, 1, 2, 1, 4, 2, 1, 0], pluck_gain=0.32, bass=0.55, extra=bells, bright=1.4)
    # s9 night — sparse, resolving
    section("s9", "night", 58, 7.6, 0.5, pluck_pat=[2, None, None, None, 4, None, None, None], pluck_gain=0.25, bass=0.5, bright=0.8)
    # ---- sound signature: three rising bells (A4 → E5 → A5) ; used at title mark and the outro
    def signature(t0, g=1.0):
        for j, m in enumerate([69, 76, 81]): add(M, bell(m, 3.6), t0 + j * 0.34, 0.0, 0.85 * g)
    # title card: riser into a low hit + signature on the logo draw
    add(M, riser(1.8, rng), TITLE["a"] - 0.3, 0.0, 0.8)
    signature(TITLE["a"] + 0.25)
    add(M, thump(46, 1.6), TITLE["a"] + 1.35, 0.0, 1.0)
    add(M, noise_hit(1.4, 200, 4000, 3.5, rng), TITLE["a"] + 1.35, 0.0, 0.45)
    add(M, pad([45, 52, 57, 64], 2.8, 1.4), TITLE["a"] + 0.2, 0.0, 0.5)
    # outro: final sustained chord + signature
    add(M, pad([45, 52, 57, 64, 69], 4.2, 1.0, att=0.8, rel=2.0), OUTRO["a"] - 1.2, 0.0, 0.5)
    signature(OUTRO["a"] + 0.7, 1.1)
    # per-scene gain contours so the arc reads: calm -> tension -> urgency -> reflective -> closing
    G = np.ones(N, np.float32)
    for sc, g in [("s1", 0.8), ("s2", 0.9), ("s3", 0.95), ("s4", 1.0), ("s5", 1.05), ("s6", 1.1), ("s7", 0.9), ("s8", 0.95), ("s9", 0.8)]:
        a, b = SC[sc]["a"], SC[sc]["b"]
        i0, i1 = int(a * SR), int(b * SR); tt = np.arange(i1 - i0) / SR; L = (i1 - i0) / SR
        G[i0:i1] = g * np.clip(np.minimum(tt / 0.6, (L - tt) / 0.6), 0.4, 1).astype(np.float32)
    M *= G
    M = reverb(M, 0.30)
    M = np.tanh(M * 0.9) / np.tanh(0.9)
    wavfile.write(STEMS / "music.wav", SR, (np.clip(M.T, -1, 1) * 32767).astype(np.int16))
    print("music.wav", M.shape)

# ------------------------------------------------------------------ SFX
def pinknoise(n, rng):
    w = rng.standard_normal(n).astype(np.float32)
    return lp(w, 1500, 1) * 0.8 + lp(w, 200, 1) * 0.6
def am_noise(n, rng, lo, hi, rate, depth=0.6):
    t = np.arange(n) / SR
    return bp(rng.standard_normal(n).astype(np.float32), lo, hi) * (1 - depth + depth * (0.5 + 0.5 * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6)))).astype(np.float32)
def chirp(rng, f0, dur=0.12):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (1 + 0.5 * np.sin(2 * np.pi * rng.uniform(18, 30) * t)) + 600 * t / dur
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.hanning(n) * 0.14).astype(np.float32)
def beep(f, dur, g=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) * np.clip(t / 0.004, 0, 1) * np.clip((dur - t) / 0.01, 0, 1) * g).astype(np.float32)
def clink(rng, g=0.4):
    n = int(0.35 * SR); t = np.arange(n) / SR; f = rng.uniform(3200, 5200)
    return ((np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t * 20) * g).astype(np.float32)
def whoosh(dur, rng, lo=300, hi=3500):
    n = int(dur * SR); t = np.arange(n) / SR
    return (bp(rng.standard_normal(n).astype(np.float32), lo, hi) * np.sin(np.pi * t / dur) ** 2 * 0.5).astype(np.float32)

def build_sfx():
    rng = np.random.default_rng(23)
    S = np.zeros((2, N), np.float32)
    def bed(sc, gen, g, fi=1.2, fo=1.2):
        a, b = SC[sc]["a"], SC[sc]["b"]; n = int((b - a) * SR)
        x = gen(n) * window(a, b, fi, fo)
        add(S, x, a, 0.0, g)
    def stereo_bed(sc, gen, g, fi=1.2, fo=1.2):
        a, b = SC[sc]["a"], SC[sc]["b"]; n = int((b - a) * SR); w = window(a, b, fi, fo)
        add(S, gen(n) * w, a, -0.7, g); add(S, gen(n) * w, a, 0.7, g)
    def at(sc, word, nth=0, off=0.0): return cue(sc, word, nth, None)
    # --- s1 bedroom morning: room tone + birds + router blinking tone; phone buzz; light click
    stereo_bed("s1", lambda n: pinknoise(n, rng) * 0.25, 0.5)
    a1 = SC["s1"]["a"]
    for _ in range(26):
        t0 = rng.uniform(1.5, 25.5); add(S, chirp(rng, rng.uniform(2800, 4200)), t0, rng.uniform(-1, 1), 0.7)
    t = at("s1", "phone")
    if t: [add(S, beep(180, 0.12, 0.35), t - 1.3 + k * 0.22, 0.0) for k in range(3)]   # vibration buzz
    t = at("s1", "lights")
    if t: add(S, tick(900, 0.05) * 3, t + 0.2, 0.3, 0.8)
    t = at("s1", "wifi")
    if t: add(S, beep(1200, 0.05, 0.2), t + 0.1, -0.4); add(S, beep(700, 0.2, 0.18), t + 0.25, -0.4)
    # --- s2 café: murmur + espresso machine + clinks + card-reader error
    stereo_bed("s2", lambda n: am_noise(n, rng, 250, 2200, 4.3, 0.55) * 0.55 + am_noise(n, rng, 500, 3000, 2.7, 0.5) * 0.35, 0.55)
    for _ in range(14): add(S, clink(rng), rng.uniform(SC["s2"]["a"] + 1, SC["s2"]["b"] - 1), rng.uniform(-0.8, 0.8), 0.8)
    t = at("s2", "coffee")
    if t: add(S, hp(rng.standard_normal(int(1.8 * SR)).astype(np.float32), 2500) * np.hanning(int(1.8 * SR)).astype(np.float32) * 0.25, t, 0.5)
    t = at("s2", "complicated")
    if t:
        for k, f in enumerate([880, 880, 440]): add(S, beep(f, 0.18 if k < 2 else 0.5, 0.3), t + 0.5 + k * 0.3, 0.2)   # declined
    t = at("s2", "cash")
    if t: [add(S, clink(rng, 0.5), t + 0.1 + k * 0.11, 0.1) for k in range(4)]
    # --- s3 city: traffic bed, passing cars, crowd murmur
    stereo_bed("s3", lambda n: lp(pinknoise(n, rng), 600) * 0.7 + am_noise(n, rng, 300, 1800, 3.1, 0.6) * 0.18, 0.55)
    for _ in range(9): add(S, whoosh(rng.uniform(1.4, 2.4), rng, 180, 1400), rng.uniform(SC["s3"]["a"] + 1, SC["s3"]["b"] - 2), rng.uniform(-1, 1), 0.6)
    # --- s4 supermarket: fridge hum + muzak-less hall + scanner beeps + trolley
    t = np.arange(int(2 * SR)) / SR
    stereo_bed("s4", lambda n: (np.sin(2 * np.pi * 100 * np.arange(n) / SR) * 0.06 + np.sin(2 * np.pi * 200 * np.arange(n) / SR) * 0.03).astype(np.float32) + am_noise(n, rng, 400, 2500, 2.2, 0.4) * 0.22, 0.6)
    for _ in range(18): add(S, beep(2300, 0.09, 0.25), rng.uniform(SC["s4"]["a"] + 1, SC["s4"]["b"] - 1), rng.uniform(-0.8, 0.8), 0.7)
    # --- s5 network: deep ocean rumble -> data center fans
    a, b = SC["s5"]["a"], SC["s5"]["b"]
    cut = at("s5", "Without") or (a + 14)
    w = window(a, b, 1.5, 1.5); n = int((b - a) * SR); tt = np.arange(n) / SR
    deep = lp(pinknoise(n, rng), 160, 2) * 0.9
    fans = bp(rng.standard_normal(n).astype(np.float32), 700, 3200) * 0.22 + (np.sin(2 * np.pi * 118 * tt) * 0.06 + np.sin(2 * np.pi * 236 * tt) * 0.03).astype(np.float32)
    mixk = np.clip((tt - (a + 6)) / 2.0, 0, 1).astype(np.float32)
    add(S, (deep * (1 - 0.6 * mixk) + fans * mixk) * w, a, 0.0, 0.7)
    # --- s6 services: radio static bursts, phone ring, monitor beep, paper
    stereo_bed("s6", lambda n: am_noise(n, rng, 300, 2000, 2.0, 0.4) * 0.2, 0.45)
    for k in range(int((SC["s6"]["b"] - SC["s6"]["a"]) / 1.1)): add(S, beep(1000, 0.07, 0.22), SC["s6"]["a"] + 3 + k * 1.1, -0.5, 0.5)   # monitor
    for _ in range(7):
        t0 = rng.uniform(SC["s6"]["a"] + 2, SC["s6"]["b"] - 3)
        add(S, bp(rng.standard_normal(int(0.5 * SR)).astype(np.float32), 1200, 5000) * np.hanning(int(0.5 * SR)).astype(np.float32) * 0.5, t0, rng.uniform(-1, 1), 0.7)   # radio crackle
    for k in range(2): [add(S, beep(f, 0.4, 0.2), SC["s6"]["a"] + 9 + k * 7.5 + j * 0.4, 0.6) for j, f in enumerate([1350, 1050])]
    # --- s7 adapted: birds + market murmur + radio tune
    stereo_bed("s7", lambda n: am_noise(n, rng, 300, 2200, 3.3, 0.5) * 0.4 + pinknoise(n, rng) * 0.1, 0.5)
    for _ in range(24): add(S, chirp(rng, rng.uniform(2500, 3800)), rng.uniform(SC["s7"]["a"] + 1, SC["s7"]["b"] - 1), rng.uniform(-1, 1), 0.6)
    # --- s8 sunset: wind + crickets near end
    stereo_bed("s8", lambda n: lp(pinknoise(n, rng), 900) * 0.4, 0.45)
    for _ in range(14): add(S, chirp(rng, rng.uniform(2800, 3600)), rng.uniform(SC["s8"]["a"] + 1, SC["s8"]["a"] + 12), rng.uniform(-1, 1), 0.5)
    a, b = SC["s8"]["a"], SC["s8"]["b"]; n = int((b - a) * SR); tt = np.arange(n) / SR
    cr = (np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 38 * tt) > 0.6) * np.clip((tt - 10) / 8, 0, 1) * 0.04).astype(np.float32)
    add(S, cr * window(a, b, 0.2, 1.2), a, 0.3, 1.0)
    # --- s9 night: crickets + distant city hum
    a, b = SC["s9"]["a"], SC["s9"]["b"]; n = int((b - a) * SR); tt = np.arange(n) / SR
    cr = (np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 36 * tt) > 0.6) * 0.045 + np.sin(2 * np.pi * 5100 * tt) * (np.sin(2 * np.pi * 31 * tt + 1) > 0.65) * 0.03).astype(np.float32)
    add(S, (cr + lp(pinknoise(n, rng), 300) * 0.35) * window(a, b, 1.5, 1.5), a, 0.0, 0.8)
    # --- scene hand-offs: soft whoosh at each cut between scenes, and the title-card hit sits in the score
    for sc in ["s3", "s4", "s5", "s6", "s7", "s8", "s9"]: add(S, whoosh(1.4, rng, 200, 2500), SC[sc]["a"] - 0.7, 0.0, 0.35)
    S = np.tanh(S * 0.95)
    wavfile.write(STEMS / "sfx.wav", SR, (np.clip(S.T, -1, 1) * 32767).astype(np.int16))
    print("sfx.wav", S.shape)

# ------------------------------------------------------------------ mix
def rdwav(p):
    sr, x = wavfile.read(p); assert sr == SR
    x = x.astype(np.float32) / (2 ** 31 if x.dtype == np.int32 else 32768.0)
    return x.T if x.ndim > 1 else np.stack([x, x])
def decode_vo():
    for sid in SC:
        src, dst = R / f"audio-src/vo/{sid}.mp3", R / f"audio-src/wav/{sid}.wav"
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime: continue
        subprocess.run(["npx", "remotion", "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(dst)], cwd=REPO, check=True)
def build_mix():
    decode_vo()
    vo = np.zeros(N, np.float32)
    for sid, s in SC.items():
        x = rdwav(R / f"audio-src/wav/{sid}.wav").mean(0); i = int(s["vo"] * SR); vo[i:i + len(x)] += x[:N - i]
    vo = hp(vo, 70)
    # gentle presence EQ + light compression (peak-based, deterministic)
    vo = (vo + 0.18 * bp(vo, 2500, 5500)).astype(np.float32)
    M, S = rdwav(STEMS / "music.wav")[:, :N], rdwav(STEMS / "sfx.wav")[:, :N]
    # duck: voice activity from the word timings (exact, not energy-guessing)
    act = np.zeros(N // 24 + 1, np.float32)
    for sid in SC:
        for w, a, b in WORDS[sid]:
            act[int((a - 0.05) * SR / 24):int((b + 0.35) * SR / 24) + 1] = 1
    a_a = np.exp(-1 / (0.12 * SR / 24)); a_r = np.exp(-1 / (0.9 * SR / 24)); d = np.empty_like(act); s = 0.0
    for i, v in enumerate(act):
        a = a_a if v > s else a_r; s = a * s + (1 - a) * v; d[i] = s
    duck = np.interp(np.arange(N), np.arange(len(d)) * 24, d).astype(np.float32)
    HI, LO = 0.62, 0.20
    m = M * (HI + (LO - HI) * duck); sfx = S * (1.0 - 0.35 * duck)
    mix = m + sfx * 0.9 + np.stack([vo, vo]) * 1.0
    t = np.arange(N) / SR
    mix *= (np.clip(t / 0.6, 0, 1) * np.clip((DUR - t) / 0.8, 0, 1)).astype(np.float32)
    mix = np.tanh(mix * 0.9) / np.tanh(0.9)
    out = STEMS / "premaster.wav"
    wavfile.write(out, SR, (np.clip(mix.T, -1, 1) * 32767).astype(np.int16))
    ff = ["npx", "remotion", "ffmpeg"]
    r = subprocess.run(ff + ["-hide_banner", "-nostats", "-i", str(out), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], cwd=REPO, capture_output=True, text=True)
    txt = r.stderr; j = json.loads(txt[txt.rindex("{"):txt.rindex("}") + 1])
    print("pass1", {k: j[k] for k in ("input_i", "input_tp", "input_lra")})
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
          f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true:print_format=json")
    dst = R / "public/audio/what-if-internet-disappeared_master.wav"; dst.parent.mkdir(parents=True, exist_ok=True)
    r = subprocess.run(ff + ["-y", "-hide_banner", "-nostats", "-i", str(out), "-af", af, "-ar", "48000", "-c:a", "pcm_s16le", str(dst)], cwd=REPO, capture_output=True, text=True)
    txt = r.stderr; j2 = json.loads(txt[txt.rindex("{"):txt.rindex("}") + 1])
    print("pass2", {k: j2[k] for k in ("output_i", "output_tp", "output_lra")})
    json.dump({"pass1": j, "pass2": j2}, open(R / "docs/loudness.json", "w"), indent=1)

if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("score", "all"): build_score()
    if what in ("sfx", "all"): build_sfx()
    if what in ("mix", "all"): build_mix()
