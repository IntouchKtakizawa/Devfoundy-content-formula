// Chapter 3 "What a position is worth": material scale, rule tiles, NNUE lattice, centipawn bar, sigmoid ribbon.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../../components/core/math";
import { FONT_SANS, FONT_MONO, FONT_SERIF } from "../../../components/brand/tokens";
import { Fac, ck, num, ramp, sAt, stage } from "./film-l01-base";
import { BoardView, Kind, PAL, col, curveTube, halo, label, lonePiece, makeBoardMesh, orbitCam, plate, setOp, sqX, sqZ, startPos, wallStrip } from "./film-l01-chess";
import { GameTree, TreeView } from "./film-l01-tree";
import { NumLabels, popScale } from "./film-l01-ch1";
import { beam } from "./film-l01-ch0";

const G = col(PAL.gold).multiplyScalar(1.5), BR = "#b98a3e";
export const sig = (cp: number) => 1 / (1 + Math.exp(-0.0035 * cp));
const tagS = (g: THREE.Object3D, text: string, c: string, x: number, y: number, z: number, h = 0.6, sub?: string) => { const s = label(text, { color: c, worldH: h, sub }); s.position.set(x, y, z); g.add(s); return s; };

/** a small tree whose leaf holds one big evaluation number */
export const evalLeaf: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const tree = new GameTree([3, 3]); const pos = tree.layout({ mode: "planar", dx: 1.1, dy: 3 }); const view = new TreeView(tree, pos, { nodeR: 0.22, edgeR: 0.04 }); g.add(view.group);
  view.setAll((id, n) => { view.ncol[id].copy(n.leaf ? G : col("#e9c07a")); view.ecol[id].copy(col("#a97b3a")); }); view.refresh();
  const leaf = pos[tree.leaves[4]]; const big = label("+0.4", { color: PAL.cream, worldH: 1.8, weight: 900 }); big.position.set(leaf.x, leaf.y + 2.2, 0.5); g.add(big); const h = halo(PAL.gold, 7, 0.35, [leaf.x, leaf.y + 2.2, 0]); g.add(h);
  return { group: g, cam: ck(S.dur, [[0, [-4, 2.8, 17], [0, 3, 0], 32, 0.3], [1, [leaf.x + 0.5, 6, 9.5], [leaf.x, 5.8, 0], 30, 0.3]]), update: (t: number, abs: number) => { const k = easeOutBack(ramp(t, 0.8, 1.6), 1.4); popScale(big, k); h.material.opacity = 0.35 * k; tick(abs); } };
};

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
/** brass balance scale. phase a: pawn, knight, bishop; b: rook, queen added */
function scaleRig(ctx: Parameters<Fac>[0]) {
  const g = new THREE.Group(); const brass = new THREE.MeshStandardMaterial({ color: BR, metalness: 0.95, roughness: 0.25, envMap: ctx.env, envMapIntensity: 1.5 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 4.2, 16), brass); post.position.y = 1.9; g.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 32), brass); base.position.y = -0.1; g.add(base);
  const beamG = new THREE.Group(); beamG.position.y = 4.0; g.add(beamG); const bm = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.18, 0.28), brass); beamG.add(bm);
  const pans: THREE.Group[] = [-3.5, 3.5].map((x) => { const p = new THREE.Group(); p.position.x = x; const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.1, 0.16, 32), brass); dish.position.y = -2.4; p.add(dish); [-1, 1].forEach((s) => { const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), brass); ln.position.set(s * 0.9, -1.2, 0); ln.rotation.z = s * 0.35; p.add(ln); }); beamG.add(p); return p; });
  return { g, beamG, pans };
}
export const materialScale: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 }); const phase = String(S.o.phase ?? "a");
  const r = scaleRig(ctx); g.add(r.g);
  const items: { k: Kind; v: number }[] = phase === "a" ? [{ k: "p", v: 1 }, { k: "n", v: 3 }, { k: "b", v: 3 }] : [{ k: "p", v: 1 }, { k: "n", v: 3 }, { k: "b", v: 3 }, { k: "r", v: 5 }, { k: "q", v: 9 }];
  const ps = items.map((it, i) => { const m = lonePiece(it.k, "w", ctx.env); const x = -3.5 + (i % 3 - 1) * 0.85; m.position.set(x, -2.3 + 0.1 + Math.floor(i / 3) * 0, 0); m.scale.setScalar(0.9); r.pans[0].add(m); const lb = tagS(r.pans[0], String(it.v), PAL.gold, x + 3.5 - 3.5, 0, 0.8, 0.6); lb.position.set(x - -0, -2.3 + 1.7, 0.9); return { m, lb, i }; });
  const wgt = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 20), new THREE.MeshStandardMaterial({ color: "#777", metalness: 0.9, roughness: 0.3 })); wgt.position.set(0, -2.3 + 0.5, 0); r.pans[1].add(wgt);
  const tot = items.reduce((a, b) => a + b.v, 0); const t0 = phase === "a" ? sAt(S, 29, 2.8) : 0.3;
  return {
    group: g, cam: ck(S.dur, [[0, [-5, 3.2, 17], [0, 2.2, 0], 32, 0.3], [1, [4, 3.6, 14], [-1, 2.2, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      let acc = 0; ps.forEach((p) => { const k = ramp(t, t0 + p.i * (phase === "a" ? 0.8 : 0.5), t0 + p.i * (phase === "a" ? 0.8 : 0.5) + 0.5); p.m.position.y = -2.2 + (1 - k) * 4; p.m.visible = k > 0.01; popScale(p.lb, k); if (k > 0.9) acc += items[p.i].v; });
      const tilt = -Math.min(0.5, acc / 12 * 0.5) * 1; r.beamG.rotation.z = -tilt * -1 * 0 + tilt * 0.0 + (phase === "a" ? 0 : 0) + (-Math.min(0.35, (acc / tot) * 0.0)) + Math.sin(abs * 1.3) * 0.01; r.beamG.rotation.z = Math.min(0.5, acc * 0.05) * 1; r.pans.forEach((p) => (p.rotation.z = -r.beamG.rotation.z)); tick(abs);
    },
  };
};

/** four soft highlights on the board */
export const highlights: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env, light: "#c9b38a", dark: "#2c2013", rim: PAL.gold }); g.add(bv.group);
  const pad = (f: number, r: number, hex: string) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(sqX(f), 0.02, sqZ(r)); g.add(m); return m; };
  const groups = [{ sq: [[5, 1], [6, 1], [7, 1], [6, 0]], c: PAL.green, t: "king shield", at: [4.6, 0.3] }, { sq: [[2, 2], [5, 2], [3, 3], [4, 3]], c: PAL.ember, t: "active pieces", at: [-1, 3.4] }, { sq: [[0, 1], [1, 1], [2, 1], [3, 1]], c: PAL.ice, t: "pawn structure", at: [-4.6, 0.4] }, { sq: [[3, 0], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [3, 6], [3, 7]], c: PAL.gold, t: "open file", at: [-0.5, -4.4] }];
  const pads = groups.map((gr) => gr.sq.map(([f, r]) => pad(f, r, gr.c))); const labs = groups.map((gr) => { const s = label(gr.t, { color: gr.c, worldH: 0.5 }); s.position.set(sqX(gr.at[0] + 3.5), 1.2, sqZ(gr.at[1] + 3.5) ); g.add(s); return s; });
  const t0 = [sAt(S, 30, 1.4), sAt(S, 30, 2.4), sAt(S, 30, 3.2), sAt(S, 30, 3.9)];
  labs.forEach((s, i) => s.position.set([2.8, -1, -4.4, -0.2][i], 1.4, [1.2, -2.8, 1.2, -4.8][i]));
  return { group: g, cam: orbitCam([0, 0, 0], S.dur, { az0: -0.55, az1: 0.45, r0: 13, r1: 12, h0: 9, h1: 8, fov: 32 }), update: (t: number, abs: number) => { pads.forEach((ps, i) => ps.forEach((p, j) => { const k = ramp(t, t0[i] + j * 0.05, t0[i] + 0.7); (p.material as THREE.MeshBasicMaterial).opacity = 0.5 * k * (0.8 + 0.2 * Math.sin(abs * 3 + j)); })); labs.forEach((s, i) => popScale(s, ramp(t, t0[i], t0[i] + 0.5))); tick(abs); } };
};

const RULES = ["king safety  +0.40", "knight on the rim  -0.30", "doubled pawns  -0.25", "rook on open file  +0.35", "passed pawn  +0.50", "bishop pair  +0.30", "isolated pawn  -0.20", "centre control  +0.25"];
/** hand-written rule tiles scroll past; a lattice (NNUE) descends and replaces them */
export const rulesToNet: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "rules");
  const { g, tick } = stage(ctx, "study", { floorY: -0.5, spread: [40, 18, 30] });
  const tiles = RULES.map((r, i) => { const p = plate(4.2, 1.1, [840, 220], (c) => { c.fillStyle = "#f0e4c8"; c.beginPath(); c.roundRect(0, 0, 840, 220, 26); c.fill(); c.fillStyle = "#3a2c14"; c.font = `italic 600 56px ${FONT_SERIF}`; c.textAlign = "left"; c.fillText(r, 40, 110); c.strokeStyle = "#8a6a2a"; c.lineWidth = 6; c.beginPath(); c.arc(760, 110, 50, 0, 7); c.stroke(); c.beginPath(); c.moveTo(760, 110); c.lineTo(760 + 38 * Math.cos(i), 110 + 38 * Math.sin(i)); c.stroke(); }, { env: ctx.env, body: "#6b4f22" }); g.add(p.group); return p; });
  const L = [5, 7, 7, 5, 1]; const pts: THREE.Vector3[] = []; const layers: number[][] = []; L.forEach((n, li) => { const idxs: number[] = []; for (let i = 0; i < n; i++) { pts.push(new THREE.Vector3((li - 2) * 2.6, (i - (n - 1) / 2) * 0.9, 0)); idxs.push(pts.length - 1); } layers.push(idxs); });
  const lines: number[] = []; for (let l = 0; l < L.length - 1; l++) layers[l].forEach((a) => layers[l + 1].forEach((b) => lines.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z)));
  const net = new THREE.Group(); const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)); const lm = new THREE.LineBasicMaterial({ color: col(PAL.teal), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, toneMapped: false }); net.add(new THREE.LineSegments(lg, lm));
  const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: col(PAL.teal).multiplyScalar(1.6), toneMapped: false }), pts.length); const dm = new THREE.Object3D(); pts.forEach((p, i) => { dm.position.copy(p); dm.updateMatrix(); nodes.setMatrixAt(i, dm.matrix); }); net.add(nodes); net.position.y = 3.6; g.add(net);
  const nn = tagS(g, "NNUE", PAL.teal, 0, 7.4, 0, 1.2, "a small neural network"); const yr = tagS(g, "2020", PAL.gold, 7, 6.2, 0, 0.9, "Stockfish 12");
  const tN = sAt(S, 32, 1.0);
  return {
    group: g, cam: ck(S.dur, phase === "rules" ? [[0, [-3, 3.6, 15], [0, 3.4, 0], 32, 0.3], [1, [3, 3.6, 13], [0, 3.4, 0], 32, 0.3]] : [[0, [0, 3.8, 17], [0, 3.6, 0], 32, 0.3], [1, [2, 4, 14], [0, 3.6, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      tiles.forEach((p, i) => { const u = (t * 0.55 + i * 0.9) % 7.2; const y = 8.5 - u * 1.4; const k = phase === "rules" ? 1 : 1 - ramp(t, 0.1 + i * 0.1, 1.0 + i * 0.1); p.set(k * smooth(clamp(Math.min(u, 7.2 - u) / 0.6))); p.group.position.set(-6 + (i % 3) * 5 - 0.2, y - (phase === "rules" ? 0 : ramp(t, 0, 1.6) * 4), -1 - (i % 2)); p.group.rotation.z = Math.sin(i + t) * 0.05; });
      const k = phase === "rules" ? 0 : easeOutCubic(inv(0.2, 2.0, t)); net.visible = k > 0.01; net.position.y = 3.6 + (1 - k) * 8; lm.opacity = 0.5 * k * (0.7 + 0.3 * Math.sin(abs * 3)); nodes.scale.setScalar(Math.max(1e-3, k));
      popScale(nn, phase === "net" ? ramp(t, tN - sAt(S, 32, 0) + 0.2, tN - sAt(S, 32, 0) + 0.8) : 0); popScale(yr, phase === "net" ? ramp(t, 3.2, 3.8) : 0); tick(abs);
    },
  };
};

/** search tree stays, leaf numbers sharpen, strength gauge climbs */
export const gaugeShot: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const tree = new GameTree([3, 3, 3]); tree.seedLeaves(5, -9, 9); const pos = tree.layout({ mode: "planar", dx: 0.5, dy: 2.2, yBase: 0 }); pos.forEach((p) => { p.x -= 4.5; }); const view = new TreeView(tree, pos, { nodeR: 0.14, edgeR: 0.03 }); g.add(view.group);
  view.setAll((id, n) => { view.ncol[id].copy(n.leaf ? G : col("#d9b56f")); view.ecol[id].copy(col("#a97b3a")); }); view.refresh();
  const labs = new NumLabels(0.55); const ls = tree.leaves.map((id) => { const v = tree.nodes[id].value; const s = labs.make(v, PAL.cream); s.position.copy(pos[id]).add(new THREE.Vector3(0, 0.5, 0.2)); g.add(s); return s; });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(3, 0.16, 12, 64, Math.PI), new THREE.MeshBasicMaterial({ color: col("#5a4520"), toneMapped: false })); arc.position.set(5.5, 1.6, 0); g.add(arc);
  const fillM = new THREE.MeshBasicMaterial({ color: col(PAL.gold).multiplyScalar(1.5), toneMapped: false }); const fill = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 12, 64, Math.PI), fillM); fill.position.copy(arc.position); g.add(fill);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: col(PAL.cream), toneMapped: false })); const nPivot = new THREE.Group(); nPivot.position.copy(arc.position); needle.position.x = 1.3; nPivot.add(needle); g.add(nPivot);
  const gl = tagS(g, "strength", PAL.gold, 5.5, 0.4, 0, 0.55); const cap = tagS(g, "same search, better judgement", PAL.cream, -4.5, 7.2, 0, 0.5);
  const t0 = sAt(S, 33, 1.2);
  return { group: g, cam: ck(S.dur, [[0, [0, 3.4, 20], [0.5, 2.8, 0], 32, 0.3], [1, [0.5, 3.6, 17.5], [0.5, 3, 0], 32, 0.3]]), update: (t: number, abs: number) => { const k = easeOutCubic(inv(t0, t0 + 3.5, t)); nPivot.rotation.z = Math.PI - k * Math.PI * 0.92; ls.forEach((s, i) => popScale(s, 1 + 0.2 * Math.sin(Math.min(1, k * 3) * Math.PI) * 0 + (k > 0.1 ? 0.15 : 0))); fill.visible = k > 0.02; fill.scale.set(1, 1, 1); (fill.geometry as THREE.TorusGeometry); popScale(gl, 1); popScale(cap, ramp(t, 0.6, 1.2)); void num; tick(abs); } };
};

/** a pawn sliced into a hundred slivers feeds a centipawn bar */
export const pawnSlice: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const N = 40; const mat = new THREE.MeshPhysicalMaterial({ color: "#e6dcc4", roughness: 0.25, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1, metalness: 0.05 });
  const prof = (y: number) => (y < 0.06 ? 0.35 : y < 0.12 ? 0.3 : y < 0.35 ? 0.15 + (0.35 - y) * 0.6 : y < 0.45 ? 0.2 : y < 0.5 ? 0.13 : Math.sqrt(Math.max(0.001, 0.19 * 0.19 - (y - 0.66) * (y - 0.66))));
  const sl = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 20), mat, N); const dm = new THREE.Object3D();
  const barCells = 100; const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.5, 0.3), new THREE.MeshBasicMaterial({ toneMapped: false }), barCells); cells.frustumCulled = false; const cc = new THREE.Color();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.8, 0.6), new THREE.MeshPhysicalMaterial({ color: "#cfd8f5", transparent: true, opacity: 0.2, roughness: 0.1, clearcoat: 1, envMap: ctx.env, depthWrite: false })); shell.position.set(1.4, 0, 0); g.add(shell);
  sl.frustumCulled = false; g.add(sl, cells); const lab = tagS(g, "+100", PAL.cream, 1.4, 1.6, 0, 1.0, "one pawn = 100 centipawns"); const t0 = sAt(S, 34, 1.6);
  return {
    group: g, cam: ck(S.dur, [[0, [-1, 1.8, 10.5], [-1.5, 1.3, 0], 32, 0.3], [1, [2.5, 1.6, 13.5], [1, 0.8, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const sp = easeOutCubic(inv(0.6, t0, t)); const fl = easeOutCubic(inv(t0, t0 + 1.8, t));
      for (let i = 0; i < N; i++) { const y = (i / N) * 0.8; dm.position.set(-4.5 + fl * (1.4 - 0.1 * 0 + 4.5 - 4.5) * 0 - 4.5 * 0 + 0, 0, 0); const sepY = y + sp * (i - N / 2) * 0.03 * 3; const tx = -4.2 + (i / N) * 0 ; dm.position.set(tx + fl * ((i / N) * 10 - 4.2 + 4.2 - 4.2 + 0) * 0.0, sepY * (1 - fl) + fl * 0, 0); const r = prof(y) * 2.0; dm.position.set(-4.2 * (1 - fl) + (-3.7 + (i / N) * 10) * fl, (y * 2.0 + sp * (i - N / 2) * 0.09) * (1 - fl) + 0.0 * fl, 0); dm.scale.set(r * (1 - fl * 0.6), (0.8 / N) * 2.0 * (1 - sp * 0.5) * (1 - fl * 0.6) + 0.01, r * (1 - fl * 0.6)); dm.updateMatrix(); sl.setMatrixAt(i, dm.matrix); }
      sl.instanceMatrix.needsUpdate = true; sl.visible = fl < 0.99;
      for (let i = 0; i < barCells; i++) { dm.position.set(-3.5 + i * 0.1 + 0.05, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); cells.setMatrixAt(i, dm.matrix); const on = ramp(t, t0 + 0.8 + i * 0.012, t0 + 1.2 + i * 0.012); cc.set(on > 0.5 ? PAL.cream : "#2a2418").multiplyScalar(on > 0.5 ? 1.4 : 1); cells.setColorAt(i, cc); }
      cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true; popScale(lab, ramp(t, t0 + 1.8, t0 + 2.4)); tick(abs);
    },
  };
};

/** same pawn token on three different boards with three different glows */
export const pawnBoards: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const defs = [{ x: -9, glowK: 1.0, t: "equal game", sub: "a pawn can decide it", c: PAL.green }, { x: 0, glowK: 0.18, t: "already a queen ahead", sub: "changes almost nothing", c: PAL.red }, { x: 9, glowK: 0.55, t: "endgame", sub: "somewhere in between", c: PAL.gold }];
  const toks = defs.map((d, i) => { const b = new BoardView(i === 1 ? startPos().filter((p) => !(p.k === "q" && p.c === "b")) : i === 2 ? startPos().filter((p) => p.k === "k" || p.k === "p" || p.k === "r").slice(0, 14) : startPos(), { env: ctx.env, light: "#c9b38a", dark: "#2c2013", rim: PAL.gold }); b.group.scale.setScalar(0.8); b.group.position.set(d.x, 0, 0); g.add(b.group); const p = lonePiece("p", "w", ctx.env); p.scale.setScalar(1.6); p.position.set(d.x, 3.4, 0); g.add(p); const h = halo(d.c, 6, 0, [d.x, 3.8, 0]); g.add(h); const l = tagS(g, d.t, PAL.cream, d.x, 5.9, 0, 0.55, d.sub); return { p, h, l, d }; });
  const t0 = [sAt(S, 35, 2.6), sAt(S, 35, 3.8), sAt(S, 35, 5.0)];
  return { group: g, cam: ck(S.dur, [[0, [-4, 6.5, 22], [0, 2, 0], 32, 0.3], [1, [4, 7, 20], [0, 2, 0], 32, 0.3]]), update: (t: number, abs: number) => { toks.forEach((k, i) => { const e = easeOutBack(ramp(t, t0[i] - 0.6, t0[i]), 1.3); k.p.position.y = 3.4 + (1 - e) * 5 + Math.sin(abs * 2 + i) * 0.1; k.p.rotation.y = abs * 0.8; k.h.material.opacity = 0.75 * k.d.glowK * ramp(t, t0[i], t0[i] + 0.5); popScale(k.l, ramp(t, t0[i] - 0.2, t0[i] + 0.4)); }); tick(abs); } };
};

/** two balance scales: a pawn matters in an equal game, almost nothing when a queen up. phase l | r */
export const scales2: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "l"); const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const rs = [scaleRig(ctx), scaleRig(ctx)]; rs[0].g.position.x = -7; rs[1].g.position.x = 7; g.add(rs[0].g, rs[1].g);
  rs[0].pans[0].add(lonePiece("p", "w", ctx.env)); (rs[0].pans[0].children[rs[0].pans[0].children.length - 1] as THREE.Mesh).position.set(0, -2.3, 0);
  const q = lonePiece("q", "w", ctx.env); q.position.set(-0.5, -2.3, 0); rs[1].pans[0].add(q); const p2 = lonePiece("p", "w", ctx.env); p2.position.set(0.7, -2.3, 0); rs[1].pans[0].add(p2);
  rs[0].pans[1].add((() => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.7, 16), new THREE.MeshStandardMaterial({ color: "#888", metalness: 0.9, roughness: 0.3 })); w.position.set(0, -2.3 + 0.4, 0); return w; })());
  const T = [tagS(g, "equal game: one pawn tips it", PAL.green, -7, 8.2, 0, 0.55), tagS(g, "a queen ahead: barely moves", PAL.red, 7, 8.2, 0, 0.55)];
  const t0 = phase === "l" ? sAt(S, 36, 0.8) : 0.4;
  return {
    group: g, cam: ck(S.dur, phase === "l" ? [[0, [-9, 4, 17], [-7, 3.4, 0], 32, 0.3], [1, [-5, 4.4, 14], [-6, 3.4, 0], 32, 0.3]] : [[0, [5, 4, 17], [7, 3.4, 0], 32, 0.3], [1, [9, 4.4, 14], [7, 3.4, 0], 32, 0.3]]),
    update: (t: number, abs: number) => { const k = easeOutBack(ramp(t, t0, t0 + 1.2), 1.2); rs[0].beamG.rotation.z = 0.45 * k + (phase === "l" ? 0 : 0.45 * 0); rs[1].beamG.rotation.z = 0.04 * k; rs.forEach((r) => r.pans.forEach((p) => (p.rotation.z = -r.beamG.rotation.z))); popScale(T[0], ramp(t, t0 + 0.8, t0 + 1.4) * (phase === "l" ? 1 : 0.6)); popScale(T[1], ramp(t, phase === "l" ? 99 : t0 + 0.8, 99.5) + (phase === "r" ? ramp(t, t0 + 0.8, t0 + 1.4) : 0)); tick(abs); },
  };
};

/** two engines, same position, different numbers; no maker marks */
export const twoEngines: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "study", { floorY: -0.4 });
  const mk = (x: number, v: string, c: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5, 1.2), new THREE.MeshStandardMaterial({ color: "#0b0b12", metalness: 0.9, roughness: 0.18, envMap: ctx.env, envMapIntensity: 1.5 })); m.position.set(x, 2.5, 0); g.add(m); const card = plate(2.4, 1.3, [480, 260], (cx) => { cx.fillStyle = "#101018"; cx.beginPath(); cx.roundRect(0, 0, 480, 260, 28); cx.fill(); cx.fillStyle = c; cx.font = `900 150px ${FONT_SANS}`; cx.textAlign = "center"; cx.fillText(v, 240, 175); }, { env: ctx.env }); card.group.position.set(x, 3.2, 0.9); g.add(card.group); const q = label("?", { color: "#8a8fa8", worldH: 0.7 }); q.position.set(x, 1.1, 0.8); g.add(q); return card; };
  const a = mk(-5.5, "+0.8", PAL.gold), b = mk(5.5, "+0.3", PAL.ice);
  const bv = new BoardView(startPos().slice(0, 20), { env: ctx.env }); bv.group.scale.setScalar(0.55); g.add(bv.group);
  const cap = tagS(g, "same position", PAL.cream, 0, 5.6, 0, 0.6);
  return { group: g, cam: ck(S.dur, [[0, [0, 3.6, 22], [0, 2.4, 0], 32, 0.3], [1, [2, 3.8, 18], [0, 2.4, 0], 32, 0.3]]), update: (t: number, abs: number) => { a.set(ramp(t, 0.6, 1.2)); b.set(ramp(t, 2.0, 2.6)); popScale(cap, ramp(t, 0.2, 0.8)); tick(abs); } };
};

/** sigmoid stage: phase ruler | ribbon | formula | marker | dropA | dropB */
export const sigmoidStage: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "ribbon"); const { g, tick } = stage(ctx, "study", { floorY: -0.6, spread: [50, 18, 30] });
  const bd = makeBoardMesh({ env: ctx.env, light: "#c9b38a", dark: "#2c2013", rim: PAL.gold }); bd.group.scale.set(2.2, 1, 1.0); bd.group.position.set(0, -0.0, 0); g.add(bd.group);
  const X = (cp: number) => cp * 0.0085, Y = (p: number) => 0.2 + p * 5.2;
  const cps: number[] = []; for (let c = -1000; c <= 1000; c += 25) cps.push(c);
  const sigPts = cps.map((c) => new THREE.Vector3(X(c), Y(sig(c)), 0)); const linPts = cps.map((c) => new THREE.Vector3(X(c), Y(clamp(0.5 + c * 0.0007, 0, 1.0) * 1) , 0));
  const ribbon = wallStrip(sigPts, 1.6, PAL.ember, PAL.gold, 0.5); g.add(ribbon.mesh); const edge = curveTube(sigPts, PAL.gold, 0.05, 1); g.add(edge.mesh);
  const ruler = curveTube(linPts, PAL.cream, 0.05, 1); g.add(ruler.mesh);
  const mid = halo(PAL.gold, 1.6, 0.9, [0, Y(0.5), 0]); g.add(mid); const half = tagS(g, "0 = 1/2", PAL.cream, 0, Y(0.5) + 0.9, 0.4, 0.5); const top = tagS(g, "1", PAL.gold, -9.6, Y(1), 0.4, 0.5);
  const mk = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshBasicMaterial({ color: col(PAL.cream).multiplyScalar(1.5), toneMapped: false })); g.add(mk);
  const mt = tagS(g, "0.59", PAL.gold, 0, 0, 0.5, 0.7, "100 cp = 1 pawn"); const mt2 = tagS(g, "0.74", PAL.gold, 0, 0, 0.5, 0.7, "300 cp = 3 pawns");
  const wm = plate(4.6, 1.2, [920, 240], (c) => { c.fillStyle = "#13100a"; c.beginPath(); c.roundRect(0, 0, 920, 240, 30); c.fill(); c.fillStyle = PAL.ember; c.font = `900 96px ${FONT_SANS}`; c.textAlign = "left"; c.fillText("FoundyChess", 44, 120); c.fillStyle = "rgba(247,242,228,.6)"; c.font = `600 40px ${FONT_SANS}`; c.fillText("expected score from centipawns", 48, 190); }, { env: ctx.env }); wm.group.position.set(-5.2, 7.6, 0.5); g.add(wm.group);
  const fm = plate(8.6, 1.5, [1720, 300], (c) => { c.fillStyle = "#13100a"; c.beginPath(); c.roundRect(0, 0, 1720, 300, 34); c.fill(); c.fillStyle = PAL.cream; c.font = `600 92px ${FONT_MONO}`; c.textAlign = "center"; c.fillText("1 / (1 + e^(-0.0035 x cp))", 860, 140); c.fillStyle = "rgba(247,242,228,.55)"; c.font = `500 44px ${FONT_SANS}`; c.fillText("cp = centipawns, from White's side", 860, 230); }, { env: ctx.env }); fm.group.position.set(2.8, 7.4, 0.5); g.add(fm.group);
  const dropMk = (cp0: number, cp1: number, c: string, txt: string) => { const a = new THREE.Vector3(X(cp0), Y(sig(cp0)), 0.9), b = new THREE.Vector3(X(cp1), Y(sig(cp1)), 0.9); const br = curveTube([a, new THREE.Vector3(a.x + 0.5, a.y, a.z), new THREE.Vector3(a.x + 0.5, b.y, b.z), b], c, 0.06, 1); g.add(br.mesh); const l = tagS(g, txt, c, a.x + 1.9, (a.y + b.y) / 2, 0.9, 0.8, "expected score lost"); return { br, l }; };
  const dA = dropMk(0, -100, PAL.red, (sig(0) - sig(-100)).toFixed(3)), dB = dropMk(900, 800, PAL.green, (sig(900) - sig(800)).toFixed(3));
  const camBy: Record<string, ReturnType<typeof ck>> = { ruler: ck(S.dur, [[0, [-3, 4, 19], [0, 3, 0], 32, 0.3], [1, [3, 4.6, 17], [0, 3, 0], 32, 0.3]]), ribbon: ck(S.dur, [[0, [-9, 5, 17], [0, 3, 0], 32, 0.3], [1, [6, 6, 17], [0, 3, 0], 32, 0.3]]), formula: ck(S.dur, [[0, [3, 5.2, 19], [0, 4.4, 0], 32, 0.3], [1, [0, 5.6, 17], [0, 4.4, 0], 32, 0.3]]), marker: ck(S.dur, [[0, [0, 4.4, 18], [1.5, 3.6, 0], 32, 0.3], [1, [2.5, 4.6, 14.5], [1.8, 3.6, 0], 32, 0.3]]), dropA: ck(S.dur, [[0, [-1, 4, 16], [0, 3, 0], 32, 0.3], [1, [-0.5, 3.6, 11.5], [0.4, 2.6, 0], 32, 0.3]]), dropB: ck(S.dur, [[0, [5, 5, 16], [6, 5, 0], 32, 0.3], [1, [8.5, 6.2, 12.5], [7, 5.6, 0], 32, 0.3]]) };
  const ts = sAt(S, num(S.o.sent, 38), 0);
  return {
    group: g, cam: camBy[phase],
    update: (t: number, abs: number) => {
      const ph = phase; const toCurve = ph === "ruler" ? ramp(t, ts + 2.4, ts + 4.6) : 1;
      if (ph === "ruler") { ribbon.mesh.visible = false; edge.set(0); const pts = linPts.map((p, i) => p.clone().lerp(sigPts[i], toCurve)); const gm = ruler.mesh.geometry as THREE.TubeGeometry; gm.dispose(); ruler.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.05, 6, false); ruler.set(1); (ruler.mesh.material as THREE.MeshBasicMaterial).color.set(toCurve > 0.5 ? PAL.gold : PAL.cream); }
      else { ruler.mesh.visible = false; const k = ph === "ribbon" ? easeOutCubic(inv(0.3, 4.5, t)) : 1; ribbon.set(k); edge.set(k); }
      mid.material.opacity = ph === "ruler" ? 0 : 0.9 * ramp(t, ph === "ribbon" ? 2.0 : 0, ph === "ribbon" ? 2.5 : 0.1); popScale(half, ph === "ribbon" ? ramp(t, 2.4, 3.0) : 0); popScale(top, ph === "ribbon" ? ramp(t, 3.4, 4.0) : 0);
      wm.set(ph === "formula" ? ramp(t, 0.2, 0.8) : 0); fm.set(ph === "formula" ? ramp(t, 1.0, 1.7) : 0);
      const m1 = wAtMarker(S, 41, "one pawn", 0.2), m2 = wAtMarker(S, 41, "three pawns", 3.0);
      const cp = ph === "marker" ? (t < m2 ? 100 * smooth(inv(0, m1, t)) + 0 : 100 + 200 * smooth(inv(m2 - 0.8, m2, t))) : 0; mk.visible = ph === "marker"; mk.position.set(X(cp), Y(sig(cp)), 0.2);
      popScale(mt, ph === "marker" ? ramp(t, m1, m1 + 0.4) * (1 - ramp(t, m2 - 0.8, m2 - 0.4)) : 0); popScale(mt2, ph === "marker" ? ramp(t, m2, m2 + 0.4) : 0); mt.position.set(X(100) + 0.6, Y(sig(100)) - 1.2, 0.5); mt2.position.set(X(300) + 0.6, Y(sig(300)) - 1.2, 0.5);
      dA.br.set(ph === "dropA" ? ramp(t, 0.6, 1.8) : 0); popScale(dA.l, ph === "dropA" ? ramp(t, 1.6, 2.2) : 0); dB.br.set(ph === "dropB" ? ramp(t, 0.6, 1.8) : 0); popScale(dB.l, ph === "dropB" ? ramp(t, 1.6, 2.2) : 0);
      tick(abs);
    },
  };
};
function wAtMarker(S: Parameters<Fac>[1], sent: number, phrase: string, off: number) { try { return S.T.find(phrase, 0).s - S.start; } catch { return sAt(S, sent, off); } }
void FONT_SERIF; void orbitCam; void setOp; void beam; void mulberry32; void easeOutBack; void halo;
