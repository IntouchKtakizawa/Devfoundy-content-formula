// Film-G shared helpers (own props; not part of the shared kit). Pure, deterministic.
import React from "react";
import * as THREE from "three";
import type { CamKey } from "../../../components/core/camera";
import { C, FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, mulberry32, smooth, win } from "../../../components/core/math";
import { glow } from "../stage";
import type { Timeline } from "../types";

export const TAU = Math.PI * 2;
export const col = (h: string) => new THREE.Color(h);

type MatOpts = { m?: number; r?: number; e?: string; ei?: number; o?: number; envI?: number; cc?: number };
/** Lit PBR material with the shared environment. */
export function pbr(env: THREE.Texture, color: string, o: MatOpts = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color: col(color), metalness: o.m ?? 0.3, roughness: o.r ?? 0.4, envMap: env, envMapIntensity: o.envI ?? 1, emissive: col(o.e ?? "#000000"), emissiveIntensity: o.ei ?? 0, clearcoat: o.cc ?? 0, clearcoatRoughness: 0.15 });
  if (o.o !== undefined && o.o < 1) { m.transparent = true; m.opacity = o.o; }
  return m;
}

/** Unlit additive/emissive material (beams, glows). */
export function beam(hex: string, opacity = 0.9, additive = true) {
  return new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false });
}

/** Set opacity on every material under obj (relative to its authored opacity) and hide when ~0. */
export function fade(obj: THREE.Object3D, k: number) {
  const kk = Math.max(0, Math.min(1, k));
  obj.visible = kk > 0.003;
  if (!obj.visible) return;
  obj.traverse((o) => {
    const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!mm) return;
    for (const m of Array.isArray(mm) ? mm : [mm]) {
      const u = m.userData as { b?: number };
      if (u.b === undefined) u.b = m.opacity;
      if (kk < 0.999 || u.b < 1) { m.transparent = true; }
      m.opacity = u.b * kk;
    }
  });
}

/** Crisp text plane (transparent canvas). height in world units; returns mesh with width by aspect. */
export function label(text: string, h: number, o: { color?: string; weight?: number; font?: string; bg?: string; pad?: number; border?: string; align?: "center" | "left" } = {}) {
  const px = 160; const font = `${o.weight ?? 800} ${px}px ${o.font ?? FONT_SANS}`;
  const c = document.createElement("canvas"); const g = c.getContext("2d")!;
  g.font = font; const tw = Math.ceil(g.measureText(text).width); const pad = (o.pad ?? 0.25) * px;
  c.width = tw + pad * 2; c.height = px * 1.5;
  const g2 = c.getContext("2d")!; g2.font = font; g2.textBaseline = "middle";
  if (o.bg) { g2.fillStyle = o.bg; roundRect(g2, 0, 0, c.width, c.height, c.height * 0.3); g2.fill(); }
  if (o.border) { g2.strokeStyle = o.border; g2.lineWidth = 6; roundRect(g2, 3, 3, c.width - 6, c.height - 6, c.height * 0.3); g2.stroke(); }
  g2.fillStyle = o.color ?? C.cream; g2.textAlign = "center"; g2.fillText(text, c.width / 2, c.height / 2 + px * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const w = (c.width / c.height) * h * 1.5;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 1.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  (m.userData as { w: number }).w = w; return m;
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export const mono = FONT_MONO;

/** Gradient + soft radial backdrop dome (BackSide). Stops are CSS colours top->bottom. */
export function backdrop(stops: string[], radial?: { x: number; y: number; hex: string; a: number }) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach((s, i) => gr.addColorStop(i / (stops.length - 1), s)); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (radial) { const rg = g.createRadialGradient(radial.x * 512, radial.y * 512, 0, radial.x * 512, radial.y * 512, 300); rg.addColorStop(0, hexA(radial.hex, radial.a)); rg.addColorStop(1, hexA(radial.hex, 0)); g.fillStyle = rg; g.fillRect(0, 0, 512, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = -10; return m;
}
export function hexA(hex: string, a: number) { const c = col(hex); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`; }

/** Studio lights with explicit colours. */
export function lights(g: THREE.Object3D, o: { key?: string; rim: string; fill?: string; amb?: number; keyI?: number } ) {
  g.add(new THREE.AmbientLight(0xffffff, o.amb ?? 0.3));
  const k = new THREE.DirectionalLight(col(o.key ?? "#ffffff"), o.keyI ?? 2.4); k.position.set(4, 9, 6); g.add(k);
  const r = new THREE.PointLight(col(o.rim), 80, 48, 1.5); r.position.set(-6, 3.5, -5); g.add(r);
  const f = new THREE.PointLight(col(o.fill ?? "#8e92ff"), 40, 40, 1.6); f.position.set(7, 2, 4); g.add(f);
}

/** Glossy reflective-ish dark ground with a soft pool of light. */
export function ground(env: THREE.Texture, y: number, hex: string, pool?: string, size = 140) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), pbr(env, hex, { m: 0.5, r: 0.35, envI: 0.12 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; g.add(m);
  if (pool) { const p = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: glow(), color: col(pool), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); p.rotation.x = -Math.PI / 2; p.position.y = y + 0.01; g.add(p); }
  return g;
}

/** Soft additive sprite (shared glow texture). */
export function halo(hex: string, size: number, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: col(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.scale.set(size, size, 1); return s;
}

/** Deterministic drifting motes with per-particle drift vector; update(t). */
export function drift(count: number, spread: [number, number, number], hex: string, seed: number, size = 0.07, vel: [number, number, number] = [0, 0.12, 0]) {
  const rnd = mulberry32(seed); const base = new Float32Array(count * 3); const pos = new Float32Array(count * 3); const ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { base[i * 3] = (rnd() - 0.5) * spread[0]; base[i * 3 + 1] = (rnd() - 0.5) * spread[1]; base[i * 3 + 2] = (rnd() - 0.5) * spread[2]; ph[i] = rnd(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glow(), color: col(hex), size, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false }));
  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      const k = i * 3; const w = Math.sin(t * 0.22 + ph[i] * TAU);
      pos[k] = base[k] + Math.sin(t * 0.3 + ph[i] * 20) * 0.35 + vel[0] * w * 6;
      pos[k + 1] = base[k + 1] + Math.sin(t * 0.4 + ph[i] * 9) * 0.15 + vel[1] * w * 8;
      pos[k + 2] = base[k + 2] + Math.cos(t * 0.25 + ph[i] * 13) * 0.35 + vel[2] * w * 6;
    }
    g.attributes.position.needsUpdate = true;
  };
  update(0); pts.frustumCulled = false; return { points: pts, update };
}

/** Lathe from [radius, y] points. */
export function lathe(pts: [number, number][], mat: THREE.Material, seg = 40) {
  return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
}

/** Camera key with the hero lifted into the upper part of a portrait frame (lift = fraction of visible height). */
export function ck(t: number, p: [number, number, number], l: [number, number, number], fov = 32, v?: number, lift = 0.17, roll?: number): CamKey {
  const d = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]); const H = 2 * d * Math.tan((fov * Math.PI) / 360); const s = H * lift;
  return { t, p: [p[0], p[1] - s, p[2]], l: [l[0], l[1] - s, l[2]], fov, v, roll };
}

// ---------- overlay (DOM) helpers: pure functions of t ----------
export type KinProps = { t: number; a: number; b: number; text: string; top: number; size?: number; color?: string; accent?: string; dot?: boolean; left?: number; align?: "center" | "left"; mono?: boolean; weight?: number; spacing?: number; tag?: boolean };
/** Pop-in kinetic word between times a..b (absolute seconds). */
export function Kin(p: KinProps) {
  const k = win(p.t, p.a, p.a + 0.28, p.b - 0.25, p.b); if (k <= 0.001) return null;
  const pop = easeOutBack(inv(p.a, p.a + 0.35, p.t), 1.6); const sz = p.size ?? 120;
  const st: React.CSSProperties = { position: "absolute", left: p.left ?? 0, right: p.left !== undefined ? undefined : 0, top: p.top, textAlign: p.align ?? "center", fontFamily: p.mono ? FONT_MONO : FONT_SANS, fontWeight: p.weight ?? 900, fontSize: sz, letterSpacing: p.spacing ?? -sz * 0.035, lineHeight: 1, color: p.color ?? C.cream, opacity: k, transform: `translateY(${(1 - easeOutCubic(inv(p.a, p.a + 0.4, p.t))) * 36}px) scale(${0.9 + 0.1 * pop})`, textShadow: "0 6px 34px rgba(0,0,0,.65)", whiteSpace: "nowrap", pointerEvents: "none" };
  if (p.tag) { st.display = "flex"; st.justifyContent = "center"; }
  return <div style={st}>{p.tag ? <span style={{ padding: `${sz * 0.22}px ${sz * 0.5}px`, border: `3px solid ${p.accent ?? C.orange}`, borderRadius: sz, background: "rgba(13,12,17,.55)" }}>{p.text}</span> : <>{p.text}{p.dot !== false && <span style={{ color: p.accent ?? C.orange }}>.</span>}</>}</div>;
}
/** Tiny honest-illustration note in the top corner. */
export function Note({ t, text, from = 0.8, to = 1e9, top = 70 }: { t: number; text: string; from?: number; to?: number; top?: number }) {
  const k = win(t, from, from + 0.5, to - 0.4, to); if (k <= 0.001) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", fontFamily: FONT_MONO, fontSize: 30, letterSpacing: 3, color: "rgba(247,242,228,.62)", opacity: k, textTransform: "uppercase" }}>{text}</div>;
}
export { smooth, inv, easeOutCubic, win, easeOutBack };

/** Safe word/phrase lookup: falls back to a fraction of sentence `sent` if the phrase is not in the alignment. */
export function fw(T: Timeline, needle: string, nth = 0, fb: { sent: number; f: number } = { sent: 0, f: 0.5 }) {
  try { return T.find(needle, nth); } catch { const s = T.sentence(fb.sent); const a = s.s + (s.e - s.s) * fb.f; return { s: a, e: a + 0.3, index: -1 }; }
}
/** smooth 0..1 ramp between absolute times */
export const ramp = (t: number, a: number, b: number) => smooth(inv(a, b, t));
