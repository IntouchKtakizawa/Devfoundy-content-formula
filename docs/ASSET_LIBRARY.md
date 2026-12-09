# Asset library

Every asset of the original film, where it comes from, and whether it may be redistributed from this public repo.
**[verified]** = checked in this session.

| Asset | Origin | In this repo? | Rights / how to obtain |
|---|---|---|---|
| **The DevFoundy mark (3D)** | Procedural (`components/scene/logo.ts`) from the mark's SVG proportions | Yes (code) | DevFoundy brand. No logo image file is stored here. |
| **Colours, type scale** | `components/brand/tokens.ts` | Yes | DevFoundy brand |
| **Floating UI content** (editors, terminal, tokens, component board, graph, Academy window, phone/browser frames) | Painted with Canvas2D (`components/scene/ui.ts`); the code samples in the editors are original snippets | Yes (code) | Original |
| **Course cover art + 54 course cards** | Painted by `drawCover` / `drawCourseCard` (a port of the Academy's cover art, per the original build) from real data | Yes (code) | DevFoundy Academy content |
| **`courses.json`** — 54 published courses (`id`, `code`, `title`, `school`, `track`) | Exported from the Academy catalogue during the build | **Yes** — `examples/original-devfoundy-promo/public/data/courses.json` (≈12 kB) | DevFoundy's own catalogue metadata. Counts by school **[verified]**: education 40, programming 5, ai 4, cs 3, professional 1, creative 1 |
| **Project screenshots** (`debateai.png`, `jarvis-ai.jpg`, `kineticform.png`, `openbridge.png`, `stagewrite-ai.png`) | Copied from the owner's local project folders; used in the S2 browsers/phone, S4 project screens and S5 ghosts | **No** (public repo; redistribution rights not established, and product UIs can contain personal or workspace names) | Place your own at `examples/original-devfoundy-promo/public/img/<same filenames>` (git-ignored). Missing files fall back to a labelled placeholder |
| **Score** (`devfoundy-theme.wav`, 30 s, 48 kHz stereo, −1 dBFS peak) | **Original**, synthesised by `scripts/music.py` (numpy/scipy only: no samples, no third-party material) | **No** (5.5 MB build output) — regenerate | `npm run music:original`. **[verified]** regenerating yields a byte-identical WAV (SHA-1 `56d265c7…`). Seeded RNG (`default_rng(7)`) |
| **Sound effects** | None separate. Impacts, risers, whooshes and reverse cymbals are synthesised inside `music.py` | — | Original |
| **Fonts** | Helvetica Neue, Iowan Old Style (macOS system fonts) | **No** | Licensed to Apple/their foundries; not redistributable here |
| **3D models** | None imported. All geometry is primitives (boxes, rounded boxes, tori, spheres, icosahedra) | — | — |
| **Textures** | All procedural (canvas gradients: glow, floor alpha, grid, light shaft, card faces) | Yes (code) | Original |
| **Backgrounds / HDRI** | Procedural PMREM "studio" (`buildEnvironment`) | Yes (code) | Original |
| **Generation prompts** | **None.** No generative-AI images, video or audio were used in the original | — | — |
| **Reference frames** | Stills rendered from the film (no third-party imagery) | Yes — `examples/original-devfoundy-promo/reference-frames/` | Derived from the above |

## Music: how the score is built **[verified]** (`scripts/music.py`)

120 BPM, a chord loop of one chord per 2 s bar (`Am F C G …`) with a `Cmaj9` voicing available; instruments are synthesised
(kick, clap, hat, pluck arp, FM bell, detuned-saw pad, sub bass, vibrato lead) plus fx (noise riser, reverse cymbal, impact,
whoosh), sidechain "pump" from the kick, algorithmic reverb + dotted delay, `tanh` glue, 28 Hz high-pass, fades
(0.05 s in / 0.55 s out), normalised to −1 dBFS. Section boundaries at 4, 10, 18, 25 s; impacts at 4, 12, 18, 27 s.
It was checked objectively (duration 30.0 s, peak −1.0 dBFS, per-second RMS rising from 0.04 to ≈ 0.2–0.29) and **not**
auditioned by a person. To retime for a new cut, change the arrangement section and keep impacts on visual hit points.

## Adding assets **[recommendation]**

* Keep binaries out of git unless small and redistributable; document provenance in this file.
* Prefer procedural assets (they stay crisp at any camera distance and are deterministic).
* For third-party music, record the licence text and source URL here; for Creative-Commons tracks note DRM/Content-ID claims
  that may affect the platform you publish on.
