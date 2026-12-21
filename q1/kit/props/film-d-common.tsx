import React from "react";
import * as THREE from "three";
import { C, FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { easeOutCubic, inv } from "../../../components/core/math";
import type { CamKey } from "../../../components/core/camera";
import { glow } from "../stage";

/** Gradient sky dome (top -> bottom stops). */
export function backdrop(stops: [number, string][], r = 90) {
  const c = document.createElement("canvas"); c.width = 16; c.height = 512; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, h]) => gr.addColorStop(p, h)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  m.renderOrder = -10; return m;
}

/** Flat additive glow pool lying on a surface. */
export function glowPool(hex: string, size: number, opacity = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glow(), color: new THREE.Color(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

/** Canvas-textured plane (labels, chips, bubbles). Static unless animated. */
export function labelMesh(w: number, pxW: number, pxH: number, paint: (c: CanvasRenderingContext2D, t: number) => void, animated = false) {
  const cv = document.createElement("canvas"); cv.width = pxW; cv.height = pxH; const c = cv.getContext("2d")!;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const h = (w * pxH) / pxW;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  let painted = false;
  const repaint = (t = 0) => { if (painted && !animated) return; c.clearRect(0, 0, pxW, pxH); paint(c, t); tex.needsUpdate = true; painted = true; };
  const setOpacity = (o: number) => { mat.opacity = Math.max(0, Math.min(1, o)); mesh.visible = o > 0.004; };
  return { mesh, mat, h, repaint, setOpacity };
}

/** Camera keys along an arc around (cx, cz) at height y(t). a in radians, 0 = +z axis. */
export function arcKeys(cx: number, cz: number, r0: number, r1: number, a0: number, a1: number, y0: number, y1: number, look: [number, number, number], t0: number, t1: number, n: number, fov: number, v = 1): CamKey[] {
  const out: CamKey[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); const a = a0 + (a1 - a0) * u; const r = r0 + (r1 - r0) * u;
    out.push({ t: t0 + (t1 - t0) * u, p: [cx + Math.sin(a) * r, y0 + (y1 - y0) * u, cz + Math.cos(a) * r], l: look, fov, v: i === 0 || i === n - 1 ? (i === 0 ? v : 0.2) : 1 });
  }
  return out;
}

type KinProps = { t: number; a: number; b: number; text: string; top: number; size: number; color?: string; accent?: string; sub?: string; subColor?: string; bar?: boolean; align?: "center" | "left"; left?: number; weight?: number };
/** Kinetic typography: letters rise in with stagger; whole line fades out at b. */
export const Kin: React.FC<KinProps> = ({ t, a, b, text, top, size, color = C.cream, accent = C.orange, sub, subColor, bar = true, align = "center", left = 80, weight = 900 }) => {
  if (t < a || t > b) return null;
  const out = 1 - inv(b - 0.28, b, t);
  const chars = [...text];
  const total = chars.length * 0.028 + 0.3;
  const barK = easeOutCubic(inv(a + 0.05, a + total, t));
  return (
    <div style={{ position: "absolute", left: align === "center" ? 0 : left, right: align === "center" ? 0 : undefined, top, textAlign: align, opacity: out, pointerEvents: "none" }}>
      <div style={{ fontFamily: FONT_SANS, fontWeight: weight, fontSize: size, lineHeight: 1.0, letterSpacing: -size * 0.03, color, textShadow: "0 6px 34px rgba(0,0,0,.65), 0 1px 3px rgba(0,0,0,.7)", whiteSpace: "nowrap" }}>
        {chars.map((ch, i) => {
          const s = a + i * 0.028; const k = easeOutCubic(inv(s, s + 0.3, t));
          return <span key={i} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * size * 0.45}px) scale(${0.88 + 0.12 * k})`, color: ch === "." ? accent : undefined }}>{ch === " " ? "\u00a0" : ch}</span>;
        })}
      </div>
      {bar ? <div style={{ margin: align === "center" ? `${size * 0.14}px auto 0` : `${size * 0.14}px 0 0`, height: Math.max(5, size * 0.05), width: size * 2.1 * barK, maxWidth: "70%", borderRadius: 8, background: accent, boxShadow: `0 0 24px ${accent}` }} /> : null}
      {sub ? <div style={{ marginTop: size * 0.2, fontFamily: FONT_MONO, fontWeight: 600, fontSize: size * 0.3, letterSpacing: size * 0.04, color: subColor ?? accent, opacity: easeOutCubic(inv(a + 0.25, a + 0.7, t)), textTransform: "uppercase", textShadow: "0 3px 16px rgba(0,0,0,.7)" }}>{sub}</div> : null}
    </div>
  );
};

export const rrect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
};
