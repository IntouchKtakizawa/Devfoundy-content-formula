#!/usr/bin/env python3
"""60 s trailer score + mix, 120 BPM, D minor -> D major, 48 kHz stereo. Original and procedural (numpy/scipy);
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
import os
if os.environ.get("VO_SET") == "henry":   # the first 60 s cut: original Henry slices (same clean mix chain)
    TL["vo"] = [["v01", 3.4, 0.0, 2.62], ["v01", 6.3, 2.85, 7.0], ["v02", 10.8, 0.0, 3.35], ["v02", 14.4, 3.7, 5.7], ["v03", 16.7, 0.0, 2.9],
                ["v04", 19.9, 0.0, 4.55], ["v05", 24.8, 0.0, 8.3], ["v07", 44.9, 0.0, 3.0], ["v08", 48.7, 0.0, 2.6], ["v09", 55.3, 0.0, 1.5]]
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
Dm = [50, 57, 62, 65]; Bb = [46, 58, 62, 65]; Gm = [43, 55, 58, 62]; A = [45, 57, 61, 64]; D = [50, 57, 62, 66]; G = [43, 55, 59, 62]
def chord(t):
    k = int(t // (BAR * 2))
    if t < 44.6: s = [Dm, Bb, Gm, A]
    elif t < 55.0: s = [Dm]
    else: s = [D, G, A, D]
    return s[k % len(s)]
IK = [(0, .9), (3.3, 1), (3.4, .3), (10, .5), (10.8, .5), (16.7, .7), (24.7, .9), (33.3, 1), (43.5, 1), (43.6, 0), (44.6, .04), (51.1, .2), (51.2, 1), (55.0, 1), (56, .45), (60, .08)]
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
def groove(a, b, g=1.0, snr=True):
    for t in beats(a, b):
        k = int(round((t - a) / BEAT)) % 4
        if k in (0, 2): put(MUS, kick(.85 * g), t)
        if snr and k in (1, 3): put(MUS, snare(.6 * g), t, send=.25)
        put(MUS, hat() * .5, t + BEAT / 2, g=.22 * g); put(MUS, hat() * .35, t + BEAT / 4, g=.12 * g); put(MUS, hat() * .35, t + .75 * BEAT, g=.12 * g)
def bass(a, b, g=.15):
    for t in beats(a, b, BEAT / 2): put(MUS, lp(saw(hz(chord(t + .01)[0] - 12), int(BEAT * .45 * SR), h=8), 420) * env(int(BEAT * .45 * SR), .004, .1, .5, .12), t, g=g)
def ostinato(a, b, g, bright, pat=(0, 2, 1, 3, 4, 3, 1, 2)):
    for i, t in enumerate(beats(a, b, BEAT / 4)): strings(t, BEAT / 4, pat[i % 8], chord(t + .01), g=g, bright=bright)
def padchords(a, b, g, bright):
    for c0 in np.arange(a, b, BAR * 2):
        pad(c0, BAR * 2 + .8, chord(c0 + .01), g=g, oct_=12, bright=bright)
def swell(a, b, g, bright=3400, sw=.5):
    for c0 in np.arange(a, b, BAR * 2): brass(c0, BAR * 2 + .4, chord(c0 + .01)[:3], g=g, swell=sw, bright=bright)

# 0 · hook: a hit on every cut, whoosh into each, rising air, then a breath
impact(.25, 1.6)
for tc, amp in PUN:
    if tc < 3.4:
        put(MUS, taiko(.95 * min(amp, 1.2)), tc, send=.1); put(MUS, kick(.85 * amp), tc)
        if tc > .3: whoosh(tc, .3, .32)
put(SFX, lp(noise(int(3.2 * SR)), 5000, 1) * np.linspace(0, 1, int(3.2 * SR)) ** 3 * .3, .15, send=.15)
for t in beats(1.0, 3.3, BEAT / 4): put(MUS, hat() * .5, t, g=.26)
# 1 · everyone talks / predict-debate-wait: pulse builds
pad(3.4, 7.4, Dm, g=.045, oct_=0, bright=500)
for t, m in zip([4.0, 5.2, 6.4, 7.8, 9.2], [74, 77, 72, 81, 76]): bell(t, m, .045)
for t in beats(6.0, 10.7, BEAT): put(MUS, taiko(.5, 58), t, send=.2) if int((t - 6) / BEAT) % 2 == 0 else put(MUS, kick(.3), t)
ostinato(7.0, 10.7, .05 + .04, 1000); riser(8.5, 10.8, .3); whoosh(10.8, .45)
for t in (6.4, 7.8, 9.2): put(MUS, taiko(.8, 54), t); impact(t, .45)
# 2 · progress belongs to the curious: groove in
impact(10.8, 1.2)
padchords(10.8, 16.7, .05, 1500); groove(11.0, 16.6, .75); ostinato(11.0, 16.6, .08, 2200); bass(11.0, 16.6, .1)
riser(14.0, 16.7, .32); put(MUS, taiko(.9, 60), 14.5)
# 3 · idea / question / experiment / create: full drive, hits locked to the words
impact(16.7, 1.7); put(MUS, taiko(1.3, 55), 16.7)
padchords(16.7, 24.7, .065, 2000); groove(17.2, 24.6, 1.0); ostinato(16.8, 24.6, .12, 3200); bass(16.7, 24.6, .15)
for tt, a in [(18.9, .9), (19.3, 1.0), (20.05, 1.0), (21.65, .9), (23.3, 1.3)]: impact(tt, a); put(MUS, taiko(1.1, 56), tt); brass(tt, 1.1, chord(tt)[:3], g=.09, swell=.1, bright=3000)
riser(21.5, 24.7, .35); whoosh(24.8, .5)
# 4 · technology / education / creativity: orchestral-electronic climax
impact(24.8, 1.9); put(MUS, taiko(1.4, 50), 24.8)
padchords(24.8, 33.3, .08, 2600); swell(24.8, 33.3, .12, 3800, .4); groove(25.0, 33.2, 1.15); ostinato(24.9, 33.2, .14, 3800); bass(24.8, 33.2, .17)
for t in [27.6, 30.4]: put(MUS, taiko(1.0, 60), t); impact(t, .8)
riser(30.0, 33.3, .38)
# 5 · montage: every cut a hit, 16ths, accelerating snare roll, hard stop
impact(33.3, 1.3)
padchords(33.3, 43.5, .08, 3200); swell(33.3, 43.5, .14, 4200, .25); groove(33.3, 43.5, 1.25); ostinato(33.3, 43.5, .16, 4200, (0, 1, 2, 3, 4, 3, 2, 1)); bass(33.3, 43.5, .18)
for tc, amp in PUN:
    if 33.3 < tc < 43.5:
        put(MUS, taiko(.8 * min(amp, 1.0), 58 + (tc - 33) * .8), tc, send=.1)
        if (tc * 4) % 1 == 0: whoosh(tc, .2, .2)
for t in np.arange(38.0, 43.5, 0.25): put(MUS, snare(.4 + .5 * (t - 38) / 5.5), t, send=.2)
for t in np.arange(41.5, 43.5, 0.125): put(MUS, snare(.45 + .45 * (t - 41.5) / 2), t, send=.2)
riser(36.0, 43.5, .4)
impact(43.5, 2.0); put(MUS, taiko(1.5, 48), 43.5); put(MUS, kick(1.3), 43.5)
STOP = int(43.9 * SR)
MUS[:, STOP:int(44.6 * SR)] *= np.linspace(1, 0, int(44.6 * SR) - STOP) ** 2
SFX[:, int(44.3 * SR):int(44.6 * SR)] *= 0
# 6 · restraint: drone + heartbeat, then a reverse swell into the build
n = int(6.5 * SR); put(MUS, np.sin(2 * np.pi * hz(26) * np.arange(n) / SR) * env(n, 1.5, .4, .8, 1.2), 44.7, g=.07)
pad(44.8, 6.4, Dm, g=.035, oct_=0, bright=420)
for t in [45.3, 46.3, 47.3, 48.4, 49.2, 49.8, 50.4, 50.8]: put(MUS, kick(.38), t)
bell(46.2, 62, .05, 4.0); bell(47.6, 57, .045, 4.0)
n = int(2.3 * SR); put(SFX, lp(hp(noise(n), 400), 8000, 1) * np.linspace(0, 1, n) ** 3 * .55, 48.9, g=.35, send=.3)
riser(48.9, 51.2, .3, False)
# the hit + reveal burst
impact(51.2, 2.0); put(MUS, taiko(1.5, 46), 51.2); put(MUS, kick(1.2), 51.2)
brass(51.2, 3.9, Dm + [74], g=.17, swell=.04, bright=4800)
for t in np.arange(51.2, 55.0, .5): put(MUS, taiko(.85, 52), t, send=.25)
ostinato(51.2, 55.0, .14, 4000, (0, 1, 2, 3, 4, 3, 2, 1))
for t in np.arange(53.4, 55.0, 0.125): put(MUS, snare(.4 + .5 * (t - 53.4) / 1.6), t, send=.2)
riser(52.0, 55.0, .4)
# logo hit + resolution: D major, bells, long tail
impact(55.0, 2.0); put(MUS, taiko(1.5, 44), 55.0); put(MUS, kick(1.3), 55.0)
for k, m in enumerate([38, 50, 62, 66, 69, 74, 78, 81]):
    n = int(5.5 * SR); y = lp(saw(hz(m), n, det=8, h=6, ph=k), 2800, 2) * env(n, .06, 1.0, .72, 3.6)
    put(MUS, y, 55.0, pan=(k - 3.5) * .18, send=.5, g=.075)
brass(55.0, 3.6, [50, 57, 62, 66], g=.14, swell=.08, bright=3600)
for t, m in zip([55.8, 56.3, 56.8, 57.3, 58.0], [86, 81, 78, 74, 81]): bell(t, m, .075, 3.5)

# ---------------------------------------------------------------- narration
vo = np.zeros(N)
for name, st, t_in, t_out in TL["vo"]:
    w = wave.open(str(ROOT / f"public/audio/{"vo_titan" if name.startswith("t") else "vo"}/{name}.wav")); a = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float64) / 32768
    a = a[int(t_in * SR):int(t_out * SR)]
    fi = int(.006 * SR); a[:fi] *= np.linspace(0, 1, fi); a[-fi:] *= np.linspace(1, 0, fi)
    a = a / (np.abs(a).max() or 1) * .8
    a = hp(a, 130, 2)
    a = a - (.25 if os.environ.get('VO_SET') == 'henry' else .12) * bp(a, 180, 420, 1)                                   # clean, no presence boost
    a = lp(a, 9500, 2)                                                  # tame close-mic sibilance/fizz
    a = a * .9                                                          # no saturation on the voice
    i = int(st * SR); j = min(N, i + len(a)); vo[i:j] += a[:j - i]
# reverb for the voice only: a short plate + sparse long tail on the final lines
n_ir = int(2.4 * SR); tt = np.arange(n_ir) / SR
irv = lp(noise(n_ir), 4500, 1) * np.exp(-tt * 2.4); irv[:int(.015 * SR)] *= np.linspace(0, 1, int(.015 * SR))
voWet = fftconvolve(vo, irv)[:N] * 0.0
vo_st = np.stack([vo * .98 + voWet, vo * .98 + np.roll(voWet, 37)])

rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
# ---------------------------------------------------------------- master: reverb, ducking, limiter
n_ir = int(3.6 * SR); tt = np.arange(n_ir) / SR
irl = lp(noise(n_ir), 5200, 1) * np.exp(-tt * 3.4); irr = lp(noise(n_ir), 5200, 1) * np.exp(-tt * 3.4)
irl[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR)); irr[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))
wet = np.stack([fftconvolve(RV[0], irl)[:N], fftconvolve(RV[1], irr)[:N]]) * .010
# sidechain: voice envelope (10 ms RMS) -> attack 30 ms / release 380 ms smoothing
hop = int(.01 * SR); e = np.sqrt(np.convolve(vo ** 2, np.ones(hop) / hop, "same"))
act = np.clip((e - .012) / .05, 0, 1)
a_c, r_c = np.exp(-1 / (.03 * SR)), np.exp(-1 / (.38 * SR)); g = np.zeros(N); s = 0.0
for i in range(N):
    x = act[i]; s = x + (s - x) * (a_c if x > s else r_c); g[i] = s
duck_m = 1 - .85 * g; duck_s = 1 - .30 * g                           # music -8.4 dB under speech, effects -3 dB
MUS = np.stack([hp(MUS[0], 38, 2), hp(MUS[1], 38, 2)]); MUS -= .18 * np.stack([bp(MUS[0], 150, 380, 1), bp(MUS[1], 150, 380, 1)])
music = (MUS + wet) * duck_m; sfx = SFX * duck_s
bed = music + sfx
bed = np.tanh(bed * 2.2) / np.tanh(2.2) * .30                       # loudness limiting on the music bed only
VOG = 1.0 if os.environ.get('VO_SET') == 'henry' else .8
mix = bed + vo_st * VOG                                              # voice stays clean, never through the limiter
_mg = []
for _n, _st, _i, _o in TL['vo']:
    _a = int((_st + .03) * SR); _e = _a + int((_o - _i - .1) * SR)
    _mg.append(round(float(rms(vo_st[:, _a:_e] * VOG) - rms(bed[:, _a:_e])), 1))
print('voice-over-bed dB per phrase:', _mg)
fade = np.minimum(1, np.maximum(0, (DUR - np.arange(N) / SR)) / 1.6)
mix *= fade
# soft limiter then peak-safe scale

def peak4(x):
    up = np.stack([np.interp(np.arange(0, N - 1, .25), np.arange(N), c) for c in x]); return np.abs(up).max()
pk = peak4(mix); sc = 10 ** (-4.0 / 20) / pk; mix *= sc

def write(path, st):
    pcm = (np.clip(st.T, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
out = pathlib.Path(sys.argv[1]); out.parent.mkdir(parents=True, exist_ok=True)
write(out, mix); write(out.with_name(out.stem + "_music.wav"), (music + sfx) * fade * sc); write(out.with_name(out.stem + "_vo.wav"), vo_st * fade * sc)
print(f"{out.name}: {N / SR:.1f}s  true-peak ~{20 * np.log10(peak4(mix)):.2f} dBFS  mix RMS {rms(mix):.1f} dB  (music {rms((music + sfx) * fade * sc):.1f}, vo {rms(vo_st * fade * sc):.1f})")
print("RMS by 10s:", [round(float(rms(mix[:, int(a * SR):int((a + 10) * SR)])), 1) for a in range(0, int(DUR), 10)])
