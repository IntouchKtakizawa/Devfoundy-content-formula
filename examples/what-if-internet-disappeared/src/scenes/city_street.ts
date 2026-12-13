import * as THREE from "three";
import { clamp, mulberry32, smooth } from "../../../../components/core/math";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph } from "../kit/materials";
import { textPlane } from "../kit/props";

/**
 * Reusable city street kit for s3 / s7 (and props for s8).
 * Layout (world units, 1 unit ≈ 1.4 m): main street runs along X (road |z|<2.1, pavements to |z|=4.3),
 * a cross street runs along Z through x=0. Far-side buildings (z<0) face +Z, near-side (z>0) face -Z.
 * Everything is a pure function of `t` (traffic lights + cars are closed-form).
 */
export const GH = 2.5; // ground floor height
export const FH = 1.8; // upper floor height
export const PV = 0.08; // pavement height (put people at y = PV)
export const FACE = 4.3; // building line (|z|) of the main street

export type Variant = {
  walls: string[]; trim: string; roof: string; road: string; pave: string; line: string; interior: string;
  glass: string[]; litFrac: number; litColor: string; awning: string[]; leaf: string[]; carColors: string[];
  signI: number; // sign emissive intensity
};
export const DAY: Variant = {
  walls: ["#b4775a", "#d8cdb6", "#8da3a4", "#c7b8a4", "#a09488", "#c4a186"], trim: "#ece8df", roof: "#5d6068", road: "#5c606a", pave: "#a2a4a4", line: "#e8e6dc", interior: "#efe0c4",
  glass: ["#7d93a8", "#8aa0b3", "#6f8599", "#93a8ba"], litFrac: 0.1, litColor: "#ffd9a0", awning: ["#c9473e", "#2f6f8f", "#d9a431", "#3f8a5a"], leaf: ["#4f7a4a", "#5e8a50", "#456f45"],
  carColors: ["#c9473e", "#2f5f8f", "#e0c24a", "#e8e6e0", "#3a3d44", "#4f8a6a", "#c97a2a"], signI: 0.9,
};
export const WARM: Variant = {
  ...DAY,
  walls: ["#c48a5f", "#e6d0aa", "#9fae9a", "#d2b8a0", "#b0a090", "#cf9f7c"], pave: "#b3a998", road: "#524f52", interior: "#f5e0b8",
  glass: ["#9aa3ae", "#a5adb6", "#8c97a3", "#b0b5ba"], litFrac: 0.18, awning: ["#d0573a", "#3a7a8a", "#e0a82e", "#5a8f4a"], leaf: ["#6f8a3f", "#7d9a45", "#5f7d3a"], signI: 1.0,
};

export type ShopKind = "bakery" | "grocer" | "phones" | "library" | "noodle" | "lobby" | "hardware" | "stoop" | "none";
export type RoomKind = "classroom" | "officeDoc" | "officeCall";
export type Bld = {
  name: string; x0: number; x1: number; side: 1 | -1; floors: number; wall: number; depth?: number;
  shop?: { kind: ShopKind; sign: string; col: string; awning?: boolean; door?: number };
  rooms?: { floor: number; at: number; w: number; kind: RoomKind }[];
  sideE?: boolean; sideW?: boolean;
};

export const LAYOUT: Bld[] = [
  // ---- far side (z<0), left of the cross street ----
  { name: "F1", x0: -28, x1: -20, side: -1, floors: 5, wall: 0, shop: { kind: "grocer", sign: "OLIVE & CO", col: "#2f5f3a", awning: true } },
  { name: "F2", x0: -20, x1: -14, side: -1, floors: 4, wall: 1, shop: { kind: "bakery", sign: "BREAD & BEAN", col: "#8a4b2a", awning: true } },
  { name: "F3", x0: -14, x1: -9, side: -1, floors: 5, wall: 2, shop: { kind: "lobby", sign: "LANTERN LEARNING", col: "#2a4f6a" }, rooms: [{ floor: 1, at: 0, w: 3.2, kind: "classroom" }] },
  { name: "F4", x0: -9, x1: -4.3, side: -1, floors: 6, wall: 3, depth: 30, sideE: true, shop: { kind: "library", sign: "CITY LIBRARY", col: "#2b3d58" }, rooms: [{ floor: 2, at: 0, w: 3.3, kind: "officeDoc" }, { floor: 3, at: 0, w: 3.3, kind: "officeCall" }] },
  // ---- far side, right ----
  { name: "G1", x0: 4.3, x1: 11, side: -1, floors: 6, wall: 4, depth: 30, sideW: true, shop: { kind: "noodle", sign: "MORI NOODLES", col: "#7a2a2a", awning: true } },
  { name: "G2", x0: 11, x1: 17, side: -1, floors: 4, wall: 5, shop: { kind: "stoop", sign: "", col: "#3a3a3a" } },
  { name: "G3", x0: 17, x1: 28, side: -1, floors: 5, wall: 0, shop: { kind: "hardware", sign: "FIXIT HARDWARE", col: "#a34a1f", awning: true } },
  // ---- near side (z>0), faces -Z ----
  { name: "N1", x0: -28, x1: -17, side: 1, floors: 4, wall: 3, shop: { kind: "phones", sign: "NIMBUS MOBILE", col: "#3a3f8a" } },
  { name: "N2", x0: -17, x1: -11, side: 1, floors: 5, wall: 5, shop: { kind: "bakery", sign: "FLOUR & FOLD", col: "#6a3f5a", awning: true } },
  { name: "N3", x0: -11, x1: -4.3, side: 1, floors: 5, wall: 1, depth: 16, sideE: true, shop: { kind: "grocer", sign: "GREEN GROCER", col: "#3f6a2f", awning: true } },
  { name: "M1", x0: 4.3, x1: 12, side: 1, floors: 5, wall: 2, depth: 16, sideW: true, shop: { kind: "none", sign: "", col: "#333" } },
  { name: "M2", x0: 12, x1: 28, side: 1, floors: 4, wall: 4, shop: { kind: "grocer", sign: "CORNER STORE", col: "#a23a3a", awning: true } },
];

// ---------------------------------------------------------------- textures
const rep = (t: THREE.Texture, x: number, y: number) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
function noiseTex(base: string, speck: string, seed: number, grid?: string) {
  return paintTexture(256, 256, (g, W, H) => {
    const r = mulberry32(seed);
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) { g.fillStyle = r() < 0.5 ? speck : "rgba(255,255,255,0.05)"; g.globalAlpha = 0.08 + r() * 0.16; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    g.globalAlpha = 1;
    if (grid) { g.strokeStyle = grid; g.lineWidth = 3; g.strokeRect(0, 0, W, H); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.lineWidth = 2; g.stroke(); }
  });
}
const stripeTex = (a: string, b: string) => paintTexture(64, 64, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * W / 8, 0, W / 8, H); } });
const texStd = (t: THREE.Texture, rough = 0.9) => new THREE.MeshStandardMaterial({ map: t, roughness: rough });

// ---------------------------------------------------------------- instanced helpers
class Inst {
  private ms: THREE.Matrix4[] = []; private cs: THREE.Color[] = [];
  constructor(private geo: THREE.BufferGeometry, private material: THREE.Material, private colored = false) {}
  add(m: THREE.Matrix4, c?: THREE.ColorRepresentation) { this.ms.push(m); if (this.colored) this.cs.push(new THREE.Color(c ?? "#fff")); }
  build(parent: THREE.Object3D, cast = false) {
    if (!this.ms.length) return;
    const im = new THREE.InstancedMesh(this.geo, this.material, this.ms.length);
    this.ms.forEach((m, i) => { im.setMatrixAt(i, m); if (this.colored) im.setColorAt(i, this.cs[i]); });
    im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false;
    parent.add(im);
  }
}
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpP = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
/** matrix from position / euler / scale (module-level temps are fine: always copied out) */
const mx = (p: [number, number, number], s: [number, number, number], ry = 0, rx = 0, rz = 0) => {
  tmpE.set(rx, ry, rz); tmpQ.setFromEuler(tmpE); tmpP.set(...p); tmpS.set(...s);
  return new THREE.Matrix4().compose(tmpP, tmpQ, tmpS);
};

// ---------------------------------------------------------------- public handles
export type RoomHandle = { name: string; kind: RoomKind; cx: number; y0: number; w: number; side: 1 | -1; toWorld: (lx: number, ly: number, lz: number) => [number, number, number]; yawFor: (localYaw: number) => number; seat: [number, number, number][]; };
export type ShopHandle = { name: string; kind: ShopKind; cx: number; w: number; side: 1 | -1; toWorld: (lx: number, ly: number, lz: number) => [number, number, number]; yawFor: (localYaw: number) => number; };
export type Street = {
  root: THREE.Group; V: Variant;
  rooms: Record<string, RoomHandle>; shops: Record<string, ShopHandle>;
  update: (t: number) => void;
  lightState: (dir: "EW" | "NS", t: number) => "green" | "amber" | "red";
  /** the open-top cab stopped on the near EW lane (GPS dash) */
  hero: THREE.Group;
  /** instanced goods/books for extra shelves */
  addCar: (x: number, z: number, ry: number, color: string, kind?: "hatch" | "van" | "taxi") => THREE.Group;
};

// ---------------------------------------------------------------- traffic closed forms
const TT = 16;
export function lightState(dir: "EW" | "NS", t: number): "green" | "amber" | "red" {
  const u = ((((dir === "EW" ? t : t - 8) % TT) + TT) % TT);
  return u < 6 ? "green" : u < 7.5 ? "amber" : "red";
}
/** distance advanced by a queue lane since t=0 (eases out on each green) */
const advance = (dir: "EW" | "NS", t: number, L: number) => {
  const tt = dir === "EW" ? t : t - 8;
  const k = Math.floor(tt / TT), u = tt - k * TT;
  return L * (k + smooth(clamp(u / 6)));
};

// ---------------------------------------------------------------- the street
export function buildStreet(group: THREE.Group, V: Variant, o: { seed?: number; phase?: number; heroT?: number } = {}): Street {
  const root = new THREE.Group(); group.add(root);
  const rnd = mulberry32(o.seed ?? 7);
  const win = { frame: new Inst(UNIT, mat(V.trim, { rough: 0.8 })), sill: new Inst(UNIT, mat(V.trim, { rough: 0.8 })), mull: new Inst(UNIT, mat(V.trim, { rough: 0.8 })), glass: new Inst(UNIT, new THREE.MeshBasicMaterial({ color: 0xffffff }), true) };
  const goods = new Inst(UNIT, new THREE.MeshStandardMaterial({ roughness: 0.7, color: 0xffffff }), true);
  const rooms: Record<string, RoomHandle> = {}, shops: Record<string, ShopHandle> = {};
  const spinners: THREE.Object3D[] = [];

  // ---- ground
  const asphalt = rep(noiseTex(V.road, "#222", 11), 14, 2);
  const roadMat = texStd(asphalt, 0.95);
  const paveTex = (sx: number, sz: number) => texStd(rep(noiseTex(V.pave, "#555", 5, "#00000033"), sx, sz), 0.9);
  root.add(box([400, 0.2, 400], mat("#3e4148"), [0, -0.16, 0], false));
  const road = box([120, 0.1, 4.2], roadMat, [0, -0.05, 0], false); root.add(road);
  root.add(box([4.2, 0.1, 120], texStd(rep(noiseTex(V.road, "#222", 12), 2, 14), 0.95), [0, -0.05, -6], false));
  const jn = box([4.2, 0.11, 4.2], texStd(rep(noiseTex(V.road, "#222", 13), 2, 2), 0.95), [0, -0.045, 0], false); root.add(jn);
  // pavements: main street both sides (split around the cross street), cross street both sides
  const pv = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0;
    root.add(box([w, PV, d], paveTex(w / 2.2, d / 2.2), [(x0 + x1) / 2, PV / 2 - 0.002, (z0 + z1) / 2], false));
    // kerb stones
  };
  pv(-60, -2.1, 2.1, FACE); pv(2.1, 60, 2.1, FACE); pv(-60, -2.1, -FACE, -2.1); pv(2.1, 60, -FACE, -2.1);
  const kerbM = mat("#c9c9c4", { rough: 0.8 });
  for (const [x0, x1, z] of [[-60, -2.1, 2.1], [2.1, 60, 2.1], [-60, -2.1, -2.1], [2.1, 60, -2.1]] as const) root.add(box([x1 - x0, PV + 0.03, 0.12], kerbM, [(x0 + x1) / 2, (PV + 0.03) / 2 - 0.01, z], false));
  // cross street near/far pavements
  for (const sx of [-1, 1]) {
    root.add(box([2.2, PV, 55.5], paveTex(1, 25), [sx * 3.2, PV / 2 - 0.002, -32.05], false));
    root.add(box([0.12, PV + 0.03, 55.5], kerbM, [sx * 2.1, (PV + 0.03) / 2 - 0.01, -32.05], false));
    root.add(box([2.2, PV, 18], paveTex(1, 8), [sx * 3.2, PV / 2 - 0.002, 13.3], false));
    root.add(box([0.12, PV + 0.03, 18], kerbM, [sx * 2.1, (PV + 0.03) / 2 - 0.01, 13.3], false));
  }
  // markings
  const lineM = mat(V.line, { rough: 0.85 });
  const marks = new Inst(UNIT, lineM);
  for (let i = -22; i <= 22; i++) { const x = i * 1.2; if (Math.abs(x) > 3.6) marks.add(mx([x, 0.003, 0], [0.55, 0.004, 0.07])); }
  for (let i = 1; i <= 20; i++) { marks.add(mx([0, 0.003, -3 - i * 1.2], [0.07, 0.004, 0.55])); if (i < 6) marks.add(mx([0, 0.003, 3 + i * 1.2], [0.07, 0.004, 0.55])); }
  for (let i = -3; i <= 3; i++) {
    marks.add(mx([i * 0.5, 0.003, 2.45], [0.28, 0.004, 0.9]).clone()); marks.add(mx([i * 0.5, 0.003, -2.45], [0.28, 0.004, 0.9]));
    marks.add(mx([2.45, 0.003, i * 0.5], [0.9, 0.004, 0.28])); marks.add(mx([-2.45, 0.003, i * 0.5], [0.9, 0.004, 0.28]));
  }
  for (const [x, z, sx, sz] of [[-1.05, 3.4, 0.07, 1.0], [1.05, -3.4, 0.07, 1.0], [3.4, 1.05, 1.0, 0.07], [-3.4, -1.05, 1.0, 0.07]] as const) marks.add(mx([x, 0.003, z], [sx, 0.004, sz]));
  marks.build(root);
  for (const [x, z] of [[-9, 0.8], [11, -0.9], [0.6, -14], [-0.7, 8]] as [number, number][]) { root.add(cyl(0.2, 0.012, mat("#2a2c31", { rough: 0.7 }), [x, 0.004, z], false)); root.add(cyl(0.14, 0.014, mat("#34363c", { rough: 0.7 }), [x, 0.006, z], false)); }

  // ---------------------------------------------------------------- windows
  const addWindow = (M: THREE.Matrix4, lx: number, ly: number, w: number, h: number, lit: boolean) => {
    const L = (p: [number, number, number], s: [number, number, number]) => new THREE.Matrix4().multiplyMatrices(M, mx(p, s));
    win.frame.add(L([lx, ly, 0.02], [w + 0.13, h + 0.13, 0.1]));
    const gc = lit ? new THREE.Color(V.litColor).multiplyScalar(1.5) : new THREE.Color(V.glass[Math.floor(rnd() * V.glass.length)]).multiplyScalar(0.8 + rnd() * 0.5);
    win.glass.add(L([lx, ly, 0.075], [w, h, 0.02]), gc);
    win.mull.add(L([lx, ly, 0.09], [0.035, h, 0.02])); win.mull.add(L([lx, ly + h * 0.12, 0.09], [w, 0.035, 0.02]));
    win.sill.add(L([lx, ly - h / 2 - 0.06, 0.1], [w + 0.22, 0.07, 0.22]));
  };
  const facadeWindows = (M: THREE.Matrix4, w: number, floors: number, skip: (f: number, lx: number) => boolean, ground = false) => {
    const cols = Math.max(2, Math.floor(w / 1.5)), sp = w / cols;
    for (let f = ground ? 0 : 1; f <= floors; f++) {
      if (f === 0) { for (let c = 0; c < cols; c++) addWindow(M, -w / 2 + sp * (c + 0.5), 1.35, 0.7, 0.95, rnd() < 0.2); continue; }
      const y0 = GH + (f - 1) * FH;
      for (let c = 0; c < cols; c++) { const lx = -w / 2 + sp * (c + 0.5); if (skip(f, lx)) continue; addWindow(M, lx, y0 + 0.95, 0.68, 1.0, rnd() < V.litFrac); }
    }
  };

  // ---------------------------------------------------------------- buildings
  const wallMats = V.walls.map((c) => mat(c, { rough: 0.9 }));
  const trimM = mat(V.trim, { rough: 0.8 }), roofM = mat(V.roof, { rough: 0.9 });
  const awnTex = V.awning.map((c) => texStd(stripeTex(c, "#f1ece0"), 0.8));
  const part = (g: THREE.Group, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
    g.add(box([x1 - x0, y1 - y0, z1 - z0], m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]));
  };

  for (const b of LAYOUT) {
    const w = b.x1 - b.x0, cx = (b.x0 + b.x1) / 2, D = b.depth ?? 10, wm = wallMats[b.wall % wallMats.length];
    const g = new THREE.Group(); g.position.set(cx, 0, b.side < 0 ? -FACE : FACE); g.rotation.y = b.side < 0 ? 0 : Math.PI; root.add(g); g.updateMatrixWorld(true);
    const M = g.matrixWorld.clone();
    const top = GH + b.floors * FH;
    const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => { const p = new THREE.Vector3(lx, ly, lz).applyMatrix4(M); return [p.x, p.y, p.z]; };
    const yawFor = (ly: number) => ly + (b.side < 0 ? 0 : Math.PI);
    const shop = b.shop;
    const hasInterior = !!shop && shop.kind !== "none" && shop.kind !== "stoop";
    const openL = -w / 2 + 0.4, openR = w / 2 - 0.4;
    const SD = Math.min(D - 0.5, shop?.kind === "library" ? 6.5 : shop?.kind === "lobby" ? 4.5 : 4.2);
    // ---- ground floor
    if (hasInterior) {
      part(g, -w / 2, openL, 0, GH, -D, 0, wm); part(g, openR, w / 2, 0, GH, -D, 0, wm);
      part(g, openL, openR, 0, GH, -D, -SD, wm);
      part(g, openL, openR, 2.08, GH, -SD, 0, wm); // lintel / ceiling (full depth)
      part(g, openL, openR, 0, 0.32, -0.3, 0, mat("#6c6a66", { rough: 0.8 })); // riser
      // glass + mullions
      const gl = new THREE.Mesh(new THREE.BoxGeometry(openR - openL, 1.76, 0.015), new THREE.MeshStandardMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.1, depthWrite: false, envMapIntensity: 0.8 }));
      gl.position.set((openL + openR) / 2, 1.2, -0.12); g.add(gl);
      const ncol = Math.max(2, Math.round((openR - openL) / 1.4));
      for (let i = 0; i <= ncol; i++) part(g, openL + (openR - openL) * i / ncol - 0.03, openL + (openR - openL) * i / ncol + 0.03, 0.32, 2.08, -0.16, -0.08, mat("#2d3036", { rough: 0.5, metal: 0.4 }));
      part(g, openL, openR, 2.02, 2.08, -0.16, -0.06, mat("#2d3036", { rough: 0.5, metal: 0.4 }));
      // door (a glass door gap in the glazing: darker frame + handle) at local door x
      const dx = shop!.door ?? (openR - 1.1);
      for (const sx of [-0.5, 0.5]) part(g, dx + sx - 0.03, dx + sx + 0.03, 0.32, 1.98, -0.2, -0.04, mat("#33363c", { rough: 0.5 }));
      part(g, dx - 0.5, dx + 0.5, 1.92, 1.98, -0.2, -0.04, mat("#33363c", { rough: 0.5 }));
      g.add(cyl(0.015, 0.3, mat("#c8ccd0", { metal: 0.8, rough: 0.3 }), [dx - 0.38, 1.1, 0.0]));
      // interior
      const iw = openR - openL;
      const ic = mat(V.interior, { rough: 0.9, emissive: V.interior, ei: 0.38 });
      g.add(box([iw, 0.04, SD - 0.3], mat("#8a6a4a", { rough: 0.8 }), [(openL + openR) / 2, 0.34, -(SD + 0.3) / 2 - 0.0], false));
      g.add(box([iw, 1.76, 0.03], ic, [(openL + openR) / 2, 1.2, -SD + 0.02], false));
      for (let i = 0; i < 3; i++) g.add(box([iw * 0.28, 0.025, 0.2], glowMat("#fff3d6", 1.8), [openL + iw * (0.18 + i * 0.32), 2.06, -SD * 0.45], false));
      fillShop(g, shop!.kind, openL, openR, SD, rnd, goods, M, V);
      // fascia sign
      part(g, -w / 2, w / 2, 2.1, GH, 0, 0.12, mat(shop!.col, { rough: 0.6 }));
      const sg = textPlane(shop!.sign, Math.min(w - 0.6, 0.18 * shop!.sign.length + 0.6), 0.3, { color: "#fff7e4", bg: null, weight: "800", emissive: true, ei: V.signI });
      sg.position.set(0, 2.3, 0.135); g.add(sg);
      shops[b.name] = { name: b.name, kind: shop!.kind, cx, w, side: b.side, toWorld, yawFor };
    } else {
      part(g, -w / 2, w / 2, 0, GH, -D, 0, wm);
      if (shop?.kind === "stoop") {
        // residential: recessed door, three steps
        part(g, -0.55, 0.55, 0, 2.0, 0.0, 0.05, mat("#3b5a73", { rough: 0.6 }));
        part(g, -0.7, 0.7, 2.0, 2.1, 0.0, 0.12, trimM); part(g, -0.7, -0.6, 0, 2.0, 0.0, 0.1, trimM); part(g, 0.6, 0.7, 0, 2.0, 0.0, 0.1, trimM);
        g.add(sph(0.04, mat("#d9b24a", { metal: 0.8, rough: 0.3 }), [0.4, 1.0, 0.07]));
        for (let i = 0; i < 3; i++) part(g, -0.9, 0.9, 0, 0.14 * (3 - i), 0.05 + i * 0.2, 0.25 + i * 0.2, mat("#b9b6ae", { rough: 0.85 }));
        part(g, -0.95, -0.82, 0, 0.7, 0.05, 0.65, mat("#2c2f35", { rough: 0.6 })); part(g, 0.82, 0.95, 0, 0.7, 0.05, 0.65, mat("#2c2f35", { rough: 0.6 }));
        const num = textPlane("42", 0.3, 0.2, { color: "#f2e7c2", bg: "#2a2d33", weight: "800" }); num.position.set(0.95, 2.35, 0.12); g.add(num);
        facadeWindows(M, w, 0, () => false, true);
        shops[b.name] = { name: b.name, kind: "stoop", cx, w, side: b.side, toWorld, yawFor };
      } else facadeWindows(M, w, 0, () => false, true);
    }
    g.add(box([w + 0.1, 0.12, 0.18], trimM, [0, GH + 0.06, 0.05]));
    // ---- upper floors
    const roomsHere = (b.rooms ?? []).map((r) => ({ ...r }));
    for (let f = 1; f <= b.floors; f++) {
      const yb = GH + (f - 1) * FH, yt = yb + FH;
      const room = roomsHere.find((r) => r.floor === f);
      if (!room) { part(g, -w / 2, w / 2, yb, yt, -D, 0, wm); }
      else {
        const rx0 = room.at - room.w / 2, rx1 = room.at + room.w / 2, RD = 3.4;
        part(g, -w / 2, rx0, yb, yt, -D, 0, wm); part(g, rx1, w / 2, yb, yt, -D, 0, wm);
        part(g, rx0, rx1, yb, yb + 0.12, -D, 0, wm); part(g, rx0, rx1, yt - 0.1, yt, -D, 0, wm);
        part(g, rx0, rx1, yb + 0.12, yb + 0.42, -0.25, 0, wm); part(g, rx0, rx1, yb + 1.58, yt - 0.1, -0.25, 0, wm);
        part(g, rx0, rx1, yb + 0.12, yt - 0.1, -D, -RD, wm);
        // glazing + frames
        const gl = new THREE.Mesh(new THREE.BoxGeometry(room.w, 1.16, 0.015), new THREE.MeshStandardMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false }));
        gl.position.set(room.at, yb + 1.0, -0.12); g.add(gl);
        const nm = Math.round(room.w / 1.1);
        for (let i = 0; i <= nm; i++) part(g, rx0 + room.w * i / nm - 0.03, rx0 + room.w * i / nm + 0.03, yb + 0.42, yb + 1.58, -0.18, 0.04, trimM);
        part(g, rx0 - 0.04, rx1 + 0.04, yb + 0.38, yb + 0.44, -0.2, 0.14, trimM);
        part(g, rx0 - 0.04, rx1 + 0.04, yb + 1.56, yb + 1.62, -0.2, 0.06, trimM);
        // interior
        const yf = yb + 0.14;
        g.add(box([room.w, 1.4, 0.02], mat(V.interior, { rough: 0.9, emissive: "#fff1d8", ei: 0.4 }), [room.at, yf + 0.72, -RD + 0.02], false));
        g.add(box([room.w - 0.04, 0.03, RD - 0.3], mat("#9a8468", { rough: 0.85 }), [room.at, yf, -(RD + 0.3) / 2], false));
        g.add(box([room.w * 0.6, 0.02, 0.2], glowMat("#fff4dc", 2.0), [room.at, yt - 0.12, -RD * 0.5], false));
        g.add(box([0.02, 1.4, RD - 0.3], mat("#e6dcc8", { rough: 0.9, emissive: "#fff1d8", ei: 0.25 }), [rx0 + 0.02, yf + 0.72, -(RD + 0.3) / 2], false));
        g.add(box([0.02, 1.4, RD - 0.3], mat("#d9cfba", { rough: 0.9, emissive: "#fff1d8", ei: 0.2 }), [rx1 - 0.02, yf + 0.72, -(RD + 0.3) / 2], false));
        const handle = fillRoom(g, room.kind, room.at, room.w, yf, RD, spinners, goods, M, V);
        rooms[`${b.name}-${room.kind}`] = { name: `${b.name}-${room.kind}`, kind: room.kind, cx, y0: yf, w: room.w, side: b.side, toWorld: (lx, ly, lz) => toWorld(room.at + lx, yf + ly, lz), yawFor, seat: handle };
      }
      part(g, -w / 2 - 0.05, w / 2 + 0.05, yt - 0.04, yt + 0.04, -D, 0.07, trimM);
    }
    facadeWindows(M, w, b.floors, (f, lx) => !!roomsHere.find((r) => r.floor === f && Math.abs(lx - r.at) < r.w / 2 + 0.45));
    // pilasters + cornice + parapet
    for (const sx of [-1, 1]) part(g, sx * (w / 2 - 0.1) - 0.1, sx * (w / 2 - 0.1) + 0.1, 0, top, 0, 0.1, trimM);
    part(g, -w / 2 - 0.12, w / 2 + 0.12, top - 0.1, top + 0.18, -D, 0.2, trimM);
    part(g, -w / 2, w / 2, top + 0.18, top + 0.5, -D, -D + 0.18, roofM); part(g, -w / 2, w / 2, top + 0.18, top + 0.5, -0.18, 0, roofM);
    part(g, -w / 2, -w / 2 + 0.18, top + 0.18, top + 0.5, -D, 0, roofM); part(g, w / 2 - 0.18, w / 2, top + 0.18, top + 0.5, -D, 0, roofM);
    part(g, -w / 2 + 0.18, w / 2 - 0.18, top + 0.18, top + 0.2, -D + 0.18, -0.18, roofM);
    // roof clutter
    const rr = mulberry32((b.x0 * 13 + 5) | 0);
    for (let i = 0; i < 3; i++) {
      const rx = (rr() - 0.5) * (w - 1.2), rz = -1.2 - rr() * Math.min(D - 2, 4);
      if (rr() < 0.4) g.add(box([0.7, 0.4, 0.5], mat("#9aa0a6", { rough: 0.5, metal: 0.4 }), [rx, top + 0.4, rz]), cyl(0.2, 0.05, mat("#444"), [rx, top + 0.62, rz]));
      else if (rr() < 0.6) { g.add(cyl(0.38, 0.8, mat("#7a5a3a", { rough: 0.9 }), [rx, top + 0.6, rz])); g.add(cyl(0.4, 0.06, mat("#4a4a4a"), [rx, top + 1.03, rz])); for (const s of [-0.28, 0.28]) g.add(cyl(0.02, 0.5, mat("#444"), [rx + s, top + 0.25, rz + s])); }
      else { g.add(box([0.35, 0.9, 0.35], mat("#a89a8a"), [rx, top + 0.65, rz])); g.add(box([0.45, 0.06, 0.45], mat("#555"), [rx, top + 1.13, rz])); }
    }
    // awning
    if (hasInterior && shop!.awning) {
      const aw = new THREE.Mesh(new THREE.BoxGeometry(w - 0.9, 0.05, 0.95), awnTex[b.wall % awnTex.length]);
      aw.position.set(0, 2.0, 0.5); aw.rotation.x = 0.32; aw.castShadow = true; aw.receiveShadow = true; g.add(aw);
      g.add(box([w - 0.9, 0.12, 0.04], mat(V.awning[b.wall % V.awning.length]), [0, 1.7, 0.92]));
    } else if (hasInterior) {
      const bs = textPlane(shop!.sign.split(" ")[0], 0.8, 0.3, { color: "#fff7e4", bg: shop!.col, weight: "800", radius: 0.03 });
      bs.position.set(openL + 0.5, 1.95, 0.5); bs.rotation.y = Math.PI / 2; g.add(bs);
      g.add(box([0.04, 0.04, 0.5], mat("#222"), [openL + 0.5, 2.2, 0.3]));
    }
    // upper window flower boxes on a few windows
    if (rr() < 0.8 && b.floors > 2) {
      const f = 2 + Math.floor(rr() * (b.floors - 1));
      const cols = Math.max(2, Math.floor(w / 1.5)); const c = Math.floor(rr() * cols);
      const lx = -w / 2 + (w / cols) * (c + 0.5), y0 = GH + (f - 1) * FH;
      if (!roomsHere.find((r) => r.floor === f && Math.abs(lx - r.at) < r.w / 2 + 0.45)) {
        g.add(box([0.8, 0.16, 0.22], mat("#7a4a2a", { rough: 0.9 }), [lx, y0 + 0.4, 0.2]));
        for (let i = 0; i < 4; i++) g.add(sph(0.1, mat(V.leaf[i % 3], { rough: 0.9 }), [lx - 0.27 + i * 0.18, y0 + 0.55, 0.2], false));
      }
    }
    // side faces for corner buildings (windows only), facing the cross street
    if (b.sideE || b.sideW) {
      const sgn = b.side < 0 ? 1 : -1; // local x of world east
      const east = !!b.sideE;
      const sg = new THREE.Group();
      sg.position.set((east ? sgn : -sgn) * w / 2, 0, -D / 2);
      sg.rotation.y = (east ? sgn : -sgn) * Math.PI / 2;
      g.add(sg); g.updateMatrixWorld(true);
      facadeWindows(sg.matrixWorld.clone(), D, b.floors, () => false, true);
    }
  }

  // ---------------------------------------------------------------- closing blocks with arches (cars vanish into darkness)
  const archBlock = (cx: number, cz: number, w: number, d: number, ry: number, wallI: number) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; root.add(g);
    const wm = wallMats[wallI % wallMats.length], h = 10;
    part(g, -w / 2, -2.5, 0, h, -d / 2, d / 2, wm); part(g, 2.5, w / 2, 0, h, -d / 2, d / 2, wm); part(g, -2.5, 2.5, 3.6, h, -d / 2, d / 2, wm);
    g.add(box([5, 3.6, d], mat("#08090b", { rough: 1 }), [0, 1.8, 0], false));
    part(g, -2.7, 2.7, 3.5, 3.8, d / 2 - 0.1, d / 2 + 0.15, trimM);
    g.updateMatrixWorld(true);
    const M = new THREE.Matrix4().multiplyMatrices(g.matrixWorld, mx([0, 0, d / 2], [1, 1, 1]));
    facadeWindows(M, w, 4, (f, lx) => Math.abs(lx) < 3.3 && f <= 1, true);
  };
  archBlock(-31.5, 0, 30, 8.4, Math.PI / 2, 2); archBlock(31.5, 0, 30, 8.4, -Math.PI / 2, 4);
  archBlock(0, -37, 30, 8, 0, 3); archBlock(0, 25, 30, 8, Math.PI, 1);
  // distant skyline ring
  const sky = new Inst(UNIT, new THREE.MeshBasicMaterial({ color: 0xffffff }), true);
  const skyWin = new Inst(UNIT, new THREE.MeshBasicMaterial({ color: 0xffffff }), true);
  const sr = mulberry32(99);
  const dayDim = new THREE.Color(V.walls[2]).multiplyScalar(0.7);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + sr() * 0.1, r = 78 + sr() * 30, hh = 14 + sr() * 34, w = 5 + sr() * 7;
    const p: [number, number, number] = [Math.cos(a) * r, hh / 2 - 0.2, Math.sin(a) * r];
    sky.add(mx(p, [w, hh, w], -a), dayDim.clone().multiplyScalar(0.8 + sr() * 0.5));
    for (let k = 0; k < 7; k++) skyWin.add(mx([p[0] - Math.cos(a) * (w / 2 + 0.05), 2 + sr() * (hh - 3), p[2] - Math.sin(a) * (w / 2 + 0.05)], [0.5, 0.5, 0.5], -a), new THREE.Color(V.litColor).multiplyScalar(0.4 + sr() * 0.5));
  }
  sky.build(root); skyWin.build(root);

  win.frame.build(root); win.sill.build(root); win.mull.build(root); win.glass.build(root);
  goods.build(root);

  // ---------------------------------------------------------------- street furniture
  furnish(root, V, rnd);

  // ---------------------------------------------------------------- traffic
  const lampMats = { EW: lampSet(), NS: lampSet() };
  trafficPoles(root, lampMats);
  let hero: THREE.Group = root; let hero0Done = false;
  const cars: { g: THREE.Group; dir: "EW" | "NS"; k: number; lane: number }[] = [];
  const carRnd = mulberry32(31);
  const S = 3.0, NSLOT = 3, L = S * NSLOT, LOOP = L * 10, STOP = 4.8;
  const mkQueue = (dir: "EW" | "NS", lane: number, slots: number[]) => slots.forEach((k) => {
    const col = V.carColors[Math.floor(carRnd() * V.carColors.length)];
    const kind = carRnd() < 0.25 ? "van" : carRnd() < 0.2 ? "taxi" : "hatch";
    const isHero = dir === "EW" && lane === 1 && !hero0Done; if (isHero) hero0Done = true;
    const g = makeCar(isHero ? "#e8c24a" : col, isHero ? "open" : (kind as "hatch" | "van" | "taxi")); root.add(g);
    if (isHero) hero = g;
    cars.push({ g, dir, k, lane });
  });
  // only slots that are multiples of 3 so a stopped car never rests inside the junction
  // the open cab sits exactly on the stop line at global time heroT (so a GPS shot can be framed on it)
  const kHero = -Math.round(advance("EW", (o.heroT ?? 0) + (o.phase ?? 0), L) / S);
  const SLOTS = LOOP / S;
  const sl = (k: number) => ((k % SLOTS) + SLOTS) % SLOTS;
  mkQueue("EW", 1, [kHero, ...[-9, -6, -3, 3, 6, 9].filter((k) => sl(k) !== sl(kHero) && sl(k - kHero) > 2 && sl(kHero - k) > 2).filter((_, i) => i !== 1)]); mkQueue("EW", -1, [-9, -3, 0, 6, 9]);
  mkQueue("NS", 1, [-6, -3, 0, 6, 9]); mkQueue("NS", -1, [-9, -3, 0, 3, 9]);
  const placeCar = (c: (typeof cars)[number], t: number) => {
    const adv = advance(c.dir, t, L);
    let d = c.k * S + adv; d = (((d + LOOP / 2) % LOOP) + LOOP) % LOOP - LOOP / 2;
    if (c.dir === "EW") {
      const x = c.lane > 0 ? -STOP + d : STOP - d;
      c.g.position.set(x, 0, c.lane * 1.05); c.g.rotation.y = c.lane > 0 ? 0 : Math.PI; c.g.visible = Math.abs(x) < 29;
    } else {
      const z = c.lane > 0 ? -STOP + d : STOP - d;
      c.g.position.set(-c.lane * 1.05, 0, z); c.g.rotation.y = c.lane > 0 ? -Math.PI / 2 : Math.PI / 2; c.g.visible = z < 27 && z > -35;
    }
  };
  const apply = (m: THREE.MeshStandardMaterial, on: boolean, col: string) => { m.emissive.set(on ? col : "#000000"); m.emissiveIntensity = on ? 2.4 : 0; m.color.set(on ? col : "#2a2022"); };
  const update = (t: number) => {
    const tp = t + (o.phase ?? 0);
    for (const dir of ["EW", "NS"] as const) {
      const s = lightState(dir, tp), lm = lampMats[dir];
      apply(lm.r, s === "red", "#ff3a2a"); apply(lm.a, s === "amber", "#ffb21a"); apply(lm.g, s === "green", "#2cff7a");
    }
    for (const c of cars) placeCar(c, tp);
    spinners.forEach((s, i) => { s.rotation.z = -t * (4.5 + (i % 3) * 0.4) + i; });
  };
  update(0);
  return {
    root, V, rooms, shops, update, hero, lightState: (d, t) => lightState(d, t + (o.phase ?? 0)),
    addCar: (x, z, ry, color, kind = "hatch") => { const g = makeCar(color, kind); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); return g; },
  };
}

// ---------------------------------------------------------------- shop interiors
function fillShop(g: THREE.Group, kind: ShopKind, x0: number, x1: number, SD: number, r: () => number, goods: Inst, M: THREE.Matrix4, V: Variant) {
  const iw = x1 - x0, cx = (x0 + x1) / 2;
  const wood = mat("#8b6240", { rough: 0.7 }), pale = mat("#e8dcc4", { rough: 0.7 });
  const addGood = (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, c: string) => goods.add(new THREE.Matrix4().multiplyMatrices(M, mx([lx, ly, lz], [sx, sy, sz])), c);
  const shelfWall = (palette: string[], rows: number, step = 0.2, depthZ = -SD + 0.18, span = iw - 0.2, sy = 0.16) => {
    for (let rI = 0; rI < rows; rI++) {
      const y = 0.55 + rI * 0.36;
      g.add(box([span, 0.03, 0.26], wood, [cx, y - 0.1, depthZ], false));
      for (let x = -span / 2 + 0.1; x < span / 2 - 0.08; x += step * (0.8 + r() * 0.5)) addGood(cx + x, y + 0.03, depthZ, 0.1 + r() * 0.1, sy * (0.8 + r() * 0.8), 0.14, palette[Math.floor(r() * palette.length)]);
    }
  };
  const table = (x: number, z: number, rr = 0.28) => { g.add(cyl(rr, 0.03, pale, [x, 0.72, z], false)); g.add(cyl(0.025, 0.4, mat("#444"), [x, 0.52, z], false)); g.add(cyl(0.12, 0.02, mat("#444"), [x, 0.35, z], false)); };
  const stool = (x: number, z: number) => { g.add(cyl(0.11, 0.03, wood, [x, 0.55, z], false)); for (const s of [-1, 1]) for (const q of [-1, 1]) g.add(cyl(0.012, 0.26, mat("#333"), [x + s * 0.06, 0.42, z + q * 0.06], false)); };
  const counter = (w: number, z: number, x: number, c = "#7d5233") => { g.add(roundBox([w, 0.55, 0.45], 0.03, mat(c, { rough: 0.6 }), [x, 0.6, z], false)); g.add(box([w + 0.04, 0.04, 0.5], pale, [x, 0.9, z], false)); };
  const pendant = (x: number, z: number, c = "#ffd9a0") => { g.add(cyl(0.006, 0.4, mat("#222"), [x, 1.9, z], false)); g.add(sph([0.13, 0.09, 0.13], glowMat(c, 2.4), [x, 1.66, z], false)); };
  if (kind === "bakery") {
    counter(iw * 0.6, -SD + 1.2, cx + iw * 0.1, "#9a6a45");
    g.add(box([iw * 0.55, 0.28, 0.4], mat("#cfe6ee", { opacity: 0.5, rough: 0.1 }), [cx + iw * 0.1, 1.06, -SD + 1.2], false));
    for (let i = 0; i < 7; i++) g.add(sph([0.1, 0.06, 0.06], mat(["#c98a45", "#b87333", "#d9a05c"][i % 3], { rough: 0.6 }), [cx - iw * 0.12 + i * 0.22, 0.97, -SD + 1.2 + (i % 2) * 0.08], false));
    shelfWall(["#c98a45", "#b87333", "#e0b070", "#8a5a30"], 3, 0.24, -SD + 0.2, iw - 0.3, 0.15);
    for (const x of [-0.5, 0, 0.5]) pendant(cx + x * iw * 0.5, -SD * 0.55);
    table(x0 + 0.5, -1.2); stool(x0 + 0.5, -0.9); stool(x0 + 0.5, -1.5);
  } else if (kind === "grocer") {
    for (let i = 0; i < 4; i++) { g.add(box([0.8, 0.3, 0.5], wood, [x0 + 0.7 + i * 0.95, 0.5, -1.1], false)); for (let k = 0; k < 7; k++) g.add(sph(0.07, mat(["#c9473e", "#e0a82e", "#6ba04a", "#d9722b"][(i + k) % 4], { rough: 0.5 }), [x0 + 0.45 + i * 0.95 + (k % 4) * 0.16, 0.7 + (k > 3 ? 0.08 : 0), -1.1 + (k % 2) * 0.15], false)); }
    shelfWall(["#d9722b", "#3f7a4a", "#f0e2b0", "#a83a3a", "#355f8a"], 3, 0.2, -SD + 0.2, iw - 0.3, 0.2);
    counter(1.4, -SD + 1.5, x1 - 1.0);
    for (const x of [-0.5, 0.5]) pendant(cx + x * iw * 0.5, -SD * 0.5);
  } else if (kind === "phones") {
    for (let i = 0; i < 18; i++) addGood(x0 + 0.5 + (i % 9) * ((iw - 1) / 9), 0.95 + Math.floor(i / 9) * 0.42, -SD + 0.12, 0.17, 0.32, 0.03, "#0c0e12");
    counter(iw * 0.6, -SD * 0.45, cx, "#2d3140");
    for (let i = 0; i < 5; i++) g.add(box([0.1, 0.01, 0.18], mat("#0b0c10", { rough: 0.3 }), [cx - 0.8 + i * 0.4, 0.93, -SD * 0.45], false));
    g.add(box([iw * 0.3, 0.45, 0.04], glowMat("#2a3d9a", 0.9), [cx, 1.55, -SD + 0.1], false));
    pendant(cx - 1, -SD * 0.5, "#cfe0ff"); pendant(cx + 1, -SD * 0.5, "#cfe0ff");
  } else if (kind === "noodle") {
    g.add(roundBox([iw * 0.7, 0.6, 0.5], 0.04, mat("#4a2a1a", { rough: 0.6 }), [cx, 0.62, -SD + 1.0], false)); g.add(box([iw * 0.72, 0.05, 0.55], mat("#e8d8b8"), [cx, 0.94, -SD + 1.0], false));
    for (let i = 0; i < 5; i++) stool(cx - iw * 0.3 + i * (iw * 0.15), -SD + 1.5);
    for (let i = 0; i < 4; i++) { g.add(cyl(0.05, 0.05, mat("#f2eee4"), [cx - 0.7 + i * 0.5, 0.98, -SD + 1.0], false)); }
    for (let i = 0; i < 4; i++) { g.add(cyl(0.005, 0.3, mat("#222"), [x0 + 0.6 + i * (iw - 1.2) / 3, 1.85, -1.0], false)); g.add(sph([0.1, 0.14, 0.1], glowMat("#ff4a35", 2.2), [x0 + 0.6 + i * (iw - 1.2) / 3, 1.62, -1.0], false)); }
    shelfWall(["#8a2a2a", "#e0c24a", "#f1ece0", "#2a2a2a"], 2, 0.2, -SD + 0.2, iw - 0.3, 0.2);
  } else if (kind === "library") {
    for (const zz of [-SD + 0.2, -SD * 0.62]) for (let c = 0; c < 4; c++) {
      g.add(box([iw / 4 - 0.08, 1.7, 0.3], wood, [x0 + (c + 0.5) * (iw / 4), 1.2, zz], false));
      for (let rI = 0; rI < 5; rI++) for (let x = -iw / 8 + 0.1; x < iw / 8 - 0.08; x += 0.07 + r() * 0.04) addGood(x0 + (c + 0.5) * (iw / 4) + x, 0.62 + rI * 0.33, zz + 0.0, 0.055 + r() * 0.03, 0.2 + r() * 0.09, 0.22, ["#8a2a2a", "#2a4f6a", "#c9a14a", "#3f6a3a", "#e8dcc4", "#6a3f5a", "#b4572a"][Math.floor(r() * 7)]);
    }
    for (let i = 0; i < 2; i++) {
      const tx = x0 + iw * (0.27 + i * 0.46), tz = -1.5;
      g.add(box([1.5, 0.05, 0.7], mat("#a9794a", { rough: 0.5 }), [tx, 0.86, tz], false)); for (const sx of [-0.68, 0.68]) for (const sz of [-0.28, 0.28]) g.add(box([0.05, 0.5, 0.05], mat("#4a3020"), [tx + sx, 0.61, tz + sz], false));
      g.add(box([0.3, 0.3, 0.16], mat("#2f6a4a", { rough: 0.4 }), [tx, 1.03, tz], false)); g.add(sph([0.1, 0.06, 0.1], glowMat("#ffe8a0", 2.0), [tx, 1.2, tz], false));
      for (let k = 0; k < 3; k++) g.add(box([0.18, 0.015, 0.24], mat(["#f2ede0", "#d9cfb0", "#cbd8e0"][k]), [tx - 0.5 + k * 0.5, 0.9, tz + 0.12], false));
      for (const sx of [-0.4, 0.4]) for (const sd of [-1, 1]) {
        const cz = tz + sd * 0.58;
        g.add(box([0.34, 0.04, 0.34], mat("#3a5a7a", { rough: 0.7 }), [tx + sx, 0.66, cz], false));
        g.add(box([0.34, 0.34, 0.04], mat("#3a5a7a", { rough: 0.7 }), [tx + sx, 0.85, cz + sd * 0.17], false));
        for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(box([0.03, 0.3, 0.03], mat("#2a2a30"), [tx + sx + a * 0.14, 0.5, cz + b * 0.14], false));
      }
    }
    pendant(cx - 1.4, -SD * 0.7, "#ffe0a8"); pendant(cx + 1.4, -SD * 0.7, "#ffe0a8");
  } else if (kind === "lobby") {
    counter(1.8, -SD + 1.0, cx + 0.5, "#35506a");
    g.add(box([0.55, 0.9, 0.04], mat("#e8e2d0"), [x0 + 0.5, 1.0, -SD + 0.12], false));
    const plant = (x: number, z: number) => { g.add(cyl(0.12, 0.2, mat("#a85a3a"), [x, 0.46, z], false)); for (let i = 0; i < 5; i++) g.add(sph([0.07, 0.2, 0.07], mat(V.leaf[i % 3], { rough: 0.8 }), [x + Math.cos(i * 1.3) * 0.08, 0.75, z + Math.sin(i * 1.3) * 0.08], false)); };
    plant(x0 + 0.3, -0.9); plant(x1 - 0.3, -0.9);
    for (let i = 0; i < 3; i++) g.add(roundBox([0.5, 0.2, 0.4], 0.05, mat(["#c9473e", "#2f6f8f", "#d9a431"][i]), [cx - 0.7 + i * 0.6, 0.45, -1.4], false));
    pendant(cx, -SD * 0.5);
  } else if (kind === "hardware") {
    shelfWall(["#d9722b", "#355f8a", "#c9473e", "#e8c24a", "#555"], 4, 0.18, -SD + 0.2, iw - 0.3, 0.2);
    for (let i = 0; i < 5; i++) g.add(cyl(0.15, 0.4, mat(["#c9473e", "#355f8a", "#e8c24a"][i % 3], { rough: 0.5 }), [x0 + 0.5 + i * 0.4, 0.55, -1.2], false));
    g.add(box([0.05, 1.4, 0.04], mat("#c8a050"), [x1 - 0.5, 1.0, -1.0], false)); g.add(box([0.05, 1.4, 0.04], mat("#c8a050"), [x1 - 0.8, 1.0, -1.0], false));
    pendant(cx - 1, -SD * 0.5); pendant(cx + 1, -SD * 0.5);
  }
}

// ---------------------------------------------------------------- upper rooms
function dispTex(kind: RoomKind) {
  return paintTexture(512, 256, (g, W, H) => {
    g.textAlign = "center"; g.textBaseline = "middle";
    if (kind === "classroom") {
      g.fillStyle = "#e8eef6"; g.fillRect(0, 0, W, H);
      g.fillStyle = "#c9d3e2"; g.fillRect(0, 0, W, 34); g.fillStyle = "#44506a"; g.font = "700 20px Helvetica"; g.fillText("Lantern Learning  |  Class 4B", W / 2, 18);
      g.strokeStyle = "#7a869e"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.arc(W / 2, 136, 40, 0.3, 5.0); g.stroke();
      g.fillStyle = "#44506a"; g.font = "600 24px Helvetica"; g.fillText("Waiting for the teacher…", W / 2, 214);
    } else if (kind === "officeDoc") {
      g.fillStyle = "#f5f6f8"; g.fillRect(0, 0, W, H); g.fillStyle = "#2a5bd7"; g.fillRect(0, 0, W, 34); g.fillStyle = "#fff"; g.font = "700 20px Helvetica"; g.fillText("Quarter report.doc", W / 2, 18);
      g.fillStyle = "#cfd5e0"; for (let i = 0; i < 6; i++) g.fillRect(40, 56 + i * 26, 200 + (i % 3) * 70, 12);
      g.fillStyle = "#e3e7ee"; g.fillRect(300, 60, 170, 120);
      g.fillStyle = "#ffffffcc"; g.fillRect(0, 34, W, H); g.strokeStyle = "#8a93a6"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.arc(W / 2, 128, 36, 0.3, 5.0); g.stroke();
      g.fillStyle = "#4a5266"; g.font = "700 22px Helvetica"; g.fillText("Saving to cloud…", W / 2, 205);
    } else {
      g.fillStyle = "#20242d"; g.fillRect(0, 0, W, H);
      const tiles = [["#6a7a94", "#d9a07a"], ["#6a7a94", "#c98a6a"], ["#6a7a94", "#8a5a3a"], ["#6a7a94", "#eab98f"], ["#6a7a94", "#a8714a"], ["#6a7a94", "#d29a6a"]];
      tiles.forEach((tl, i) => { const x = 14 + (i % 3) * 164, y = 14 + Math.floor(i / 3) * 104; g.fillStyle = "#3a4152"; g.fillRect(x, y, 156, 98); g.fillStyle = tl[1]; g.beginPath(); g.arc(x + 78, y + 44, 26, 0, 7); g.fill(); g.fillStyle = tl[0]; g.fillRect(x + 36, y + 70, 84, 28); });
      g.fillStyle = "#000000aa"; g.fillRect(0, H - 40, W, 40); g.fillStyle = "#ffd2a0"; g.font = "700 20px Helvetica"; g.fillText("Branch call  -  Reconnecting…", W / 2, H - 20);
    }
  });
}
function fillRoom(g: THREE.Group, kind: RoomKind, at: number, w: number, yf: number, RD: number, spinners: THREE.Object3D[], goods: Inst, M: THREE.Matrix4, V: Variant): [number, number, number][] {
  const lx = at - w / 2 + 0.05;
  const dm = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshStandardMaterial({ map: dispTex(kind), emissiveMap: dispTex(kind), emissive: 0xffffff, emissiveIntensity: 0.9, color: 0x000000, roughness: 0.4 }));
  dm.rotation.y = Math.PI / 2; dm.position.set(lx + 0.045, yf + 0.88, -RD + 1.5); g.add(dm);
  g.add(box([0.05, 1.2, 2.3], mat("#1a1c21", { rough: 0.4 }), [lx - 0.005, yf + 0.88, -RD + 1.5], false));
  if (kind !== "officeCall") {
    const sp = new THREE.Group(); sp.position.set(lx + 0.075, yf + 0.88, -RD + 1.5); sp.rotation.y = Math.PI / 2;
    const spin = new THREE.Group(); spin.add(new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 6, 16, 4.4), glowMat(kind === "officeDoc" ? "#5a6a8a" : "#8a93a6", 1.4)));
    sp.add(spin); g.add(sp); spinners.push(spin);
  }
  const seats: [number, number, number][] = [];
  const chair = (x: number, z: number, c = "#3a4a6a") => { g.add(box([0.32, 0.04, 0.32], mat(c, { rough: 0.7 }), [x, yf + 0.3, z], false)); g.add(box([0.04, 0.3, 0.32], mat(c, { rough: 0.7 }), [x + 0.16, yf + 0.46, z], false)); g.add(cyl(0.018, 0.28, mat("#333"), [x, yf + 0.16, z], false)); };
  const desk = (x: number, z: number, h = 0.42, ww = 0.5, dd = 0.6, c = "#c9a37a") => { g.add(box([ww, 0.035, dd], mat(c, { rough: 0.6 }), [x, yf + h, z], false)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box([0.03, h, 0.03], mat("#4a4a50"), [x + sx * (ww / 2 - 0.03), yf + h / 2, z + sz * (dd / 2 - 0.03)], false)); };
  const lap = (x: number, z: number, ry = Math.PI / 2) => { const lg = new THREE.Group(); lg.position.set(x, 0, z); lg.rotation.y = ry; lg.add(box([0.26, 0.012, 0.18], mat("#9aa0a8", { rough: 0.4, metal: 0.5 }), [0, 0, 0], false)); const sc = box([0.26, 0.17, 0.012], mat("#0e1014"), [0, 0.09, -0.085], false); sc.rotation.x = -0.25; lg.add(sc); lg.position.y = yf; g.add(lg); return lg; };
  if (kind === "classroom") {
    // 3 kid desks in a row facing the wall display (profile to the street), teacher near the display
    for (let i = 0; i < 3; i++) { const z = -RD + 0.7 + i * 0.85; desk(at - w / 2 + 1.0, z, 0.42, 0.55, 0.55); chair(at - w / 2 + 1.5, z, "#d9a431"); lap(at - w / 2 + 1.0, z); seats.push([at - w / 2 + 1.5, yf, z]); }
    const rg = (x: number, z: number) => { g.add(cyl(0.2, 0.01, mat(["#c9473e", "#2f6f8f"][(Math.abs(Math.round(z * 10))) % 2], { rough: 1 }), [x, yf + 0.02, z], false)); };
    rg(at + 0.6, -RD + 1.2);
    for (let i = 0; i < 3; i++) g.add(box([0.04, 0.3, 0.03], mat(["#c9473e", "#2f6f8f", "#e0c24a"][i]), [at + w / 2 - 0.12, yf + 1.1, -RD + 0.6 + i * 0.2], false));
    g.add(box([1.2, 0.5, 0.02], mat("#f4ecd8"), [at + 0.3, yf + 1.05, -RD + 0.06], false));
    const abc = textPlane(["ABC  123", "Class 4B"], 1.0, 0.4, { color: "#2a4f6a", bg: "#f4ecd8", weight: "800" }); abc.position.set(at + 0.3, yf + 1.05, -RD + 0.08); g.add(abc);
  } else {
    desk(at - w / 2 + 1.1, -RD * 0.55, 0.5, 0.7, 1.3, "#b08a5f"); chair(at - w / 2 + 1.7, -RD * 0.55, "#2a2e3a"); lap(at - w / 2 + 1.1, -RD * 0.55 - 0.1);
    seats.push([at - w / 2 + 1.7, yf, -RD * 0.55]);
    g.add(cyl(0.1, 0.18, mat("#a85a3a"), [at + w / 2 - 0.3, yf + 0.1, -RD + 0.4], false));
    for (let i = 0; i < 6; i++) g.add(sph([0.05, 0.22, 0.05], mat(V.leaf[i % 3], { rough: 0.8 }), [at + w / 2 - 0.3 + Math.cos(i * 1.1) * 0.08, yf + 0.38, -RD + 0.4 + Math.sin(i * 1.1) * 0.08], false));
    g.add(box([0.35, 0.9, 0.28], mat("#7a8590", { rough: 0.5, metal: 0.3 }), [at + w / 2 - 0.6, yf + 0.5, -RD + 0.3], false));
    g.add(box([0.22, 0.28, 0.08], mat("#cfe0ee", { opacity: 0.8 }), [at + w / 2 - 0.6, yf + 1.1, -RD + 0.3], false));
    g.add(cyl(0.035, 0.08, mat("#f2eee4"), [at - w / 2 + 1.1 + 0.1, yf + 0.54, -RD * 0.55 + 0.3], false));
    for (let i = 0; i < 4; i++) g.add(box([0.2, 0.01, 0.28], mat(["#f2ede0", "#e0e6f0"][i % 2]), [at - w / 2 + 1.0 + (i % 2) * 0.12, yf + 0.51 + i * 0.012, -RD * 0.55 - 0.45], false));
  }
  void goods; void M;
  return seats;
}

// ---------------------------------------------------------------- furniture + traffic parts
function lampSet() {
  const m = (c: string) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), emissive: new THREE.Color(c), emissiveIntensity: 0, roughness: 0.4 });
  return { r: m("#ff3a2a"), a: m("#ffb21a"), g: m("#2cff7a") };
}
function trafficPoles(root: THREE.Group, lm: { EW: ReturnType<typeof lampSet>; NS: ReturnType<typeof lampSet> }) {
  const metal = mat("#3a3d44", { rough: 0.5, metal: 0.6 }), headM = mat("#1c1d21", { rough: 0.6 });
  const head = (parent: THREE.Group, set: ReturnType<typeof lampSet>, p: [number, number, number], ry: number) => {
    const h = new THREE.Group(); h.position.set(...p); h.rotation.y = ry; parent.add(h);
    h.add(roundBox([0.2, 0.52, 0.18], 0.04, headM, [0, 0, 0]));
    const lamp = (m: THREE.Material, y: number) => { const l = sph(0.058, m, [0, y, 0.085], false); l.scale.z = 0.5; h.add(l); h.add(box([0.14, 0.012, 0.1], headM, [0, y + 0.065, 0.1], false)); };
    lamp(set.r, 0.17); lamp(set.a, 0); lamp(set.g, -0.17);
    h.add(box([0.26, 0.58, 0.02], mat("#e8e6dc", { rough: 0.6 }), [0, 0, -0.1], false));
  };
  // four corners: [x, z, which axis the head faces (looks toward approaching traffic)]
  const specs: [number, number, "EW" | "NS", number][] = [
    [-2.7, 2.7, "EW", Math.PI / 2], // looks toward -x approach? faces +x? (head faces the approaching cars coming from -x heads +x: faces -x)
    [2.7, -2.7, "EW", -Math.PI / 2],
    [2.7, 2.7, "NS", 0], [-2.7, -2.7, "NS", Math.PI],
  ];
  for (const [x, z, dir, ry] of specs) {
    const p = new THREE.Group(); p.position.set(x, PV, z); root.add(p);
    p.add(cyl(0.035, 1.9, metal, [0, 0.95, 0])); p.add(cyl(0.06, 0.12, metal, [0, 0.06, 0]));
    p.add(box([0.12, 0.03, 0.03], metal, [0, 1.88, 0]));
    head(p, lm[dir], [0, 1.62, 0.0], dir === "EW" ? (x < 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? 0 : Math.PI));
    void ry;
    // pedestrian button box
    p.add(box([0.06, 0.1, 0.05], mat("#e0b030"), [0, 0.95, 0.05], false));
  }
}
const gpsTex = () => paintTexture(320, 200, (g, W, H) => {
  g.fillStyle = "#e9efe3"; g.fillRect(0, 0, W, H); g.fillStyle = "#cfe3ef"; g.fillRect(0, 140, W, 60);
  g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 70); g.lineTo(W, 110); g.moveTo(90, 0); g.lineTo(130, H); g.moveTo(230, 0); g.lineTo(200, H); g.stroke();
  g.strokeStyle = "#3339a9"; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(40, 190); g.lineTo(120, 100); g.lineTo(200, 90); g.lineTo(270, 40); g.stroke();
  g.fillStyle = "#fb633e"; g.beginPath(); g.arc(120, 100, 13, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(120, 100, 5, 0, 7); g.fill();
  g.fillStyle = "#14203a"; g.fillRect(0, 0, W, 32); g.fillStyle = "#cfe0ff"; g.font = "700 18px Helvetica"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("GPS  Position found  -  Offline map", 12, 17);
});
export function makeCar(color: string, kind: "hatch" | "van" | "taxi" | "open" = "hatch") {
  const g = new THREE.Group();
  if (kind === "open") {
    const body = mat(color, { rough: 0.35, metal: 0.25, env: 0.5 }), dark = mat("#17181b", { rough: 0.6 });
    g.add(roundBox([2.4, 0.42, 1.0], 0.1, body, [0, 0.38, 0]));
    g.add(roundBox([0.7, 0.26, 0.96], 0.08, body, [0.78, 0.6, 0]));
    g.add(roundBox([0.5, 0.1, 0.4], 0.04, mat("#4a3a30", { rough: 0.8 }), [-0.28, 0.6, 0.22])); g.add(roundBox([0.12, 0.34, 0.4], 0.04, mat("#4a3a30", { rough: 0.8 }), [-0.5, 0.74, 0.22]));
    g.add(roundBox([0.5, 0.1, 0.4], 0.04, mat("#4a3a30", { rough: 0.8 }), [-0.28, 0.6, -0.22])); g.add(roundBox([0.12, 0.34, 0.4], 0.04, mat("#4a3a30", { rough: 0.8 }), [-0.5, 0.74, -0.22]));
    const wsh = box([0.03, 0.34, 0.9], new THREE.MeshStandardMaterial({ color: 0xbcd4e6, transparent: true, opacity: 0.35, roughness: 0.05 }), [0.5, 0.92, 0], false); wsh.rotation.z = -0.5; g.add(wsh);
    const wh = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.017, 6, 18), dark); wh.position.set(0.3, 0.88, 0.22); wh.rotation.y = Math.PI / 2; wh.rotation.x = 0.5; g.add(wh);
    const gps = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), new THREE.MeshStandardMaterial({ map: gpsTex(), emissiveMap: gpsTex(), emissive: 0xffffff, emissiveIntensity: 0.85, color: 0x000000, roughness: 0.4 }));
    gps.position.set(0.5, 1.08, -0.1); gps.rotation.set(-0.12, -0.95, 0, "YXZ"); g.add(gps);
    g.add(box([0.05, 0.3, 0.05], dark, [0.52, 0.85, -0.1], false));
    g.add(roundBox([0.06, 0.2, 0.9], 0.02, dark, [1.22, 0.38, 0])); g.add(roundBox([0.06, 0.2, 0.9], 0.02, dark, [-1.22, 0.38, 0]));
    for (const sz of [-0.36, 0.36]) { g.add(sph([0.05, 0.05, 0.05], glowMat("#fff4d0", 1.2), [1.21, 0.46, sz], false)); g.add(sph([0.04, 0.05, 0.05], glowMat("#ff3030", 0.9), [-1.21, 0.5, sz], false)); }
    for (const sx of [-0.72, 0.72]) for (const sz of [-0.46, 0.46]) { const w = cyl(0.17, 0.12, mat("#18191c", { rough: 0.8 }), [sx, 0.17, sz]); w.rotation.x = Math.PI / 2; g.add(w); const hub = cyl(0.09, 0.125, mat("#aeb3ba", { metal: 0.8, rough: 0.3 }), [sx, 0.17, sz], false); hub.rotation.x = Math.PI / 2; g.add(hub); }
    return g;
  }
  const body = mat(color, { rough: 0.35, metal: 0.25, env: 0.5 }), glass = mat("#26323f", { rough: 0.1, metal: 0.2, env: 0.8 }), black = mat("#17181b", { rough: 0.6 });
  const L = kind === "van" ? 2.7 : 2.4, H = kind === "van" ? 0.85 : 0.5;
  g.add(roundBox([L, H, 1.0], 0.1, body, [0, 0.2 + H / 2, 0]));
  const cabL = kind === "van" ? L * 0.9 : L * 0.5;
  g.add(roundBox([cabL, 0.4, 0.9], 0.1, body, [kind === "van" ? 0 : -0.1, 0.2 + H + 0.12, 0]));
  g.add(roundBox([cabL * 0.9, 0.3, 0.92], 0.07, glass, [kind === "van" ? 0 : -0.1, 0.2 + H + 0.14, 0], false));
  g.add(roundBox([0.06, 0.2, 0.9], 0.02, black, [L / 2 + 0.02, 0.38, 0]));
  g.add(roundBox([0.06, 0.2, 0.9], 0.02, black, [-L / 2 - 0.02, 0.38, 0]));
  for (const sz of [-0.36, 0.36]) { g.add(sph([0.05, 0.05, 0.05], glowMat("#fff4d0", 1.2), [L / 2 + 0.01, 0.46, sz], false)); g.add(sph([0.04, 0.05, 0.05], glowMat("#ff3030", 0.9), [-L / 2 - 0.01, 0.5, sz], false)); }
  for (const sx of [-0.72, 0.72]) for (const sz of [-0.46, 0.46]) { const w = cyl(0.17, 0.12, mat("#18191c", { rough: 0.8 }), [sx, 0.17, sz]); w.rotation.x = Math.PI / 2; g.add(w); const hub = cyl(0.09, 0.125, mat("#aeb3ba", { metal: 0.8, rough: 0.3 }), [sx, 0.17, sz], false); hub.rotation.x = Math.PI / 2; g.add(hub); }
  if (kind === "taxi") { g.add(box([0.3, 0.08, 0.14], glowMat("#ffd34a", 1.4), [-0.1, 0.2 + H + 0.36, 0], false)); g.add(box([L * 0.7, 0.05, 1.01], mat("#f0f0e8"), [0, 0.2 + H * 0.5, 0], false)); }
  return g;
}

function furnish(root: THREE.Group, V: Variant, rnd: () => number) {
  const metal = mat("#33363c", { rough: 0.5, metal: 0.5 });
  const lamp = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(x, PV, z); g.rotation.y = ry; root.add(g);
    g.add(cyl(0.04, 2.2, metal, [0, 1.1, 0]), cyl(0.07, 0.2, metal, [0, 0.1, 0]), box([0.5, 0.03, 0.04], metal, [0.22, 2.2, 0], false));
    g.add(roundBox([0.26, 0.07, 0.12], 0.03, metal, [0.45, 2.2, 0], false)); g.add(box([0.2, 0.012, 0.09], glowMat("#fff2d0", 0.6), [0.45, 2.16, 0], false));
    g.add(box([0.14, 0.3, 0.02], mat("#c9473e"), [0, 1.5, 0.045], false));
  };
  for (const x of [-22, -16, -9, 9, 16, 22]) lamp(x, 3.8, 0);
  for (const x of [-24, -13, 7, 13, 24]) lamp(x, -3.8, Math.PI);
  const tree = (x: number, z: number, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g);
    g.add(cyl(0.07 * s, 1.0 * s, mat("#5a4030", { rough: 0.9 }), [0, 0.5 * s, 0]));
    g.add(cyl(0.25, 0.04, metal, [0, 0.02, 0], false)); g.add(cyl(0.22, 0.01, mat("#2a2018"), [0, 0.045, 0], false));
    const lm = V.leaf;
    for (const [dx, dy, dz, r] of [[0, 1.5, 0, 0.55], [0.3, 1.3, 0.1, 0.4], [-0.25, 1.35, -0.1, 0.42], [0.05, 1.85, 0.05, 0.38]] as const) g.add(sph(r * s, mat(lm[Math.floor(rnd() * 3)], { rough: 0.9 }), [dx * s, dy * s, dz * s]));
  };
  for (const x of [-19, -12.5, -6.5, 6.5, 14, 20.5]) tree(x, 3.3, 0.95 + rnd() * 0.15);
  for (const x of [-26, -15, -7.5, 8, 19]) tree(x, -3.4, 0.9 + rnd() * 0.2);
  tree(3.2, -9, 0.9); tree(-3.2, -15, 1); tree(3.2, -22, 1);
  const bench = (x: number, z: number, ry: number) => {
    const g = new THREE.Group(); g.position.set(x, PV, z); g.rotation.y = ry; root.add(g);
    for (let i = 0; i < 4; i++) g.add(box([1.3, 0.025, 0.07], mat("#8a5a3a", { rough: 0.7 }), [0, 0.3, 0.05 + i * 0.075], false));
    for (let i = 0; i < 3; i++) { const sl = box([1.3, 0.025, 0.07], mat("#8a5a3a", { rough: 0.7 }), [0, 0.48 + i * 0.1, -0.12 + i * -0.01], false); sl.rotation.x = -0.12; g.add(sl); }
    for (const sx of [-0.6, 0.6]) { g.add(box([0.04, 0.3, 0.3], metal, [sx, 0.15, 0.12], false)); g.add(box([0.04, 0.5, 0.04], metal, [sx, 0.42, -0.12], false)); }
  };
  bench(-5.2, 3.4, Math.PI); bench(9.6, 3.2, Math.PI); bench(-14, -3.4, 0);
  const bin = (x: number, z: number, c = "#3f5a4a") => { const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g); g.add(cyl(0.14, 0.5, mat(c, { rough: 0.6 }), [0, 0.27, 0])); g.add(cyl(0.15, 0.04, metal, [0, 0.53, 0], false)); g.add(cyl(0.02, 0.06, metal, [0, 0.58, 0], false)); };
  [[-3.6, 3.0], [3.7, 3.0], [-12, -3.1], [14.5, -3.2], [-20, 3.0]].forEach(([x, z], i) => bin(x, z, i % 2 ? "#3f5a4a" : "#3a4a6a"));
  const hydrant = (x: number, z: number) => { const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g); g.add(cyl(0.07, 0.3, mat("#c93a2a", { rough: 0.5 }), [0, 0.17, 0]), sph(0.075, mat("#c93a2a"), [0, 0.34, 0]), cyl(0.03, 0.2, mat("#c93a2a"), [0, 0.2, 0]).rotateZ(Math.PI / 2)); };
  hydrant(-7.5, 3.1); hydrant(16.5, -3.1);
  const bikeRack = (x: number, z: number, n: number) => { const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g); for (let i = 0; i < n; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 6, 14, Math.PI), metal); a.position.set(i * 0.4, 0.17, 0); a.rotation.set(0, Math.PI / 2, 0); a.castShadow = true; g.add(a); } };
  bikeRack(-17, 3.1, 4); bikeRack(21, -3.2, 3);
  for (let i = 0; i < 3; i++) { const g = makeBike(["#d33a3a", "#2f6fa0", "#e0b030"][i]); g.position.set(-17 + i * 0.4 + 0.1, PV, 3.1); g.rotation.y = Math.PI / 2 + (i - 1) * 0.04; root.add(g); }
  // planters, mailbox, bollards, signposts
  const planter = (x: number, z: number) => { const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g); g.add(roundBox([0.6, 0.3, 0.3], 0.04, mat("#7a6a58", { rough: 0.9 }), [0, 0.15, 0])); for (let i = 0; i < 6; i++) g.add(sph(0.1, mat([...V.leaf, "#d9722b", "#e8c24a", "#c9473e"][i % 6], { rough: 0.8 }), [-0.22 + i * 0.09, 0.38 + (i % 2) * 0.04, 0], false)); };
  [[-1.5, 4.0], [1.7, 3.9], [-21, -3.9], [12, -3.9], [5.8, 4.0]].forEach(([x, z]) => planter(x, z));
  const mail = (x: number, z: number) => { const g = new THREE.Group(); g.position.set(x, PV, z); root.add(g); g.add(box([0.3, 0.45, 0.25], mat("#2a4f9a", { rough: 0.4 }), [0, 0.5, 0]), cyl(0.04, 0.3, metal, [0, 0.15, 0]), sph([0.15, 0.1, 0.12], mat("#2a4f9a", { rough: 0.4 }), [0, 0.72, 0])); };
  mail(-8.7, 3.3); mail(15, -3.3);
  for (const [x, z] of [[-2.1, 2.1], [2.1, 2.1], [-2.1, -2.1], [2.1, -2.1]] as [number, number][]) for (let i = 0; i < 3; i++) { const dx = x < 0 ? -0.35 - i * 0.4 : 0.35 + i * 0.4; root.add(cyl(0.05, 0.4, mat("#4a4d55", { rough: 0.5 }), [x + dx, PV + 0.2, z + (z > 0 ? 0.25 : -0.25)], false)); }
  const sign = (x: number, z: number, txt: string, ry: number) => { const g = new THREE.Group(); g.position.set(x, PV, z); g.rotation.y = ry; root.add(g); g.add(cyl(0.025, 1.7, metal, [0, 0.85, 0])); const s = textPlane(txt, 0.62, 0.2, { color: "#f4f1e6", bg: "#2a5f8a", weight: "800", radius: 0.02 }); s.position.set(0, 1.7, 0.035); g.add(s); const s2 = textPlane(txt, 0.62, 0.2, { color: "#f4f1e6", bg: "#2a5f8a", weight: "800", radius: 0.02 }); s2.position.set(0, 1.7, -0.035); s2.rotation.y = Math.PI; g.add(s2); };
  sign(-1.8, 3.0, "ELM STREET", 0.0); sign(1.8, -3.0, "MARKET ROW", Math.PI);
}
export function makeBike(color: string) {
  const g = new THREE.Group();
  const frame = mat(color, { rough: 0.4, metal: 0.3 }), dark = mat("#1a1b1e", { rough: 0.7 });
  for (const x of [-0.32, 0.32]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 20), dark); w.position.set(x, 0.22, 0); w.rotation.y = Math.PI / 2; w.castShadow = true; g.add(w); w.rotation.set(0, 0, 0); w.rotation.y = 0; }
  const bar = (a: [number, number], b: [number, number]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); const m = cyl(0.014, l, frame, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], false); m.rotation.z = Math.atan2(dx, dy) * -1; g.add(m); };
  bar([-0.32, 0.22], [-0.05, 0.22]); bar([-0.05, 0.22], [0.0, 0.52]); bar([0.0, 0.52], [0.3, 0.5]); bar([0.3, 0.5], [0.32, 0.22]); bar([-0.32, 0.22], [0.0, 0.52]); bar([-0.05, 0.22], [0.3, 0.5]);
  g.add(box([0.14, 0.03, 0.07], dark, [-0.02, 0.58, 0], false)); g.add(box([0.03, 0.03, 0.34], dark, [0.3, 0.56, 0], false));
  g.children.forEach((c) => { c.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- reusable street props for scenes
/** handwritten paper note texture plane */
export function paperNote(lines: string[], w = 0.32, h = 0.4, tilt = 0, c = "#f3ecd0") {
  const m = textPlane(lines, w, h, { color: "#2a2a36", bg: c, weight: "600", font: '"Marker Felt","Comic Sans MS","Bradley Hand",cursive', align: "left", pad: 0.1, px: 200 });
  m.rotation.z = tilt; return m;
}
export function noticeBoard(title: string, notes: string[][], seed = 3) {
  const g = new THREE.Group(); const r = mulberry32(seed);
  const wood = mat("#7a5232", { rough: 0.7 });
  g.add(box([1.5, 1.15, 0.06], wood, [0, 1.35, 0]), box([1.38, 1.03, 0.02], mat("#b98a5a", { rough: 1 }), [0, 1.35, 0.04], false));
  for (const sx of [-0.6, 0.6]) g.add(box([0.06, 1.0, 0.06], wood, [sx, 0.5, -0.02]));
  const hd = textPlane(title, 1.2, 0.2, { color: "#fff3d0", bg: "#2b4a38", weight: "800", radius: 0.02 }); hd.position.set(0, 2.0, 0.05); g.add(hd);
  notes.forEach((n, i) => { const p = paperNote(n, 0.3 + r() * 0.1, 0.34 + r() * 0.1, (r() - 0.5) * 0.25, ["#f3ecd0", "#e8f0d8", "#fbe4c8", "#e0ecf4"][i % 4]); p.position.set(-0.52 + (i % 4) * 0.36 + (r() - 0.5) * 0.04, 1.65 - Math.floor(i / 4) * 0.45 + (r() - 0.5) * 0.04, 0.056); g.add(p); g.add(sph(0.012, mat("#c9473e"), [p.position.x, p.position.y + 0.15, 0.062], false)); });
  return g;
}
/** analogue clock on a post; hands set by `setTime(hours, minutes)` */
export function clockPost() {
  const g = new THREE.Group(); const metal = mat("#2b2f38", { rough: 0.5, metal: 0.5 });
  g.add(cyl(0.05, 2.6, metal, [0, 1.3, 0]), cyl(0.1, 0.16, metal, [0, 0.08, 0]));
  const face = new THREE.Group(); face.position.set(0, 2.75, 0); g.add(face);
  face.add(cyl(0.34, 0.1, metal, [0, 0, 0])); face.children[0].rotation.x = Math.PI / 2;
  const tex = paintTexture(256, 256, (c, W) => { c.fillStyle = "#f5efe0"; c.beginPath(); c.arc(W / 2, W / 2, W / 2, 0, 7); c.fill(); c.strokeStyle = "#222"; c.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.moveTo(W / 2 + Math.sin(a) * 100, W / 2 - Math.cos(a) * 100); c.lineTo(W / 2 + Math.sin(a) * 118, W / 2 - Math.cos(a) * 118); c.stroke(); } });
  for (const s of [1, -1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.31, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); d.position.z = 0.056 * s; if (s < 0) d.rotation.y = Math.PI; face.add(d); }
  const hands: THREE.Group[] = [];
  for (const [len, wd] of [[0.17, 0.018], [0.25, 0.012]] as const) { const h = new THREE.Group(); h.add(box([wd, len, 0.012], mat("#16161a"), [0, len / 2, 0], false)); h.position.z = 0.07; face.add(h); const h2 = h.clone(); h2.position.z = -0.07; face.add(h2); hands.push(h, h2); }
  const setTime = (hh: number, mm: number) => { const mA = -(mm / 60) * Math.PI * 2, hA = -((hh % 12) / 12 + mm / 720) * Math.PI * 2; hands[0].rotation.z = hA; hands[1].rotation.z = hA; hands[2].rotation.z = mA; hands[3].rotation.z = mA; };
  setTime(3, 0);
  return { group: g, setTime, face };
}
export function marketStall(seed = 5, awning = "#d0573a") {
  const g = new THREE.Group(); const r = mulberry32(seed);
  const wood = mat("#8a6240", { rough: 0.7 });
  g.add(box([2.0, 0.55, 0.9], wood, [0, 0.35, 0]), box([2.1, 0.05, 1.0], mat("#a87a50", { rough: 0.6 }), [0, 0.64, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.025, 1.8, mat("#d9d2c0"), [sx * 1.0, 1.2, sz * 0.45], false));
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 1.2), texStd(stripeTex(awning, "#f1ece0"), 0.8)); cloth.position.set(0, 2.15, 0.1); cloth.rotation.x = 0.16; cloth.castShadow = true; g.add(cloth);
  const colors = ["#c9473e", "#e0a82e", "#6ba04a", "#d9722b", "#8a4a9a"];
  for (let i = 0; i < 5; i++) { g.add(box([0.32, 0.12, 0.28], wood, [-0.75 + i * 0.38, 0.74, 0.05])); for (let k = 0; k < 6; k++) g.add(sph(0.065, mat(colors[(i + k) % colors.length], { rough: 0.5 }), [-0.87 + i * 0.38 + (k % 3) * 0.12, 0.84 + (k > 2 ? 0.07 : 0), 0.05 + (k % 2) * 0.07 - 0.04], false)); }
  g.add(box([0.35, 0.1, 0.25], mat("#2a2d33"), [0.8, 0.72, -0.2], false));
  const sg = textPlane(["FRESH", "CASH ONLY"], 0.9, 0.5, { color: "#2a1a10", bg: "#f4e6c0", weight: "800", radius: 0.03 }); sg.position.set(0, 1.55, 0.5); g.add(sg);
  void r;
  return g;
}
export function busStop(timetableLines: string[]) {
  const g = new THREE.Group(); const metal = mat("#3a3f48", { rough: 0.4, metal: 0.5 });
  for (const sx of [-0.9, 0.9]) g.add(box([0.05, 2.0, 0.05], metal, [sx, 1.0, 0], false));
  g.add(box([2.0, 0.06, 0.8], metal, [0, 2.0, 0.15]));
  g.add(box([1.8, 1.4, 0.02], new THREE.MeshStandardMaterial({ color: 0xcfe0ee, transparent: true, opacity: 0.15, roughness: 0.05, depthWrite: false }), [0, 1.2, -0.28], false));
  g.add(box([1.2, 0.05, 0.4], mat("#6a4a2a"), [0, 0.45, -0.1], false)); for (const sx of [-0.5, 0.5]) g.add(box([0.04, 0.45, 0.3], metal, [sx, 0.22, -0.1], false));
  const tt = textPlane(timetableLines, 0.5, 0.75, { color: "#16202a", bg: "#f6f1e0", weight: "700", align: "left", pad: 0.08, px: 220 }); tt.position.set(0.55, 1.15, -0.255); tt.rotation.y = Math.PI; g.add(tt);
  const hd = textPlane("BUS 14", 0.5, 0.18, { color: "#fff", bg: "#2b6aa0", weight: "800", radius: 0.02 }); hd.position.set(0.55, 1.65, -0.255); hd.rotation.y = Math.PI; g.add(hd);
  const tt2 = textPlane(timetableLines, 0.5, 0.75, { color: "#16202a", bg: "#f6f1e0", weight: "700", align: "left", pad: 0.08, px: 220 }); tt2.position.set(0.55, 1.15, -0.30); g.add(tt2);
  return g;
}
