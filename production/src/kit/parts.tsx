import React from "react";
import { C, FONT_MONO, FONT_SANS, clamp, easeOutExpo, smooth, inv } from "./theme";
import { useT } from "./time";

/** Dark glass UI panel (editor/terminal-like) used for floating interface elements. */
export const Panel: React.FC<{ w: number; h: number; title?: string; accent?: string; children?: React.ReactNode; style?: React.CSSProperties; light?: boolean }> = ({ w, h, title, accent = C.orange, children, style, light }) => (
  <div style={{ width: w, height: h, borderRadius: 30, overflow: "hidden", background: light ? C.surface : "linear-gradient(160deg, #201f27 0%, #15141b 100%)", border: `1.5px solid ${light ? C.line : "rgba(192,187,255,0.20)"}`, boxShadow: "0 40px 90px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)", position: "relative", ...style }}>
    {title !== undefined && (
      <div style={{ height: 58, display: "flex", alignItems: "center", gap: 10, padding: "0 24px", borderBottom: `1px solid ${light ? C.line : "rgba(255,255,255,0.07)"}`, fontFamily: FONT_MONO, fontSize: 22, letterSpacing: "0.08em", color: light ? C.muted : "#9d98a4" }}>
        <span style={{ width: 12, height: 12, borderRadius: 12, background: accent }} />
        <span style={{ width: 12, height: 12, borderRadius: 12, background: "#3a383d" }} />
        <span style={{ width: 12, height: 12, borderRadius: 12, background: "#3a383d" }} />
        <span style={{ marginLeft: 14 }}>{title}</span>
      </div>
    )}
    <div style={{ position: "absolute", left: 0, right: 0, top: title !== undefined ? 58 : 0, bottom: 0 }}>{children}</div>
  </div>
);

/** Rounded label chip. */
export const Chip: React.FC<{ text: string; color?: string; bg?: string; size?: number; style?: React.CSSProperties }> = ({ text, color = C.cream, bg = "rgba(255,255,255,0.08)", size = 34, style }) => (
  <div style={{ display: "inline-flex", alignItems: "center", padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999, background: bg, border: `1.5px solid ${color}44`, color, fontFamily: FONT_MONO, fontWeight: 600, fontSize: size, letterSpacing: "0.04em", whiteSpace: "nowrap", ...style }}>{text}</div>
);

/** A single bit/binary cell. `on` lights it in `color`. */
export const Cell: React.FC<{ v: string; size: number; on?: boolean; color?: string; style?: React.CSSProperties }> = ({ v, size, on, color = C.orange, style }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.18, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 700, fontSize: size * 0.56, background: on ? color : "rgba(255,255,255,0.06)", color: on ? "#16151a" : "#8c8793", border: `1.5px solid ${on ? color : "rgba(255,255,255,0.12)"}`, boxShadow: on ? `0 0 ${size * 0.5}px ${color}55` : undefined, ...style }}>{v}</div>
);

/** SVG line that draws on between two points; progress p 0..1. Position it with a wrapper (absolute 0,0). */
export const Line: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number; color?: string; width?: number; dash?: boolean }> = ({ x1, y1, x2, y2, p, color = C.blueLight, width = 4, dash }) => (
  <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
    <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash ? "2 14" : undefined} />
  </svg>
);

/** Count from `from` to `to` between times a and b. */
export function useCount(from: number, to: number, a: number, b: number): number {
  const t = useT();
  return Math.round(from + (to - from) * easeOutExpo(inv(a, b, t)));
}

/** Typewriter: the visible prefix of `s` between a and b. */
export function useTyped(s: string, a: number, b: number): string {
  const t = useT();
  return s.slice(0, Math.floor(s.length * clamp((t - a) / (b - a))));
}

/** 0 before a, eases (expo out) to 1 by a+d. */
export function useIn(a: number, d = 0.7): number {
  const t = useT();
  return easeOutExpo(clamp((t - a) / d));
}

/** Gentle deterministic float offset (px). */
export function bobY(t: number, seed: number, amp = 12): number {
  return Math.sin(t * 1.1 + seed * 1.7) * amp + Math.sin(t * 0.63 + seed * 3.1) * amp * 0.5;
}

export { FONT_SANS, smooth };
