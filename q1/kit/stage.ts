import * as THREE from "three";
import { glowTexture, makeDust } from "../../components/core/common";
import { C } from "../../components/brand/tokens";
import { mulberry32 } from "../../components/core/math";
import { UIPanel, setGlowTexture } from "../../components/scene/panels";
import type { ShotCtx } from "./types";
import { SHARED } from "./shared";

export const col = (hex: string) => new THREE.Color(hex);

let glowTex: THREE.Texture | null = null;
export function glow() {
  if (!glowTex) { glowTex = glowTexture(128); SHARED.add(glowTex); setGlowTexture(glowTex); }
  return glowTex;
}

/** Key/rim/fill lights in brand colours. Returns nothing; adds to group. */
export function addLights(group: THREE.Object3D, accent: string = C.orange) {
  group.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 8, 6); group.add(key);
  const rim = new THREE.PointLight(new THREE.Color(accent), 60, 40, 1.6); rim.position.set(-6, 3, -4); group.add(rim);
  const fill = new THREE.PointLight(0x8e92ff, 45, 40, 1.6); fill.position.set(7, 2, 3); group.add(fill);
}

/** Procedural grid texture (emissive lines on near-black) for reflective floors. */
export function gridTexture(lineHex = "#8e92ff", cells = 16, px = 1024) {
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d")!;
  g.fillStyle = "#07070b"; g.fillRect(0, 0, px, px);
  g.strokeStyle = lineHex; g.globalAlpha = 0.55; g.lineWidth = 3;
  for (let i = 0; i <= cells; i++) { const p = (i / cells) * px; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, px); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(px, p); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function floor(env: THREE.Texture, y = -1.6, size = 120, line = "#8e92ff") {
  const tex = gridTexture(line); tex.repeat.set(size / 8, size / 8);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.28, envMap: env, envMapIntensity: 0.9 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

/** Soft additive glow sprite. */
export function glowSprite(hex: string, size: number, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: col(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); return s;
}

/** Drifting dust / data motes, deterministic by seed; call update(t). */
export function motes(count: number, spread: [number, number, number], hex: string, seed = 1, size = 0.05) {
  const rnd = mulberry32(seed); const g = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3); const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { base[i * 3] = (rnd() - 0.5) * spread[0]; base[i * 3 + 1] = (rnd() - 0.5) * spread[1]; base[i * 3 + 2] = (rnd() - 0.5) * spread[2]; }
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glow(), color: col(hex), size, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  const update = (t: number) => { for (let i = 0; i < count; i++) { const k = i * 3; pos[k] = base[k] + Math.sin(t * 0.25 + i) * 0.25; pos[k + 1] = base[k + 1] + ((t * 0.12 + i * 0.37) % 1) * 0.6; pos[k + 2] = base[k + 2] + Math.cos(t * 0.2 + i * 1.3) * 0.25; } g.attributes.position.needsUpdate = true; };
  update(0); return { points: m, update };
}

/** A UIPanel with sensible defaults. `draw(g, localT)` paints at `px` resolution; world width `w`. */
export function panel(ctx: ShotCtx, w: number, px: [number, number], draw: (g: CanvasRenderingContext2D, t: number) => void, opts: { animated?: boolean; glow?: string; radius?: number } = {}) {
  return new UIPanel({ w, px, draw, animated: opts.animated ?? true, radius: opts.radius ?? 28, glow: opts.glow ?? "#8e92ff", env: ctx.env, thick: 0.06 });
}

export { makeDust };
