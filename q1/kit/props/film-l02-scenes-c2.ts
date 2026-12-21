import * as THREE from "three";
import {
  DataCard, PAL, SceneFn, Slab, at, beam, cardBg, chip, cursorArrow, diskDrive, fader, glowSprite, hex, label, lerp, miniDesk, mulberry32, ph, ramStick, rrect, S, E, stage, tabFrame,
} from "./film-l02-kit";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";

const APPS: [string, string, string][] = [["F", "Files", PAL.amber], [">_", "Terminal", PAL.cyan], ["Aa", "Editor", PAL.blue], ["+", "Calc", PAL.violet], ["~", "Monitor", PAL.green], ["*", "Settings", PAL.blue], ["S", "Snake", PAL.green], ["T", "Tasks", PAL.orange]];

/** richer illustrative FoundyOS desktop: wallpaper, top bar, dock of the eight apps, two windows (an illustration, not a screenshot) */
export function foundyDesk(env: THREE.Texture, w: number) {
  const g = new THREE.Group(); const h = w * 0.58; const parts: Slab[] = [];
  const plate = new Slab(env, { w, h, kind: "blank", tint: PAL.violet, faceOp: 0, bodyOp: 0.45, px: 128, thick: 0.1 }); g.add(plate.group); parts.push(plate);
  const c = document.createElement("canvas"); c.width = 768; c.height = Math.round(768 * 0.58); const x = c.getContext("2d")!;
  const gr = x.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, PAL.violet); gr.addColorStop(0.55, PAL.blue); gr.addColorStop(1, PAL.cyan); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
  const rg = x.createRadialGradient(c.width * 0.7, c.height * 0.3, 10, c.width * 0.7, c.height * 0.3, c.width * 0.6); rg.addColorStop(0, "rgba(255,255,255,0.35)"); rg.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = rg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "rgba(13,12,17,0.25)"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "rgba(255,255,255,0.7)"; x.font = `italic 600 ${c.height * 0.035}px ${FONT_SANS}`; x.textAlign = "right"; x.fillText("illustration", c.width - 14, c.height - 12);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const wpMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }); const wp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), wpMat); wp.position.z = 0.056; g.add(wp);
  const bar = new Slab(env, { w: w - 0.1, h: h * 0.06, kind: "dock", tint: PAL.violet, px: 512 }); bar.pose(0, h / 2 - h * 0.05, 0.12); g.add(bar.group); parts.push(bar);
  const dock = new Slab(env, { w: w * 0.62, h: h * 0.12, kind: "blank", tint: PAL.cyan, faceOp: 0.0, bodyOp: 0.5, px: 128 }); dock.pose(0, -h / 2 + h * 0.1, 0.14); g.add(dock.group); parts.push(dock);
  const tiles = APPS.map(([ic, ti, tint], i) => { const s = new Slab(env, { w: h * 0.09, h: h * 0.09, kind: "tile", icon: ic, title: ti.slice(0, 7), tint, px: 192 }); s.pose((i - 3.5) * h * 0.105, -h / 2 + h * 0.1, 0.2); g.add(s.group); parts.push(s); return s; });
  const a = new Slab(env, { w: w * 0.4, h: h * 0.46, kind: "files", title: "Files", tint: PAL.amber, px: 448 }); a.pose(-w * 0.16, h * 0.04, 0.16); g.add(a.group); parts.push(a);
  const b = new Slab(env, { w: w * 0.4, h: h * 0.46, kind: "term", title: "Terminal", tint: PAL.cyan, px: 448 }); b.pose(w * 0.14, -h * 0.03, 0.26); g.add(b.group); parts.push(b);
  return { group: g, w, h, parts, tiles, wins: [a, b], plate, fade: (k: number) => { parts.forEach((p) => p.setOpacity(k)); wpMat.opacity = k; g.visible = k > 0.004; } };
}

/* =============== O: FoundyOS, as an honest illustration (238.8 - 254.6 s) =============== */
export const sceneFoundyHero: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.6, seed: 161, motes: 160 });
  const desk = foundyDesk(ctx.env, 6.4); g.add(desk.group);
  const halo = glowSprite(PAL.violet, 14, 0.0); halo.position.set(0, 0, -1.8); g.add(halo); const sweep = glowSprite("#ffffff", 3, 0); sweep.scale.set(1.4, 9, 1); g.add(sweep);
  const frame = tabFrame(ctx.env, 7.2, 4.5, "FoundyOS", PAL.cyan); frame.group.position.set(0, -0.15, -0.1); g.add(frame.group);
  const lb = label("browser app", { size: 0.46, color: PAL.cream, glow: PAL.orange, px: 100 }); lb.mesh.position.set(4.3, -1.9, 0.8); g.add(lb.mesh);
  const t62 = S(T, 62), t63 = S(T, 63), t64 = S(T, 64);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const k = ph(abs, t62 + 0.1, t62 + 1.6); desk.fade(k); desk.group.position.y = Math.sin(abs * 0.7) * 0.05; desk.group.rotation.y = Math.sin(abs * 0.3) * 0.12; desk.group.scale.setScalar(0.85 + 0.15 * k);
      halo.material.opacity = 0.5 * k; sweep.position.set(lerp(-5, 5, ph(abs, t62, t62 + 1.8)), 0, 0.6); sweep.material.opacity = 0.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, (abs - t62) / 1.8)));
      const f = ph(abs, t63 + 0.2, t63 + 1.6); frame.group.scale.setScalar(lerp(1.35, 1, f)); frame.fade(f); desk.tiles.forEach((s, i) => s.setGlow(0.5 * ph(abs, t62 + 1.2 + i * 0.12, t62 + 1.8 + i * 0.12) * (1 - ph(abs, t63, t63 + 0.8))));
      lb.set(ph(abs, t64 + 0.2, t64 + 0.9));
    },
  };
};

/* =============== P: the window object's fields (254.6 - 262.8 s) =============== */
export const sceneFoundyFields: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.6, seed: 171, motes: 140 });
  const win = new Slab(ctx.env, { w: 3.2, h: 2.2, kind: "term", title: "Terminal", tint: PAL.cyan, px: 640, lines: ["$ ls", "docs  notes", "$ tree", "$ _"] }); win.group.position.set(-2.8, 0.1, 0); g.add(win.group);
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.3, 2.3, 0.12)), new THREE.LineBasicMaterial({ color: hex(PAL.orange), transparent: true, opacity: 0.9 })); outline.position.copy(win.group.position); g.add(outline);
  const fields = ["x", "y", "width", "height", "z", "minimized", "maximized", "snapped"]; const when = [at(T, "a position", 65), at(T, "a position", 65) + 0.35, at(T, "a size", 65), at(T, "a size", 65) + 0.35, at(T, "stacking number", 65), at(T, "minimized", 65), at(T, "maximized", 65), at(T, "snapped", 65)];
  const vals = ["120", "80", "480", "320", "7", "false", "false", "none"]; const state = { t: 0 };
  const card = new DataCard(ctx.env, 3.7, 4.3, (c, W, H) => { cardBg(c, W, H, PAL.cyan); c.textBaseline = "middle"; c.font = `700 ${H * 0.058}px ${FONT_MONO}`; c.fillStyle = PAL.cyan; c.fillText("window = {", W * 0.07, H * 0.07); fields.forEach((f, i) => { const a = Math.min(1, Math.max(0, (state.t - when[i]) * 3 + 0.0)); const y = H * (0.17 + i * 0.1); c.globalAlpha = a; if (a > 0 && state.t - when[i] < 0.8) { c.shadowColor = PAL.orange; c.shadowBlur = 20; } c.fillStyle = PAL.cream; c.fillText(f + ":", W * 0.12, y); c.fillStyle = PAL.orange; c.fillText(vals[i], W * 0.55, y); c.shadowBlur = 0; }); c.globalAlpha = 1; c.fillStyle = PAL.cyan; c.fillText("}", W * 0.07, H * 0.96); }, 640, PAL.cyan); card.group.position.set(2.9, 0.0, 0.2); card.group.rotation.y = -0.2; g.add(card.group);
  const lk = label("a plain object", { size: 0.34, color: PAL.cyan, glow: PAL.cyan, px: 80 }); lk.mesh.position.set(2.9, 2.6, 0.4); g.add(lk.mesh);
  const link = beam(PAL.orange, 0.02); g.add(link.mesh); const t65 = S(T, 65);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); state.t = abs; const k = ph(abs, t65 - 0.1, t65 + 0.8); win.setOpacity(k); win.group.position.y = 0.1 + Math.sin(abs * 0.8) * 0.05; outline.position.copy(win.group.position); (outline.material as THREE.LineBasicMaterial).opacity = 0.9 * k;
      card.paint(abs); card.setOpacity(ph(abs, t65 + 0.1, t65 + 0.9)); lk.set(ph(abs, t65 + 0.4, t65 + 1.2)); link.set(1.0, 0.8, 0.2, 1.0 - 0.0 + 0.0, 0.8, 0.2, 0);
      link.set(-1.15, 0.9, 0.2, 1.0, 0.9, 0.2, ph(abs, t65 + 1.0, t65 + 1.6) * (0.4 + 0.3 * Math.sin(abs * 4)));
    },
  };
};

/* =============== P2: focusing bumps a counter (262.8 - 269.2 s) =============== */
export const sceneFoundyFocus: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.4, seed: 181, motes: 130 });
  const names = [["Files", "files", PAL.amber], ["Terminal", "term", PAL.cyan], ["Text Editor", "edit", PAL.blue], ["Calculator", "calc", PAL.violet]] as const;
  const slabs = names.map(([t, k, tint]) => { const s = new Slab(ctx.env, { w: 2.5, h: 1.7, kind: k, title: t, tint, px: 448 }); g.add(s.group); return s; });
  const t66 = S(T, 66); const evs = [{ t: t66 + 1.0, w: 1 }, { t: t66 + 2.6, w: 0 }, { t: t66 + 4.1, w: 3 }];
  const ranks: number[][] = [[0, 1, 2, 3]]; evs.forEach((e) => { const prev = ranks[ranks.length - 1]; const top = Math.max(...prev); ranks.push(prev.map((r, i) => (i === e.w ? top + 1 : r))); });
  const state = { next: 5 };
  const card = new DataCard(ctx.env, 2.6, 1.6, (c, W, H) => { cardBg(c, W, H, PAL.orange); c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = PAL.cyan; c.font = `700 ${H * 0.17}px ${FONT_MONO}`; c.fillText("nextZ", W / 2, H * 0.27); c.fillStyle = PAL.cream; c.font = `800 ${H * 0.5}px ${FONT_SANS}`; c.fillText(String(state.next), W / 2, H * 0.68); }, 384, PAL.orange); card.group.position.set(3.9, 1.2, 0.2); g.add(card.group);
  const cur = cursorArrow(1.1); g.add(cur);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); let k = 0; evs.forEach((e, i) => { if (abs >= e.t) k = i + 1; }); state.next = 5 + k;
      slabs.forEach((s, i) => { const e = k > 0 ? evs[k - 1] : null; const prev = ranks[Math.max(0, k - 1)][i], now = ranks[k][i]; const r = e ? lerp(prev, now, ph(abs, e.t, e.t + 0.6)) : ranks[0][i]; const pop = e && e.w === i ? Math.sin(ph(abs, e.t, e.t + 0.6) * Math.PI) * 0.5 : 0;
        s.pose(-1.2 + i * 0.55 + Math.sin(abs * 0.4 + i) * 0.03, 0.6 - i * 0.28 + pop, r * 0.55 - 0.6, -0.2); s.setOpacity(ph(abs, t66 - 0.1 + i * 0.1, t66 + 0.7 + i * 0.1)); s.setGlow(e && e.w === i ? (1 - ph(abs, e.t + 0.6, e.t + 1.3)) * 0.8 : 0); });
      const nxt = evs.find((e) => abs < e.t + 0.1) ?? evs[evs.length - 1]; const w = nxt.w; const tx = -1.2 + w * 0.55 + 0.6, ty = 0.6 - w * 0.28 - 0.2; const mv = ph(abs, nxt.t - 0.9, nxt.t); cur.position.set(lerp(3.2, tx, mv), lerp(-1.2, ty, mv), 1.4); cur.visible = abs > t66 + 0.2 && abs < evs[2].t + 0.7;
      card.paint(abs); card.setOpacity(ph(abs, t66, t66 + 0.7)); card.group.scale.setScalar(1 + 0.08 * Math.sin(Math.PI * Math.min(1, Math.max(0, abs - evs.find((e) => abs >= e.t && abs < e.t + 0.4)?.t! || 0))));
    },
  };
};

/* =============== R: the calculator without eval - tokens, then a recursive parser (308.1 - 321.1 s) =============== */
export const sceneCalc: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.8, seed: 191, motes: 130 });
  const expr = "12 + 3 \u00d7 (4 \u2212 1)"; const state = { n: 0 };
  const calc = new DataCard(ctx.env, 3.0, 3.8, (c, W, H) => { cardBg(c, W, H, PAL.violet); c.fillStyle = "rgba(5,7,23,0.75)"; rrect(c, W * 0.07, H * 0.06, W * 0.86, H * 0.2, 14); c.fill(); c.fillStyle = PAL.cream; c.font = `700 ${H * 0.085}px ${FONT_MONO}`; c.textAlign = "right"; c.textBaseline = "middle"; const txt = expr.slice(0, state.n); c.fillText(txt + (state.n < expr.length ? "|" : ""), W * 0.9, H * 0.16); c.textAlign = "center"; ["7", "8", "9", "\u00f7", "4", "5", "6", "\u00d7", "1", "2", "3", "\u2212", "0", "(", ")", "+"].forEach((k, i) => { const cx = W * (0.14 + (i % 4) * 0.24), cy = H * (0.36 + Math.floor(i / 4) * 0.16); c.fillStyle = i % 4 === 3 ? PAL.violet : "rgba(247,242,228,0.16)"; rrect(c, cx - W * 0.09, cy - H * 0.06, W * 0.18, H * 0.12, 12); c.fill(); c.fillStyle = PAL.cream; c.font = `700 ${H * 0.06}px ${FONT_SANS}`; c.fillText(k, cx, cy + 2); }); }, 512, PAL.violet); g.add(calc.group);
  const toks = ["12", "+", "3", "\u00d7", "(", "4", "\u2212", "1", ")"]; const TL = toks.map((t) => { const l = label(t, { size: 0.5, color: PAL.cream, glow: PAL.cyan, px: 96 }); g.add(l.mesh); return l; });
  const row = (i: number): [number, number] => [-3.0 + i * 0.75, -1.5];
  const tree: { tok: number; x: number; y: number; p: number }[] = [{ tok: 1, x: 0.6, y: 2.2, p: -1 }, { tok: 0, x: -1.6, y: 1.0, p: 0 }, { tok: 3, x: 2.2, y: 1.0, p: 0 }, { tok: 2, x: 0.9, y: -0.2, p: 2 }, { tok: 6, x: 3.5, y: -0.2, p: 2 }, { tok: 5, x: 2.7, y: -1.4, p: 4 }, { tok: 7, x: 4.3, y: -1.4, p: 4 }];
  const teds = tree.map((n) => (n.p < 0 ? null : beam(PAL.cyan, 0.02))); teds.forEach((b) => b && g.add(b.mesh));
  const names = ["parseExpression", "parseTerm", "parseUnary", "parsePower"]; const lit = [0, 0, 0, 0];
  const pills = names.map((nm, i) => { const d = new DataCard(ctx.env, 2.9, 0.5, (c, W, H) => { cardBg(c, W, H, PAL.cyan); c.fillStyle = lit[i] > 0.5 ? PAL.orange : PAL.cream; c.font = `700 ${H * 0.46}px ${FONT_MONO}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nm, W / 2, H * 0.52); }, 512, PAL.cyan); d.group.position.set(-5.2, 1.5 - i * 0.75, 0.2); g.add(d.group); return d; });
  const t72 = S(T, 72), t73 = S(T, 73), tPars = at(T, "recursive parser", 73), tTok = at(T, "chops", 73);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); state.n = Math.floor(Math.min(1, Math.max(0, (abs - t72 - 0.5) / 3.2)) * expr.length); calc.paint(abs);
      const moveAway = ph(abs, t73 - 0.1, t73 + 0.9); calc.group.position.set(lerp(0, 5.0, moveAway) * 0.0 + lerp(0, 0, 0), lerp(0.3, 0.3, 0), lerp(0, -3.0, moveAway)); calc.group.position.x = lerp(0, -0.2, moveAway); calc.group.position.y = lerp(0.2, 3.3, moveAway); calc.group.scale.setScalar(lerp(1, 0.35, moveAway)); calc.setOpacity(ph(abs, t72 - 0.1, t72 + 0.6) * (1 - ph(abs, tPars + 2.0, tPars + 3.0)));
      TL.forEach((l, i) => { const appear = ph(abs, tTok + i * 0.12, tTok + 0.5 + i * 0.12); const [rx, ry] = row(i); const ti = tree.findIndex((n) => n.tok === i); const m = ti >= 0 ? ph(abs, tPars + ti * 0.28, tPars + 1.0 + ti * 0.28) : 0; const tx = ti >= 0 ? tree[ti].x : rx, ty = ti >= 0 ? tree[ti].y : ry; l.mesh.position.set(lerp(rx, tx, m), lerp(ry, ty, m) + Math.sin(abs * 2 + i) * 0.03, 0.3); const paren = ti < 0 ? 1 - ph(abs, tPars + 1.5, tPars + 2.2) : 1; l.set(appear * paren); l.mesh.scale.setScalar(1 + 0.25 * Math.sin(Math.PI * Math.min(1, m))); });
      teds.forEach((b, i) => { if (!b) return; const n = tree[i], p = tree[n.p]; const k = ph(abs, tPars + i * 0.28 + 0.5, tPars + i * 0.28 + 1.1); b.set(n.x, n.y + 0.25, 0.2, p.x, p.y - 0.25, 0.2, k); });
      names.forEach((_, i) => { const a = ph(abs, tPars + 0.4 + i * 1.0, tPars + 0.9 + i * 1.0); lit[i] = a; pills[i].paint(abs); pills[i].setOpacity(ph(abs, tPars - 0.2, tPars + 0.5)); pills[i].group.scale.setScalar(1 + 0.08 * a); });
    },
  };
};

/* =============== S: the honest monitor (321.1 - 328.9 s) =============== */
export const sceneMonitor: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.4, seed: 201, motes: 130 });
  const rows = ["Open windows", "FoundyFS", "Session uptime", "Viewport", "Online state", "CPU cores", "Device memory", "Storage estimate"];
  const state = { t: 0 };
  const mon = new DataCard(ctx.env, 3.8, 3.8, (c, W, H) => { cardBg(c, W, H, PAL.green); c.fillStyle = PAL.cream; c.font = `700 ${H * 0.06}px ${FONT_SANS}`; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText("System Monitor", W * 0.07, H * 0.07); c.fillStyle = PAL.green; c.font = `italic 600 ${H * 0.04}px ${FONT_SANS}`; c.fillText("only what the browser reports", W * 0.07, H * 0.13); rows.forEach((r, i) => { const y = H * (0.23 + i * 0.09); const a = Math.min(1, Math.max(0, (state.t - i * 0.18) * 3)); c.globalAlpha = a; c.fillStyle = "rgba(247,242,228,.9)"; c.font = `600 ${H * 0.046}px ${FONT_SANS}`; c.fillText(r, W * 0.07, y); c.fillStyle = "rgba(52,211,153,.5)"; rrect(c, W * 0.58, y - H * 0.025, W * 0.33, H * 0.05, 8); c.fill(); }); c.globalAlpha = 1; }, 640, PAL.green); mon.group.position.set(2.0, 0.0, 0); g.add(mon.group);
  const fake = [0, 1].map((i) => new DataCard(ctx.env, 2.6, 1.7, (c, W, H) => { cardBg(c, W, H, PAL.red); c.strokeStyle = PAL.red; c.lineWidth = 5; c.beginPath(); const rnd = mulberry32(5 + i); for (let k = 0; k <= 16; k++) { const x = W * (0.08 + (k / 16) * 0.84), y = H * (0.3 + rnd() * 0.45); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = PAL.red; c.font = `700 ${H * 0.1}px ${FONT_SANS}`; c.fillText(i ? "fake memory chart" : "fake CPU chart", W * 0.08, H * 0.14); }, 384, PAL.red));
  fake.forEach((f, i) => { f.group.position.set(-3.3, 0.9 - i * 1.9, 0.2); f.group.rotation.y = 0.25; g.add(f.group); });
  const NS = 70; const shardRnd = mulberry32(11); const shards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.1, 0.03), new THREE.MeshBasicMaterial({ color: hex(PAL.red), transparent: true, opacity: 0.9, toneMapped: false }), NS); shards.frustumCulled = false; g.add(shards);
  const sd = Array.from({ length: NS }, () => ({ p: [(shardRnd() - 0.5) * 2.6 - 3.3, (shardRnd() - 0.5) * 3.8 + 0.0, shardRnd() * 0.3] as [number, number, number], v: [(shardRnd() - 0.5) * 1.4, shardRnd() * 1.0, (shardRnd() - 0.5) * 1.2] as [number, number, number], r: shardRnd() * 6 }));
  const dm = new THREE.Object3D(); const lr = label("Real browser numbers only", { size: 0.32, color: PAL.green, glow: PAL.green, px: 80 }); lr.mesh.position.set(2.0, -2.35, 0.5); g.add(lr.mesh);
  const t74 = S(T, 74), tFake = at(T, "earlier version", 74);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); state.t = abs - t74 - 0.4; mon.paint(abs); mon.setOpacity(ph(abs, t74 - 0.1, t74 + 0.7)); mon.group.rotation.y = -0.18 + Math.sin(abs * 0.4) * 0.04;
      const k = ph(abs, tFake - 0.7, tFake - 0.2); const c = ph(abs, tFake + 0.9, tFake + 1.1); fake.forEach((f) => { f.setOpacity(k * (1 - c)); });
      const u = Math.max(0, abs - (tFake + 0.9)); sd.forEach((s, i) => { const on = c > 0.5 ? 1 : 0; dm.position.set(s.p[0] + s.v[0] * u, s.p[1] + s.v[1] * u - 2.2 * u * u, s.p[2] + s.v[2] * u); dm.rotation.set(s.r * u, s.r * u * 0.7, 0); dm.scale.setScalar(on * (1 - ph(abs, tFake + 1.6, tFake + 2.6))); dm.updateMatrix(); shards.setMatrixAt(i, dm.matrix); }); shards.instanceMatrix.needsUpdate = true;
      lr.set(0);
    },
  };
};

/* =============== T: offline, no accounts, no server (328.9 - 336.9 s) =============== */
export const sceneOffline: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.3, seed: 211, motes: 130 });
  const desk = foundyDesk(ctx.env, 4.6); desk.group.position.set(-1.4, 0.2, 0); g.add(desk.group);
  const shell = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.1, 3.2, 0.9)), new THREE.LineBasicMaterial({ color: hex(PAL.green), transparent: true, opacity: 0 })); shell.position.copy(desk.group.position); g.add(shell);
  const lsw = label("service worker keeps the app", { size: 0.28, color: PAL.green, glow: PAL.green, px: 72 }); lsw.mesh.position.set(-1.4, 2.2, 0.6); g.add(lsw.mesh);
  const server = [0, 1, 2].map((i) => { const s = new Slab(ctx.env, { w: 1.6, h: 0.5, kind: "blank", tint: PAL.blue, px: 256, title: "" }); s.pose(4.4, -0.9 + i * 0.62, 0); g.add(s.group); return s; });
  const net = beam(PAL.cyan, 0.03); g.add(net.mesh); const lsv = label("server", { size: 0.28, px: 72 }); lsv.mesh.position.set(4.4, 1.3, 0.3); g.add(lsv.mesh);
  const lno = label("No accounts. No server.", { size: 0.36, color: PAL.cream, glow: PAL.orange, px: 80 }); lno.mesh.position.set(1.4, -2.2, 0.8); g.add(lno.mesh);
  const t75 = S(T, 75), tOff = at(T, "offline", 75), tNo = at(T, "no accounts", 75);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); desk.fade(ph(abs, t75 - 0.1, t75 + 0.8)); desk.group.position.y = 0.2 + Math.sin(abs * 0.7) * 0.05;
      const sk = ph(abs, t75 + 0.3, t75 + 1.2); const cacheK = ph(abs, t75 + 1.0, t75 + 2.0); (shell.material as THREE.LineBasicMaterial).opacity = 0.9 * cacheK; shell.visible = cacheK > 0.01; lsw.set(0);
      const dead = ph(abs, tOff - 0.2, tOff + 0.6); const flick = 0.5 + 0.5 * Math.sin(abs * 30); const gone = ph(abs, tNo, tNo + 1.2);
      server.forEach((s, i) => { s.setOpacity(sk * (1 - gone)); s.setGlow(0.5 * (1 - dead) * (0.7 + 0.3 * Math.sin(abs * 5 + i))); }); lsv.set(sk * (1 - gone));
      const pulse = ((abs - t75) * 0.8) % 1; net.set(-0.9, 0.3, 0.2, lerp(-0.9, 3.5, Math.min(1, pulse * 1.3)), 0.3, 0.2, sk * (1 - dead) * (dead > 0 ? flick : 1) * (1 - gone));
      lno.set(ph(abs, tNo + 0.3, tNo + 1.0));
    },
  };
};
void chip; void diskDrive; void ramStick; void fader; void E; void cursorArrow;
