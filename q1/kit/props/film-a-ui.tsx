import React from "react";
import { FONT_SANS, C } from "../../../components/brand/tokens";
import { easeOutCubic, easeOutBack, win } from "../../../components/core/math";

/** Kinetic overlay line: pops in at a, out by b. top in px (1080x1920 portrait). */
export const Pop: React.FC<{ t: number; a: number; b: number; top: number; size?: number; color?: string; left?: number; right?: number; align?: "center" | "left"; children: React.ReactNode; weight?: number; font?: string; spacing?: number; upper?: boolean; shadow?: string }> = ({ t, a, b, top, size = 120, color = C.cream, left = 60, right = 60, align = "center", children, weight = 900, font = FONT_SANS, spacing = -0.03, upper = false, shadow }) => {
  const k = win(t, a, a + 0.28, b - 0.22, b); if (k <= 0) return null;
  const e = easeOutBack(Math.min(1, (t - a) / 0.32), 1.5);
  return <div style={{ position: "absolute", left, right, top, textAlign: align, fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.05, letterSpacing: size * spacing, color, opacity: k, textTransform: upper ? "uppercase" : "none", transform: `translateY(${(1 - easeOutCubic(Math.min(1, e))) * 34}px) scale(${0.92 + 0.08 * Math.min(1.05, e)})`, textShadow: shadow ?? "0 6px 34px rgba(0,0,0,.45)" }}>{children}</div>;
};
