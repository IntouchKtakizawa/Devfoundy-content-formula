import * as THREE from "three";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { FONT_MONO, FONT_SANS } from "../../../components/brand/tokens";
import { clamp, inv, mulberry32, smooth } from "../../../components/core/math";
import type { CamKey } from "../../../components/core/camera";
import type { ShotCtx, ShotInstance, Timeline } from "../types";
import { glow, glowSprite, motes } from "../stage";

/** Glasswave palette (FoundyOS brand: violet -> blue -> cyan over night) plus DevFoundy orange as narrator accent. */
export const PAL = { violet: "#8b5cf6", blue: "#4f7cf7", cyan: "#22d3ee", night: "#0d0c11", orange: "#fb633e", cream: "#f7f2e4", red: "#f87171", green: "#34d399", amber: "#fbbf24" };
export const hex = (h: string) => new THREE.Color(h);

/* ---------- timing helpers ---------- */
export const ph = (t: number, a: number, b: number) => smooth(inv(a, b, t));
/** word anchor by phrase, falls back to a sentence start if the phrase is absent */
export function at(T: Timeline, phrase: string, fallbackSentence: number, nth = 0) {
  try { return T.find(phrase, nth).s; } catch { return T.sentence(fallbackSentence).s; }
}
export const S = (T: Timeline, i: number) => T.sentence(i).s;
export const E = (T: Timeline, i: number) => T.sentence(i).e;

/* ---------- scene plumbing ---------- */
export type Scene = { group: THREE.Group; update: (abs: number) => void };
export type SceneFn = (ctx: ShotCtx) => Scene;

const FOG = new THREE.FogExp2(0x0d0c11, 0.02);
export function setFog(g: THREE.Object3D, density: number) {
  const sc = g.parent as (THREE.Object3D & { isScene?: boolean; fog?: THREE.Fog | THREE.FogExp2 | null }) | null;
  if (sc && sc.isScene) { FOG.density = density; sc.fog = FOG; }
}

/** one entry of a shot: camera description over the shot's duration */
export type CamSpec = { a: number; r: number; h: number; look: [number, number, number]; fov?: number; roll?: number };
/** Smooth constant-ish velocity camera from A to B around a (cx,cz) pivot; never frozen before D. */
export function camPath(D: number, A: CamSpec, B: CamSpec, o: { sway?: number; pivot?: [number, number]; ease?: number } = {}): CamKey[] {
  const n = 4; const keys: CamKey[] = []; const [cx, cz] = o.pivot ?? [0, 0]; const sway = o.sway ?? 0;
  for (let i = 0; i <= n; i++) {
    const u0 = i / n; const u = o.ease ? u0 + (smooth(u0) - u0) * o.ease : u0;
    const L = (x: number, y: number) => x + (y - x) * u;
    const a = L(A.a, B.a); const r = L(A.r, B.r); const hh = L(A.h, B.h) + Math.sin(u0 * Math.PI) * sway;
    keys.push({
      t: D * u0, p: [cx + Math.sin(a) * r, hh, cz + Math.cos(a) * r],
      l: [L(A.look[0], B.look[0]), L(A.look[1], B.look[1]), L(A.look[2], B.look[2])],
      fov: L(A.fov ?? 32, B.fov ?? 32), roll: L(A.roll ?? 0, B.roll ?? 0), v: i === 0 || i === n ? 0.55 : 1,
    });
  }
  return keys;
}

/** Wrap a pure-of-time scene into a ShotInstance with a camera over duration D. */
export function shotOf(sc: SceneFn, cam: (D: number) => CamKey[], D: number, fog = 0.02) {
  return (ctx: ShotCtx): ShotInstance => {
    const s = sc(ctx);
    return { group: s.group, cam: cam(D), update: (_l, abs) => { setFog(s.group, fog); try { s.update(abs); } catch (e) { console.error('L02 update', String((e as Error).stack).slice(0, 400)); throw e; } } };
  };
}

/* ---------- stage ---------- */
export function stage(g: THREE.Object3D, ctx: ShotCtx, o: { floorY?: number | null; rim?: string; fill?: string; key?: number; motes?: number; moteHex?: string; seed?: number } = {}) {
  g.add(new THREE.AmbientLight(0xffffff, 0.3));
  const key = new THREE.DirectionalLight(0xffffff, o.key ?? 2.3); key.position.set(4, 8, 6); g.add(key);
  const rim = new THREE.PointLight(hex(o.rim ?? PAL.violet), 80, 50, 1.5); rim.position.set(-7, 3, -5); g.add(rim);
  const fill = new THREE.PointLight(hex(o.fill ?? PAL.cyan), 55, 50, 1.5); fill.position.set(8, 2, 4); g.add(fill);
  if (o.floorY !== null) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x0a0912, metalness: 0.9, roughness: 0.42, envMap: ctx.env, envMapIntensity: 0.3 }));
    f.rotation.x = -Math.PI / 2; f.position.y = o.floorY ?? -2; g.add(f);
  }
  const n = o.motes ?? 140;
  const m = motes(n, [34, 16, 34], o.moteHex ?? PAL.blue, o.seed ?? 7, 0.07); g.add(m.points);
  return { motesUpdate: m.update };
}

/** all materials under root fade together; returns setter k in 0..1 */
export function fader(root: THREE.Object3D) {
  const items: [THREE.Material & { opacity: number }, number][] = [];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh; const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => { const mm = m as THREE.Material & { opacity: number }; mm.transparent = true; if (!items.find((x) => x[0] === mm)) items.push([mm, mm.opacity]); });
  });
  return (k: number) => { items.forEach(([m, b]) => { m.opacity = b * k; }); root.visible = k > 0.004; };
}

/* ---------- labels ---------- */
export type Label = { mesh: THREE.Mesh; w: number; h: number; set: (k: number) => void };
export function label(text: string, o: { size?: number; color?: string; weight?: number; mono?: boolean; glow?: string; px?: number } = {}): Label {
  const px = o.px ?? 96; const font = `${o.weight ?? 800} ${px}px ${o.mono ? FONT_MONO : FONT_SANS}`;
  const m = document.createElement("canvas").getContext("2d")!; m.font = font;
  const tw = Math.ceil(m.measureText(text).width); const pad = Math.round(px * 0.5);
  const c = document.createElement("canvas"); c.width = tw + pad * 2; c.height = Math.round(px * 1.7);
  const g = c.getContext("2d")!; g.font = font; g.textBaseline = "middle"; g.textAlign = "center";
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = px * 0.35; }
  g.fillStyle = o.color ?? PAL.cream; g.fillText(text, c.width / 2, c.height / 2 + px * 0.03);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const size = o.size ?? 0.4; const h = size * 1.7; const w = h * (c.width / c.height);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  return { mesh, w, h, set: (k) => { mat.opacity = k; mesh.visible = k > 0.004; } };
}

/* ---------- glass window slab ---------- */
export type SlabKind = "blank" | "files" | "term" | "trash" | "dock" | "calc" | "mon" | "edit" | "tile";
export type SlabOpts = { w: number; h: number; kind?: SlabKind; title?: string; tint?: string; px?: number; thick?: number; bodyOp?: number; faceOp?: number; icon?: string; num?: string; lines?: string[] };

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function paintWindow(c: CanvasRenderingContext2D, W: number, H: number, o: SlabOpts) {
  const tint = o.tint ?? PAL.violet; const kind = o.kind ?? "blank"; const r = W * 0.045;
  c.clearRect(0, 0, W, H);
  const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "rgba(34,38,86,0.78)"); bg.addColorStop(1, "rgba(14,16,40,0.78)");
  rrect(c, 2, 2, W - 4, H - 4, r); c.fillStyle = bg; c.fill();
  const eg = c.createLinearGradient(0, 0, W, 0); eg.addColorStop(0, tint); eg.addColorStop(1, PAL.cyan);
  c.lineWidth = Math.max(3, W * 0.008); c.strokeStyle = eg; c.globalAlpha = 0.9; rrect(c, 3, 3, W - 6, H - 6, r); c.stroke(); c.globalAlpha = 1;
  if (kind === "tile") { // app tile: gradient square + glyph letter
    const tg = c.createLinearGradient(0, 0, W, H); tg.addColorStop(0, tint); tg.addColorStop(1, PAL.blue); rrect(c, 6, 6, W - 12, H - 12, r); c.fillStyle = tg; c.fill();
    c.fillStyle = "rgba(255,255,255,.92)"; c.font = `800 ${H * 0.4}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.icon ?? "", W / 2, H * 0.46);
    c.font = `700 ${H * 0.13}px ${FONT_SANS}`; c.fillText(o.title ?? "", W / 2, H * 0.82); return;
  }
  if (kind === "dock") {
    const n = 7; for (let i = 0; i < n; i++) { const s = H * 0.62; const x = W * 0.06 + i * ((W * 0.88 - s) / (n - 1)); const g2 = c.createLinearGradient(x, 0, x + s, H); g2.addColorStop(0, [PAL.violet, PAL.blue, PAL.cyan, PAL.amber, PAL.green, PAL.orange, PAL.blue][i]); g2.addColorStop(1, "rgba(30,30,70,0.9)"); rrect(c, x, H * 0.19, s, s, s * 0.26); c.fillStyle = g2; c.fill(); }
    return;
  }
  const bh = H * 0.15; // title bar
  c.fillStyle = "rgba(255,255,255,0.07)"; rrect(c, 6, 6, W - 12, bh, r * 0.8); c.fill();
  [PAL.orange, PAL.amber, PAL.cyan].forEach((col, i) => { c.beginPath(); c.arc(W * 0.07 + i * W * 0.05, 6 + bh / 2, bh * 0.19, 0, 7); c.fillStyle = col; c.fill(); });
  c.fillStyle = "rgba(247,242,228,0.92)"; c.font = `700 ${bh * 0.46}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.title ?? "", W / 2, 6 + bh / 2 + 1);
  const cx = W * 0.07, cy = bh + 6 + H * 0.06, cw = W * 0.86, ch = H - cy - H * 0.07;
  c.textAlign = "left";
  if (kind === "blank" && o.num) {
    c.fillStyle = "rgba(247,242,228,0.95)"; c.font = `800 ${ch * 0.78}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(o.num, W / 2, cy + ch * 0.46); c.textAlign = "left";
  } else if (kind === "blank") {
    const rnd = mulberry32(o.num ? o.num.length * 31 + 5 : 9);
    for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(247,242,228,${0.1 + rnd() * 0.12})`; rrect(c, cx, cy + i * ch * 0.19, cw * (0.35 + rnd() * 0.6), ch * 0.09, 6); c.fill(); }
  } else if (kind === "files") {
    for (let i = 0; i < 8; i++) { const x = cx + (i % 4) * cw * 0.26, y = cy + Math.floor(i / 4) * ch * 0.46; rrect(c, x, y, cw * 0.2, ch * 0.3, 8); c.fillStyle = i % 3 === 0 ? PAL.amber : "rgba(139,92,246,.8)"; c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; c.fillStyle = "rgba(247,242,228,.4)"; rrect(c, x, y + ch * 0.34, cw * 0.2, ch * 0.05, 4); c.fill(); }
  } else if (kind === "term") {
    c.fillStyle = "rgba(5,7,23,0.8)"; rrect(c, cx - 6, cy - 6, cw + 12, ch + 12, 10); c.fill();
    const L = o.lines ?? ["$ ls", "docs  notes", "$ tree", "$ _"]; c.font = `600 ${ch * 0.13}px ${FONT_MONO}`; c.fillStyle = PAL.green;
    L.slice(0, 6).forEach((s, i) => c.fillText(s, cx + 6, cy + ch * 0.12 + i * ch * 0.17));
  } else if (kind === "trash") {
    c.strokeStyle = PAL.cream; c.lineWidth = W * 0.014; c.globalAlpha = 0.9; const bx = W * 0.5, by = cy + ch * 0.5;
    c.beginPath(); c.moveTo(bx - cw * 0.17, by - ch * 0.2); c.lineTo(bx - cw * 0.13, by + ch * 0.38); c.lineTo(bx + cw * 0.13, by + ch * 0.38); c.lineTo(bx + cw * 0.17, by - ch * 0.2); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(bx - cw * 0.22, by - ch * 0.2); c.lineTo(bx + cw * 0.22, by - ch * 0.2); c.moveTo(bx - cw * 0.06, by - ch * 0.28); c.lineTo(bx + cw * 0.06, by - ch * 0.28); c.stroke(); c.globalAlpha = 1;
  } else if (kind === "calc") {
    c.fillStyle = "rgba(5,7,23,0.7)"; rrect(c, cx, cy, cw, ch * 0.22, 8); c.fill(); c.fillStyle = PAL.cream; c.font = `700 ${ch * 0.15}px ${FONT_MONO}`; c.textAlign = "right"; c.fillText(o.num ?? "", cx + cw - 10, cy + ch * 0.12); c.textAlign = "left";
    for (let i = 0; i < 12; i++) { rrect(c, cx + (i % 4) * cw * 0.26, cy + ch * 0.3 + Math.floor(i / 4) * ch * 0.22, cw * 0.22, ch * 0.18, 8); c.fillStyle = i % 4 === 3 ? PAL.violet : "rgba(247,242,228,.16)"; c.fill(); }
  } else if (kind === "mon") {
    const rows = o.lines ?? ["Open windows", "FoundyFS", "Uptime", "Viewport"]; c.font = `600 ${ch * 0.1}px ${FONT_SANS}`;
    rows.slice(0, 5).forEach((s, i) => { const y = cy + i * ch * 0.2; c.fillStyle = "rgba(247,242,228,.85)"; c.fillText(s, cx, y + ch * 0.08); c.fillStyle = "rgba(34,211,238,.35)"; rrect(c, cx + cw * 0.55, y + ch * 0.01, cw * 0.45, ch * 0.09, 6); c.fill(); });
  } else if (kind === "edit") {
    const rnd = mulberry32(3); for (let i = 0; i < 7; i++) { c.fillStyle = `rgba(${i % 3 ? "139,92,246" : "34,211,238"},.55)`; rrect(c, cx + (i % 2) * cw * 0.08, cy + i * ch * 0.13, cw * (0.3 + rnd() * 0.55), ch * 0.06, 5); c.fill(); }
  }
}

export class Slab {
  readonly group = new THREE.Group();
  readonly canvas: HTMLCanvasElement; readonly tex: THREE.CanvasTexture;
  readonly body: THREE.Mesh; readonly face: THREE.Mesh;
  readonly faceMat: THREE.MeshBasicMaterial; readonly bodyMat: THREE.MeshPhysicalMaterial;
  readonly w: number; readonly h: number; private bodyBase: number; private faceBase: number; private emi = 0; private kk = 1; private o: SlabOpts;
  constructor(env: THREE.Texture, o: SlabOpts) {
    this.o = o; this.w = o.w; this.h = o.h; const px = o.px ?? 512; const pw = px, ph2 = Math.round((px * o.h) / o.w);
    this.canvas = document.createElement("canvas"); this.canvas.width = pw; this.canvas.height = ph2;
    paintWindow(this.canvas.getContext("2d")!, pw, ph2, o);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.bodyBase = o.bodyOp ?? 0.34; this.faceBase = o.faceOp ?? 0.95; const th = o.thick ?? 0.07;
    this.bodyMat = new THREE.MeshPhysicalMaterial({ color: hex(o.tint ?? PAL.violet).multiplyScalar(0.55), roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: 1.5, transparent: true, opacity: this.bodyBase, depthWrite: false, emissive: hex(o.tint ?? PAL.violet), emissiveIntensity: 0 });
    this.body = new THREE.Mesh(new RoundedBoxGeometry(o.w, o.h, th, 3, Math.min(0.05, o.w * 0.04)), this.bodyMat); this.group.add(this.body);
    this.faceMat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: this.faceBase, depthWrite: false, toneMapped: false });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(o.w - 0.01, o.h - 0.01), this.faceMat); this.face.position.z = th / 2 + 0.004; this.group.add(this.face);
  }
  /** overall opacity 0..1 (also hides at ~0) */
  setOpacity(k: number) { this.kk = k; this.faceMat.opacity = this.faceBase * k; this.bodyMat.opacity = this.bodyBase * k; this.group.visible = k > 0.004; }
  /** emissive lit state 0..1 */
  setGlow(k: number) { this.emi = k; this.bodyMat.emissiveIntensity = k * 1.4; this.bodyMat.opacity = Math.min(1, this.bodyBase + k * 0.3) * this.kk; }
  get glowing() { return this.emi; }
  repaint(o: Partial<SlabOpts>) { this.o = { ...this.o, ...o }; const c = this.canvas; paintWindow(c.getContext("2d")!, c.width, c.height, this.o); this.tex.needsUpdate = true; }
  pose(x: number, y: number, z: number, ry = 0, s = 1, rx = 0) { this.group.position.set(x, y, z); this.group.rotation.set(rx, ry, 0); this.group.scale.setScalar(s); return this; }
}

/* ---------- browser tab frame ---------- */
export function tabFrame(env: THREE.Texture, w: number, h: number, labelText: string, tint = PAL.cyan) {
  const g = new THREE.Group();
  const bar = h * 0.1; const t = 0.05;
  const mat = new THREE.MeshStandardMaterial({ color: 0x1c1f45, emissive: hex(tint), emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.25, envMap: env, transparent: true });
  const add = (bw: number, bh: number, x: number, y: number) => { const m = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, t, 2, Math.min(bw, bh) * 0.35), mat); m.position.set(x, y, 0); g.add(m); };
  add(w, t, 0, -h / 2); add(t, h, -w / 2, 0); add(t, h, w / 2, 0); add(w, bar, 0, h / 2 - bar / 2);
  // tab strip painted on the bar
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * (bar / w)); const x = c.getContext("2d")!;
  x.fillStyle = "rgba(22,24,58,0.95)"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "rgba(139,92,246,0.35)"; rrect(x, 18, 10, c.width * 0.26, c.height - 10, 14); x.fill();
  x.fillStyle = PAL.cream; x.font = `700 ${c.height * 0.4}px ${FONT_SANS}`; x.textBaseline = "middle"; x.fillText(labelText, 42, c.height * 0.55);
  x.fillStyle = "rgba(255,255,255,0.12)"; rrect(x, c.width * 0.32, c.height * 0.24, c.width * 0.5, c.height * 0.52, c.height * 0.26); x.fill();
  [PAL.orange, PAL.amber, PAL.cyan].forEach((cc, i) => { x.beginPath(); x.arc(c.width - 40 - i * 34, c.height / 2, 9, 0, 7); x.fillStyle = cc; x.fill(); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, bar), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); strip.position.set(0, h / 2 - bar / 2, t / 2 + 0.003); g.add(strip);
  return { group: g, inner: [w - t * 2, h - bar - t] as [number, number], innerY: -bar / 2, fade: fader(g) };
}

/* ---------- hardware ---------- */
export function chip(env: THREE.Texture, s = 1) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(3.2 * s, 0.12 * s, 3.2 * s, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x151a3a, metalness: 0.7, roughness: 0.35, envMap: env }));
  g.add(board);
  const dieTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d")!; x.fillStyle = "#101433"; x.fillRect(0, 0, 256, 256); x.strokeStyle = PAL.cyan; x.lineWidth = 2; x.globalAlpha = 0.8; const rnd = mulberry32(5); for (let i = 0; i < 26; i++) { x.beginPath(); const a = Math.floor(rnd() * 16) * 16, b = Math.floor(rnd() * 16) * 16; x.moveTo(a, b); x.lineTo(a + (rnd() < 0.5 ? 64 : 0), b + (rnd() < 0.5 ? 0 : 48)); x.stroke(); } const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const dieMat = new THREE.MeshStandardMaterial({ color: 0x252a60, metalness: 0.85, roughness: 0.2, envMap: env, emissive: hex(PAL.violet), emissiveMap: dieTex, emissiveIntensity: 1.0, map: dieTex });
  const die = new THREE.Mesh(new RoundedBoxGeometry(1.7 * s, 0.22 * s, 1.7 * s, 3, 0.05), dieMat); die.position.y = 0.17 * s; g.add(die);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05 * s, 0.05 * s, 0.22 * s), new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 1, roughness: 0.3, envMap: env }), 56); const dm = new THREE.Object3D(); let k = 0;
  for (let side = 0; side < 4; side++) for (let i = 0; i < 14; i++) { const u = (i / 13 - 0.5) * 2.7 * s; const e = 1.62 * s; const a = side * Math.PI / 2; dm.position.set(Math.cos(a) * e - Math.sin(a) * u * 0 + (side % 2 ? 0 : u) * (side % 2 ? 0 : 1) + (side % 2 ? Math.cos(a) * 0 : 0), 0, 0); const horiz = side % 2 === 0; dm.position.set(horiz ? u : (side === 1 ? e : -e), 0, horiz ? (side === 0 ? e : -e) : u); dm.rotation.y = horiz ? 0 : Math.PI / 2; dm.updateMatrix(); pins.setMatrixAt(k++, dm.matrix); }
  g.add(pins);
  return { group: g, die, pulse: (v: number) => { dieMat.emissiveIntensity = 0.8 + v * 2.2; } };
}

export function ramStick(env: THREE.Texture, s = 1) {
  const g = new THREE.Group(); const pcb = new THREE.Mesh(new RoundedBoxGeometry(2.4 * s, 0.5 * s, 0.06 * s, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x1b2a55, metalness: 0.6, roughness: 0.35, envMap: env })); g.add(pcb);
  const cm = new THREE.MeshStandardMaterial({ color: 0x07090f, metalness: 0.5, roughness: 0.3, envMap: env, emissive: hex(PAL.blue), emissiveIntensity: 0.3 });
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.26 * s, 0.05 * s), cm); c.position.set((i - 2.5) * 0.37 * s, 0.04 * s, 0.05 * s); g.add(c); }
  return { group: g, mat: cm };
}

export function diskDrive(env: THREE.Texture, s = 1) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x2a2f55, metalness: 0.9, roughness: 0.22, envMap: env, emissive: hex(PAL.cyan), emissiveIntensity: 0.15 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 0.9 * s, 0.1 * s, 40), m); g.add(plate);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.2 * s, 0.14 * s, 20), new THREE.MeshStandardMaterial({ color: 0xcfd3ff, metalness: 1, roughness: 0.2, envMap: env })); g.add(hub);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.05 * s, 1 * s), new THREE.MeshStandardMaterial({ color: 0x9aa0d8, metalness: 1, roughness: 0.3, envMap: env })); arm.position.set(0.7 * s, 0.1 * s, 0.2 * s); arm.rotation.y = 0.4; g.add(arm);
  return { group: g, mat: m, plate };
}

/** thin glowing beam between two points, update with setEnds */
export function beam(hexc: string, r = 0.018) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), new THREE.MeshBasicMaterial({ color: hex(hexc), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0);
  return { mesh: m, set: (ax: number, ay: number, az: number, bx: number, by: number, bz: number, k = 1) => { a.set(ax, ay, az); b.set(bx, by, bz); d.subVectors(b, a); const L = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, Math.max(0.0001, L), 1); if (L > 1e-5) m.quaternion.setFromUnitVectors(up, d.normalize()); (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * k; m.visible = k > 0.004 && L > 1e-4; } };
}



export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export { glowSprite, clamp, inv, smooth, mulberry32, glow };

/** straight-line camera move (position and look target) over D seconds */
export function camLine(D: number, p0: [number, number, number], l0: [number, number, number], p1: [number, number, number], l1: [number, number, number], fov0 = 32, fov1 = fov0, roll1 = 0): CamKey[] {
  const keys: CamKey[] = []; const n = 4;
  for (let i = 0; i <= n; i++) { const u = i / n; const L = (a: number, b: number) => a + (b - a) * u; keys.push({ t: D * u, p: [L(p0[0], p1[0]), L(p0[1], p1[1]), L(p0[2], p1[2])], l: [L(l0[0], l1[0]), L(l0[1], l1[1]), L(l0[2], l1[2])], fov: L(fov0, fov1), roll: roll1 * u, v: i === 0 || i === n ? 0.55 : 1 }); }
  return keys;
}

/** Particles that converge from a random shell onto target points (k 0..1), deterministic. */
export function swarm(count: number, seed: number, target: (i: number, r: () => number) => [number, number, number], hexc: string, size = 0.09, radius = 7) {
  const rnd = mulberry32(seed); const from = new Float32Array(count * 3), to = new Float32Array(count * 3), pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, b = (rnd() - 0.5) * Math.PI, r = radius * (0.6 + rnd() * 0.8);
    from[i * 3] = Math.cos(a) * Math.cos(b) * r; from[i * 3 + 1] = Math.sin(b) * r * 0.6; from[i * 3 + 2] = Math.sin(a) * Math.cos(b) * r;
    const t = target(i, rnd); to[i * 3] = t[0]; to[i * 3 + 1] = t[1]; to[i * 3 + 2] = t[2];
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: glow(), color: hex(hexc), size, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  return { points: pts, set: (k: number, op = 1) => { const e = smooth(clamp(k)); for (let i = 0; i < count * 3; i++) pos[i] = from[i] + (to[i] - from[i]) * e; geo.attributes.position.needsUpdate = true; mat.opacity = 0.9 * op; pts.visible = op > 0.004; } };
}

/** A glass panel whose canvas is repainted every frame (data cards, counters). */
export class DataCard {
  readonly group = new THREE.Group(); readonly canvas: HTMLCanvasElement; readonly tex: THREE.CanvasTexture; readonly faceMat: THREE.MeshBasicMaterial; readonly bodyMat: THREE.MeshPhysicalMaterial; readonly w: number; readonly h: number;
  constructor(env: THREE.Texture, w: number, h: number, private draw: (c: CanvasRenderingContext2D, W: number, H: number, t: number) => void, px = 512, tint = PAL.cyan) {
    this.w = w; this.h = h; const ph2 = Math.round((px * h) / w); this.canvas = document.createElement("canvas"); this.canvas.width = px; this.canvas.height = ph2;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.bodyMat = new THREE.MeshPhysicalMaterial({ color: hex(tint).multiplyScalar(0.4), roughness: 0.12, metalness: 0.2, clearcoat: 1, envMap: env, envMapIntensity: 1.4, transparent: true, opacity: 0.35, depthWrite: false, emissive: hex(tint), emissiveIntensity: 0.15 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.06, 3, 0.05), this.bodyMat); this.group.add(body);
    this.faceMat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.01, h - 0.01), this.faceMat); face.position.z = 0.034; this.group.add(face);
    this.paint(0);
  }
  paint(t: number) { const c = this.canvas.getContext("2d")!; c.clearRect(0, 0, this.canvas.width, this.canvas.height); this.draw(c, this.canvas.width, this.canvas.height, t); this.tex.needsUpdate = true; }
  setOpacity(k: number) { this.faceMat.opacity = k; this.bodyMat.opacity = 0.35 * k; this.group.visible = k > 0.004; }
}

/** paints a glass card background + border, returns nothing */
export function cardBg(c: CanvasRenderingContext2D, W: number, H: number, tint = PAL.cyan) {
  const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "rgba(30,34,80,0.82)"); bg.addColorStop(1, "rgba(10,12,34,0.86)");
  rrect(c, 2, 2, W - 4, H - 4, W * 0.04); c.fillStyle = bg; c.fill(); c.lineWidth = 4; c.strokeStyle = tint; c.globalAlpha = 0.85; c.stroke(); c.globalAlpha = 1;
}
export { rrect };

/** A tiny glass desktop: plate + top bar + dock + two overlapping windows. solid=false renders it as an outline/imitation. */
export function miniDesk(env: THREE.Texture, w = 3.6, solid = true, tint = PAL.violet) {
  const g = new THREE.Group(); const h = w * 0.6;
  const plate = new Slab(env, { w, h, kind: "blank", title: "", tint, px: 640, faceOp: 0.0, bodyOp: 0.5 }); g.add(plate.group);
  const wall = (() => { const c = document.createElement("canvas"); c.width = 640; c.height = Math.round(640 * 0.6); const x = c.getContext("2d")!; const gr = x.createLinearGradient(0, 0, c.width, c.height); gr.addColorStop(0, PAL.violet); gr.addColorStop(0.55, PAL.blue); gr.addColorStop(1, PAL.cyan); x.fillStyle = gr; rrect(x, 0, 0, c.width, c.height, 24); x.fill(); x.fillStyle = "rgba(13,12,17,0.35)"; x.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const wp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), new THREE.MeshBasicMaterial({ map: wall, transparent: true, opacity: solid ? 0.95 : 0.22, toneMapped: false })); wp.position.z = 0.04; g.add(wp);
  const a = new Slab(env, { w: w * 0.42, h: h * 0.5, kind: "files", title: "Files", tint: PAL.amber, px: 384 }); a.pose(-w * 0.14, h * 0.07, 0.12);
  const b = new Slab(env, { w: w * 0.42, h: h * 0.5, kind: "term", title: "Terminal", tint: PAL.cyan, px: 384 }); b.pose(w * 0.12, -h * 0.02, 0.2);
  const d = new Slab(env, { w: w * 0.6, h: h * 0.12, kind: "dock", tint: PAL.violet, px: 512 }); d.pose(0, -h * 0.4, 0.26);
  g.add(a.group, b.group, d.group);
  if (!solid) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, 0.12)), new THREE.LineBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0.9 })); g.add(e); }
  const parts = [plate, a, b, d];
  return { group: g, fade: (k: number) => { const kk = solid ? k : k * 0.5; parts.forEach((p) => p.setOpacity(p === plate && true ? kk : kk)); wp.material.opacity = (solid ? 0.95 : 0.22) * k; g.visible = k > 0.004; }, parts };
}

/** orange pointer arrow */
export function cursorArrow(s = 1) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, -0.62); sh.lineTo(0.16, -0.48); sh.lineTo(0.3, -0.76); sh.lineTo(0.42, -0.7); sh.lineTo(0.28, -0.44); sh.lineTo(0.48, -0.42); sh.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: hex(PAL.orange), emissive: hex(PAL.orange), emissiveIntensity: 0.9, roughness: 0.3 }));
  m.scale.setScalar(s); const g = new THREE.Group(); g.add(m); return g;
}

export function binMesh(env: THREE.Texture, s = 1) {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: 0x3a3f7a, metalness: 0.7, roughness: 0.25, envMap: env, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * s, 0.46 * s, 1.1 * s, 24, 1, true), mat); g.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * s, 0.46 * s, 0.05 * s, 24), mat); base.position.y = -0.55 * s; g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62 * s, 0.035 * s, 8, 32), new THREE.MeshStandardMaterial({ color: hex(PAL.cyan), emissive: hex(PAL.cyan), emissiveIntensity: 1.1 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.55 * s; g.add(rim);
  return g;
}
