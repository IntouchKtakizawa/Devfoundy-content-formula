// Chapter 1 "The tree of possibilities": legal-move arcs, mini boards, crystal trunk, Shannon page, depth plane, minimax values.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../../components/core/math";
import { FONT_SANS, FONT_SERIF, FONT_MONO } from "../../../components/brand/tokens";
import { Fac, V3, ck, num, ramp, sAt, stage, wAt } from "./film-l01-base";
import { BoardView, PAL, arcTube, col, glyphCloud, halo, label, orbitCam, plate, setOp, sqX, sqZ, startPos } from "./film-l01-chess";
import { GameTree, TreeView } from "./film-l01-tree";
import { checkerTexture } from "./film-l01-ch0";

export const GOLD = col(PAL.gold).multiplyScalar(1.5), ICE = col("#8fa8ff").multiplyScalar(1.3), TEAL = col(PAL.teal), EMB = col(PAL.ember).multiplyScalar(1.4);
export const DIM = col("#1b2a30");

/** value labels with shared materials (one canvas per distinct value) */
export class NumLabels {
  private cache = new Map<string, THREE.Sprite>();
  constructor(private h = 0.62, private colr = PAL.cream) {}
  make(v: number | string, colr?: string, h?: number) {
    const key = `${v}|${colr ?? this.colr}`; let proto = this.cache.get(key);
    if (!proto) { proto = label(typeof v === "number" && v > 0 ? `+${v}` : String(v), { color: colr ?? this.colr, worldH: 1, weight: 900 }); this.cache.set(key, proto); }
    const s = proto.clone(); const sc = (h ?? this.h); s.scale.set((proto.scale.x / proto.scale.y) * sc, sc, 1); s.userData.base = [s.scale.x, s.scale.y]; return s;
  }
}
export const popScale = (s: THREE.Sprite, k: number) => { if (!s.userData.base) s.userData.base = [s.scale.x, s.scale.y]; const b = s.userData.base as [number, number]; s.scale.set(b[0] * Math.max(1e-4, k), b[1] * Math.max(1e-4, k), 1); s.visible = k > 0.01; };

/** 20-move list of the starting position: pawn pushes and knight jumps for White */
const LEGAL: [number, number, number, number][] = [];
for (let f = 0; f < 8; f++) { LEGAL.push([f, 1, f, 2], [f, 1, f, 3]); }
LEGAL.push([1, 0, 0, 2], [1, 0, 2, 2], [6, 0, 5, 2], [6, 0, 7, 2]);

export const legalArcs: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env }); g.add(bv.group);
  const arcs = LEGAL.map((m, i) => {
    const a = new THREE.Vector3(sqX(m[0]), 0.1, sqZ(m[1])), b = new THREE.Vector3(sqX(m[2]), 0.1, sqZ(m[3]));
    const arc = arcTube(a, b, 1.1 + (m[3] === 3 ? 0.7 : 0), i % 2 ? PAL.ember : PAL.gold, 0.03, 0.85); g.add(arc.mesh);
    const h = halo(PAL.ember, 0.9, 0, [b.x, 0.12, b.z]); g.add(h); return { arc, h, i };
  });
  return {
    group: g, cam: orbitCam([0, 0.4, 0], S.dur, { az0: -0.7, az1: 0.55, r0: 16, r1: 14, h0: 9.5, h1: 7.5, fov: 32, lh: 0 }),
    update: (t: number, abs: number) => { arcs.forEach(({ arc, h, i }) => { const k = ramp(t, 0.25 + i * 0.1, 0.25 + i * 0.1 + 0.8); arc.set(k); h.material.opacity = 0.7 * ramp(t, 0.9 + i * 0.1, 1.2 + i * 0.1) * (0.7 + 0.3 * Math.sin(abs * 4 + i)); }); tick(abs); },
  };
};

/** radial tree [20,20] helpers */
function fanLayout(tree: GameTree, wide = 1.7) {
  const pos = new Array<THREE.Vector3>(tree.n); pos[0] = new THREE.Vector3(0, 0.3, 0);
  tree.levels[1].forEach((id, i) => { const a = -Math.PI / 2 + (i / 19 - 0.5) * Math.PI * wide; pos[id] = new THREE.Vector3(Math.cos(a) * 9, 2.5 + 0.35 * Math.sin(i * 1.7), Math.sin(a) * 9); });
  tree.levels[2].forEach((id) => { const p = tree.nodes[id].parent; const idx = tree.nodes[p].kids.indexOf(id); const a0 = Math.atan2(pos[p].z, pos[p].x); const dir = new THREE.Vector3(Math.cos(a0), 0, Math.sin(a0)); const tan = new THREE.Vector3(-Math.sin(a0), 0, Math.cos(a0)); const cx = idx % 5, cy = Math.floor(idx / 5); pos[id] = pos[p].clone().addScaledVector(dir, 4.6).addScaledVector(tan, (cx - 2) * 0.5).add(new THREE.Vector3(0, (cy - 1.5) * 0.5, 0)); });
  return pos;
}

/** Every legal move leads to a mini board, each spawns its own boards; two further layers bloom. */
export const miniBoards: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env }); bv.group.scale.setScalar(0.7); g.add(bv.group);
  const tree = new GameTree([20, 20]); const pos = fanLayout(tree); const view = new TreeView(tree, pos, { nodeR: 0.07, edgeR: 0.012 }); g.add(view.group);
  const tex = checkerTexture("#9aa6d2", "#1d2246");
  const N = tree.n - 1; const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, toneMapped: false }), N); mesh.frustumCulled = false; g.add(mesh);
  const dm = new THREE.Object3D();
  // third layer cloud
  const rnd = mulberry32(21); const M = 7000; const cp = new Float32Array(M * 3); const cb = new Float32Array(M * 3); const cd = new Float32Array(M);
  for (let i = 0; i < M; i++) { const leaf = tree.levels[2][Math.floor(rnd() * 400)]; const p = pos[leaf]; const dir = new THREE.Vector3(p.x, 0, p.z).normalize(); cb[i * 3] = p.x + dir.x * (1.5 + rnd() * 5) + (rnd() - 0.5) * 1.2; cb[i * 3 + 1] = p.y + (rnd() - 0.5) * 2.2; cb[i * 3 + 2] = p.z + dir.z * (1.5 + rnd() * 5) + (rnd() - 0.5) * 1.2; cd[i] = rnd(); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  const cm = new THREE.PointsMaterial({ color: col(PAL.teal), size: 0.06, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); const cloud = new THREE.Points(cg, cm); cloud.frustumCulled = false; g.add(cloud);
  tree.nodes.forEach((n) => { view.ncol[n.id].copy(n.level === 1 ? GOLD : TEAL); view.ecol[n.id].copy(col("#3da7a0")); view.ns[n.id] = 0.5; });
  return {
    group: g, cam: ck(S.dur, [[0, [0, 10, 13], [0, 0.8, -4], 34, 0.3], [1, [0, 17, 30], [0, 0, -10], 38, 0.3]]),
    update: (t: number, abs: number) => {
      tree.nodes.forEach((n) => { if (n.level === 0) return; const i = n.id; const k = n.level === 1 ? ramp(t, 0.2 + (i - 1) * 0.045, 0.2 + (i - 1) * 0.045 + 0.7) : ramp(t, 1.5 + (i - 21) * 0.0035, 1.5 + (i - 21) * 0.0035 + 0.8); view.grow[i] = k; });
      view.refresh();
      tree.nodes.forEach((n) => { if (n.level === 0) return; const i = n.id; const p = pos[i]; const gk = view.grow[i]; const s = (n.level === 1 ? 1.15 : 0.42) * easeOutBack(gk, 1.4); dm.position.copy(p); dm.rotation.set(-1.15, 0, 0); dm.lookAt(0, 6, 14); dm.scale.setScalar(Math.max(1e-4, s)); dm.updateMatrix(); mesh.setMatrixAt(i - 1, dm.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
      const k3 = inv(2.4, S.dur - 0.2, t); for (let i = 0; i < M; i++) { const e = clamp(k3 * 1.6 - cd[i] * 0.6); const s = e; cp[i * 3] = cb[i * 3] * s; cp[i * 3 + 1] = cb[i * 3 + 1] * s + (1 - s) * 2; cp[i * 3 + 2] = cb[i * 3 + 2] * s; }
      cg.attributes.position.needsUpdate = true; cm.opacity = 0.8 * smooth(k3); tick(abs);
    },
  };
};

/** crystal tree used by trunk/counter/canopy shots */
export function crystalTree(ctx: Parameters<Fac>[0], opts: { r1?: number; r2?: number; y1?: number; y2?: number } = {}) {
  const g = new THREE.Group(); const tree = new GameTree([20, 20]);
  const pos = new Array<THREE.Vector3>(tree.n); const y0 = 2.2, y1 = opts.y1 ?? 6.0, y2 = opts.y2 ?? 9.8;
  pos[0] = new THREE.Vector3(0, y0, 0);
  tree.levels[1].forEach((id, i) => { const a = (i / 20) * Math.PI * 2; pos[id] = new THREE.Vector3(Math.cos(a) * (opts.r1 ?? 2.6), y1, Math.sin(a) * (opts.r1 ?? 2.6)); });
  tree.levels[2].forEach((id) => { const p = tree.nodes[id].parent; const idx = tree.nodes[p].kids.indexOf(id); const a0 = Math.atan2(pos[p].z, pos[p].x); const a = a0 + ((idx / 19) - 0.5) * (Math.PI * 2 / 20) * 0.92; const r = (opts.r2 ?? 6.2) + (idx % 2) * 0.3; pos[id] = new THREE.Vector3(Math.cos(a) * r, y2 + (idx % 3) * 0.18, Math.sin(a) * r); });
  const view = new TreeView(tree, pos, { nodeR: 0.11, edgeR: 0.02 }); g.add(view.group);
  tree.nodes.forEach((n) => { view.ncol[n.id].copy(n.level === 2 ? TEAL.clone().multiplyScalar(1.4) : GOLD); view.ecol[n.id].copy(n.level === 1 ? col("#e9b878") : col("#35a199")); view.ns[n.id] = n.level === 2 ? 0.7 : 1.2; });
  const trunkMat = new THREE.MeshPhysicalMaterial({ color: "#9fe8e0", transparent: true, opacity: 0.4, roughness: 0.05, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.6, emissive: col("#2aa89c"), emissiveIntensity: 0.35, depthWrite: false });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, y0 + 0.1, 8, 1, true), trunkMat); trunk.position.y = (y0 + 0.1) / 2 - 0.05; g.add(trunk);
  const base = new BoardView(startPos(), { env: ctx.env }); base.group.scale.setScalar(0.55); base.group.position.y = 0; g.add(base.group);
  return { g, tree, pos, view, trunk, trunkMat };
}

/** phase "trunk": camera descends along the trunk while the tree grows. "count": 20 then 400 (anchored to sentence 11). "canopy": it only gets wider. */
export const treeGrow: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "trunk");
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.5, spread: [50, 26, 50] });
  const ct = crystalTree(ctx, phase === "canopy" ? { r1: 3.6, r2: 11, y1: 6.4, y2: 10.5 } : {}); g.add(ct.g);
  const { tree, view } = ct;
  const T1: [number, number] = [num(S.o.l1a, 0.4), num(S.o.l1b, 1.8)], T2: [number, number] = [num(S.o.l2a, 2.2), num(S.o.l2b, 4.2)];
  const rnd = mulberry32(8); const M = 6000; const cp = new Float32Array(M * 3); const cb = new Float32Array(M * 3); const cd = new Float32Array(M);
  for (let i = 0; i < M; i++) { const leaf = tree.levels[2][Math.floor(rnd() * 400)]; const p = ct.pos[leaf]; const dir = new THREE.Vector3(p.x, 0, p.z).normalize(); const d = 0.6 + rnd() * 4.5; cb[i * 3] = p.x + dir.x * d + (rnd() - 0.5) * 0.8; cb[i * 3 + 1] = p.y + (rnd() - 0.4) * 3.2 + d * 0.3; cb[i * 3 + 2] = p.z + dir.z * d + (rnd() - 0.5) * 0.8; cd[i] = rnd(); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  const cm = new THREE.PointsMaterial({ color: col(PAL.teal), size: 0.07, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); const cloud = new THREE.Points(cg, cm); cloud.frustumCulled = false; g.add(cloud);
  const cams: Record<string, ReturnType<typeof ck>> = {
    trunk: ck(S.dur, [[0, [0, 17, 23], [0, 7.5, 0], 34, 0.3], [0.55, [4, 8, 22], [0, 5.5, 0], 34, 1], [1, [-3, 3.6, 19], [0, 5.0, 0], 34, 0.3]]),
    count: orbitCam([0, 6, 0], S.dur, { az0: -0.9, az1: 0.25, r0: 25, r1: 23, h0: 5, h1: 8, fov: 34, lh: 1.0 }),
    canopy: ck(S.dur, [[0, [0.5, 3.5, 17.5], [0, 8.5, 0], 36, 0.3], [0.5, [0, 12, 27], [0, 7.5, 0], 38, 1], [1, [-4, 24, 38], [0, 6, 0], 40, 0.3]]),
  };
  return {
    group: g, cam: cams[phase] ?? cams.trunk,
    update: (t: number, abs: number) => {
      const full = phase === "canopy";
      tree.nodes.forEach((n) => { const i = n.id; if (n.level === 0) return; view.grow[i] = full ? 1 : n.level === 1 ? ramp(t, T1[0] + (i - 1) * ((T1[1] - T1[0]) / 24), T1[0] + (i - 1) * ((T1[1] - T1[0]) / 24) + 0.5) : ramp(t, T2[0] + (i - 21) * ((T2[1] - T2[0]) / 440), T2[0] + (i - 21) * ((T2[1] - T2[0]) / 440) + 0.5); });
      view.refresh(); ct.trunkMat.opacity = 0.4 * (phase === "trunk" ? ramp(t, 0, 0.8) : 1);
      const k3 = phase === "canopy" ? inv(0.6, S.dur - 0.3, t) : 0; for (let i = 0; i < M; i++) { const e = clamp(k3 * 1.6 - cd[i] * 0.6); cp[i * 3] = cb[i * 3] * e; cp[i * 3 + 1] = cb[i * 3 + 1] * e + (1 - e) * 10; cp[i * 3 + 2] = cb[i * 3 + 2] * e; }
      cg.attributes.position.needsUpdate = true; cloud.visible = k3 > 0.01; cm.opacity = 0.8 * smooth(k3);
      tick(abs);
    },
  };
};

/** Shannon 1950 page dissolving into the crystal tree */
export const shannonPage: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.5, spread: [50, 26, 50] });
  const ct = crystalTree(ctx); ct.g.position.set(0, 0, -6); g.add(ct.g);
  const paper = plate(4.6, 6.1, [920, 1220], (c) => {
    c.fillStyle = "#eadfc4"; c.fillRect(0, 0, 920, 1220); const gr = c.createLinearGradient(0, 0, 920, 1220); gr.addColorStop(0, "rgba(255,255,255,.25)"); gr.addColorStop(1, "rgba(120,90,40,.25)"); c.fillStyle = gr; c.fillRect(0, 0, 920, 1220);
    c.fillStyle = "#2a2318"; c.textAlign = "center"; c.font = `700 62px ${FONT_SERIF}`; c.fillText("PROGRAMMING A COMPUTER", 460, 190); c.fillText("FOR PLAYING CHESS", 460, 268);
    c.font = `italic 46px ${FONT_SERIF}`; c.fillText("By C. E. Shannon", 460, 350); c.font = `32px ${FONT_SERIF}`; c.fillStyle = "#5a4c33"; c.fillText("Philosophical Magazine, 1950", 460, 408);
    c.strokeStyle = "#5a4c33"; c.lineWidth = 3; c.beginPath(); c.moveTo(120, 450); c.lineTo(800, 450); c.stroke();
    c.fillStyle = "#8a7a5a"; for (let i = 0; i < 8; i++) c.fillRect(120, 500 + i * 36, 680 - (i % 3) * 90, 12);
    c.strokeStyle = "#2a2318"; c.lineWidth = 4; const tx = 460, ty = 820; const kids = [-220, 0, 220]; kids.forEach((dx) => { c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + dx, ty + 150); c.stroke(); [-70, 0, 70].forEach((d2) => { c.beginPath(); c.moveTo(tx + dx, ty + 150); c.lineTo(tx + dx + d2, ty + 270); c.stroke(); c.beginPath(); c.arc(tx + dx + d2, ty + 270, 9, 0, 7); c.fill(); }); c.beginPath(); c.arc(tx + dx, ty + 150, 11, 0, 7); c.fill(); }); c.beginPath(); c.arc(tx, ty, 14, 0, 7); c.fill();
    c.fillStyle = "#b8741a"; c.font = `900 150px ${FONT_SANS}`; c.textAlign = "right"; c.fillText("1950", 860, 1150);
  }, { env: ctx.env, body: "#d8c9a4" });
  paper.group.position.set(-2.6, 5, 4); paper.group.rotation.y = 0.28; g.add(paper.group);
  const t50 = wAt(S, "nineteen fifty", 0, 13, 2.6);
  const sparkle = halo(PAL.gold, 6, 0, [-3.6, 5, 5]); g.add(sparkle);
  return {
    group: g, cam: orbitCam([0, 6, 0], S.dur, { az0: -0.1, az1: 0.45, r0: 26, r1: 24, h0: 5, h1: 6, fov: 34, lh: 2.0 }),
    update: (t: number, abs: number) => {
      const e = easeOutCubic(inv(0.2, 1.3, t)); const out = ramp(t, S.dur - 2.0, S.dur - 0.6);
      paper.set(Math.min(1, e * 1.4) * (1 - out)); paper.group.position.set(-4.4 + out * 2.5, 3.6 + e * 1.4 + out * 1.6, 3 + out * -3); paper.group.rotation.y = 0.28 - out * 0.5;
      sparkle.material.opacity = 0.55 * ramp(t, t50 - 0.1, t50 + 0.5) * (1 - out);
      ct.view.setAll((id, n) => { ct.view.grow[id] = n.level === 0 ? 1 : ramp(t, S.dur - 3.6 + (id % 60) * 0.025, S.dur - 2.4 + (id % 60) * 0.025); }); ct.view.refresh();
      ct.trunkMat.opacity = 0.4; tick(abs);
    },
  };
};

// ---------------------------------------------------------------------- planar minimax trees
function minimaxTree(seed = 4) {
  const tree = new GameTree([3, 3, 3]); const vals = [3, 8, -2, 5, -6, 1, 7, 0, 4, -3, 6, 2, -5, 9, 1, 4, -1, 8, 2, 7, -4, 3, 5, -7, 6, 0, 2];
  void seed; tree.leaves.forEach((id, i) => (tree.nodes[id].value = vals[i])); const mm = tree.solve();
  return { tree, mm };
}
const isMax = (l: number) => l % 2 === 0;

/** minimax: phases "leaves" (scored leaves), "max" (your turn picks best), "min" (opponent picks worst), "root" (root picks + word) */
export const minimax: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "max");
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.3, spread: [50, 22, 30] });
  const { tree, mm } = minimaxTree(); const pos = tree.layout({ mode: "planar", dx: 0.62, dy: 2.5, yBase: 0 });
  const view = new TreeView(tree, pos, { nodeR: 0.17, edgeR: 0.03 }); g.add(view.group);
  const labs = new NumLabels(0.8); const ls: THREE.Sprite[] = [];
  tree.nodes.forEach((n) => { const v = mm[n.id]; const s = labs.make(v, n.leaf ? PAL.cream : isMax(n.level) ? PAL.gold : "#9fb4ff"); s.position.copy(pos[n.id]).add(new THREE.Vector3(0, 0.5, 0.2)); g.add(s); ls.push(s); });
  const stageOf = { leaves: 0, max: 1, min: 2, root: 3 }[phase] ?? 1;
  // chosen children
  const chosen = new Map<number, number>(); tree.nodes.forEach((n) => { if (!n.leaf) { const best = n.kids.reduce((a, b) => (isMax(n.level) ? (mm[b] > mm[a] ? b : a) : mm[b] < mm[a] ? b : a)); chosen.set(n.id, best); } });
  const path: number[] = []; for (let c = 0; ; ) { path.push(c); const k = chosen.get(c); if (k === undefined) break; c = k; }
  const lvlTags = [{ l: 0, t: "YOUR TURN", c: PAL.gold }, { l: 1, t: "OPPONENT", c: "#9fb4ff" }, { l: 2, t: "YOUR TURN", c: PAL.gold }, { l: 3, t: "SCORES", c: PAL.cream }].map((o) => { const s = label(o.t, { color: o.c, worldH: 0.5, weight: 800 }); s.position.set(-9.6, o.l * 2.5, 0); g.add(s); return s; });
  const word = glyphCloud("minimax", 1800, 11, PAL.gold, { seed: 9, scatter: 5, size: 0.1 }); word.points.position.set(0, 9.2, 1); g.add(word.points);
  const tL = (lv: number) => (stageOf === 1 && lv === 2) || (stageOf === 2 && lv === 1) || (stageOf === 3 && lv === 0);
  const t0 = sAt(S, num(S.o.sent, 15), 0.9);
  const cam = ck(S.dur, [[0, [-1.5, 3.2, 27], [0, 2.2, 0], 32, 0.3], [1, [1.5, 3.6, 24.5], [0, 2.4, 0], 32, 0.3]]);
  return {
    group: g, cam,
    update: (t: number, abs: number) => {
      const lvNow = [99, 2, 1, 0][stageOf]; const dimS = new Array<boolean>(tree.n).fill(false);
      const tn = (L: number, id: number) => t0 + tree.levels[L].indexOf(id) * (stageOf === 3 ? 0 : 0.28);
      const kOf = (id: number) => { const n = tree.nodes[id]; if (n.leaf || n.level > lvNow) return 1; if (n.level === lvNow) return ramp(t, tn(n.level, id), tn(n.level, id) + 0.5); return 0; };
      view.setAll((id, n) => {
        const L = n.level; const par = n.parent >= 0 ? tree.nodes[n.parent] : null; const k = kOf(id);
        const kp = par ? kOf(par.id) : 0; const picked = par ? chosen.get(par.id) === id : false;
        dimS[id] = (par ? dimS[par.id] : false) || (!!par && kp > 0.5 && !picked);
        const hi = !!par && kp > 0.5 && picked && !dimS[id];
        const inPath = stageOf === 3 && path.includes(id) && ramp(t, S.dur - 2.2, S.dur - 1.0) > 0.5;
        const base = n.leaf ? col("#7fe3d8") : isMax(L) ? col(PAL.gold) : col("#8fa8ff");
        const dm = dimS[id];
        view.ncol[id].copy(dm ? col("#243038") : hi || inPath ? GOLD : base).multiplyScalar(dm ? 1 : 1.2 + 0.3 * k * (1 - k) * 4);
        view.ecol[id].copy(dm ? col("#18242a") : hi || inPath ? GOLD : par && isMax(par.level) ? col("#c79a58") : col("#5a74c8"));
        view.ns[id] = dm ? 0.55 : hi || inPath ? 1.5 : 1; view.es[id] = dm ? 0.5 : hi || inPath ? 2.2 : 1;
        popScale(ls[id], n.leaf ? (dm ? 0.7 : 1) : easeOutBack(k, 1.6) * (dm ? 0.7 : 1));
      });
      view.refresh();
      lvlTags.forEach((s, i) => setOp(s, 0.55 + (tL(i) ? 0.45 : 0) * (0.6 + 0.4 * Math.sin(abs * 4))));
      const wk = phase === "root" ? inv(S.dur - 3.0, S.dur - 0.6, t) : 0; word.update(wk, ramp(t, S.dur - 0.4, S.dur), abs); word.points.visible = wk > 0.01;
      tick(abs);
    },
  };
};

/** fixed depth: a plane slices the crystal forest, leaf tips under it light up with numbers */
export const depthPlane: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.5, spread: [50, 26, 50] });
  const tree = new GameTree([4, 4, 4, 4]); const pos = tree.layout({ mode: "radial", dy: 2.6, r0: 2.2, dr: 3.0, spread: Math.PI * 2, center: 0 });
  const view = new TreeView(tree, pos, { nodeR: 0.12, edgeR: 0.02 }); g.add(view.group);
  const yPlane = 3 * 2.6 + 1.0; const plane = new THREE.Mesh(new THREE.CircleGeometry(15, 64), new THREE.MeshBasicMaterial({ color: col(PAL.gold), transparent: true, opacity: 0.05, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); plane.rotation.x = -Math.PI / 2; plane.position.y = yPlane; g.add(plane);
  const ring = new THREE.Mesh(new THREE.RingGeometry(14.8, 15, 96), new THREE.MeshBasicMaterial({ color: col(PAL.gold), transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = yPlane; g.add(ring);
  const rnd = mulberry32(31); const labs = new NumLabels(0.7); const sp = new Map<number, THREE.Sprite>(); const lv3 = tree.levels[3];
  lv3.forEach((id) => { const v = Math.round((rnd() - 0.5) * 14); const s = labs.make(v, v >= 0 ? PAL.gold : "#9fb4ff"); s.position.copy(pos[id]).add(new THREE.Vector3(0, 0.55, 0)); g.add(s); sp.set(id, s); });
  const tPlane = sAt(S, 14, 2.8);
  return {
    group: g, cam: orbitCam([0, 6, 0], S.dur, { az0: 0.2, az1: 1.4, r0: 30, r1: 26, h0: 9, h1: 14, fov: 34, lh: 3 }),
    update: (t: number, abs: number) => {
      const pk = ramp(t, tPlane, tPlane + 0.9); plane.position.y = yPlane + (1 - pk) * 9; (plane.material as THREE.MeshBasicMaterial).opacity = 0.05 * pk; ring.position.y = plane.position.y; (ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * pk;
      view.setAll((id, n) => {
        view.grow[id] = n.level === 0 ? 1 : ramp(t, 0.1 + n.level * 0.5 + (id % 17) * 0.02, 0.8 + n.level * 0.5 + (id % 17) * 0.02);
        const beyond = n.level === 4; view.ncol[id].copy(beyond ? col("#16343a") : n.level === 3 ? GOLD : TEAL.clone().multiplyScalar(1.2)); view.ecol[id].copy(beyond ? col("#12282e") : col("#35a199"));
        view.ns[id] = beyond ? 0.5 : n.level === 3 ? 1.5 : 0.9; view.es[id] = beyond ? 0.4 : 1;
        if (n.level === 3) { const ang = Math.atan2(pos[id].z, pos[id].x); const k = ramp(t, tPlane + 0.5 + ((ang + Math.PI) / (Math.PI * 2)) * 2.4, tPlane + 0.9 + ((ang + Math.PI) / (Math.PI * 2)) * 2.4); popScale(sp.get(id)!, easeOutBack(k, 1.5)); view.ns[id] = 1 + 0.7 * k; }
      });
      view.refresh(); tick(abs);
    },
  };
};

/** one more layer of depth drops in and the leaf count explodes; the camera shakes */
export const explosion: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "crystal", { floorY: -0.5, spread: [50, 26, 50] });
  const tree = new GameTree([5, 5, 5, 5]); const pos = tree.layout({ mode: "radial", dy: 2.2, r0: 2, dr: 3.0, spread: Math.PI * 2, center: 0 });
  const view = new TreeView(tree, pos, { nodeR: 0.09, edgeR: 0.014 }); g.add(view.group);
  const rnd = mulberry32(77); const M = 9000; const cp = new Float32Array(M * 3); const cb = new Float32Array(M * 3); const cd = new Float32Array(M);
  for (let i = 0; i < M; i++) { const leaf = tree.levels[4][Math.floor(rnd() * tree.levels[4].length)]; const p = pos[leaf]; const dir = new THREE.Vector3(p.x, 0, p.z).normalize(); const d = 0.4 + rnd() * 3.2; cb[i * 3] = p.x + dir.x * d + (rnd() - 0.5); cb[i * 3 + 1] = p.y + (rnd() - 0.2) * 2.6; cb[i * 3 + 2] = p.z + dir.z * d + (rnd() - 0.5); cd[i] = rnd(); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.BufferAttribute(cp, 3)); const cm = new THREE.PointsMaterial({ color: col(PAL.gold), size: 0.07, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }); const cloud = new THREE.Points(cg, cm); cloud.frustumCulled = false; g.add(cloud);
  const tDrop = sAt(S, 18, 3.3); const rn = mulberry32(5);
  const keys: ReturnType<typeof ck> = []; const N = 36;
  for (let i = 0; i <= N; i++) { const u = i / N; const tk = u * S.dur; const amp = tk > tDrop ? 0.5 * Math.exp(-(tk - tDrop) * 0.45) : 0; const base: V3 = [Math.sin(u * 1.4 - 0.5) * 30, 9 + u * 4, Math.cos(u * 1.4 - 0.5) * 30]; keys.push({ t: tk, p: [base[0] + (rn() - 0.5) * amp * 2, base[1] + (rn() - 0.5) * amp * 2, base[2] + (rn() - 0.5) * amp * 2], l: [0, 6, 0], fov: 34, v: 1 }); }
  return {
    group: g, cam: keys,
    update: (t: number, abs: number) => {
      view.setAll((id, n) => {
        const dropK = n.level === 4 ? ramp(t, tDrop + (id % 30) * 0.03, tDrop + 0.6 + (id % 30) * 0.03) : 1; view.grow[id] = n.level === 0 ? 1 : n.level === 4 ? dropK : ramp(t, 0.1 + n.level * 0.4, 0.9 + n.level * 0.4);
        view.ncol[id].copy(n.level === 4 ? col(PAL.ember).multiplyScalar(1.6) : n.level === 3 ? GOLD : TEAL.clone().multiplyScalar(1.2)); view.ecol[id].copy(n.level === 4 ? col("#d77a2a") : col("#35a199")); view.ns[id] = n.level === 4 ? 0.8 : 1;
      });
      view.refresh(); const k = inv(tDrop + 0.4, tDrop + 2.8, t); for (let i = 0; i < M; i++) { const e = clamp(k * 1.7 - cd[i] * 0.7); cp[i * 3] = cb[i * 3] * e; cp[i * 3 + 1] = cb[i * 3 + 1] * e + (1 - e) * 6; cp[i * 3 + 2] = cb[i * 3 + 2] * e; }
      cg.attributes.position.needsUpdate = true; cloud.visible = k > 0.01; cm.opacity = 0.85 * smooth(k); tick(abs);
    },
  };
};
void FONT_MONO; void plate;
