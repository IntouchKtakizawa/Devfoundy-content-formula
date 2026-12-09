# Video formula — the 30-second DevFoundy film

Everything below marked **[verified]** is read from the code that produced the shipped render
(`examples/original-devfoundy-promo/src/{world,Overlay,config}.ts*`). **[recommendation]** is advice for reuse.

## Specification **[verified]**

1920×1080, 60 fps, 1800 frames (30.000 s), H.264 `yuv420p` CRF 16, AAC stereo 48 kHz, 16:9, MP4.
Tempo 120 BPM (0.5 s per beat). **Every scene boundary (4, 10, 18, 25, 30 s) sits on a beat; the four "hit points"
(4.0, 12.0, 18.0, 27.0 s) sit on score impacts** (per the header of `scripts/music.py`). The visual flashes are at
4.0, 12.1, 18.0 and 26.95 s — within a frame or so of the impacts; they were tuned by eye, not locked to the audio.

## Beat sheet **[verified]**

| Scene | Time | Place | What the camera does | On-screen text (kinetic) | Exit event |
|---|---|---|---|---|---|
| **S1 Opening** | 0–4 s | Dark stage, reflective floor | Slow dolly-in from a ¾ high angle (`z` 23 → 7), then a push through the mark | "Ideas deserve to become *reality.*" in at 2.05 s, out 3.35 s | Logo **iris-splits** (open 3.45–4.1); flash 4.0 |
| **S2 Innovation** | 4–10 s | Floating code editors, terminal, tokens, components, phone, graph, project browsers, UI chips, 46 floating primitives | Weave `z` −10 → −44 with ±roll, fov 34 | "Build." 5.0 · "Learn." 6.5 · "Innovate." 8.0 (≈1.35 s each) | Camera aims at the Academy window; panels fade out 10–11 s |
| **S3 Academy** | 10–18 s | Light Academy window (z −66), then a sphere of 54 course cards around (0, 0, −92) with a network | Window approach, **pass-through** (fades 12.1–12.55, flash 12.1), card explosion from 11.72 s, interior orbit, exit and look-back | Count-up to "54" + "published courses." from 12.5 s; list items 14.0 / 15.0 / 16.0; all out 17.45 | Whip 17.65–18.0; flash 18.0 |
| **S4 Vision** | 18–25 s | Tunnel of 12 gates (square frames + rings), 10 project screens, 190-node network, wireframe terrain, indigo atmosphere | Straight dolly `z` −121 → −170 with slow roll | "Technology with *purpose.*" 19.0–21.4 · "Education without *barriers.*" 22.0–24.45 | Everything converges on the mark |
| **S5 Finale** | 25–30 s | Second mark stage at z −216, ghost cards/screens spiralling in | Approach with fov 34 → 30, final key has `v: 0` so the camera glides to rest | "DevFoundy." 27.5 · "Building ideas. Creating opportunities." 28.5 · URL pill 29.0 | Mark assembles by 26.95 + flash; fade-out 29.6–30 |

## The formula **[verified structure / recommendation for reuse]**

1. **Hook (0–4 s): the mark, alone, beautifully lit.** One idea line appears in the last second and a half and
   leaves before the exit. The scene *ends with a physical event* (iris split) that carries the camera into the next world.
2. **Promise (4–10 s): what we make.** Floating, believable software. One word per beat; each word is a verb or a
   value. Keep the camera moving forward at constant intent.
3. **Proof (10–18 s): the product, with real data.** Reveal the real interface, then show scale as a 3D structure
   built from real items (54 real courses). Count up the number; list the three themes — nothing more.
4. **Vision (18–25 s): why.** Two sentences, each ~2.4 s, over abstract connectivity. No new claims.
5. **Finale (25–30 s): everything converges on the mark → wordmark → tagline → URL.** The URL arrives last and stays
   ≥ 1 s. The last 0.4 s fades out.

Text rules: ≤ 4–6 words per beat on screen (the S3 list is the maximum density), each line on screen ≥ 1.35 s,
leave 0.5 s of exit, and never put two lines on screen in the same place.

## Overlay timing table **[verified]** — `examples/original-devfoundy-promo/src/Overlay.tsx`

| Element | in | out | size (px) |
|---|---|---|---|
| S1 line | 2.05 | 3.35 | 86 |
| "Build." / "Learn." / "Innovate." | 5.0 / 6.5 / 8.0 | 6.35 / 7.85 / 9.45 | 250 / 270 (serif) / 250 |
| "54" count (ease-out-quart from 12.45 over 0.9 s) | 12.5 | 17.45 | 230 |
| "published courses." | 12.7 | 17.45 | 78 (serif italic) |
| List 01 / 02 / 03 | 14.0 / 15.0 / 16.0 | 17.45 | 58 |
| "Technology with purpose." | 19.0 | 21.4 | 134 |
| "Education without barriers." | 22.0 | 24.45 | 134 |
| "DevFoundy." | 27.5 | — | 176 |
| Tagline | 28.5 | — | 60 (serif) |
| URL pill | 29.0 | — | 31 (mono) |
| Chapter tags `02 Build` / `03 DevFoundy Academy` / `04 Vision` | 4.5 / 10.4 / 18.5 | 9.7 / 17.5 / 25.0 | 21 (mono) |

## Adapting the formula **[recommendation]**

* **Shorter cut (15 s):** hook 4 s → one proof scene 6 s → finale 5 s (this is what `templates/product-launch` does).
* **Different product:** swap S3's window for the product UI painter and the card sphere for a product-specific
  3D set piece built from real data; keep the beat positions.
* **New music:** copy `scripts/music.py`, keep boundaries on beats, place impacts on the flashes.
* Keep S1's mark reveal and S5's mark finale so every film opens and closes in the same way.
