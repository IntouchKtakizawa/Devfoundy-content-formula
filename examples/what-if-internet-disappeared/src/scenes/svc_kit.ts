import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import type { Actor, ActorState } from "../kit/character";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph, texMat } from "../kit/materials";
import { textPlane } from "../kit/props";

/** Shared helpers for the s6 "Critical Services" dioramas. */
export type V3 = [number, number, number];
export type Anim = (t: number) => void;
export type Cast = { a: Actor; st: (t: number) => ActorState };
export type Room = { group: THREE.Group; anim: Anim[]; cast: Cast[]; cx: number };

export const RW = 5.4, RD = 3.8, RH = 2.5;

/** bursts of 0..1 mouth/arm activity, deterministic */
export const talkEnv = (t: number, s = 0) => Math.max(0, Math.sin(t * 7.3 + s) * Math.sin(t * 2.1 + s * 1.7) * 1.4);
export const sm = (x: number, a: number, b: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

export function tileTex(c1: string, c2: string, line: string, rx: number, ry: number) {
  const t = paintTexture(128, 128, (g, W, H) => {
    g.fillStyle = c1; g.fillRect(0, 0, W, H);
    g.fillStyle = c2; g.fillRect(0, 0, W / 2, H / 2); g.fillRect(W / 2, H / 2, W / 2, H / 2);
    g.strokeStyle = line; g.lineWidth = 3;
    g.strokeRect(0, 0, W / 2, H / 2); g.strokeRect(W / 2, 0, W / 2, H / 2); g.strokeRect(0, H / 2, W / 2, H / 2); g.strokeRect(W / 2, H / 2, W / 2, H / 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
export function gradPlane(w: number, h: number, top: string, bot: string, pos: V3) {
  const tex = paintTexture(4, 128, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.position.set(...pos);
  return m;
}

export type ShellOpts = { floor: THREE.Material; wall: string; trim: string; base: string; lamp: string; lampI?: number; win?: { x0: number; x1: number; y0: number; y1: number }; wainscot?: string };
/** open-fronted diorama room: plinth, tiled floor, 3 walls with skirting + crown, ceiling with light panels, optional back window with reveal */
export function shell(cx: number, o: ShellOpts) {
  const r = new THREE.Group();
  r.position.set(cx, 0, 0);
  const w = RW, d = RD, h = RH;
  const wallM = mat(o.wall, { rough: 0.92 }), trimM = mat(o.trim, { rough: 0.55 }), baseM = mat(o.base, { rough: 0.7 });
  r.add(box([w + 0.6, 0.3, d + 0.6], baseM, [0, -0.152, 0]));
  r.add(roundBox([w + 0.72, 0.06, d + 0.72], 0.02, mat("#c9ced6", { rough: 0.4, metal: 0.3 }), [0, -0.31, 0]));
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), o.floor);
  fl.rotation.x = -Math.PI / 2; fl.position.y = 0.002; fl.receiveShadow = true; r.add(fl);
  const wb = (x0: number, x1: number, y0: number, y1: number, mt = wallM) => {
    const m = box([x1 - x0, y1 - y0, 0.12], mt, [(x0 + x1) / 2, (y0 + y1) / 2, -d / 2]); m.castShadow = false; r.add(m);
  };
  const win = o.win;
  if (win) {
    wb(-w / 2, win.x0, 0, h); wb(win.x1, w / 2, 0, h); wb(win.x0, win.x1, 0, win.y0); wb(win.x0, win.x1, win.y1, h);
    const fz = -d / 2 + 0.03, ft = 0.07;
    r.add(box([win.x1 - win.x0 + 2 * ft, ft, 0.2], trimM, [(win.x0 + win.x1) / 2, win.y1 + ft / 2, -d / 2 + 0.02]));
    r.add(box([win.x1 - win.x0 + 2 * ft, ft, 0.2], trimM, [(win.x0 + win.x1) / 2, win.y0 - ft / 2, -d / 2 + 0.02]));
    r.add(box([ft, win.y1 - win.y0, 0.2], trimM, [win.x0 - ft / 2, (win.y0 + win.y1) / 2, -d / 2 + 0.02]));
    r.add(box([ft, win.y1 - win.y0, 0.2], trimM, [win.x1 + ft / 2, (win.y0 + win.y1) / 2, -d / 2 + 0.02]));
    r.add(box([ft * 0.7, win.y1 - win.y0, 0.04], trimM, [(win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, fz]));
    r.add(box([win.x1 - win.x0, ft * 0.7, 0.04], trimM, [(win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, fz]));
    r.add(box([win.x1 - win.x0 + 0.22, 0.04, 0.3], trimM, [(win.x0 + win.x1) / 2, win.y0 - 0.06, -d / 2 + 0.1]));
    const gl = box([win.x1 - win.x0, win.y1 - win.y0, 0.01], mat("#dbe9f5", { opacity: 0.1, rough: 0.05 }), [(win.x0 + win.x1) / 2, (win.y0 + win.y1) / 2, fz - 0.02], false);
    r.add(gl);
  } else wb(-w / 2, w / 2, 0, h);
  const sw = (x: number, len: number, rotZ = 0) => { void rotZ; return x + len; };
  void sw;
  [-w / 2 + 0.06, w / 2 - 0.06].forEach((x) => { const m = box([0.12, h, d], wallM, [x, h / 2, 0]); m.castShadow = false; r.add(m); });
  // skirting + crown + wainscot
  r.add(box([w - 0.2, 0.13, 0.05], trimM, [0, 0.065, -d / 2 + 0.085]));
  [-1, 1].forEach((s) => r.add(box([0.05, 0.13, d - 0.1], trimM, [s * (w / 2 - 0.145), 0.065, 0])));
  r.add(box([w, 0.1, 0.08], trimM, [0, h - 0.05, -d / 2 + 0.1]));
  [-1, 1].forEach((s) => r.add(box([0.08, 0.1, d], trimM, [s * (w / 2 - 0.1), h - 0.05, 0])));
  if (o.wainscot) {
    const wm = mat(o.wainscot, { rough: 0.8 });
    r.add(box([w - 0.2, 0.8, 0.03], wm, [0, 0.4 + 0.02, -d / 2 + 0.075]));
    r.add(box([w - 0.2, 0.04, 0.06], trimM, [0, 0.82, -d / 2 + 0.085]));
    [-1, 1].forEach((s) => { r.add(box([0.03, 0.8, d - 0.2], wm, [s * (w / 2 - 0.135), 0.4, 0])); r.add(box([0.06, 0.04, d - 0.2], trimM, [s * (w / 2 - 0.135), 0.82, 0])); });
  }
  // ceiling slab (no shadow so the open front stays lit) + light panels
  const ce = box([w + 0.1, 0.08, d + 0.05], mat("#d9dde2", { rough: 0.95 }), [0, h + 0.04, 0.0]); ce.castShadow = false; r.add(ce);
  const lm = glowMat(o.lamp, o.lampI ?? 1.3);
  [-1.3, 1.3].forEach((x) => [-0.6, 0.9].forEach((z) => {
    r.add(box([0.95, 0.03, 0.45], mat("#dfe3e8", { rough: 0.5 }), [x, h - 0.012, z], false));
    r.add(box([0.85, 0.015, 0.36], lm, [x, h - 0.03, z], false));
  }));
  return r;
}

let arcTex: THREE.Texture | null = null;
export function spinner(size: number, color = "#ffffff") {
  if (!arcTex) arcTex = paintTexture(128, 128, (g) => {
    g.lineWidth = 15; g.lineCap = "round"; g.strokeStyle = "#fff";
    g.beginPath(); g.arc(64, 64, 46, 0, Math.PI * 1.5); g.stroke();
    g.globalAlpha = 0.25; g.beginPath(); g.arc(64, 64, 46, Math.PI * 1.5, Math.PI * 2); g.stroke();
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: arcTex, transparent: true, color, depthWrite: false }));
}
export function screenPlane(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, ei = 0.9, px = 220) {
  const t = paintTexture(Math.round(w * px), Math.round(h * px), draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(t, { emissive: true, ei }));
}
/** monitor on a stand; screen faces local +Z. kind: 'spinner' draws a rotating arc + message */
export function monitor(parent: THREE.Object3D, anim: Anim[], pos: V3, yaw: number, w: number, o: { title: string; msg?: string; accent?: string; bg?: string; spin?: boolean; rows?: string[] }) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw;
  const h = w * 0.6;
  g.add(cyl(0.07, 0.015, mat("#2a2d33", { rough: 0.4, metal: 0.5 }), [0, 0.008, 0]));
  g.add(box([0.035, 0.14, 0.03], mat("#2a2d33", { rough: 0.4, metal: 0.5 }), [0, 0.08, -0.01]));
  g.add(roundBox([w, h, 0.035], 0.012, mat("#1b1d22", { rough: 0.35, metal: 0.3 }), [0, 0.14 + h / 2, 0]));
  const accent = o.accent ?? "#4aa3ff";
  const sc = screenPlane(w * 0.93, h * 0.9, (c, W, H) => {
    c.fillStyle = o.bg ?? "#0f1a2b"; c.fillRect(0, 0, W, H);
    c.fillStyle = accent; c.fillRect(0, 0, W, H * 0.12);
    c.fillStyle = "#fff"; c.font = `700 ${H * 0.085}px Helvetica, Arial`; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(o.title, W * 0.04, H * 0.06);
    (o.rows ?? []).forEach((rw, i) => { c.fillStyle = i % 2 ? "#7f93b0" : "#a9bbd4"; c.font = `500 ${H * 0.07}px Helvetica, Arial`; c.fillText(rw, W * 0.05, H * (0.24 + i * 0.1)); });
    if (o.msg) { c.fillStyle = "#e9eef7"; c.textAlign = "center"; c.font = `700 ${H * 0.085}px Helvetica, Arial`; c.fillText(o.msg, W / 2, H * 0.84); }
  }, 0.85);
  sc.position.set(0, 0.14 + h / 2, 0.0185); g.add(sc);
  if (o.spin !== false) {
    const sp = spinner(h * 0.42, "#cfe3ff"); sp.position.set(0, 0.14 + h / 2 + h * 0.04, 0.0195); g.add(sp);
    anim.push((t) => { sp.rotation.z = -t * 5.2; });
  }
  parent.add(g);
  return g;
}
export function wallClock(parent: THREE.Object3D, pos: V3, rotY = 0, r = 0.17) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = rotY;
  const c = cyl(r, 0.04, mat("#f2f2ee", { rough: 0.5 }), [0, 0, 0.02]); c.rotation.x = Math.PI / 2; g.add(c);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 28), mat("#2b2d33", { rough: 0.4 })); rim.position.z = 0.04; g.add(rim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.8, r * 1.8), texMat(paintTexture(128, 128, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.strokeStyle = "#2b2d33"; x.lineCap = "round";
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 3 : 6; x.beginPath(); x.moveTo(W / 2 + Math.sin(a) * W * 0.4, H / 2 - Math.cos(a) * H * 0.4); x.lineTo(W / 2 + Math.sin(a) * W * 0.46, H / 2 - Math.cos(a) * H * 0.46); x.stroke(); }
    x.lineWidth = 6; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 - 10, H / 2 - 30); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2, H / 2); x.lineTo(W / 2 + 30, H / 2 + 8); x.stroke();
  })));
  (face.material as THREE.Material).transparent = true; face.position.z = 0.043; g.add(face);
  parent.add(g);
}
export function plant(parent: THREE.Object3D, x: number, z: number, s = 1, pot = "#b5654a", leaf = "#3f7d4a") {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  g.add(cyl(0.11, 0.2, mat(pot, { rough: 0.8 }), [0, 0.1, 0]), cyl(0.1, 0.02, mat("#3b2a20"), [0, 0.205, 0]));
  const rnd = mulberry32(Math.round(x * 100 + z * 31 + 7));
  for (let i = 0; i < 7; i++) {
    const a = rnd() * 6.28, rr = 0.05 + rnd() * 0.09;
    const l = sph([0.06, 0.15 + rnd() * 0.08, 0.025], mat(i % 3 ? leaf : "#58a05e", { rough: 0.7 }), [Math.cos(a) * rr, 0.36 + rnd() * 0.18, Math.sin(a) * rr], false);
    l.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.4); g.add(l);
  }
  parent.add(g);
}
export function paper(parent: THREE.Object3D, pos: V3, n = 6, yaw = 0, w = 0.2, d = 0.28, col = "#f4f1e8") {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw;
  for (let i = 0; i < n; i++) { const s = box([w, 0.006, d], mat(i % 5 === 4 ? "#e7e2d2" : col, { rough: 0.9 }), [((i * 37) % 7 - 3) * 0.003, 0.003 + i * 0.0062, ((i * 53) % 7 - 3) * 0.003], false); s.rotation.y = ((i * 13) % 5 - 2) * 0.03; g.add(s); }
  parent.add(g);
  return g;
}
export function desk(parent: THREE.Object3D, pos: V3, size: [number, number, number], top = "#8a6a4a", leg = "#4a4e57", h = 0.56) {
  const g = new THREE.Group(); g.position.set(...pos);
  g.add(roundBox([size[0], 0.045, size[2]], 0.012, mat(top, { rough: 0.5 }), [0, h - 0.0225, 0]));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(box([0.04, h - 0.045, 0.04], mat(leg, { rough: 0.5, metal: 0.3 }), [a * (size[0] / 2 - 0.05), (h - 0.045) / 2, b * (size[2] / 2 - 0.05)])));
  g.add(box([size[0] - 0.12, 0.2, 0.02], mat(leg, { rough: 0.6 }), [0, h - 0.17, -size[2] / 2 + 0.06]));
  parent.add(g);
  return g;
}
export function chair(parent: THREE.Object3D, x: number, z: number, yaw: number, col = "#3a4a63", seat = 0.3) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw;
  g.add(roundBox([0.36, 0.05, 0.36], 0.02, mat(col, { rough: 0.8 }), [0, seat, 0]));
  g.add(roundBox([0.34, 0.3, 0.05], 0.02, mat(col, { rough: 0.8 }), [0, seat + 0.2, -0.18]));
  g.add(cyl(0.02, seat - 0.04, mat("#555a63", { metal: 0.6, rough: 0.4 }), [0, (seat - 0.04) / 2 + 0.03, 0]));
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; const l = box([0.22, 0.025, 0.03], mat("#454951", { metal: 0.5, rough: 0.4 }), [Math.cos(a) * 0.11, 0.04, Math.sin(a) * 0.11]); l.rotation.y = -a; g.add(l); g.add(sph(0.022, mat("#222"), [Math.cos(a) * 0.22, 0.022, Math.sin(a) * 0.22], false)); }
  parent.add(g);
}
export function bookRow(parent: THREE.Object3D, pos: V3, n: number, seed: number, palette = ["#3f5a8a", "#9a3f3f", "#4f7a58", "#c9a45a", "#6a4f8a", "#d8d3c4", "#2f3340"], hMax = 0.26) {
  const rnd = mulberry32(seed); const g = new THREE.Group(); g.position.set(...pos);
  let x = 0;
  for (let i = 0; i < n; i++) { const w = 0.03 + rnd() * 0.04, h = hMax * (0.7 + rnd() * 0.3); const b = box([w, h, 0.17], mat(palette[Math.floor(rnd() * palette.length)], { rough: 0.7 }), [x + w / 2, h / 2, 0], false); b.rotation.z = rnd() < 0.1 ? 0.12 : 0; g.add(b); x += w + 0.003; }
  parent.add(g);
  return x;
}
export function shelfUnit(parent: THREE.Object3D, pos: V3, w: number, rows: number, seed: number, col = "#6e7480") {
  const g = new THREE.Group(); g.position.set(...pos);
  const m = mat(col, { rough: 0.55, metal: 0.2 });
  g.add(box([0.03, rows * 0.4, 0.22], m, [-w / 2, rows * 0.2, 0]), box([0.03, rows * 0.4, 0.22], m, [w / 2, rows * 0.2, 0]));
  for (let i = 0; i <= rows; i++) g.add(box([w, 0.025, 0.22], m, [0, i * 0.4, 0]));
  for (let i = 0; i < rows; i++) bookRow(g, [-w / 2 + 0.05, i * 0.4 + 0.013, 0], Math.floor(w / 0.058), seed + i);
  parent.add(g);
}
export function deskPhone(parent: THREE.Object3D, pos: V3, yaw = 0, col = "#2c2f36", offHook = false) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw;
  const m = mat(col, { rough: 0.4 });
  g.add(roundBox([0.17, 0.045, 0.2], 0.015, m, [0, 0.0225, 0]));
  g.add(box([0.1, 0.012, 0.09], mat("#8d939e", { rough: 0.4 }), [0, 0.052, 0.04], false));
  for (let i = 0; i < 9; i++) g.add(box([0.02, 0.008, 0.016], mat("#d7dbe2", { rough: 0.4 }), [(i % 3 - 1) * 0.028, 0.058, 0.015 + Math.floor(i / 3) * 0.022], false));
  const hs = new THREE.Group();
  hs.add(roundBox([0.05, 0.03, 0.2], 0.012, m, [0, 0, 0]), sph(0.032, m, [0, 0.0, 0.1]), sph(0.032, m, [0, 0.0, -0.1]));
  if (offHook) { hs.position.set(0.18, 0.03, 0.02); hs.rotation.y = 0.5; } else hs.position.set(0, 0.07, -0.01);
  g.add(hs);
  const cur = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 0.03, -0.07), new THREE.Vector3(0.2, 0.01, -0.04), new THREE.Vector3(offHook ? 0.2 : 0.07, offHook ? 0.03 : 0.07, offHook ? 0.0 : -0.01)]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cur, 10, 0.004, 5), mat("#1d1f24")); cord.castShadow = false; g.add(cord);
  parent.add(g);
}
export function sign(parent: THREE.Object3D, text: string | string[], w: number, h: number, pos: V3, o: { bg?: string; color?: string; rotY?: number; emissive?: boolean; frame?: string; ei?: number } = {}) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = o.rotY ?? 0;
  g.add(box([w + 0.04, h + 0.04, 0.02], mat(o.frame ?? "#2b2d33", { rough: 0.5 }), [0, 0, 0]));
  const t = textPlane(text, w, h, { bg: o.bg ?? "#f3f1ea", color: o.color ?? "#1b2230", emissive: o.emissive, ei: o.ei });
  t.position.z = 0.012; g.add(t);
  parent.add(g);
  return g;
}
export function noticeBoard(parent: THREE.Object3D, pos: V3, w: number, h: number, seed: number, rotY = 0, lines?: string[]) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = rotY;
  g.add(box([w + 0.06, h + 0.06, 0.03], mat("#7c5a3c", { rough: 0.6 }), [0, 0, 0]), box([w, h, 0.02], mat("#b68b60", { rough: 0.95 }), [0, 0, 0.012]));
  const rnd = mulberry32(seed); const cols = ["#f4f1e8", "#f6e58d", "#bfe0ee", "#f2c4cf"];
  const n = lines ? lines.length : 7;
  for (let i = 0; i < n; i++) {
    const pw = 0.13 + rnd() * 0.05, ph = 0.16 + rnd() * 0.05;
    const px = (-w / 2 + 0.1) + (i % 4) * (w - 0.2) / 3.2, py = h / 4 - Math.floor(i / 4) * (h / 2.1);
    const p = lines ? textPlane(lines[i], pw * 1.4, ph, { bg: cols[i % 4], color: "#2a2a30", px: 200 }) : box([pw, ph, 0.004], mat(cols[Math.floor(rnd() * 4)], { rough: 0.9 }), [0, 0, 0], false);
    p.position.set(px, py, 0.026); p.rotation.z = (rnd() - 0.5) * 0.12; g.add(p);
    g.add(sph(0.012, mat("#d4453a"), [px, py + ph / 2 - 0.015, 0.03], false));
  }
  parent.add(g);
}
export function clipboard(col = "#7a5a3c") {
  const g = new THREE.Group();
  g.add(box([0.16, 0.22, 0.012], mat(col, { rough: 0.6 }), [0, 0, 0]), box([0.14, 0.2, 0.004], mat("#f6f3ea", { rough: 0.9 }), [0, 0, 0.008], false), box([0.06, 0.02, 0.018], mat("#a8adb6", { metal: 0.6, rough: 0.35 }), [0, 0.1, 0.004]));
  for (let i = 0; i < 6; i++) g.add(box([0.1, 0.004, 0.002], mat("#9aa3b5"), [0, 0.06 - i * 0.02, 0.0105], false));
  return g;
}
export function mugAt(parent: THREE.Object3D, pos: V3, col = "#e8e4da") {
  const g = new THREE.Group(); g.position.set(...pos);
  g.add(cyl(0.032, 0.06, mat(col, { rough: 0.35 }), [0, 0.03, 0]), cyl(0.027, 0.004, mat("#3a2218", { rough: 0.3 }), [0, 0.058, 0]));
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), mat(col, { rough: 0.35 })); h.position.set(0.036, 0.03, 0); g.add(h);
  parent.add(g);
}
export function ceilingPendant(parent: THREE.Object3D, pos: V3, col = "#f3d9a0") {
  const g = new THREE.Group(); g.position.set(...pos);
  g.add(cyl(0.004, 0.4, mat("#222"), [0, 0.2, 0]), sph([0.13, 0.08, 0.13], mat("#d8d4c8", { rough: 0.5 }), [0, -0.02, 0], false), sph([0.09, 0.03, 0.09], glowMat(col, 1.8), [0, -0.07, 0], false));
  parent.add(g);
}
/** small helper so cast lists read cleanly */
export const cast = (a: Actor, st: (t: number) => ActorState): Cast => ({ a, st });
