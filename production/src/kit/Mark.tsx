import React from "react";
import { C, FONT_SANS } from "./theme";

/** The DevFoundy mark: 48x48 orange tile + four 6x36 bars at 0/45/90/135 deg (see components/scene/ui.ts drawMark). */
export const Mark: React.FC<{ size: number; tile?: boolean; style?: React.CSSProperties; spin?: number }> = ({ size, tile = true, style, spin = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ display: "block", ...style }}>
    {tile && <rect width="48" height="48" fill={C.orange} />}
    <g transform={`translate(24 24) rotate(${spin})`} fill={tile ? "#201f22" : C.orange}>
      {[0, 45, 90, 135].map((a) => (
        <rect key={a} x={-3} y={-18} width={6} height={36} transform={`rotate(${a})`} />
      ))}
    </g>
  </svg>
);

/** Wordmark: DevFoundy followed by an orange full stop. */
export const Wordmark: React.FC<{ size: number; color?: string }> = ({ size, color = C.cream }) => (
  <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: size, letterSpacing: "-0.05em", color, lineHeight: 1 }}>
    DevFoundy<span style={{ color: C.orange }}>.</span>
  </span>
);
