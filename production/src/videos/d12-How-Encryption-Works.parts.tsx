import React from "react";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../kit/theme";

export const GOLD = SCHOOL.professional;
export const RED = "#ff5d6c";
export const GLY = "#%&@$XZQW7K?!<>{}";

export const KeyIcon: React.FC<{ size?: number; color?: string }> = ({ size = 170, color = GOLD }) => (
  <svg width={size} height={size * 0.5} viewBox="0 0 200 100" style={{ filter: `drop-shadow(0 8px 18px ${color}55)` }}>
    <circle cx="40" cy="50" r="33" fill={color} />
    <circle cx="32" cy="50" r="10" fill="#0d0c11" />
    <rect x="66" y="42" width="124" height="16" rx="7" fill={color} />
    <rect x="140" y="56" width="15" height="28" rx="4" fill={color} />
    <rect x="166" y="56" width="15" height="21" rx="4" fill={color} />
  </svg>
);

export const Padlock: React.FC<{ size?: number; color?: string; open?: number }> = ({ size = 150, color = C.blueLight, open = 0 }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 100 120" style={{ filter: `drop-shadow(0 10px 22px ${color}44)`, overflow: "visible" }}>
    <path d="M28 54 V38 a22 22 0 0 1 44 0 V54" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" transform={`translate(${open * 14} ${-open * 16}) rotate(${open * 18} 72 54)`} />
    <rect x="12" y="50" width="76" height="62" rx="14" fill={color} />
    <circle cx="50" cy="76" r="9" fill="#0d0c11" />
    <rect x="46" y="80" width="8" height="18" rx="3" fill="#0d0c11" />
  </svg>
);

export const Person: React.FC<{ size?: number; color?: string; label?: string; hood?: boolean }> = ({ size = 170, color = C.cream, label, hood }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="32" r="21" fill={color} />
      <path d="M10 98 C10 64 30 56 50 56 C70 56 90 64 90 98 Z" fill={color} />
      {hood && <path d="M26 36 C26 10 74 10 74 36 C66 28 34 28 26 36Z" fill="#0d0c11" opacity="0.9" />}
      {hood && <><circle cx="42" cy="36" r="3.2" fill={RED} /><circle cx="58" cy="36" r="3.2" fill={RED} /></>}
    </svg>
    {label && <span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 34, color: hood ? RED : "#c2bdc4" }}>{label}</span>}
  </div>
);

/** A treasure-box: body + lid (open 0..1) with optional padlock on front. */
export const Chest: React.FC<{ w?: number; open?: number; lock?: number; color?: string; children?: React.ReactNode }> = ({ w = 230, open = 0, lock = 1, color = C.blueLight, children }) => (
  <div style={{ position: "relative", width: w, height: w * 0.75 }}>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: w * 0.5, borderRadius: `${w * 0.04}px ${w * 0.04}px ${w * 0.09}px ${w * 0.09}px`, background: "linear-gradient(160deg,#2b2a36,#1a191f)", border: `2px solid ${color}88`, boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }}>
      {children}
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: w * 0.5 - 2, height: w * 0.25, borderRadius: `${w * 0.12}px ${w * 0.12}px 4px 4px`, background: "linear-gradient(160deg,#34333f,#201f27)", border: `2px solid ${color}88`, transformOrigin: "0% 100%", transform: `rotate(${-open * 38}deg) translateY(${-open * 6}px)` }} />
    {lock > 0 && (
      <div style={{ position: "absolute", left: "50%", bottom: w * 0.28, transform: `translateX(-50%) scale(${lock})` }}>
        <Padlock size={w * 0.3} color={color} open={1 - lock} />
      </div>
    )}
  </div>
);

export const Tile: React.FC<{ ch: string; size: number; color?: string; fg?: string }> = ({ ch, size, color = "#f7f2e4", fg = "#17161b" }) => (
  <div style={{ width: size, height: size * 1.2, borderRadius: size * 0.16, background: color, color: fg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_MONO, fontWeight: 800, fontSize: size * 0.72, boxShadow: `0 ${size * 0.18}px ${size * 0.4}px rgba(0,0,0,0.45)` }}>{ch}</div>
);
