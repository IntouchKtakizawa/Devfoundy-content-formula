# DevFoundy carousel generator

Config-driven Instagram carousels. You write one JSON file (topic, slides, visual direction); the module renders each slide from HTML/CSS templates with Playwright into 1080 × 1350 PNGs, checks the layout, and writes a preview and caption. Static images only: no video, no animation.

This module is self-contained. It does not touch, import or replace any video generation code, which lives elsewhere (the Remotion `devfoundy-promo` project). A future `video/` module can sit beside `carousel/`.

## Quick start

```bash
cd carousel
npm install
npm run academy                          # renders campaigns/academy-intro
node src/cli.mjs build <config.json>     # any carousel
node src/cli.mjs build <config.json> --scale 2   # also write @2x/ (2160 × 2700)
node src/cli.mjs build <config.json> --only 3    # re-render slide 3 only
node src/cli.mjs new my-post --type insight      # scaffold from a template
```

Requires Node 20+ and a Chrome/Chromium. It uses macOS Google Chrome by default; set `CHROME_PATH` to use another binary, or run `npx playwright install chromium` and unset it.

Output goes to `output/<id>/`:

| File | What |
| --- | --- |
| `01-hook.png` … `NN-*.png` | Slides, 1080 × 1350, zero-padded in swipe order |
| `@2x/` | Optional 2160 × 2700 versions (`--scale 2`) |
| `preview.html` | Swipeable preview plus contact sheet |
| `preview.png` | Flat contact sheet of every slide |
| `caption.txt` | Paste-ready caption and hashtags |
| `caption.md` | Caption plus alt text per slide |
| `qa-report.json` | Layout-guard results |
| `html/` | The rendered slide pages (git-ignored) |

## Config schema

```jsonc
{
  "id": "academy-intro",            // kebab-case; names the output folder
  "topic": "Introducing DevFoundy Academy",
  "type": "announcement",           // educational | showcase | announcement | insight | promo
  "brand": { "badge": "Academy", "url": "example.dev", "finalCue": "Link in bio" },
  "direction": { "mood": "free text for humans" },
  "slides": [ { "id": "hook", "layout": "hook", "theme": "night", "eyebrow": "...", "title": "...", "visual": { "type": "slab-stack" } } ],
  "caption": { "hook": "", "paragraphs": [], "cta": "", "hashtags": [] }
}
```

Copy markup: `*word*` is serif italic in the accent colour, `~word~` is struck through, `\n` is a forced line break (titles never reflow on their own, so what you write is what renders). Straight quotes become typographic quotes.

### Layouts

| Layout | Fields | Best for |
| --- | --- | --- |
| `hook` | `title`, `eyebrow`, `visual` | Slide 1, a bold question or claim |
| `intro` | `title`, `body`, `eyebrow`, `visual` | Introducing a product or project |
| `stat` | `stat`, `title`, `body`, `chips[]` | One big number plus categories |
| `principle` | `kicker`, `title`, `visual` | Old way struck through, then the new way |
| `statement` | `title`, `visual` | Mission or conviction |
| `list` | `title`, `items[{title,text}]` | 3–5 numbered points |
| `code` | `title`, `body`, `visual: code-window` | Developer insight |
| `quote` | `title`, `by` | Pull quote |
| `cta` | `title`, `lead`, `button`, `url`, `visual` | Final slide |

### Visuals

`slab-stack`, `course-cards` (`cards[{school,title,code,kind}]`), `staircase` (`steps`, `colors`), `globe`, `extruded-mark`, `code-window` (`file`, `code[]`). Every visual accepts `box: {x,y,w,h}` to reposition it. Themes: `night`, `paper`, `blue`. `accent` overrides the accent colour per slide.

### Content types

| Type | Typical sequence | Template |
| --- | --- | --- |
| Educational | hook → list → principle → cta | `campaigns/_templates/educational.json` |
| Project showcase | intro (cards) → code → cta | `showcase.json` |
| Product announcement | hook → intro → stat → cta | `announcement.json` (and the real `academy-intro`) |
| Developer insight | hook → code → list → quote → cta | `insight.json` |
| Promotional | hook → stat → statement → cta | `promo.json` |

## Quality checks

Every build runs a layout guard inside the rendered page and exits non-zero on any violation:

- text stays inside the 80 px side / 56 px vertical safe area
- no text overflows its box, collides with other text, overlaps a button or tile, or runs into the bottom bar
- body text is at least 30 px and mono labels at least 22 px
- 3D visuals stay on the canvas and clear the bottom bar
- code-window lines are not clipped

The guard does not replace looking at the slides. Open `preview.png`, then each PNG, and check them at phone size before publishing. See [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) for the design system and [docs/WORKFLOW.md](docs/WORKFLOW.md) for adding layouts and visuals.

## Platform notes

Type uses the Academy site's stacks (Helvetica Neue, Iowan Old Style, SF Mono) from the host system, so renders are made for macOS. On another OS the fallbacks (Arial, Georgia, Menlo/Consolas) will change glyph widths: re-run the build and read the guard output. Nothing is loaded from a CDN, and the grain texture is a seeded SVG filter, so renders are deterministic on a given machine.
