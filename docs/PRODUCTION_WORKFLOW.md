# Production workflow

How the original film was made, as a repeatable loop. **[verified]** = done in the original build; **[recommendation]** = advice.

## 0. Brief and inspection **[verified]**

1. Capture the brief verbatim (see [`MASTER_GENERATION_PROMPT.md`](MASTER_GENERATION_PROMPT.md)): scenes, exact on-screen text, URL, format.
2. **Inspect the real product before designing**: the DevFoundy site, the Academy (light and dark themes), brand tokens, existing
   project screenshots. The original captured reference screenshots (home, courses, dark theme) and lifted tokens from the
   Academy's `tokens.css`. The film's content comes from real data (the published course list), never from memory.
3. Decide the honest claims list up front (what can be said, what cannot).

## 1. Concept and storyboard **[verified]**

One camera rail through one world; assign each scene a place, a camera move, a text beat and an exit event. Map beats to a
tempo (the film used 120 BPM so scene boundaries fall on beats) and pick 3–4 hit points. See [`VIDEO_FORMULA.md`](VIDEO_FORMULA.md).

## 2. Build in this order **[verified]**

1. **Pipeline + one stage** — mark on a floor, lit, rendering deterministically. Prove a still renders.
2. **Camera rail** — keys for the whole film with placeholder worlds; scrub it with stills.
3. **Scene worlds**, S1 → S5, each with its entrance formulas tied to camera arrival.
4. **Overlay typography** against the real frames.
5. **Grade pulses** on hit points.
6. **Score** from `scripts/music.py`, retimed to the beats.

Use `subsamples: 1` for everything until the final render.

## 3. The review loop **[verified]**

```bash
npm run still:original -- 237 700 720 730 760 …                 # ~1 s/frame
.venv/bin/python scripts/contact-sheet.py out/stills out/sheet.png 237 700 720 730 760 830 900 960 1010
```

Open the sheet, **look at it**, write down every weakness (clipping, collisions, dead frames, over/under-exposure, awkward type,
mood), fix, re-render the same frames. Review ±8 frames around each scene boundary and each flash — most defects are there.
Measure rather than eyeball where possible (the mark tile colour was sampled from a still and tuned until it read `(246, 91, 62)`
vs the target `(251, 99, 62)`).

## 4. Draft render → final render → verification **[verified]**

```bash
npm run render:original            # regenerates the score, then K = 8, CRF 16, audio on
npx remotion ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration,pix_fmt -of compact out/devfoundy-launch.mp4
```

Expected: `h264`, 1920×1080, `60/1`, 1800 frames, 30.000 s, `yuv420p`; audio `aac`, 48000 Hz, ≈ 30.016 s.
Then **extract frames from the MP4** (not the stills) at scene boundaries and look again:

```bash
npx remotion ffmpeg -v error -y -ss $(python3 -c "print(603/60)") -i out/devfoundy-launch.mp4 -frames:v 1 out/mp4/f0603.png
```

(That check caught a real defect in the original: dark notches cut into the Academy window — see lessons.)

## 5. Delivery **[verified for the original, recommendation for reuse]**

* Keep a copy of the MP4 in the project's `out/` and in the owner's delivery folder; do **not** commit it to git.
* Do not publish, upload or push anything without the owner's explicit authorisation.
* Final report to the owner: what changed, verification results, remaining issues. State what was not verified
  (e.g. the score was not auditioned; only objective checks were run).

## 6. Publication checklist **[recommendation]**

Licence check (Remotion eligibility; music rights; screenshots), claims check against the honesty rules, correct URL,
captions/alt text for the platform, platform loudness targets, thumbnail from a reference frame.

## Time budget guide **[observed, not a promise]**

Rendering is cheap (stills ≈ 1 s, whole film a few minutes); design iteration is the expensive part. Budget the time for
the review loop, not for rendering.
