import React from "react";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF, clamp, easeInCubic, easeOutExpo, smooth } from "./theme";
import { useT } from "./time";

export type Seg = { text: string; kind?: "sans" | "serif" | "mono"; color?: string };
const fam = (k?: Seg["kind"]) => (k === "serif" ? FONT_SERIF : k === "mono" ? FONT_MONO : FONT_SANS);

/** Parse "Why *hex?*" -> sans + serif-italic accent. Lines split on "\n". `accentColor` colours the *accent* segments. */
export function md(s: string, accentColor: string = C.blueLight): Seg[][] {
  return s.split("\n").map((line) => {
    const out: Seg[] = [];
    line.split(/(\*[^*]+\*)/g).forEach((p) => {
      if (!p) return;
      if (p.startsWith("*")) out.push({ text: p.slice(1, -1), kind: "serif", color: accentColor });
      else out.push({ text: p });
    });
    return out;
  });
}

/**
 * Kinetic headline: per-word 3D rise (rotateX + blur + depth) like the original promo's Kinetic, adapted to portrait.
 * Pure function of film time. `at` in, `out` out (seconds). Centered by default; max width should be set by lines.
 */
export const Kinetic: React.FC<{
  text: string; // md markup
  at: number;
  out?: number;
  size?: number;
  accent?: string;
  color?: string;
  stagger?: number;
  align?: "center" | "left";
  weight?: number;
  spacing?: number;
  lineHeight?: number;
  style?: React.CSSProperties;
}> = ({ text, at, out = 1e9, size = 120, accent = C.blueLight, color = C.cream, stagger = 0.07, align = "center", weight = 800, spacing = -0.05, lineHeight = 1.04, style }) => {
  const t = useT();
  if (t < at - 0.05 || t > out + 1.2) return null;
  const lines = md(text, accent);
  let wi = 0;
  const total = lines.reduce((n, l) => n + l.reduce((m, s) => m + s.text.split(" ").filter(Boolean).length, 0), 0);
  const ex = clamp((t - out) / 0.5);
  return (
    <div style={{ perspective: 1200, perspectiveOrigin: "50% 60%", textAlign: align, ...style }}>
      <div style={{ transformStyle: "preserve-3d", fontSize: size, lineHeight, whiteSpace: "pre" }}>
        {lines.map((line, li) => (
          <div key={li} style={{ display: "block", whiteSpace: "pre" }}>
            {line.map((seg, si) =>
              seg.text.split(/(\s+)/).map((w, k) => {
                if (!w) return null;
                if (/^\s+$/.test(w)) return <span key={`${si}-${k}`}>{" "}</span>;
                const i = wi++;
                const e = easeOutExpo(clamp((t - at - i * stagger) / 0.85));
                const x = easeInCubic(clamp((t - out - i * 0.025) / 0.45));
                const o = smooth(clamp(e * 2.2)) * (1 - x);
                const y = (1 - e) * 0.55 * size - x * 0.4 * size;
                const rx = (1 - e) * -58 + x * 34;
                const blur = (1 - e) * 12 + x * 8;
                return (
                  <span
                    key={`${si}-${k}`}
                    style={{
                      display: "inline-block",
                      fontFamily: fam(seg.kind),
                      fontStyle: seg.kind === "serif" ? "italic" : "normal",
                      fontWeight: seg.kind === "serif" ? 500 : seg.kind === "mono" ? 600 : weight,
                      letterSpacing: seg.kind === "mono" ? "0.02em" : `${spacing}em`,
                      color: seg.color ?? color,
                      opacity: o,
                      transform: `translate3d(0, ${y}px, ${(1 - e) * -160}px) rotateX(${rx}deg)`,
                      transformOrigin: "50% 100%",
                      filter: blur > 0.4 ? `blur(${blur}px)` : undefined,
                    }}
                  >
                    {w}
                  </span>
                );
              }),
            )}
          </div>
        ))}
      </div>
      {total < 0 && null}
      {ex < 0 && null}
    </div>
  );
};

/** Small mono uppercase label with orange square (chapter / kicker). */
export const Label: React.FC<{ text: string; at: number; out?: number; color?: string; size?: number; style?: React.CSSProperties }> = ({ text, at, out = 1e9, color = "#c2bdc4", size = 30, style }) => {
  const t = useT();
  const o = smooth(clamp((t - at) / 0.4)) * (1 - smooth(clamp((t - out) / 0.35)));
  if (o < 0.004) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: o, transform: `translateY(${(1 - o) * -14}px)`, fontFamily: FONT_MONO, fontWeight: 600, fontSize: size, letterSpacing: "0.2em", textTransform: "uppercase", color, ...style }}>
      <span style={{ width: size * 0.5, height: size * 0.5, background: C.orange, display: "inline-block" }} />
      {text}
    </div>
  );
};

/** Plain fade/slide-in block for supporting text. */
export const Fade: React.FC<{ at: number; out?: number; dy?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, out = 1e9, dy = 30, children, style }) => {
  const t = useT();
  const e = easeOutExpo(clamp((t - at) / 0.7));
  const x = smooth(clamp((t - out) / 0.4));
  const o = smooth(clamp(e * 1.6)) * (1 - x);
  if (o < 0.004) return null;
  return <div style={{ opacity: o, transform: `translateY(${(1 - e) * dy - x * 20}px)`, filter: e < 1 ? `blur(${(1 - e) * 6}px)` : undefined, ...style }}>{children}</div>;
};
