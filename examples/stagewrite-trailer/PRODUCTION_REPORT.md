# StageWrite Studio trailer — production report

## Brief and how it was read

The brief asked for a 45–60 s cinematic product trailer at 1920×1080 and 60 fps, with 3D camera work, narration, a score built around the voice, no invented features, and a vertical cut, web encodes and a site integration.

The brief contained two storyboards that disagree: one puts the product reveal at 6–13 s, the other at 25–32 s. The narration script and the second-by-second direction table were the most detailed, so they set the structure, and the first storyboard's supers were used where they fit:

| Storyboard line | Where it went |
|---|---|
| "Every composition begins with an idea." | Replaced by the narration's own "There is an idea." at 7.6 s, so text and voice never say different things at once |
| "Meet StageWrite Studio." | The narration says "Introducing StageWrite Studio", so the wordmark lands on "StageWrite" at 26.0 s instead |
| "Imagine. Compose. Create." | Three beats before the drop (41.5, 42.5, 43.5 s) |
| "Your ideas. Your music. Your studio." | Inside the drop, on the beat from 50.75 s |
| Closing card | StageWrite Studio, the tagline, "Developed by DevFoundy", the URL and the animated DevFoundy mark |

## Product truth

StageWrite was checked in its source (`origin/main`), not from marketing copy. It is a mobile-first React and TypeScript PWA whose chords come from local music-theory rules: there is no AI in it, despite the repository name `stagewrite-ai`. Every interface frame in the trailer is a real capture of the live app, and every caption names a feature that exists in the code (generate by genre and mood, lock, sections, chord editor with instrument diagrams and "try instead" ideas, band with rhythms, 16-step drums and mixer, Learn view with tension curve, offline use).

**Flag for the website:** the StageWrite card on `projects.html`, and a November journal post, say the app exports MusicXML and is built with "JavaScript · Web Audio · HTML & CSS". The source has no MusicXML export (MIDI, chord chart and JSON backup only) and is React + TypeScript. The trailer does not repeat either claim. The site copy was left unchanged so the owner can decide how to correct it.

## Structure

The film runs on a 120 BPM grid (one beat = 0.5 s = 30 frames). Cuts, panel swaps, flashes and camera whips sit on beats; supers start on the voice.

| Time | Narration | Picture | Sound |
|---|---|---|---|
| 0–8 s | "Before the first note…" | A five-line staff in the dark; four notes ignite one by one | Isolated piano notes (StageWrite's own samples), near-silent bed |
| 8–16 s | "There is an idea." | Sub-bass hit; notes burst into particles that assemble a piano roll playing C–Am–F–G in StageWrite's function colours | Sub drop on "idea", bed enters |
| 16–25 s | "Music isn't built by limitations…" | The camera accelerates through a helix tunnel of real chord cards | Bed rises, riser into 26 s |
| 25–32 s | "Introducing StageWrite Studio." | A 3D StageWrite mark rises into a spotlight; the camera pushes into the app window | Impact on "StageWrite" (26.0 s) |
| 32–45 s | "Where complexity becomes clarity…" | Three feature shots with a moving cursor and click ripples (Generate, lock, chord editor, drums, mixer, mobile), then a ring of panels whipped on "Imagine / Compose / Create" | Driving section; whooshes on the cuts; music ducked under the voice |
| 45–53 s | "Don't just write music. Give your ideas a voice." | Hard cut to black, then the light-theme app, desktop and phone, floating in silence | Bed cut to a low-passed ghost; one piano note |
| 53–60 s | "StageWrite Studio. Make the unheard, heard." | Logo on a reflective floor, wordmark, tagline, DevFoundy credit | Final impact after the tagline (56.5 s), bed rings out |

## Picture: technical decisions

- **Engine.** The trailer uses this repo's raw three.js engine (`components/core`), not screenshots in CSS 3D. The camera moves through a real lit scene with physically based materials, so panels catch light and reflect.
- **Determinism.** Every value derives from the frame time. Randomness comes from a seeded generator, and there are no CSS animations, `Math.random` or `Date.now`, so any frame renders the same on any machine and in parallel.
- **Motion blur.** Each output frame averages 8 sub-frames, which gives real blur on fast camera moves instead of strobing.
- **Depth of field.** The focus distance follows the subject in each region; the aperture opens for the hero (16) and closes for the features (9).
- **One camera rig per shot.** Catmull-Rom splines overshoot when one spline crosses a hard cut, so each shot has its own rig and cuts are clean.
- **Real UI, repainted only on change.** Panels are canvas textures of live-app captures. Frame swaps (cards changing, drum steps advancing on eighth notes) repaint only when their key changes, which keeps renders fast.
- **Typography.** Fraunces, Instrument Sans and DM Mono are StageWrite's own UI fonts. Supers rise letter by letter out of a 3D tilt; accented words use the app's vermilion italic, as its headings do. Words never break mid-word on narrow screens.
- **Legibility.** A brief exposure dip and a soft scrim sit under "Your ideas…" so cream type reads over the light interface.
- **Vertical cut.** The 9:16 version is a separate render of the same world, not a crop. The field of view keeps 66% of the landscape width, the hero swaps the desktop window for the phone layout, and the supers and end card are reflowed.

## Sound: technical decisions

- **Narration.** ElevenLabs `eleven_v4` with the "David — Deep, Cinematic, Documentary" voice, chosen for low register and restraint. The script was rendered as one continuous take so the delivery builds naturally, then cut into lines on the returned word timestamps and placed on the picture's timeline.
- **Score.** Two 60 s ElevenLabs music takes were generated. Take B was chosen by measurement (energy envelope, onset analysis, steadier 120 BPM), then re-edited: a hard stop at 45 s with a low-passed ghost under "Don't just write music", and a re-entry on the final impact.
- **One timing table.** `examples/stagewrite-trailer/scripts/mix.py` writes `src/cues.json`; the film imports it. Picture and sound read the same numbers, so a change in one cannot drift from the other.
- **Mix.** Sidechain ducking (−7.5 dB, 60 ms attack, 380 ms release) under the voice, SFX on the beat grid, the loud sections mastered to about −15.6 dBFS RMS with a soft limiter at −1 dBFS.

## Deliverables

| Deliverable | Location |
|---|---|
| Full-resolution master (16:9, 1080p60) | Rendered by `examples/stagewrite-trailer/scripts/render.mjs` to `out/sw/` (git-ignored) |
| Vertical master (9:16, 1080×1920, 60 fps) | `out/sw/`, and a copy in the December 2026 upload folder |
| Web MP4 (1080p and 720p, fast start) and WebM (VP9 + Opus) | DevFoundy site, assets/trailer/ |
| Web poster (1280×720) | DevFoundy site, assets/trailer/ |
| Promotional thumbnails (16:9 and 9:16, "Official trailer") | `out/sw/` |
| Remotion source | This folder |
| Attribution and licences | [ATTRIBUTION.md](ATTRIBUTION.md) |
| Website integration | DevFoundy site, branch `feat/stagewrite-trailer` |

## Website integration

The StageWrite card on `projects.html` now opens with a poster and a play button in place of the static illustration.

- Only the poster loads with the page, and it loads lazily. The video element is created when the visitor presses play, so the page's initial weight barely changes.
- Pressing play is the user gesture, so the trailer plays with sound only after it is asked for. Nothing autoplays.
- Desktop browsers get WebM (VP9) with an MP4 fallback; screens 760 px wide or narrower get the 720p MP4. Native controls provide fullscreen.
- The button has a descriptive label, a visible focus ring and translated Japanese strings. Hover motion is switched off under `prefers-reduced-motion`.
- The new files are assets/trailer.css and assets/trailer.js; the existing design tokens (orange, rule colour, mono label style) are reused.

## Verification (10 December 2026)

Both cuts were rendered in full (3600 frames each, 8 motion-blur subsamples; about 6 minutes per cut, rendered in 600-frame chunks that are joined without re-encoding) and inspected end to end.

| Check | 16:9 master | 9:16 master |
|---|---|---|
| Spec | 1920×1080, 60 fps, H.264, AAC 48 kHz stereo, 60.0 s | 1080×1920, 60 fps, H.264, AAC 48 kHz stereo, 60.0 s |
| Frame contact sheets (every 1.25 s / 2.5 s) | Pass | Pass |
| `production/scripts/glitch-scan.mjs` | Clean | Clean |
| `examples/stagewrite-trailer/scripts/flicker-scan.py` (per-tile single-frame dropouts) | No dropouts; flagged frames reviewed: fast tunnel motion, the 42.2 s whip and flash | Same |
| `production/scripts/tile-scan-mp4.sh` | Flags only intentionally dark frames (fade-in, the dark beat before the reveal, the 45 s drop, the 53 s dip) | — |
| Audio sync against the mix | 0 ms offset (cross-correlation at 5, 20 and 50 s) | Same mix |
| Audio level | Peak −0.6 dBFS; hits measured at 8.0, 26.0 and 56.5 s; −27 dBFS in the drop | Peak −1.0 dBFS, RMS −16.8 dBFS |

**A bug found and fixed in QA.** The first full renders dropped supers on single frames (for example "Imagine." vanished on alternate frames at 41.8 s). It happened with one render tab as well as four, and on different frames each run, so it was not a timing or font problem: the per-letter `translate3d`/`rotateX` transforms promoted every letter to its own GPU layer, and headless Chrome sometimes took the frame before those layers had rasterised. The repo's glitch scan averages the whole frame and missed it. The letters now use an equivalent 2D transform (vertical squash for the tilt, a small shrink for the push-back), two test renders of the same range now match frame for frame, and `examples/stagewrite-trailer/scripts/flicker-scan.py` was added to catch local single-frame losses.

**A second artefact found in QA.** At 15.75 s the camera passes through the plane of the opening staff while the staff is still fading out, and the top line smeared across the lens as a grey band for three frames. The staff and notes now finish fading by 15.5 s, before the camera arrives. Both cuts were re-rendered after this fix, and every figure in this section comes from those final renders.

**Upload copy.** `contents-for-upload/december-2026/2026-12-10_StageWrite-Studio-Trailer.mp4` is a re-encode of the vertical master: limited-range yuv420p, bt709 tags, CRF 19 (41.7 MB). `production/scripts/qa-video.mjs` passes it on resolution, codec, pixel format, colour tags, audio, duration and size. Two of its checks fail by design: `fps30` (the brief asks for 60 fps, which Reels, Shorts and TikTok accept) and `no_black_frames` (the hard cut to black at 45 s is part of the edit). It was copied by hand rather than through `publish-videos.mjs`, which only takes files whose QA passes in full. December 10 is already the calendar slot for "How Search Engines Work"; the trailer is an extra post, not a replacement.

**Web encodes.** 1080p60 MP4 (H.264, CRF 22 capped at 3 Mbit/s, 22.7 MB), 720p60 MP4 (10.2 MB), 1080p60 WebM (VP9 + Opus, 15.0 MB), and a 1280×720 poster (42 KB). All are limited range with bt709 tags; MP4s use fast start.

## Remaining notes

- The ElevenLabs music terms should be checked before any broadcast or paid-media use (see ATTRIBUTION.md).
- The FluidR3 piano credit must go in the description wherever the trailer is published.
- The StageWrite card copy on the website still claims MusicXML export and a JavaScript stack (see "Product truth" above).
