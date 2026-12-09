# DevFoundy short-form production (December 2026)

Vertical (9:16, 1080×1920, 30 fps) Remotion films + Instagram carousels, built on the repo's brand tokens and easing maths.
Everything here is deterministic: a frame is a pure function of film time. Authoring rules: [docs/AUTHORING.md](docs/AUTHORING.md).

| Path | What |
|---|---|
| `src/kit/` | Reusable vertical kit: `VideoFrame` (backdrop, score, flash, brand line), `Scene` transitions, CSS-3D `World`/`Plane` camera, `Kinetic` type, `Panel`/`Cell`/`Chip` parts, `EndCard`, `Floaters` |
| `src/videos/dNN-<Slug>.{tsx,meta.json}` | One film each; `meta.json` also drives the procedural score (tempo, key, mode, impact and tick times) |
| `scripts/audio.mjs` | Original synthesised score + SFX per film → `public/audio/dNN.wav` (git-ignored, regenerated on render) |
| `scripts/render-videos.mjs` | `node production/scripts/render-videos.mjs d03` → `out/videos/<date>_<slug>.mp4` (H.264 CRF 20, yuv420p, bt709, AAC 192 k) |
| `scripts/qa-video.mjs` | Automated gate: ffprobe spec, audio peak/RMS/silence, black frames, 12-frame contact sheet → `out/qa/` |
| `scripts/stills.mjs`, `scripts/sheet.py` | Fast visual QA: stills at given seconds + contact sheets |
| `scripts/build-content.mjs` | Captions, calendar and merged sources from `content/` |
| `content/` | `calendar.json`, `CALENDAR.md`, `scripts/` (per-film research scripts), `sources/` + `sources.md`, `captions/`, `carousels/INDEX.md` |
| `../carousel/` | Config-driven carousel generator (1080×1350 PNG) and the December carousels in `output/dec26-*` |
| `../contents-for-upload/december-2026/` | **MP4 only.** The finished, QA-passed videos for manual upload |

## Commands
```bash
python3 -m venv .venv && .venv/bin/pip install numpy scipy pillow     # once (QA + contact sheets)
npm install
node production/scripts/stills.mjs d03 2 8 14 20                       # stills → out/stills/d03/
node production/scripts/render-videos.mjs d03                          # CONC=3 to change render concurrency
node production/scripts/qa-video.mjs out/videos/2026-12-03_Why-Hexadecimal.mp4
node production/scripts/build-content.mjs
npm run prod:studio                                                    # Remotion Studio with every film
```

## Environment notes (verified on the production machine)
* Remotion's downloaded `chrome-headless-shell` never loaded the root component here; renders use system Google Chrome
  (`CHROME_PATH` overrides; see `scripts/_env.mjs`). The existing repo scripts (`npm run render:*`) are unchanged.
* The Remotion-bundled ffmpeg has no `volumedetect`/`blackdetect`/`fps`/`scale` filters, so QA decodes audio to WAV and frames to JPEG and
  measures them in Python (numpy/Pillow).
* Per-run entry files (`scripts/_entry.mjs`) register only the requested films so unfinished films can't break other renders.
* Typical cost: a 30 s film renders in ~80 s at concurrency 3–4 (CSS-3D); stills take ~0.3 s.
