"""
Original instrumental score for the DevFoundy launch film. Fully synthesised (numpy/scipy) — no samples,
no third-party material, so there is nothing to license. 120 BPM; every scene boundary
(4, 10, 18, 25, 30 s) sits on a beat, the film's hit points (4.0, 12.0, 18.0, 27.0) sit on impacts.
"""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import wave, sys

SR = 48000
DUR = 30.0
N = int(SR * DUR)
BPM = 120
BEAT = 60.0 / BPM          # 0.5 s
rng = np.random.default_rng(7)

def mix_into(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= buf.shape[1] or i + len(sig) <= 0: return
    a = max(0, -i); i = max(0, i)
    n = min(len(sig) - a, buf.shape[1] - i)
    l = gain * np.cos((pan + 1) * np.pi / 4); r = gain * np.sin((pan + 1) * np.pi / 4)
    buf[0, i:i+n] += sig[a:a+n] * l
    buf[1, i:i+n] += sig[a:a+n] * r

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def tarr(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def env(n, a, d, s, r):
    e = np.ones(n)
    na, nd, nr = int(a*SR), int(d*SR), int(r*SR)
    e[:na] = np.linspace(0, 1, max(na,1))
    e[na:na+nd] = np.linspace(1, s, max(nd,1))[:max(0,n-na)]
    e[na+nd:] = s
    if nr > 0 and nr < n: e[n-nr:] *= np.linspace(1, 0, nr)
    return e
def saw(f, d, ph=0.0):
    t = tarr(d); return 2 * ((f * t + ph) % 1.0) - 1
def sine(f, d): return np.sin(2*np.pi*f*tarr(d))

# ───────── instruments
def kick(t0, buf, g=1.0):
    t = tarr(0.5); f = 48 + 120*np.exp(-t*28)
    ph = 2*np.pi*np.cumsum(f)/SR
    s = np.sin(ph) * np.exp(-t*7.5)
    s += 0.5*np.sin(2*ph) * np.exp(-t*40)*0.3
    click = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t*300) * 0.15
    mix_into(buf, s + click, t0, g)

def clap(t0, buf, g=0.6):
    t = tarr(0.35); n = bp(rng.standard_normal(len(t)), 900, 7000)
    e = np.exp(-t*22) + 0.7*np.exp(-np.clip(t-0.012, 0, None)*60)*(t>0.012) + 0.5*np.exp(-np.clip(t-0.024, 0, None)*60)*(t>0.024)
    mix_into(buf, n*e*0.9, t0, g, 0.1)

def hat(t0, buf, g=0.25, open_=False):
    d = 0.22 if open_ else 0.05
    t = tarr(d); n = hp(rng.standard_normal(len(t)), 7500)
    mix_into(buf, n*np.exp(-t*(14 if open_ else 90)), t0, g, 0.25)

def pluck(t0, buf, midi, d=0.28, g=0.22, pan=0.0, bright=3800):
    f = mtof(midi); t = tarr(d)
    s = (saw(f, d) + 0.6*saw(f*1.004, d, 0.3) + 0.5*sine(f*2, d)) / 2.0
    # filter sweep via crossfade of two cutoffs
    a = lp(s, bright*0.35); b = lp(s, bright)
    k = np.exp(-t*18)
    s = a*(1-k) + b*k
    mix_into(buf, s*np.exp(-t*9)*g, t0, 1.0, pan)

def bell(t0, buf, midi, d=2.4, g=0.16, pan=0.0):
    f = mtof(midi); t = tarr(d)
    mod = np.sin(2*np.pi*f*3.5*t) * 2.2*np.exp(-t*4)
    s = np.sin(2*np.pi*f*t + mod) * np.exp(-t*1.7)
    s += 0.35*np.sin(2*np.pi*f*2.01*t) * np.exp(-t*3.2)
    mix_into(buf, s*g, t0, 1.0, pan)

def pad(t0, d, buf, midis, g=0.10, cutoff=1500, attack=1.2, release=1.4, pan_spread=0.5):
    n = int((d+release)*SR); out = np.zeros(n)
    for i, m in enumerate(midis):
        f = mtof(m)
        for det in (-0.12, 0.0, 0.1):   # cents-ish detune
            fr = f * (2 ** (det/12))
            t = np.arange(n)/SR
            out += (2*((fr*t) % 1.0) - 1) * 0.33
    out = lp(out, cutoff, 3)
    e = env(n, attack, 0.3, 0.9, release)
    out = out * e * g / max(1, len(midis)) * 2.4
    mix_into(buf, out, t0, 1.0, 0.0)
    return out

def bass(t0, buf, midi, d=0.24, g=0.5):
    f = mtof(midi); t = tarr(d)
    s = np.sin(2*np.pi*f*t) + 0.45*lp(saw(f, d), 500)
    mix_into(buf, s*env(len(t), 0.004, 0.05, 0.8, 0.06)*g, t0, 1.0)

def lead(t0, buf, midi, d=0.5, g=0.16, pan=0.0):
    f = mtof(midi); t = tarr(d)
    vib = 1 + 0.003*np.sin(2*np.pi*5.2*t) * np.clip(t*4, 0, 1)
    ph = 2*np.pi*np.cumsum(f*vib)/SR
    s = (np.sin(ph) + 0.4*np.sin(2*ph) + 0.18*np.sin(3*ph)) 
    s = lp(s, 3200)
    mix_into(buf, s*env(len(t), 0.012, 0.12, 0.65, 0.22)*g, t0, 1.0, pan)

def noise_riser(t0, d, buf, g=0.35, lo=300, hi=9000):
    n = int(d*SR); t = np.arange(n)/SR
    x = rng.standard_normal(n)
    # sweep bandpass by mixing a few bands (cheap, deterministic)
    out = np.zeros(n); bands = 14
    for b in range(bands):
        c = lo * (hi/lo) ** (b/(bands-1))
        w = bp(x, c*0.8, min(c*1.25, SR/2-100))
        centre = (b/(bands-1))
        gate = np.exp(-((t/d - centre)**2)/(2*0.12**2))
        out += w*gate
    out *= (t/d)**2.2
    mix_into(buf, out*g, t0, 1.0, 0.0)

def reverse_cymbal(t_end, d, buf, g=0.4):
    n = int(d*SR); x = hp(rng.standard_normal(n), 3500)
    t = np.arange(n)/SR
    x *= (t/d)**2.5
    mix_into(buf, x*g, t_end-d, 1.0)

def impact(t0, buf, g=1.0, tail=2.6):
    t = tarr(tail)
    sub = np.sin(2*np.pi*(38 + 60*np.exp(-t*9))*t) * np.exp(-t*1.5)
    boom = lp(rng.standard_normal(len(t)), 700, 2) * np.exp(-t*3.2)
    crash = hp(rng.standard_normal(len(t)), 4200) * np.exp(-t*2.4) * 0.35
    mix_into(buf, sub*0.62 + boom*0.5 + crash, t0, g)

def whoosh(t0, d, buf, g=0.3, up=True):
    n = int(d*SR); t = np.arange(n)/SR
    x = rng.standard_normal(n)
    out = np.zeros(n); bands = 10
    for b in range(bands):
        c = 400 * (6000/400) ** (b/(bands-1))
        w = bp(x, c*0.8, min(c*1.25, SR/2-100))
        centre = (b/(bands-1)) if up else 1-(b/(bands-1))
        out += w * np.exp(-((t/d - centre)**2)/(2*0.2**2))
    out *= np.sin(np.pi*np.clip(t/d,0,1))**1.5
    mix_into(buf, out*g, t0, 1.0)

def reverb(x, rt=2.8, wet=1.0, pre=0.02):
    n = int(rt*SR); t = np.arange(n)/SR
    ir = []
    for _ in range(2):
        v = rng.standard_normal(n) * np.exp(-t*(6.9/rt))
        v = lp(v, 6500); v[:int(pre*SR)] = 0
        ir.append(v / np.sqrt(np.sum(v**2)) * 0.9)
    return np.stack([fftconvolve(x[0], ir[0])[:x.shape[1]], fftconvolve(x[1], ir[1])[:x.shape[1]]]) * wet

def delay(x, time, fb=0.38, taps=4, damp=3500):
    out = np.zeros_like(x); cur = x.copy()
    for k in range(taps):
        sh = int(time*SR*(k+1))
        c = lp(cur, damp, 1)
        out[:, sh:] += c[:, :x.shape[1]-sh] * (fb**(k+1))
    return out

# ───────── arrangement
drums = np.zeros((2, N)); music = np.zeros((2, N)); bassb = np.zeros((2, N)); fx = np.zeros((2, N))
padb = np.zeros((2, N)); arp = np.zeros((2, N)); leadb = np.zeros((2, N)); kickb = np.zeros((2, N))

# chords per bar (2 s): Am F C G ...
A,F,C,G = 'Am','F','C','G'
CH = {'Am': [57,60,64,67], 'F': [53,57,60,65], 'C': [52,55,60,64], 'G': [55,59,62,67], 'Cmaj9': [48,55,59,64,67,74]}
CH_ROOT = {'Am':33, 'F':29, 'C':36, 'G':31, 'Cmaj9':36}
CH_ARP = {'Am':[69,72,76,79], 'F':[65,69,72,77], 'C':[67,72,76,79], 'G':[67,71,74,79], 'Cmaj9':[72,76,79,83]}
bars = [A,A, F,C,G, A,F,C,G, A,F,C,G, C,'Cmaj9']  # 15 bars
assert len(bars) == 15

def kick_pattern(t_from, t_to, g=0.9):
    t = t_from
    while t < t_to - 1e-6:
        kick(t, kickb, g); t += BEAT

def sc_env(times, depth=0.55, rel=0.22):
    """sidechain pump envelope from kick times"""
    e = np.ones(N)
    for tk in times:
        i = int(tk*SR); n = int(rel*SR)
        if i >= N: continue
        seg = 1 - depth*np.exp(-np.arange(min(n, N-i))/(0.07*SR))
        e[i:i+len(seg)] = np.minimum(e[i:i+len(seg)], seg)
    return e

# --- Scene 1 (0–4): dark, building
pad(0.0, 4.2, padb, [45,52,57,64], g=0.16, cutoff=500, attack=2.2, release=0.3)   # A drone
pad(1.0, 3.2, padb, CH['Am'], g=0.10, cutoff=900, attack=1.8, release=0.4)
for t0, m in [(0.55,81),(0.80,76),(1.05,72),(1.30,79),(1.55,76),(1.80,84),(2.05,81),(2.30,79),(2.55,76),(2.80,72)]:
    bell(t0, music, m, g=0.10 + 0.012*(t0), pan=((int(t0*20) % 5) - 2)/3)
# heartbeat sub pulses
for t0 in (2.0, 2.5, 3.0, 3.5):
    kick(t0, kickb, 0.45 + 0.12*(t0-2.0))
reverse_cymbal(4.0, 2.2, fx, 0.55)
noise_riser(1.5, 2.5, fx, 0.28)
whoosh(3.2, 0.8, fx, 0.4)
impact(4.0, fx, 1.0)

# --- Scene 2 (4–10): driving
kick_times = []
t = 4.0
while t < 10.0 - 1e-6:
    kick(t, kickb, 0.78); kick_times.append(t); t += BEAT
for k in range(int((10.0-4.0)/BEAT)):
    tt = 4.0 + k*BEAT
    hat(tt + BEAT/2, drums, 0.18)
    if k % 4 in (1, 3): clap(tt, drums, 0.5)
for b in range(2, 5):
    ch = bars[b]; t0 = b*2.0
    pad(t0, 2.0, padb, CH[ch], g=0.11, cutoff=1700, attack=0.35, release=0.6)
    r = CH_ROOT[ch]
    for k in range(8):
        bass(t0 + k*BEAT/2, bassb, r + 12 + (12 if k % 4 == 3 else 0), 0.2, 0.42)
    arpn = CH_ARP[ch]
    for k in range(16):
        pluck(t0 + k*BEAT/4, arp, arpn[[0,1,2,3,2,1,2,1][k % 8]] + (12 if k % 16 == 7 else 0), 0.22, 0.12 + 0.02*(k%4==0), pan=((k % 4) - 1.5)/2.5)
# word stabs on beats 5.0, 6.5, 8.0
for t0, ch in [(5.0,'Am'),(6.5,'F'),(8.0,'C')]:
    for m in CH[ch]: pluck(t0, music, m+12, 0.6, 0.12, bright=5200)
    bell(t0, music, CH[ch][2]+24, 1.8, 0.12)
# snare roll into scene 3 (9.0–10.0)
for k in range(8):
    clap(9.0 + k*BEAT/2 if k < 4 else 9.0 + 4*BEAT/2 + (k-4)*BEAT/4, drums, 0.28 + 0.06*k)
for k in range(8): clap(9.5 + k*BEAT/8, drums, 0.3 + 0.05*k)
noise_riser(7.6, 2.4, fx, 0.34)
reverse_cymbal(10.0, 1.6, fx, 0.5)
whoosh(9.4, 0.8, fx, 0.3)
impact(10.0, fx, 0.75, 2.0)

# --- Scene 3 (10–18): Academy, fuller, melodic
t = 10.0
while t < 18.0 - 1e-6:
    kick(t, kickb, 0.78); kick_times.append(t); t += BEAT
for k in range(int((18.0-10.0)/BEAT)):
    tt = 10.0 + k*BEAT
    hat(tt + BEAT/2, drums, 0.2, open_=(k % 4 == 3))
    hat(tt + BEAT/4, drums, 0.07)
    if k % 4 in (1, 3): clap(tt, drums, 0.55)
for b in range(5, 9):
    ch = bars[b]; t0 = b*2.0
    pad(t0, 2.0, padb, CH[ch] + [CH[ch][0]+12], g=0.15, cutoff=2400, attack=0.5, release=0.7)
    r = CH_ROOT[ch]
    for k in range(8):
        bass(t0 + k*BEAT/2, bassb, r + 12 + (12 if k % 4 == 3 else 0), 0.2, 0.42)
    arpn = CH_ARP[ch]
    for k in range(16):
        pluck(t0 + k*BEAT/4, arp, arpn[[0,2,1,3,2,3,1,2][k % 8]], 0.2, 0.13, pan=((k % 4) - 1.5)/2.0)
# lead motif (bars 6–9: 12–18 s)
motif = {
    6: [(0,76,1.0),(1.0,79,0.5),(1.5,81,1.5),(3.0,79,0.5),(3.5,76,0.5)],      # F bar
    7: [(0,79,1.0),(1.0,84,1.0),(2.0,83,0.5),(2.5,79,0.5),(3.0,76,1.0)],      # C bar
    8: [(0,74,1.0),(1.0,79,0.5),(1.5,83,1.5),(3.0,81,0.5),(3.5,79,0.5)],      # G bar
}
for b, notes in motif.items():
    for off, m, ln in notes:
        lead(b*2.0 + off*BEAT, leadb, m, ln*BEAT*0.95 + 0.12, 0.17, pan=0.15)
# pass-through hit at 12.0
impact(12.0, fx, 0.7, 2.4)
whoosh(11.5, 0.8, fx, 0.4)
reverse_cymbal(12.0, 1.0, fx, 0.4)
# bells as cards bloom
for k, m in enumerate([88,84,81,79,84,88,91,88]): bell(12.5 + k*0.35, music, m, 1.6, 0.07, pan=((k % 4)-1.5)/2)
# whip into scene 4
noise_riser(16.2, 1.8, fx, 0.4)
reverse_cymbal(18.0, 1.4, fx, 0.55)
whoosh(17.5, 0.55, fx, 0.45)
impact(18.0, fx, 0.85, 2.2)

# --- Scene 4 (18–25): vision, wide and airy, half-time feel
t = 18.0
while t < 25.0 - 1e-6:
    kick(t, kickb, 0.8); kick_times.append(t); t += BEAT*2 if (int((t-18.0)/BEAT) % 4 == 2) else BEAT*1.0
    if t >= 25.0: break
for k in range(int((25.0-18.0)/BEAT)):
    tt = 18.0 + k*BEAT
    if k % 4 == 2: clap(tt, drums, 0.5)
    hat(tt + BEAT/2, drums, 0.14)
for b in range(9, 12):
    ch = bars[b]; t0 = b*2.0
    pad(t0, 2.0, padb, CH[ch] + [CH[ch][0]+12, CH[ch][1]+12], g=0.17, cutoff=3000, attack=0.8, release=0.9)
    r = CH_ROOT[ch]
    for k in range(4):
        bass(t0 + k*BEAT, bassb, r + 12, 0.42, 0.45)
    arpn = CH_ARP[ch]
    for k in range(8):
        pluck(t0 + k*BEAT/2, arp, arpn[[0,1,2,3,2,1,3,2][k % 8]] + 12, 0.3, 0.12, pan=((k % 4) - 1.5)/2.0, bright=5200)
# lead sustained phrases
phr = [(18.0,79,1.5),(19.5,81,0.5),(20.0,84,2.0),(22.0,83,1.0),(23.0,81,1.0),(24.0,79,1.0)]
for t0, m, ln in phr: lead(t0, leadb, m, ln*BEAT*2*0.5 + 0.3, 0.16, pan=-0.1)
noise_riser(22.6, 2.4, fx, 0.4)
reverse_cymbal(25.0, 0.9, fx, 0.3)

# --- Scene 5 (25–30): convergence and finale
for k in range(int((27.0-25.0)/BEAT)):
    kick(25.0 + k*BEAT, kickb, 0.9); kick_times.append(25.0 + k*BEAT)
    hat(25.0 + k*BEAT + BEAT/2, drums, 0.18)
for k in range(8): clap(25.5 + k*BEAT/4 if k < 6 else 25.5 + 6*BEAT/4 + (k-6)*BEAT/8, drums, 0.3+0.06*k)
pad(24.0, 2.8, padb, CH['G'] + [74], g=0.17, cutoff=3500, attack=0.6, release=0.4)
noise_riser(25.0, 1.95, fx, 0.55, lo=400, hi=11000)
reverse_cymbal(27.0, 1.2, fx, 0.6)
arp_n = [67,71,74,79,83,86,91]
for k in range(14): pluck(25.0 + k*BEAT/4*1.0, arp, arp_n[k % 7] + 0, 0.3, 0.12 + 0.01*k, pan=((k % 4)-1.5)/2.5, bright=6000)
# the drop: silence 26.8–27.0 then impact
impact(27.0, fx, 1.15, 3.0)
kick(27.0, kickb, 1.0)
pad(27.0, 3.2, padb, CH['Cmaj9'], g=0.26, cutoff=3800, attack=0.35, release=0.5)
for k, m in enumerate([72,76,79,83,84,79,76,72]): bell(27.0 + k*BEAT/2, music, m + 12, 2.6, 0.12, pan=((k % 4)-1.5)/2.0)
for t0, m in [(27.5,84),(28.5,88),(29.0,91)]: lead(t0, leadb, m, 1.2, 0.14)
bass(27.0, bassb, 36, 3.0, 0.55)
# gap before the drop: hole the music/drums/arp between 26.78 and 27.0
def hole(buf, a, b):
    i, j = int(a*SR), int(b*SR)
    ramp = np.linspace(1, 0, int(0.03*SR))
    buf[:, i-len(ramp):i] *= ramp
    buf[:, i:j] = 0
for b_ in (drums, kickb, arp, bassb, music, leadb): hole(b_, 26.78, 27.0)

# ───────── mix
pump = sc_env(kick_times, depth=0.5)
padb *= pump; arp *= (0.55 + 0.45*pump); 
rev_in = 0.55*music + 0.45*arp + 0.28*padb + 0.55*leadb + 0.30*fx + 0.12*drums
rev = reverb(rev_in, rt=3.0, wet=1.0)
dly = delay(0.6*leadb + 0.35*arp, BEAT*0.75, 0.42, 4)
dry = drums + kickb + bassb + padb + arp + music + leadb + fx
out = dry + 0.55*rev + 0.5*dly
# bus processing
out = hp(out, 28, 2)
# gentle glue
out = np.tanh(out * 1.15) / np.tanh(1.15)
# trim / fades
out = out[:, :N]
fi = int(0.05*SR); out[:, :fi] *= np.linspace(0, 1, fi)
fo = int(0.55*SR); out[:, -fo:] *= np.linspace(1, 0, fo) ** 1.4
# normalise to -1 dBFS
pk = np.max(np.abs(out)); out = out / pk * 10 ** (-1/20)
pcm = (out.T * 32767).astype(np.int16)
path = sys.argv[1] if len(sys.argv) > 1 else "public/audio/devfoundy-theme.wav"
with wave.open(path, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
rms = [float(np.sqrt(np.mean(out[:, int(s*SR):int((s+1)*SR)]**2))) for s in range(30)]
print("peak dBFS", 20*np.log10(np.max(np.abs(out))), "samples", out.shape[1], "dur", out.shape[1]/SR)
print("rms/sec", [round(r, 3) for r in rms])
