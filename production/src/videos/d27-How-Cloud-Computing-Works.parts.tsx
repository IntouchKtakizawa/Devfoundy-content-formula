import React from "react";
import { C, FONT_MONO, FONT_SANS, clamp, easeOutExpo, smooth } from "../kit/theme";
import { Fade } from "../kit/Text";

export const hx = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Blend two #rrggbb colours (k 0..1). */
export const mix = (a: string, b: string, k: number) => {
  const A = hx(a), B = hx(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, "0")).join("");
};
export const ez = (t: number, a: number, d = 0.7) => easeOutExpo(clamp((t - a) / d));

/** Bottom label chip in screen space (stays above the brand line). */
export const Tag: React.FC<{ text: string; at: number; out?: number; sub?: string; color?: string; top?: number }> = ({ text, at, out, sub, color = C.blueLight, top = 1380 }) => (
  <Fade at={at} out={out} dy={24} style={{ position: "absolute", left: 0, right: 0, top, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <div style={{ display: "inline-flex", padding: "14px 32px", borderRadius: 999, background: "rgba(13,12,17,0.72)", border: `1.5px solid ${color}77`, color, fontFamily: FONT_MONO, fontWeight: 600, fontSize: 32, letterSpacing: "0.03em", whiteSpace: "nowrap" }}>{text}</div>
    {sub && <div style={{ fontFamily: FONT_MONO, fontSize: 28, color: "#9d98a4", whiteSpace: "nowrap" }}>{sub}</div>}
  </Fade>
);

/** A solid 3D box. Place inside <Plane style={{transformStyle:"preserve-3d"}}>. Sizes in px, centred on the origin. */
export const Box: React.FC<{ w: number; h: number; d: number; front: React.ReactNode; color?: string; top?: string; side?: string; edge?: string }> = ({ w, h, d, front, color = "#1d1c24", top, side, edge = "rgba(192,187,255,0.28)" }) => {
  const face = (st: React.CSSProperties, bg: string, kids?: React.ReactNode): React.CSSProperties & { kids?: React.ReactNode } => ({ position: "absolute", background: bg, border: `1.5px solid ${edge}`, boxSizing: "border-box", overflow: "hidden", backfaceVisibility: "hidden", ...st });
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d" }}>
      <div style={face({ left: -w / 2, top: -h / 2, width: w, height: h, transform: `translateZ(${d / 2}px)`, borderRadius: 8 }, color)}>{front}</div>
      <div style={face({ left: -w / 2, top: -h / 2, width: w, height: h, transform: `translateZ(${-d / 2}px) rotateY(180deg)` }, color)} />
      <div style={face({ left: -w / 2, top: -d / 2, width: w, height: d, transform: `translateY(${-h / 2}px) rotateX(90deg)` }, top ?? color)} />
      <div style={face({ left: -w / 2, top: -d / 2, width: w, height: d, transform: `translateY(${h / 2}px) rotateX(-90deg)` }, side ?? color)} />
      <div style={face({ left: -d / 2, top: -h / 2, width: d, height: h, transform: `translateX(${-w / 2}px) rotateY(-90deg)` }, side ?? color)} />
      <div style={face({ left: -d / 2, top: -h / 2, width: d, height: h, transform: `translateX(${w / 2}px) rotateY(90deg)` }, side ?? color)} />
    </div>
  );
};

/** Server rack front. `cols` colours the status bars per unit; LEDs blink deterministically. */
export const Rack: React.FC<{ w?: number; h?: number; t: number; seed: number; units?: number; cols?: (string | null)[]; led?: string }> = ({ w = 400, h = 760, t, seed, units = 10, cols, led = "#8fb7ef" }) => (
  <div style={{ width: w, height: h, borderRadius: 14, background: "linear-gradient(170deg,#262530,#14131a)", border: "2px solid rgba(192,187,255,0.25)", padding: 16, display: "flex", flexDirection: "column", gap: 8, boxSizing: "border-box", boxShadow: "0 30px 70px rgba(0,0,0,0.5)" }}>
    {Array.from({ length: units }, (_, i) => {
      const c = cols?.[i] ?? null;
      const on = Math.sin(t * (2.1 + ((i * seed) % 5) * 0.4) + i * 1.7 + seed) > -0.2;
      return (
        <div key={i} style={{ flex: 1, borderRadius: 8, background: c ? `${c}2e` : "#1e1d26", border: `1.5px solid ${c ?? "rgba(255,255,255,0.08)"}`, display: "flex", alignItems: "center", gap: 10, padding: "0 14px" }}>
          <div style={{ flex: 1, height: 8, borderRadius: 4, background: c ?? "rgba(255,255,255,0.1)", opacity: c ? 0.9 : 0.6 }} />
          {[0, 1, 2].map((j) => (
            <span key={j} style={{ width: 12, height: 12, borderRadius: 12, background: on && (i + j + seed) % 3 !== 0 ? (j === 2 ? "#7fd1b9" : led) : "#34323c", boxShadow: on && (i + j + seed) % 3 !== 0 ? `0 0 10px ${j === 2 ? "#7fd1b9" : led}` : undefined }} />
          ))}
        </div>
      );
    })}
  </div>
);

/** Layered cloud glyph (z-stacked for thickness). Use inside <Plane style={{transformStyle:"preserve-3d"}}>. */
export const Cloud3D: React.FC<{ size?: number; layers?: number }> = ({ size = 1, layers = 7 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d" }}>
    {Array.from({ length: layers }, (_, i) => {
      const k = i / (layers - 1);
      const col = `rgb(${Math.round(120 + 120 * k)},${Math.round(160 + 80 * k)},${Math.round(225 + 25 * k)})`;
      return (
        <div key={i} style={{ position: "absolute", left: -230 * size, top: -130 * size, width: 460 * size, height: 260 * size, transform: `translateZ(${(i - layers / 2) * 9}px)` }}>
          <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: "46%", borderRadius: 999, background: col }} />
          <div style={{ position: "absolute", left: "12%", bottom: "26%", width: "36%", height: "52%", borderRadius: "50%", background: col }} />
          <div style={{ position: "absolute", left: "34%", bottom: "30%", width: "44%", height: "70%", borderRadius: "50%", background: col }} />
          <div style={{ position: "absolute", left: "62%", bottom: "24%", width: "28%", height: "40%", borderRadius: "50%", background: col }} />
        </div>
      );
    })}
  </div>
);

export { smooth, C, FONT_MONO, FONT_SANS };
