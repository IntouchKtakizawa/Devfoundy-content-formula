import * as THREE from "three";
import { DataCard, PAL, SceneFn, Slab, at, beam, cardBg, chip, diskDrive, fader, glowSprite, hex, label, lerp, miniDesk, mulberry32, ph, ramStick, rrect, S, E, stage } from "./film-l02-kit";
import { foundyDesk } from "./film-l02-scenes-c2";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";

const wireBox = (w: number, h: number, d: number, color = PAL.cyan, op = 0.9) => new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: hex(color), transparent: true, opacity: op }));

/* =============== U: what it cannot do - a glass wall in front of real files, processes, hardware (336.9 - 350.5 s) =============== */
export const sceneWall: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.6, seed: 221, motes: 160, rim: PAL.blue });
  const wall = new Slab(ctx.env, { w: 15, h: 6.2, kind: "blank", tint: PAL.cyan, faceOp: 0, bodyOp: 0.16, px: 128, thick: 0.12 }); wall.group.position.set(0, 0.4, -1.4); g.add(wall.group);
  const wedge = wireBox(15, 6.2, 0.12, PAL.cyan, 0.7); wedge.position.copy(wall.group.position); g.add(wedge);
  const behind = new THREE.Group(); g.add(behind);
  const disk = diskDrive(ctx.env, 2.0); disk.group.position.set(3.6, -0.6, -5); disk.group.rotation.x = 0.4; behind.add(disk.group);
  const ch = [[-3.2, -1.2, -5.5, 0.55], [-0.6, -1.4, -6.5, 0.4], [-5.8, -1.0, -6, 0.45]].map(([x, y, z, s]) => { const c = chip(ctx.env, s); c.group.position.set(x, y, z); behind.add(c.group); return c; });
  const ram = ramStick(ctx.env, 1.0); ram.group.position.set(0.8, -0.9, -4.6); ram.group.rotation.y = 0.3; behind.add(ram.group);
  const procs = [0, 1, 2, 3].map((i) => { const s = new Slab(ctx.env, { w: 1.1, h: 0.75, kind: "blank", title: "process", tint: PAL.violet, px: 256 }); s.pose(-5.0 + i * 2.6, 1.8 - (i % 2) * 0.6, -6.5 - (i % 2)); behind.add(s.group); return s; });
  const setBehind = fader(behind);
  const desk = foundyDesk(ctx.env, 4.2); desk.group.position.set(-2.6, 0.2, 1.4); g.add(desk.group);
  const bm = [0, 1].map(() => beam(PAL.orange, 0.03)); bm.forEach((b) => g.add(b.mesh)); const sp = [0, 1].map(() => glowSprite(PAL.orange, 1.2, 0)); sp.forEach((s) => g.add(s));
  const lr = label("Your real files", { size: 0.32, px: 80 }); lr.mesh.position.set(3.6, 0.9, -4.8); g.add(lr.mesh);
  const lp = label("Real processes", { size: 0.28, px: 72 }); lp.mesh.position.set(-1.6, 2.2, -6); g.add(lp.mesh);
  const lh = label("Real hardware", { size: 0.28, px: 72 }); lh.mesh.position.set(-1.6, -2.1, -5.2); g.add(lh.mesh);
  const t76 = S(T, 76), t77 = S(T, 77), t78 = S(T, 78), t79 = S(T, 79), tEight = at(T, "eight small", 79);
  const term = new DataCard(ctx.env, 3.6, 2.4, (c, W, H, t) => { cardBg(c, W, H, PAL.cyan); c.textBaseline = "middle"; c.font = `600 ${H * 0.07}px ${FONT_MONO}`; c.fillStyle = PAL.green; const lines = ["$ tree", "/", "|-- docs", "|-- pics", "`-- notes", "$ _"]; const n = Math.floor(Math.min(1, Math.max(0, (t - t79 - 0.3) / 2.2)) * lines.length); lines.slice(0, n).forEach((l, i) => c.fillText(l, W * 0.08, H * (0.12 + i * 0.14))); c.fillStyle = PAL.cream; c.font = `700 ${H * 0.058}px ${FONT_SANS}`; c.globalAlpha = 0.8; c.fillText("foundysh \u00b7 its own pretend filesystem", W * 0.08, H * 0.95); }, 640, PAL.cyan);
  term.group.position.set(-0.4, 0.9, 2.2); g.add(term.group);
  const tiles = ["F", ">_", "Aa", "+", "~", "*", "S", "T"].map((ic, i) => { const s = new Slab(ctx.env, { w: 0.82, h: 0.82, kind: "tile", icon: ic, title: ["Files", "Terminal", "Editor", "Calc", "Monitor", "Settings", "Snake", "Tasks"][i], tint: [PAL.amber, PAL.cyan, PAL.blue, PAL.violet, PAL.green, PAL.blue, PAL.green, PAL.orange][i], px: 256 }); g.add(s.group); return s; });
  const l8 = label("Eight small apps", { size: 0.32, color: PAL.orange, glow: PAL.orange, px: 80 }); l8.mesh.position.set(0, -0.9, 2.4); g.add(l8.mesh);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const k = ph(abs, t76, t76 + 1.0); wall.setOpacity(k); wedge.visible = k > 0.01; (wedge.material as THREE.LineBasicMaterial).opacity = 0.7 * k;
      const deskOut = ph(abs, t79 - 0.2, t79 + 0.8); desk.fade(k * (1 - deskOut)); desk.group.position.y = 0.2 + Math.sin(abs * 0.7) * 0.05; disk.plate.rotation.y = abs * 0.5;
      const bk = ph(abs, t77 - 0.2, t77 + 0.9); const dim = 0.4 * bk * (1 - 0.6 * ph(abs, t79, t79 + 1.0)); setBehind(dim); lr.set(ph(abs, t77 + 0.6, t77 + 1.2) * (1 - deskOut)); lp.set(ph(abs, t78 + 0.2, t78 + 0.8) * (1 - deskOut)); lh.set(ph(abs, t78 + 0.6, t78 + 1.2) * (1 - deskOut));
      bm.forEach((b, i) => { const per = 1.5; const u = ((abs - t77 - 0.4 - i * 0.7) % per) / per; const on = abs > t77 + 0.4 && abs < t79 ? 1 : 0; const x0 = -1.4, z0 = 1.2; const z = lerp(z0, -1.15, Math.min(1, Math.max(0, u) * 1.5)); b.set(x0 + i * 0.4, 0.2 - i * 0.5, z0, lerp(x0, 1.4, Math.min(1, Math.max(0, u) * 1.5)) + i * 0.4, lerp(0.2 - i * 0.5, 0.2 - i * 0.5, 1), z, on * (u >= 0 ? 1 : 0)); sp[i].position.set(1.4 + i * 0.4, 0.2 - i * 0.5, -1.15); sp[i].material.opacity = 0.9 * (u > 0.65 && u < 0.95 && on ? 1 : 0); });
      term.paint(abs); term.setOpacity(ph(abs, t79 - 0.1, t79 + 0.7)); term.group.rotation.y = -0.12 + Math.sin(abs * 0.4) * 0.03;
      tiles.forEach((s, i) => { const a = ph(abs, tEight + i * 0.14, tEight + 0.6 + i * 0.14); s.pose(lerp(-6, -3.7 + i * 1.05, a), lerp(-3, -1.9, a) + Math.sin(abs * 1.5 + i) * 0.04, 2.2); s.setOpacity(a); }); l8.set(ph(abs, tEight + 0.4, tEight + 1.0)); l8.mesh.position.y = -1.0;
      ch.forEach((c) => c.pulse(0.3));
    },
  };
};

/* =============== V: a small model of a desktop (350.5 - 359.1 s) =============== */
export const sceneModel: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -1.6, seed: 231, motes: 180, rim: PAL.violet });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.25, 48), new THREE.MeshStandardMaterial({ color: 0x1a1d44, metalness: 0.9, roughness: 0.25, envMap: ctx.env, emissive: hex(PAL.violet), emissiveIntensity: 0.25 })); ped.position.y = -1.2; g.add(ped);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.03, 8, 80), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.07; g.add(ring);
  const desk = foundyDesk(ctx.env, 3.4); desk.group.position.y = 0.4; g.add(desk.group);
  const halo = glowSprite(PAL.violet, 9, 0.2); halo.position.set(0, 0.4, -1.2); g.add(halo);
  const lm = label("A model, a small one", { size: 0.36, color: PAL.cream, glow: PAL.orange, px: 90 }); lm.mesh.position.set(0, 2.5, 0.6); g.add(lm.mesh);
  const t80 = S(T, 80), t81 = S(T, 81);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const k = ph(abs, t80 - 0.1, t80 + 1.0); desk.fade(k); desk.group.rotation.y = abs * 0.45; desk.group.position.y = 0.4 + Math.sin(abs * 0.9) * 0.06; desk.group.scale.setScalar(0.7 + 0.3 * k);
      const br = ph(abs, t81, t81 + 1.5); halo.material.opacity = 0.2 + 0.45 * br; (ring.material as THREE.MeshBasicMaterial).opacity = 1; ring.scale.setScalar(1 + 0.04 * Math.sin(abs * 2)); desk.parts.forEach((p) => p.setGlow(0.1 + 0.35 * br)); lm.set(0);
    },
  };
};

/* =============== W/X: a wall of text becomes four small ideas, then one small object (359.1 - 380.1 s) =============== */
export const sceneMakeSmall: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -3.0, seed: 241, motes: 140, rim: PAL.blue });
  const c = document.createElement("canvas"); c.width = 2048; c.height = 640; const x = c.getContext("2d")!; x.fillStyle = "rgba(10,10,24,0.0)"; x.fillRect(0, 0, c.width, c.height);
  const words = ["function", "kernel", "irq", "mutex", "buffer", "struct", "return", "0x7f", "while", "inode", "page", "queue", "lock", "driver", "if", "sched", "signal", "mmap", "ptr", "void"]; const rnd = mulberry32(5);
  x.font = `600 22px ${FONT_MONO}`; for (let r = 0; r < 26; r++) { let cx = 14; const y = 24 + r * 24; while (cx < c.width - 120) { const w = words[Math.floor(rnd() * words.length)]; x.fillStyle = rnd() < 0.12 ? "rgba(139,92,246,0.9)" : "rgba(180,190,255,0.55)"; x.fillText(w, cx, y); cx += x.measureText(w).width + 16; } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const wallMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false }); const wallM = new THREE.Mesh(new THREE.PlaneGeometry(48, 15), wallMat); wallM.position.set(0, 1.5, -8); g.add(wallM);
  const sc = { n: 0 };
  const mk = (w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, tint: string) => new DataCard(ctx.env, w, h, draw, 384, tint);
  const cards = [
    mk(2.6, 2.0, (c, W, H) => { cardBg(c, W, H, PAL.cyan); c.fillStyle = PAL.cyan; c.font = `700 ${H * 0.1}px ${FONT_MONO}`; c.textBaseline = "middle"; ["{", "  x: 120", "  y: 80", "  z: 7", "}"].forEach((l, i) => c.fillText(l, W * 0.1, H * (0.2 + i * 0.16))); }, PAL.cyan),
    mk(2.6, 2.0, (c, W, H) => { cardBg(c, W, H, PAL.orange); c.fillStyle = PAL.cream; c.font = `800 ${H * 0.5}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("7", W / 2, H * 0.55); c.fillStyle = PAL.orange; c.font = `700 ${H * 0.09}px ${FONT_MONO}`; c.fillText("counter", W / 2, H * 0.9); }, PAL.orange),
    mk(2.6, 2.0, (c, W, H) => { cardBg(c, W, H, PAL.violet); const N: [number, number][] = [[0.5, 0.2], [0.25, 0.5], [0.75, 0.5], [0.12, 0.8], [0.38, 0.8]]; c.strokeStyle = PAL.cyan; c.lineWidth = 4; [[0, 1], [0, 2], [1, 3], [1, 4]].forEach(([a, b]) => { c.beginPath(); c.moveTo(W * N[a][0], H * N[a][1]); c.lineTo(W * N[b][0], H * N[b][1]); c.stroke(); }); N.forEach(([px, py]) => { c.fillStyle = PAL.violet; c.beginPath(); c.arc(W * px, H * py, W * 0.055, 0, 7); c.fill(); }); }, PAL.violet),
    mk(2.6, 2.0, (c, W, H) => { cardBg(c, W, H, PAL.blue); c.font = `700 ${H * 0.12}px ${FONT_MONO}`; c.textAlign = "center"; c.textBaseline = "middle"; ["12", "+", "3", "\u00d7", "1"].forEach((t, i) => { c.fillStyle = i % 2 ? PAL.orange : PAL.cream; c.fillText(t, W * (0.12 + i * 0.19), H * 0.35); }); c.strokeStyle = PAL.cyan; c.lineWidth = 3; c.beginPath(); c.moveTo(W * 0.3, H * 0.5); c.lineTo(W * 0.5, H * 0.75); c.lineTo(W * 0.7, H * 0.5); c.stroke(); }, PAL.blue),
  ]; cards.forEach((d) => g.add(d.group));
  const names = ["object", "counter", "tree", "parser"]; const nl = names.map((n) => { const l = label(n, { size: 0.28, color: PAL.cyan, glow: PAL.cyan, px: 72 }); g.add(l.mesh); return l; });
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x3a2f8a, emissive: hex(PAL.violet), emissiveIntensity: 1.6, metalness: 0.5, roughness: 0.15, envMap: ctx.env, transparent: true }); const orb = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.9, 4, 0.22), orbMat); g.add(orb);
  const oh = glowSprite(PAL.orange, 3.2, 0); g.add(oh); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.015, 8, 64), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0, toneMapped: false })); g.add(ring);
  const t82 = S(T, 82), t83 = S(T, 83), t84 = S(T, 84), t85 = S(T, 85), t86 = S(T, 86);
  const spots: [number, number, number][] = [[-3.4, 0.7, 0], [-1.15, -0.5, 0.4], [1.15, 0.7, 0.2], [3.4, -0.4, 0]];
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const wk = ph(abs, t82 - 0.2, t82 + 0.8) * (1 - 0.82 * ph(abs, t83, t83 + 1.5)) * (1 - ph(abs, t84 + 1.0, t84 + 2.5)); wallMat.opacity = 0.8 * wk; wallM.visible = wk > 0.005; wallM.position.z = -8 - (abs - t82) * 0.6;
      const gather = ph(abs, t84 + 0.2, t84 + 2.2);
      cards.forEach((d, i) => { const a = ph(abs, t83 + 0.1 + i * 0.28, t83 + 0.9 + i * 0.28); const sp = spots[i]; d.group.position.set(lerp(sp[0], 0, gather), lerp(sp[1], 0.2, gather) + Math.sin(abs * 0.9 + i) * 0.06, lerp(sp[2], 0, gather)); d.group.scale.setScalar(lerp(1, 0.12, gather)); d.setOpacity(a * (1 - ph(abs, t84 + 1.6, t84 + 2.3))); nl[i].mesh.position.set(sp[0], sp[1] - 1.35, sp[2]); nl[i].set(a * (1 - gather)); });
      const o = ph(abs, t84 + 1.5, t84 + 2.6); orb.visible = o > 0.01; orb.scale.setScalar(Math.max(0.001, o)); orb.position.set(0, 0.2 + Math.sin(abs * 1.2) * 0.07, 0); orb.rotation.y = abs * 0.5; orb.rotation.x = abs * 0.3; orbMat.opacity = o; oh.position.copy(orb.position); oh.material.opacity = 0.7 * o; ring.position.copy(orb.position); ring.rotation.x = Math.PI / 2 + abs * 0.4; (ring.material as THREE.MeshBasicMaterial).opacity = 0.8 * ph(abs, t85, t85 + 1.0) * (1 - ph(abs, t86 - 0.5, t86 + 0.5));
      void sc;
    },
  };
};

/* =============== Y: the final view pulls back through layers of glass, then three ideas light up (380.1 - 392.4 s) =============== */
export const sceneFinal: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -3.2, seed: 251, motes: 170, rim: PAL.violet });
  const desk = foundyDesk(ctx.env, 5.6); g.add(desk.group);
  const plates = [3.2, 6.0, 8.8, 11.6, -2.5, -5.0].map((z) => { const s = new Slab(ctx.env, { w: 13, h: 7.4, kind: "blank", tint: [PAL.violet, PAL.blue, PAL.cyan][Math.abs(Math.round(z)) % 3], faceOp: 0, bodyOp: 0.12, px: 128, thick: 0.08 }); s.group.position.set(0, 0.2, z); g.add(s.group); const e = wireBox(13, 7.4, 0.08, PAL.cyan, 0.45); e.position.copy(s.group.position); g.add(e); return { s, e }; });
  const mk = (draw: (c: CanvasRenderingContext2D, W: number, H: number, lit: number) => void, tint: string, pos: [number, number, number]) => { const state = { lit: 0 }; const d = new DataCard(ctx.env, 2.5, 1.9, (c, W, H) => draw(c, W, H, state.lit), 384, tint); d.group.position.set(...pos); g.add(d.group); return { d, state }; };
  const obj = mk((c, W, H, l) => { cardBg(c, W, H, l > 0.5 ? PAL.orange : PAL.cyan); c.fillStyle = PAL.cream; c.font = `700 ${H * 0.1}px ${FONT_MONO}`; c.textBaseline = "middle"; ["{ x, y,", "  width, height,", "  z, snapped }"].forEach((t, i) => c.fillText(t, W * 0.08, H * (0.28 + i * 0.22))); }, PAL.cyan, [-4.6, 1.5, 0.6]);
  const cnt = mk((c, W, H, l) => { cardBg(c, W, H, l > 0.5 ? PAL.orange : PAL.cyan); c.fillStyle = PAL.cream; c.font = `800 ${H * 0.5}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("7", W / 2, H * 0.5); c.fillStyle = PAL.cyan; c.font = `700 ${H * 0.1}px ${FONT_MONO}`; c.fillText("counter", W / 2, H * 0.88); }, PAL.cyan, [4.6, 1.7, 0.6]);
  const tre = mk((c, W, H, l) => { cardBg(c, W, H, l > 0.5 ? PAL.orange : PAL.cyan); const N: [number, number][] = [[0.5, 0.22], [0.28, 0.55], [0.72, 0.55], [0.14, 0.85], [0.42, 0.85]]; c.strokeStyle = PAL.cyan; c.lineWidth = 4; [[0, 1], [0, 2], [1, 3], [1, 4]].forEach(([a, b]) => { c.beginPath(); c.moveTo(W * N[a][0], H * N[a][1]); c.lineTo(W * N[b][0], H * N[b][1]); c.stroke(); }); N.forEach(([px, py]) => { c.fillStyle = PAL.violet; c.beginPath(); c.arc(W * px, H * py, W * 0.05, 0, 7); c.fill(); }); }, PAL.cyan, [4.4, -1.6, 0.6]);
  const t86 = S(T, 86), t87 = S(T, 87); const tObj = at(T, "plain object", 87), tCnt = at(T, "a counter", 87), tTree = at(T, "or a tree", 87);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); desk.fade(ph(abs, t86 - 0.1, t86 + 0.9)); desk.group.rotation.y = Math.sin(abs * 0.25) * 0.12; desk.group.position.y = 0.1 + Math.sin(abs * 0.6) * 0.05;
      plates.forEach(({ s, e }, i) => { const k = ph(abs, t86 - 0.2 + i * 0.1, t86 + 0.8 + i * 0.1); s.setOpacity(k); (e.material as THREE.LineBasicMaterial).opacity = 0.45 * k; });
      const set = [[obj, tObj], [cnt, tCnt], [tre, tTree]] as const; set.forEach(([o, tt], i) => { const a = ph(abs, t87 - 0.2 + i * 0.1, t87 + 0.6 + i * 0.1); o.state.lit = ph(abs, tt, tt + 0.3) * (1 - ph(abs, tt + 1.6, tt + 2.2)); o.d.paint(abs); o.d.setOpacity(a * (0.55 + 0.45 * o.state.lit)); o.d.group.scale.setScalar(1 + 0.15 * o.state.lit); o.d.group.position.y += (0) ; });
    },
  };
};

/* =============== Z: start with one window (392.4 - end) =============== */
export const sceneEnd: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.2, seed: 261, motes: 120, rim: PAL.violet });
  const card = new DataCard(ctx.env, 4.4, 2.9, (c, W, H, t) => { c.clearRect(0, 0, W, H); const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "rgba(26,28,70,0.9)"); bg.addColorStop(1, "rgba(10,11,30,0.92)"); rrect(c, 2, 2, W - 4, H - 4, W * 0.04); c.fillStyle = bg; c.fill(); c.lineWidth = 4; const eg = c.createLinearGradient(0, 0, W, 0); eg.addColorStop(0, PAL.violet); eg.addColorStop(1, PAL.cyan); c.strokeStyle = eg; c.stroke(); c.fillStyle = "rgba(255,255,255,0.07)"; rrect(c, 6, 6, W - 12, H * 0.13, W * 0.03); c.fill(); [PAL.orange, PAL.amber, PAL.cyan].forEach((cc, i) => { c.beginPath(); c.arc(W * 0.06 + i * W * 0.045, H * 0.07 + 3, H * 0.025, 0, 7); c.fillStyle = cc; c.fill(); }); const on = Math.floor(t * 1.8) % 2 === 0; if (on) { c.fillStyle = PAL.orange; c.shadowColor = PAL.orange; c.shadowBlur = 24; c.fillRect(W * 0.08, H * 0.3, W * 0.022, H * 0.1); c.shadowBlur = 0; } }, 768, PAL.violet);
  g.add(card.group); const halo = glowSprite(PAL.violet, 10, 0.3); halo.position.set(0, 0, -1.2); g.add(halo);
  const t88 = S(T, 88);
  return { group: g, update: (abs) => { st.motesUpdate(abs); card.paint(abs); card.setOpacity(ph(abs, t88 - 0.2, t88 + 0.9)); card.group.position.y = Math.sin(abs * 0.6) * 0.05; card.group.rotation.y = Math.sin(abs * 0.3) * 0.06; halo.material.opacity = 0.15 + 0.15 * ph(abs, t88, t88 + 2); } };
};
void chip; void E; void miniDesk; void beam;
