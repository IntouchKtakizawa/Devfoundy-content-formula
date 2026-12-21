// Chapter 5 "Weak on purpose, honest by design": beginner vs engine, seven steps, honest limits, WebAssembly frame, GPL seal, emblem, finale.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, mulberry32, smooth } from "../../../components/core/math";
import { FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { Fac, ck, ramp, sAt, stage } from "./film-l01-base";
import { BoardView, PAL, col, curveTube, glyphCloud, halo, label, lonePiece, makeBoardMesh, plate, setOp, sqX, sqZ, startPos, bar } from "./film-l01-chess";
import { GameTree, TreeView } from "./film-l01-tree";
import { NumLabels, popScale } from "./film-l01-ch1";
import { sig } from "./film-l01-ch3";

const tg = (g: THREE.Object3D, text: string, c: string, x: number, y: number, z: number, h = 0.6, sub?: string) => { const s = label(text, { color: c, worldH: h, sub }); s.position.set(x, y, z); g.add(s); return s; };
const card = (ctx: Parameters<Fac>[0], w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => plate(w, h, [Math.round(w * 200), Math.round(h * 200)], (c) => draw(c, Math.round(w * 200), Math.round(h * 200)), { env: ctx.env });
const rr = (c: CanvasRenderingContext2D, W: number, H: number, fill: string, stroke?: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(0, 0, W, H, 30); c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 5; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 26); c.stroke(); } };
const GOLDH = col(PAL.gold).multiplyScalar(1.5), CREAM = col(PAL.cream).multiplyScalar(1.2), SOFT = col("#d9b8ff");

/** small piece cluster faces a towering crystal engine; the beginner recoils */
export const beginner: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const cl = new THREE.Group(); cl.position.set(-5, 0, 3); g.add(cl); [["p", -0.6, 0], ["p", 0.2, 0.7], ["n", 0.9, -0.5]].forEach(([k, x, z]) => { const m = lonePiece(k as "p" | "n", "w", ctx.env); m.position.set(x as number, 0, z as number); m.scale.setScalar(1.1); cl.add(m); });
  const cr = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 0), new THREE.MeshPhysicalMaterial({ color: "#b8c8ff", roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.4, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.4, emissive: col("#3a3a90"), emissiveIntensity: 0.15, depthWrite: false })); cr.scale.set(0.8, 1.6, 0.8); cr.position.set(4.5, 4.2, -1); g.add(cr); g.add(halo(PAL.gold, 18, 0.18, [4.5, 5.2, -2]));
  const cap = tg(g, "a perfect opponent is no fun to learn from", PAL.cream, 0, 11.6, 0, 0.55); const t0 = sAt(S, 56, 1.4);
  return { group: g, cam: ck(S.dur, [[0, [-1, 3.6, 19], [0, 4.2, 0], 32, 0.3], [1, [1, 5.4, 16], [1, 5, 0], 32, 0.3]]), update: (t: number, abs: number) => { cr.rotation.y = abs * 0.3; cl.position.x = -5 - 1.8 * smooth(inv(t0, t0 + 1.2, t)); cl.rotation.z = -0.15 * smooth(inv(t0, t0 + 0.6, t)); popScale(cap, ramp(t, 0.5, 1.1)); tick(abs); } };
};

const LEVELS = ["First steps", "Casual", "Improver", "Club", "Strong club", "Expert", "Full strength"];
/** seven steps rising; phase trees: shallow trees on low steps, a full tree on the top step; phase elo: a rating forms and is erased */
export const staircase: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "steps"); const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const steps = LEVELS.map((n, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7 + i * 0.7, 2.4), new THREE.MeshPhysicalMaterial({ color: "#d9cfe8", roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.55, envMap: ctx.env, envMapIntensity: 1.6, emissive: col(i === 6 ? PAL.gold : "#4a3a7a"), emissiveIntensity: i === 6 ? 0.4 : 0.15 })); m.position.set(-7.5 + i * 2.5, (0.7 + i * 0.7) / 2, 0); g.add(m); const l = tg(g, n, i === 6 ? PAL.gold : PAL.cream, m.position.x, 0.7 + i * 0.7 + 0.8, 1.4, 0.42); return { m, l, i }; });
  const trees = steps.map((s) => { const depth = s.i < 2 ? 1 : s.i < 5 ? 2 : 3; const tr = new GameTree(Array(depth).fill(3)); const pos = tr.layout({ mode: "planar", dx: 0.3, dy: 0.8 }).map((p) => p.multiplyScalar(s.i === 6 ? 1.0 : 0.75).add(new THREE.Vector3(s.m.position.x, 0.7 + s.i * 0.7 + 0.2, 0))); const v = new TreeView(tr, pos, { nodeR: 0.06, edgeR: 0.014 }); g.add(v.group); v.setAll((id) => { v.ncol[id].copy(s.i === 6 ? GOLDH : SOFT); v.ecol[id].copy(s.i === 6 ? col("#d7a35c") : col("#8a78c8")); }); return v; });
  const elo = glyphCloud("Elo ?", 1400, 7, PAL.gold, { seed: 6, scatter: 3 }); elo.points.position.set(-1, 8.4, 1); g.add(elo.points); const nr = tg(g, "no rating claim", PAL.cream, -1, 6.6, 1, 0.6);
  const tN = sAt(S, 58, 1.2);
  return {
    group: g, cam: ck(S.dur, phase === "steps" ? [[0, [-8, 4, 17], [-2, 3, 0], 32, 0.3], [1, [6, 5, 17], [1, 3.4, 0], 32, 0.3]] : phase === "trees" ? [[0, [-8, 4, 15], [-5, 3, 0], 32, 0.3], [1, [8, 6.4, 15], [4, 4.6, 0], 32, 0.3]] : [[0, [-1, 5.6, 19], [-1, 5.6, 0], 32, 0.3], [1, [-1, 5.8, 16], [-1, 6, 0], 32, 0.3]]),
    update: (t: number, abs: number) => { steps.forEach((s) => { const k = easeOutBack(ramp(t, 0.1 + s.i * 0.35, 0.7 + s.i * 0.35), 1.2); s.m.scale.y = Math.max(1e-3, phase === "steps" ? k : 1); s.m.position.y = ((0.7 + s.i * 0.7) / 2) * (phase === "steps" ? k : 1); popScale(s.l, phase === "steps" ? ramp(t, 0.5 + s.i * 0.35, 0.9 + s.i * 0.35) : 1); }); trees.forEach((v, i) => { const on = phase === "trees" ? ramp(t, tN + i * 0.5, tN + i * 0.5 + 0.9) : phase === "elo" ? 1 : 0; v.setAll((id, n) => { v.grow[id] = n.level === 0 ? (on > 0 ? 1 : 0) : on * ramp(on, n.level * 0.2, 0.6 + n.level * 0.2); }); v.refresh(); }); elo.points.visible = phase === "elo"; if (phase === "elo") elo.update(easeOutCubic(inv(0.3, 2.2, t)), ramp(t, S.dur - 2.4, S.dur - 0.6), abs); popScale(nr, phase === "elo" ? ramp(t, S.dur - 2.2, S.dur - 1.6) : 0); tick(abs); },
  };
};

/** local board only, online-play icon crossed out, version tag 0.1 */
export const localOnly: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const bd = new BoardView(startPos(), { env: ctx.env }); bd.group.scale.setScalar(0.7); bd.group.position.set(-3, 0, 0); g.add(bd.group);
  const globe = new THREE.Group(); globe.position.set(7, 3.2, 0); g.add(globe); const sp = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), new THREE.MeshBasicMaterial({ color: col("#8a78c8"), wireframe: true, toneMapped: false })); globe.add(sp);
  const x1 = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 0.2), new THREE.MeshBasicMaterial({ color: col(PAL.red).multiplyScalar(1.6), toneMapped: false })); const x2 = x1.clone(); x1.rotation.z = Math.PI / 4; x2.rotation.z = -Math.PI / 4; const X = new THREE.Group(); X.add(x1, x2); X.position.set(7, 3.2, 1.8); g.add(X);
  const v = card(ctx, 2.6, 1.0, (c, W, H) => { rr(c, W, H, "#1a1308", PAL.gold); c.fillStyle = PAL.gold; c.font = `800 ${H * 0.5}px ${FONT_MONO}`; c.textAlign = "center"; c.fillText("v0.1", W / 2, H * 0.68); }); v.group.position.set(-3, 5.4, 0); g.add(v.group);
  const l1 = tg(g, "local play only", PAL.cream, -3, -1.0, 1.5, 0.55); const l2 = tg(g, "no online matches", PAL.cream, 7, 0.4, 1, 0.55); const l3 = tg(g, "early software", PAL.gold, -3, 6.7, 0, 0.5);
  return { group: g, cam: ck(S.dur, [[0, [0, 6.4, 19], [2, 2.4, 0], 32, 0.3], [1, [3, 6, 16], [2, 2.6, 0], 32, 0.3]]), update: (t: number, abs: number) => { globe.rotation.y = abs * 0.5; const k = easeOutBack(ramp(t, sAt(S, 60, 2.0), sAt(S, 60, 2.6)), 2); X.scale.setScalar(Math.max(1e-3, 2.5 - 1.5 * k)); X.visible = k > 0.01; popScale(l1, ramp(t, 0.4, 1)); popScale(l2, ramp(t, sAt(S, 60, 2.4), sAt(S, 60, 3.0))); v.set(ramp(t, sAt(S, 60, 4.6), sAt(S, 60, 5.2))); popScale(l3, ramp(t, sAt(S, 60, 5.0), sAt(S, 60, 5.6))); tick(abs); } };
};

/** a browser frame holding a tiny engine core inside a worker box; data stays inside the frame */
export const browserFrame: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const fr = card(ctx, 11, 6.6, (c, W, H) => { rr(c, W, H, "#16122a", PAL.periwinkle); c.fillStyle = "#241d44"; c.beginPath(); c.roundRect(10, 10, W - 20, H * 0.11, 20); c.fill(); ["#ff5f57", "#febc2e", "#28c840"].forEach((x, i) => { c.fillStyle = x; c.beginPath(); c.arc(50 + i * 44, H * 0.065, 12, 0, 7); c.fill(); }); c.fillStyle = "rgba(247,242,228,.55)"; c.font = `500 ${H * 0.04}px ${FONT_SANS}`; c.textAlign = "left"; c.fillText("your browser tab", 190, H * 0.078); }); fr.group.position.set(0, 3.8, 0); g.add(fr.group);
  const wk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 0.5), new THREE.MeshPhysicalMaterial({ color: "#6a58c0", transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.1, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.6 })); wk.position.set(0, 3.5, 0.4); g.add(wk); const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: GOLDH, toneMapped: false })); core.position.set(0, 3.5, 0.7); g.add(core);
  const l1 = tg(g, "background worker", PAL.cream, 0, 5.6, 0.8, 0.5), l2 = tg(g, "Stockfish as WebAssembly", PAL.gold, 0, 1.4, 0.8, 0.5), l3 = tg(g, "analysis stays on your device", PAL.cream, 0, -0.6, 0.3, 0.6);
  const N = 120; const rnd = mulberry32(4); const ph = Array.from({ length: N }, () => rnd()); const pg = new THREE.BufferGeometry(); const pp = new Float32Array(N * 3); pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); const pm = new THREE.PointsMaterial({ color: col(PAL.teal), size: 0.13, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 }); const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; g.add(pts);
  return { group: g, cam: ck(S.dur, [[0, [-3, 4.2, 18], [0, 3.6, 0], 32, 0.3], [0.5, [0, 3.8, 11], [0, 3.5, 0], 30, 1], [1, [3, 3.4, 15], [0, 3.2, 0], 32, 0.3]]), update: (t: number, abs: number) => { fr.set(ramp(t, 0.2, 0.9)); wk.visible = t > 1.4; wk.scale.setScalar(easeOutBack(ramp(t, 1.4, 2.2), 1.4) + 1e-3); core.visible = t > 2.0; core.rotation.y = abs * 1.5; core.rotation.x = abs; popScale(l1, ramp(t, 2.0, 2.6)); popScale(l2, ramp(t, 3.4, 4.0)); popScale(l3, ramp(t, 5.4, 6.0)); for (let i = 0; i < N; i++) { const a = (abs * 0.6 + ph[i]) % 1; const ang = ph[i] * 40 + abs * 0.8; const r = 1.2 + Math.sin(a * Math.PI) * 3.6; pp[i * 3] = Math.cos(ang) * Math.min(r, 4.6); pp[i * 3 + 1] = 3.5 + Math.sin(ang) * Math.min(r, 2.6); pp[i * 3 + 2] = 0.6; } pg.attributes.position.needsUpdate = true; pts.visible = t > 3.8; tick(abs); } };
};

/** GPL licence seal stamps beside the open-source badge */
export const gplSeal: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const seal = card(ctx, 5, 5, (c, W, H) => { c.fillStyle = "#1a1308"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, 7); c.fill(); c.strokeStyle = PAL.gold; c.lineWidth = 14; c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * 0.4, 0, 7); c.lineWidth = 5; c.stroke(); c.fillStyle = PAL.gold; c.font = `900 ${H * 0.3}px ${FONT_SANS}`; c.textAlign = "center"; c.fillText("GPL", W / 2, H * 0.58); c.font = `700 ${H * 0.07}px ${FONT_MONO}`; c.fillText("OPEN SOURCE", W / 2, H * 0.74); }); seal.group.position.set(2.5, 3.4, 0); seal.body.visible = false; g.add(seal.group);
  const sf = card(ctx, 6, 2.2, (c, W, H) => { rr(c, W, H, "#0e1228", PAL.ice); c.fillStyle = PAL.ice; c.font = `900 ${H * 0.34}px ${FONT_SANS}`; c.textAlign = "center"; c.fillText("Stockfish", W / 2, H * 0.52); c.fillStyle = "rgba(247,242,228,.7)"; c.font = `600 ${H * 0.17}px ${FONT_MONO}`; c.fillText("licensed under the GPL", W / 2, H * 0.82); }); sf.group.position.set(-4.4, 3.4, 0); g.add(sf.group);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.1, 48), new THREE.MeshBasicMaterial({ color: col(PAL.gold), transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false })); ring.position.set(2.5, 3.4, 0.2); g.add(ring);
  return { group: g, cam: ck(S.dur, [[0, [0, 3.6, 15], [-0.6, 3.4, 0], 32, 0.3], [1, [0.4, 3.6, 12.5], [-0.6, 3.4, 0], 32, 0.3]]), update: (t: number, abs: number) => { sf.set(ramp(t, 0.1, 0.6)); const k = easeOutBack(ramp(t, 0.8, 1.15), 2); seal.set(Math.min(1, k * 2)); seal.group.scale.setScalar(Math.max(1e-3, 2.2 - 1.2 * k)); const rk = inv(1.1, 2.2, t); ring.scale.setScalar(1 + rk * 6); (ring.material as THREE.MeshBasicMaterial).opacity = rk > 0 ? 0.9 * (1 - rk) : 0; tick(abs); } };
};

/** emblem: a tree and a sigmoid rotate into one. phase emblem | futures | split | notes */
export const emblem: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "emblem"); const { g, tick } = stage(ctx, "dawn", { floorY: -0.4, spread: [40, 20, 30] });
  const tree = new GameTree([3, 3, 3]); tree.seedLeaves(8, -9, 9); const tpos = tree.layout({ mode: "planar", dx: 0.32, dy: 1.5 }).map((p) => p.clone()); const tv = new TreeView(tree, tpos, { nodeR: 0.09, edgeR: 0.02 }); const tg3 = new THREE.Group(); tg3.add(tv.group); g.add(tg3);
  tv.setAll((id, n) => { tv.ncol[id].copy(n.leaf ? GOLDH : CREAM); tv.ecol[id].copy(col("#c9a86a")); }); tv.refresh();
  const sp: THREE.Vector3[] = []; for (let c = -700; c <= 700; c += 35) sp.push(new THREE.Vector3(c * 0.0075, sig(c) * 4.2 + 0.4, 0)); const sg = new THREE.Group(); const sc = curveTube(sp, PAL.ember, 0.07, 1); sc.set(1); sg.add(sc.mesh); g.add(sg);
  const labs = new NumLabels(0.42); const ls = tree.leaves.map((id) => { const v = Math.round(sig(tree.nodes[id].value * 80) * 100) / 100; const s = labs.make(v.toFixed(2), PAL.gold); s.position.copy(tpos[id]).add(new THREE.Vector3(0, 0.45, 0.1)); tg3.add(s); return s; });
  const nn = tg(g, "", PAL.cream, 0, 0, 0, 0.1); nn.visible = false;
  const lat = new THREE.Group(); const L = [3, 5, 5, 1]; const ps: THREE.Vector3[][] = L.map((n, li) => Array.from({ length: n }, (_, i) => new THREE.Vector3((li - 1.5) * 1.6, (i - (n - 1) / 2) * 0.7, 0))); const lines: number[] = []; for (let l = 0; l < L.length - 1; l++) ps[l].forEach((a) => ps[l + 1].forEach((b) => lines.push(a.x, a.y, a.z, b.x, b.y, b.z))); const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)); lat.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: col(PAL.teal), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending }))); ps.flat().forEach((p) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: col(PAL.teal).multiplyScalar(1.5), toneMapped: false })); m.position.copy(p); lat.add(m); }); g.add(lat);
  const notes = ["depth: only so deep", "scale: centipawns are not promises", "no rating claim"].map((s, i) => tg(g, s, PAL.gold, 7.8, 4.6 - i * 1.3, 0, 0.5));
  const halo1 = halo(PAL.gold, 12, 0.18, [0, 3, -1]); g.add(halo1);
  return {
    group: g, cam: ck(S.dur, phase === "split" ? [[0, [0, 3.8, 19], [0, 3, 0], 32, 0.3], [1, [0, 3.6, 16], [0, 3, 0], 32, 0.3]] : phase === "notes" ? [[0, [-3, 3.8, 18], [1.5, 3, 0], 32, 0.3], [1, [-1, 3.8, 16], [1.5, 3, 0], 32, 0.3]] : [[0, [0, 3.6, 17], [0, 3, 0], 32, 0.3], [1, [2, 3.8, 14.5], [0, 3, 0], 32, 0.3]]),
    update: (t: number, abs: number) => {
      const em = phase === "emblem" || phase === "notes"; const sp2 = phase === "split";
      const k = phase === "emblem" ? easeOutCubic(inv(0.3, 3.0, t)) : 1; tg3.position.set(em ? -2.6 * k - 0 : sp2 ? -5.6 : 0, 0, 0); tg3.rotation.y = em ? (1 - k) * 1.5 + 0.3 * Math.sin(abs * 0.5) : 0; sg.position.set(em ? 2.4 * k + 0 : phase === "futures" ? 40 : 0, 0, 0); sg.rotation.y = em ? -(1 - k) * 1.5 : 0; sg.visible = phase !== "futures" && !sp2;
      tv.setAll((id, n) => { tv.grow[id] = phase === "futures" ? ramp(t, 0.1 + n.level * 0.5, 0.9 + n.level * 0.5) : 1; tv.ncol[id].copy(n.leaf ? GOLDH : CREAM); tv.ecol[id].copy(phase === "futures" ? (ramp(t, 1.6 + n.level * 0.0 + (id % 9) * 0.1, 2.2 + (id % 9) * 0.1) > 0.5 ? col("#ffd28a") : col("#7a6a8a")) : col("#c9a86a")); }); tv.refresh();
      ls.forEach((s, i) => popScale(s, phase === "futures" && i % 3 === 0 ? ramp(t, 2.6 + i * 0.07, 3.1 + i * 0.07) * 1.5 : 0));
      lat.visible = sp2; lat.position.set(5.6, 3, 0); lat.scale.setScalar(Math.max(1e-3, ramp(t, 0.3, 1.0)));
      notes.forEach((s, i) => popScale(s, phase === "notes" ? ramp(t, 0.6 + i * 1.3, 1.2 + i * 1.3) : 0)); halo1.material.opacity = 0.18 * (em ? 1 : 0.5); tick(abs);
    },
  };
};

/** the opening question mark resolves into the full forest */
export const resolveForest: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4, spread: [50, 24, 50] });
  const tree = new GameTree([4, 4, 4]); const pos = tree.layout({ mode: "radial", dy: 2.2, r0: 2, dr: 2.6, spread: Math.PI * 2, center: 0 }); const tv = new TreeView(tree, pos, { nodeR: 0.1, edgeR: 0.02 }); g.add(tv.group);
  tv.setAll((id, n) => { tv.ncol[id].copy(n.leaf ? GOLDH : CREAM); tv.ecol[id].copy(col("#c9a86a")); });
  const q = glyphCloud("?", 1500, 5.2, PAL.ember, { seed: 5, scatter: 3 }); q.points.position.set(0, 9.5, 0); g.add(q.points); const tR = sAt(S, 67, 2.0);
  return { group: g, cam: ck(S.dur, [[0, [0, 8, 24], [0, 6, 0], 34, 0.3], [1, [0, 16, 22], [0, 5.4, 0], 36, 0.3]]), update: (t: number, abs: number) => { tv.setAll((id, n) => { tv.grow[id] = n.level === 0 ? 1 : ramp(t, tR + n.level * 0.5 + (id % 13) * 0.04, tR + 1.0 + n.level * 0.5 + (id % 13) * 0.04); }); tv.refresh(); q.update(easeOutCubic(inv(0.1, 1.6, t)), ramp(t, tR - 0.6, tR + 1.2), abs); q.points.visible = t < tR + 1.4; tick(abs); } };
};

/** honest illustration of the FoundyChess analysis screen (painted, labelled) */
export const foundyScreen: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.4 });
  const sc = card(ctx, 11, 6.2, (c, W, H) => {
    rr(c, W, H, "#141414", PAL.ember); c.fillStyle = PAL.ember; c.font = `900 ${H * 0.07}px ${FONT_SANS}`; c.textAlign = "left"; c.fillText("FoundyChess", 50, H * 0.12); c.fillStyle = "rgba(247,242,228,.5)"; c.font = `500 ${H * 0.035}px ${FONT_MONO}`; c.fillText("illustration, simplified", 50, H * 0.17);
    const bx = 60, by = H * 0.22, s = H * 0.085; for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) { c.fillStyle = (f + r) % 2 ? "#c9b38a" : "#3a2b18"; c.fillRect(bx + 60 + f * s, by + r * s, s, s); }
    c.fillStyle = "#222"; c.fillRect(bx, by, 40, s * 8); c.fillStyle = "#f1e9d8"; c.fillRect(bx, by + s * 8 * 0.46, 40, s * 8 * 0.54);
    c.fillStyle = PAL.cream; c.font = `800 ${H * 0.05}px ${FONT_SANS}`; c.fillText("ENGINE LINES", W * 0.62, H * 0.3); c.font = `600 ${H * 0.05}px ${FONT_MONO}`;
    [["+0.3", "1. Nf3 d5 2. d4"], ["+0.2", "1. e4 e5 2. Nf3"]].forEach(([v, ln], i) => { c.fillStyle = PAL.gold; c.fillText(v, W * 0.62, H * 0.42 + i * H * 0.12); c.fillStyle = PAL.cream; c.fillText(ln, W * 0.72, H * 0.42 + i * H * 0.12); });
    c.fillStyle = PAL.ember; c.font = `700 ${H * 0.045}px ${FONT_SANS}`; c.fillText("why this move?", W * 0.62, H * 0.78);
  }); sc.group.position.set(0, 3.6, 0); g.add(sc.group); g.add(halo(PAL.ember, 16, 0.14, [0, 3.6, -1]));
  return { group: g, cam: ck(S.dur, [[0, [-3, 4.2, 17], [0, 3.6, 0], 32, 0.3], [1, [2, 3.8, 14], [0, 3.6, 0], 32, 0.3]]), update: (t: number, abs: number) => { sc.set(ramp(t, 0.2, 0.9)); sc.group.rotation.y = 0.12 * Math.sin(abs * 0.4); tick(abs); } };
};

/** calm finale: a single glass board, one move glows, a thread leads into the tree */
export const finale: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "dawn", { floorY: -0.52 });
  const bv = new BoardView(startPos(), { env: ctx.env, light: "#d8c9b0", dark: "#2a2130", rim: PAL.gold }); g.add(bv.group);
  const i = bv.find(4, 1); const tree = new GameTree([3, 3]); const pos = tree.layout({ mode: "radial", dy: 2, r0: 2.6, dr: 2, spread: Math.PI * 1.2, center: -Math.PI / 2, yBase: 6.5 }); const tv = new TreeView(tree, pos, { nodeR: 0.08, edgeR: 0.018 }); g.add(tv.group); tv.setAll((id, n) => { tv.ncol[id].copy(n.leaf ? GOLDH : CREAM); tv.ecol[id].copy(col("#c9a86a")); });
  const a = new THREE.Vector3(sqX(4), 0.9, sqZ(3)), b = pos[0].clone(); const th = curveTube([a, new THREE.Vector3(sqX(4), 3.4, sqZ(3) - 1), b], PAL.gold, 0.04, 1); g.add(th.mesh); const h = halo(PAL.gold, 3.2, 0, [sqX(4), 0.8, sqZ(3)]); g.add(h);
  const t0 = sAt(S, 69, 1.2);
  return { group: g, cam: ck(S.dur, [[0, [3, 8, 15], [0, 2.4, 0], 32, 0.3], [1, [0, 6.4, 13.6], [0, 2.8, -1], 31, 0.2]]), update: (t: number, abs: number) => { const m = ramp(t, t0 - 0.8, t0); bv.place(i, 4, 3, 0.05 + 0.05 * Math.sin(abs * 2) * m); const k = ramp(t, 0.2, 1.2); void k; h.material.opacity = 0.7 * m * (0.8 + 0.2 * Math.sin(abs * 3)); th.set(easeOutCubic(inv(t0, t0 + 1.6, t))); tv.setAll((id, n) => { tv.grow[id] = n.level === 0 ? 1 : ramp(t, t0 + 0.8 + n.level * 0.4, t0 + 1.6 + n.level * 0.4); }); tv.refresh(); tick(abs); } };
};
void clamp; void setOp; void makeBoardMesh; void bar; void SOFT;
