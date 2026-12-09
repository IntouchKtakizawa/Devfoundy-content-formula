# DevFoundy carousel design system

Source of truth: the Academy site tokens (`academy/assets/css/tokens.css`). Implementation: `src/styles/system.css` and `src/styles/layouts.css`.

## Direction

Studio-quality and confident, in the register of Apple, Linear, Vercel and Stripe marketing: one idea per slide, large type, generous space, depth that comes from geometry and light rather than decoration. The brand's own idiom stays visible: heavy tight sans headlines, an italic serif second beat in lavender or blue, tracked mono labels, flat panels with a hard offset shadow, and the orange asterisk mark.

Depth is built from isometric slabs and blocks with lit top and side faces, perspective-tilted cards with hard offset shadows, extruded type, an extruded logo mark and a wireframe globe. It is deliberately not glassmorphism, neon glow or generic gradient blobs.

## Canvas and grid

- 1080 × 1350 px (4:5), exported at 1× (and 2× on request).
- 8 px spacing grid. Safe margin 88 px at the sides; chrome sits at 64 px from top and bottom.
- Instagram's profile grid crops the centre 3:4 of a 4:5 post, so slide 1 keeps everything inside the side margin.
- Every slide has the same chrome: lockup top-left, `NN / NN` counter top-right, progress ticks bottom-left, a swipe cue bottom-right (replaced by the final cue on the last slide).

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| night / night-2 | `#0d0c11` / `#1a191e` | Dark backgrounds, panels |
| paper / surface | `#faf8f1` / `#fffdf6` | Light backgrounds, cards |
| cream | `#f7f2e4` | Text on dark, hard shadows on dark |
| ink / ink-soft / muted | `#212023` / `#3a383d` / `#5c585b` | Text and lines on light |
| blue / blue-deep | `#3339a9` / `#292e93` | Accent on light, blue slide background |
| lavender | `#c0bbff` | Accent on dark and blue |
| orange | `#fb633e` | Brand mark, strike lines, primary button |
| schools | ai `#ae9de9`, programming `#c7db7b`, cs `#8fb7ef`, creative `#f398aa`, professional `#f2c36b`, education `#7fd1b9` | Category colour coding |

Themes: `night` (accent lavender), `paper` (accent blue), `blue` (accent lavender). Alternate themes across a carousel for rhythm; keep the first and last slides dark.

## Typography

| Role | Face | Size / tracking |
| --- | --- | --- |
| Display (hook) | Helvetica Neue 700 | 124–128 px, −0.048 em, line-height 0.94 |
| H1 / H2 | Helvetica Neue 700 | 112 / 96 px |
| Accent word | Iowan Old Style italic 400 | same size, last line set 4–10% larger |
| Mega number | Helvetica Neue 700 | 440 px, −0.07 em |
| Lead | Helvetica Neue 400 | 44 px / 1.24 |
| Body | Helvetica Neue 400 | 38 px / 1.34 |
| Labels, counters, URLs | SF Mono 500, uppercase, +0.12–0.16 em | 24 px (never below 22 px) |

Rules: one accent word per headline; headlines are broken by hand; no body text below 30 px.

## Components

- Chrome: wordmark `DevFoundy.` (orange full stop) plus mono `ACADEMY` badge, counter, ticks (active tick is 64 px wide in the accent colour), swipe arrow in a 56 px circle.
- Tile: 84 px high, 2 px border, 8 px hard offset shadow in the category colour.
- Button: orange, 96 px high, 2 px cream border, 10 px hard cream shadow.
- Card (3D): 380 × 490, school-colour cover with node graph, mono kind label, bold title, 16 px hard shadow plus a soft long shadow.
- Grain: 8.5 % overlay noise (seeded) to keep gradients from banding and to add a printed feel.

## 3D vocabulary

- Isometric projection: x scale 0.866, y scale 0.5 (0.42 for flatter stacks). Lit top (lighter, gradient), left face (−22–40 % black), right face (−42–60 %), a white specular edge along the top-left edges, and a blurred contact shadow.
- Extrusion: stacked copies offset diagonally and darkened with depth, a gradient front face and a hairline highlight.
- CSS 3D cards: `perspective: 2300px`, rig rotated about 12° / −20°, back cards pushed back on Z and offset up-left so only their cover colour shows.
- Light always comes from the upper left.

## Voice

Short sentences. No filler adjectives. Claims must be true on the day: 50+ courses is accurate (54 are published); do not imply certificates, jobs or outcomes the site does not offer. The URL is written exactly as the site's domain, including its spelling.
