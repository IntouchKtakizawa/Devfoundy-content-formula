# The Future Is Built, Not Predicted: DevFoundy manifesto film

A 160 s (2:40), 60 fps, 16:9 cinematic manifesto. One continuous procedural 3D world (three.js on the shared DevFoundy engine), kinetic typography in a 2D overlay, and an original procedural score. No narration, no stock footage, no AI-generated imagery.

Independent of the launch trailer and the December calendar: nothing outside this folder was changed except five `*:manifesto*` scripts in the root `package.json`. The shared `components/` engine and `scripts/music.py` are used as-is.

## Layout

| Path | What |
|---|---|
| `src/timeline.json` | Single source of truth: chapters, every on-screen line and its timing, impact and hit times, fade. Read by the film **and** the score. |
| `src/config.ts` | Typed view of the timeline (96 BPM; every chapter boundary falls on a bar line). |
| `src/world.ts` | The single `SceneWorld`: picks the active chapter, composes the grade, fires the radial impact flashes. |
| `src/chapters/c1..c6.ts` | The six chapters (each owns its group, lights and camera rig). `shared.ts` holds the point-cloud / spark / text-sampling helpers. |
| `src/Overlay.tsx` | Kinetic typography (2D only: opacity, 2D translate, clip/mask, letter-spacing). In-world text (`world` style) is drawn in 3D by chapters 2 and 6. |
| `scripts/score.py` | Deterministic numpy score, writes `public/audio/devfoundy-manifesto.wav` (git-ignored). |
| `scripts/render.mjs` | Chunked, retrying render + audio mux. `scripts/stills.mjs`, `scripts/sheet.py`: stills and contact sheets for QA. |

Chapters: 01 Uncertainty 0-25 · 02 Curiosity 25-50 · 03 The Process 50-80 · 04 Creation 80-110 (climax at 100 s) · 05 Beyond Today 110-140 · 06 The Manifesto 140-160 (logo lands at 152.5 s).

Brand: tokens, fonts and the 3D mark come from `components/brand/tokens.ts` and `components/scene/*` (orange `#fb633e`, blue `#3339a9`, night `#0d0c11`, cream `#f7f2e4`). Chapter 4 shows real DevFoundy UI (Academy, code editor, design tokens, course cards, StageWrite captures).

## Commands (from the repo root)

```bash
npm run studio:manifesto                 # Remotion Studio
npm run music:manifesto                  # regenerate the score (needs .venv with numpy + scipy)
node examples/devfoundy-manifesto/scripts/stills.mjs Manifesto out/manifesto/stills 12 60 100 152.6
.venv/bin/python examples/devfoundy-manifesto/scripts/sheet.py out/manifesto/stills out/manifesto/sheet.jpg 4 560
npm run render:manifesto                 # 1080p -> out/manifesto/DevFoundy-Manifesto_1080p.mp4
npm run render:manifesto4k               # 3840x2160 -> out/manifesto/DevFoundy-Manifesto_4K.mp4
```

Render env: `SUB` motion-blur sub-samples (default 8; stills 1), `CONC` browser concurrency (default 4; use 2 for 4K), `CHUNK` frames per chunk (default 600; 300 for 4K), `RESUME=1` reuse finished chunks, `CRF` (16), `GL` (`angle`). A range can be rendered with a third argument, e.g. `4720-4900`.

Run `music:manifesto` before any render that needs sound. Each Remotion bundle leaves about 550 MB in the temp folder; the scripts delete it, but check `df -h` before a 4K run.

## Determinism

No `Math.random`, `Date.now` or CSS animation: everything is a pure function of the frame (`mulberry32` seeds). Any frame renders identically alone or inside a chunk.

## Known limitations

See `PRODUCTION_REPORT.md` for the verified render results and open issues.
