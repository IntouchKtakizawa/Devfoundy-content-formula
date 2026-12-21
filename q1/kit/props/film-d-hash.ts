import * as THREE from "three";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { mulberry32 } from "../../../components/core/math";
import { FONT_MONO } from "../../../components/brand/tokens";
import { glow } from "../stage";
import { rrect } from "./film-d-common";

export const N = 8, GAP = 0.58;

export function bitsFor(seed: number) { const r = mulberry32(seed); return Array.from({ length: N * N }, () => (r() < 0.5 ? 0 : 1)); }
/** Exactly half of the 64 positions (seeded) differ: the avalanche. */
export function flipMask(seed: number) { const r = mulberry32(seed); const idx = Array.from({ length: N * N }, (_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } const m = new Array(N * N).fill(0); idx.slice(0, 32).forEach((i) => { m[i] = 1; }); return m; }
export const CENTER = { i: 3, j: 4 };
export const cellDist = (idx: number) => Math.hypot(Math.floor(idx / N) - CENTER.i, (idx % N) - CENTER.j);

function decal(hex: string, bit: number, flip180: boolean) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  if (flip180) { g.translate(256, 256); g.rotate(Math.PI); }
  const on = bit === 1;
  g.fillStyle = on ? "#f7f2e4" : "#15131f"; rrect(g, 8, 8, 240, 240, 46); g.fill();
  g.lineWidth = 10; g.strokeStyle = hex; g.globalAlpha = on ? 1 : 0.9; rrect(g, 8, 8, 240, 240, 46); g.stroke(); g.globalAlpha = 1;
  g.font = `800 170px ${FONT_MONO}`; g.fillStyle = on ? "#3a2f66" : hex; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(bit), 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** 8x8 board of bit-cubes lying flat. Top face shows the bit; rotation.x = PI shows the opposite face. */
export function makeBoard(env: THREE.Texture, hex = "#ae9de9") {
  const g = new THREE.Group(); const S = 0.5;
  const body = new THREE.MeshStandardMaterial({ color: "#2b2540", metalness: 0.85, roughness: 0.28, envMap: env, envMapIntensity: 1.2 });
  const m0 = new THREE.MeshBasicMaterial({ map: decal(hex, 0, false), toneMapped: false }), m1 = new THREE.MeshBasicMaterial({ map: decal(hex, 1, true), toneMapped: false });
  const bg = new RoundedBoxGeometry(S, S, S, 3, 0.07), pg = new THREE.PlaneGeometry(S * 0.84, S * 0.84);
  const cubes: { g: THREE.Group; halo: THREE.Sprite }[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const c = new THREE.Group(); c.add(new THREE.Mesh(bg, body));
    const top = new THREE.Mesh(pg, m0); top.rotation.x = -Math.PI / 2; top.position.y = S / 2 + 0.004; c.add(top);
    const bot = new THREE.Mesh(pg, m1); bot.rotation.x = Math.PI / 2; bot.position.y = -S / 2 - 0.004; c.add(bot);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: new THREE.Color(hex), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(1.3); halo.position.y = 0.2; c.add(halo);
    const holder = new THREE.Group(); holder.position.set((i - 3.5) * GAP, 0, (j - 3.5) * GAP); holder.add(c); g.add(holder);
    cubes.push({ g: c, halo });
  }
  /** per-cube pose: bit shown (0..1 float, 1 = flipped face), hop height, halo opacity, scale */
  const pose = (idx: number, bit: number, hop: number, halo: number, scale = 1) => {
    const c = cubes[idx]; c.g.rotation.x = Math.PI * bit; c.g.position.y = hop; c.g.scale.setScalar(Math.max(0.0001, scale)); c.halo.material.opacity = Math.min(1, halo); c.g.visible = scale > 0.002;
  };
  return { group: g, cubes, pose };
}

export function frameOutline(hex: string, size = N * GAP + 0.3) {
  const pts: THREE.Vector3[] = []; const h = size / 2, r = 0.25; const seg = 8;
  const corner = (cx: number, cz: number, a0: number) => { for (let k = 0; k <= seg; k++) { const a = a0 + (k / seg) * (Math.PI / 2); pts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r)); } };
  corner(h - r, h - r, 0); corner(-h + r, h - r, Math.PI / 2); corner(-h + r, -h + r, Math.PI); corner(h - r, -h + r, Math.PI * 1.5); pts.push(pts[0].clone());
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.8, toneMapped: false })); return l;
}
