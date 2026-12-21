// Film-G s014 props: simplified glass chess illustration, eval bar, sigmoid curve rig.
import * as THREE from "three";
import { mulberry32 } from "../../../components/core/math";
import { glow } from "../stage";
import { beam, col, halo, lathe, pbr, TAU } from "./film-g-kit";

export const K = 0.355; // logistic steepness chosen so 1/3/9 pawns -> 0.59/0.74/0.96 (as the script states)
export const sig = (x: number) => 1 / (1 + Math.exp(-K * x));

export type PieceKind = "p" | "r" | "q" | "k";
export function piece(kind: PieceKind, mat: THREE.Material) {
  const g = new THREE.Group();
  const add = (m: THREE.Object3D) => { g.add(m); return m; };
  if (kind === "p") {
    add(lathe([[0, 0], [0.42, 0], [0.44, 0.05], [0.37, 0.12], [0.28, 0.17], [0.2, 0.3], [0.15, 0.5], [0.24, 0.56], [0.27, 0.6], [0.16, 0.64], [0, 0.64]], mat));
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 20), mat); h.position.y = 0.78; add(h);
  } else if (kind === "r") {
    add(lathe([[0, 0], [0.44, 0], [0.46, 0.06], [0.36, 0.14], [0.3, 0.3], [0.28, 0.75], [0.4, 0.82], [0.4, 1.0], [0, 1.0]], mat));
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), mat); const a = (i / 4) * TAU + Math.PI / 4; b.position.set(Math.cos(a) * 0.32, 1.06, Math.sin(a) * 0.32); add(b); }
  } else {
    const hgt = kind === "q" ? 1.5 : 1.7;
    add(lathe([[0, 0], [0.46, 0], [0.48, 0.06], [0.38, 0.14], [0.3, 0.3], [0.2, 0.55], [0.17, hgt * 0.62], [0.3, hgt * 0.72], [0.36, hgt * 0.86], [0.2, hgt * 0.88], [0, hgt * 0.88]], mat));
    if (kind === "q") {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), mat); s.position.y = hgt * 0.98; add(s);
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat); const a = (i / 6) * TAU; b.position.set(Math.cos(a) * 0.3, hgt * 0.9, Math.sin(a) * 0.3); add(b); }
    } else {
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), mat); v.position.y = hgt * 0.88 + 0.2; add(v);
      const hh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1), mat); hh.position.y = hgt * 0.88 + 0.27; add(hh);
    }
  }
  return g;
}

export type Setup = { w: [string, number, number][]; b: [string, number, number][] };
// files 0-7 (a-h), ranks 0-7 (1-8). Simplified middlegame illustration, not a real game.
export const POS_EQUAL: Setup = {
  w: [["k", 6, 0], ["r", 5, 0], ["q", 3, 0], ["p", 0, 1], ["p", 1, 1], ["p", 2, 2], ["p", 5, 1], ["p", 6, 1], ["p", 7, 1]],
  b: [["k", 6, 7], ["r", 5, 7], ["q", 3, 7], ["p", 0, 6], ["p", 1, 6], ["p", 2, 5], ["p", 5, 6], ["p", 6, 6], ["p", 7, 6]],
};

/** Glass board + pieces. Pieces are returned per id so shots can animate individual ones. */
export function chessBoard(env: THREE.Texture, sq: number, setup: Setup, opts: { skipBlackQueen?: boolean } = {}) {
  const g = new THREE.Group();
  const light = pbr(env, "#cfd8ea", { m: 0.15, r: 0.08, o: 0.55, envI: 1.6, cc: 1 });
  const dark = pbr(env, "#1c2236", { m: 0.4, r: 0.1, o: 0.8, envI: 1.4, cc: 1 });
  const geo = new THREE.BoxGeometry(sq * 0.985, sq * 0.2, sq * 0.985);
  const li = new THREE.InstancedMesh(geo, light, 32); const di = new THREE.InstancedMesh(geo, dark, 32);
  let a = 0, b = 0; const M = new THREE.Matrix4();
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { M.setPosition((f - 3.5) * sq, -sq * 0.1, (3.5 - r) * sq); if ((f + r) % 2 === 1) li.setMatrixAt(a++, M); else di.setMatrixAt(b++, M); }
  g.add(li, di);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(sq * 8.3, sq * 0.14, sq * 8.3), pbr(env, "#0e1019", { m: 0.8, r: 0.25 })); frame.position.y = -sq * 0.28; g.add(frame);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(sq * 8, sq * 8), beam("#ff8c32", 0.3)); under.rotation.x = -Math.PI / 2; under.position.y = -sq * 0.2; g.add(under);
  const wm = pbr(env, "#efe6d2", { m: 0.1, r: 0.22, cc: 1, envI: 1.2 }); const bm = pbr(env, "#2b2733", { m: 0.55, r: 0.22, cc: 1, envI: 1.3 });
  const pieces: Record<string, THREE.Group> = {};
  const place = (arr: [string, number, number][], side: string, mat: THREE.Material) => arr.forEach(([k, f, r], i) => {
    if (opts.skipBlackQueen && side === "b" && k === "q") return;
    const p = piece(k as PieceKind, mat); p.scale.setScalar(sq * 0.9); p.position.set((f - 3.5) * sq, 0, (3.5 - r) * sq); g.add(p); pieces[`${side}${k}${i}`] = p;
  });
  place(setup.w, "w", wm); place(setup.b, "b", bm);
  return { group: g, pieces, sq, wm, bm, pos: (f: number, r: number) => new THREE.Vector3((f - 3.5) * sq, 0, (3.5 - r) * sq) };
}

/** Tall eval bar: set(frac 0..1 white share), ticks(t, amp) shimmer along its edge. */
export function evalBar(env: THREE.Texture, H = 3.6, accent = "#ff8c32") {
  const g = new THREE.Group(); const W = 0.46;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.26), pbr(env, "#16131a", { m: 0.6, r: 0.18, cc: 1 })); g.add(body);
  const fillMat = pbr(env, "#f4eee0", { m: 0.1, r: 0.3, e: "#fff3d6", ei: 0.35 });
  const fillBox = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 1, 0.28), fillMat); g.add(fillBox);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(W * 1.25, 0.035, 0.3), beam(accent, 1)); g.add(mid);
  const N = 40; const tickGeo = new THREE.BoxGeometry(0.16, 0.02, 0.06); const tickMat = new THREE.MeshBasicMaterial({ color: col(accent), toneMapped: false, transparent: true });
  const ticks = new THREE.InstancedMesh(tickGeo, tickMat, N); ticks.frustumCulled = false; g.add(ticks);
  const M = new THREE.Matrix4(); const C = new THREE.Color();
  const set = (frac: number) => { const h = (H - 0.12) * Math.max(0.01, frac); fillBox.scale.y = h; fillBox.position.y = -H / 2 + 0.06 + h / 2; };
  const setTicks = (t: number, amp: number) => {
    for (let i = 0; i < N; i++) { const y = -H / 2 + 0.1 + ((H - 0.2) * i) / (N - 1); const w = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.55); M.makeScale(1 + w * amp * 1.2, 1, 1); M.setPosition(W / 2 + 0.1 + w * amp * 0.06, y, 0.1); ticks.setMatrixAt(i, M); C.set(accent).multiplyScalar(0.35 + 1.4 * w * amp + 0.4); ticks.setColorAt(i, C); }
    ticks.instanceMatrix.needsUpdate = true; if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true;
  };
  set(0.5); setTicks(0, 0);
  return { group: g, set, setTicks, H, W };
}

/** Sigmoid ribbon (curtain + core tube) with axes. Local coords: x in [-w/2, w/2] for material in [-range, range], y in [0,h]. */
export function curveRig(env: THREE.Texture, o: { w?: number; h?: number; range?: number; accent?: string; core?: string }) {
  const w = o.w ?? 4.2, h = o.h ?? 3.4, range = o.range ?? 10, accent = o.accent ?? "#ff8c32";
  const g = new THREE.Group();
  const X = (x: number) => (x / range) * (w / 2); const Y = (x: number) => sig(x) * h;
  const pt = (x: number) => new THREE.Vector3(X(x), Y(x), 0);
  const N = 120; const pts: THREE.Vector3[] = []; for (let i = 0; i <= N; i++) pts.push(pt(-range + (2 * range * i) / N));
  const path = new THREE.CatmullRomCurve3(pts);
  const radial = 10;
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, N * 2, 0.05, radial, false), pbr(env, accent, { m: 0.2, r: 0.25, e: accent, ei: 2.2 })); g.add(tube);
  const total = N * 2 * radial * 6;
  // curtain below the curve (additive, fading downward)
  const pos: number[] = [], colr: number[] = [], idx: number[] = []; const c0 = col(accent);
  for (let i = 0; i <= N; i++) { const p = pts[i]; pos.push(p.x, p.y, 0, p.x, 0, 0); const k = 0.5; colr.push(c0.r * k, c0.g * k, c0.b * k, c0.r * 0.02, c0.g * 0.02, c0.b * 0.02); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3)); cg.setIndex(idx);
  const curtain = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); g.add(curtain);
  // axes
  const axisMat = new THREE.MeshBasicMaterial({ color: col("#8a8296"), transparent: true, opacity: 0.55, toneMapped: false });
  const ax = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.025, 0.025), axisMat); ax.position.set(0, 0, 0); g.add(ax);
  const ay = new THREE.Mesh(new THREE.BoxGeometry(0.025, h + 0.3, 0.025), axisMat); ay.position.set(-w / 2 - 0.25, h / 2, 0); g.add(ay);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: col(accent), transparent: true, opacity: 0.35, toneMapped: false })); shelf.position.set(0, h, 0); g.add(shelf);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.012, 0.012), new THREE.MeshBasicMaterial({ color: col("#8a8296"), transparent: true, opacity: 0.3, toneMapped: false })); mid.position.set(0, h / 2, 0); g.add(mid);
  // bead
  const bead = new THREE.Group(); const bm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 20), pbr(env, "#fff4d8", { m: 0.1, r: 0.15, e: "#ffd9a0", ei: 2.5 })); bead.add(bm); const bh = halo("#ffb060", 1.5, 0.8); bead.add(bh); g.add(bead);
  const grow = (u: number) => { const k = Math.max(0, Math.min(1, u)); tube.geometry.setDrawRange(0, Math.floor(k * N * 2) * radial * 6); curtain.geometry.setDrawRange(0, Math.floor(k * N) * 6); tube.visible = k > 0.002; curtain.visible = k > 0.002; };
  const setBead = (x: number) => { const p = pt(x); bead.position.copy(p); };
  grow(1); setBead(0);
  void total; void mulberry32;
  return { group: g, pt, X, Y, grow, setBead, bead, tube, curtain, shelf, w, h, range };
}

/** Particle burst: set(origin, tau) with tau seconds since trigger (<0 hides). */
export function burst(count: number, seed: number, hex: string, size = 0.09, speed = 1.6) {
  const rnd = mulberry32(seed); const dirs: number[] = []; for (let i = 0; i < count; i++) { const a = rnd() * TAU, e = rnd() * 1.2 - 0.2; dirs.push(Math.cos(a) * Math.cos(e), Math.sin(e) + 0.4, Math.sin(a) * Math.cos(e), 0.4 + rnd()); }
  const pos = new Float32Array(count * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: glow(), color: col(hex), size, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false;
  const set = (o: THREE.Vector3, tau: number) => {
    m.opacity = tau < 0 ? 0 : Math.max(0, 1 - tau / 1.4); pts.visible = m.opacity > 0.003; if (!pts.visible) return;
    for (let i = 0; i < count; i++) { const k = i * 4; const s = speed * dirs[k + 3]; pos[i * 3] = o.x + dirs[k] * s * tau; pos[i * 3 + 1] = o.y + dirs[k + 1] * s * tau - 0.9 * tau * tau * 0.5; pos[i * 3 + 2] = o.z + dirs[k + 2] * s * tau; }
    geo.attributes.position.needsUpdate = true;
  };
  return { points: pts, set };
}
