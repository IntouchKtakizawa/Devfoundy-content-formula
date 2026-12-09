# components/

The reusable engine and scene kit. **Verified:** modules were extracted from the original film and the film re-rendered from them
produced byte-identical PNGs for 8 sampled frames (100, 200, 603, 700, 1000, 1250, 1500, 1790).

```
core/     engine.ts pipeline.ts camera.ts math.ts common.ts network.ts   — renderer, camera rail, easing, shared GL helpers
brand/    tokens.ts                                                      — colours, fonts, URL (single source of truth)
scene/    logo.ts markStage.ts panels.ts ui.ts                           — the mark, reflective stage, UI panels, Canvas2D painters
overlay/  index.tsx                                                      — Kinetic, Scrim, Chapter, UrlPill (DOM, frame-driven)
```

API summary: [`docs/TECHNICAL_IMPLEMENTATION.md`](../docs/TECHNICAL_IMPLEMENTATION.md#module-reference). Motion maths:
[`docs/ANIMATION_SYSTEM.md`](../docs/ANIMATION_SYSTEM.md).

Rules: no wall-clock/random/RAF; import tokens, never hard-code brand values; anything transparent must be hidden at opacity ≈ 0;
after editing here, re-render both `still:original` and `still:launch`.

Not (yet) in here because it lives inside the original film's `world.ts`: the Academy window + card sphere (S3), the project tunnel (S4),
the convergence ghosts (S5), and the S2 floating-UI arrangement. Extract them (with a parameter object) when a second film needs them.
