import React from "react";
import * as THREE from "three";
import { C, FONT_SANS } from "../../../components/brand/tokens";
import { clamp, easeOutBack, easeOutCubic, inv, smooth, win } from "../../../components/core/math";
import type { FormatInfo } from "../types";

/** Piecewise smooth track: [time, value] points, smoothstep between neighbours, holds at the ends. */
export function track(t: number, pts: [number, number][]) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [a, va] = pts[i - 1], [b, vb] = pts[i];
      return va + (vb - va) * smooth(inv(a, b, t));
    }
  }
  return pts[pts.length - 1][1];
}

export type TexOpts = {
  size: number; color?: string; weight?: number; font?: string; bg?: string; radius?: number; border?: string; borderW?: number;
  sub?: string; subSize?: number; subColor?: string; align?: "center" | "left"; glow?: string; letter?: number;
};

export function paintLabel(g: CanvasRenderingContext2D, text: string, w: number, h: number, o: TexOpts) {
  g.clearRect(0, 0, w, h);
  if (o.bg || o.border) {
    const r = o.radius ?? h * 0.22; const b = o.borderW ?? 4;
    g.beginPath(); g.roundRect(b, b, w - b * 2, h - b * 2, r);
    if (o.bg) { g.fillStyle = o.bg; g.fill(); }
    if (o.border) { g.lineWidth = b; g.strokeStyle = o.border; g.stroke(); }
  }
  g.textBaseline = "middle"; g.textAlign = o.align ?? "center";
  const x = o.align === "left" ? w * 0.08 : w / 2;
  g.font = `${o.weight ?? 800} ${o.size}px ${o.font ?? FONT_SANS}`;
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = o.size * 0.5; }
  g.fillStyle = o.color ?? C.cream;
  const ty = o.sub ? h * 0.38 : h * 0.52;
  if (o.letter) (g as unknown as { letterSpacing: string }).letterSpacing = `${o.letter}px`;
  g.fillText(text, x, ty);
  g.shadowBlur = 0;
  if (o.sub) { g.font = `600 ${o.subSize ?? o.size * 0.45}px ${o.font ?? FONT_SANS}`; g.fillStyle = o.subColor ?? "rgba(247,242,228,.7)"; g.fillText(o.sub, x, h * 0.74); }
}

export function labelTex(text: string, px: [number, number], o: TexOpts) {
  const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1];
  paintLabel(c.getContext("2d")!, text, px[0], px[1], o);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Flat label (canvas text) as a plane; set `billboard` and call face(camera) each frame if wanted. */
export function labelPlane(text: string, w: number, px: [number, number], o: TexOpts, opts: { depthTest?: boolean } = {}) {
  const tex = labelTex(text, px, o);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * px[1] / px[0]), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: opts.depthTest ?? true, toneMapped: false }));
  return m;
}

/** Re-paintable label (e.g. a numeric readout). repaint(text) only redraws when text changes. */
export function liveLabel(w: number, px: [number, number], o: TexOpts, depthTest = true) {
  const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1];
  const g = c.getContext("2d")!; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let last = "";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * px[1] / px[0]), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest, toneMapped: false }));
  const repaint = (text: string, sub?: string) => { const k = text + "|" + (sub ?? ""); if (k === last) return; last = k; paintLabel(g, text, px[0], px[1], { ...o, sub }); tex.needsUpdate = true; };
  return { mesh, repaint };
}

/** Big vertical-gradient backdrop with a soft light pool. */
export function backdrop(top: string, bottom: string, pool: string, poolY = 0.45, w = 90, h = 60, poolA = 0.5) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  const rg = g.createRadialGradient(128, 512 * poolY, 4, 128, 512 * poolY, 190); rg.addColorStop(0, pool); rg.addColorStop(1, "rgba(0,0,0,0)");
  g.globalAlpha = poolA; g.fillStyle = rg; g.fillRect(0, 0, 256, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, depthWrite: false, toneMapped: false }));
}

export function dotTexture(dot = "#ffffff", cells = 24, px = 1024, r = 3, bg = "#05050a") {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, px, px); g.fillStyle = dot;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { g.beginPath(); g.arc((i + 0.5) * px / cells, (j + 0.5) * px / cells, r, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Kinetic headline: slides/pops in at `a`, holds, fades by `b`. Pure function of t. */
export function Kin(p: { t: number; a: number; b: number; text: string; fmt: FormatInfo; accent: string; top?: number; size?: number; sub?: string; hi?: string; align?: "center" | "left"; raw?: boolean }) {
  const k = win(p.t, p.a, p.a + 0.28, p.b - 0.25, p.b); if (k <= 0) return null;
  const e = easeOutBack(inv(p.a, p.a + 0.34, p.t), 1.5);
  const size = p.size ?? (p.fmt.portrait ? 128 : 92);
  const top = p.top ?? (p.fmt.portrait ? 112 : 70);
  const parts = p.hi ? p.text.split(p.hi) : [p.text];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.03, color: C.cream, opacity: clamp(k * 1.3), transform: `translateY(${(1 - e) * 46}px) scale(${0.92 + 0.08 * e})`, textShadow: "0 6px 34px rgba(0,0,0,.65)", textTransform: p.raw ? "none" : "uppercase", pointerEvents: "none" }}>
      {p.hi ? <>{parts[0]}<span style={{ color: p.accent }}>{p.hi}</span>{parts[1]}</> : p.text}
      {p.sub ? <div style={{ marginTop: 14, fontSize: size * 0.3, fontWeight: 700, letterSpacing: size * 0.02, color: p.accent, textTransform: "uppercase", opacity: easeOutCubic(inv(p.a + 0.15, p.a + 0.5, p.t)) }}>{p.sub}</div> : null}
    </div>
  );
}

/** Camera-facing label (sprite). */
export function labelSprite(text: string, w: number, px: [number, number], o: TexOpts) {
  const tex = labelTex(text, px, o);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(w, w * px[1] / px[0], 1); return s;
}
