import React, { useMemo } from "react";
import { C, W, H, mulberry32, wobble, smooth, inv } from "./theme";
import { useT, useMeta } from "./time";

/**
 * Procedural dark stage: tinted pools of light, a perspective grid floor scrolling toward camera, parallax dust.
 * Fully deterministic (seeded). `mood` shifts the tint over time with scenes (0..1 blends accent <-> blue).
 */
export const Backdrop: React.FC<{ accent?: string; intensity?: number; grid?: boolean; light?: boolean }> = ({ accent, intensity = 1, grid = true, light = false }) => {
  const t = useT();
  const meta = useMeta();
  const acc = accent ?? meta.accent;
  const dust = useMemo(() => {
    const r = mulberry32(meta.seed * 7 + 11);
    return Array.from({ length: 64 }, () => ({ x: r() * W, y: r() * H, s: 1.5 + r() * 3.5, d: 0.25 + r() * 0.9, p: r() * 6.28, o: 0.15 + r() * 0.4 }));
  }, [meta.seed]);
  const bg = light ? C.paper : C.night;
  const drift = wobble(t * 0.35, meta.seed) * 60;
  return (
    <div style={{ position: "absolute", inset: 0, background: bg, overflow: "hidden" }}>
      {/* light pools */}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(1100px 900px at ${50 + drift / 40}% 6%, ${acc}38 0%, transparent 62%), radial-gradient(900px 800px at ${30 - drift / 30}% 100%, ${C.blue}55 0%, transparent 65%)`, opacity: intensity }} />
      {grid && (
        <div style={{ position: "absolute", left: -W, right: -W, bottom: -80, height: 1100, perspective: 900, perspectiveOrigin: "50% 0%", opacity: 0.9 * intensity, maskImage: "linear-gradient(to top, #000 0%, transparent 85%)", WebkitMaskImage: "linear-gradient(to top, #000 0%, transparent 85%)" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              height: 2600,
              transformOrigin: "50% 0%",
              transform: "rotateX(76deg)",
              backgroundImage: `linear-gradient(${acc}88 2px, transparent 2px), linear-gradient(90deg, ${acc}66 2px, transparent 2px)`,
              backgroundSize: "120px 120px",
              backgroundPosition: `${(drift * 0.6) % 120}px ${(t * 70) % 120}px`,
            }}
          />
        </div>
      )}
      {dust.map((d, i) => {
        const y = (((d.y - t * 26 * d.d) % H) + H) % H;
        const x = d.x + Math.sin(t * 0.4 + d.p) * 18 * d.d;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: d.s, height: d.s, borderRadius: d.s, background: i % 7 === 0 ? acc : C.cream, opacity: d.o * (0.6 + 0.4 * Math.sin(t * 1.3 + d.p)) * intensity }} />;
      })}
    </div>
  );
};

/** Soft vignette + subtle top/bottom darkening keep type legible over platform UI. */
export const Vignette: React.FC = () => (
  <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(130% 90% at 50% 46%, transparent 55%, rgba(5,5,10,0.55) 100%), linear-gradient(to bottom, rgba(8,8,12,0.35) 0%, transparent 14%, transparent 80%, rgba(8,8,12,0.45) 100%)" }} />
);

/** Radial flash at impact times (meta.hits): quick bloom, no full-frame wash. */
export const Flash: React.FC = () => {
  const t = useT();
  const meta = useMeta();
  let a = 0;
  for (const h of meta.hits) {
    const dt = t - h;
    if (dt > -0.02 && dt < 0.5) a = Math.max(a, Math.exp(-dt * 9) * (dt < 0 ? 0 : 1) * 0.55);
  }
  if (a < 0.01) return null;
  return <div style={{ position: "absolute", inset: 0, opacity: a, background: `radial-gradient(900px 900px at 50% 46%, ${C.cream}cc 0%, ${C.orangeSoft}33 35%, transparent 70%)`, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

export const fadeEnds = (t: number, dur: number, inS = 0.35, outS = 0.5) => smooth(inv(0, inS, t)) * (1 - smooth(inv(dur - outS, dur, t)));
