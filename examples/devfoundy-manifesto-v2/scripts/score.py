#!/usr/bin/env python3
"""V2 trailer score + mix. 150 s, 120 BPM, D minor -> D major, 48 kHz stereo. Original and procedural (numpy/scipy);
no samples. Reads src/timeline.json (punches = visual impacts, vo = narration placements) and public/audio/vo/*.wav
(licensed ElevenLabs narration). Builds: percussion, rhythmic string ostinati, brass-like swells, sub impacts,
risers, whooshes, a resolved final chord, then mixes the narration with automatic sidechain ducking.
usage: score.py out.wav   (also writes <out>_music.wav and <out>_vo.wav stems next to it)"""
import json, sys, wave, pathlib
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
ROOT = pathlib.Path(__file__).resolve().parent.parent
TL = json.load(open(ROOT / "src/timeline.json"))
VOMAP = json.load(open(ROOT / "src/vo_map.json"))
DUR = TL["duration"]; BEAT = 60 / TL["bpm"]; BAR = BEAT * 4
PUN = TL["punches"]
N = int(SR * DUR)
rng = np.random.default_rng(5252)
MUS = np.zeros((2, N)); SFX = np.zeros((2, N)); RV = np.zeros((2, N))  # music bus, sfx bus, reverb send

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def sos(f, kind, o=2): return butter(o, f, kind, fs=SR, output="sos")
def lp(x, f, o=2): return sosfilt(sos(f, "low", o), x)
def hp(x, f, o=2): return sosfilt(sos(f, "high", o), x)
def bp(x, f0, f1, o=2): return sosfilt(butter(o, [f0, f1], "band", fs=SR, output="sos"), x)
def env(n, a, d, s, r):
    e = np.ones(n); a_ = max(1, int(a * SR)); d_ = max(1, int(d * SR)); r_ = min(n, max(1, int(r * SR)))
    e[:a_] = np.linspace(0, 1, a_)[:n]
    if a_ + d_ < n: e[a_:a_ + d_] = np.linspace(1, s, d_); e[a_ + d_:] = s
    e[-r_:] *= np.linspace(1, 0, r_)
    return e
def put(bus, x, t, pan=0.0, send=0.0, g=1.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x)); seg = x[:j - i] * g
    pl = np.sqrt(0.5 * (1 - pan)); pr = np.sqrt(0.5 * (1 + pan))
    bus[0, i:j] += seg * pl; bus[1, i:j] += seg * pr
    if send: RV[0, i:j] += seg * send * pl; RV[1, i:j] += seg * send * pr
def noise(n): return rng.standard_normal(n)
def saw(f, n, det=0.0, h=8, ph=0.0):
    t = np.arange(n) / SR; y = 0
    for dd in ([-det, 0, det] if det else [0]):
        ff = f * 2 ** (dd / 1200)
        for k in range(1, h + 1): y = y + np.sin(2 * np.pi * ff * k * t + ph * k) / k
    return y / (3 if det else 1)
def interp(keys, t): return float(np.interp(t, [a for a, _ in keys], [b for _, b in keys]))

# ---------------------------------------------------------------- harmony
Dm = [50, 57, 62, 65]; Bb = [46, 58, 62, 65]; Gm = [43, 55, 58, 62]; A = [45, 57, 61, 64]; F = [41, 53, 57, 60]; C = [48, 55, 60, 64]
D = [50, 57, 62, 66]; G = [43, 55, 59, 62]
def chord(t):
    k = int(t // (BAR * 2))
    if t < 59.5: s = [Dm, Bb, Gm, A]
    elif t < 77: s = [Dm, Bb, F, C]
    elif t < 100.5: s = [Bb, F, Gm, A]
    elif t < 125: s = [Dm, Bb, Gm, A]
    elif t < 142.5: s = [Dm]
    else: s = [D, G, A, D]
    return s[k % len(s)]
# intensity map (0 silent .. 1 full)
IK = [(0, .9), (4.5, 1), (5.0, .04), (10, .22), (15, .42), (15.6, .3), (24, .5), (33, .62), (35.2, .15), (36, .72), (44, .62), (48.5, .85), (59, .95),
      (59.6, .9), (72, 1), (77, .72), (86, .8), (96, .92), (100.5, 1), (124.9, 1), (125, 0), (126.3, .04), (133.5, .18), (136.4, .2), (136.5, 1), (142.5, 1), (143.2, .45), (150, .08)]
def I(t): return interp(IK, t)

# ---------------------------------------------------------------- instruments
def kick(g=1.0, t=0):
    n = int(.55 * SR); tt = np.arange(n) / SR; f = 42 + 130 * np.exp(-tt * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 6.5) + hp(noise(n), 2500) * np.exp(-tt * 90) * .25) * g
def taiko(g=1.0, f0=68):
    n = int(1.6 * SR); tt = np.arange(n) / SR; f = f0 * (1 + .6 * np.exp(-tt * 22))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 3.2)
    skin = bp(noise(n), 180, 1800) * np.exp(-tt * 20) * .5
    return (body + skin) * g
def snare(g=1.0):
    n = int(.4 * SR); tt = np.arange(n) / SR
    return (hp(noise(n), 1800) * np.exp(-tt * 15) * .8 + np.sin(2 * np.pi * 185 * tt) * np.exp(-tt * 24) * .55) * g
def hat(o=False):
    n = int((.3 if o else .07) * SR); tt = np.arange(n) / SR
    return hp(noise(n), 7500) * np.exp(-tt * (13 if o else 75))
def tick():
    n = int(.12 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 38) * .9 + hp(noise(n), 3000) * np.exp(-tt * 140) * .3
def impact(t, size):
    """size 0.5..2: sub boom + noise tail + metal + a 0.35 s reverse swell"""
    n = int((2.2 + 1.8 * size) * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(34 + 80 * np.exp(-tt * 8)) / SR) * np.exp(-tt * (1.5 / size ** .5))
    tail = lp(noise(n), 5500, 1) * np.exp(-tt * 2.6)
    metal = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in [(230, 3), (371, 4), (594, 5.5), (947, 7)]) * .1
    put(SFX, boom, t, g=.42 * size); put(SFX, tail, t, g=.3 * size, send=.5); put(SFX, metal, t, g=.5 * size, send=.4)
    m = int(.35 * SR); sw = hp(noise(m), 1200) * np.linspace(0, 1, m) ** 2.5
    put(SFX, sw, t - .35, g=.22 * size, send=.2)
def whoosh(t_end, d, g=.25):
    n = int(d * SR); x = noise(n); out = np.zeros(n); k = 8
    for i in range(k):
        a, b = int(i * n / k), int((i + 1) * n / k)
        f = 300 * (2 ** (5 * (i + .5) / k))
        out[a:b] = bp(x[a:b], f * .7, min(f * 1.5, 20000), 1) * 1.0
    out *= np.linspace(0, 1, n) ** 1.5 * np.linspace(1, 0.1, n) ** .2
    put(SFX, out, t_end - d, g=g, send=.2)
def riser(t0, t1, g=.3, pitched=True):
    n = int((t1 - t0) * SR); tt = np.arange(n) / SR; u = tt / (t1 - t0)
    ns = hp(noise(n), 700) * u ** 2.6
    if pitched:
        f = 110 * 2 ** (3.6 * u); ns = ns * .8 + np.sin(2 * np.pi * np.cumsum(f) / SR) * u ** 3 * .25
    put(SFX, ns, t0, g=g, send=.3)
def brass(t, dur, notes, g=.1, swell=.5, bright=3200):
    n = int(dur * SR)
    for k, m in enumerate(notes):
        y = saw(hz(m), n, det=14, h=9, ph=k)
        sweep = np.linspace(350, bright, n)
        # time-varying lowpass: blend 6 fixed lowpassed copies
        out = np.zeros(n); edges = np.linspace(0, n, 7).astype(int)
        for a, b in zip(edges[:-1], edges[1:]):
            out[a:b] = lp(y, float(sweep[(a + b) // 2]), 2)[a:b]
        out *= env(n, swell * dur, .1 * dur, .85, .22 * dur)
        put(MUS, out, t, pan=(k - len(notes) / 2) * .25, send=.45, g=g)
def strings(t, step, notes_pat, ch, g=.06, bright=1500, oct_=12):
    n = int(step * 1.05 * SR)
    m = ch[notes_pat % 4] + oct_ + (12 if notes_pat >= 4 else 0)
    y = saw(hz(m), n, det=9, h=7) * env(n, .004, step * .5, .25, step * .35)
    put(MUS, lp(y, bright + 4500 * I(t), 2), t, pan=np.sin(t * 2.3) * .45, send=.18, g=g * (.35 + .9 * I(t)))
def pad(t, dur, ch, g=.06, oct_=12, bright=900):
    n = int(dur * SR)
    for k, m in enumerate(ch):
        y = saw(hz(m + oct_), n, det=10, h=5, ph=k * .7)
        put(MUS, lp(y, bright, 2) * env(n, 1.5, .6, .8, 1.8), t, pan=(k - 1.5) * .35, send=.55, g=g)
    sub = np.sin(2 * np.pi * hz(ch[0] - 12) * np.arange(n) / SR) * env(n, .4, .4, .9, 1.2)
    put(MUS, sub, t, g=g * .8)
def bell(t, m, g=.05, dur=3.5):
    n = int(dur * SR); tt = np.arange(n) / SR; f = hz(m)
    y = sum(np.sin(2 * np.pi * f * r * tt) * a * np.exp(-tt * d) for r, a, d in [(1, 1, 1.1), (2.76, .5, 2.2), (5.4, .26, 3.6), (8.9, .1, 6)])
    put(MUS, y, t, pan=np.sin(t * 1.3) * .5, send=.85, g=g)

# ---------------------------------------------------------------- arrangement
beats = lambda a, b, s=BEAT: np.arange(a, b, s)
# 0 · cold open: every cut is a hit, whoosh before it
for tc, amp in PUN:
    if tc < 4.6: tt = tc
for tc, amp in PUN:
    if tc < 4.6:
        put(MUS, taiko(.9 * min(amp, 1.2)), tc, send=.2); put(MUS, kick(.8 * amp), tc)
        if tc > .4: whoosh(tc, .45, .3)
impact(.3, 1.5)
put(SFX, lp(noise(int(4.4 * SR)), 5000, 1) * np.linspace(0, 1, int(4.4 * SR)) ** 3 * .3, 0.1, send=.3)  # rising air under the cut sequence
for t in beats(2.0, 4.5, BEAT / 2): put(MUS, hat() * .5, t, g=.25 * (t / 4.5))
# 4.5–5.2: silence (+ sub swell into the narration)
put(MUS, np.sin(2 * np.pi * hz(26) * np.arange(int(2 * SR)) / SR) * env(int(2 * SR), 1.2, .2, .5, .8), 4.6, g=.1)

# 1 · uncertainty 5.2–15.5: drone, lone bells, rhythmic strings entering, heartbeat toms
pad(5.2, 10.5, Dm, g=.05, oct_=0, bright=500)
for t, m in zip([6.0, 8.0, 10.0, 11.5, 12.8, 13.6, 14.2], [74, 69, 77, 72, 81, 76, 84]): bell(t, m, .045)
for t in beats(9.0, 15.4): put(MUS, taiko(.55, 58), t, send=.5) if int((t - 9) / BEAT) % 2 == 0 else None
for i, t in enumerate(beats(11.0, 15.4, BEAT / 4)): strings(t, BEAT / 4, [0, 2, 1, 3][i % 4], Dm, g=.05 + .05 * (t - 11) / 4.4, bright=900)
riser(12.0, 15.5, .3); whoosh(15.5, .5)
impact(15.5, 1.1)
# 2 · curiosity 15.5–36: growing ostinato, bells, kick from 24, strip back for What-if, silence 35.2–36
for c0 in np.arange(15.5, 35.0, BAR * 2): pad(c0, BAR * 2 + 1, chord(c0 + .01), g=.04 + .03 * I(c0), oct_=12, bright=900 + 1800 * I(c0))
for i, t in enumerate(beats(16.0, 30.0, BEAT / 4)):
    ch = chord(t + .01); strings(t, BEAT / 4, [0, 1, 2, 1, 3, 2, 4, 2][i % 8], ch, g=.045 + .05 * (t - 16) / 14, bright=1100)
for t in beats(24.0, 34.0):
    put(MUS, kick(.75), t)
    put(MUS, hat() * .5, t + BEAT / 2, g=.2)
for t, m in zip(np.arange(17.0, 34.0, 1.5), [81, 74, 77, 79, 72, 76, 83, 79, 74, 81, 77, 84]): bell(t, m, .035)
riser(31.5, 35.1, .3, False)
for t in [30.0, 31.5, 33.0]: put(MUS, taiko(.8, 64), t, send=.4)
# 36 · process: driving, locked to the narration beats
impact(36.0, 1.6)
# 3 · process 36–59.5
for c0 in np.arange(36.0, 59.5, BAR * 2): pad(c0, BAR * 2 + 1, chord(c0 + .01), g=.05, oct_=12, bright=1400)
def groove(a, b, g=1.0, kicks=True, snr=True):
    for t in beats(a, b):
        k = int(round((t - a) / BEAT)) % 4
        if kicks and k in (0, 2): put(MUS, kick(.85 * g), t)
        if snr and k in (1, 3): put(MUS, snare(.6 * g), t, send=.25)
        put(MUS, hat() * .5, t + BEAT / 2, g=.22 * g)
        put(MUS, hat() * .35, t + BEAT / 4, g=.12 * g); put(MUS, hat() * .35, t + .75 * BEAT, g=.12 * g)
groove(36.5, 40.4, .85); groove(41.6, 44.0, .8); groove(44.0, 48.0, .55, True, False)
for i, t in enumerate(beats(36.5, 44.0, BEAT / 4)):
    ch = chord(t + .01); strings(t, BEAT / 4, [0, 2, 1, 3, 2, 1, 4, 3][i % 8], ch, g=.1, bright=2600)
    if i % 2 == 0: put(MUS, lp(saw(hz(ch[0] - 12), int(BEAT / 2 * SR), h=8), 380) * env(int(BEAT / 2 * SR), .004, .1, .5, .12), t, g=.16)
for t in beats(36.5, 48.0, BEAT / 2): put(MUS, lp(saw(hz(chord(t + .01)[0] - 12), int(BEAT * .45 * SR), h=8), 320) * env(int(BEAT * .45 * SR), .004, .1, .5, .12), t, g=.13)
# FAIL 40.9: dropout then the hit; LEARN 42.5; TRY 46
brass(40.95, 2.0, Dm[:3], g=.07, swell=.15, bright=2400)
impact(40.8, 1.2); put(MUS, taiko(1.1, 55), 40.8)
put(MUS, taiko(.9, 60), 42.5); put(MUS, taiko(1.0, 62), 46.05)
riser(44.0, 48.5, .26)
# 48.5–59.5 word hits: QUESTION / EXPERIMENT / CREATE and the build to the climax
for tt, amp in [(48.5, 1.0), (50.3, .9), (51.9, 1.3)]:
    impact(tt, amp); put(MUS, taiko(1.2, 60), tt); brass(tt, 1.6, chord(tt)[:3], g=.09, swell=.1, bright=3000)
groove(52.0, 59.4, 1.05)
for i, t in enumerate(beats(48.5, 59.5, BEAT / 4)):
    ch = chord(t + .01); strings(t, BEAT / 4, [0, 1, 2, 3, 4, 3, 2, 1][i % 8], ch, g=.1 + .05 * (t - 48) / 11, bright=3200)
for t in beats(56.0, 59.5, BEAT / 2): put(MUS, snare(.45 + .35 * (t - 56) / 3.5), t, send=.3)      # snare roll accelerating
for t in beats(58.0, 59.5, BEAT / 4): put(MUS, snare(.5 + .3 * (t - 58) / 1.5), t, send=.3)
riser(55.0, 59.5, .38); whoosh(59.5, .6)
# 4 · creation 59.5–77: full orchestral-electronic; climax at 72
impact(59.5, 1.7)
for c0 in np.arange(59.5, 77.0, BAR * 2):
    ch = chord(c0 + .01); pad(c0, BAR * 2 + 1, ch, g=.07, oct_=12, bright=2200); brass(c0, BAR * 2 + .5, ch[:3], g=.1, swell=.5, bright=3400)
groove(60.0, 71.6, 1.1)
for i, t in enumerate(beats(59.5, 71.8, BEAT / 4)):
    strings(t, BEAT / 4, [0, 2, 1, 3, 4, 3, 1, 2][i % 8], chord(t + .01), g=.13, bright=3800)
for t in beats(59.5, 72.0, BEAT / 2): put(MUS, lp(saw(hz(chord(t + .01)[0] - 12), int(BEAT * .45 * SR), h=8), 420) * env(int(BEAT * .45 * SR), .004, .1, .5, .12), t, g=.17)
for t in [63.0, 65.8, 68.6]: put(MUS, taiko(1.0, 60), t)
riser(68.0, 72.0, .35)
impact(72.0, 2.0); put(MUS, taiko(1.4, 50), 72.0); put(MUS, kick(1.2), 72.0)
brass(72.0, 4.5, Dm + [74], g=.16, swell=.05, bright=4200)
groove(72.5, 76.5, .9, True, True)
for t in [72.0, 72.5, 73.0, 73.5]: put(MUS, taiko(.9, 55), t)
# 5 · beyond 77–100.5: half-time epic, choir-ish pads, building speed
impact(77.0, 1.2)
for c0 in np.arange(77.0, 100.5, BAR * 2):
    ch = chord(c0 + .01); pad(c0, BAR * 2 + 1.2, ch, g=.075, oct_=12, bright=2000 + 1000 * I(c0)); brass(c0, BAR * 2, ch[:3], g=.07, swell=.6, bright=2600)
for t in beats(77.0, 100.4, BEAT * 2): put(MUS, kick(.8), t); put(MUS, taiko(.7, 56), t + BEAT)
for t in beats(77.5, 100.4, BEAT * 2): put(MUS, snare(.55), t + BEAT, send=.35)
for t in beats(77.0, 100.4, BEAT / 2): put(MUS, hat() * .5, t, g=.2 + .12 * (t - 77) / 23)
for i, t in enumerate(beats(79.0, 100.4, BEAT / 4 if True else BEAT / 2)):
    sp = BEAT / 4 if t > 90 else BEAT / 2
    if t > 90 or int(round((t - 79) / (BEAT / 4))) % 2 == 0: strings(t, sp, [0, 1, 2, 3, 2, 1, 4, 2][i % 8], chord(t + .01), g=.08 + .08 * (t - 79) / 21, bright=3400)
for tt, amp in [(85.3, 1.2), (93.0, 1.0)]: impact(tt, amp); put(MUS, taiko(1.1, 55), tt)
riser(96.0, 100.5, .35); put(MUS, taiko(1.0, 52), 98.5); put(MUS, taiko(1.1, 52), 99.5); whoosh(100.5, .6)
# 6 · crescendo montage 100.5–125: every cut a hit, 16ths, accelerating snare roll, brass stabs
impact(100.5, 1.1)
for c0 in np.arange(100.5, 125.0, BAR * 2):
    ch = chord(c0 + .01); pad(c0, BAR * 2 + .6, ch, g=.08, oct_=12, bright=3000); brass(c0, BAR * 2, ch[:3], g=.13, swell=.25, bright=4200)
groove(100.5, 125.0, 1.2)
for i, t in enumerate(beats(100.5, 125.0, BEAT / 4)):
    strings(t, BEAT / 4, [0, 1, 2, 3, 4, 3, 2, 1][i % 8], chord(t + .01), g=.15, bright=4200)
for i, t in enumerate(beats(100.5, 125.0, BEAT / 2)): put(MUS, lp(saw(hz(chord(t + .01)[0] - 12), int(BEAT * .45 * SR), h=8), 480) * env(int(BEAT * .45 * SR), .004, .1, .5, .12), t, g=.18)
for tc, amp in PUN:
    if 100.5 < tc < 125.0:
        put(MUS, taiko(.8 * min(amp, 1.0), 58 + (tc - 100) * .4), tc, send=.2)
        if (tc * 4) % 1 == 0: whoosh(tc, .22, .2)
for tt in (108.0, 116.0): impact(tt, .9)
t0 = 118.0
for t in np.arange(t0, 125.0, 0.5): put(MUS, snare(.4 + .5 * (t - t0) / 7), t, send=.3)
for t in np.arange(122.0, 125.0, 0.125): put(MUS, snare(.4 + .5 * (t - 122) / 3), t, send=.3)
riser(112.0, 125.0, .4)
impact(125.0, 2.0); put(MUS, taiko(1.4, 48), 125.0); put(MUS, kick(1.3), 125.0)
# --- hard stop: nothing after 125.4 except the reverb tail (applied in the master step) ---
STOP = int(125.35 * SR)
MUS[:, STOP:int(126.3 * SR)] *= np.linspace(1, 0, int(126.3 * SR) - STOP) ** 2
SFX[:, int(125.9 * SR):int(126.3 * SR)] *= 0
# 7 · restraint 126.3–136.5: drone, a heartbeat, brushed air; build only in the last bars
n = int(11 * SR); dr = np.sin(2 * np.pi * hz(26) * np.arange(n) / SR) * env(n, 2.5, .5, .8, 2.0)
put(MUS, dr, 126.5, g=.08)
pad(127.0, 9.5, Dm, g=.035, oct_=0, bright=420)
for t in [128.0, 128.5, 130.0, 130.5, 132.0, 132.5, 134.0, 134.5]: put(MUS, kick(.35), t)
for t, m in zip([127.5, 131.0, 134.5], [62, 57, 65]): bell(t, m, .05, 4.5)
n = int(2.6 * SR); put(SFX, lp(hp(noise(n), 400), 8000, 1) * np.linspace(0, 1, n) ** 3 * .55, 133.9, g=.35, send=.6)   # reverse swell into the hit
riser(133.9, 136.5, .3, False)
# the 'build' hit and the text reveal
impact(136.5, 2.0); put(MUS, taiko(1.4, 46), 136.5); put(MUS, kick(1.2), 136.5)
brass(136.5, 5.2, Dm + [74], g=.17, swell=.04, bright=4800)
for t in [136.5, 137.0, 137.5, 138.0, 138.5, 139.0, 139.5, 140.0, 140.5, 141.0, 141.5, 142.0]: put(MUS, taiko(.85, 52), t, send=.4)
for i, t in enumerate(beats(136.5, 142.4, BEAT / 4)): strings(t, BEAT / 4, [0, 1, 2, 3, 4, 3, 2, 1][i % 8], Dm, g=.12 + .06 * (t - 136.5) / 6, bright=4000)
for t in np.arange(140.0, 142.4, 0.125): put(MUS, snare(.4 + .5 * (t - 140) / 2.4), t, send=.3)
riser(138.5, 142.5, .4)
# logo impact + resolution: D major swell, bell motif, long tail
impact(142.5, 2.0); put(MUS, taiko(1.5, 44), 142.5); put(MUS, kick(1.3), 142.5)
for k, m in enumerate([38, 50, 62, 66, 69, 74, 78, 81]):
    n = int(7.4 * SR); y = lp(saw(hz(m), n, det=8, h=6, ph=k), 2800, 2) * env(n, .06, 1.2, .72, 5.0)
    put(MUS, y, 142.5, pan=(k - 3.5) * .18, send=.7, g=.075)
brass(142.5, 4.6, [50, 57, 62, 66], g=.14, swell=.08, bright=3600)
for t, m in zip([143.5, 144.0, 144.5, 145.0, 146.0, 147.0], [86, 81, 78, 74, 81, 78]): bell(t, m, .075, 5.0)
for t in [143.0, 145.0, 147.0]: put(MUS, taiko(.7, 50), t, send=.5)

# ---------------------------------------------------------------- narration
vo = np.zeros(N)
for name, st in TL["vo"]:
    w = wave.open(str(ROOT / f"public/audio/vo/{name}.wav")); a = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64) / 32768
    a = a / (np.abs(a).max() or 1) * .8
    a = hp(a, 130, 2)
    a = a - .25 * bp(a, 180, 420, 1) + .45 * bp(a, 2500, 6000, 1)      # thin the boom, add clarity/presence
    a = np.tanh(a * 1.5) / np.tanh(1.5) * .9                            # gentle bus compression
    i = int(st * SR); j = min(N, i + len(a)); vo[i:j] += a[:j - i]
# reverb for the voice only: a short plate + sparse long tail on the final lines
n_ir = int(2.4 * SR); tt = np.arange(n_ir) / SR
irv = lp(noise(n_ir), 4500, 1) * np.exp(-tt * 2.4); irv[:int(.015 * SR)] *= np.linspace(0, 1, int(.015 * SR))
voWet = fftconvolve(vo, irv)[:N] * .006
vo_st = np.stack([vo * .98 + voWet, vo * .98 + np.roll(voWet, 37)])

# ---------------------------------------------------------------- master: reverb, ducking, limiter
n_ir = int(3.6 * SR); tt = np.arange(n_ir) / SR
irl = lp(noise(n_ir), 5200, 1) * np.exp(-tt * 3.4); irr = lp(noise(n_ir), 5200, 1) * np.exp(-tt * 3.4)
irl[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR)); irr[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))
wet = np.stack([fftconvolve(RV[0], irl)[:N], fftconvolve(RV[1], irr)[:N]]) * .016
# sidechain: voice envelope (10 ms RMS) -> attack 30 ms / release 380 ms smoothing
hop = int(.01 * SR); e = np.sqrt(np.convolve(vo ** 2, np.ones(hop) / hop, "same"))
act = np.clip((e - .012) / .05, 0, 1)
a_c, r_c = np.exp(-1 / (.03 * SR)), np.exp(-1 / (.38 * SR)); g = np.zeros(N); s = 0.0
for i in range(N):
    x = act[i]; s = x + (s - x) * (a_c if x > s else r_c); g[i] = s
duck_m = 1 - .72 * g; duck_s = 1 - .30 * g                           # music -8.4 dB under speech, effects -3 dB
MUS = np.stack([hp(MUS[0], 38, 2), hp(MUS[1], 38, 2)]); MUS -= .18 * np.stack([bp(MUS[0], 150, 380, 1), bp(MUS[1], 150, 380, 1)])
music = (MUS + wet) * duck_m; sfx = SFX * duck_s
mix = music * 1.0 + sfx * 1.0 + vo_st * 2.3
fade = np.minimum(1, np.maximum(0, (DUR - np.arange(N) / SR)) / 1.6)
mix *= fade
# soft limiter then peak-safe scale
mix = np.tanh(mix * 2.6) / np.tanh(2.6)      # drive into the soft limiter for trailer loudness
def peak4(x):
    up = np.stack([np.interp(np.arange(0, N - 1, .25), np.arange(N), c) for c in x]); return np.abs(up).max()
pk = peak4(mix); sc = 10 ** (-1.2 / 20) / pk; mix *= sc

def write(path, st):
    pcm = (np.clip(st.T, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
out = pathlib.Path(sys.argv[1]); out.parent.mkdir(parents=True, exist_ok=True)
write(out, mix); write(out.with_name(out.stem + "_music.wav"), (music + sfx) * fade * sc); write(out.with_name(out.stem + "_vo.wav"), vo_st * fade * sc)
rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print(f"{out.name}: {N / SR:.1f}s  true-peak ~{20 * np.log10(peak4(mix)):.2f} dBFS  mix RMS {rms(mix):.1f} dB  (music {rms((music + sfx) * fade * sc):.1f}, vo {rms(vo_st * fade * sc):.1f})")
print("RMS by 10s:", [round(float(rms(mix[:, int(a * SR):int((a + 10) * SR)])), 1) for a in range(0, int(DUR), 10)])
