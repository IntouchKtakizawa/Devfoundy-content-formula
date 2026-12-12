# Production report: The Future Is Built, Not Predicted

Measured on an M1 Pro, 16 GB, 2026-12-12. Renders live in `out/manifesto/final/` (git-ignored).

## Verified

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| 1080p full render (SUB=8, CONC=4, 600-frame chunks) | 931 s; H.264 1920x1080, 60 fps, 9600 frames, 160.000 s; AAC 48 kHz stereo 160.000 s |
| 4K full render (SUB=8, CONC=2, 300-frame chunks) | 1431 s, no chunk retries; H.264 3840x2160, 60 fps, 9600 frames, 160.000 s; AAC 48 kHz stereo; 2.5 GB; peak render RSS about 2.2 GB |
| Stills of all six chapters, contact sheets | reviewed (`contact_1080p.jpg` samples 24 moments from the final 1080p MP4) |
| 4K overlay sharpness | inspected a 4K crop: type is crisp, not upscaled |
| Section render with audio across a chapter transition (frames 4720-4900) | A/V stream lengths match |
| Score | 160.00 s, peak -1 dBFS; impacts at 25/50/80/100/110/122.5/140/152.5 s measured 5-10 dB above the preceding 0.1 s RMS; 49.5 s gap then 50 s hit |
| Black-frame scan of the final MP4s | see "Remaining issues" |

One real bug was found by that scan and fixed: the planet atmosphere shader in chapter 5 produced NaN (`pow` of a slightly negative value), which bloom spread across about 30 frames (122.5-132 s). Clamped; the second 1080p render and the 4K render are free of it.

## Remaining issues (honest list)

1. **Isolated black frames from the renderer.** A frame-difference scan finds 2 fully/partly blank frames in the 1080p file (3001 and 4456, one of them a partly tiled frame) and 6 in the 4K file (1240, 2016, 2052, 3601, 4501, 8401), each lasting 1/60 s. They are at different indices in different renders, so this is non-deterministic headless-Chrome behaviour, not a scene bug; three of the 4K ones fall on the frame after a chunk start. They are visible only as a single-frame flash at full speed. Not repaired. Repair path: render the affected frame range alone with `render.mjs <comp> <out> a-b` and re-join, or keep the chunks (the script currently deletes them) and re-render only the bad chunk with `RESUME=1`.
2. **Audio was never auditioned by a person.** It is procedural and was verified only objectively (length, peak, level around the sync points). Treat the mix, balance and taste as unreviewed.
3. **Chapter 4 climax (100-102 s)** is close to white-out for about two seconds, and the end wide shot of the atrium reads slightly magenta (orange glow over indigo light). Chapter 3's ziggurat is a squat stepped drum. Chapter 5's canyon towers are large and close to camera at the start of the flight; the globe's land dots are quite dim.
4. Chapter-4 UI panels use DevFoundy's own StageWrite captures from `examples/stagewrite-trailer/public/img/`. Those PNGs are git-ignored and copied in locally; a fresh clone needs them copied again (otherwise the panels fall back to a placeholder).
5. The 4K file is 2.5 GB (CRF 16). Re-encode for delivery if size matters.
6. Nothing was committed, pushed or published. The user's uncommitted edits under `production/` were not touched; the only shared file changed is `package.json` (six scripts).
