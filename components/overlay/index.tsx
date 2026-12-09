import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF } from "../brand/tokens";
import { clamp, easeInCubic, easeOutExpo, inv, smooth } from "../core/math";

/**
 * Frame-driven kinetic typography. Every component takes the current time `t` (seconds) as a prop and is a pure
 * function of it, so renders are deterministic. Extracted verbatim from the original promo's Overlay.tsx
 * (UrlPill and the Seg export are the only generalisations).
 */

export type Seg = { text: string; kind?: "sans" | "serif" | "mono"; color?: string };
const fam = (k: Seg["kind"]) => (k === "serif" ? FONT_SERIF : k === "mono" ? FONT_MONO : FONT_SANS);

/** Per-letter kinetic line: letters rise out of a 3D tilt with blur, exit upward. All frame-driven. */
export const Kinetic: React.FC<{
  t: number;
  at: number;
  out?: number;
  segs: Seg[];
  size: number;
  stagger?: number;
  dur?: number;
  outDur?: number;
  spacing?: number; // em
  weight?: number;
  from?: "below" | "above";
  style?: React.CSSProperties;
  opacity?: number;
}> = ({ t, at, out = 1e9, segs, size, stagger = 0.022, dur = 0.95, outDur = 0.5, spacing = -0.055, weight = 800, from = "below", style, opacity = 1 }) => {
  if (t < at - 0.05 || t > out + outDur + 0.6) return null;
  let idx = 0;
  const total = segs.reduce((n, s) => n + s.text.length, 0);
  return (
    <div style={{ perspective: 1100, perspectiveOrigin: "50% 60%", ...style }}>
      <div style={{ transformStyle: "preserve-3d", whiteSpace: "pre", fontSize: size, lineHeight: 1.04, opacity }}>
        {segs.map((s, si) => (
          <span key={si} style={{ fontFamily: fam(s.kind), fontStyle: s.kind === "serif" ? "italic" : "normal", fontWeight: s.kind === "serif" ? 500 : s.kind === "mono" ? 600 : weight, color: s.color ?? C.cream, letterSpacing: s.kind === "mono" ? "0.04em" : `${spacing}em` }}>
            {Array.from(s.text).map((ch, ci) => {
              const i = idx++;
              const e = easeOutExpo(clamp((t - at - i * stagger) / dur));
              const x = easeInCubic(clamp((t - out - (total - i) * stagger * 0.5) / outDur));
              const dirSign = from === "below" ? 1 : -1;
              const y = dirSign * (1 - e) * 0.62 * size - x * 0.45 * size;
              const rx = dirSign * (1 - e) * -62 + x * 38;
              const blur = (1 - e) * 11 + x * 9;
              const o = smooth(clamp(e * 2.2)) * (1 - x);
              return (
                <span
                  key={ci}
                  style={{
                    display: "inline-block",
                    transform: `translate3d(0, ${y}px, ${(1 - e) * -140}px) rotateX(${rx}deg)`,
                    transformOrigin: "50% 100%",
                    opacity: o,
                    filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
                    willChange: "transform",
                  }}
                >
                  {ch === " " ? " " : ch}
                </span>
              );
            })}
          </span>
        ))}
      </div>
    </div>
  );
};

export const Scrim: React.FC<{ o: number; x?: string; y?: string; w?: number; h?: number }> = ({ o, x = "50%", y = "50%", w = 1500, h = 520 }) =>
  o > 0.002 ? (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: "100%",
        height: "100%",
        opacity: o,
        background: `radial-gradient(${w}px ${h}px at ${x} ${y}, rgba(11,10,15,0.72) 0%, rgba(11,10,15,0.42) 45%, rgba(11,10,15,0) 100%)`,
      }}
    />
  ) : null;

export const Chapter: React.FC<{ t: number; a: number; b: number; n: string; label: string }> = ({ t, a, b, n, label }) => {
  const o = smooth(inv(a, a + 0.5, t)) * (1 - smooth(inv(b - 0.5, b, t)));
  if (o < 0.003) return null;
  return (
    <div style={{ position: "absolute", right: 64, bottom: 48, opacity: o, display: "flex", alignItems: "center", gap: 16, padding: "10px 18px", background: "rgba(13,12,17,0.62)", borderRadius: 4, fontFamily: FONT_MONO, fontSize: 21, letterSpacing: "0.22em", color: "#c2bdc4", textTransform: "uppercase", transform: `translateY(${(1 - o) * -8}px)` }}>
      <span style={{ display: "inline-block", width: 14, height: 14, background: C.orange }} />
      <span style={{ color: C.cream }}>{n}</span>
      <span style={{ width: 36, height: 1, background: "#6d6874" }} />
      <span>{label}</span>
    </div>
  );
};

export const UrlPill: React.FC<{ t: number; at: number; url: string; top?: number }> = ({ t, at, url, top = 940 }) => {
  const e = easeOutExpo(clamp((t - at) / 0.8));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: smooth(clamp(e * 2)), transform: `translateY(${(1 - e) * 22}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 34px", border: `1.5px solid rgba(247,242,228,0.55)`, borderRadius: 999, background: "rgba(13,12,17,0.55)", fontFamily: FONT_MONO, fontSize: 31, letterSpacing: "0.02em", color: C.cream, filter: e < 1 ? `blur(${(1 - e) * 6}px)` : undefined }}>
        <span style={{ width: 14, height: 14, background: C.orange, display: "inline-block" }} />
        {url}
      </div>
    </div>
  );
};
