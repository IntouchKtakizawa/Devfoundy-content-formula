// Chapter 2 "Cutting the tree": dense forest, real alpha-beta demo, dust, ordering, depth, heuristics, Stockfish badge.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../../components/core/math";
import { FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { Fac, V3, ck, num, ramp, sAt, stage } from "./film-l01-base";
import { PAL, col, halo, label, orbitCam, plate, setOp, bar } from "./film-l01-chess";
import { GameTree, TreeView, alphaBeta } from "./film-l01-tree";
import { NumLabels, popScale } from "./film-l01-ch1";

const PERI = col("#8e92ff").multiplyScalar(1.3), PALE = col("#4b5280"), RED = col(PAL.red).multiplyScalar(1.5), GOLDH = col(PAL.gold).multiplyScalar(1.6), EDGE = col("#5560e0");

function ringAt(p: THREE.Vector3, r: number, hex: string) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.78, r, 28), new THREE.MeshBasicMaterial({ color: col(hex), transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); m.position.copy(p); return m;
}

/** dense forest seen from above with a gold cursor on one branch */
export const forestTop: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.5, spread: [60, 30, 60] });
  const tree = new GameTree([5, 5, 5, 5]); const pos = tree.layout({ mode: "radial", dy: 2.2, r0: 2, dr: 3.0, spread: Math.PI * 2, center: 0 });
  const view = new TreeView(tree, pos, { nodeR: 0.1, edgeR: 0.016 }); g.add(view.group);
  tree.nodes.forEach((n) => { view.ncol[n.id].copy(n.level === 4 ? PERI : col("#aab0ff")); view.ecol[n.id].copy(EDGE); view.ns[n.id] = n.level === 4 ? 0.8 : 1; });
  const path = [0, 3, 3 * 5 + 6, 3 * 25 + 40]; const pid: number[] = [0]; for (let i = 0; i < 4; i++) { const c = tree.nodes[pid[i]].kids[(i * 2 + 1) % 5]; pid.push(c); } void path;
  const cur = new THREE.Group(); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.1, 14), new THREE.MeshBasicMaterial({ color: col(PAL.gold), toneMapped: false })); cone.rotation.x = Math.PI; cone.position.y = 1.1; cur.add(cone); cur.add(halo(PAL.gold, 3, 0.6, [0, 0.4, 0]));
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 32), new THREE.MeshBasicMaterial({ color: col(PAL.gold), side: THREE.DoubleSide, toneMapped: false })); rg.rotation.x = -Math.PI / 2; cur.add(rg); g.add(cur);
  return {
    group: g, cam: ck(S.dur, [[0, [0, 11, 26], [0, 6, 0], 34, 0.3], [0.6, [0, 24, 20], [0, 5, 0], 36, 1], [1, [0, 36, 9], [0, 4, 0], 38, 0.3]]),
    update: (t: number, abs: number) => {
      view.setAll((id) => { view.grow[id] = 1; }); view.refresh();
      const u = clamp(t / S.dur) * 3; const i0 = Math.min(3, Math.floor(u)); const f = smooth(u - i0); const a = pos[pid[i0 + 1]], b = pos[pid[Math.min(4, i0 + 2)]]; cur.position.copy(a).lerp(b, f); cur.position.y += 0.2 + 0.15 * Math.sin(abs * 4);
      tick(abs);
    },
  };
};

const AB_VALS = [5, 6, 7, -9, 3, 8];
/** phase: safe | red | stop | dust  (real alpha-beta on a 2x3 tree: the second branch is cut after its first reply) */
export const alphaDemo: Fac = (ctx, S) => {
  const phase = ["safe", "red", "stop", "dust"].indexOf(String(S.o.phase ?? "safe"));
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [40, 18, 30] });
  const tree = new GameTree([2, 3]); tree.leaves.forEach((id, i) => (tree.nodes[id].value = AB_VALS[i])); const ab = alphaBeta(tree);
  const pos = tree.layout({ mode: "planar", dx: 1.5, dy: 3.0, yBase: 0 }); const view = new TreeView(tree, pos, { nodeR: 0.26, edgeR: 0.05 }); g.add(view.group);
  const labs = new NumLabels(0.9); const lbl = new Map<number, THREE.Sprite>();
  tree.leaves.forEach((id) => { const v = tree.nodes[id].value; const s = labs.make(v, v < 0 ? PAL.red : PAL.cream, v < 0 ? 1.5 : 0.9); s.position.copy(pos[id]).add(new THREE.Vector3(0, 0.75, 0.2)); g.add(s); lbl.set(id, s); });
  const sA = labs.make(5, PAL.gold, 1.1); sA.position.copy(pos[1]).add(new THREE.Vector3(0.7, 0.4, 0.2)); g.add(sA); const sB = labs.make("≤ -9", PAL.red, 1.0); sB.position.copy(pos[2]).add(new THREE.Vector3(0.9, 0.4, 0.2)); g.add(sB);
  const safe = label("SAFE: 5", { color: PAL.gold, worldH: 0.55 }); safe.position.set(pos[1].x - 1.6, pos[1].y + 0.2, 0.3); g.add(safe);
  const stopL = label("STOP. Already have 5.", { color: PAL.red, worldH: 0.55 }); stopL.position.set(pos[2].x + 1.0, pos[2].y - 1.1, 0.3); g.add(stopL);
  const rings = ab.pruned.size ? [...ab.pruned].filter((id) => tree.nodes[id].leaf).map((id) => { const r = ringAt(pos[id], 0.3, "#8a90c8"); g.add(r); return { id, r }; }) : [];
  const M = 520; const rnd = mulberry32(12); const base = new Float32Array(M * 3); const cp = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) { const id = [...ab.pruned][Math.floor(rnd() * ab.pruned.size)]; const a = pos[id], b = pos[tree.nodes[id].parent]; const u = rnd(); base[i * 3] = b.x + (a.x - b.x) * u + (rnd() - 0.5) * 0.3; base[i * 3 + 1] = b.y + (a.y - b.y) * u + (rnd() - 0.5) * 0.3; base[i * 3 + 2] = (rnd() - 0.5) * 0.4; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(cp, 3)); const dmat = new THREE.PointsMaterial({ color: col("#b8c0ff"), size: 0.09, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }); const dust = new THREE.Points(dg, dmat); dust.frustumCulled = false; g.add(dust);
  const flash = halo(PAL.red, 5, 0, [pos[6].x, pos[6].y, 0.2]); g.add(flash);
  const cams = [ck(S.dur, [[0, [-1.5, 2.6, 19], [0, 2.4, 0], 32, 0.3], [1, [-0.5, 2.8, 16.6], [-1.0, 2.5, 0], 32, 0.3]]), ck(S.dur, [[0, [-0.5, 2.8, 16.6], [-1, 2.5, 0], 32, 0.3], [1, [1.8, 3.0, 15.2], [0.8, 2.6, 0], 32, 0.3]]), ck(S.dur, [[0, [1.8, 3.0, 15.2], [0.8, 2.6, 0], 32, 0.3], [0.5, [3.0, 2.8, 16.2], [1.2, 2.6, 0], 32, 1], [1, [0, 3.2, 19], [0, 2.4, 0], 32, 0.3]]), ck(S.dur, [[0, [0, 3.2, 19], [0, 2.4, 0], 32, 0.3], [1, [0, 3.0, 17.5], [0, 2.4, 0], 32, 0.3]])];
  return {
    group: g, cam: cams[phase],
    update: (t: number, abs: number) => {
      const full = (k: number) => (phase > k ? 1 : 0);
      view.setAll((id, n) => {
        let k = 0; const A = [1, 3, 4, 5], B1 = [2, 6];
        if (id === 0) k = 1;
        else if (A.includes(id)) k = phase === 0 ? ramp(t, 0.2 + (id === 1 ? 0 : 0.6 + (id - 3) * 0.6), 0.8 + (id === 1 ? 0 : 0.6 + (id - 3) * 0.6)) : 1;
        else if (id === 2) k = phase === 1 ? ramp(t, 0.2, 0.9) : full(0);
        else if (id === 6) k = phase === 1 ? ramp(t, 1.3, 2.0) : full(0);
        else k = phase === 2 ? 0 : 0; void B1; void n;
        view.grow[id] = k; const bad = id === 2 || id === 6; const isRed = bad && (phase >= 1);
        view.ncol[id].copy(isRed ? RED : n.leaf ? col("#7fe3d8").multiplyScalar(1.3) : id === 1 || id === 0 ? GOLDH : PERI); view.ecol[id].copy(isRed ? col("#c0283a") : EDGE); view.ns[id] = id === 6 && phase >= 1 ? 1.5 : 1;
      });
      view.refresh();
      lbl.forEach((s, id) => { const k = view.grow[id]; popScale(s, easeOutBack(clamp((k - 0.6) / 0.4), 1.6)); });
      popScale(sA, easeOutBack(phase === 0 ? ramp(t, 2.9, 3.3) : 1, 1.6)); popScale(safe as THREE.Sprite, phase === 0 ? ramp(t, 3.0, 3.5) : phase === 1 ? 1 : 0.7); safe.visible = true;
      popScale(sB, phase >= 1 ? easeOutBack(ramp(t, phase === 1 ? 2.1 : 0, phase === 1 ? 2.6 : 0.01), 1.6) : 0);
      flash.material.opacity = phase === 1 ? 0.7 * Math.exp(-Math.max(0, t - 2.0) * 2.5) * (t > 1.9 ? 1 : 0) : 0;
      popScale(stopL, phase === 2 ? easeOutBack(ramp(t, 1.8, 2.4), 1.5) : 0);
      rings.forEach(({ r }) => { const k = phase === 2 ? ramp(t, 0.9, 1.6) : phase === 3 ? 1 - ramp(t, 0.2, 1.4) : 0; (r.material as THREE.MeshBasicMaterial).opacity = 0.8 * k; r.visible = k > 0.01; r.scale.setScalar(1 + (phase === 3 ? ramp(t, 0.2, 1.4) * 0.8 : 0)); });
      const dk = phase === 3 ? inv(0.2, 3.5, t) : 0; for (let i = 0; i < M; i++) { cp[i * 3] = base[i * 3] + Math.sin(i * 1.7 + abs) * 0.4 * dk + (base[i * 3] - 1.5) * 0.15 * dk; cp[i * 3 + 1] = base[i * 3 + 1] + dk * (1.2 + (i % 9) * 0.35); cp[i * 3 + 2] = base[i * 3 + 2] + Math.cos(i * 2.3) * dk * 0.8; }
      dg.attributes.position.needsUpdate = true; dust.visible = phase >= 2; dmat.opacity = phase === 2 ? 0.9 * ramp(t, 0.9, 1.6) : 0.9 * (1 - ramp(t, 1.8, S.dur));
      tick(abs);
    },
  };
};

/** pick a seed where good ordering visibly cuts more */
function pickTree(branching: number[], from: number, to: number) {
  let best: { tree: GameTree; seed: number; gain: number } | null = null;
  for (let seed = from; seed <= to; seed++) { const tree = new GameTree(branching); tree.seedLeaves(seed, -9, 9); const v = tree.solve(); const a = alphaBeta(tree); const b = alphaBeta(tree, tree.sortedKids(v)); const gain = a.order.length - b.order.length; if (!best || gain > best.gain) best = { tree, seed, gain }; }
  return best!.tree;
}
function pvPath(tree: GameTree, ab: ReturnType<typeof alphaBeta>, kidsOf?: number[][]) {
  const out = [0]; let c = 0; while (!tree.nodes[c].leaf) { const ks = kidsOf?.[c] ?? tree.nodes[c].kids; const k = ks.find((x) => !ab.pruned.has(x) && ab.val[x] === ab.val[c]); if (k === undefined) break; out.push(k); c = k; } return out;
}
const tag = (g: THREE.Object3D, text: string, c: string, x: number, y: number, h = 0.7, sub?: string) => { const s = label(text, { color: c, worldH: h, sub }); s.position.set(x, y, 0.3); g.add(s); return s; };

/** Two trees, identical gold chosen path: full minimax vs alpha-beta (real counts) */
export const twoTrees: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [50, 18, 30] });
  const tree = pickTree([4, 4, 4], 1, 60); const ab = alphaBeta(tree); const pv = pvPath(tree, ab); const posL = tree.layout({ mode: "planar", dx: 0.14, dy: 2.4 });
  const mk = (x: number, pruned: boolean) => { const v = new TreeView(tree, posL.map((p) => p.clone().add(new THREE.Vector3(x, 0, 0))), { nodeR: 0.1, edgeR: 0.022 }); g.add(v.group); v.setAll((id) => { const cut = pruned && ab.pruned.has(id); v.grow[id] = cut ? 0 : 1; const on = pv.includes(id); v.ncol[id].copy(on ? GOLDH : PERI); v.ecol[id].copy(on ? GOLDH : EDGE); v.ns[id] = on ? 1.6 : 1; v.es[id] = on ? 2.4 : 1; }); return v; };
  const L = mk(-5.2, false), R = mk(5.2, true);
  const t1 = tag(g, `${tree.n} positions`, PAL.cream, -5.2, -1.2, 0.7, "full minimax"); const t2 = tag(g, `${ab.order.length} positions`, PAL.gold, 5.2, -1.2, 0.7, "alpha-beta");
  const eq = tag(g, "same best move", PAL.gold, 0, 5.4, 0.8); const ghost = new THREE.Group(); g.add(ghost);
  return {
    group: g, cam: ck(S.dur, [[0, [0, 2.6, 24], [0, 2.2, 0], 32, 0.3], [1, [0, 3.0, 20.5], [0, 2.3, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const kk = ramp(t, 0.2, 1.4); [L, R].forEach((v, vi) => { v.setAll((id) => { const cut = vi === 1 && ab.pruned.has(id); v.grow[id] = cut ? 1 - ramp(t, 1.8 + (id % 11) * 0.05, 2.8 + (id % 11) * 0.05) : (id === 0 ? 1 : ramp(t, 0.1 + tree.nodes[id].level * 0.25, 0.7 + tree.nodes[id].level * 0.25) * kk + (1 - kk) * 0); const on = pv.includes(id); const glow = ramp(t, 3.0, 4.0); v.ncol[id].copy(on && glow > 0.5 ? GOLDH : PERI); v.ecol[id].copy(on && glow > 0.5 ? GOLDH : EDGE); v.ns[id] = on && glow > 0.5 ? 1.6 : 1; v.es[id] = on && glow > 0.5 ? 2.4 : 1; }); v.refresh(); });
      popScale(t1, ramp(t, 0.8, 1.3)); popScale(t2, ramp(t, 2.6, 3.1)); popScale(eq, easeOutBack(ramp(t, 3.4, 3.9), 1.5)); void ghost; tick(abs);
    },
  };
};

/** move ordering: branches reorder strongest to weakest, cutoffs come early (real counts) */
export const ordering: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [50, 18, 30] });
  const tree = pickTree([4, 4, 3], 1, 80); const v = tree.solve(); const sorted = tree.sortedKids(v);
  const A = alphaBeta(tree), B = alphaBeta(tree, sorted); const pa = tree.layout({ mode: "planar", dx: 0.24, dy: 2.7 }), pb = tree.layout({ mode: "planar", dx: 0.24, dy: 2.7, kidsOf: sorted });
  const pos = pa.map((p) => p.clone()); const view = new TreeView(tree, pos, { nodeR: 0.13, edgeR: 0.028 }); g.add(view.group);
  const crosses = [...new Set([...A.cutKid.values(), ...B.cutKid.values()])]; const xs = crosses.map((id) => { const s = label("×", { color: PAL.red, worldH: 0.6, weight: 900 }); g.add(s); return { id, s }; });
  const tA = tag(g, `${A.order.length} of ${tree.n} searched`, PAL.cream, 0, -1.3, 0.7, "arbitrary order"); const tB = tag(g, `${B.order.length} of ${tree.n} searched`, PAL.gold, 0, -1.3, 0.7, "best moves first");
  const tM = sAt(S, 24, 3.0);
  return {
    group: g, cam: ck(S.dur, [[0, [-2, 2.6, 21], [0, 2.4, 0], 32, 0.3], [1, [2, 3.0, 18.5], [0, 2.5, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const m = easeOutCubic(inv(tM, tM + 1.6, t)); const mm = (id: number) => m;
      tree.nodes.forEach((n) => pos[n.id].lerpVectors(pa[n.id], pb[n.id], mm(n.id)));
      view.setAll((id, n) => { const cut = m < 0.5 ? A.pruned.has(id) : B.pruned.has(id); const k = ramp(t, 0.1 + n.level * 0.2, 0.6 + n.level * 0.2); view.grow[id] = n.level === 0 ? 1 : k; view.ncol[id].copy(cut ? PALE : n.level % 2 ? col("#8fa8ff").multiplyScalar(1.2) : GOLDH); view.ecol[id].copy(cut ? col("#2c3260") : EDGE); view.ns[id] = cut ? 0.6 : 1; view.es[id] = cut ? 0.6 : 1; }); view.refresh();
      xs.forEach(({ id, s }) => { const on = m < 0.5 ? A.cutKid.has(tree.nodes[id].parent) && A.cutKid.get(tree.nodes[id].parent) === id : B.cutKid.get(tree.nodes[id].parent) === id; s.position.copy(pos[id]).add(new THREE.Vector3(0, 0.55, 0.3)); popScale(s, on ? 1 : 0); });
      popScale(tA, (1 - m) * ramp(t, 0.8, 1.3)); popScale(tB, m); tick(abs);
    },
  };
};

/** same time budget: shallow-and-wide full tree vs taller pruned tree */
export const timeBar: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [50, 22, 30] });
  const t1 = new GameTree([3, 3, 3, 3]), t2 = new GameTree([3, 2, 2, 2, 2, 1]); const p1 = t1.layout({ mode: "planar", dx: 0.1, dy: 1.7 }).map((p) => p.add(new THREE.Vector3(-6.5, 0, 0))), p2 = t2.layout({ mode: "planar", dx: 0.13, dy: 1.7 }).map((p) => p.add(new THREE.Vector3(6.5, 0, 0)));
  const v1 = new TreeView(t1, p1, { nodeR: 0.1, edgeR: 0.022 }), v2 = new TreeView(t2, p2, { nodeR: 0.1, edgeR: 0.022 }); g.add(v1.group, v2.group);
  const bars = [-6.5, 6.5].map((x) => { const shell = new THREE.Mesh(new THREE.BoxGeometry(8, 0.5, 0.5), new THREE.MeshPhysicalMaterial({ color: "#cfd8f5", transparent: true, opacity: 0.25, roughness: 0.1, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.4, depthWrite: false })); shell.position.set(x, -1.3, 0); g.add(shell); const fill = new THREE.Mesh(new THREE.BoxGeometry(8, 0.4, 0.4), new THREE.MeshBasicMaterial({ color: col(PAL.ember), toneMapped: false })); fill.position.set(x, -1.3, 0); g.add(fill); return fill; });
  const l1 = tag(g, "depth 4", PAL.cream, -6.5, -2.3, 0.6, "everything searched"); const l2 = tag(g, "depth 6", PAL.gold, 6.5, -2.3, 0.6, "pruned: two layers deeper"); const tl = tag(g, "same time", PAL.ember, 0, -1.3, 0.8);
  return {
    group: g, cam: ck(S.dur, [[0, [0, 3.4, 23], [0, 2.4, 0], 32, 0.3], [1, [0, 4.0, 20], [0, 2.6, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const f = ramp(t, 0.4, 2.2); bars.forEach((b) => { b.scale.x = Math.max(1e-3, f); b.position.x = (b.position.x < 0 ? -6.5 : 6.5) - 4 * (1 - f); });
      v1.setAll((id, n) => { v1.grow[id] = n.level === 0 ? 1 : ramp(t, 0.3 + n.level * 0.45 * 1, 0.8 + n.level * 0.45); v1.ncol[id].copy(PERI); v1.ecol[id].copy(EDGE); }); v1.refresh();
      v2.setAll((id, n) => { v2.grow[id] = n.level === 0 ? 1 : ramp(t, 0.3 + n.level * 0.3, 0.8 + n.level * 0.3); v2.ncol[id].copy(n.level > 4 ? GOLDH : PERI); v2.ecol[id].copy(n.level > 4 ? GOLDH : EDGE); }); v2.refresh();
      popScale(l1, ramp(t, 2.0, 2.5)); popScale(l2, ramp(t, 2.6, 3.2)); popScale(tl, ramp(t, 0.5, 1.0) * (1 - ramp(t, 2.8, 3.2))); tick(abs);
    },
  };
};

/** heuristics: weak branches thin and short, strong ones thick and deep */
export const heuristics: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [50, 22, 30] });
  const tree = new GameTree([4, 3, 3, 2]); const pos = tree.layout({ mode: "planar", dx: 0.16, dy: 2.0 }); const view = new TreeView(tree, pos, { nodeR: 0.12, edgeR: 0.02 }); g.add(view.group);
  const rank = (id: number) => { let c = id; while (tree.nodes[c].level > 1) c = tree.nodes[c].parent; return tree.nodes[0].kids.indexOf(c); };
  const maxLevel = [4, 3, 2, 1]; const thick = [2.6, 1.5, 0.8, 0.5];
  const sS = tag(g, "promising: searched deeply", PAL.gold, pos[tree.nodes[0].kids[0]].x, 8.9, 0.55); const sW = tag(g, "unpromising: searched less", "#9fb4ff", pos[tree.nodes[0].kids[3]].x, 8.9 - 3.4, 0.55);
  const tShrink = sAt(S, 26, 1.6);
  return {
    group: g, cam: ck(S.dur, [[0, [-4, 3.2, 23], [0, 3.0, 0], 32, 0.3], [0.5, [4, 3.8, 20], [0, 3.2, 0], 32, 1], [1, [-1, 4.4, 18], [0, 3.3, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const sh = ramp(t, tShrink, tShrink + 1.6);
      view.setAll((id, n) => { const r = n.level === 0 ? 0 : rank(id); const lim = maxLevel[r] ?? 1; const full = ramp(t, 0.1 + n.level * 0.3, 0.7 + n.level * 0.3); const cut = n.level > lim ? 1 - sh : 1; view.grow[id] = n.level === 0 ? 1 : full * (n.level > lim ? cut : 1); view.ncol[id].copy(r === 0 ? GOLDH : r === 3 ? col("#7d89d8") : PERI); view.ecol[id].copy(r === 0 ? col("#d7a35c") : EDGE); view.es[id] = n.level === 0 ? 1 : 1 + (thick[r] - 1) * sh * 1 + (r === 0 ? 0.6 * sh : 0); view.ns[id] = r === 0 ? 1.2 : 1 - 0.3 * sh * (r / 3); }); view.refresh();
      popScale(sS, ramp(t, tShrink + 1.2, tShrink + 1.8)); popScale(sW, ramp(t, tShrink + 1.4, tShrink + 2.0)); tick(abs);
    },
  };
};

/** Stockfish carved in glass at the base of the trimmed tree */
export const badge: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "prune", { floorY: -0.4, spread: [50, 22, 30] });
  const tree = pickTree([4, 4, 3], 1, 40); const ab = alphaBeta(tree); const pv = pvPath(tree, ab); const pos = tree.layout({ mode: "planar", dx: 0.2, dy: 2.4, yBase: 1.6 }); const view = new TreeView(tree, pos, { nodeR: 0.12, edgeR: 0.025 }); g.add(view.group);
  view.setAll((id) => { const cut = ab.pruned.has(id); view.grow[id] = cut ? 0 : 1; const on = pv.includes(id); view.ncol[id].copy(on ? GOLDH : PERI); view.ecol[id].copy(on ? GOLDH : EDGE); view.ns[id] = on ? 1.5 : 1; view.es[id] = on ? 2 : 1; }); view.refresh();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9, 2.6, 0.5), new THREE.MeshPhysicalMaterial({ color: "#a9c0ff", transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, envMap: ctx.env, envMapIntensity: 2, depthWrite: false })); slab.position.set(0, 0.3, 3.5); g.add(slab);
  const face = plate(8.4, 2.1, [1680, 420], (c) => { c.clearRect(0, 0, 1680, 420); c.textAlign = "center"; c.fillStyle = "rgba(0,0,0,.55)"; c.font = `900 190px ${FONT_SANS}`; c.fillText("STOCKFISH", 846, 236); c.fillStyle = "#e9efff"; c.fillText("STOCKFISH", 840, 230); c.fillStyle = PAL.gold; c.font = `700 60px ${FONT_MONO}`; c.fillText("OPEN SOURCE  ·  GPL", 840, 330); }, { env: ctx.env, thick: 0.01, body: "#000000" }); face.body.visible = false; face.group.position.set(0, 0.3, 3.78); g.add(face.group);
  const h = halo(PAL.periwinkle, 14, 0.2, [0, 0.4, 3]); g.add(h);
  return {
    group: g, cam: ck(S.dur, [[0, [3, 2.4, 22], [0, 4.0, 0], 32, 0.3], [0.5, [0, 2.0, 18], [0, 3.2, 2], 32, 1], [1, [-1.6, 1.8, 16], [0, 2.8, 3], 32, 0.3]]),
    update: (t: number, abs: number) => { const k = ramp(t, sAt(S, 27, 2.2), sAt(S, 27, 3.2)); slab.scale.set(0.3 + 0.7 * k, 1, 1); (slab.material as THREE.MeshPhysicalMaterial).opacity = 0.3 * k; face.set(k); face.group.position.y = 0.3; tick(abs); },
  };
};
void bar; void orbitCam; void setOp; void num; void plate; void FONT_MONO; void ((_: V3) => 0);
