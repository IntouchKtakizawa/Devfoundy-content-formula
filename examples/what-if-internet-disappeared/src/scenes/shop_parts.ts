import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import { box, cyl, glowMat, mat, paintTexture, roundBox } from "../kit/materials";
import { textPlane } from "../kit/props";
import type { Vec3 } from "../kit/types";

/** Shared low-poly geometries for InstancedMesh batches (disposed by the scene). */
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 9, 1),
  ring: new THREE.CylinderGeometry(1, 1, 1, 9, 1, true),
  sph: new THREE.SphereGeometry(1, 10, 8),
};
export const disposeGeo = () => Object.values(GEO).forEach((g) => g.dispose());

/** Collects instances, then builds ONE InstancedMesh (per-instance colour). */
export class Batch {
  private rows: { p: Vec3; s: Vec3; r: Vec3; c: THREE.Color }[] = [];
  add(p: Vec3, s: Vec3, c: string | number = "#ffffff", r: Vec3 = [0, 0, 0]) {
    this.rows.push({ p, s, r, c: new THREE.Color(c) });
  }
  get count() { return this.rows.length; }
  build(geo: THREE.BufferGeometry, material: THREE.Material, cast = false) {
    const m = new THREE.InstancedMesh(geo, material, Math.max(1, this.rows.length));
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    this.rows.forEach((r, i) => {
      e.set(r.r[0], r.r[1], r.r[2]); q.setFromEuler(e);
      mx.compose(v.set(r.p[0], r.p[1], r.p[2]), q, s.set(r.s[0], r.s[1], r.s[2]));
      m.setMatrixAt(i, mx); m.setColorAt(i, r.c);
    });
    m.count = this.rows.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
    return m;
  }
}

// ---------------------------------------------------------------- shelf stock
export type Stock = Record<"can" | "canLab" | "bot" | "cap" | "bx" | "bxLab" | "jar" | "lid" | "tag", Batch>;
export const newStock = (): Stock => ({ can: new Batch(), canLab: new Batch(), bot: new Batch(), cap: new Batch(), bx: new Batch(), bxLab: new Batch(), jar: new Batch(), lid: new Batch(), tag: new Batch() });
export function mountStock(st: Stock, parent: THREE.Group) {
  const m = mat("#ffffff", { rough: 0.5, env: 0.3 });
  parent.add(st.can.build(GEO.cyl, m), st.canLab.build(GEO.ring, m), st.bot.build(GEO.cyl, m), st.cap.build(GEO.cyl, m), st.bx.build(GEO.box, m), st.bxLab.build(GEO.box, m), st.jar.build(GEO.cyl, m), st.lid.build(GEO.cyl, m), st.tag.build(GEO.box, mat("#ffffff", { rough: 0.6 })));
}
const PAL = ["#d94a3a", "#f2b632", "#2f7fc4", "#3d9a5b", "#8e4fa8", "#f07d2c", "#e8e2d2", "#2a3a5c", "#c93f6a", "#58b8b0", "#a3c63b", "#7a4a2c", "#f4f1ea"];

export type FaceOpts = {
  /** "z": the face runs along z and looks along ±x; "x": runs along x and looks along ±z */
  axis: "z" | "x"; at: number; dir: 1 | -1; a0: number; a1: number; levels: number[]; seed: number;
  /** fraction of product segments that are mostly sold out (0 = full shelf) */
  thin?: number;
  /** an explicit gap (levels l0..l1 inclusive, along-range a0..a1) */
  gap?: { a0: number; a1: number; l0: number; l1: number };
  /** product mix 0 = everything, 1 = drinks (cans+bottles) */
  mix?: 0 | 1;
};
/** Fill one shelf face with cans / bottles / boxes / jars. Pure function of the options (seeded). */
export function stockFace(st: Stock, o: FaceOpts) {
  const r = mulberry32(o.seed);
  const P = (a: number, across: number, y: number): Vec3 => (o.axis === "z" ? [o.at + o.dir * across, y, a] : [a, y, o.at + o.dir * across]);
  const S = (w: number, h: number, d: number): Vec3 => (o.axis === "z" ? [d, h, w] : [w, h, d]);
  o.levels.forEach((ly, li) => {
    let a = o.a0 + 0.04;
    while (a < o.a1 - 0.12) {
      const end = Math.min(o.a1 - 0.04, a + 0.5 + r() * 0.8);
      const kind = o.mix === 1 ? Math.floor(r() * 2) : Math.floor(r() * 4);
      const c1 = PAL[Math.floor(r() * PAL.length)];
      let c2 = PAL[Math.floor(r() * PAL.length)]; if (c2 === c1) c2 = "#ffffff";
      const keep = r() < (o.thin ?? 0) ? 0.13 : 0.96;
      st.tag.add(P(a + 0.06, 0.262, ly - 0.012), S(0.09, 0.028, 0.006), r() < 0.45 ? "#ffe98a" : "#ffffff");
      const sp = [0.088, 0.076, 0.115, 0.094][kind];
      for (let u = a + sp / 2; u < end - sp / 2 + 0.001; u += sp) {
        for (let row = 0; row < 2; row++) {
          const across = 0.185 - row * 0.1;
          const gp = o.gap;
          const gapped = gp && u >= gp.a0 && u <= gp.a1 && li >= gp.l0 && li <= gp.l1;
          const present = r() < keep * (row ? 0.9 : 1);
          if (gapped || !present) continue;
          const base = ly + 0.015;
          if (kind === 0) {
            st.can.add(P(u, across, base + 0.05), [0.04, 0.1, 0.04], c1);
            st.canLab.add(P(u, across, base + 0.05), [0.0415, 0.05, 0.0415], c2);
          } else if (kind === 1) {
            st.bot.add(P(u, across, base + 0.085), [0.034, 0.17, 0.034], c1);
            st.bot.add(P(u, across, base + 0.195), [0.014, 0.04, 0.014], c1);
            st.cap.add(P(u, across, base + 0.222), [0.017, 0.016, 0.017], c2);
          } else if (kind === 2) {
            st.bx.add(P(u, across, base + 0.085), S(0.105, 0.17, 0.075), c1);
            st.bxLab.add(P(u, across + 0.0385, base + 0.09), S(0.082, 0.085, 0.006), c2);
          } else {
            st.jar.add(P(u, across, base + 0.0425), [0.04, 0.085, 0.04], c1);
            st.lid.add(P(u, across, base + 0.094), [0.043, 0.018, 0.043], c2);
          }
        }
      }
      a = end;
    }
  });
}

/** Gondola (double-sided shelving unit along z) frame, no stock. */
export function gondola(parent: THREE.Group, gx: number, z0: number, z1: number, levels: number[], accent: string) {
  const L = z1 - z0, zc = (z0 + z1) / 2;
  const frame = mat("#dde1e4", { rough: 0.55, env: 0.3 }), kick = mat("#4a5560", { rough: 0.7 }), acc = mat(accent, { rough: 0.6 });
  parent.add(box([0.58, 0.09, L], kick, [gx, 0.045, zc]));
  parent.add(box([0.05, 1.18, L], frame, [gx, 0.59, zc]));
  levels.forEach((ly) => parent.add(box([0.54, 0.03, L], frame, [gx, ly - 0.015, zc])));
  parent.add(box([0.6, 0.05, L], acc, [gx, 1.2, zc]));
  // end caps
  for (const [z, s] of [[z0 - 0.04, -1], [z1 + 0.04, 1]] as const) {
    parent.add(box([0.58, 1.18, 0.08], frame, [gx, 0.59, z]));
    parent.add(box([0.6, 0.12, 0.1], acc, [gx, 1.1, z + s * 0.01]));
  }
}

// ---------------------------------------------------------------- screens
/** spinner meshes registered here are spun by the scene's update(t) */
export type Spin = THREE.Mesh;
let spinTex: THREE.Texture | null = null;
export function makeSpinner(size: number, color = "#ffffff"): Spin {
  if (!spinTex) {
    spinTex = paintTexture(128, 128, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      g.lineCap = "round";
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, al = i < 14 ? 0.1 + 0.9 * (i / 14) : 0.1;
        g.strokeStyle = `rgba(255,255,255,${al.toFixed(2)})`;
        g.lineWidth = 10;
        g.beginPath(); g.arc(W / 2, H / 2, 46, a, a + 0.18); g.stroke();
      }
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: spinTex, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(color).multiplyScalar(0.9) }));
  m.renderOrder = 3;
  return m;
}
/** emissive text screen with optional spinner on its upper half */
export function screen(w: number, h: number, lines: string[], o: { bg: string; color: string; spinner?: Spin[]; ei?: number; px?: number }) {
  const g = new THREE.Group();
  const p = textPlane(lines, w, h, { bg: o.bg, color: o.color, emissive: true, ei: o.ei ?? 0.85, px: o.px ?? 700, radius: 0.012 });
  g.add(p);
  if (o.spinner) {
    const s = makeSpinner(Math.min(w, h) * 0.34, o.color);
    s.position.set(0, h * 0.2, 0.002);
    g.add(s);
    o.spinner.push(s);
  }
  return g;
}

// ---------------------------------------------------------------- small props
export function makeBasket(color = "#d9482f", filled = true) {
  const g = new THREE.Group();
  const m = mat(color, { rough: 0.5 });
  g.add(box([0.3, 0.012, 0.2], m, [0, -0.062, 0], false));
  g.add(box([0.3, 0.12, 0.012], m, [0, 0, 0.1], false)); g.add(box([0.3, 0.12, 0.012], m, [0, 0, -0.1], false));
  g.add(box([0.012, 0.12, 0.2], m, [0.15, 0, 0], false)); g.add(box([0.012, 0.12, 0.2], m, [-0.15, 0, 0], false));
  const hm = mat("#1d2026", { rough: 0.6 });
  g.add(box([0.01, 0.01, 0.2], hm, [0.15, 0.09, 0], false), box([0.01, 0.01, 0.2], hm, [-0.15, 0.09, 0], false));
  if (filled) {
    g.add(sph3(0.04, "#c93f3a", [-0.08, -0.03, 0.03]), sph3(0.04, "#e8872e", [-0.02, -0.03, -0.04]), sph3(0.038, "#58a04a", [0.06, -0.03, 0.04]));
    g.add(box([0.1, 0.08, 0.07], mat("#f2c64a"), [0.07, -0.015, -0.04], false));
    g.add(box([0.16, 0.05, 0.09], mat("#d9b57c", { rough: 0.9 }), [-0.04, 0.0, -0.01], false));
  }
  return g;
}
function sph3(r: number, c: string, p: Vec3) {
  const m = new THREE.Mesh(GEO.sph, mat(c, { rough: 0.5 }));
  m.scale.setScalar(r); m.position.set(...p); m.castShadow = false;
  return m;
}
export const orb = sph3;

export function makeCart(color = "#c7ccd2") {
  const g = new THREE.Group();
  const m = mat(color, { metal: 0.5, rough: 0.4 }), gl = mat("#9aa3ad", { metal: 0.6, rough: 0.35, opacity: 0.55 });
  g.add(box([0.34, 0.015, 0.5], m, [0, 0.22, 0], false));
  g.add(box([0.36, 0.2, 0.012], gl, [0, 0.33, 0.25], false), box([0.36, 0.2, 0.012], gl, [0, 0.33, -0.25], false));
  g.add(box([0.012, 0.2, 0.5], gl, [0.18, 0.33, 0], false), box([0.012, 0.2, 0.5], gl, [-0.18, 0.33, 0], false));
  g.add(box([0.38, 0.016, 0.016], mat("#d9482f"), [0, 0.55, -0.25], false));
  g.add(box([0.014, 0.3, 0.014], m, [0.17, 0.4, -0.25], false), box([0.014, 0.3, 0.014], m, [-0.17, 0.4, -0.25], false));
  g.add(box([0.3, 0.015, 0.36], m, [0, 0.08, 0.02], false));
  for (const [x, z] of [[0.15, 0.2], [-0.15, 0.2], [0.15, -0.2], [-0.15, -0.2]]) g.add(cyl(0.03, 0.03, mat("#222", { rough: 0.8 }), [x, 0.03, z], false));
  return g;
}

export function pottedPlant(parent: THREE.Group, x: number, z: number, s = 1, c = "#3f8a4e") {
  parent.add(cyl(0.11 * s, 0.2 * s, mat("#b3623f", { rough: 0.7 }), [x, 0.1 * s, z]));
  parent.add(cyl(0.1 * s, 0.01, mat("#3a2a1f"), [x, 0.2 * s, z], false));
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const l = new THREE.Mesh(GEO.sph, mat(i % 2 ? c : "#4f9d5c", { rough: 0.7 }));
    l.scale.set(0.07 * s, 0.17 * s, 0.045 * s);
    l.position.set(x + Math.cos(a) * 0.06 * s, 0.34 * s + (i % 3) * 0.04 * s, z + Math.sin(a) * 0.06 * s);
    l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
    l.castShadow = false;
    parent.add(l);
  }
}

export { box, cyl, glowMat, mat, roundBox, textPlane, paintTexture };
