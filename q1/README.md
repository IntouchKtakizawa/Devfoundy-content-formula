# DevFoundy Q1 2027 video program (Jan-Mar)

Remotion + three.js engine for 90 shorts (1080x1920, 60 fps) and 9 long-form (1920x1080, 60 fps). Narration: ElevenLabs
(voice `FP5ozBegoElgI6fLjXDM`, model `eleven_multilingual_v2`; mp3s are committed in `q1/audio/`, so rendering needs NO ElevenLabs key or credits).

## Render on your Mac
```bash
git clone https://github.com/IntouchKtakizawa/Devfoundy-content-formula.git && cd Devfoundy-content-formula
git checkout feat/q1-2027
npm ci
python3 -m venv .venv && .venv/bin/pip install pillow numpy      # only for QA contact sheets
node q1/scripts/gen-registry.mjs                                   # registers films + measured narration timings
node q1/scripts/narration.mjs s001 && node q1/scripts/mix.mjs s001 # mp3 -> aligned timing + final audio mix (per film; repeat per id)
node q1/scripts/render.mjs s001                                    # -> q1/out/<date>_<slug>.mp4   (~80 s per 29 s short on an 8-core M-series)
node q1/scripts/qa.mjs q1/out/2027-01-01_Every-App-Starts-Empty.mp4
```
Render several: `node q1/scripts/render.mjs s001 s002 s003`. Preview frames: `node q1/scripts/still.mjs s001 2 8 14`.
Requires Node >= 22 and Chrome-headless-shell (downloaded by Remotion). Do not run two renders at once.
Authoring guide: `q1/AUTHORING.md`. Fact sheets: `q1/research/`. Calendar: `q1/CALENDAR.md`.
