#!/usr/bin/env python3
"""Build src/timeline.json from audio-src/words.json: scene windows, narration offsets, global word times.
Order: s1 cold open -> title card -> s2..s9 (1.6 s breathing gap) -> silence -> DevFoundy Originals outro."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
W = json.load(open(R / "audio-src/words.json"))
N = json.load(open(R / "audio-src/narration.json"))
titles = {s["id"]: s["title"] for s in N["scenes"]}
ids = [f"s{i}" for i in range(1, 10)]
GAP, LEAD = 0.8, 0.8
scenes, words = [], {}
vo = 1.2
a = 0.0
title = None
for k, sid in enumerate(ids):
    dur = W[sid]["duration"]
    if sid == "s2":
        title = {"a": round(scenes[-1]["b"], 3), "b": round(scenes[-1]["b"] + 4.2, 3)}
        a = title["b"]
        vo = a + LEAD
    if sid not in ("s1", "s2"):
        a = scenes[-1]["vo"] + scenes[-1]["voDur"] + GAP
        vo = a + LEAD
    sc = {"id": sid, "title": titles[sid], "a": round(a, 3), "vo": round(vo, 3), "voDur": dur}
    scenes.append(sc)
    words[sid] = [[w, round(vo + s, 3), round(vo + e, 3)] for w, s, e in W[sid]["words"] if "[" not in w]
    if sid == "s1":
        scenes[-1]["b"] = round(vo + dur + 0.5, 3)   # fade to black over the title
    if k > 0 and sid != "s2":
        scenes[-2]["b"] = round(a, 3)
last = scenes[-1]
silence = 2.2
outro = {"a": round(last["vo"] + last["voDur"] + silence, 3)}
outro["b"] = round(outro["a"] + 4.6, 3)
last["b"] = outro["a"]
total = outro["b"]
# s1.b stays at its own value, scene s2 a = title.b; scenes[0].b already set
json.dump({"fps": 30, "duration": total, "scenes": scenes, "title": title, "outro": outro, "words": words}, open(R / "src/timeline.json", "w"), indent=1)
for s in scenes: print(s["id"], "a=%.1f b=%.1f vo=%.1f" % (s["a"], s["b"], s["vo"]))
print("title", title, "outro", outro, "total %.1f s = %d frames" % (total, round(total * 30)))
