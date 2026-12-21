// Props for film l01 "How a Chess Engine Thinks": palette, glass board, lathe/extrude chess pieces, labels, glyph particle clouds, ribbons.
// Everything is built per shot (disposeTree frees geometry/materials), nothing is cached at module level except plain data.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, mulberry32 } from "../../../components/core/math";
import { glow } from "../stage";

export const PAL = {
  ember: "#ff8c32", gold: "#ffad59", night: "#0d0c11", forge: "#141414", ice: "#9fb4ff", blue: "#3339a9", periwinkle: "#8e92ff",
  red: "#ff3b4e", cream: "#f7f2e4", teal: "#46d6c8", green: "#5fe3a1", glass: "#cfd8f5", ink: "#1b1e33",
};
export const col = (h: string) => new THREE.Color(h);

/** Big gradient sphere behind everything: gives each chapter its own tone. */
export function backdrop(top: string, mid: string, bottom: string, r = 160) {
  const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(0.5, mid); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  m.renderOrder = -100; return m;
}

/** Glossy dark floor with faint concentric rings that fades out radially. */
export function glassFloor(env: THREE.Texture, y: number, ring: string = PAL.ember, r = 70, base = "#15141b") {
  const S = 512; const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  g.strokeStyle = ring; g.lineWidth = 1.6;
  for (let i = 1; i < 14; i++) { g.globalAlpha = 0.16; g.beginPath(); g.arc(S / 2, S / 2, i * (S / 28), 0, Math.PI * 2); g.stroke(); }
  g.globalAlpha = 1; g.globalCompositeOperation = "destination-in";
  const rg = g.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S / 2); rg.addColorStop(0, "rgba(0,0,0,1)"); rg.addColorStop(0.6, "rgba(0,0,0,.55)"); rg.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: t, metalness: 0.85, roughness: 0.36, envMap: env, envMapIntensity: 1.0, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

/** Lighting rig with a per-chapter colour accent. */
export function rig(g: THREE.Object3D, o: { key?: number; rim?: string; fill?: string; amb?: number; kp?: [number, number, number] } = {}) {
  g.add(new THREE.AmbientLight(0xffffff, o.amb ?? 0.22));
  const key = new THREE.DirectionalLight(0xfff2e0, o.key ?? 1.25); const kp = o.kp ?? [5, 9, 6]; key.position.set(kp[0], kp[1], kp[2]); g.add(key);
  const rim = new THREE.PointLight(col(o.rim ?? PAL.ember), 38, 45, 1.5); rim.position.set(-7, 4, -5); g.add(rim);
  const fill = new THREE.PointLight(col(o.fill ?? PAL.periwinkle), 28, 45, 1.5); fill.position.set(8, 3, 4); g.add(fill);
}

export function halo(hex: string, size: number, opacity = 0.4, pos: [number, number, number] = [0, 0, 0]) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: col(hex), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1); s.position.set(pos[0], pos[1], pos[2]); return s;
}

/** Text label as a camera-facing sprite (painted once). worldH = height in world units. */
export function label(text: string, o: { color?: string; worldH?: number; weight?: number; font?: string; bg?: string; pad?: number; sub?: string; subColor?: string } = {}) {
  const px = 96; const f = `${o.weight ?? 800} ${px}px ${o.font ?? '"Helvetica Neue", Helvetica, Arial, sans-serif'}`;
  const c = document.createElement("canvas"); const g = c.getContext("2d")!; g.font = f;
  const tw = Math.ceil(g.measureText(text).width); const pad = o.pad ?? 24; const subH = o.sub ? Math.round(px * 0.5) : 0;
  const sw = o.sub ? (() => { g.font = `600 ${Math.round(px * 0.42)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; return Math.ceil(g.measureText(o.sub!).width); })() : 0;
  c.width = Math.max(tw, sw) + pad * 2; c.height = Math.round(px * 1.3) + subH + pad * 2;
  const g2 = c.getContext("2d")!;
  if (o.bg) { g2.fillStyle = o.bg; g2.beginPath(); g2.roundRect(0, 0, c.width, c.height, 28); g2.fill(); }
  g2.font = f; g2.fillStyle = o.color ?? PAL.cream; g2.textAlign = "center"; g2.textBaseline = "middle";
  g2.fillText(text, c.width / 2, pad + px * 0.62);
  if (o.sub) { g2.font = `600 ${Math.round(px * 0.42)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g2.fillStyle = o.subColor ?? PAL.gold; g2.fillText(o.sub, c.width / 2, pad + px * 1.3 + subH * 0.45); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  const wh = (o.worldH ?? 0.6) * 1.45; s.scale.set((wh * c.width) / c.height, wh, 1); return s;
}
export function setOp(o: THREE.Object3D, v: number) {
  const s = o as THREE.Sprite; if (s.material && "opacity" in (s.material as THREE.Material)) (s.material as THREE.SpriteMaterial).opacity = v; o.visible = v > 0.004;
}

/** Flat canvas-textured quad (honest painted UI / paper / checker). */
export function plate(w: number, h: number, px: [number, number], draw: (c: CanvasRenderingContext2D) => void, o: { thick?: number; body?: string; env?: THREE.Texture } = {}) {
  const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1]; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const grp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  face.position.z = (o.thick ?? 0.05) / 2 + 0.002; grp.add(face);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, o.thick ?? 0.05), new THREE.MeshStandardMaterial({ color: o.body ?? "#262431", metalness: 0.8, roughness: 0.3, envMap: o.env ?? null, envMapIntensity: 1.1, transparent: true }));
  grp.add(body);
  const set = (v: number) => { (face.material as THREE.MeshBasicMaterial).opacity = v; (body.material as THREE.MeshStandardMaterial).opacity = v; grp.visible = v > 0.004; };
  return { group: grp, set, face, body };
}

// ---------------------------------------------------------------- pieces
export type Kind = "p" | "n" | "b" | "r" | "q" | "k";
export type Pc = { k: Kind; c: "w" | "b"; f: number; r: number };
const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const ball = (r: number, y: number, sx = 1, sy = 1, x = 0, z = 0) => { const g = new THREE.SphereGeometry(r, 20, 14); g.scale(sx, sy, sx); g.translate(x, y, z); return g; };
const bx = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const merge = (gs: THREE.BufferGeometry[]) => { const m = mergeGeometries(gs.map((g) => { const n = g.index ? g.toNonIndexed() : g; return n; }), false); if (!m) throw new Error("merge failed"); gs.forEach((g) => g.dispose()); return m; };

export function pieceGeometry(k: Kind): THREE.BufferGeometry {
  switch (k) {
    case "p": return merge([lathe([[0, 0], [0.34, 0], [0.35, 0.05], [0.3, 0.11], [0.19, 0.2], [0.14, 0.34], [0.2, 0.4], [0.2, 0.45], [0.12, 0.49], [0.12, 0.52]]), ball(0.19, 0.66)]);
    case "r": return merge([lathe([[0, 0], [0.38, 0], [0.39, 0.06], [0.33, 0.13], [0.27, 0.2], [0.24, 0.55], [0.32, 0.6], [0.32, 0.74], [0, 0.74]]), bx(0.14, 0.14, 0.14, 0.2, 0.81, 0.2), bx(0.14, 0.14, 0.14, -0.2, 0.81, 0.2), bx(0.14, 0.14, 0.14, 0.2, 0.81, -0.2), bx(0.14, 0.14, 0.14, -0.2, 0.81, -0.2)]);
    case "b": return merge([lathe([[0, 0], [0.36, 0], [0.37, 0.05], [0.3, 0.12], [0.2, 0.2], [0.14, 0.45], [0.2, 0.5], [0.2, 0.54], [0.12, 0.58]]), ball(0.19, 0.85, 1, 1.45), ball(0.06, 1.2)]);
    case "q": return merge([lathe([[0, 0], [0.4, 0], [0.41, 0.06], [0.33, 0.14], [0.22, 0.24], [0.17, 0.6], [0.24, 0.74], [0.3, 0.96], [0.2, 0.96], [0, 0.9]]), ball(0.09, 1.06), ...[0, 1, 2, 3, 4, 5].map((i) => ball(0.045, 0.99, 1, 1, Math.cos((i / 6) * Math.PI * 2) * 0.25, Math.sin((i / 6) * Math.PI * 2) * 0.25))]);
    case "k": return merge([lathe([[0, 0], [0.4, 0], [0.41, 0.06], [0.33, 0.14], [0.22, 0.24], [0.17, 0.7], [0.26, 0.85], [0.28, 1.0], [0, 1.0]]), bx(0.1, 0.34, 0.1, 0, 1.17, 0), bx(0.3, 0.1, 0.1, 0, 1.22, 0)]);
    default: {
      const base = lathe([[0, 0], [0.36, 0], [0.37, 0.05], [0.28, 0.12], [0.26, 0.2], [0, 0.2]]);
      const s = new THREE.Shape(); const P: [number, number][] = [[-0.3, 0.18], [-0.28, 0.5], [-0.2, 0.78], [-0.08, 0.98], [0.02, 1.08], [0.08, 0.98], [0.2, 0.92], [0.34, 0.78], [0.4, 0.66], [0.36, 0.6], [0.24, 0.62], [0.12, 0.56], [0.2, 0.42], [0.28, 0.18]];
      s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([x, y]) => s.lineTo(x, y)); s.closePath();
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 6 }); e.translate(0, 0, -0.15);
      return merge([base, e]);
    }
  }
}
export function startPos(): Pc[] {
  const out: Pc[] = []; const back: Kind[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  for (let f = 0; f < 8; f++) { out.push({ k: back[f], c: "w", f, r: 0 }, { k: "p", c: "w", f, r: 1 }, { k: "p", c: "b", f, r: 6 }, { k: back[f], c: "b", f, r: 7 }); }
  return out;
}
export const sqX = (f: number) => f - 3.5;
export const sqZ = (r: number) => 3.5 - r;

export type BoardOpts = { light?: string; dark?: string; frame?: string; rim?: string; wCol?: string; bCol?: string; opacity?: number; pieces?: boolean; env: THREE.Texture };
export function makeBoardMesh(o: BoardOpts) {
  const g = new THREE.Group();
  const lm = new THREE.MeshPhysicalMaterial({ color: o.light ?? "#8f9bc8", roughness: 0.14, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.05, envMap: o.env, envMapIntensity: 0.8, transparent: true });
  const dm = new THREE.MeshPhysicalMaterial({ color: o.dark ?? "#161a30", roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMap: o.env, envMapIntensity: 0.9, transparent: true });
  const geo = new THREE.BoxGeometry(1, 0.14, 1);
  const L = new THREE.InstancedMesh(geo, lm, 32), D = new THREE.InstancedMesh(geo, dm, 32); let li = 0, di = 0; const m4 = new THREE.Matrix4();
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { m4.makeTranslation(sqX(f), -0.07, sqZ(r)); if ((f + r) % 2 === 1) L.setMatrixAt(li++, m4); else D.setMatrixAt(di++, m4); }
  g.add(L, D);
  const fm = new THREE.MeshStandardMaterial({ color: o.frame ?? "#0b0b10", metalness: 0.85, roughness: 0.22, envMap: o.env, envMapIntensity: 1.2, transparent: true });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.32, 8.7), fm); slab.position.y = -0.3; g.add(slab);
  const rimMat = new THREE.MeshBasicMaterial({ color: col(o.rim ?? PAL.ember), transparent: true, toneMapped: false });
  const rg = new THREE.BoxGeometry(8.7, 0.035, 0.05);
  const rimMeshes = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(rg, rimMat); const a = (i * Math.PI) / 2; m.rotation.y = a; m.position.set(Math.sin(a) * 4.35, -0.13, Math.cos(a) * 4.35); g.add(m); return m; });
  const op = (v: number) => { lm.opacity = dm.opacity = fm.opacity = v; rimMat.opacity = v; g.visible = v > 0.004; };
  void rimMeshes; return { group: g, setOpacity: op, rimMat };
}

export class BoardView {
  readonly group = new THREE.Group();
  readonly pieces: { m: THREE.Mesh; p: Pc }[] = [];
  readonly board: ReturnType<typeof makeBoardMesh>;
  readonly wMat: THREE.MeshPhysicalMaterial; readonly bMat: THREE.MeshPhysicalMaterial;
  constructor(pcs: Pc[], o: BoardOpts) {
    this.board = makeBoardMesh(o); this.group.add(this.board.group);
    this.wMat = new THREE.MeshPhysicalMaterial({ color: o.wCol ?? "#d8cfbb", roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, envMap: o.env, envMapIntensity: 0.85, emissive: col("#2a1d0c"), emissiveIntensity: 0.12, transparent: true });
    this.bMat = new THREE.MeshPhysicalMaterial({ color: o.bCol ?? "#17151f", roughness: 0.18, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.06, envMap: o.env, envMapIntensity: 1.1, emissive: col("#1a0c04"), emissiveIntensity: 0.15, transparent: true });
    const gs = new Map<Kind, THREE.BufferGeometry>();
    pcs.forEach((p) => {
      let g = gs.get(p.k); if (!g) { g = pieceGeometry(p.k); gs.set(p.k, g); }
      const m = new THREE.Mesh(g, p.c === "w" ? this.wMat : this.bMat);
      if (p.k === "n") m.rotation.y = p.c === "w" ? Math.PI / 2 : -Math.PI / 2;
      m.position.set(sqX(p.f), 0, sqZ(p.r)); this.group.add(m); this.pieces.push({ m, p });
    });
  }
  place(i: number, f: number, r: number, lift = 0) { this.pieces[i].m.position.set(sqX(f), lift, sqZ(r)); }
  find(f: number, r: number) { return this.pieces.findIndex((x) => x.p.f === f && x.p.r === r); }
  setOpacity(v: number) { this.board.setOpacity(v); this.wMat.opacity = this.bMat.opacity = v; this.pieces.forEach((x) => (x.m.visible = v > 0.004)); this.group.visible = v > 0.004; }
}

/** One lone piece mesh (for scales, tokens, etc.). */
export function lonePiece(k: Kind, c: "w" | "b", env: THREE.Texture, tint?: string) {
  const mat = new THREE.MeshPhysicalMaterial({ color: tint ?? (c === "w" ? "#d8cfbb" : "#17151f"), roughness: 0.2, metalness: c === "w" ? 0.05 : 0.6, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 0.95, emissive: col(c === "w" ? "#2a1d0c" : "#1a0c04"), emissiveIntensity: 0.12, transparent: true });
  const m = new THREE.Mesh(pieceGeometry(k), mat); if (k === "n") m.rotation.y = Math.PI / 2; return m;
}

// ---------------------------------------------------------------- glyph particles ("?" , "minimax", ...)
export function glyphPoints(text: string, n: number, w: number, o: { font?: string; seed?: number } = {}) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  let fs = 220; g.font = `900 ${fs}px ${o.font ?? '"Helvetica Neue", Helvetica, Arial, sans-serif'}`;
  const tw = g.measureText(text).width; if (tw > 480) { fs = Math.floor((fs * 480) / tw); g.font = `900 ${fs}px ${o.font ?? '"Helvetica Neue", Helvetica, Arial, sans-serif'}`; }
  g.fillText(text, 256, 132);
  const d = g.getImageData(0, 0, 512, 256).data; const hits: number[] = [];
  for (let y = 0; y < 256; y += 2) for (let x = 0; x < 512; x += 2) if (d[(y * 512 + x) * 4] > 128) hits.push(x, y);
  const rnd = mulberry32(o.seed ?? 3); const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * (hits.length / 2)); out[i * 3] = ((hits[k * 2] - 256) / 512) * w; out[i * 3 + 1] = ((128 - hits[k * 2 + 1]) / 512) * w; out[i * 3 + 2] = (rnd() - 0.5) * 0.08; }
  return out;
}
/** Particle cloud that coalesces from a scattered state into a glyph (p 0..1) and can dissolve (q 0..1). */
export function glyphCloud(text: string, n: number, w: number, hex: string, o: { seed?: number; scatter?: number; size?: number } = {}) {
  const target = glyphPoints(text, n, w, { seed: o.seed }); const rnd = mulberry32((o.seed ?? 3) + 77); const sc = o.scatter ?? 3;
  const from = new Float32Array(n * 3); for (let i = 0; i < n; i++) { from[i * 3] = (rnd() - 0.5) * sc * 2; from[i * 3 + 1] = (rnd() - 0.5) * sc + 0.5; from[i * 3 + 2] = (rnd() - 0.5) * sc * 2; }
  const pos = new Float32Array(n * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: glow(), color: col(hex), size: o.size ?? 0.09, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  const update = (p: number, dissolve = 0, t = 0) => {
    const e = p * p * (3 - 2 * p);
    for (let i = 0; i < n; i++) {
      const k = i * 3; const dd = dissolve;
      pos[k] = from[k] + (target[k] - from[k]) * e + Math.sin(t * 2 + i) * 0.015 * (1 - e) + dd * (from[k] * 0.8);
      pos[k + 1] = from[k + 1] + (target[k + 1] - from[k + 1]) * e + dd * (1.2 + (i % 7) * 0.12);
      pos[k + 2] = from[k + 2] + (target[k + 2] - from[k + 2]) * e + dd * from[k + 2] * 0.8;
    }
    geo.attributes.position.needsUpdate = true; mat.opacity = 0.95 * (1 - dissolve); pts.visible = mat.opacity > 0.01 && p > 0.001;
  };
  update(0); return { points: pts, update };
}

// ---------------------------------------------------------------- tubes / ribbons
export function arcTube(a: THREE.Vector3, b: THREE.Vector3, lift: number, hex: string, radius = 0.025, opacity = 0.9) {
  const mid = a.clone().lerp(b, 0.5); mid.y += lift;
  const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 28, radius, 5, false);
  const mat = new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity, toneMapped: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); const total = geo.index!.count;
  const set = (p: number) => { const n = Math.floor(clamp(p) * (total / 6)) * 6; geo.setDrawRange(0, n); mesh.visible = n > 0; };
  set(0); return { mesh, set, mat };
}
export function curveTube(pts: THREE.Vector3[], hex: string, radius = 0.03, opacity = 1) {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(12, pts.length * 3), radius, 6, false);
  const mat = new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity, toneMapped: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); const total = geo.index!.count;
  const set = (p: number) => { const n = Math.floor(clamp(p) * (total / 6)) * 6; geo.setDrawRange(0, n); mesh.visible = n > 0; };
  set(0); return { mesh, set, mat };
}
/** Vertical standing ribbon along a polyline (a "wall" of width w in z), vertex-coloured c0 -> c1. */
export function wallStrip(pts: THREE.Vector3[], w: number, c0: string, c1: string, opacity = 0.55) {
  const n = pts.length; const pos = new Float32Array(n * 2 * 3); const colr = new Float32Array(n * 2 * 3); const idx: number[] = [];
  const a = col(c0), b = col(c1);
  for (let i = 0; i < n; i++) {
    const p = pts[i]; pos.set([p.x, p.y, p.z - w / 2, p.x, p.y, p.z + w / 2], i * 6);
    const cc = a.clone().lerp(b, i / (n - 1)); colr.set([cc.r, cc.g, cc.b, cc.r, cc.g, cc.b], i * 6);
    if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(colr, 3)); geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity, toneMapped: false, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); const total = idx.length;
  const set = (p: number) => { const k = Math.floor(clamp(p) * (total / 6)) * 6; geo.setDrawRange(0, k); mesh.visible = k > 0; };
  set(0); return { mesh, set, mat, geo, pos };
}
/** Straight glowing bar between two points (unit cylinder, scaled). */
export function bar(hex: string, radius = 0.03) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 6), new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, toneMapped: false }));
  const Y = new THREE.Vector3(0, 1, 0);
  const set = (a: THREE.Vector3, b: THREE.Vector3, k = 1) => {
    const d = b.clone().sub(a); const len = d.length() * k; if (len < 1e-5) { m.visible = false; return; }
    m.visible = true; m.position.copy(a).addScaledVector(d.normalize(), len / 2); m.quaternion.setFromUnitVectors(Y, d); m.scale.set(1, len, 1);
  };
  return { mesh: m, set };
}

/** Camera path helper: orbit around a centre between (az0,r0,h0) and (az1,r1,h1), n keys across `dur`. */
export function orbitCam(c: [number, number, number], dur: number, o: { az0: number; az1: number; r0: number; r1: number; h0: number; h1: number; fov?: number; fov1?: number; lh?: number; roll?: number; look1?: [number, number, number]; n?: number }) {
  const n = o.n ?? 3; const keys: import("../../../components/core/camera").CamKey[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); const e = u; const az = o.az0 + (o.az1 - o.az0) * e; const r = o.r0 + (o.r1 - o.r0) * e; const h = o.h0 + (o.h1 - o.h0) * e;
    const l: [number, number, number] = o.look1 ? [c[0] + (o.look1[0] - c[0]) * u, c[1] + (o.look1[1] - c[1]) * u, c[2] + (o.look1[2] - c[2]) * u] : [c[0], c[1] + (o.lh ?? 0), c[2]];
    keys.push({ t: Math.max(0.01, u * Math.max(dur, 0.5)) * (i === n - 1 ? 1.02 : 1), p: [c[0] + Math.sin(az) * r, c[1] + h, c[2] + Math.cos(az) * r], l, fov: (o.fov ?? 32) + ((o.fov1 ?? o.fov ?? 32) - (o.fov ?? 32)) * u, v: i === 0 || i === n - 1 ? 0.35 : 1, roll: (o.roll ?? 0) * u });
  }
  keys[0].t = 0; return keys;
}
