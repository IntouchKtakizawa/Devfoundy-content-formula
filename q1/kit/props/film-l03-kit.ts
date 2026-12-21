import * as THREE from "three";
import { FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { clamp, inv, mulberry32, smooth } from "../../../components/core/math";
import type { CamKey } from "../../../components/core/camera";
import { addLights, col, floor, glowSprite, motes } from "../stage";
import { SHARED } from "../shared";
import { hAt, lossAt } from "./film-l03-math";

export const PAL = { purple: "#ae9de9", lav: "#c0bbff", orange: "#fb633e", soft: "#ffb482", cream: "#f7f2e4", green: "#7ee2a8", night: "#0d0c11", deep: "#2a2160", blue: "#3339a9" };
export const ramp = (t: number, a: number, b: number) => smooth(inv(a, b, t));
export const pulseAt = (t: number, c: number, w: number) => Math.exp(-(((t - c) / w) ** 2));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export { V };

/* ------------------------------------------------------------------ labels (crisp canvas sprites) */
export type LabelOpts = { h?: number; color?: string; weight?: number; glow?: number; aspect?: number; mono?: boolean };
export class Label {
  readonly sprite: THREE.Sprite;
  private cv: HTMLCanvasElement; private tex: THREE.CanvasTexture; private cur = ""; private curCol = "";
  private h: number; private aspect: number; private color: string; private weight: number; private glowPx: number; private mono: boolean;
  constructor(text: string, o: LabelOpts = {}) {
    this.h = o.h ?? 0.6; this.aspect = o.aspect ?? 4; this.color = o.color ?? PAL.cream; this.weight = o.weight ?? 800; this.glowPx = o.glow ?? 18; this.mono = !!o.mono;
    this.cv = document.createElement("canvas"); this.cv.width = 1024; this.cv.height = Math.round(1024 / this.aspect);
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const m = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, opacity: 1 });
    this.sprite = new THREE.Sprite(m); this.sprite.scale.set(this.h * this.aspect, this.h, 1);
    this.set(text, this.color);
  }
  set(text: string, color?: string) {
    const c = color ?? this.color;
    if (text === this.cur && c === this.curCol) return this;
    this.cur = text; this.curCol = c;
    const W = this.cv.width, H = this.cv.height, g = this.cv.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    let fs = H * 0.66; const fam = this.mono ? FONT_MONO : FONT_SANS;
    g.font = `${this.weight} ${fs}px ${fam}`;
    const mw = g.measureText(text).width; if (mw > W * 0.94) { fs *= (W * 0.94) / mw; g.font = `${this.weight} ${fs}px ${fam}`; }
    g.textAlign = "center"; g.textBaseline = "middle";
    if (this.glowPx > 0) { g.shadowColor = c; g.shadowBlur = this.glowPx * (fs / 160); g.fillStyle = c; g.fillText(text, W / 2, H * 0.53); g.fillText(text, W / 2, H * 0.53); }
    g.shadowBlur = 0; g.fillStyle = c; g.fillText(text, W / 2, H * 0.53);
    this.tex.needsUpdate = true;
    return this;
  }
  at(x: number, y: number, z: number) { this.sprite.position.set(x, y, z); return this; }
  show(a: number, s = 1) { this.sprite.material.opacity = clamp(a); this.sprite.visible = a > 0.004; this.sprite.scale.set(this.h * this.aspect * s, this.h * s, 1); return this; }
}

/* ------------------------------------------------------------------ nodes, cables, dials, arrows */
export function mkNode(r: number, hex: string) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({ color: "#1d1838", emissive: col(hex), emissiveIntensity: 0.25, metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 24), mat);
  const halo = glowSprite(hex, r * 5, 0.25);
  group.add(mesh, halo);
  return {
    group, mesh, mat, halo, r,
    glow(k: number) { mat.emissiveIntensity = 0.2 + 1.9 * k; halo.material.opacity = 0.1 + 0.65 * k; const s = r * (4.2 + 3.6 * k); halo.scale.set(s, s, 1); },
    tint(hex2: string) { mat.emissive.set(hex2); halo.material.color.set(hex2); },
    place(x: number, y: number, z: number) { group.position.set(x, y, z); return this; },
    scale(k: number) { group.scale.setScalar(Math.max(0.0001, k)); group.visible = k > 0.004; },
  };
}
export type NodeP = ReturnType<typeof mkNode>;

export function mkCable(a: THREE.Vector3, b: THREE.Vector3, r: number, hex: string, nP = 2) {
  const group = new THREE.Group();
  const dir = b.clone().sub(a), len = dir.length(); dir.normalize();
  const mat = new THREE.MeshStandardMaterial({ color: "#241f45", emissive: col(hex), emissiveIntensity: 0.3, metalness: 0.45, roughness: 0.3, transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14, 1), mat);
  mesh.position.copy(a).addScaledVector(dir, len / 2); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  group.add(mesh);
  const pulses: { m: THREE.Mesh; s: THREE.Sprite }[] = [];
  const pm = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < nP; i++) {
    const m = new THREE.Mesh(pm, new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(2.4) })); const s = glowSprite(hex, r * 12, 0.7);
    m.visible = s.visible = false; group.add(m, s); pulses.push({ m, s });
  }
  return {
    group, mesh, mat, a, b, len, r,
    at(u: number) { return a.clone().addScaledVector(dir, len * u); },
    glow(k: number) { mat.emissiveIntensity = 0.12 + 1.3 * k; },
    thick(s: number) { mesh.scale.set(s, 1, s); },
    show(k: number) { group.visible = k > 0.004; mat.opacity = clamp(k); },
    tint(h2: string) { mat.emissive.set(h2); pulses.forEach((p) => { (p.m.material as THREE.MeshBasicMaterial).color.set(h2).multiplyScalar(2.4); p.s.material.color.set(h2); }); },
    pulse(i: number, u: number, amp: number, size = 1) {
      const p = pulses[i]; if (!p) return; const on = amp > 0.01 && u >= 0 && u <= 1;
      p.m.visible = p.s.visible = on; if (!on) return;
      const q = this.at(u); p.m.position.copy(q); p.s.position.copy(q); p.m.scale.setScalar(r * 2.1 * amp * size); p.s.scale.setScalar(r * 14 * amp * size);
    },
  };
}
export type CableP = ReturnType<typeof mkCable>;

/** combination-lock dial facing +z. angle in radians (0 = up). */
export function mkDial(r: number, hex: string) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.32, 56), new THREE.MeshPhysicalMaterial({ color: "#26204a", metalness: 0.5, roughness: 0.28, clearcoat: 0.8, emissive: col(hex), emissiveIntensity: 0.12 }));
  body.rotation.x = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.06, 12, 56), new THREE.MeshStandardMaterial({ color: "#2a2552", emissive: col(hex), emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 }));
  ring.position.z = r * 0.1;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(r * 0.05, r * 0.16, r * 0.05), new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(1.4) }), 28);
  const d = new THREE.Object3D();
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; d.position.set(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, r * 0.18); d.rotation.z = -a; d.updateMatrix(); ticks.setMatrixAt(i, d.matrix); }
  const hand = new THREE.Group();
  const hm = new THREE.Mesh(new THREE.BoxGeometry(r * 0.14, r * 0.78, r * 0.1), new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(2.2) })); hm.position.set(0, r * 0.39, r * 0.2);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 16, 10), new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(2.2) })); cap.position.z = r * 0.2;
  hand.add(hm, cap);
  const halo = glowSprite(hex, r * 3.4, 0.2); halo.position.z = -r * 0.2;
  group.add(body, ring, ticks, hand, halo);
  return {
    group, hand, ring, halo,
    angle(a: number) { hand.rotation.z = -a; },
    glow(k: number) { (ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + 1.8 * k; halo.material.opacity = 0.1 + 0.5 * k; },
    scale(k: number) { group.scale.setScalar(Math.max(0.0001, k)); group.visible = k > 0.004; },
  };
}
export type DialP = ReturnType<typeof mkDial>;

/** arrow: shaft+cone. set(origin, direction, length) */
export function mkArrow(hex: string, r = 0.05) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(1.8) });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12, 1).translate(0, 0.5, 0), mat);
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, r * 7, 16).translate(0, r * 3.5, 0), mat);
  group.add(shaft, head);
  return {
    group, mat,
    set(o: THREE.Vector3, dir: THREE.Vector3, len: number) {
      group.position.copy(o); group.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
      const sl = Math.max(0.0001, len - r * 7); shaft.scale.set(1, sl, 1); head.position.y = sl; group.visible = len > 0.01;
    },
    tint(h2: string) { mat.color.set(h2).multiplyScalar(1.8); },
  };
}

/* ------------------------------------------------------------------ per-shot environment */
export type Env = { dim?: number; bg: string; fog?: [string, number, number]; floorY?: number; line?: string; accent?: string; motes?: [number, string, number, number?]; moteSpread?: [number, number, number] };
export function stageOf(ctx: { env: THREE.Texture }, E: Env) {
  const g = new THREE.Group(); addLights(g, E.accent ?? PAL.orange);
  if (E.dim) g.traverse((o) => { const l = o as THREE.Light; if (l.isLight) l.intensity *= E.dim!; });
  if (E.floorY !== undefined) g.add(floor(ctx.env, E.floorY, 160, E.line ?? "#6f67b8"));
  const m = E.motes ? motes(E.motes[0], E.moteSpread ?? [26, 14, 26], E.motes[1], E.motes[2], E.motes[3] ?? 0.05) : null;
  if (m) g.add(m.points);
  const bg = new THREE.Color(E.bg), fog = E.fog ? new THREE.Fog(E.fog[0], E.fog[1], E.fog[2]) : null;
  return {
    g,
    tick(abs: number) { const sc = g.parent as THREE.Scene | null; if (sc) { sc.background = bg; sc.fog = fog; } m?.update(abs); },
  };
}

/* ------------------------------------------------------------------ camera helpers */
export const cam = (t: number, p: [number, number, number], l: [number, number, number], fov = 30, v?: number, roll?: number): CamKey => ({ t, p, l, fov, v, roll });
/** orbit keys around centre c at radius r, height y, from angle a0 to a1 (rad, 0 = +z) over dur seconds */
export function arc(c: [number, number, number], r: number, y: number, a0: number, a1: number, t0: number, dur: number, fov = 30, look?: [number, number, number], n = 5): CamKey[] {
  const k: CamKey[] = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1), a = a0 + (a1 - a0) * u; k.push({ t: t0 + dur * u, p: [c[0] + Math.sin(a) * r, y + (i % 2 ? 0.08 : 0), c[2] + Math.cos(a) * r], l: look ?? c, fov, v: i === 0 || i === n - 1 ? 0.6 : 1 }); }
  return k;
}

/* ------------------------------------------------------------------ layered network */
export function mkLayered(layers: number[], dx: number, dy: number, r: number, hex: string, seed = 3) {
  const g = new THREE.Group(); const rnd = mulberry32(seed);
  const nodes: NodeP[][] = []; const cables: { c: CableP; li: number }[] = [];
  layers.forEach((n, i) => {
    const row: NodeP[] = [];
    for (let j = 0; j < n; j++) { const nd = mkNode(r, hex); nd.place((i - (layers.length - 1) / 2) * dx, (j - (n - 1) / 2) * dy, (rnd() - 0.5) * dy * 0.9); g.add(nd.group); row.push(nd); }
    nodes.push(row);
  });
  for (let i = 0; i < layers.length - 1; i++) for (const a of nodes[i]) for (const b of nodes[i + 1]) { const c = mkCable(a.group.position, b.group.position, r * 0.1 + rnd() * r * 0.1, hex, 1); g.add(c.group); cables.push({ c, li: i }); }
  return {
    g, nodes, cables,
    layerShow(i: number, k: number) { nodes[i].forEach((n, j) => n.scale(clamp(k * 1.4 - j * 0.1))); cables.forEach((x) => { if (x.li === i - 1 || x.li === i) x.c.show(Math.min(k, 1)); }); },
    /** signal sweep: p in [0, L-1]; glows nodes and runs pulses along cables */
    sweep(p: number, amp = 1) {
      nodes.forEach((row, i) => row.forEach((n) => n.glow(amp * pulseAt(p, i, 0.55) * 0.9 + 0.18)));
      cables.forEach((x) => { const u = p - x.li; x.c.pulse(0, u, amp * Math.sin(Math.PI * clamp(u))); x.c.glow(amp * 0.5 * pulseAt(p, x.li + 0.5, 0.6) + 0.12); });
    },
    all(fn: (n: NodeP) => void) { nodes.forEach((r2) => r2.forEach(fn)); },
  };
}

/* ------------------------------------------------------------------ generic surface + loss landscape */
export function mkSurface(o: { seg: number; x0: number; x1: number; z0: number; z1: number; f: (x: number, z: number) => number; color: (y: number) => [number, number, number]; wire?: number }) {
  const n = o.seg + 1; const pos = new Float32Array(n * n * 3), colr = new Float32Array(n * n * 3), idx: number[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = o.x0 + ((o.x1 - o.x0) * i) / o.seg, z = o.z0 + ((o.z1 - o.z0) * j) / o.seg, y = o.f(x, z), k = (j * n + i) * 3;
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; const c = o.color(y); colr[k] = c[0]; colr[k + 1] = c[1]; colr[k + 2] = c[2];
    if (i < o.seg && j < o.seg) { const a = j * n + i, b = a + 1, c2 = a + n, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(colr, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, emissive: col("#140c36"), emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, wireframe: true, transparent: true, opacity: o.wire ?? 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
  const group = new THREE.Group(); group.add(mesh, wire);
  return { group, mesh, wire, geo };
}
const lerpC = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const STOPS: [number, [number, number, number]][] = [[0, rgb("#2b1f7a")], [0.9, rgb("#6c58c9")], [2.2, rgb("#ae9de9")], [3.6, rgb("#ff9f7e")], [5.5, rgb("#fb633e")]];
export function heightColor(y: number): [number, number, number] {
  for (let i = 1; i < STOPS.length; i++) if (y <= STOPS[i][0]) return lerpC(STOPS[i - 1][1], STOPS[i][1], clamp((y - STOPS[i - 1][0]) / (STOPS[i][0] - STOPS[i - 1][0])));
  return STOPS[STOPS.length - 1][1];
}
export { lossAt };
export const KW = 3.4, WC = 1.2; // world units per weight unit, weight value at the centre of the map
export function mkLandscape(seg = 84) {
  const h = (KW * WC);
  return mkSurface({ seg, x0: -h, x1: h, z0: -h, z1: h, f: (x, z) => hAt(x / KW + WC, z / KW + WC), color: (y) => heightColor(y).map((v) => v * 0.8) as [number, number, number] });
}
export { hAt };
export const wx = (w: number) => (w - WC) * KW;
export const P3 = (w1: number, w2: number, k = 1, lift = 0) => V(wx(w1), hAt(w1, w2) * k + lift, wx(w2));

export function mkBall(r = 0.22, hex = PAL.orange) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22), new THREE.MeshPhysicalMaterial({ color: "#ffe2d6", emissive: col(hex), emissiveIntensity: 1.3, roughness: 0.18, clearcoat: 1 }));
  const halo = glowSprite(hex, r * 9, 0.6); group.add(mesh, halo);
  return { group, mesh, halo, r };
}

/* ------------------------------------------------------------------ drifting digit cloud (GPU points sampling a digit atlas) */
let atlasTex: THREE.Texture | null = null;
function digitAtlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement("canvas"); c.width = 1280; c.height = 128; const g = c.getContext("2d")!;
  g.font = `800 96px ${FONT_SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 10;
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * 128 + 64, 70);
  atlasTex = new THREE.CanvasTexture(c); atlasTex.colorSpace = THREE.SRGBColorSpace; SHARED.add(atlasTex); return atlasTex;
}
export function mkDigitCloud(count: number, spread: [number, number, number], hex: string, seed = 5, size = 70) {
  const rnd = mulberry32(seed); const base = new Float32Array(count * 3), digit = new Float32Array(count), rate = new Float32Array(count), sz = new Float32Array(count);
  for (let i = 0; i < count; i++) { base[i * 3] = (rnd() - 0.5) * spread[0]; base[i * 3 + 1] = (rnd() - 0.5) * spread[1]; base[i * 3 + 2] = (rnd() - 0.5) * spread[2]; digit[i] = Math.floor(rnd() * 10); rate[i] = 0.3 + rnd() * 1.6; sz[i] = 0.6 + rnd() * 0.8; }
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("aDigit", new THREE.BufferAttribute(digit, 1)); geo.setAttribute("aRate", new THREE.BufferAttribute(rate, 1)); geo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTex: { value: digitAtlas() }, uCol: { value: col(hex) }, uTime: { value: 0 }, uScale: { value: size }, uAmp: { value: 1 } },
    vertexShader: `attribute float aDigit; attribute float aRate; attribute float aSize; uniform float uScale; uniform float uTime; varying float vD; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale * 12.0 / max(-mv.z, 1.0), 2.0, 140.0);
        vD = mod(aDigit + floor(uTime * aRate * 1.5), 10.0); vA = clamp(1.4 - (-mv.z) / 40.0, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D uTex; uniform vec3 uCol; uniform float uAmp; varying float vD; varying float vA;
      void main(){ vec2 uv = vec2((vD + gl_PointCoord.x) / 10.0, 1.0 - gl_PointCoord.y); float a = texture2D(uTex, uv).a; gl_FragColor = vec4(uCol * 1.5, a * vA * uAmp); }`,
  });
  const points = new THREE.Points(geo, mat);
  const update = (t: number, amp = 1) => {
    for (let i = 0; i < count; i++) { const k = i * 3; pos[k] = base[k] + Math.sin(t * 0.3 + i) * 0.35; pos[k + 1] = base[k + 1] + Math.sin(t * 0.22 + i * 1.7) * 0.45; pos[k + 2] = base[k + 2] + Math.cos(t * 0.27 + i * 0.9) * 0.35; }
    geo.attributes.position.needsUpdate = true; mat.uniforms.uTime.value = t; mat.uniforms.uAmp.value = amp;
  };
  update(0); points.frustumCulled = false;
  return { points, update };
}

/* ------------------------------------------------------------------ pixel digit (a hand-drawn 3) */
const THREE_BITMAP = [
  "..XXXXX..", ".XX...XX.", ".X.....XX", "......XX.", ".....XX..", "...XXXX..", ".....XXX.", "......XX.", "X.....XX.", "XX...XXX.", ".XXXXXX..", "..XXXX...",
];
export const DIGIT_W = 9, DIGIT_H = 12;
export function digitPixels(blur: number): Float32Array {
  const src = new Float32Array(DIGIT_W * DIGIT_H); THREE_BITMAP.forEach((row, y) => [...row].forEach((c, x) => { src[y * DIGIT_W + x] = c === "X" ? 1 : 0; }));
  let cur = src;
  for (let it = 0; it < Math.round(blur); it++) {
    const nx = new Float32Array(src.length);
    for (let y = 0; y < DIGIT_H; y++) for (let x = 0; x < DIGIT_W; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < DIGIT_W && yy < DIGIT_H) { s += cur[yy * DIGIT_W + xx]; n++; } } nx[y * DIGIT_W + x] = s / n; }
    cur = nx;
  }
  return cur;
}
export function mkPixelDigit(px: number, hex: string) {
  const n = DIGIT_W * DIGIT_H; const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(px * 0.9, px * 0.9, px * 0.5), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.9, roughness: 0.4 }), n);
  const sharp = digitPixels(0), soft = digitPixels(3); const rnd = mulberry32(77); const noise = Array.from({ length: n }, () => rnd());
  const d = new THREE.Object3D(); const c = new THREE.Color(); const base = new THREE.Color(hex);
  /** sharp 0..1 : 0 = blurry noisy, 1 = crisp */
  const set = (sharpK: number) => {
    for (let i = 0; i < n; i++) {
      const x = i % DIGIT_W, y = Math.floor(i / DIGIT_W); const v = soft[i] * 0.7 + noise[i] * 0.3; const val = v + (sharp[i] - v) * sharpK;
      d.position.set((x - (DIGIT_W - 1) / 2) * px, -(y - (DIGIT_H - 1) / 2) * px, 0); d.scale.set(1, 1, 0.3 + val * 1.8); d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
      c.copy(base).multiplyScalar(0.12 + val * 1.6); inst.setColorAt(i, c);
    }
    inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  };
  set(0); return { inst, set };
}

/** pixelated wall of digit tiles (MNIST-like look, hand-jittered glyphs); real glyph shapes come from the system font */
export function mnistWallTexture(cols: number, rows: number, seed = 9) {
  const T = 28, c = document.createElement("canvas"); c.width = cols * T; c.height = rows * T; const g = c.getContext("2d")!; const rnd = mulberry32(seed);
  g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff"; g.strokeStyle = "#fff";
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    g.save(); g.translate(i * T + 14 + (rnd() - 0.5) * 3, j * T + 15 + (rnd() - 0.5) * 3); g.rotate((rnd() - 0.5) * 0.5); g.transform(1, 0, (rnd() - 0.5) * 0.35, 1, 0, 0);
    g.font = `700 ${19 + rnd() * 3}px ${FONT_SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 0.8; const ch = String(Math.floor(rnd() * 10)); g.fillText(ch, 0, 1); g.strokeText(ch, 0, 1); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
