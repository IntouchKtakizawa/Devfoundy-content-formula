#!/usr/bin/env python3
"""deliverables/what-if-internet-disappeared.srt from the SAME phrase rules as src/subtitles.ts (keep in sync)."""
import json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
tl = json.load(open(R / "src/timeline.json"))
ends = re.compile(r"([.!?…]|\.\.\.)$"); soft = re.compile(r"[,;:]$")
cues = []
for sc in tl["scenes"]:
    cur = []
    def flush():
        global cur
        if cur: cues.append([cur[0][1] - 0.04, cur[-1][2] + 0.28, " ".join(w[0] for w in cur)]); cur = []
    for w in tl["words"][sc["id"]]:
        cur.append(w)
        if ends.search(w[0]) or (soft.search(w[0]) and len(cur) >= 4) or len(cur) >= 7: flush()
    flush()
for i in range(len(cues) - 1): cues[i][1] = min(cues[i][1], cues[i + 1][0] - 0.01)
def ts(s): s = max(0, s); return "%02d:%02d:%02d,%03d" % (s // 3600, s % 3600 // 60, s % 60, round((s % 1) * 1000) % 1000)
out = R / "deliverables/what-if-internet-disappeared.srt"
out.write_text("\n".join(f"{i+1}\n{ts(a)} --> {ts(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues)))
print(len(cues), "cues ->", out)
