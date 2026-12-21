import * as THREE from "three";
import {
  DataCard, PAL, SceneFn, Slab, at, beam, cardBg, chip, cursorArrow, glowSprite, hex, label, lerp, ph, rrect, S, E, stage, tabFrame, mulberry32,
} from "./film-l02-kit";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";

const wireBox = (w: number, h: number, d: number, color = PAL.cyan, op = 0.9) => new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: hex(color), transparent: true, opacity: op }));
const setLine = (l: THREE.LineSegments, k: number, base = 0.9) => { (l.material as THREE.LineBasicMaterial).opacity = base * k; l.visible = k > 0.004; };

/* =============== G: three ideas, then the process (81.4 - 92.2 s) =============== */
export const sceneConcepts: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -1.6, seed: 51, motes: 150, rim: PAL.violet });
  const words = [["Process", PAL.violet], ["Window", PAL.cyan], ["Scheduler", PAL.blue]] as [string, string][];
  const L = words.map(([t, c]) => { const l = label(t, { size: 0.62, color: PAL.cream, glow: c, px: 120 }); g.add(l.mesh); return l; });
  const rings = words.map(([, c]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: hex(c), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; g.add(m); return m; });
  const halos = words.map(([, c]) => { const h = glowSprite(c, 5, 0); g.add(h); return h; });
  const cubes = [-6, -3, 0, 3, 6].map((x, i) => {
    const grp = new THREE.Group(); const s = i === 2 ? 1 : 0.7;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.0, 2.0), new THREE.MeshPhysicalMaterial({ color: 0x6a7aff, transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1, envMap: ctx.env, depthWrite: false })); grp.add(glass);
    const wf = wireBox(2.6, 2.0, 2.0); grp.add(wf);
    const slab = new Slab(ctx.env, { w: 1.5, h: 1.0, kind: "blank", title: i === 2 ? "A program" : "App", tint: [PAL.blue, PAL.cyan, PAL.violet, PAL.amber, PAL.blue][i], px: 384 }); slab.group.position.z = -0.2; grp.add(slab.group);
    grp.scale.setScalar(s); grp.position.set(x * (i === 2 ? 1 : 1.0), 0.1, 0); g.add(grp); return { grp, glass, wf, slab, i };
  });
  const lm = label("Its own slice of memory", { size: 0.34, color: PAL.cyan, glow: PAL.cyan, px: 80 }); lm.mesh.position.set(0, -0.95, 1.4); g.add(lm.mesh);
  const t21 = S(T, 21), t22 = S(T, 22), t23 = S(T, 23);
  const rise = [t21 + 0.7, t21 + 1.8, t21 + 2.9];
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      L.forEach((l, i) => { const k = ph(abs, rise[i], rise[i] + 0.9); const away = ph(abs, t22 - 0.2, t22 + 0.7); const x = (i - 1) * 3.9; l.mesh.position.set(lerp(x, (i - 1) * 2.4, away), lerp(-1.2, 1.2, k) + away * 1.9, lerp(0, -1, away)); l.mesh.scale.setScalar(lerp(1, 0.45, away)); l.set(k * lerp(1, 0.7, away)); rings[i].position.set(x, lerp(-1.5, -1.45, k), 0); (rings[i].material as THREE.MeshBasicMaterial).opacity = 0.8 * k * (1 - away) * (0.7 + 0.3 * Math.sin(abs * 3 + i)); rings[i].scale.setScalar(0.6 + 0.6 * k); halos[i].position.set(x, 0.2, -0.8); halos[i].material.opacity = 0.5 * k * (1 - away); });
      cubes.forEach((c) => { const k = ph(abs, t22 + c.i * 0.1 - 0.1 + (c.i === 2 ? 0 : 0.3), t22 + 0.8 + c.i * 0.1); c.grp.visible = k > 0.01; c.grp.scale.setScalar((c.i === 2 ? 1 : 0.7) * (0.6 + 0.4 * k)); c.slab.setOpacity(k * (c.i === 2 ? 1 : 0.5)); (c.glass.material as THREE.MeshPhysicalMaterial).opacity = 0.12 * k; const lit = c.i === 2 ? ph(abs, t23, t23 + 0.8) : 0; setLine(c.wf, k * (c.i === 2 ? 0.45 + 0.55 * lit : 0.3)); c.slab.setGlow(lit * 0.5); c.grp.position.y = 0.1 + Math.sin(abs * 0.9 + c.i) * 0.07; });
      lm.set(ph(abs, t23 + 0.4, t23 + 1.0));
    },
  };
};

/* =============== H: scheduler carousel (92.2 - 103.0 s) =============== */
export const sceneScheduler: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -1.3, seed: 61, motes: 130, rim: PAL.blue });
  const N = 8; const R = 3.3;
  const table = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 0.14, 64), new THREE.MeshStandardMaterial({ color: 0x1a1d44, metalness: 0.9, roughness: 0.25, envMap: ctx.env, emissive: hex(PAL.violet), emissiveIntensity: 0.18 })); table.position.y = -0.75; g.add(table);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.04, 8, 96), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0.8, toneMapped: false })); rim.rotation.x = Math.PI / 2; rim.position.y = -0.68; g.add(rim);
  const hub = chip(ctx.env, 0.5); hub.group.position.y = -0.6; g.add(hub.group);
  const slabs = Array.from({ length: N }, (_, i) => { const s = new Slab(ctx.env, { w: 1.5, h: 1.0, kind: (["blank", "files", "term", "edit", "blank", "calc", "blank", "files"] as const)[i], title: "App " + String.fromCharCode(65 + i), tint: [PAL.violet, PAL.amber, PAL.cyan, PAL.blue][i % 4], px: 384 }); const a = (i / N) * Math.PI * 2; s.pose(Math.sin(a) * R, 0.1, Math.cos(a) * R, a); g.add(s.group); return s; });
  const bm = beam(PAL.orange, 0.03); g.add(bm.mesh); const spot = glowSprite(PAL.orange, 2.4, 0.9); g.add(spot);
  const lh = label("The processor", { size: 0.26, px: 72 }); lh.mesh.position.set(0, 0.6, 0.3); g.add(lh.mesh);
  
  const t0 = S(T, 24), tRamp = S(T, 26), tEnd = E(T, 26) - 0.4;
  // cumulative hop count p(t) integrated from t0
  const dt = 1 / 120; const cum: number[] = [0]; for (let t = t0; t < t0 + 13; t += dt) { const rate = 2.6 * Math.pow(9, ph(t, tRamp, tEnd)); cum.push(cum[cum.length - 1] + rate * dt); }
  const pAt = (abs: number) => { const f = Math.max(0, (abs - t0) / dt); const i = Math.min(cum.length - 2, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i); };
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); table.rotation.y = abs * 0.12; hub.pulse(0.6 + 0.4 * Math.sin(abs * 6));
      const on = ph(abs, t0 - 0.2, t0 + 0.8); const p = Math.max(0, pAt(abs)); const cur = Math.floor(p) % N; const frac = p - Math.floor(p);
      const fast = ph(abs, tRamp, tEnd);
      slabs.forEach((s, i) => { const a = (i / N) * Math.PI * 2; s.setOpacity(on); const hopsAgo = ((cur - i + N) % N) + frac; const gl = Math.exp(-hopsAgo * lerp(0.7, 0.45, fast)); s.setGlow(gl * 0.95); s.group.position.y = 0.1 + gl * 0.18; void a; });
      const a = (((cur + 0.0) / N) * Math.PI * 2); const nx = Math.sin(a) * R, nz = Math.cos(a) * R;
      bm.set(0, -0.3, 0, nx, 0.2, nz, on * (1 - 0.55 * fast)); spot.position.set(nx, 0.2, nz + 0.1); spot.material.opacity = 0.9 * on * (1 - 0.6 * fast);
      lh.set(ph(abs, t0 + 0.4, t0 + 1.2));
    },
  };
};

/* =============== I-a: anatomy of a window (103 - 113 s) =============== */
export const sceneAnatomy: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.0, seed: 71, motes: 120 });
  const back = [-4.4, -2.2, 2.6, 4.6].map((x, i) => { const s = new Slab(ctx.env, { w: 2.0, h: 1.3, kind: (["files", "term", "edit", "blank"] as const)[i], title: ["Files", "Terminal", "Editor", "Notes"][i], tint: [PAL.amber, PAL.cyan, PAL.blue, PAL.violet][i], px: 320 }); s.pose(x, 0.3 + (i % 2) * 0.4, -2.2 - (i % 2), x * 0.04); g.add(s.group); return s; });
  const hero = new Slab(ctx.env, { w: 3.6, h: 2.4, kind: "blank", title: "Window", tint: PAL.violet, px: 768 }); g.add(hero.group);
  const outline = wireBox(3.7, 2.5, 0.12, PAL.cyan, 1); g.add(outline);
  const ghosts = [1, 2, 3].map((i) => { const s = new Slab(ctx.env, { w: 3.6, h: 2.4, kind: "blank", tint: PAL.blue, px: 128, faceOp: 0.0, bodyOp: 0.2 }); s.pose(0.18 * i, 0.12 * i, -0.45 * i); g.add(s.group); return s; });
  const lp = label("position", { size: 0.34, color: PAL.cyan, glow: PAL.cyan, px: 80 }), lz = label("size", { size: 0.34, color: PAL.cyan, glow: PAL.cyan, px: 80 }), lk = label("place in the stack", { size: 0.34, color: PAL.orange, glow: PAL.orange, px: 80 });
  lp.mesh.position.set(-3.2, 2.0, 0.3); lz.mesh.position.set(0, -1.75, 0.3); lk.mesh.position.set(3.3, 1.1, -0.4); g.add(lp.mesh, lz.mesh, lk.mesh);
  const bx = beam(PAL.cyan, 0.022), by = beam(PAL.cyan, 0.022), bw = beam(PAL.cyan, 0.022), bh = beam(PAL.cyan, 0.022); [bx, by, bw, bh].forEach((b) => g.add(b.mesh));
  const lt = label("title bar", { size: 0.24, px: 72 }), lb = label("three small buttons", { size: 0.24, px: 72 }); lt.mesh.position.set(1.0, 1.65, 0.3); lb.mesh.position.set(-2.4, 1.65, 0.3); g.add(lt.mesh, lb.mesh);
  const t27 = S(T, 27), t28 = S(T, 28), tPos = at(T, "a position", 28), tSize = at(T, "a size", 28), tPlace = at(T, "a place", 28), tTitle = at(T, "title bar", 27), tBtn = at(T, "three small buttons", 27);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      back.forEach((s, i) => { s.setOpacity(ph(abs, 102.0, 103.0) * 0.55); });
      const step = ph(abs, t27, t27 + 1.1); hero.group.position.set(0, 0.15 + Math.sin(abs * 0.8) * 0.05, lerp(-3, 0, step)); hero.group.rotation.y = 0.12 * (1 - step) + Math.sin(abs * 0.5) * 0.04;
      hero.setOpacity(step); hero.faceMat.opacity = 0.95 * ph(abs, tTitle - 0.2, tTitle + 0.7) * step; hero.setGlow(0.25 * step);
      lt.set(ph(abs, tTitle, tTitle + 0.5) * (1 - ph(abs, t28 - 0.2, t28 + 0.3))); lb.set(ph(abs, tBtn, tBtn + 0.5) * (1 - ph(abs, t28 - 0.2, t28 + 0.3)));
      const o = ph(abs, t28, t28 + 0.8); outline.position.copy(hero.group.position); outline.rotation.copy(hero.group.rotation); setLine(outline, o);
      const k1 = ph(abs, tPos - 0.1, tPos + 0.9), k2 = ph(abs, tSize - 0.1, tSize + 0.9), k3 = ph(abs, tPlace - 0.1, tPlace + 0.9);
      const hz = hero.group.position.z;
      bx.set(-1.8, 1.2, hz, lerp(-1.8, -4.0, k1), 1.2, hz, k1); by.set(-1.8, 1.2, hz, -1.8, lerp(1.2, 2.5, k1), hz, k1);
      lp.set(k1);
      bw.set(-1.8, -1.35, hz + 0.1, lerp(-1.8, 1.8, k2), -1.35, hz + 0.1, k2); bh.set(1.95, -1.2, hz + 0.1, 1.95, lerp(-1.2, 1.2, k2), hz + 0.1, k2); lz.set(k2);
      ghosts.forEach((s, i) => { s.setOpacity(k3 * (1 - i * 0.2)); s.pose(0.2 * (i + 1) * k3, 0.12 * (i + 1) * k3, hz - 0.45 * (i + 1) * k3); }); lk.set(k3);
    },
  };
};

/* =============== I-b: z-order (113 - 123.6 s) =============== */
export const sceneZOrder: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.0, seed: 81, motes: 120, rim: PAL.violet });
  const defs = [{ t: "Back", tint: PAL.blue, kind: "files" }, { t: "Cyan", tint: PAL.cyan, kind: "term" }, { t: "Front", tint: PAL.violet, kind: "blank" }, { t: "Amber", tint: PAL.amber, kind: "edit" }] as const;
  const slabs = defs.map((d) => { const s = new Slab(ctx.env, { w: 3.0, h: 2.0, kind: d.kind, title: d.t === "Back" ? "Back window" : d.t === "Front" ? "Front window" : d.t, tint: d.tint, px: 512 }); g.add(s.group); return s; });
  const cur = cursorArrow(1.3); g.add(cur); const ripple = glowSprite(PAL.orange, 1, 0); g.add(ripple);
  const lf = label("on top", { size: 0.32, color: PAL.cyan, glow: PAL.cyan, px: 80 }); g.add(lf.mesh);
  const t29 = S(T, 29), t30 = S(T, 30), tClick = at(T, "click the back one", 30);
  // initial x offsets so overlap is visible; ranks before / after the click (z = rank * 0.55)
  const X = [-1.4, 0.2, 1.1, 2.6], Yo = [0.5, -0.5, 0.2, 0.9]; const r0 = [0, 1, 2, 3], r1 = [3, 0, 1, 2];
  // before: only slabs 0 and 2 matter (two windows); 1 and 3 join at s30
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const click = ph(abs, tClick + 0.1, tClick + 0.9);
      slabs.forEach((s, i) => {
        const appear = i === 0 || i === 2 ? ph(abs, t29 - 0.1, t29 + 0.8) : ph(abs, t30 - 0.1, t30 + 0.8);
        const rank = lerp(i === 0 ? 0 : i === 2 ? 1 : (i === 1 ? 0 : 2), 0, 0) ;
        const rk = lerp(r0[i], r1[i], click) * 0.55; void rank;
        s.pose(X[i] + Math.sin(abs * 0.4 + i) * 0.03, Yo[i] + (i === 0 ? click * Math.sin(click * Math.PI) * 0.35 : 0), rk - 0.6, 0.0);
        s.setOpacity(appear); s.setGlow(i === 0 ? click * 0.7 : i === 2 ? (1 - click) * 0.7 * (appear > 0.5 ? 1 : 0) : 0);
        s.group.rotation.y = -0.18;
      });
      // pointer glides to the back window, clicks
      const mv = ph(abs, tClick - 1.2, tClick); cur.position.set(lerp(3.6, -1.9, mv), lerp(-0.3, 0.5, mv) + (1 - click) * 0, 1.2); cur.visible = abs > tClick - 1.6 && abs < tClick + 2.2;
      ripple.position.set(-1.9, 0.5, 1.2); const rp = ph(abs, tClick, tClick + 0.6); ripple.scale.setScalar(0.4 + rp * 3); ripple.material.opacity = 0.9 * (1 - rp) * (abs >= tClick ? 1 : 0);
      lf.mesh.position.set(lerp(1.4, -1.4, click), 1.55, 0.5); lf.set(ph(abs, t29 + 0.9, t29 + 1.5));
    },
  };
};

/* =============== I-c: it is bookkeeping - a ledger of numbers (123.6 - 130.5 s) =============== */
export const sceneLedger: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.2, seed: 91, motes: 120 });
  const rowsData = [["Files", 120, 80, 3], ["Terminal", 340, 150, 2], ["Editor", 60, 210, 4], ["Notes", 500, 60, 1], ["Calc", 420, 260, 5]];
  const state = { show: 0, glow: 0 };
  const card = new DataCard(ctx.env, 5.4, 3.3, (c, W, H) => {
    cardBg(c, W, H, PAL.cyan); c.font = `700 ${H * 0.07}px ${FONT_MONO}`; c.fillStyle = PAL.cyan; c.textBaseline = "middle";
    ["window", "x", "y", "z"].forEach((s, i) => c.fillText(s, W * (0.08 + [0, 0.42, 0.6, 0.8][i]), H * 0.11));
    rowsData.forEach((r, i) => { const a = Math.min(1, Math.max(0, state.show * 5.2 - i)); c.globalAlpha = 0.25 + 0.75 * a; c.fillStyle = a > 0.5 ? PAL.cream : "rgba(247,242,228,.5)"; c.fillText(String(r[0]), W * 0.08, H * (0.27 + i * 0.145)); (r.slice(1) as number[]).forEach((v, k) => { c.fillStyle = k === 2 ? PAL.orange : PAL.cream; c.fillText(String(v), W * [0.42, 0.6, 0.8][k], H * (0.27 + i * 0.145)); }); });
    c.globalAlpha = 1; c.strokeStyle = "rgba(34,211,238," + (0.3 + 0.6 * state.glow) + ")"; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.06, H * 0.19); c.lineTo(W * 0.94, H * 0.19); c.stroke();
  }, 768, PAL.cyan); g.add(card.group);
  const slabs = rowsData.map((r, i) => { const s = new Slab(ctx.env, { w: 1.6, h: 1.05, kind: (["files", "term", "edit", "blank", "calc"] as const)[i], title: String(r[0]), tint: [PAL.amber, PAL.cyan, PAL.blue, PAL.violet, PAL.violet][i], px: 320 }); g.add(s.group); return s; });
  const t31 = S(T, 31), t32 = S(T, 32), tBack = E(T, 32) - 1.6;
  const home: [number, number, number][] = [[-4.6, 0.6, 0.5], [-3.0, -0.4, 0.9], [-4.8, -1.2, 0.2], [-3.2, 1.3, -0.2], [-1.9, 0.5, 0.6]];
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); card.group.position.set(1.7, 0.2, 0); card.group.rotation.y = -0.2;
      const fold = ph(abs, t32 + 0.1, t32 + 1.6), unfold = ph(abs, tBack, tBack + 1.2); const k = fold * (1 - unfold);
      state.show = fold * (1 - unfold * 0.0); state.glow = k; card.paint(abs); card.setOpacity(ph(abs, t32 - 0.2, t32 + 0.8));
      slabs.forEach((s, i) => { const row = [2.4 - 4.2 + 0.0, 0, 0]; void row; const rowY = 0.2 + (1.65 - 0.27 * 3.3 - i * 0.145 * 3.3); const tgt: [number, number, number] = [-0.9, rowY + 0.0, 0.2]; const stag = i * 0.1; const kk = ph(abs, t32 + 0.1 + stag, t32 + 1.3 + stag) * (1 - ph(abs, tBack + stag * 0.5, tBack + 1.0 + stag * 0.5)); s.pose(lerp(home[i][0], tgt[0] + 0.6, kk), lerp(home[i][1], tgt[1], kk), lerp(home[i][2], tgt[2], kk), lerp(0.25, -0.2, kk), lerp(1, 0.24, kk)); s.setOpacity(ph(abs, t31 - 0.2 + i * 0.06, t31 + 0.7 + i * 0.06)); s.setGlow(kk * 0.5); });
    },
  };
};

/* =============== J: a window is a box, plus a plain object that records it (130.5 - 148.8 s) =============== */
export const sceneDataWindow: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.4, seed: 101, motes: 130 });
  const frame = tabFrame(ctx.env, 5.6, 3.9, "A browser tab"); frame.group.position.set(-1.6, 0.15, -0.2); g.add(frame.group);
  const win = new Slab(ctx.env, { w: 2.3, h: 1.6, kind: "blank", title: "Window", tint: PAL.violet, px: 640 }); g.add(win.group);
  const state = { x: 140, y: 90, w: 640, h: 420, lines: 0, glow: 0 };
  const fields: [string, () => string][] = [["x", () => String(Math.round(state.x))], ["y", () => String(Math.round(state.y))], ["width", () => String(state.w)], ["height", () => String(state.h)]];
  const card = new DataCard(ctx.env, 3.6, 3.0, (c, W, H) => {
    cardBg(c, W, H, PAL.cyan); c.textBaseline = "middle"; c.font = `700 ${H * 0.085}px ${FONT_MONO}`; c.fillStyle = PAL.cyan; const a0 = Math.min(1, state.lines * 6);
    c.globalAlpha = a0; c.fillText("window = {", W * 0.08, H * 0.12); c.globalAlpha = 1;
    fields.forEach(([k, v], i) => { const a = Math.min(1, Math.max(0, state.lines * 6 - (i + 1))); c.globalAlpha = a; c.fillStyle = PAL.cream; c.fillText(k + ":", W * 0.14, H * (0.3 + i * 0.16)); c.fillStyle = i === 0 ? PAL.orange : PAL.cream; if (i === 0 && state.glow > 0) { c.shadowColor = PAL.orange; c.shadowBlur = 24 * state.glow; } c.fillText(v(), W * 0.5, H * (0.3 + i * 0.16)); c.shadowBlur = 0; });
    c.globalAlpha = Math.min(1, Math.max(0, state.lines * 6 - 5)); c.fillStyle = PAL.cyan; c.fillText("}", W * 0.08, H * 0.94);
  }, 640, PAL.cyan); card.group.position.set(2.9, 0.1, 0.3); card.group.rotation.y = -0.25; g.add(card.group);
  const link = beam(PAL.orange, 0.02); g.add(link.mesh);
  const pieces = new THREE.Group(); win.group.add(pieces);
  const edgeMat = new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, toneMapped: false });
  const edgeBars = [[2.3, 0.04, 0, 0.8], [2.3, 0.04, 0, -0.8], [0.04, 1.6, -1.15, 0], [0.04, 1.6, 1.15, 0]].map(([w, h, x, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), edgeMat.clone()); m.position.set(x, y, 0.05); pieces.add(m); return m; });
  const tbar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.26, 0.05), new THREE.MeshStandardMaterial({ color: 0x3a2f8a, emissive: hex(PAL.violet), emissiveIntensity: 0.8, transparent: true })); tbar.position.set(0, 0.67, 0.05); pieces.add(tbar);
  const btns = [PAL.orange, PAL.amber, PAL.cyan].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: hex(c) })); m.position.set(-0.95 + i * 0.17, 0.67, 0.1); pieces.add(m); return m; });
  const t33 = S(T, 33), t34 = S(T, 34), t35 = S(T, 35), t36 = S(T, 36), t37 = S(T, 37);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      frame.fade(ph(abs, t33 - 0.1, t33 + 0.8));
      const b = ph(abs, t34 - 0.1, t34 + 1.0); const tb = ph(abs, t34 + 0.6, t34 + 1.5); const bt = ph(abs, t34 + 1.4, t34 + 2.2); const face = ph(abs, t34 + 2.0, t34 + 3.0);
      const slide = ph(abs, t36, t37 + 1.4); const px = lerp(-3.2, -1.2, slide) + (1 - ph(abs, t33, t33 + 1)) * 0; state.x = 140 + 300 * slide;
      win.group.position.set(px, 0.0 + Math.sin(abs * 0.8) * 0.04, 0.05); win.setOpacity(ph(abs, t33 + 0.2, t33 + 1.2)); win.faceMat.opacity = 0.95 * face;
      edgeBars.forEach((m, i) => { (m.material as THREE.Material).opacity = b; m.scale.set(i < 2 ? b : 1, i < 2 ? 1 : b, 1); }); tbar.scale.y = Math.max(0.01, tb); (tbar.material as THREE.Material).opacity = tb; tbar.position.y = lerp(0.9, 0.67, tb);
      btns.forEach((m, i) => { const k = ph(abs, t34 + 1.5 + i * 0.12, t34 + 1.9 + i * 0.12); m.scale.setScalar(Math.max(0.001, k)); });
      state.lines = ph(abs, t35, t35 + 4.8) * (1 - 0); state.glow = ph(abs, t36 - 0.2, t36 + 0.4) * (1 - ph(abs, t37 + 1.6, t37 + 2.0)); card.paint(abs); card.setOpacity(ph(abs, t35 - 0.2, t35 + 0.6));
      link.set(card.group.position.x - 1.4, 0.95, 0.3, win.group.position.x + 1.15, 0.7, 0.2, ph(abs, t37, t37 + 0.6) * (0.5 + 0.5 * Math.sin(abs * 6)) * (1 - ph(abs, t37 + 1.8, t37 + 2.2)));
    },
  };
};

/* =============== K: stacking is just a counter (148.8 - 165.6 s) =============== */
export const sceneZStack: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.2, seed: 111, motes: 130, rim: PAL.violet });
  const state = { next: 6 };
  const nums = [1, 2, 3, 4, 5]; const tints = [PAL.blue, PAL.violet, PAL.cyan, PAL.amber, PAL.blue];
  const slabs = nums.map((n, i) => { const s = new Slab(ctx.env, { w: 2.0, h: 1.35, kind: "blank", title: "Window", num: String(n), tint: tints[i], px: 448 }); g.add(s.group); return s; });
  const card = new DataCard(ctx.env, 2.6, 1.5, (c, W, H) => { cardBg(c, W, H, PAL.orange); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = PAL.cyan; c.font = `700 ${H * 0.17}px ${FONT_MONO}`; c.fillText("next z", W / 2, H * 0.28); c.fillStyle = PAL.cream; c.font = `800 ${H * 0.5}px ${FONT_SANS}`; c.fillText(String(state.next), W / 2, H * 0.68); }, 384, PAL.orange); g.add(card.group);
  const cur = cursorArrow(1.2); g.add(cur);
  const lbls = [1, 3, 4, 5, 6].map((n) => { const l = label(String(n), { size: 0.5, color: PAL.cream, glow: PAL.orange, px: 100 }); g.add(l.mesh); return l; });
  const t38 = S(T, 38), t39 = S(T, 39), t40 = S(T, 40), t41 = S(T, 41), tFocus = at(T, "you focus", 39);
  const row: [number, number, number][] = [[-4.2, 0.0, 0.2], [-2.1, 0.4, -0.4], [0, -0.1, 0.5], [2.1, 0.45, -0.2], [4.2, 0.0, 0.3]];
  let repainted = false;
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const ev = ph(abs, tFocus + 0.4, tFocus + 1.2); const toStack = ph(abs, t40 + 0.1, t40 + 1.5);
      if (abs > tFocus + 0.55 && !repainted) { slabs[1].repaint({ num: "6" }); repainted = true; } else if (abs <= tFocus + 0.55 && repainted) { slabs[1].repaint({ num: "2" }); repainted = false; }
      state.next = abs > tFocus + 0.55 ? 7 : 6;
      const order = [0, 2, 3, 4, 1]; // by number: 1,3,4,5,6
      slabs.forEach((s, i) => {
        const rk = order.indexOf(i); const sx = 0, sy = 0.0, sz = rk * 0.95 - 1.9;
        const rowP = row[i]; const raise = i === 1 ? ev * Math.sin(Math.min(1, ev) * Math.PI * 0.5) : 0;
        const x = lerp(rowP[0], sx, toStack), y = lerp(rowP[1] + (i === 1 ? raise * 0.9 : 0), sy, toStack), z = lerp(rowP[2] + (i === 1 ? raise * 0.9 : 0), sz, toStack);
        s.pose(x, y, z, lerp(0, 0, toStack)); s.setOpacity(ph(abs, t38 - 0.1 + i * 0.08, t38 + 0.7 + i * 0.08)); const sweep = ph(abs, t41 + rk * 0.55, t41 + rk * 0.55 + 0.4) * (1 - ph(abs, t41 + rk * 0.55 + 0.7, t41 + rk * 0.55 + 1.1)); s.setGlow((i === 1 ? ev * (1 - toStack) * 0.7 : 0) + sweep * 0.9);
      });
      card.group.position.set(lerp(0.0, 4.2, toStack), lerp(2.15, 2.0, toStack), lerp(-0.2, -2.0, toStack)); card.setOpacity(ph(abs, t38, t38 + 0.8)); card.paint(abs);
      const cv = ph(abs, tFocus - 0.8, tFocus + 0.4); cur.position.set(lerp(3.0, row[1][0] + 0.2, cv), lerp(-1.4, row[1][1] - 0.1, cv), 1.2); cur.visible = abs > tFocus - 1.0 && abs < tFocus + 1.2;
      lbls.forEach((l, k) => { const idx = order[k]; const s = slabs[idx]; l.mesh.rotation.y = Math.PI / 2; l.mesh.position.set(1.4, 0.95, s.group.position.z); l.set(toStack * ph(abs, t40 + 0.8 + k * 0.1, t40 + 1.4 + k * 0.1)); });
    },
  };
};

/* =============== L/P: snapping a window to half the screen (generic) =============== */
export type SnapEv = { t: number; side: "left" | "right" | "free" };
export const makeSnap = (cfg: { events: (T: import("../types").Timeline) => SnapEv[]; startAbs: (T: import("../types").Timeline) => number; band?: boolean; restore?: boolean; tint?: string }): SceneFn => (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -3.2, seed: 121, motes: 120 }); const tint = cfg.tint ?? PAL.violet;
  const DW = 8, DH = 4.5;
  const desk = new Slab(ctx.env, { w: DW, h: DH, kind: "blank", tint: PAL.blue, faceOp: 0, bodyOp: 0.35, px: 128, thick: 0.1 }); g.add(desk.group);
  const wp = (() => { const c = document.createElement("canvas"); c.width = 640; c.height = 360; const x = c.getContext("2d")!; const gr = x.createLinearGradient(0, 0, 640, 360); gr.addColorStop(0, PAL.violet); gr.addColorStop(0.55, PAL.blue); gr.addColorStop(1, PAL.cyan); x.fillStyle = gr; x.fillRect(0, 0, 640, 360); x.fillStyle = "rgba(13,12,17,0.55)"; x.fillRect(0, 0, 640, 360); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.08, DH - 0.08), new THREE.MeshBasicMaterial({ map: wp, transparent: true, toneMapped: false })); wall.position.z = 0.056; g.add(wall);
  const bar = new Slab(ctx.env, { w: DW - 0.1, h: 0.3, kind: "dock", px: 512, tint: PAL.violet }); bar.pose(0, DH / 2 - 0.2, 0.12); g.add(bar.group);
  const dock = new Slab(ctx.env, { w: 3.4, h: 0.5, kind: "dock", px: 512 }); dock.pose(0, -DH / 2 + 0.34, 0.14); g.add(dock.group);
  const win = new Slab(ctx.env, { w: 3, h: 2, kind: "blank", title: "Window", tint, px: 640 }); g.add(win.group);
  const ghost = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.add(ghost);
  const gEdge = wireBox(1, 1, 0.01, PAL.cyan, 1); g.add(gEdge);
  const bandL = new THREE.Mesh(new THREE.PlaneGeometry(0.1, DH - 0.6), new THREE.MeshBasicMaterial({ color: hex(PAL.orange), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false })); bandL.position.set(-DW / 2 + 0.05, 0, 0.2); g.add(bandL);
  const bandR = bandL.clone(); bandR.material = (bandL.material as THREE.MeshBasicMaterial).clone(); bandR.position.x = DW / 2 - 0.05; g.add(bandR);
  const l16 = label("16 px", { size: 0.3, color: PAL.orange, glow: PAL.orange, px: 80 }); l16.mesh.position.set(-DW / 2 - 0.8, 1.2, 0.3); g.add(l16.mesh);
  const lr = label("restoreRect", { size: 0.26, color: PAL.cyan, glow: PAL.cyan, px: 72 }); lr.mesh.position.set(-DW / 2 + 1.4, -1.9, 0.5); g.add(lr.mesh);
  const state = { x: 120, w: 480, snapped: "none", showRestore: false, orig: 480, flash: 0 };
  const card = new DataCard(ctx.env, 2.9, cfg.restore ? 2.4 : 2.0, (c, W, H) => {
    cardBg(c, W, H, PAL.cyan); c.textBaseline = "middle"; c.font = `700 ${H * 0.1}px ${FONT_MONO}`; const rows: [string, string][] = [["x", String(Math.round(state.x))], ["width", String(Math.round(state.w))], ["snapped", state.snapped]]; if (cfg.restore) rows.push(["restoreRect", state.showRestore ? "w: " + state.orig : "-"]);
    rows.forEach(([k, v], i) => { c.fillStyle = PAL.cyan; c.fillText(k, W * 0.07, H * (0.17 + i * (cfg.restore ? 0.22 : 0.27))); c.fillStyle = i === 2 ? PAL.orange : PAL.cream; c.fillText(v, W * 0.5, H * (0.17 + i * (cfg.restore ? 0.22 : 0.27))); });
  }, 512, PAL.cyan); card.group.position.set(DW / 2 + 2.0, 0.6, 0.4); card.group.rotation.y = -0.3; g.add(card.group);
  const evs = cfg.events(T).slice().sort((a, b) => a.t - b.t); const t0 = cfg.startAbs(T);
  const half = (side: "left" | "right") => ({ cx: (side === "left" ? -1 : 1) * DW / 4, cy: -0.05, w: DW / 2 - 0.06, h: DH - 0.9 });
  const orig = { cx: -0.3, cy: 0.2, w: 3.0, h: 2.0 };
  const rectAt = (abs: number) => {
    let cur = { ...orig }; let snapped = "none"; let ghostK = 0; let ghostSide: "left" | "right" = "left"; let near = 0; let restoreSaved = false;
    for (const ev of evs) {
      const tgt = ev.side === "free" ? { ...orig } : half(ev.side); const edgeX = ev.side === "right" ? DW / 2 - cur.w / 2 : -DW / 2 + cur.w / 2;
      const a = ev.t - 1.4, rel = ev.t, end = ev.t + 0.55;
      if (abs < a) break;
      if (abs < rel) { const d = ph(abs, a, rel - 0.1); if (ev.side === "free") return { r: { cx: lerp(cur.cx, cur.cx + (cur.cx < 0 ? 0.6 : -0.6), d), cy: cur.cy, w: cur.w, h: cur.h }, snapped, ghostK, ghostSide, near, restoreSaved }; return { r: { cx: lerp(cur.cx, edgeX, d), cy: lerp(cur.cy, 0.2, d), w: cur.w, h: cur.h }, snapped, ghostK: ph(abs, rel - 1.0, rel - 0.6), ghostSide: ev.side as "left" | "right", near: ph(abs, rel - 0.8, rel - 0.4), restoreSaved }; }
      const e = ph(abs, rel, end); const fromCx = ev.side === "free" ? cur.cx + (cur.cx < 0 ? 0.6 : -0.6) : edgeX;
      const r = { cx: lerp(fromCx, tgt.cx, e), cy: lerp(ev.side === "free" ? cur.cy : 0.2, tgt.cy, e), w: lerp(cur.w, tgt.w, e), h: lerp(cur.h, tgt.h, e) };
      if (abs < end + 0.01) return { r, snapped: ev.side === "free" ? "none" : ev.side, ghostK: ev.side === "free" ? 0 : 1 - ph(abs, rel, rel + 0.3), ghostSide: ev.side === "free" ? "left" as const : ev.side, near: 0, restoreSaved: true };
      cur = tgt; snapped = ev.side === "free" ? "none" : ev.side; restoreSaved = ev.side !== "free";
    }
    return { r: cur, snapped, ghostK, ghostSide, near, restoreSaved };
  };
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const k = ph(abs, t0 - 0.4, t0 + 0.6);
      desk.setOpacity(k); wall.material.opacity = k; bar.setOpacity(k); dock.setOpacity(k);
      const { r, snapped, ghostK, ghostSide, near, restoreSaved } = rectAt(abs);
      win.group.position.set(r.cx, r.cy, 0.3); win.group.scale.set(r.w / 3, r.h / 2, 1); win.setOpacity(k);
      const hf = half(ghostSide); ghost.position.set(hf.cx, hf.cy, 0.18); ghost.scale.set(hf.w, hf.h, 1); (ghost.material as THREE.MeshBasicMaterial).opacity = 0.22 * ghostK; ghost.visible = ghostK > 0.01; gEdge.position.copy(ghost.position); gEdge.scale.set(hf.w, hf.h, 1); setLine(gEdge, ghostK);
      const bandOn = cfg.band ? Math.max(near, ghostK) : 0; (bandL.material as THREE.MeshBasicMaterial).opacity = 0.9 * bandOn * (ghostSide === "left" ? 1 : 0); (bandR.material as THREE.MeshBasicMaterial).opacity = 0.9 * bandOn * (ghostSide === "right" ? 1 : 0); bandL.visible = bandR.visible = bandOn > 0.01;
      l16.mesh.position.x = (ghostSide === "left" ? -1 : 1) * (DW / 2 + 0.9); l16.set(bandOn);
      state.x = (r.cx - r.w / 2 + DW / 2) * 160; state.w = r.w * 160; state.snapped = snapped; state.showRestore = restoreSaved; state.orig = Math.round(orig.w * 160);
      lr.set(cfg.restore && restoreSaved ? 1 : 0);
      card.paint(abs); card.setOpacity(ph(abs, t0, t0 + 1));
    },
  };
};
void rrect; void chip; void mulberry32;
