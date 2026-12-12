#!/usr/bin/env python3
"""Procedural score for "The Future Is Built, Not Predicted." 160 s, 96 BPM, D minor -> D major, 48 kHz stereo.
Reads src/timeline.json so every impact/hit lands on the visual event. Deterministic (seeded). No samples, no narration.
usage: score.py out.wav"""
import json, sys, wave, pathlib
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
ROOT = pathlib.Path(__file__).resolve().parent.parent
TL = json.load(open(ROOT / "src/timeline.json"))
DUR = TL["duration"]; BPM = TL["bpm"]; BEAT = 60 / BPM; BAR = BEAT * 4
IMP = TL["impacts"]; HIT = TL["hits"]
N = int(SR * DUR)
rng = np.random.default_rng(2026)
L = np.zeros(N); R = np.zeros(N)
REV = np.zeros(N); REVR = np.zeros(N)  # reverb send

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def env(n, a, d, s, r):
    e = np.ones(n); a_ = max(1, int(a * SR)); d_ = max(1, int(d * SR)); r_ = min(n, max(1, int(r * SR)))
    e[:a_] = np.linspace(0, 1, a_)[:n]
    if a_ + d_ < n: e[a_:a_ + d_] = np.linspace(1, s, d_)
    if a_ + d_ < n: e[a_ + d_:] = s
    e[-r_:] *= np.linspace(1, 0, r_)
    return e
def put(x, t, pan=0.0, send=0.0, g=1.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0: return
    j = min(N, i + len(x)); seg = x[:j - i] * g
    pl = np.sqrt(0.5 * (1 - pan)); pr = np.sqrt(0.5 * (1 + pan))
    L[i:j] += seg * pl; R[i:j] += seg * pr
    if send: REV[i:j] += seg * send * pl; REVR[i:j] += seg * send * pr

def tone(m, dur, kind="saw", det=0.0, harm=6):
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(m)
    if kind == "sine": return np.sin(2 * np.pi * f * t)
    if kind == "bell":
        return sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in [(1, 1, 1.2), (2.76, .5, 2.4), (5.4, .28, 4.0), (8.93, .12, 6)])
    y = 0
    for dd in ([-det, det] if det else [0]):
        ff = f * 2 ** (dd / 1200)
        for k in range(1, harm + 1):
            y = y + np.sin(2 * np.pi * ff * k * t + k) / k if kind == "saw" else y + (np.sin(2 * np.pi * ff * k * t) / k if k % 2 else 0)
    return y / (2 if det else 1)

# ------------------------------------------------------------------ chords (midi), 1 chord per 2 bars (5 s)
Dm = [50, 57, 62, 65]; Bb = [46, 58, 62, 65]; Gm = [43, 55, 58, 62]; A = [45, 57, 61, 64]; F = [41, 53, 57, 60]; C = [48, 55, 60, 64]
D = [50, 57, 62, 66]; G = [43, 55, 59, 62]; Dsus = [50, 57, 62, 64]
def chords_at(t):
    k = int(t // (BAR * 2))
    if t < 50: seq = [Dm, Bb, Gm, A]
    elif t < 80: seq = [Dm, Bb, Gm, A]
    elif t < 110: seq = [Dm, Bb, F, C]
    elif t < 140: seq = [Bb, F, Gm, A]
    else: seq = [Dm, Bb, Gm, A] if t < 150 else [D, G, A, D]
    return seq[k % 4]

# intensity 0..1 over time (piecewise-linear keyframes)
IK = [(0, .05), (6, .12), (20, .22), (24.4, .3), (25, .08), (30, .3), (42, .55), (44.5, .35), (49.3, .0), (50, .62),
      (64.9, .72), (65, .5), (70, .85), (73.5, 1.0), (78, .9), (79.9, .5), (80, .95), (99.9, 1.0), (100, 1.0), (108, .9),
      (110, .7), (121, .8), (122.5, .85), (129, .5), (130, .2), (133, .35), (139, .8), (139.9, .2), (140, .08),
      (150, .35), (152.4, .45), (152.5, 1.0), (156, .5), (160, .15)]
def inten(t): return float(np.interp(t, [a for a, _ in IK], [b for _, b in IK]))

# ------------------------------------------------------------------ pads, bass
for c0 in np.arange(0, DUR, BAR * 2):
    ch = chords_at(c0 + .01); it = inten(c0 + BAR)
    dur = BAR * 2 + 1.6
    if 49.2 < c0 < 50: continue
    for k, m in enumerate(ch):
        y = tone(m + 12, dur, "saw", det=9, harm=5)
        y = lp(y, 500 + 3000 * it, 2) * env(len(y), 1.4, .5, .8, 1.4)
        put(y, c0, pan=(k - 1.5) * .35, send=.5, g=.05 + .09 * it)
    sub = tone(ch[0] - 12 + 12, dur, "sine") * env(int(dur * SR), .3, .3, .9, 1.0)
    put(sub, c0, g=.09 + .12 * it)
# bass pulse (ch3+): 8th-note low saw
for t in np.arange(50, 160, BEAT / 2):
    it = inten(t)
    if (50 <= t < 64.9 or 70 <= t < 79.9 or 80 <= t < 110 or 110 <= t < 122.5 or 134 <= t < 139.8) and it > .5:
        if 65 <= t < 70: continue
        ch = chords_at(t); y = lp(tone(ch[0] - 12, BEAT * .45, "saw", harm=8), 260 + 500 * it) * env(int(BEAT * .45 * SR), .004, .1, .5, .12)
        put(y, t, g=.16 * it)

# ------------------------------------------------------------------ bells / arps
def arp(t0, t1, step, pat, kind, g, send, oct_=12, gate=lambda t: True):
    i = 0
    for t in np.arange(t0, t1, step):
        if not gate(t): i += 1; continue
        ch = chords_at(t); m = ch[pat[i % len(pat)] % 4] + oct_ + (12 if pat[i % len(pat)] >= 4 else 0)
        d = step * (3.5 if kind == "bell" else 1.6); n = int(d * SR)
        y = tone(m, d, kind, harm=7)
        y = y * (env(n, .003, d * .6, .1, d * .3) if kind != "bell" else 1) * env(n, .002, d, 1, d * .5)
        if kind == "saw": y = lp(y, 1200 + 5000 * inten(t))
        put(y, t, pan=np.sin(t * 1.7) * .5, send=send, g=g * (.4 + inten(t)))
        i += 1
# ch1: sparse bells; collapse shimmer
arp(2.5, 24.4, BEAT * 2, [0, 2, 1, 3, 5, 2], "bell", .035, .8, 12, lambda t: rng.random() < .45)
arp(25.0, 49.0, BEAT, [0, 1, 2, 3, 2, 1, 5, 2], "bell", .04, .7, 12, lambda t: t > 27.5 and not (43.6 <= t < 49.2) )
arp(44.0, 49.1, BEAT * 2, [4, 6, 5], "bell", .05, .9, 12)
arp(50, 64.9, BEAT / 2, [0, 2, 1, 3, 2, 1, 0, 3], "saw", .05, .25, 12, lambda t: not (57.5 <= t < 60.6 and rng.random() < .5))
arp(70, 79.9, BEAT / 2, [0, 1, 2, 3, 4, 3, 2, 1], "saw", .05, .25, 12)
arp(80, 110, BEAT / 2, [0, 2, 1, 3, 4, 3, 1, 2], "saw", .06, .3, 24)
arp(110, 139.8, BEAT, [0, 1, 2, 3, 2, 1], "bell", .045, .8, 24, lambda t: not (129.5 <= t < 134))
arp(140.5, 160, BEAT * 2, [0, 2, 1, 3], "bell", .05, .9, 12, lambda t: not (146 <= t < 152))
arp(152.5, 160, BEAT, [0, 1, 2, 3, 4, 3, 2, 1], "bell", .05, .9, 12)

# ------------------------------------------------------------------ drums
def kick():
    n = int(.5 * SR); t = np.arange(n) / SR; f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 1.0
def snare():
    n = int(.35 * SR); t = np.arange(n) / SR
    return (hp(rng.standard_normal(n), 1500) * np.exp(-t * 16) * .8 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 22) * .5)
def hat(o=False):
    n = int((.25 if o else .06) * SR); t = np.arange(n) / SR
    return hp(rng.standard_normal(n), 7000) * np.exp(-t * (14 if o else 70))
def clap_riser(n_s):
    n = int(n_s * SR); t = np.linspace(0, 1, n)
    return hp(rng.standard_normal(n), 800) * t ** 2.5 * np.sin(np.pi * t * .5 + 1.2)
K, S, Hh, Ho = kick(), snare(), hat(), hat(True)
def drums(t0, t1, fourfloor=True, hats=True, snr=True, g=1.0):
    for b in np.arange(t0, t1, BEAT):
        k = int(round((b - t0) / BEAT)) % 4
        if fourfloor or k in (0, 2): put(K, b, g=.8 * g)
        if snr and k in (1, 3): put(S, b, g=.55 * g, send=.25)
        if hats:
            put(Hh, b + BEAT / 2, g=.22 * g, pan=.3); 
            if k == 3: put(Ho, b + BEAT / 2, g=.15 * g, pan=-.3)
drums(35, 43.4, True, False, False, .6)                    # ch2 heartbeat builds
drums(52.5, 57.4, False, True, False, .7); drums(60.6, 64.4, True, True, True, .9)
drums(70.0, 78, True, True, True, 1.0)
drums(80.0, 99.4, True, True, True, 1.0); drums(100.0, 109.4, True, True, True, 1.05)
drums(110.0, 122.0, False, True, True, .8); drums(122.5, 129.3, False, True, True, .8)
drums(136.25, 139.4, True, False, True, .8)
# word hits (stabs + kick) and FAIL dropout/crash
for h in [65, 66.25, 67.5, 68.75, 70]:
    put(K, h, g=1.1); put(S, h, g=.7, send=.4)
    for m in chords_at(h)[:3]:
        y = lp(tone(m + 12, .5, "saw", det=8), 4000) * env(int(.5 * SR), .003, .2, .1, .25); put(y, h, send=.4, g=.1)
put(hp(rng.standard_normal(int(2.5 * SR)), 3000) * np.exp(-np.arange(int(2.5 * SR)) / SR * 1.8), 67.5, send=.5, g=.25)  # FAIL crash
for h in [130, 136.25]:
    y = lp(tone(chords_at(h)[1] + 12, 2, "sine"), 2000) * env(int(2 * SR), .005, .4, .3, 1.0); put(y, h, send=.7, g=.2)

# ------------------------------------------------------------------ risers & impacts
def impact(t, big=1.0, rev=.6):
    n = int(3.5 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(38 + 90 * np.exp(-tt * 9)) / SR) * np.exp(-tt * 1.3)
    noise = lp(rng.standard_normal(n), 6000, 1) * np.exp(-tt * 3.2)
    put(boom, t, g=.9 * big, send=.2); put(noise, t, g=.28 * big, send=rev)
RISE = {25: (21.6, 25), 50: (46.2, 50), 80: (74.5, 80), 100: (96.8, 100), 110: (106.5, 110), 122.5: (119, 122.5), 140: (136.8, 140), 152.5: (149.4, 152.5)}
for t in IMP:
    if t == 152.5: impact(t, 1.3, .9)
    elif t == 100: impact(t, 1.35, .8)
    elif t == 25 or t == 140: impact(t, .55, .9)
    else: impact(t, 1.0)
    a, b = RISE.get(t, (t - 3.5, t))
    n = int((b - a) * SR); r = clap_riser(b - a)
    r = r * (.28 if t in (25, 140) else .45); put(r, a, send=.4)
    # pitched sweep
    tt = np.arange(n) / SR; f = 180 * (2 ** (tt / (b - a) * 3.2))
    sw = np.sin(2 * np.pi * np.cumsum(f) / SR) * (tt / (b - a)) ** 2 * .1; put(sw, a, send=.3)
# reverse swell into the logo + chapter 6 text hit
put(lp(hp(rng.standard_normal(int(4 * SR)), 300), 9000) * np.linspace(0, 1, int(4 * SR)) ** 3, 148.5, send=.5, g=.1)
y = tone(50, 6, "sine") * env(int(6 * SR), 1.5, 1, .8, 3); put(y, 142.4, g=.12, send=.6)

# ------------------------------------------------------------------ resolution: D major, 152.5 onward
for k, m in enumerate([50, 62, 66, 69, 74, 78]):
    d = 12.0; n = int(d * SR)
    y = lp(tone(m, d, "saw", det=7, harm=6), 3500) * env(n, .06, 1.5, .7, 5)
    put(y, 152.5, pan=(k - 2.5) * .3, send=.8, g=.07)
sub = tone(38, 9, "sine") * env(int(9 * SR), .05, 1, .8, 4); put(sub, 152.5, g=.25)

# ------------------------------------------------------------------ reverb (synthetic IR) + master
n_ir = int(3.2 * SR); tt = np.arange(n_ir) / SR
irl = lp(rng.standard_normal(n_ir), 5500, 1) * np.exp(-tt * 1.7); irr = lp(rng.standard_normal(n_ir), 5500, 1) * np.exp(-tt * 1.7)
irl[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR)); irr[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))
wl = fftconvolve(REV, irl)[:N] * .045; wr = fftconvolve(REVR, irr)[:N] * .045
oL = L + wl; oR = R + wr
# gentle bus tilt + soft limiter
oL = np.tanh(oL * 1.15) / np.tanh(1.15); oR = np.tanh(oR * 1.15) / np.tanh(1.15)
fade = np.minimum(1, np.arange(N) / SR / 1.2) * np.minimum(1, np.maximum(0, (DUR - np.arange(N) / SR)) / 1.6)
oL *= fade; oR *= fade
pk = max(abs(oL).max(), abs(oR).max()); sc = 10 ** (-1.0 / 20) / pk; oL *= sc; oR *= sc
pcm = (np.stack([oL, oR], 1) * 32767).astype("<i2")
out = sys.argv[1]; pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
rms = [20 * np.log10(np.sqrt(np.mean(oL[int(s * SR):int((s + 1) * SR)] ** 2)) + 1e-9) for s in range(int(DUR))]
print(f"{out}: {N / SR:.2f}s peak -1 dBFS; RMS dB by 10s:", [round(float(np.mean(rms[i:i + 10])), 1) for i in range(0, int(DUR), 10)])
