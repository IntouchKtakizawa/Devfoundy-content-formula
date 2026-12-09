# Workflow

## Make a carousel

1. `node src/cli.mjs new my-post --type insight` (or copy a file from `campaigns/_templates/`).
2. Edit `campaigns/my-post/carousel.json`: topic, slides, caption. Write titles with hand-set line breaks and one `*accent*` word.
3. `node src/cli.mjs build campaigns/my-post/carousel.json`. Fix anything the layout guard reports.
4. Open `output/my-post/preview.png`, then every slide PNG. Check at phone size: can you read it at arm's length? Is the first slide clear in the profile grid?
5. Fact-check every number and claim against the product.
6. Build the final export with `--scale 2` if you want the high-resolution set, then upload `01-…png` to `NN-…png` in order with `caption.txt`.

## How the pipeline works

`cli.mjs` reads the config, `validate.mjs` checks it, `build-html.mjs` turns each slide into a standalone HTML page (CSS inlined, no network), Playwright loads it at 1080 × 1350, waits for fonts, runs `guard.mjs` in the page, and screenshots the canvas. `outputs.mjs` writes the caption and previews.

## Add a layout

1. Add a function to `src/layouts/index.mjs` returning the slide's inner HTML. Use `.stack` for text that should flow (so changing line counts cannot cause overlap) and `V(s, ctx, defaults)` for a visual.
2. Add its CSS to `src/styles/layouts.css`, using the type tokens and 8 px grid.
3. Register it in `LAYOUTS`, add it to the layout table in the README, and put it in a template.

## Add a visual

1. Create `src/visuals/<name>.mjs` exporting `(spec, { box, theme }) => html`. Use `iso()` and `isoBox()` from `src/lib/color.mjs` for isometric forms. Prefix every SVG id with `spec.id`.
2. Register it in `src/visuals/index.mjs`.
3. Mark decorative-only text `data-decor` (skips min-size and collision checks) and glows that may leave the canvas `data-bleed`.

## Guard attributes

`data-decor` skips checks for an element's text; `data-bleed` lets an element paint past the safe area; `data-nocollide` skips only the text-collision test (used for very large numerals whose line box is taller than their ink).
