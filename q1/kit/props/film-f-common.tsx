import React from "react";
import * as THREE from "three";
import { FONT_MONO, FONT_SANS, FONT_SERIF } from "../../../components/brand/tokens";
import { easeOutBack, inv, win } from "../../../components/core/math";
import type { Timeline } from "../types";

/** Never-throwing phrase lookup: falls back to the start of the narration. */
export function F(T: Timeline, phrase: string, nth = 0): { s: number; e: number } {
  try { const r = T.find(phrase, nth); return { s: r.s, e: r.e }; } catch { return { s: T.sentence(0).s, e: T.sentence(0).s + 0.4 }; }
}

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!; draw(c);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Flat text/label plane (unlit, additive-friendly). */
export function labelPlane(text: string, w: number, h: number, opts: { color?: string; bg?: string; font?: string; px?: number; weight?: number; opacity?: number } = {}) {
  const px = opts.px ?? 256; const pw = px, ph = Math.round(px * h / w);
  const tex = canvasTex(pw, ph, (c) => {
    if (opts.bg) { c.fillStyle = opts.bg; c.fillRect(0, 0, pw, ph); }
    c.fillStyle = opts.color ?? "#fff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `${opts.weight ?? 800} ${Math.round(ph * 0.62)}px ${opts.font ?? FONT_SANS}`; c.fillText(text, pw / 2, ph / 2 + ph * 0.03);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: opts.opacity ?? 1, depthWrite: false, toneMapped: false }));
  return m;
}

/** Overlay kinetic text: pops in at `a`, holds, fades at `b`. top in px (1080x1920 portrait). */
export function kin(key: string, t: number, a: number, b: number, text: React.ReactNode, o: { top: number; size?: number; color?: string; left?: number; right?: number; align?: "left" | "center" | "right"; font?: string; weight?: number; spacing?: number; shadow?: string; rise?: number } = { top: 300 }) {
  const k = win(t, a, a + 0.28, b - 0.25, b); if (k <= 0.001) return null;
  const pop = easeOutBack(inv(a, a + 0.45, t), 1.6);
  return <div key={key} style={{ position: "absolute", left: o.left ?? 0, right: o.right ?? 0, top: o.top, textAlign: o.align ?? "center", fontFamily: o.font ?? FONT_SANS, fontWeight: o.weight ?? 900, fontSize: o.size ?? 120, letterSpacing: o.spacing ?? -3, lineHeight: 1.0, color: o.color ?? "#f7f2e4", opacity: k, transform: `translateY(${(1 - pop) * (o.rise ?? 40)}px) scale(${0.9 + 0.1 * pop})`, textShadow: o.shadow ?? "0 8px 40px rgba(0,0,0,.65)", whiteSpace: "nowrap" }}>{text}</div>;
}

export { FONT_MONO, FONT_SANS, FONT_SERIF };

/** Soft radial gradient texture used for light shafts / pools (alpha). */
export function softTex(hex = "#ffffff", px = 128) {
  return canvasTex(px, px, (c) => { const g = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2); g.addColorStop(0, hex); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, px, px); });
}

/** Vertical gradient shaft texture (bright at the top, fades down) for god-rays. */
export function shaftTex(hex = "#ffffff", px = 256) {
  return canvasTex(px, px, (c) => { const g = c.createLinearGradient(0, 0, 0, px); g.addColorStop(0, hex); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, px, px);
    const h = c.createLinearGradient(0, 0, px, 0); h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.5, "rgba(0,0,0,0)"); h.addColorStop(1, "rgba(0,0,0,1)"); c.globalCompositeOperation = "destination-out"; c.fillStyle = h; c.fillRect(0, 0, px, px); });
}

export function additive(map: THREE.Texture, hex: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
}

/** Reflective dark floor with optional emissive stripes baked in a texture. */
export function darkFloor(env: THREE.Texture, y: number, size = 80, tint = "#0b0b10", rough = 0.2, metal = 0.9) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color: tint, metalness: metal, roughness: rough, envMap: env, envMapIntensity: 1.1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

export const mix = (a: THREE.Color, b: THREE.Color, k: number, out = new THREE.Color()) => out.copy(a).lerp(b, Math.min(1, Math.max(0, k)));
