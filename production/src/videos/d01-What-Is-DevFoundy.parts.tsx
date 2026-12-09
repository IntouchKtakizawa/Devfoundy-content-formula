import React from "react";
import { C, W, H, clamp, easeOutExpo, easeOutBack, smooth, mulberry32 } from "../kit/theme";

/** A 3D slab of the DevFoundy mark: orange tile with depth, four dark bars lifted off the face. */
export const Slab: React.FC<{ size: number; tile?: number; bars?: number[]; ry?: number; rx?: number; rz?: number }> = ({ size, tile = 1, bars = [1, 1, 1, 1], ry = 0, rx = 0, rz = 0 }) => {
  const layers = 9;
  const u = size / 48;
  const face = (side: 1 | -1) =>
    [0, 45, 90, 135].map((a, i) => {
      const k = bars[i];
      const kk = easeOutBack(clamp(k), 1.2);
      const fly = (1 - kk);
      const dirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i];
      return (
        <div
          key={a + "_" + side}
          style={{
            position: "absolute", left: 24 * u - 3 * u, top: 24 * u - 18 * u, width: 6 * u, height: 36 * u, background: "#201f22",
            opacity: smooth(clamp(k * 3)),
            transform: `translate3d(${dirs[0] * fly * 500 * side}px, ${dirs[1] * fly * 600}px, ${side * (6 + fly * 900)}px) rotateZ(${a + fly * 140}deg)`,
            transformOrigin: `${3 * u}px ${18 * u}px`,
            boxShadow: `0 ${3 * u}px ${6 * u}px rgba(0,0,0,0.35)`,
            backfaceVisibility: "hidden",
          }}
        />
      );
    });
  const t = easeOutBack(clamp(tile), 1.1);
  return (
    <div style={{ position: "relative", width: size, height: size, transformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${0.35 + 0.65 * t})`, opacity: smooth(clamp(tile * 2.5)) }}>
      {Array.from({ length: layers }, (_, i) => (
        <div key={i} style={{ position: "absolute", inset: 0, background: i === 0 ? C.orange : `hsl(12 ${90 - i * 2}% ${60 - i * 3}%)`, transform: `translateZ(${-i * 4.5 * u / 2.5}px)`, boxShadow: i === layers - 1 ? "0 40px 90px rgba(251,99,62,0.28)" : undefined }} />
      ))}
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>{face(1)}</div>
      <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `translateZ(${-(layers - 1) * 4.5 * u / 2.5}px) rotateY(180deg)` }}>{face(1)}</div>
    </div>
  );
};

/** Orbit ring with a bead; lives in a preserve-3d Plane. */
export const Ring: React.FC<{ r: number; rx: number; ry: number; spin: number; color?: string; o?: number; bead?: number }> = ({ r, rx, ry, spin, color = "#c0bbff", o = 0.5, bead = 18 }) => (
  <div style={{ position: "absolute", left: -r, top: -r, width: 2 * r, height: 2 * r, transformStyle: "preserve-3d", transform: `rotateX(${rx}deg) rotateY(${ry}deg)` }}>
    <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `2px solid ${color}`, opacity: o }} />
    <div style={{ position: "absolute", inset: 0, transform: `rotateZ(${spin}deg)` }}>
      <div style={{ position: "absolute", left: r - bead / 2, top: -bead / 2, width: bead, height: bead, borderRadius: "50%", background: color, boxShadow: `0 0 ${bead * 1.5}px ${color}` }} />
    </div>
  </div>
);

/** A line between two 3D points (world px), drawn from A toward B by p (0..1). */
export const Beam3D: React.FC<{ a: [number, number, number]; b: [number, number, number]; p?: number; color?: string; width?: number; o?: number }> = ({ a, b, p = 1, color = "#c0bbff", width = 3, o = 0.6 }) => {
  if (p < 0.003) return null;
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const L = Math.hypot(dx, dy, dz);
  const phi = (Math.atan2(dy, dx) * 180) / Math.PI;
  const theta = (Math.asin(-dz / L) * 180) / Math.PI;
  return (
    <div style={{ position: "absolute", left: W / 2, top: H / 2, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translate3d(${a[0]}px, ${a[1]}px, ${a[2]}px) rotateZ(${phi}deg) rotateY(${theta}deg)` }}>
      <div style={{ position: "absolute", left: 0, top: -width / 2, width: L, height: width, background: color, opacity: o, transformOrigin: "0 50%", transform: `scaleX(${p})`, borderRadius: width }} />
    </div>
  );
};

export function pointsOnSphere(n: number, r: number) {
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - ((i + 0.5) / n) * 2;
    const rad = Math.sqrt(1 - y * y);
    const ph = i * 2.399963;
    return { x: Math.cos(ph) * rad * r, y: y * r, z: Math.sin(ph) * rad * r, az: Math.atan2(Math.cos(ph) * rad, Math.sin(ph) * rad), el: Math.asin(y) };
  });
}
export { mulberry32, easeOutExpo };
