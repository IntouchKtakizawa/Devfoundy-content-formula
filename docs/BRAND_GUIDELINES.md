# Brand guidelines (as implemented in the original film)

Status key: **[verified]** = read from code that rendered; **[recommendation]** = advice not yet exercised.

## Who DevFoundy is (owner-supplied copy)

From the original brief: *DevFoundy is an independent technology and education initiative focused on building
software, creating accessible learning opportunities and turning ambitious ideas into meaningful digital
experiences. DevFoundy Academy currently offers 54 published courses covering technology, programming, artificial
intelligence, education and learning design.*

Allowed claims are limited to that kind of statement plus what can be read from the real product. **Never** add user
numbers, accreditation, partnerships, testimonials or outcomes. The "54" in the film is not typed by hand: the film
throws if `public/data/courses.json` does not contain exactly 54 entries (`examples/original-devfoundy-promo/src/assets.ts`).

## Colour tokens **[verified]** — `components/brand/tokens.ts`

Per the comment in the original config these were lifted from the Academy's `tokens.css` and the studio palette.

| Token | Hex | Used for |
|---|---|---|
| `orange` | `#fb633e` | The mark's tile, accent words ("reality.", "Innovate."), URL pill square, chapter tag square |
| `orangeSoft` | `#ffb482` | Secondary warm accent ("barriers."), pulse colour in node networks |
| `blue` | `#3339a9` | Brand blue |
| `blueLight` | `#c0bbff` | Serif accent words on dark ("Learn.", "purpose.", "published courses."), tagline second half |
| `band` | `#292e93` | Placeholder gradient end |
| `night` | `#0d0c11` | Scene background, canvas fill |
| `night2` | `#1a191e` | Dark UI surfaces |
| `nightLine` | `#524e57` | Hairlines on dark UI |
| `cream` | `#f7f2e4` | Primary text on dark |
| `paper` / `surface` / `panel` | `#faf8f1` / `#fffdf6` / `#eeece3` | Light UI (the Academy window) |
| `ink` / `inkSoft` / `muted` / `line` | `#212023` / `#3a383d` / `#5c585b` / `#cbc7bc` | Text and rules on light UI |

School colours (course cover art, chips, node colours): `ai #ae9de9`, `programming #c7db7b`, `cs #8fb7ef`,
`creative #f398aa`, `professional #f2c36b`, `education #7fd1b9`.

Hard-coded in the original scene code (not in tokens — consolidate if you touch them): indigo `#8e92ff` (glow, rim
light, gates), `#0b0c26` (S4 background tint), `#9ea2ff` (S3 network lines), `#6f73f0` (terrain lines).

## Typography **[verified]**

| Role | Family | Weight / style | Tracking |
|---|---|---|---|
| Headlines, big words, wordmark | Helvetica Neue (`FONT_SANS`) | 800 (700 for list items) | −0.04 to −0.075 em, `line-height` 1.04 |
| Accent word / tagline | Iowan Old Style (`FONT_SERIF`), **italic** | 500 | −0.02 to −0.05 em |
| Labels, numerals, URL | system monospace (`FONT_MONO`) | 600 | +0.04 em (labels uppercase with +0.22 em) |

The house pattern is **bold grotesque + one italic serif accent word** in a contrasting colour:
"Ideas deserve to become *reality.*", "Technology with *purpose.*", "Education without *barriers.*".
The wordmark is "DevFoundy" followed by an orange full stop.

Fallback stacks are defined in `tokens.ts`. The fonts are **system fonts and are not shipped in this repo**; on a
machine without them the film renders with the fallbacks (different metrics — re-check line breaks and widths).

## The mark **[verified]** — `components/scene/logo.ts`

Per the code comment, built from the official SVG numbers: a 48×48 tile in `#fb633e` and four 6×36 bars at
0°/45°/90°/135° (an eight-spoke asterisk), scaled by `S = 0.075` world units per SVG unit (tile = 3.6 units).
Implementation details a future agent should know:

* The tile is four quadrant slabs (so the camera can fly *through* it) with `MeshPhysicalMaterial` (clearcoat 0.5, `envMapIntensity` 0.3, emissive = brand orange at 0.6). The emissive value was tuned so the lit tile reads about
  `(246, 91, 62)` against the target `(251, 99, 62)` after tone-mapping (measured on a rendered still).
* The bars use a lacquered near-black `#161517` in 3D (the SVG comment cites `#201f22`); the difference is intentional
  for contrast in the render.
* The repo contains **no logo image file**; the mark is reproduced procedurally. If a new asset is needed (e.g. a flat
  2D mark), `drawMark` in `components/scene/ui.ts` paints it on a canvas.

## Copy

Verified strings from the original film (use the same voice: short declaratives, full stops, no hype):

* "Ideas deserve to become reality."
* "Build." / "Learn." / "Innovate."
* "54 published courses." + "Technology and programming." / "Education and learning design." / "Accessible learning."
* "Technology with purpose." / "Education without barriers."
* "DevFoundy" / "Building ideas. Creating opportunities." / `https://devfoundyacadamy.is-cool.dev/`

## Rules **[recommendation]**

* One accent colour per line of type. Orange for energy words, light blue for knowledge words.
* Keep the mark's tile orange exact; do not tint it to match a scene — change the lighting instead.
* Dark stage by default; a light surface (the Academy window) is a *deliberate bright event* — see
  [`CREATIVE_DIRECTION.md`](CREATIVE_DIRECTION.md).
