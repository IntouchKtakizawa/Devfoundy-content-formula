#!/usr/bin/env python3
"""Builds src/timeline.json for V2. Output time T (seconds) -> world time W through `map` segments [T0,T1,W0,W1]
(W0<0 = black). The 3D world is V1's, untouched: V2 re-times it (speed ramps, jump cuts, slow motion).
Everything else (punches/flashes, overlay lines, voice placement, music cues) is in T. Run: python3 scripts/build_timeline.py"""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
v1 = json.load(open(ROOT / "src/timeline_v1_world.json"))
DUR = 150.0
M = []  # map segments
def seg(t0, t1, w0, w1): M.append([round(t0, 3), round(t1, 3), w0, w1])
P = []  # punches: [t, amp]  (flash + camera kick + score impact)
def punch(t, a): P.append([round(t, 3), a])

# ── 0 · cold open: seven flash-cut hero moments, accelerating, then black
seg(0, .3, -1, -1)
hook = [(.3, 1.2, 99.3, 100.3, 1.4), (1.2, 2.0, 57.3, 58.4, .9), (2.0, 2.7, 123.8, 125.1, .8), (2.7, 3.3, 86.0, 87.8, .8),
        (3.3, 3.8, 67.3, 68.0, .8), (3.8, 4.2, 134.0, 135.2, .8), (4.2, 4.5, 111.0, 112.4, .9)]
for a, b, w0, w1, amp in hook: seg(a, b, w0, w1); punch(a, amp)
seg(4.5, 5.2, -1, -1)
# ── 1 · uncertainty, 2.2x
seg(5.2, 15.5, 1.6, 25.0)
punch(15.5, 1.1)
# ── 2 · curiosity
seg(15.5, 17.0, 25.0, 26.6); seg(17.0, 30.0, 26.6, 43.6); seg(30.0, 33.4, 43.6, 46.4); seg(33.4, 36.0, 46.4, 50.0)
punch(35.0, .8); punch(36.0, 1.5)
# ── 3 · process: beats locked to the narration (see vo placements)
seg(36.0, 40.8, 50.0, 57.5); punch(40.8, 1.2)
seg(40.8, 44.0, 57.5, 63.0)
seg(44.0, 48.5, 63.0, 65.0)                       # slow-motion hold on the sphere of cubes: anticipation
seg(48.5, 50.3, 65.0, 66.25); punch(48.5, .9)
seg(50.3, 51.9, 66.25, 67.5); punch(50.3, .8)
seg(51.9, 53.1, 67.5, 68.75); punch(51.9, 1.3)
seg(53.1, 54.4, 68.75, 70.0)
seg(54.4, 58.5, 70.0, 78.0); seg(58.5, 59.5, 78.0, 80.0)
punch(59.5, 1.3)
# ── 4 · creation: first climax on 'the foundations of what comes next'
seg(59.5, 63.0, 80.0, 88.0); seg(63.0, 68.0, 88.0, 94.5); seg(68.0, 72.0, 94.5, 100.0); seg(72.0, 77.0, 100.0, 110.0)
punch(72.0, 1.8); punch(77.0, 1.2)
# ── 5 · beyond today
seg(77.0, 85.3, 110.0, 122.5); punch(85.3, 1.2)
seg(85.3, 93.0, 122.5, 132.5); punch(93.0, 1.0)
seg(93.0, 98.5, 132.5, 138.0); seg(98.5, 100.5, 138.0, 139.95)
punch(100.5, 1.1)
# ── 6 · the crescendo montage (jump cuts, speed ramps), accelerating to a hard stop
wins = [(57.6, 1.2), (95.0, 1.6), (113.0, 3.6), (123.5, 1.5), (81.0, 3.0), (36.0, 1.2), (134.0, 1.5), (66.0, 1.0), (98.0, 1.5),
        (119.0, 3.0), (127.0, 1.4), (71.0, 2.0), (101.0, 2.0), (48.5, 1.0), (21.5, 1.2), (136.0, 1.2), (85.0, 3.0), (116.0, 3.3),
        (60.6, 1.2), (96.5, 1.6), (124.5, 1.4), (82.5, 3.0), (130.0, 1.4), (68.8, 1.0), (111.0, 3.2), (63.0, 1.0), (92.0, 1.8), (126.0, 1.4)]
durs = [2.0, 2.0, 1.5, 1.5, 1.5, 1.0, 1.0, 1.0, 1.0, 1.0, .75, .75, .75, .75] + [.5] * 8 + [.4] * 12
t = 100.5; i = 0
while t < 124.99 and i < len(durs):
    d = min(durs[i], 125.0 - t); w0, sp = wins[i % len(wins)]
    seg(t, t + d, w0, round(w0 + d * sp, 3)); punch(t, 1.0 if d >= 1 else (.85 if d >= .5 else .7)); t += d; i += 1
punch(125.0, 1.6)
seg(125.0, 126.3, -1, -1)
# ── 7 · restraint, then the reveal
seg(126.3, 129.0, 140.0, 141.0); seg(129.0, 133.9, 141.0, 142.0); seg(133.9, 136.5, 142.0, 142.45)
seg(136.5, 142.5, 142.5, 152.5); punch(136.5, 1.8); punch(142.5, 1.9)
seg(142.5, 150.0, 152.5, 160.0)

# ── voice (file, start T): the seg times inside each clip come from the silence map (src/vo_map.json)
VO = [["v01", 5.9], ["v02", 17.5], ["v03", 37.0], ["v04", 48.5], ["v05", 63.0], ["v06", 126.2], ["v07", 129.0], ["v08", 133.95], ["v09", 142.9]]

# ── on-screen lines (T). style ids as V1 plus 'slam' (single word). group builds the small ticker.
L = []
def line(id, style, text, a, b, **k): L.append(dict(id=id, style=style, text=text, **{"in": a, "out": b}, **k))
line("s1", "slam", "PREDICT.", 8.85, 9.95, size=170); line("s2", "slam", "DEBATE.", 10.2, 11.3, size=170); line("s3", "slam", "WAIT.", 11.65, 13.2, size=170)
line("w1", "wipe", "The curious.", 21.4, 23.4); line("w2", "wipe", "Impossible questions.", 23.9, 26.6)
line("s4", "slam", "IDEA.", 39.1, 40.2); line("s5", "slam", "FAIL.", 40.95, 42.2); line("s6", "slam", "LEARN.", 42.45, 43.9); line("s7", "slam", "REBUILD.", 46.05, 47.7)
line("q1", "slam", "QUESTION.", 48.6, 50.2, group="q"); line("q2", "slam", "EXPERIMENT.", 50.25, 51.8, group="q"); line("q3", "slam", "CREATE.", 51.85, 53.9, group="q")
line("w3", "wipe", "Possibilities are endless.", 56.6, 59.3)
line("k1", "stack", "Technology.", 63.1, 76.0); line("k2", "stack", "Education.", 65.8, 76.0); line("k3", "stack", "Creativity.", 68.6, 76.0)
line("d1", "drift", "Another question.", 79.0, 83.2); line("d2", "drift", "Another problem.", 85.8, 89.8); line("d3", "drift", "Another possibility.", 93.4, 97.4)
for k, (w, tt) in enumerate([("CODE.", 112.5), ("LEARN.", 113.5), ("DESIGN.", 114.5), ("CREATE.", 115.5), ("BUILD.", 116.5)]):
    pass
line("m1", "slam", "CODE.", 111.0, 112.0, size=210); line("m2", "slam", "TEACH.", 112.0, 113.0, size=210); line("m3", "slam", "DESIGN.", 113.0, 114.0, size=210)
line("m4", "slam", "COMPOSE.", 114.0, 115.0, size=210); line("m5", "slam", "CREATE.", 115.0, 115.75, size=210); line("m6", "slam", "BUILD.", 115.75, 116.5, size=240)
line("c1", "closing", "Build what comes next.", 144.8, 150.0)

tags = [dict(id="hook", n="00", label="Prologue", a=0.4, b=4.4), dict(id="uncertainty", n="01", label="Uncertainty", a=5.2, b=15.5),
        dict(id="curiosity", n="02", label="Curiosity", a=15.5, b=36), dict(id="process", n="03", label="The Process", a=36, b=59.5),
        dict(id="creation", n="04", label="Creation", a=59.5, b=77), dict(id="beyond", n="05", label="Beyond Today", a=77, b=100.5),
        dict(id="crescendo", n="06", label="What Comes Next", a=100.5, b=125), dict(id="manifesto", n="07", label="The Manifesto", a=126.3, b=150)]
out = dict(title="The Future Is Built, Not Predicted (V2 trailer)", bpm=120, fps=60, duration=DUR, chapters=v1["chapters"], tags=tags,
           map=M, punches=sorted(P), vo=VO, lines=L, fade={"in": 0.0, "out": 1.6})
json.dump(out, open(ROOT / "src/timeline.json", "w"), indent=1)
print(len(M), "map segments,", len(P), "punches,", len(L), "lines; montage ends", round(t, 2))
