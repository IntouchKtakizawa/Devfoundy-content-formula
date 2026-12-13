import * as THREE from "three";
import { clamp, mulberry32, smooth } from "../../../../components/core/math";
import { CITIES } from "../kit/earth";
import { box, cyl, mat } from "../kit/materials";
import { hf } from "./net_dc";

/** Star shell around the Earth + a few orbiting satellites. */
export function buildSpace() {
  const group = new THREE.Group();
  const r = mulberry32(2);
  const n = 2600, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const th = r() * 6.283, ph = Math.acos(2 * r() - 1), R = 60;
    p[i * 3] = R * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = R * Math.cos(ph); p[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
    const k = 0.35 + r() * 0.65; col.setHSL(0.58 + (r() - 0.5) * 0.12, 0.3, k * 0.8); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  stars.frustumCulled = false; group.add(stars);
  const sats: { g: THREE.Group; inc: number; ph: number; rad: number; sp: number; lamp: THREE.Mesh }[] = [];
  const lampM = new THREE.MeshBasicMaterial({ color: 0x7fd6ff, toneMapped: false });
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group();
    s.add(box([0.026, 0.014, 0.014], mat("#c9ced6", { metal: 0.6, rough: 0.4 })), box([0.002, 0.03, 0.1], mat("#1f4f9a", { metal: 0.4 }), [0.022, 0, 0]), box([0.002, 0.03, 0.1], mat("#1f4f9a", { metal: 0.4 }), [-0.022, 0, 0]), cyl(0.002, 0.03, mat("#aaa"), [0, 0.02, 0]));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), lampM); lamp.position.set(0, 0.04, 0); s.add(lamp);
    group.add(s); sats.push({ g: s, inc: (i - 2.5) * 0.35, ph: i * 1.1, rad: 1.2 + (i % 3) * 0.06, sp: 0.14 + (i % 2) * 0.05, lamp });
  }
  return {
    group,
    update(t: number) {
      sats.forEach((s, i) => { const a = t * s.sp + s.ph; s.g.position.set(Math.cos(a) * s.rad, Math.sin(a) * Math.sin(s.inc) * s.rad, Math.sin(a) * Math.cos(s.inc) * s.rad); s.g.rotation.set(0.4, a, 0.2 * i); s.lamp.visible = Math.floor(t * 1.4 + i) % 2 === 0; });
    },
  };
}

/** A world of devices as glowing dots; they go quiet in a hashed order over [t0, t1]. */
export function buildDevices(t0: number, t1: number) {
  const group = new THREE.Group();
  const r = mulberry32(61);
  const N = 26000;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const base = new Float32Array(N * 3), rank = new Float32Array(N), tw = new Float32Array(N);
  const palette = [new THREE.Color("#7fd6ff"), new THREE.Color("#ffd28a"), new THREE.Color("#b6a4ff"), new THREE.Color("#8affc9")];
  const gauss = () => (r() + r() + r() - 1.5) / 1.5;
  let i = 0;
  // clusters at real-world city positions on a flat "equirectangular" sheet, plus sparse scatter
  for (const [, la, lo] of CITIES) {
    const cx = lo * 0.22, cz = -la * 0.3;
    const cnt = 300 + Math.floor(r() * 260), sp = 0.8 + r() * 1.8;
    for (let k = 0; k < cnt && i < N - 7000; k++, i++) { pos[i * 3] = cx + gauss() * sp * 1.8; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = cz + gauss() * sp; }
  }
  for (; i < N; i++) { pos[i * 3] = (r() - 0.5) * 80; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = (r() - 0.5) * 36; }
  for (let k = 0; k < N; k++) {
    const c = palette[Math.floor(r() * (r() < 0.6 ? 2 : 4))]; base[k * 3] = c.r; base[k * 3 + 1] = c.g; base[k * 3 + 2] = c.b;
    rank[k] = r(); tw[k] = r() * 6.28; pos[k * 3 + 1] = (r() - 0.5) * 0.03;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const sprite = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d")!; const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.26, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false; group.add(pts);
  // faint sheet underneath so the map reads as a surface
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(110, 46), new THREE.MeshBasicMaterial({ color: 0x07101e }));
  sheet.rotation.x = -Math.PI / 2; sheet.position.y = -0.05; group.add(sheet);
  return {
    group,
    update(t: number) {
      for (let k = 0; k < N; k++) {
        const q = smooth(clamp((t - (t0 + rank[k] * (t1 - t0) * 0.85)) / ((t1 - t0) * 0.15)));
        const lit = (1 - q) * (0.85 + 0.15 * Math.sin(t * 2 + tw[k])) + q * 0.09;
        const m = lit * 1.55;
        col[k * 3] = base[k * 3] * m; col[k * 3 + 1] = base[k * 3 + 1] * m; col[k * 3 + 2] = base[k * 3 + 2] * m;
      }
      (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}
void hf;
