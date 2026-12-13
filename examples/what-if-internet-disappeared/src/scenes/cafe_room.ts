import * as THREE from "three";
import { mulberry32, smooth } from "../../../../components/core/math";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph, texMat } from "../kit/materials";
import { makeMug, textPlane } from "../kit/props";

type V3 = [number, number, number];

/** world layout constants shared with s2.ts (counter runs along x at the back-left, window at the back-right) */
export const L = {
  floorX: [-5, 5] as [number, number], backZ: -4.2, frontZ: 3.4, H: 2.5,
  counterTop: 0.54, counterFront: -2.45, counterBack: -2.88,
  readerX: -2.2, reader2X: -1.32, readerZ: -2.64,
};

const boxR = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, shadow = false) =>
  box([x1 - x0, y1 - y0, z1 - z0], m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], shadow);

/* ---------------------------------------------------------------- textures */
const own: THREE.Texture[] = [];
const ownMats: THREE.Material[] = [];
const keep = <T extends THREE.Texture>(t: T) => (own.push(t), t);
const keepM = <T extends THREE.Material>(m: T) => (ownMats.push(m), m);

function plankTex() {
  const t = keep(paintTexture(512, 512, (g, W, H) => {
    const r = mulberry32(5), n = 8;
    for (let i = 0; i < n; i++) {
      const y = (i * H) / n;
      g.fillStyle = ["#b98a5a", "#a97b4d", "#c19463", "#b0834f"][i % 4];
      g.fillRect(0, y, W, H / n);
      for (let k = 0; k < 46; k++) { g.strokeStyle = `rgba(80,50,25,${0.05 + r() * 0.09})`; g.beginPath(); const yy = y + r() * (H / n); g.moveTo(r() * W, yy); g.lineTo(r() * W, yy + (r() - 0.5) * 3); g.stroke(); }
      g.fillStyle = "rgba(50,30,15,0.55)"; g.fillRect(0, y, W, 2);
      g.fillRect((i * 173) % W, y, 2, H / n);
    }
  }));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 1.9);
  return t;
}
function tileTex() {
  const t = keep(paintTexture(256, 256, (g, W, H) => {
    const n = 8;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? "#e6dcc6" : "#3a4a47"; g.fillRect((i * W) / n, (j * H) / n, W / n, H / n); }
  }));
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.4);
  return t;
}
function ringTex() {
  return keep(paintTexture(128, 128, (g, W) => {
    g.lineCap = "round";
    for (let i = 0; i < 28; i++) { const a0 = (i / 28) * Math.PI * 1.55, a1 = a0 + 0.1; g.strokeStyle = `rgba(255,255,255,${0.1 + (i / 28) * 0.9})`; g.lineWidth = 11; g.beginPath(); g.arc(W / 2, W / 2, W * 0.36, a0, a1); g.stroke(); }
  }));
}
let _ring: THREE.Texture | null = null;
const spinners: { m: THREE.Mesh; k: number; p: number }[] = [];
function spinner(size: number, color: number, k = 6, p = 0) {
  _ring ??= ringTex();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), keepM(new THREE.MeshBasicMaterial({ map: _ring, color, transparent: true, depthWrite: false })));
  spinners.push({ m, k, p });
  return m;
}

function screenTex(kind: "ready" | "connecting" | "noconn" | "cash" | "offlineok") {
  const W = 320, H = 220;
  return keep(paintTexture(W, H, (g) => {
    const bg = { ready: "#1c2a44", connecting: "#1c2a44", noconn: "#3a1417", cash: "#3a2a0c", offlineok: "#0f3220" }[kind];
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.textAlign = "center"; g.textBaseline = "middle";
    const F = "Helvetica Neue, Helvetica, Arial, sans-serif";
    g.fillStyle = "#ffffff22"; g.fillRect(0, 0, W, 34);
    g.fillStyle = "#cfd6e6"; g.font = `700 20px ${F}`; g.textAlign = "left"; g.fillText("KETTLE & BEAN", 14, 18); g.textAlign = "center";
    if (kind === "ready") { g.fillStyle = "#fff"; g.font = `700 34px ${F}`; g.fillText("TAP CARD", W / 2, 104); g.fillStyle = "#9fb0d0"; g.font = `600 20px ${F}`; g.fillText("or phone to pay", W / 2, 150); }
    if (kind === "connecting") { g.fillStyle = "#dfe6f7"; g.font = `700 28px ${F}`; g.fillText("Connecting…", W / 2, 176); }
    if (kind === "noconn") {
      g.fillStyle = "#ff5a4d"; g.beginPath(); g.arc(W / 2, 84, 34, 0, 7); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(W / 2 - 15, 69); g.lineTo(W / 2 + 15, 99); g.moveTo(W / 2 + 15, 69); g.lineTo(W / 2 - 15, 99); g.stroke();
      g.fillStyle = "#ffd9d4"; g.font = `800 29px ${F}`; g.fillText("NO CONNECTION", W / 2, 150); g.font = `600 18px ${F}`; g.fillStyle = "#e8a8a1"; g.fillText("Cannot reach payment network", W / 2, 186);
    }
    if (kind === "cash") { g.fillStyle = "#ffc94d"; g.font = `800 52px ${F}`; g.fillText("CASH", W / 2, 90); g.fillText("ONLY", W / 2, 148); g.fillStyle = "#e7c47a"; g.font = `600 18px ${F}`; g.fillText("Card payments unavailable", W / 2, 192); }
    if (kind === "offlineok") {
      g.fillStyle = "#3be07f"; g.beginPath(); g.arc(W / 2, 84, 34, 0, 7); g.fill();
      g.strokeStyle = "#0b2a18"; g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(W / 2 - 17, 84); g.lineTo(W / 2 - 4, 97); g.lineTo(W / 2 + 19, 69); g.stroke();
      g.fillStyle = "#c9ffe0"; g.font = `800 30px ${F}`; g.fillText("OFFLINE OK", W / 2, 150); g.font = `600 18px ${F}`; g.fillStyle = "#86d6a6"; g.fillText("Approved on this device", W / 2, 186);
    }
  }));
}

/* ---------------------------------------------------------------- card readers */
export type ReaderState = "ready" | "connecting" | "noconn" | "cash" | "offlineok";
export function makeReader(initial: ReaderState, accent: string) {
  const g = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.5; tilt.position.y = 0.072;
  g.add(tilt);
  const body = mat("#272a32", { rough: 0.42, metal: 0.25 });
  tilt.add(roundBox([0.13, 0.024, 0.215], 0.006, body));
  g.add(box([0.1, 0.07, 0.06], mat("#1c1e24"), [0, 0.035, -0.07])); // rear support
  const texs = { ready: screenTex("ready"), connecting: screenTex("connecting"), noconn: screenTex("noconn"), cash: screenTex("cash"), offlineok: screenTex("offlineok") };
  const sm = keepM(new THREE.MeshStandardMaterial({ map: texs[initial], emissiveMap: texs[initial], emissive: 0xffffff, emissiveIntensity: 0.95, color: 0x000000, roughness: 0.6 }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.128, 0.088), sm);
  scr.rotation.x = -Math.PI / 2; scr.position.set(0, 0.0195, -0.045);
  tilt.add(scr);
  const sp = spinner(0.04, 0xffffff, 6.5);
  sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.0205, -0.052);
  tilt.add(sp);
  // keypad
  const key = mat("#d6d9df", { rough: 0.5 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) tilt.add(box([0.027, 0.007, 0.02], key, [(c - 1) * 0.036, 0.021, 0.036 + r * 0.026], false));
  tilt.add(box([0.1, 0.003, 0.006], glowMat(accent, 1.4), [0, 0.0195, 0.098], false)); // contactless strip
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), keepM(new THREE.MeshStandardMaterial({ color: 0x000000, emissive: new THREE.Color(accent), emissiveIntensity: 1.2 })));
  led.position.set(0.062, 0.021, 0.098); tilt.add(led);
  let cur: ReaderState = initial;
  return {
    group: g,
    set(s: ReaderState) { if (s === cur) return; cur = s; sm.map = texs[s]; sm.emissiveMap = texs[s]; },
    state: () => cur,
    sync() { sp.visible = cur === "connecting"; (led.material as THREE.MeshStandardMaterial).emissiveIntensity = cur === "offlineok" ? 1.6 : cur === "noconn" ? 0 : 0.7; },
  };
}

/* ---------------------------------------------------------------- misc prop builders */
function plant(g: THREE.Group, x: number, y: number, z: number, s: number, seed: number, potColor = "#b5654a") {
  const r = mulberry32(seed);
  g.add(cyl(0.085 * s, 0.13 * s, mat(potColor, { rough: 0.8 }), [x, y + 0.065 * s, z]));
  g.add(cyl(0.09 * s, 0.018 * s, mat("#e8dcc4"), [x, y + 0.135 * s, z]));
  g.add(cyl(0.078 * s, 0.01 * s, mat("#3b2a1e"), [x, y + 0.14 * s, z]));
  const gm = [mat("#3f8a4f", { rough: 0.7 }), mat("#4f9d5a", { rough: 0.7 }), mat("#2f7040", { rough: 0.7 })];
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, d = r() * 0.07 * s, h = (0.11 + r() * 0.2) * s;
    const leaf = sph([0.045 * s, 0.1 * s, 0.02 * s], gm[i % 3], [x + Math.cos(a) * d, y + 0.2 * s + h * 0.6, z + Math.sin(a) * d], false);
    leaf.rotation.set((r() - 0.5) * 0.7, a, (r() - 0.5) * 1.0);
    g.add(leaf);
  }
}
function trailing(g: THREE.Group, x: number, y: number, z: number, n: number, seed: number) {
  const r = mulberry32(seed), m = mat("#3f8a4f", { rough: 0.7 });
  for (let i = 0; i < n; i++) g.add(sph([0.03, 0.045, 0.012], m, [x + (r() - 0.5) * 0.04, y - i * 0.05, z + 0.02 + (r() - 0.5) * 0.04], false));
}
function poster(g: THREE.Group, p: V3, w: number, h: number, seed: number, title: string, ry = 0) {
  const r = mulberry32(seed);
  const pal = [["#e9c46a", "#e76f51", "#264653"], ["#f4a261", "#2a9d8f", "#264653"], ["#e5d9c3", "#bc4749", "#386641"], ["#cdb4db", "#ffafcc", "#3a506b"]][seed % 4];
  const tex = keep(paintTexture(256, Math.round(256 * h / w), (c, W, H) => {
    c.fillStyle = pal[0]; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { c.fillStyle = pal[1 + (i % 2)]; c.beginPath(); c.arc(r() * W, H * (0.2 + r() * 0.5), 20 + r() * 50, 0, 7); c.fill(); }
    c.fillStyle = pal[2]; c.fillRect(0, H * 0.76, W, H * 0.24);
    c.fillStyle = pal[0]; c.font = "800 26px Helvetica, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(title, W / 2, H * 0.88);
  }));
  const grp = new THREE.Group();
  grp.add(box([w + 0.07, h + 0.07, 0.03], mat("#2b2320", { rough: 0.5 }), [0, 0, 0]));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(tex)); pl.position.z = 0.017; grp.add(pl);
  grp.position.set(...p); grp.rotation.y = ry; g.add(grp);
}
function pendant(g: THREE.Group, x: number, z: number, y = 1.72, color = "#e6a03c") {
  const c = new THREE.Group();
  c.add(cyl(0.004, 2.5 - y, mat("#1b1b1b"), [0, (2.5 - y) / 2 + 0.05, 0], false));
  const shade = sph([0.17, 0.11, 0.17], mat(color, { rough: 0.5, metal: 0.2, side: THREE.DoubleSide }), [0, 0.05, 0], false);
  c.add(shade);
  c.add(sph(0.075, glowMat("#fff0c8", 2.2), [0, -0.03, 0], false));
  c.position.set(x, y, z); g.add(c);
}
function chair(g: THREE.Group, x: number, z: number, yaw: number, color: string, back = true) {
  const c = new THREE.Group();
  const wood = mat(color, { rough: 0.6 });
  c.add(roundBox([0.36, 0.04, 0.36], 0.015, wood, [0, 0.29, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.add(cyl(0.017, 0.28, mat("#2a2420"), [sx * 0.15, 0.14, sz * 0.15], false));
  if (back) { c.add(roundBox([0.34, 0.2, 0.03], 0.012, wood, [0, 0.5, -0.17])); c.add(cyl(0.015, 0.2, mat("#2a2420"), [-0.14, 0.4, -0.17], false), cyl(0.015, 0.2, mat("#2a2420"), [0.14, 0.4, -0.17], false)); }
  c.position.set(x, 0, z); c.rotation.y = yaw; g.add(c);
}
function table(g: THREE.Group, x: number, z: number, top = "#caa57a") {
  g.add(cyl(0.38, 0.035, mat(top, { rough: 0.5 }), [x, 0.5, z]));
  g.add(cyl(0.035, 0.48, mat("#24262b", { metal: 0.4, rough: 0.4 }), [x, 0.25, z], false));
  g.add(cyl(0.2, 0.03, mat("#24262b", { metal: 0.4, rough: 0.4 }), [x, 0.015, z], false));
}
function takeaway(c: THREE.Group, x: number, y: number, z: number, color = "#f3efe6") {
  const geo = new THREE.CylinderGeometry(0.036, 0.027, 0.095, 18);
  const m = new THREE.Mesh(geo, mat(color, { rough: 0.6 })); m.position.set(x, y + 0.0475, z); m.castShadow = true; c.add(m);
  c.add(cyl(0.039, 0.014, mat("#2c2a28", { rough: 0.5 }), [x, y + 0.1, z]));
  c.add(cyl(0.03, 0.03, mat("#8a5a38", { rough: 0.8 }), [x, y + 0.05, z], false)); // sleeve
}
function laptop(parent: THREE.Group, x: number, y: number, z: number, yaw: number, page: "page" | "call") {
  const g = new THREE.Group();
  g.add(roundBox([0.3, 0.014, 0.21], 0.006, mat("#c9ccd2", { rough: 0.35, metal: 0.5 }), [0, 0.007, 0]));
  const lid = new THREE.Group(); lid.position.set(0, 0.012, -0.1); lid.rotation.x = -0.26;
  lid.add(roundBox([0.3, 0.2, 0.012], 0.005, mat("#c9ccd2", { rough: 0.35, metal: 0.5 }), [0, 0.1, 0]));
  const tex = keep(paintTexture(256, 170, (c, W, H) => {
    c.fillStyle = page === "page" ? "#f4f6fa" : "#121826"; c.fillRect(0, 0, W, H);
    if (page === "page") { c.fillStyle = "#3339a9"; c.fillRect(0, 0, W, 22); c.fillStyle = "#e1e5ee"; for (let i = 0; i < 4; i++) c.fillRect(16, 40 + i * 20, 130 - i * 14, 8); c.fillStyle = "#8a93a6"; c.font = "700 15px Helvetica, Arial"; c.textAlign = "center"; c.fillText("Loading…", W / 2, 138); }
    else { c.fillStyle = "#2a3350"; c.fillRect(24, 20, 100, 76); c.fillRect(134, 20, 100, 76); c.fillStyle = "#8a93a6"; c.font = "700 14px Helvetica, Arial"; c.textAlign = "center"; c.fillText("Call frozen", W / 2, 134); }
  }));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.178), keepM(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.8, color: 0x000000, roughness: 0.6 })));
  scr.position.set(0, 0.1, 0.0075); lid.add(scr);
  const sp = spinner(0.045, page === "page" ? 0x3339a9 : 0xffffff, 5.5, x * 3.1 + z); sp.position.set(0, 0.105, 0.0085); lid.add(sp);
  g.add(lid);
  g.position.set(x, y, z); g.rotation.y = yaw; parent.add(g);
}

/* ---------------------------------------------------------------- main builder */
export function buildCafeRoom() {
  const group = new THREE.Group();
  const WL = mat("#2f5a54", { rough: 0.8 }), WU = mat("#eadfc8", { rough: 0.9 }), TRIM = mat("#f3ece0", { rough: 0.6 }), WOOD = mat("#6b4a2f", { rough: 0.6 }), DARK = mat("#24262b", { rough: 0.5, metal: 0.3 });
  const SP = 0.95;
  const wallSeg = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    if (y0 < SP) group.add(boxR(x0, x1, y0, Math.min(y1, SP), z0, z1, WL));
    if (y1 > SP) group.add(boxR(x0, x1, Math.max(y0, SP), y1, z0, z1, WU));
  };
  const [X0, X1] = L.floorX, Z0 = L.backZ, Z1 = L.frontZ, H = L.H;
  /* floor + tile */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), texMat(plankTex(), { rough: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (Z0 + Z1) / 2); floor.receiveShadow = true; group.add(floor);
  const tile = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.5), texMat(tileTex(), { rough: 0.4 }));
  tile.rotation.x = -Math.PI / 2; tile.position.set(-2.5, 0.003, -3.45); tile.receiveShadow = true; group.add(tile);
  /* walls: back wall with window opening x 0.7..4.3, y 0.5..1.95 */
  const WX0 = 0.7, WX1 = 4.3, WY0 = 0.5, WY1 = 1.95, T = 0.2;
  wallSeg(X0 - T, WX0, 0, H, Z0 - T, Z0);
  wallSeg(WX1, X1 + T, 0, H, Z0 - T, Z0);
  wallSeg(WX0, WX1, 0, WY0, Z0 - T, Z0);
  wallSeg(WX0, WX1, WY1, H, Z0 - T, Z0);
  /* left wall with door opening z 0.4..1.4, y 0..1.6 */
  wallSeg(X0 - T, X0, 0, H, Z0 - T, 0.4);
  wallSeg(X0 - T, X0, 0, H, 1.4, Z1);
  wallSeg(X0 - T, X0, 1.6, H, 0.4, 1.4);
  wallSeg(X1, X1 + T, 0, H, Z0 - T, Z1); // right wall
  /* front wall (behind the camera, so reverse angles are closed too) */
  wallSeg(X0 - T, X1 + T, 0, H, Z1, Z1 + T);
  /* ceiling + beams */
  group.add(boxR(X0 - T, X1 + T, H, H + 0.15, Z0 - T, Z1 + T, mat("#f2ead9", { rough: 0.95 })));
  for (let i = 0; i < 6; i++) group.add(boxR(X0, X1, H - 0.16, H, -4.0 + i * 1.32, -3.88 + i * 1.32, mat("#5a3d28", { rough: 0.7 })));
  /* rails, skirting, picture rail */
  const rail = (x0: number, x1: number, z0: number, z1: number, y: number, h: number, m: THREE.Material) => group.add(boxR(x0, x1, y, y + h, z0, z1, m));
  rail(X0, WX0, Z0, Z0 + 0.04, SP - 0.02, 0.05, TRIM); rail(WX1, X1, Z0, Z0 + 0.04, SP - 0.02, 0.05, TRIM);
  rail(X0, X1, Z0, Z0 + 0.04, 0, 0.1, TRIM);
  rail(X0, X0 + 0.04, Z0, Z1, 0, 0.1, TRIM); rail(X1 - 0.04, X1, Z0, Z1, 0, 0.1, TRIM);
  rail(X0, X0 + 0.04, Z0, Z1, SP - 0.02, 0.05, TRIM); rail(X1 - 0.04, X1, Z0, Z1, SP - 0.02, 0.05, TRIM);
  rail(X0, X1, Z0, Z0 + 0.06, H - 0.1, 0.1, TRIM);
  /* window frame, mullions, sill */
  const fr = mat("#f6f0e4", { rough: 0.5 });
  group.add(boxR(WX0 - 0.02, WX0 + 0.07, WY0, WY1, Z0 - 0.2, Z0 + 0.05, fr), boxR(WX1 - 0.07, WX1 + 0.02, WY0, WY1, Z0 - 0.2, Z0 + 0.05, fr));
  group.add(boxR(WX0, WX1, WY1 - 0.07, WY1 + 0.02, Z0 - 0.2, Z0 + 0.05, fr), boxR(WX0 - 0.05, WX1 + 0.05, WY0 - 0.04, WY0 + 0.02, Z0 - 0.2, Z0 + 0.14, fr));
  for (const f of [1 / 3, 2 / 3]) group.add(boxR(WX0 + (WX1 - WX0) * f - 0.025, WX0 + (WX1 - WX0) * f + 0.025, WY0, WY1, Z0 - 0.12, Z0 - 0.06, fr));
  group.add(boxR(WX0, WX1, 1.45, 1.49, Z0 - 0.12, Z0 - 0.06, fr));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WY1 - WY0), keepM(new THREE.MeshBasicMaterial({ color: 0xdfeeff, transparent: true, opacity: 0.05, depthWrite: false })));
  glass.position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2, Z0 - 0.09); group.add(glass);
  /* door (left wall) */
  group.add(boxR(X0 - 0.02, X0 + 0.06, 0, 1.6, 0.34, 0.42, fr), boxR(X0 - 0.02, X0 + 0.06, 0, 1.6, 1.38, 1.46, fr), boxR(X0 - 0.02, X0 + 0.06, 1.6, 1.68, 0.34, 1.46, fr));
  group.add(boxR(X0 - 0.14, X0 - 0.07, 0, 1.6, 0.42, 1.38, mat("#3b5f7a", { rough: 0.5 })));
  group.add(boxR(X0 - 0.065, X0 - 0.06, 0.8, 1.45, 0.52, 1.28, glowMat("#dfeeff", 0.7)));
  group.add(sph(0.025, mat("#d8b45a", { metal: 0.7, rough: 0.3 }), [X0 + 0.05, 0.75, 0.5]));
  const pushSign = textPlane(["PUSH"], 0.22, 0.09, { bg: "#f3ece0", color: "#2b2320", radius: 0.01 }); pushSign.rotation.y = Math.PI / 2; pushSign.position.set(X0 + 0.07, 0.95, 0.5); group.add(pushSign);
  group.add(box([0.04, 0.012, 0.7], mat("#6b2d2d", { rough: 0.95 }), [X0 + 0.48, 0.006, 0.9], false));
  /* sun-side window glow & "OPEN" sign hanging in the window */
  const open = textPlane(["OPEN"], 0.5, 0.2, { bg: "#241816", color: "#ff6a4a", emissive: true, ei: 1.6, radius: 0.03, px: 200 }); open.position.set(1.45, 1.72, Z0 - 0.04); open.rotation.y = Math.PI; open.rotation.y = 0; group.add(open);
  const openBack = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2), open.material); openBack.position.copy(open.position).add(new THREE.Vector3(0, 0, -0.005)); openBack.rotation.y = Math.PI; group.add(openBack);
  group.add(cyl(0.003, 0.3, mat("#222"), [1.3, 1.9, Z0 - 0.04], false), cyl(0.003, 0.3, mat("#222"), [1.6, 1.9, Z0 - 0.04], false));
  /* clock + posters + wall sign */
  const clk = new THREE.Group(); clk.position.set(X1 - 0.05, 1.7, -1.3); clk.rotation.y = -Math.PI / 2;
  const face = keep(paintTexture(128, 128, (c, W) => { c.fillStyle = "#f8f3e6"; c.beginPath(); c.arc(W / 2, W / 2, W / 2, 0, 7); c.fill(); c.fillStyle = "#2b2320"; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.fillRect(W / 2 + Math.sin(a) * 52 - 2, W / 2 - Math.cos(a) * 52 - 2, 4, 4); } }));
  clk.add(cyl(0.16, 0.04, mat("#3a2a1c", { rough: 0.5 }), [0, 0, 0.0]).rotateX(Math.PI / 2));
  const cf = new THREE.Mesh(new THREE.CircleGeometry(0.145, 28), texMat(face)); cf.position.z = 0.022; clk.add(cf);
  const h1 = box([0.012, 0.09, 0.006], mat("#222"), [-0.02, 0.03, 0.026], false); h1.rotation.z = 0.8; clk.add(h1);
  const h2 = box([0.008, 0.125, 0.006], mat("#222"), [0.04, 0.02, 0.03], false); h2.rotation.z = -1.0; clk.add(h2);
  group.add(clk);
  poster(group, [X1 - 0.03, 1.5, 0.4], 0.5, 0.7, 1, "ORIGINS", -Math.PI / 2);
  poster(group, [X1 - 0.03, 1.5, 1.2], 0.5, 0.7, 2, "SLOW MORNINGS", -Math.PI / 2);
  poster(group, [-4.9, 1.45, -2.0], 0.5, 0.66, 3, "BEAN & BREW", Math.PI / 2);
  poster(group, [-4.9, 1.45, -1.2], 0.42, 0.56, 4, "LATTE", Math.PI / 2);
  const cafeSign = textPlane(["KETTLE & BEAN", "corner coffee house"], 1.4, 0.34, { bg: "#2f5a54", color: "#f3ece0", radius: 0.03, weight: "800" });
  cafeSign.position.set(3.0, 2.2, Z0 + 0.03); group.add(cafeSign);

  /* ---------- counter ---------- */
  const [cx0, cx1] = [-4.7, -0.4];
  group.add(boxR(cx0, cx1, 0.08, 0.5, L.counterBack, L.counterFront, mat("#3f6b63", { rough: 0.65 }), true));
  group.add(boxR(cx0, cx1, 0, 0.08, L.counterBack, L.counterFront - 0.02, mat("#1d2523", { rough: 0.8 })));
  group.add(boxR(cx0 - 0.04, cx1 + 0.04, 0.5, L.counterTop, L.counterBack - 0.04, L.counterFront + 0.07, mat("#7a5232", { rough: 0.45 }), true));
  for (let i = 0; i < 22; i++) group.add(boxR(cx0 + 0.1 + i * 0.195, cx0 + 0.13 + i * 0.195, 0.12, 0.46, L.counterFront, L.counterFront + 0.012, mat("#e8dcc3", { rough: 0.7 }), false));
  group.add(boxR(cx0 - 0.04, cx1 + 0.04, 0.38, 0.4, L.counterFront, L.counterFront + 0.04, mat("#9b7a4c", { metal: 0.5, rough: 0.35 }))); // foot rail
  /* back bar + shelves */
  group.add(boxR(-4.9, -0.4, 0, 0.5, Z0, -3.72, mat("#3f6b63", { rough: 0.65 }), true), boxR(-4.9, -0.4, 0.5, 0.54, Z0, -3.68, mat("#7a5232", { rough: 0.45 }), true));
  for (const [y, w] of [[1.05, 4.2], [1.3, 4.2]] as const) group.add(boxR(-4.9, -4.9 + w, y, y + 0.035, Z0, Z0 + 0.3, WOOD));
  const mugCols = ["#f2eee4", "#d96a4a", "#4f8a9b", "#e8c25a", "#7a9a5a"];
  for (let i = 0; i < 12; i++) { const m = makeMug(mugCols[i % 5], false); m.position.set(-4.75 + i * 0.24, 1.085, Z0 + 0.18); m.rotation.y = i * 0.7; m.traverse((o) => ((o as THREE.Mesh).castShadow = false)); group.add(m); }
  const jr = mulberry32(11);
  for (let i = 0; i < 8; i++) { const hgt = 0.12 + jr() * 0.07; group.add(cyl(0.045, hgt, mat(["#e8d8b8", "#9a6a3c", "#d6c19a"][i % 3], { rough: 0.5 }), [-4.1 + i * 0.4, 1.335 + hgt / 2, Z0 + 0.15], false)); group.add(cyl(0.048, 0.02, mat("#222"), [-4.1 + i * 0.4, 1.34 + hgt, Z0 + 0.15], false)); }
  // bean bags on lower shelf row
  for (let i = 0; i < 4; i++) group.add(roundBox([0.13, 0.2, 0.06], 0.02, mat(["#8a3a2a", "#2e5a4a", "#d8b04a", "#3a4a7a"][i], { rough: 0.8 }), [-1.8 + i * 0.3, 1.19, Z0 + 0.18], false));
  trailing(group, -4.85, 1.3, Z0 + 0.15, 7, 3);
  plant(group, -4.55, 1.335, Z0 + 0.15, 0.7, 4);
  const menu = textPlane(["TODAY AT THE COUNTER", "Flat white ......... 3.80", "Oat latte ........... 4.20", "Cortado ............. 3.40", "Cinnamon bun ..... 3.10", "Filter coffee, refills"], 2.6, 0.78, { bg: "#22302d", color: "#f2eee2", radius: 0.03, weight: "600", font: '"Marker Felt", "Comic Sans MS", Helvetica, sans-serif' });
  menu.position.set(-3.4, 1.78, Z0 + 0.05);
  group.add(menu);
  group.add(boxR(-4.73, -2.07, 1.37, 1.4, Z0, Z0 + 0.06, WOOD, false), boxR(-4.73, -2.07, 2.17, 2.2, Z0, Z0 + 0.06, WOOD, false), boxR(-4.73, -4.7, 1.37, 2.2, Z0, Z0 + 0.06, WOOD, false), boxR(-2.1, -2.07, 1.37, 2.2, Z0, Z0 + 0.06, WOOD, false));
  /* wall router with dead internet light */
  const router = new THREE.Group(); router.position.set(-1.15, 1.6, Z0 + 0.12);
  group.add(boxR(-1.5, -0.8, 1.56, 1.59, Z0, Z0 + 0.2, WOOD, false));
  router.add(roundBox([0.26, 0.05, 0.17], 0.012, mat("#f1f1f1", { rough: 0.4 }), [0, 0.03, 0]));
  for (const ax of [-0.1, 0.1]) router.add(cyl(0.006, 0.14, mat("#f1f1f1"), [ax, 0.12, -0.05], false));
  const dead = mat("#3a2f2f", { rough: 0.6 });
  const leds: THREE.Mesh[] = [];
  [["#37d46a", 1], ["#2c3a30", 0], ["#3a2f2f", 0]].forEach(([c], i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), i === 0 ? keepM(new THREE.MeshStandardMaterial({ color: 0, emissive: new THREE.Color(c as string), emissiveIntensity: 1.1 })) : dead); m.position.set(-0.08 + i * 0.05, 0.057, 0.055); leds.push(m); router.add(m); });
  const rl = textPlane(["WI-FI"], 0.08, 0.025, { color: "#8a8f98", px: 160 }); rl.rotation.x = -Math.PI / 2; rl.position.set(0.09, 0.0565, 0.05); router.add(rl);
  group.add(router);
  /* ---------- items on the counter ---------- */
  // espresso machine
  const mach = new THREE.Group(); mach.position.set(-4.1, L.counterTop, -2.68);
  mach.add(roundBox([0.78, 0.34, 0.34], 0.03, mat("#c9ced6", { rough: 0.22, metal: 0.85, env: 1.0 }), [0, 0.2, 0]));
  mach.add(roundBox([0.8, 0.04, 0.36], 0.015, mat("#26282d", { rough: 0.4, metal: 0.4 }), [0, 0.03, 0]));
  mach.add(roundBox([0.7, 0.03, 0.3], 0.01, mat("#26282d", { rough: 0.4, metal: 0.4 }), [0, 0.385, 0]));
  for (const gx of [-0.2, 0.2]) { mach.add(cyl(0.05, 0.05, mat("#2c2e33", { metal: 0.6, rough: 0.35 }), [gx, 0.14, 0.17])); mach.add(roundBox([0.04, 0.03, 0.15], 0.01, mat("#14161a"), [gx, 0.14, 0.27])); }
  const boiler = cyl(0.07, 0.5, mat("#d9dde3", { rough: 0.2, metal: 0.9, env: 1.0 }), [0, 0.47, -0.02]); boiler.rotation.z = Math.PI / 2; mach.add(boiler);
  mach.add(box([0.5, 0.05, 0.012], mat("#b3362b", { rough: 0.4 }), [0, 0.3, 0.172], false));
  mach.add(cyl(0.035, 0.035, mat("#d8d4c8"), [0, 0.41, 0], false), sph(0.05, mat("#d8d4c8", { metal: 0.5 }), [-0.3, 0.37, -0.02], false));
  mach.add(cyl(0.04, 0.012, glowMat("#ffd27a", 1.3), [0.28, 0.25, 0.172], false).rotateX(Math.PI / 2));
  mach.add(cyl(0.012, 0.18, mat("#b9bcc2", { metal: 0.8, rough: 0.3 }), [0.38, 0.2, 0.1]));
  for (let i = 0; i < 4; i++) mach.add(cyl(0.03, 0.05, mat("#f2eee4"), [-0.25 + i * 0.07, 0.435, 0], false));
  group.add(mach);
  // takeaway cups + steam sources registered below
  const cups = new THREE.Group(); group.add(cups);
  takeaway(cups, -1.92, L.counterTop, -2.62); takeaway(cups, -3.65, L.counterTop, -2.66, "#e9d9bf");
  // cash register
  const reg = new THREE.Group(); reg.position.set(-3.05, L.counterTop, -2.68);
  reg.add(roundBox([0.26, 0.1, 0.27], 0.015, mat("#3c3f46", { rough: 0.45, metal: 0.3 }), [0, 0.07, 0]));
  const regTop = roundBox([0.24, 0.12, 0.05], 0.012, mat("#3c3f46", { rough: 0.45, metal: 0.3 }), [0, 0.17, 0.0]); regTop.rotation.x = -0.4; reg.add(regTop);
  const regScr = box([0.2, 0.08, 0.004], glowMat("#9ee0ff", 0.55), [0, 0.172, 0.036], false); regScr.rotation.x = -0.4; reg.add(regScr);
  const drawer = new THREE.Group(); drawer.position.set(0, 0.03, 0);
  drawer.add(box([0.23, 0.03, 0.25], mat("#8f939c", { metal: 0.6, rough: 0.35 }), [0, 0, 0]));
  drawer.add(box([0.2, 0.012, 0.22], mat("#d9d2c0"), [0, 0.012, 0], false));
  for (let i = 0; i < 4; i++) drawer.add(cyl(0.016, 0.004, mat("#c9a95a", { metal: 0.8, rough: 0.3 }), [-0.06 + i * 0.04, 0.02, -0.04 + (i % 2) * 0.05], false));
  reg.add(drawer);
  group.add(reg);
  // POS tablet (dead) lying flat-ish, facing up
  const tablet = new THREE.Group(); tablet.position.set(-2.62, L.counterTop + 0.016, -2.68); tablet.rotation.x = -0.12;
  tablet.add(roundBox([0.2, 0.004, 0.15], 0.004, mat("#14151a", { rough: 0.35, metal: 0.4 })));
  const tTex = keep(paintTexture(256, 180, (c, W, H) => { c.fillStyle = "#eef1f7"; c.fillRect(0, 0, W, H); c.fillStyle = "#3339a9"; c.fillRect(0, 0, W, 24); c.fillStyle = "#8a93a6"; c.font = "700 18px Helvetica, Arial"; c.textAlign = "center"; c.fillText("Orders unavailable", W / 2, 148); c.fillStyle = "#dfe3ec"; for (let i = 0; i < 3; i++) c.fillRect(30, 40 + i * 20, 150 - i * 20, 8); }));
  const tScr = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), keepM(new THREE.MeshStandardMaterial({ map: tTex, emissiveMap: tTex, emissive: 0xffffff, emissiveIntensity: 0.75, color: 0, roughness: 0.6 })));
  tScr.rotation.x = -Math.PI / 2; tScr.position.y = 0.0085; tablet.add(tScr);
  const tsp = spinner(0.035, 0x3339a9, 5, 1.3); tsp.rotation.x = -Math.PI / 2; tsp.position.set(0, 0.0095, -0.005); tablet.add(tsp);
  group.add(tablet);
  // readers
  const reader1 = makeReader("ready", "#58c4ff"); reader1.group.position.set(L.readerX, L.counterTop, L.readerZ); reader1.group.rotation.y = 0.6; group.add(reader1.group);
  const reader2 = makeReader("offlineok", "#3be07f"); reader2.group.position.set(L.reader2X, L.counterTop, L.readerZ); reader2.group.scale.setScalar(0.82); reader2.group.rotation.y = 0.45; group.add(reader2.group);
  const tag = textPlane(["WORKS", "OFFLINE"], 0.17, 0.12, { bg: "#e8dcc3", color: "#2b2320", radius: 0.01, px: 1100 }); tag.rotation.y = 0.45; tag.position.set(L.reader2X + 0.15, L.counterTop + 0.075, -2.66); group.add(tag);
  group.add(box([0.15, 0.012, 0.05], mat("#e8dcc3"), [L.reader2X + 0.15, L.counterTop + 0.006, -2.66], false));
  // tip jar
  group.add(cyl(0.06, 0.15, mat("#cfe6e8", { rough: 0.1, opacity: 0.55 }), [-1.74, L.counterTop + 0.075, -2.62], false));
  for (let i = 0; i < 6; i++) group.add(cyl(0.02, 0.004, mat("#c9a95a", { metal: 0.8, rough: 0.35 }), [-1.74 + ((i % 3) - 1) * 0.02, L.counterTop + 0.01 + (i > 2 ? 0.006 : 0), -2.62 + (i % 2) * 0.02], false));
  const tipTag = textPlane(["TIPS"], 0.11, 0.045, { bg: "#e8dcc3", color: "#2b2320", radius: 0.006, px: 1300 }); tipTag.position.set(-1.74, L.counterTop + 0.06, -2.557); group.add(tipTag);
  // pastry case
  const pc = new THREE.Group(); pc.position.set(-0.66, L.counterTop, -2.66); pc.scale.x = 0.74;
  pc.add(box([0.66, 0.03, 0.34], mat("#2f5a54"), [0, 0.015, 0]));
  pc.add(box([0.66, 0.2, 0.34], mat("#d8ecee", { rough: 0.05, opacity: 0.22 }), [0, 0.13, 0], false));
  pc.add(box([0.66, 0.014, 0.34], mat("#c9d2d4", { rough: 0.2, metal: 0.4 }), [0, 0.12, 0], false));
  const pr = mulberry32(8);
  for (let i = 0; i < 5; i++) { const c = sph([0.05, 0.026, 0.03], mat("#d9a24f", { rough: 0.6 }), [-0.24 + i * 0.12, 0.057, 0.0 + (pr() - 0.5) * 0.05], false); c.rotation.y = pr() - 0.5; pc.add(c); }
  for (let i = 0; i < 5; i++) { const d = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.013, 8, 14), mat(["#e8a8c0", "#8a5a38", "#f2e6c4"][i % 3], { rough: 0.6 })); d.rotation.x = Math.PI / 2; d.position.set(-0.24 + i * 0.12, 0.147, 0.0); d.castShadow = false; pc.add(d); }
  for (let i = 0; i < 3; i++) pc.add(cyl(0.032, 0.03, mat("#f3dca0", { rough: 0.7 }), [-0.2 + i * 0.2, 0.172, 0.0], false));
  group.add(pc);
  // cake dome + sugar + napkins
  group.add(cyl(0.12, 0.012, mat("#f2eee4"), [-3.5, L.counterTop + 0.006, -2.62], false), cyl(0.075, 0.07, mat("#c0825a"), [-3.5, L.counterTop + 0.047, -2.62], false), sph([0.12, 0.1, 0.12], mat("#e8f2f4", { rough: 0.05, opacity: 0.25 }), [-3.5, L.counterTop + 0.07, -2.62], false));
  group.add(roundBox([0.07, 0.07, 0.1], 0.01, mat("#c8c8c8", { metal: 0.6, rough: 0.3 }), [-1.95, L.counterTop + 0.035, -2.8], false));
  for (let i = 0; i < 4; i++) group.add(box([0.05, 0.004, 0.05], mat("#fff"), [-1.2 + i * 0.01, L.counterTop + 0.004 + i * 0.004, -2.78], false));
  // coins on counter (for the cash beat), exposed so s2 can show/hide them
  const coins = new THREE.Group();
  for (let i = 0; i < 4; i++) coins.add(cyl(0.02, 0.004, mat("#c9a95a", { metal: 0.8, rough: 0.3 }), [-2.3 + (i % 2) * 0.045, 0.002 + (i > 1 ? 0.004 : 0), -2.68 + ((i + 1) % 2) * 0.03], false));
  coins.position.y = L.counterTop; group.add(coins);

  /* ---------- seating, tables, details ---------- */
  const SEAT = {
    t1: { tx: 1.8, tz: -1.5, cz: -0.95 }, t2: { tx: 3.5, tz: -1.95, cz: -1.4 }, t3: { tx: -3.9, tz: -0.6, cz: -0.05 },
  };
  for (const s of Object.values(SEAT)) { table(group, s.tx, s.tz); chair(group, s.tx, s.cz, Math.PI, "#7a5a3a"); }
  table(group, 0.5, 0.2, "#d9c4a0"); chair(group, 0.5, 0.78, Math.PI, "#b05a3a"); chair(group, 0.5, -0.38, 0, "#4f8a9b");
  table(group, -1.2, 1.9, "#d9c4a0"); chair(group, -1.2, 2.45, Math.PI, "#4f8a9b"); chair(group, -1.2, 1.35, 0, "#b05a3a");
  table(group, 2.6, 1.7, "#caa57a"); chair(group, 2.1, 1.7, -Math.PI / 2, "#7a5a3a"); chair(group, 3.1, 1.7, Math.PI / 2, "#b05a3a");
  // sofa nook on the right wall
  group.add(roundBox([0.7, 0.34, 1.5], 0.06, mat("#6d7f5a", { rough: 0.9 }), [4.55, 0.2, 2.3]), roundBox([0.2, 0.5, 1.5], 0.06, mat("#6d7f5a", { rough: 0.9 }), [4.8, 0.4, 2.3]));
  for (let i = 0; i < 2; i++) group.add(roundBox([0.22, 0.2, 0.08], 0.03, mat(["#e8c25a", "#d96a4a"][i], { rough: 0.9 }), [4.5, 0.43, 2.0 + i * 0.6]));
  group.add(cyl(0.2, 0.03, mat("#caa57a"), [3.85, 0.3, 2.3], false), cyl(0.03, 0.28, DARK, [3.85, 0.14, 2.3], false));
  group.add(roundBox([0.32, 0.03, 0.22], 0.01, mat("#7a3b2a"), [3.85, 0.33, 2.3], false));
  // laptops + phone/mug clutter on tables
  laptop(group, SEAT.t1.tx, 0.518, SEAT.t1.cz - 0.52, 0, "page");
  laptop(group, SEAT.t3.tx, 0.518, SEAT.t3.cz - 0.52, 0, "call");
  const tclutter = (x: number, z: number, c: string) => { const m = makeMug(c); m.position.set(x, 0.518, z); group.add(m); };
  tclutter(SEAT.t1.tx + 0.2, SEAT.t1.tz - 0.05, "#d96a4a"); tclutter(SEAT.t2.tx - 0.15, SEAT.t2.tz - 0.1, "#4f8a9b"); tclutter(SEAT.t3.tx + 0.22, SEAT.t3.tz + 0.02, "#e8c25a");
  tclutter(0.62, 0.15, "#f2eee4"); tclutter(0.4, 0.28, "#d96a4a"); tclutter(-1.1, 1.9, "#4f8a9b"); tclutter(2.65, 1.65, "#f2eee4");
  group.add(cyl(0.1, 0.012, mat("#f2eee4"), [0.48, 0.52, 0.1], false), sph([0.06, 0.028, 0.034], mat("#d9a24f"), [0.48, 0.545, 0.1], false));
  group.add(cyl(0.025, 0.07, mat("#e8d8b8", { rough: 0.4 }), [2.6, 0.55, 1.78], false), cyl(0.004, 0.08, mat("#3f8a4f"), [2.6, 0.62, 1.78], false), sph(0.02, mat("#e76f51"), [2.6, 0.67, 1.78], false));
  for (const [x, z] of [[1.8, -1.65], [3.5, -2.1], [0.5, 0.35], [-3.9, -0.7]] as const) group.add(roundBox([0.05, 0.05, 0.04], 0.006, mat("#c8c8c8", { metal: 0.6, rough: 0.3 }), [x + 0.1, 0.545, z + 0.08], false));
  // plants
  plant(group, 0.95, 0.5, -3.96, 0.9, 21); plant(group, 2.9, 0.5, -3.97, 1.1, 22, "#6a8f9a"); plant(group, 4.1, 0.5, -3.95, 0.8, 23);
  plant(group, 4.5, 0, -3.5, 3.6, 24, "#a8574a"); plant(group, -4.6, 0, 0.5 + 1.9, 3.0, 25, "#6a8f9a"); plant(group, -4.5, 0, -0.5, 2.4, 26);
  trailing(group, -4.2, 2.05, 1.5, 9, 27);
  group.add(cyl(0.004, 0.35, mat("#222"), [-4.2, 2.3, 1.5], false), cyl(0.09, 0.07, mat("#b5654a"), [-4.2, 2.1, 1.5], false));
  // bookshelf on the right wall
  group.add(boxR(X1 - 0.3, X1 - 0.02, 0.1, 1.3, -0.7, 0.3, mat("#6b4a2f", { rough: 0.7 }), true));
  const bk = mulberry32(31), bc = ["#c24d4d", "#3b6ea5", "#e0a82e", "#4a9a6b", "#8f5fb0", "#e8e2d4"];
  for (let sh = 0; sh < 3; sh++) { group.add(boxR(X1 - 0.3, X1 - 0.02, 0.1 + sh * 0.42, 0.12 + sh * 0.42, -0.7, 0.3, WOOD)); let z = -0.66; while (z < 0.25) { const w = 0.03 + bk() * 0.03; group.add(box([0.2, 0.2 + bk() * 0.1, w], mat(bc[Math.floor(bk() * 6)], { rough: 0.8 }), [X1 - 0.16, 0.24 + sh * 0.42 + 0.0, z + w / 2], false)); z += w + 0.006; } }
  // coat rack by the door, umbrella stand, bike on the wall
  group.add(cyl(0.015, 1.5, mat("#2a2420"), [-4.75, 0.75, 1.9], false), cyl(0.12, 0.02, mat("#2a2420"), [-4.75, 0.01, 1.9], false));
  group.add(roundBox([0.22, 0.4, 0.1], 0.04, mat("#8a3a2a", { rough: 0.8 }), [-4.68, 1.2, 1.9], false));
  group.add(cyl(0.09, 0.34, mat("#4a4f57", { metal: 0.5 }), [-4.6, 0.17, 0.2], false), cyl(0.008, 0.4, mat("#222"), [-4.62, 0.4, 0.2], false));
  // pendants
  pendant(group, -2.3, -1.3); pendant(group, -0.6, -1.3, 1.72, "#4f8a9b"); pendant(group, 1.8, -1.5); pendant(group, 3.5, -1.9, 1.72, "#4f8a9b"); pendant(group, 0.5, 0.2); pendant(group, -3.9, -0.6);
  // string lights along the beam
  for (let i = 0; i < 12; i++) group.add(sph(0.018, glowMat("#ffd9a0", 2), [-4.5 + i * 0.75, 2.26 - Math.sin((i / 11) * Math.PI * 4) * 0.05 - 0.02, -4.1], false));

  /* ---------- street outside ---------- */
  const out = new THREE.Group(); group.add(out);
  const SC = { sk: 0xbfd2e0 };
  const pave = mat("#b9b4aa", { rough: 0.95 }), road = mat("#4a4d55", { rough: 0.95 });
  out.add(boxR(-60, 60, -0.3, -0.001, -7.2, Z0 - 0.2, pave), boxR(-60, 60, -0.3, -0.001, -12.2, -7.2, road), boxR(-60, 60, -0.3, -0.001, -17.5, -12.2, pave));
  out.add(boxR(-60, 60, -0.12, 0.0, -7.3, -7.2, mat("#cfcbc2", { rough: 0.8 })));
  const dashGeo = new THREE.BoxGeometry(1, 1, 1);
  const dashes = new THREE.InstancedMesh(dashGeo, mat("#f3ecd2", { rough: 0.9 }), 40);
  const dm = new THREE.Matrix4();
  for (let i = 0; i < 40; i++) { dm.compose(new THREE.Vector3(-58 + i * 3, 0.002, -9.7), new THREE.Quaternion(), new THREE.Vector3(1.4, 0.004, 0.08)); dashes.setMatrixAt(i, dm); }
  out.add(dashes);
  // cross avenue to the horizon through the building gap
  out.add(boxR(1.2, 4.6, -0.3, -0.002, -90, -17.5, road));
  const dashes2 = new THREE.InstancedMesh(dashGeo, mat("#f3ecd2", { rough: 0.9 }), 30);
  for (let i = 0; i < 30; i++) { dm.compose(new THREE.Vector3(2.9, 0.002, -20 - i * 2.8), new THREE.Quaternion(), new THREE.Vector3(0.08, 0.004, 1.3)); dashes2.setMatrixAt(i, dm); }
  out.add(dashes2);
  // buildings
  const br = mulberry32(77);
  const facade = (x0: number, x1: number, z: number, floors: number, color: string) => {
    const hgt = floors * 1.15 + 0.7;
    out.add(boxR(x0, x1, 0, hgt, z - 4, z, mat(color, { rough: 0.9 })));
    out.add(boxR(x0 - 0.1, x1 + 0.1, hgt, hgt + 0.1, z - 4, z + 0.12, mat("#ddd5c4")));
    const cols = Math.floor((x1 - x0) / 1.4), glass = new THREE.InstancedMesh(dashGeo, mat("#7f98ab", { rough: 0.15, metal: 0.3, env: 1 }), cols * floors), lit = new THREE.InstancedMesh(dashGeo, glowMat("#ffe2a8", 0.35), cols * floors);
    let n = 0, nl = 0;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const px = x0 + 0.7 + c * 1.4, py = 1.55 + f * 1.15;
      dm.compose(new THREE.Vector3(px, py, z + 0.012), new THREE.Quaternion(), new THREE.Vector3(0.7, 0.68, 0.04));
      if (br() < 0.14) lit.setMatrixAt(nl++, dm); else glass.setMatrixAt(n++, dm);
      out.add(boxR(px - 0.4, px + 0.4, py - 0.38, py - 0.34, z, z + 0.1, mat("#ddd5c4")));
    }
    glass.count = n; lit.count = nl; out.add(glass, lit);
    // shopfront
    const aw = ["#c24d4d", "#3b6ea5", "#e0a82e", "#4a9a6b"][Math.floor(br() * 4)];
    for (let c = 0; c + 2 < cols; c += 3) {
      const sx = x0 + 0.7 + c * 1.4 + 1.4;
      out.add(boxR(sx - 1.6, sx + 1.6, 0.05, 1.0, z, z + 0.04, glowMat("#fff2d6", 0.4)));
      out.add(boxR(sx - 1.7, sx + 1.7, 1.05, 1.18, z, z + 0.7, mat(aw, { rough: 0.8 })));
    }
  };
  facade(-45, 1.0, -17.5, 5, "#c9b79c"); facade(-18, -4, -17.5, 6, "#b9825f"); facade(4.8, 20, -17.5, 6, "#9fb3bd"); facade(20, 50, -17.5, 5, "#cdb7a3");
  facade(-45, -16, -17.5, 3, "#bcae98");
  const signs: [string, number][] = [["MOSS BOOKS", -8], ["QUICK STITCH", -14.4], ["Pharmacy", 8.6], ["NOODLE BAR", 14.5], ["FLORIST", -2.4]];
  for (const [txt, x] of signs) { const s = textPlane([txt], 1.9, 0.38, { bg: "#2b2a30", color: "#f3ece0", radius: 0.02, px: 140 }); s.position.set(x, 1.4, -17.35); out.add(s); }
  // skyline far away, fogged
  const sk = mulberry32(9);
  for (let i = 0; i < 22; i++) { const w = 1.6 + sk() * 2.6, h = 4 + sk() * 16; const x = 1.0 + (sk() - 0.5) * 30 + (i % 2 ? 6 : -6); out.add(boxR(x - w / 2, x + w / 2, 0, h, -95 - sk() * 30, -95 - sk() * 30 - 5, mat("#a9bac8", { rough: 1 }))); }
  for (const [x0, x1] of [[-1, 1.2], [4.6, 7]] as const) out.add(boxR(x0 - 0.001 + (x0 === -1 ? 0 : 0), x1, 0, 6.6, -90, -17.5, mat("#c2b6a2")));
  out.add(boxR(-1, 1.2, 0, 6.6, -90, -17.5, mat("#bfae94")), boxR(4.6, 7, 0, 7.2, -90, -17.5, mat("#a8b7c0")));
  // lamp posts, trees, cars, bench, bins, traffic light
  for (const x of [-8.5, -2.5, 6, 12]) { out.add(cyl(0.035, 2.0, mat("#2b2f36", { metal: 0.4 }), [x, 1.0, -7.0], false)); out.add(roundBox([0.35, 0.06, 0.12], 0.02, mat("#2b2f36"), [x + 0.14, 2.0, -7.0], false)); out.add(sph(0.05, glowMat("#fff2cf", 0.4), [x + 0.25, 1.96, -7.0], false)); }
  for (const x of [-5.5, 3, 9.5, -11]) { out.add(cyl(0.05, 0.6, mat("#5a4030", { rough: 0.9 }), [x, 0.3, -5.6], false)); for (let k = 0; k < 4; k++) out.add(sph(0.38 - k * 0.04, mat(["#4f9d5a", "#3f8a4f", "#6aa85a", "#3f8a4f"][k], { rough: 0.9 }), [x + Math.sin(k * 2.1) * 0.28, 0.95 + (k % 2) * 0.22 + k * 0.05, -5.6 + Math.cos(k * 2.1) * 0.25], false)); }
  const car = (x: number, color: string, yaw = 0) => { const c = new THREE.Group(); c.add(roundBox([1.15, 0.26, 0.55], 0.1, mat(color, { rough: 0.35, metal: 0.4 }), [0, 0.2, 0], false), roundBox([0.66, 0.2, 0.5], 0.08, mat(color, { rough: 0.35, metal: 0.4 }), [-0.05, 0.42, 0], false), roundBox([0.6, 0.12, 0.52], 0.05, mat("#27323a", { rough: 0.1 }), [-0.05, 0.43, 0], false)); for (const wx of [-0.35, 0.37]) for (const wz of [-0.27, 0.27]) { const w = cyl(0.1, 0.07, mat("#1a1a1c"), [wx, 0.1, wz], false); w.rotation.x = Math.PI / 2; c.add(w); } c.position.set(x, 0, -7.9); c.rotation.y = yaw; out.add(c); };
  car(-3.6, "#d96a4a"); car(-6.9, "#3b6ea5"); car(7.5, "#e0c25a"); car(-14, "#6a8f7a"); car(11.6, "#c9c9c4");
  out.add(roundBox([1.2, 0.05, 0.4], 0.02, WOOD, [-10, 0.35, -5.0], false)); out.add(roundBox([1.2, 0.4, 0.05], 0.02, WOOD, [-10, 0.55, -5.2], false));
  out.add(cyl(0.17, 0.55, mat("#3a4a47", { rough: 0.7 }), [-1.5, 0.28, -5.0], false), cyl(0.17, 0.55, mat("#3a4a47", { rough: 0.7 }), [14, 0.28, -5.0], false));
  out.add(cyl(0.02, 1.6, mat("#2b2f36", { metal: 0.4 }), [5.3, 0.8, -5.0], false));
  const bus = textPlane(["BUS", "14"], 0.3, 0.4, { bg: "#3b6ea5", color: "#fff", radius: 0.02 }); bus.position.set(5.3, 1.5, -4.97); out.add(bus);
  // cycling traffic light at the gap corner (local controller keeps running)
  const tlMats = ["#ff3b30", "#ffb020", "#31d158"].map((c) => keepM(new THREE.MeshStandardMaterial({ color: 0x050505, emissive: new THREE.Color(c), emissiveIntensity: 0 })));
  out.add(cyl(0.03, 1.6, mat("#2b2f36", { metal: 0.4 }), [0.5, 0.8, -7.0], false), roundBox([0.16, 0.44, 0.1], 0.03, mat("#1b1d22"), [0.5, 1.65, -7.0], false));
  tlMats.forEach((m, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), m); l.position.set(0.5, 1.78 - i * 0.14, -6.94); out.add(l); });
  out.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });

  /* ---------- steam (one shared material, one InstancedMesh) ---------- */
  const steamSrc: V3[] = [[-1.92, L.counterTop + 0.11, -2.62], [-3.65, L.counterTop + 0.11, -2.66], [-4.1 + 0.38, L.counterTop + 0.33, -2.68 + 0.1], [0.62, 0.575, 0.15], [-1.1, 0.575, 1.9], [SEAT.t1.tx + 0.2, 0.575, SEAT.t1.tz - 0.05]];
  const NP = 7;
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), keepM(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, depthWrite: false })), steamSrc.length * NP);
  steam.frustumCulled = false; group.add(steam);
  const sr = mulberry32(99);
  const sOff = Array.from({ length: steamSrc.length * NP }, () => [sr(), sr() * 6.28, 0.6 + sr() * 0.8]);

  /* ---------- practical lights ---------- */
  const p1 = new THREE.PointLight(0xffd9a0, 2.4, 9, 2); p1.position.set(-1.6, 2.15, -0.4); group.add(p1);
  const p2 = new THREE.PointLight(0xffe3bd, 2.0, 9, 2); p2.position.set(2.2, 2.15, -1.0); group.add(p2);

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  return {
    group, reader1, reader2, coins, drawer, tlMats, leds, SEAT, sky: SC.sk,
    update(t: number) {
      for (const s of spinners) s.m.rotation.z = -(t * s.k + s.p);
      reader1.sync(); reader2.sync();
      for (let s = 0; s < steamSrc.length; s++) for (let i = 0; i < NP; i++) {
        const o = sOff[s * NP + i];
        const ph = (((t * 0.3 * o[2] + i / NP + o[0]) % 1) + 1) % 1;
        const sc = (0.01 + ph * 0.022) * smooth(Math.min(1, ph * 6)) * (1 - ph * ph);
        _p.set(steamSrc[s][0] + Math.sin(ph * 5 + o[1]) * 0.012 * (1 + ph * 2), steamSrc[s][1] + ph * 0.3, steamSrc[s][2] + Math.cos(ph * 4 + o[1]) * 0.01);
        _m.compose(_p, _q, _s.setScalar(Math.max(sc, 1e-5)));
        steam.setMatrixAt(s * NP + i, _m);
      }
      steam.instanceMatrix.needsUpdate = true;
      // traffic light: 14 s cycle, always running
      const u = ((t % 14) + 14) % 14;
      const stage = u < 6 ? 2 : u < 7 ? 1 : 0; // green, amber, red (red 7..14)
      tlMats.forEach((m, i) => (m.emissiveIntensity = i === stage ? 2.2 : 0.04));
    },
    dispose() { own.forEach((t) => t.dispose()); ownMats.forEach((m) => m.dispose()); own.length = 0; ownMats.length = 0; spinners.length = 0; _ring = null; },
  };
}
export type CafeRoom = ReturnType<typeof buildCafeRoom>;
