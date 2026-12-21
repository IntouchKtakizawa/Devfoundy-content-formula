// Chapter 4 "From numbers to advice": loss ribbons, thresholds, accuracy curve, Brilliant gates, reproducibility, grounded commentary.
import * as THREE from "three";
import { clamp, easeOutBack, easeOutCubic, inv, smooth } from "../../../components/core/math";
import { FONT_SANS, FONT_MONO } from "../../../components/brand/tokens";
import { Fac, ck, num, ramp, sAt, stage } from "./film-l01-base";
import { BoardView, PAL, col, curveTube, halo, label, lonePiece, plate, startPos, sqX, sqZ, glyphCloud, makeBoardMesh } from "./film-l01-chess";
import { popScale } from "./film-l01-ch1";
import { sig } from "./film-l01-ch3";

const tg = (g: THREE.Object3D, text: string, c: string, x: number, y: number, z: number, h = 0.6, sub?: string) => { const s = label(text, { color: c, worldH: h, sub }); s.position.set(x, y, z); g.add(s); return s; };
const card = (ctx: Parameters<Fac>[0], w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => plate(w, h, [Math.round(w * 200), Math.round(h * 200)], (c) => draw(c, Math.round(w * 200), Math.round(h * 200)), { env: ctx.env });
const rr = (c: CanvasRenderingContext2D, W: number, H: number, fill: string, stroke?: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(0, 0, W, H, 30); c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 5; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 26); c.stroke(); } };

/** two ribbons from one position: played move (orange) vs engine best (gold); phase gap adds the loss bracket */
export const lossRibbons: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "ribbons"); const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const bv = new BoardView(startPos(), { env: ctx.env }); bv.group.scale.setScalar(0.55); bv.group.position.set(-8, 0, 0); g.add(bv.group);
  const yP = 2.6, yB = 4.6; const mk = (y: number, c: string) => curveTube([new THREE.Vector3(-5.5, 1.2, 0), new THREE.Vector3(-1, 1.4 + (y - 1.4) * 0.4, 0), new THREE.Vector3(3, y * 0.85 + 0.4, 0), new THREE.Vector3(7, y, 0)], c, 0.07, 1);
  const a = mk(yP, PAL.ember), b = mk(yB, PAL.gold); g.add(a.mesh, b.mesh);
  const la = tg(g, "move you played", PAL.ember, 7, yP - 0.9, 0, 0.5, "expected score after"), lb = tg(g, "engine's best move", PAL.gold, 7, yB + 0.9, 0, 0.5, "expected score after");
  const bracket = curveTube([new THREE.Vector3(8.3, yP, 0), new THREE.Vector3(8.8, yP, 0), new THREE.Vector3(8.8, yB, 0), new THREE.Vector3(8.3, yB, 0)], PAL.red, 0.07, 1); g.add(bracket.mesh); const loss = tg(g, "loss", PAL.red, 10.6, (yP + yB) / 2, 0, 1.0);
  return { group: g, cam: ck(S.dur, phase === "ribbons" ? [[0, [-3, 3.6, 19], [0, 2.6, 0], 32, 0.3], [1, [2, 3.8, 16], [1, 2.8, 0], 32, 0.3]] : [[0, [2, 3.8, 16], [1, 2.8, 0], 32, 0.3], [1, [6, 3.8, 13], [5, 3.2, 0], 32, 0.3]]), update: (t: number, abs: number) => { const k = phase === "ribbons" ? 1 : 1; a.set(easeOutCubic(inv(0.3, 2.0, t))); b.set(easeOutCubic(inv(1.2, 3.0, t))); popScale(la, ramp(t, 2.0, 2.5)); popScale(lb, ramp(t, 3.0, 3.5)); const bk = phase === "gap" ? ramp(t, 0.5, 1.3) : 0; bracket.set(bk); popScale(loss, bk > 0.5 ? easeOutBack(ramp(t, 1.2, 1.8), 1.5) : 0); void k; tick(abs); } };
};

/** threshold ladder: Best / Inaccuracy / Mistake / Blunder (values from the review config) */
export const ladder: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const rungs = [{ n: "Best", v: "loss up to 0.005", c: PAL.green }, { n: "Inaccuracy", v: "up to 0.10", c: PAL.gold }, { n: "Mistake", v: "up to 0.20", c: PAL.ember }, { n: "Blunder", v: "over 0.20", c: PAL.red }];
  const rs = rungs.map((r, i) => { const p = card(ctx, 6.6, 1.5, (c, W, H) => { rr(c, W, H, "#0e1228", r.c); c.fillStyle = r.c; c.font = `900 ${H * 0.42}px ${FONT_SANS}`; c.textAlign = "left"; c.fillText(r.n, 50, H * 0.56); c.fillStyle = "rgba(247,242,228,.8)"; c.font = `500 ${H * 0.27}px ${FONT_MONO}`; c.textAlign = "right"; c.fillText(r.v, W - 50, H * 0.56); }); p.group.position.set(0, 7 - i * 2.1, 0); g.add(p.group); g.add(halo(r.c, 6, 0.1, [0, 7 - i * 2.1, -0.4])); return p; });
  const t = [sAt(S, 45, 0.3), sAt(S, 45, 1.2), sAt(S, 45, 3.6), sAt(S, 45, 4.5)];
  return { group: g, cam: ck(S.dur, [[0, [-4, 4.6, 17], [0, 4.4, 0], 32, 0.3], [1, [4, 4.2, 15], [0, 4.2, 0], 32, 0.3]]), update: (tt: number, abs: number) => { rs.forEach((p, i) => { const k = easeOutBack(ramp(tt, t[i], t[i] + 0.5), 1.3); p.set(Math.min(1, k * 1.5)); p.group.position.x = (1 - k) * (i % 2 ? 8 : -8); }); tick(abs); } };
};

/** accuracy curve 100 x exp(-4 x loss): decay, then markers at 0.05 -> 82 and 0.10 -> 67 */
export const accuracy: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "decay"); const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const X = (l: number) => -7 + l * 24, Y = (a: number) => 0.4 + a * 0.06; const pts: THREE.Vector3[] = []; for (let l = 0; l <= 0.5001; l += 0.01) pts.push(new THREE.Vector3(X(l), Y(100 * Math.exp(-4 * l)), 0));
  const cv = curveTube(pts, PAL.gold, 0.07, 1); g.add(cv.mesh);
  const ax = curveTube([new THREE.Vector3(-7, 0.4, 0), new THREE.Vector3(5.2, 0.4, 0)], "#6f7cff", 0.03, 1); g.add(ax.mesh); const ay = curveTube([new THREE.Vector3(-7, 0.4, 0), new THREE.Vector3(-7, 6.7, 0)], "#6f7cff", 0.03, 1); g.add(ay.mesh);
  const t100 = tg(g, "100", PAL.cream, -7.9, 6.4, 0, 0.5), tl = tg(g, "loss  →", PAL.ice, 4.2, -0.5, 0, 0.5), ta = tg(g, "accuracy", PAL.cream, -7, 7.5, 0, 0.5);
  const mk = [{ l: 0.05, c: PAL.green }, { l: 0.1, c: PAL.gold }].map((m) => { const a = Math.round(100 * Math.exp(-4 * m.l)); const p = new THREE.Vector3(X(m.l), Y(100 * Math.exp(-4 * m.l)), 0); const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: col(m.c).multiplyScalar(1.5), toneMapped: false })); s.position.copy(p); g.add(s); const l = tg(g, String(a), m.c, p.x + 1.3, p.y + 1.1, 0.3, 1.3, `loss ${m.l.toFixed(2)}`); const drop = curveTube([new THREE.Vector3(p.x, 0.4, 0), p], m.c, 0.03, 0.7); g.add(drop.mesh); return { s, l, drop }; });
  const tm = [sAt(S, 47, 1.0), sAt(S, 47, 3.4)];
  return { group: g, cam: ck(S.dur, [[0, [-2, 3.8, 17.5], [-1, 3.4, 0], 32, 0.3], [1, [1, 4, 15.5], [-1, 3.4, 0], 32, 0.3]]), update: (t: number, abs: number) => { ax.set(ramp(t, 0, 0.8)); ay.set(ramp(t, 0.2, 1)); cv.set(phase === "decay" ? easeOutCubic(inv(0.6, S.dur - 0.5, t)) : 1); popScale(t100, ramp(t, 0.4, 0.9)); popScale(tl, ramp(t, 0.6, 1.1)); popScale(ta, 1); mk.forEach((m, i) => { const k = phase === "marks" ? ramp(t, tm[i], tm[i] + 0.5) : 0; m.s.visible = k > 0.01; m.s.scale.setScalar(Math.max(1e-3, k)); m.drop.set(k); popScale(m.l, easeOutBack(k, 1.4)); }); tick(abs); } };
};

/** a lone sacrificed piece glows, then a red cross stamps over it */
export const sacrifice: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "lab", { floorY: -0.4 }); const bd = makeBoardMesh({ env: ctx.env, rim: "#6f7cff" }); bd.group.scale.setScalar(0.8); g.add(bd.group);
  const q = lonePiece("q", "w", ctx.env); q.scale.setScalar(1.6); q.position.set(0, 0, 0); g.add(q); const h = halo(PAL.gold, 7, 0, [0, 1.6, 0]); g.add(h);
  const x1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 0.3), new THREE.MeshBasicMaterial({ color: col(PAL.red).multiplyScalar(1.6), toneMapped: false })); const x2 = x1.clone(); x1.rotation.z = Math.PI / 4; x2.rotation.z = -Math.PI / 4; const X = new THREE.Group(); X.add(x1, x2); X.position.set(0, 1.8, 1.2); g.add(X);
  const cap = tg(g, "a sacrifice alone never counts", PAL.cream, 0, 5.4, 0, 0.6); const t0 = sAt(S, 48, 2.0);
  return { group: g, cam: ck(S.dur, [[0, [-3, 3, 10], [0, 1.4, 0], 32, 0.3], [1, [1.5, 2.8, 8.4], [0, 1.6, 0], 30, 0.3]]), update: (t: number, abs: number) => { h.material.opacity = 0.7 * ramp(t, 0.3, 0.9) * (0.7 + 0.3 * Math.sin(abs * 5)); q.position.y = 0.3 * Math.sin(abs * 2) * 0.3; const k = easeOutBack(ramp(t, t0, t0 + 0.35), 2); X.scale.setScalar(Math.max(1e-3, 3 - 2 * k)); X.visible = k > 0.01; q.rotation.y = abs * 0.5; popScale(cap, ramp(t, 0.5, 1.1)); tick(abs); } };
};

const GATES = ["Engine's choice", "Two pawns offered", "Hard to find", "Still decent: 0.50+", "Needed: next best is worse"];
/** corridor of five gates; phase a lights the first three, b the last two and blazes the Brilliant mark */
export const corridor: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "a"); const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const rings = GATES.map((n, i) => { const z = -i * 5; const r = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.12, 12, 48), new THREE.MeshBasicMaterial({ color: col("#3a4290"), toneMapped: false })); r.position.set(0, 2.6, z); g.add(r); const l = tg(g, n, PAL.cream, 0, 5.7, z, 0.5); const h = halo(PAL.gold, 7, 0, [0, 2.6, z]); g.add(h); return { r, l, h, z }; });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5, 30), new THREE.MeshBasicMaterial({ color: col("#202a6a"), transparent: true, opacity: 0.5, toneMapped: false })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.02, -10); g.add(fl);
  const star = tg(g, "BRILLIANT", PAL.gold, 0, 2.8, -22, 1.8); const sh = halo(PAL.gold, 16, 0, [0, 2.8, -22]); g.add(sh);
  const first = phase === "a" ? [0, 1, 2] : [3, 4]; const t0 = phase === "a" ? [sAt(S, 49, 0.5), sAt(S, 49, 1.8), sAt(S, 49, 3.0)] : [sAt(S, 50, 0.4), sAt(S, 50, 2.6)];
  return { group: g, cam: ck(S.dur, phase === "a" ? [[0, [-6, 3.6, 12], [0, 2.8, -6], 36, 0.3], [1, [3, 3.2, 2], [0, 2.8, -12], 36, 0.3]] : [[0, [3, 3.2, 2], [0, 2.8, -12], 36, 0.3], [1, [0, 3.0, -8], [0, 2.8, -24], 38, 0.3]]), update: (t: number, abs: number) => { rings.forEach((r, i) => { const idx = first.indexOf(i); const on = phase === "a" ? (idx >= 0 ? ramp(t, t0[idx], t0[idx] + 0.4) : 0) : (idx >= 0 ? ramp(t, t0[idx], t0[idx] + 0.4) : 1); (r.r.material as THREE.MeshBasicMaterial).color.set(on > 0.5 ? PAL.gold : "#3a4290").multiplyScalar(on > 0.5 ? 1.5 : 1); r.h.material.opacity = 0.5 * on; popScale(r.l, 1); }); const bk = phase === "b" ? ramp(t, t0[1] + 0.8, t0[1] + 1.6) : 0; popScale(star, easeOutBack(bk, 1.6)); sh.material.opacity = 0.7 * bk; tick(abs); } };
};

/** phase stop: stopwatch struck out, depth ruler stays, hash wiped; depths: markers 10/13/16 */
export const reproduce: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "stop"); const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const watch = card(ctx, 3, 3, (c, W, H) => { c.fillStyle = "#0e1228"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.46, 0, 7); c.fill(); c.strokeStyle = PAL.cream; c.lineWidth = 12; c.stroke(); c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + 160, H / 2 - 120); c.stroke(); c.fillStyle = PAL.cream; c.font = `800 ${H * 0.1}px ${FONT_SANS}`; c.textAlign = "center"; c.fillText("TIME", W / 2, H * 0.78); }); watch.group.position.set(-6, 4, 0); g.add(watch.group);
  const slash = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 0.2), new THREE.MeshBasicMaterial({ color: col(PAL.red).multiplyScalar(1.6), toneMapped: false })); slash.rotation.z = Math.PI / 4; slash.position.set(-6, 4, 0.4); g.add(slash);
  const ruler = new THREE.Group(); ruler.position.set(1.5, 4, 0); g.add(ruler); const rb = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 0.3), new THREE.MeshPhysicalMaterial({ color: "#cfd8f5", transparent: true, opacity: 0.5, roughness: 0.1, clearcoat: 1, envMap: ctx.env })); ruler.add(rb);
  for (let i = 0; i <= 18; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.05, i % 3 === 0 ? 0.5 : 0.28, 0.32), new THREE.MeshBasicMaterial({ color: col(PAL.gold), toneMapped: false })); tk.position.set(-4.5 + i * 0.5, 0.3, 0); ruler.add(tk); }
  const dl = tg(g, "depth", PAL.gold, 1.5, 3.0, 0, 0.5);
  const marks = [{ d: 10, n: "Quick" }, { d: 13, n: "Standard" }, { d: 16, n: "Deep" }].map((m) => { const x = -4.5 + (m.d - 7) * 1.0 * 0.5 * 2 / 2 + 0; const s = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 4), new THREE.MeshBasicMaterial({ color: col(PAL.ember).multiplyScalar(1.5), toneMapped: false })); s.rotation.x = Math.PI; s.position.set(1.5 + x + (m.d - 7) * 0.5 - 0.5 * 0, 4.9, 0); g.add(s); const l = tg(g, String(m.d), PAL.cream, s.position.x, 6.0, 0, 1.1, m.n); return { s, l }; });
  const tiles = new THREE.Group(); tiles.position.set(1.5, 0.8, 0); g.add(tiles); const tm: THREE.Mesh[] = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.2), new THREE.MeshBasicMaterial({ color: col(i % 2 ? "#9fb4ff" : PAL.teal), transparent: true, toneMapped: false })); m.position.set(-4.4 + (i % 12) * 0.8, (Math.floor(i / 12)) * 0.9, 0); tiles.add(m); tm.push(m); } const hl = tg(g, "hash cleared", PAL.ice, 1.5, 3.0, 0, 0.6);
  const t1 = sAt(S, 51, 1.0), t2 = sAt(S, 51, 4.3);
  return { group: g, cam: ck(S.dur, [[0, [-2, 3.6, 18], [-0.5, 3.4, 0], 32, 0.3], [1, [1.5, 3.8, 14], [0.5, 3.4, 0], 32, 0.3]]), update: (t: number, abs: number) => { const st = phase === "stop"; watch.set(st ? ramp(t, 0.2, 0.7) : 0); slash.visible = st && t > t1; slash.scale.setScalar(Math.max(1e-3, easeOutBack(ramp(t, t1, t1 + 0.3), 1.8))); ruler.visible = true; popScale(dl, ramp(t, 0.5, 1.0)); tiles.visible = st; tm.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = 1 - ramp(t, t2 + i * 0.03, t2 + 0.5 + i * 0.03); m.visible = (m.material as THREE.MeshBasicMaterial).opacity > 0.02; }); popScale(hl, st ? ramp(t, t2, t2 + 0.5) : 0); marks.forEach((m, i) => { const k = phase === "depth" ? ramp(t, 0.5 + i * 0.9, 1.0 + i * 0.9) : 0; m.s.visible = k > 0.01; m.s.position.y = 4.9 + (1 - k) * 2; popScale(m.l, k); }); void num; tick(abs); } };
};

/** a fast desktop and an old laptop show the identical verdict */
export const devices: Fac = (ctx, S) => {
  const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const mk = (x: number, name: string, w: number, h: number) => { const p = card(ctx, w, h, (c, W, H) => { rr(c, W, H, "#0e1228", PAL.ice); c.fillStyle = "rgba(247,242,228,.6)"; c.font = `700 ${H * 0.1}px ${FONT_SANS}`; c.textAlign = "center"; c.fillText(name.toUpperCase(), W / 2, H * 0.14); c.fillStyle = PAL.gold; c.font = `900 ${H * 0.34}px ${FONT_SANS}`; c.fillText("Blunder", W / 2, H * 0.55); c.fillStyle = PAL.cream; c.font = `600 ${H * 0.13}px ${FONT_MONO}`; c.fillText("same verdict", W / 2, H * 0.78); }); p.group.position.set(x, 3.2, 0); g.add(p.group); return p; };
  const a = mk(-5, "fast desktop", 5.6, 3.6), b = mk(5, "old laptop", 4.6, 3.0); const eq = tg(g, "=", PAL.gold, 0, 3.2, 0.3, 1.8);
  return { group: g, cam: ck(S.dur, [[0, [0, 3.6, 18], [0, 3.2, 0], 32, 0.3], [1, [0, 3.8, 14.5], [0, 3.2, 0], 32, 0.3]]), update: (t: number, abs: number) => { a.set(ramp(t, 0.3, 0.9)); b.set(ramp(t, 1.2, 1.8)); popScale(eq, easeOutBack(ramp(t, 2.4, 3.0), 1.6)); tick(abs); } };
};

/** rule ladder writes a caption (phase write), a move not on the engine's list is turned away (phase gate), lines verify (phase link) */
export const commentary: Fac = (ctx, S) => {
  const phase = String(S.o.phase ?? "write"); const { g, tick } = stage(ctx, "lab", { floorY: -0.4 });
  const list = card(ctx, 4.4, 4.6, (c, W, H) => { rr(c, W, H, "#0e1228", PAL.teal); c.fillStyle = PAL.teal; c.font = `800 ${H * 0.07}px ${FONT_SANS}`; c.textAlign = "left"; c.fillText("ENGINE'S MOVE LIST", 40, H * 0.11); c.fillStyle = PAL.cream; c.font = `600 ${H * 0.085}px ${FONT_MONO}`; ["1. Nf3", "2. e4", "3. d4", "4. c4"].forEach((m, i) => c.fillText(m, 60, H * 0.28 + i * H * 0.15)); }); list.group.position.set(-6, 3.4, 0); g.add(list.group);
  const cap = card(ctx, 6.4, 3.4, (c, W, H) => { rr(c, W, H, "#1a1308", PAL.gold); c.fillStyle = PAL.gold; c.font = `800 ${H * 0.075}px ${FONT_SANS}`; c.textAlign = "left"; c.fillText("COMMENTARY (rule-based)", 40, H * 0.13); c.fillStyle = PAL.cream; c.font = `600 ${H * 0.1}px ${FONT_SANS}`; c.fillText("Nf3 develops a piece and", 40, H * 0.36); c.fillText("keeps the centre safe.", 40, H * 0.52); c.fillStyle = "rgba(247,242,228,.6)"; c.font = `500 ${H * 0.075}px ${FONT_MONO}`; c.fillText("from a rule, not a language model", 40, H * 0.78); }); cap.group.position.set(4, 3.6, 0); g.add(cap.group);
  const gate = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 10, 36), new THREE.MeshBasicMaterial({ color: col(PAL.red).multiplyScalar(1.4), toneMapped: false })); gate.position.set(-0.8, 3.4, 0.5); g.add(gate); const bad = card(ctx, 2.2, 1.0, (c, W, H) => { rr(c, W, H, "#2a0c10", PAL.red); c.fillStyle = PAL.red; c.font = `800 ${H * 0.4}px ${FONT_MONO}`; c.textAlign = "center"; c.fillText("Qh5??", W / 2, H * 0.64); }); g.add(bad.group);
  const ticks = [0, 1].map((i) => { const a = new THREE.Vector3(-3.7, 3.9 - i * 0.9, 0.2), b = new THREE.Vector3(0.8, 3.9 - i * 0.7, 0.2); const l = curveTube([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.3, 0)), b], PAL.gold, 0.03, 1); g.add(l.mesh); const t = tg(g, "✓", PAL.green, (a.x + b.x) / 2, a.y + 0.7, 0.4, 0.7); return { l, t }; });
  const mw = tg(g, "not on the list: turned away", PAL.red, -0.8, 5.6, 0, 0.55);
  return { group: g, cam: ck(S.dur, [[0, [-1, 3.8, 19], [-1, 3.4, 0], 32, 0.3], [1, [-1, 3.8, 15], [-1, 3.4, 0], 32, 0.3]]), update: (t: number, abs: number) => { list.set(ramp(t, 0.2, 0.8)); cap.set(phase === "write" ? ramp(t, 1.0, 1.8) : 1); cap.group.position.x = 4 + (phase === "write" ? (1 - ramp(t, 1.0, 1.8)) * 3 : 0); const gk = phase === "gate" ? ramp(t, 0.8, 1.4) : 0; gate.visible = phase === "gate"; bad.set(phase === "gate" ? ramp(t, 1.0, 1.5) * (1 - ramp(t, 4.6, 5.4)) : 0); bad.group.position.set(-0.8 + 4 * (1 - easeOutCubic(inv(1.0, 3.6, t))) * (phase === "gate" ? 1 : 0), 3.4 + 0.0, 0.5 + (phase === "gate" ? 0 : 0)); void gk; popScale(mw, phase === "gate" ? ramp(t, 3.6, 4.2) : 0); ticks.forEach((k, i) => { const v = phase === "link" ? ramp(t, 0.4 + i * 0.6, 1.0 + i * 0.6) : 0; k.l.set(v); popScale(k.t, ramp(t, 1.0 + i * 0.6, 1.5 + i * 0.6) * (phase === "link" ? 1 : 0)); }); tick(abs); } };
};
void clamp; void smooth; void glyphCloud; void sig; void sqX; void sqZ; void halo;
