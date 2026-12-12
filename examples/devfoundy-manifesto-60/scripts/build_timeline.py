#!/usr/bin/env python3
"""60 s cut of the V2 trailer. Output time T -> V1 world time W via `map` segments [T0,T1,W0,W1] (W0<0 = black).
Narration = trimmed slices of the V2 clips: [clip, startT, inSec, outSec]. Run: python3 scripts/build_timeline.py"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
v1 = json.load(open(ROOT / "src/timeline_v1_world.json"))
DUR = 60.0
M = []; P = []; L = []
def seg(a, b, w0, w1): M.append([round(a, 3), round(b, 3), w0, w1])
def punch(t, a): P.append([round(t, 3), a])
def line(id, style, text, a, b, **k): L.append(dict(id=id, style=style, text=text, **{"in": a, "out": b}, **k))

# 0 · hook: six hero cuts in 3 s, hit on every cut
seg(0, .25, -1, -1)
for a, b, w0, w1, amp in [(.25, 1.0, 99.3, 100.3, 1.5), (1.0, 1.6, 57.3, 58.1, .95), (1.6, 2.1, 123.8, 124.8, .9),
                          (2.1, 2.55, 86.0, 87.0, .9), (2.55, 2.95, 67.3, 67.9, .9), (2.95, 3.3, 134.0, 134.8, 1.0)]:
    seg(a, b, w0, w1); punch(a, amp)
# 1 · "Everyone talks about the future. They predict it. They debate it. They wait for it."
seg(3.3, 10.8, 2.0, 20.0)
for t, a in [(6.4, .7), (7.8, .7), (9.2, .8)]: punch(t, a)
line("s1", "slam", "PREDICT.", 6.45, 7.5, size=170); line("s2", "slam", "DEBATE.", 7.8, 8.9, size=170); line("s3", "slam", "WAIT.", 9.25, 10.6, size=170)
# 2 · "But progress has never belonged to those who wait. It belongs to the curious."
seg(10.8, 16.7, 25.0, 38.0); punch(10.8, 1.2); punch(14.5, .8)
line("w1", "wipe", "The curious.", 14.6, 16.5)
# 3 · idea -> burst -> question / experiment / create
seg(16.7, 18.9, 50.0, 56.0); punch(16.7, 1.4); punch(18.9, .9)
seg(18.9, 19.3, 56.0, 57.5); seg(19.3, 19.95, 57.5, 63.8); punch(19.3, 1.2)
seg(19.95, 21.6, 64.2, 65.5); seg(21.6, 23.2, 65.5, 66.7); seg(23.2, 24.7, 66.7, 68.0)
punch(20.0, .9); punch(21.6, .9); punch(23.25, 1.3)
line("s4", "slam", "IDEA.", 18.85, 19.75, size=230)
line("q1", "slam", "QUESTION.", 20.05, 21.55, group="q"); line("q2", "slam", "EXPERIMENT.", 21.65, 23.2, group="q"); line("q3", "slam", "CREATE.", 23.3, 24.7, group="q")
# 4 · technology / education / creativity: first climax
seg(24.7, 28.0, 80.0, 88.0); seg(28.0, 31.0, 88.0, 95.0); seg(31.0, 33.3, 95.0, 100.0)
punch(24.8, 1.4); punch(27.6, .9); punch(30.4, 1.0)
line("k1", "stack", "Technology.", 24.9, 33.3); line("k2", "stack", "Education.", 27.6, 33.3); line("k3", "stack", "Creativity.", 30.4, 33.3)
# 5 · crescendo montage: accelerating cuts to a hard stop at 43.5
wins = [(95.0, 1.6), (113.0, 3.6), (123.5, 1.5), (81.0, 3.0), (134.0, 1.5), (66.0, 1.0), (98.0, 1.5), (119.0, 3.0), (127.0, 1.4),
        (71.0, 2.0), (101.0, 2.0), (57.6, 1.2), (136.0, 1.2), (85.0, 3.0), (116.0, 3.3)]
durs = [1.4, 1.2, 1.0, 1.0, .8, .8, .6, .6] + [.4] * 7
t = 33.3
for i, d in enumerate(durs):
    w0, sp = wins[i]; seg(t, t + d, w0, round(w0 + d * sp, 3)); punch(t, 1.0 if d >= 1 else (.85 if d >= .6 else .7)); t += d
assert abs(t - 43.5) < 1e-6, t
punch(43.5, 1.7); seg(43.5, 44.6, -1, -1)
for w, a, b in [("CODE.", 38.0, 38.7), ("TEACH.", 38.7, 39.4), ("DESIGN.", 39.4, 40.1), ("CREATE.", 40.1, 40.8), ("BUILD.", 40.8, 41.7)]:
    line("m" + w[:2], "slam", w, a, b, size=240 if w == "BUILD." else 210)
# 6 · restraint, the line, the pause, the hit
seg(44.6, 48.7, 140.0, 141.6); seg(48.7, 51.2, 141.6, 142.45)
seg(51.2, 55.0, 142.5, 152.5); punch(51.2, 1.8); punch(55.0, 1.9)
seg(55.0, 60.0, 152.5, 157.5)
line("c1", "closing", "Build what comes next.", 56.2, 60.0)

# Titan voice: one entry per phrase -> [clip, start_T, in, out]; onset of each phrase lands on its target time
_PH = [("t01",3.51,.02,2.04),("t01",6.42,2.49,3.45),("t01",7.76,3.73,4.65),("t01",9.21,5.09,6.05),
       ("t02",10.91,.10,3.01),("t02",14.47,3.81,5.67),("t03",16.78,.05,2.80),
       ("t04",20.01,.07,.92),("t04",21.64,1.40,2.44),("t04",23.27,2.84,3.82),
       ("t05",24.88,.03,2.11),("t05",27.57,2.71,5.42),("t05",30.36,6.03,8.78),
       ("t07",45.07,.05,2.78),("t08",48.80,.07,1.12),("t08",50.25,1.79,2.60),("t09",55.54,.03,1.00)]
VO = [[c, round(t - .03, 3), round(a - .03, 3) if a > .03 else 0.0, round(b + .09, 3)] for c, t, a, b in _PH]
tags = [dict(id="a", n="01", label="Uncertainty", a=3.4, b=10.8), dict(id="b", n="02", label="Curiosity", a=10.8, b=16.7),
        dict(id="c", n="03", label="The Process", a=16.7, b=24.8), dict(id="d", n="04", label="Creation", a=24.8, b=33.3),
        dict(id="e", n="05", label="What Comes Next", a=33.3, b=43.5), dict(id="f", n="06", label="The Manifesto", a=44.6, b=60.0)]
out = dict(title="The Future Is Built, Not Predicted (60 s)", bpm=120, fps=60, duration=DUR, chapters=v1["chapters"], tags=tags,
           map=M, punches=sorted(P), vo=VO, lines=L, fade={"in": 0.0, "out": 1.2})
json.dump(out, open(ROOT / "src/timeline.json", "w"), indent=1)
print(len(M), "segs", len(P), "punches", len(L), "lines")
