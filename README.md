# DevFoundy Content Formula

The official, reusable production toolkit for DevFoundy's promotional video content: a deterministic
**Remotion + three.js** engine, the brand system, a runnable starter template, and the complete knowledge
from the first film (the 30-second DevFoundy launch trailer, 1920×1080 @ 60 fps, premium 3D camera work,
true motion blur, kinetic typography, original score).

> **Visual standard:** premium and dynamic, with real 3D movement — a moving camera through a lit 3D world,
> parallax, floating UI, kinetic type, motion blur. Never slideshows, static screenshots or template-looking
> gradients. Everything in this repo exists to make that standard repeatable.

**If you are a Claude agent, read [`CLAUDE.md`](CLAUDE.md) first.**

## Contents for Upload

- [README](contents-for-upload/README.md)
- [December 2026](contents-for-upload/december-2026/README.md)

## What is in here

| Path | What it is | Status |
|---|---|---|
| [`components/`](components/README.md) | The reusable engine, brand tokens, 3D scene parts, UI painters and kinetic-text components extracted from the original film | **Verified** — the original film re-rendered from these modules is byte-identical to the pre-refactor render (8 sampled frames) |
| [`examples/original-devfoundy-promo/`](examples/original-devfoundy-promo/README.md) | The full original 30 s film, now importing from `components/` | **Verified** — typechecks, stills render, a 3 s ranged render with audio encodes |
| [`carousel/`](carousel/README.md) | Config-driven Instagram carousel generator (HTML/CSS slide templates rendered to 1080×1350 PNG with Playwright), separate from the video engine | **Verified** — six-slide Academy carousel rendered; layout guard clean |
| [`templates/product-launch/`](templates/product-launch/README.md) | A small, runnable launch-film starter driven by one config file | **Verified to render** (stills reviewed); a starter, not a polished film — see its README for known rough edges |
| `templates/{feature-announcement,youtube-short,instagram-reel,educational-video,project-trailer}/` | Beat sheets and adaptation notes | **Specs only — not implemented, not rendered** |
| [`docs/`](docs/) | Creative direction, brand, formula, animation, technical reference, assets, workflow, templates, master prompt, QA checklist, lessons learned | Written from the source and the build history; every doc marks *verified* vs *recommended* |
| [`scripts/`](scripts/) | Stills renderer, contact-sheet builder, the score generator, doc path checker | **Verified** |

## Quick start

Requirements: Node ≥ 20 (developed on 26.x), npm, macOS recommended (the typography uses system fonts —
see [`docs/TECHNICAL_IMPLEMENTATION.md`](docs/TECHNICAL_IMPLEMENTATION.md#fonts)), Python 3 with `numpy` + `scipy`
for the score generator and `pillow` for contact sheets.

```bash
npm install
npm run typecheck

# 1. the starter template (no extra assets needed)
npm run still:launch -- 90 255 450 700 880       # PNGs in out/launch-stills/
npm run studio:launch                            # live preview
npm run render:launch                            # out/product-launch.mp4 (15 s)

# 2. the original film
python3 -m venv .venv && .venv/bin/pip install numpy scipy pillow
npm run still:original -- 100 200 603 700 1000 1790   # no score needed for stills
PATH="$PWD/.venv/bin:$PATH" npm run render:original   # generates the score (byte-identical WAV), then out/devfoundy-launch.mp4 (30 s, 8 sub-samples)
```

Project screenshots used inside the original film are **not** committed (see
[`docs/ASSET_LIBRARY.md`](docs/ASSET_LIBRARY.md)); labelled placeholders render in their place until you add them.

## Licensing and attribution (read before publishing anything)

* **No license file is included in this repository.** Adding one is the owner's decision. Until then, treat the
  code and docs as © DevFoundy, all rights reserved.
* **Remotion is not free for every organisation.** Remotion's license (checked in `node_modules/remotion/LICENSE.md`
  at version 4.0.549) is free for individuals, for-profit organisations with up to 3 employees, and non-profits;
  larger for-profit companies need a company license. Confirm DevFoundy's eligibility before commercial use.
* three.js (MIT) and the other dependencies keep their own licenses — see [`THIRD_PARTY.md`](THIRD_PARTY.md).
* The score is original, synthesised by `scripts/music.py` from scratch (no samples, no third-party material).
* Fonts (Helvetica Neue, Iowan Old Style) are macOS system fonts and are **not** redistributed here.

## Reference frames

Sample frames from the original film (no third-party imagery) live in
[`examples/original-devfoundy-promo/reference-frames/`](examples/original-devfoundy-promo/reference-frames/).
The rendered MP4 is deliberately not committed (≈58 MB build output); regenerate it with `npm run render:original`.
