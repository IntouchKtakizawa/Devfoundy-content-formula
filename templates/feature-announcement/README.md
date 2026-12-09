# feature-announcement — SPEC ONLY (not implemented, not rendered)

16:9, 12–20 s. A single new feature, one hero panel.

| Time | Beat |
|---|---|
| 0–2 s | Mark sting (assemble fast), flash on the beat |
| 2–4 s | Feature name as kinetic type (bold sans + italic serif accent), optional "New" tag |
| 4–11 s | Camera pushes into **one hero panel** that animates the feature (painter driven by `tProg`), 2–3 `UIPanel` chips for depth |
| 11–14 s | Three benefit words, one per beat |
| 14–end | Wordmark + URL |

**Build it from:** copy `templates/product-launch/`; replace the panel list with one large `UIPanel` and write a painter for the feature UI
(see `drawEditor`/`drawTokens` in `components/scene/ui.ts` for the typing/progress pattern).
**Rules:** claims only from owner-supplied copy; real UI, not a mock-up of features that don't exist.
**Not yet decided/verified:** exact timings, hero camera move, painter API. Treat this file as a brief, not as working code.
