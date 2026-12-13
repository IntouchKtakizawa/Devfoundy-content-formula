import * as THREE from "three";
import { clamp, lerp, mulberry32, smooth } from "../../../../components/core/math";
import { blobShadow, box, cyl, mat, paintTexture, roundBox, sph, texMat } from "../kit/materials";
import { makeMug, textPlane } from "../kit/props";

/**
 * Alex's bedroom + the corridor behind its door. One builder, two moods (s1 morning, s9 night). Animated bits are exposed
 * as handles whose setters are pure functions of their arguments; every animated material is private (never from the
 * shared mat() cache).
 *
 * World layout (+X right, +Z toward the open "dollhouse" side, 1 unit = 1.4 m):
 *   back wall z=-2.1 (window x 0..1.4, y .85..1.75) · left wall x=-2.3 · right wall x=2.3 (door z .35..1.15)
 *   bed along the left wall, head at the back; nightstand + sideboard(router) left of the window; desk under the window.
 */
export const R = { x0: -2.3, x1: 2.3, zBack: -2.1, zFront: 2.5, h: 2.15 };
export const WIN = { x0: 0.0, x1: 1.4, y0: 0.85, y1: 1.75 };
export const DOOR = { z0: 0.35, z1: 1.15, h: 1.6 };
export const BED = { seatH: 0.32, edgeX: -1.1 };
export const DESK = { top: 0.57, chair: [0.55, -1.2] as [number, number], seatH: 0.33 };
export const CORR = { x0: 2.3, x1: 6.4, z0: 0.0, z1: 1.5, h: 2.15 };

export type RoomOpts = { mood: "morning" | "night"; corridor?: boolean };

const rr = (seed: number) => mulberry32(seed);

export function makeRoom(o: RoomOpts) {
  const night = o.mood === "night";
  const g = new THREE.Group();
  const add = <T extends THREE.Object3D>(x: T, shadow = true) => { g.add(x); if (!shadow) x.castShadow = false; return x; };
  const rnd = rr(41);

  // ------------------------------------------------------------- palette
  const wallC = mat(night ? "#d9c6b0" : "#efdcc2", { rough: 0.95, env: 0.04 });
  const wallSage = mat(night ? "#8fa88f" : "#a8c2a0", { rough: 0.95, env: 0.04 });
  const trim = mat("#f6efe2", { rough: 0.6, env: 0.1 });
  const wood = mat("#6b4a35", { rough: 0.6 });
  const woodLt = mat("#c79a68", { rough: 0.55 });
  const white = mat("#f2eee6", { rough: 0.7 });
  const dark = mat("#20222b", { rough: 0.5, metal: 0.2 });

  // ------------------------------------------------------------- textures (painted once)
  const floorTex = paintTexture(1024, 1024, (c, W) => {
    const r = rr(5), rows = 36, rh = W / rows;
    for (let i = 0; i < rows; i++) {
      let x = -r() * 300;
      while (x < W) {
        const L = 220 + r() * 300, k = 0.86 + r() * 0.2;
        c.fillStyle = `rgb(${200 * k | 0},${160 * k | 0},${114 * k | 0})`; c.fillRect(x, i * rh, L, rh);
        c.strokeStyle = "rgba(70,40,20,0.55)"; c.lineWidth = 2; c.strokeRect(x, i * rh, L, rh);
        c.strokeStyle = "rgba(90,55,30,0.12)"; c.lineWidth = 1;
        for (let k2 = 0; k2 < 3; k2++) { c.beginPath(); c.moveTo(x + 6, i * rh + 6 + r() * (rh - 12)); c.lineTo(x + L - 6, i * rh + 6 + r() * (rh - 12)); c.stroke(); }
        x += L;
      }
    }
  });
  const rugTex = paintTexture(512, 360, (c, W, H) => {
    c.fillStyle = "#2f6f78"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#f0e2c0"; c.lineWidth = 10; c.strokeRect(14, 14, W - 28, H - 28);
    c.strokeStyle = "#d9893f"; c.lineWidth = 5; c.strokeRect(32, 32, W - 64, H - 64);
    for (let i = 0; i < 6; i++) { const cx = 90 + i * 66; c.fillStyle = i % 2 ? "#d9893f" : "#f0e2c0"; c.beginPath(); c.moveTo(cx, H / 2 - 44); c.lineTo(cx + 30, H / 2); c.lineTo(cx, H / 2 + 44); c.lineTo(cx - 30, H / 2); c.closePath(); c.fill(); }
    for (let i = 0; i < 14; i++) { c.fillStyle = "#f0e2c0"; c.fillRect(48 + i * 30, 52, 12, 6); c.fillRect(48 + i * 30, H - 58, 12, 6); }
  });
  const poster = (w: number, h: number, kind: "rocket" | "trail" | "wave" | "city", a: string, b: string, title: string) => paintTexture(w, h, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,0.9)";
    if (kind === "rocket") {
      for (let i = 0; i < 30; i++) { c.beginPath(); c.arc((i * 83) % W, (i * 47) % (H * 0.7), 1.5 + (i % 3), 0, 7); c.fill(); }
      c.save(); c.translate(W / 2, H * 0.42); c.rotate(0.35);
      c.fillStyle = "#f4efe4"; c.beginPath(); c.ellipse(0, 0, 26, 78, 0, 0, 7); c.fill();
      c.fillStyle = "#e5483a"; c.beginPath(); c.moveTo(-26, -40); c.quadraticCurveTo(0, -112, 26, -40); c.closePath(); c.fill();
      c.fillStyle = "#3a82c4"; c.beginPath(); c.arc(0, -8, 12, 0, 7); c.fill();
      c.fillStyle = "#e5483a"; c.beginPath(); c.moveTo(-26, 40); c.lineTo(-48, 82); c.lineTo(-20, 62); c.fill(); c.beginPath(); c.moveTo(26, 40); c.lineTo(48, 82); c.lineTo(20, 62); c.fill();
      c.fillStyle = "#ffb347"; c.beginPath(); c.moveTo(-12, 78); c.lineTo(0, 138); c.lineTo(12, 78); c.fill();
      c.restore();
    } else if (kind === "trail") {
      c.fillStyle = "#1e3a4a"; c.beginPath(); c.moveTo(0, H * 0.7); c.lineTo(W * 0.3, H * 0.34); c.lineTo(W * 0.5, H * 0.58); c.lineTo(W * 0.72, H * 0.28); c.lineTo(W, H * 0.66); c.lineTo(W, H); c.lineTo(0, H); c.fill();
      c.fillStyle = "#f4efe4"; c.beginPath(); c.moveTo(W * 0.3, H * 0.34); c.lineTo(W * 0.24, H * 0.43); c.lineTo(W * 0.36, H * 0.43); c.fill(); c.beginPath(); c.moveTo(W * 0.72, H * 0.28); c.lineTo(W * 0.65, H * 0.39); c.lineTo(W * 0.79, H * 0.39); c.fill();
      c.fillStyle = "#ffd27a"; c.beginPath(); c.arc(W * 0.78, H * 0.16, 20, 0, 7); c.fill();
    } else if (kind === "wave") {
      c.strokeStyle = "#fff"; c.lineWidth = 8; for (let k = 0; k < 6; k++) { c.beginPath(); for (let x = 0; x <= W; x += 6) c.lineTo(x, H * 0.3 + k * 24 + Math.sin(x * 0.05 + k) * 14); c.stroke(); }
    } else {
      c.fillStyle = "#101826"; for (let i = 0; i < 9; i++) { const bw = 22 + (i * 7) % 20, bh = 50 + ((i * 53) % 110); c.fillRect(i * (W / 9), H - bh - 30, bw, bh + 30); }
      c.fillStyle = "#ffd27a"; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % W, H - 30 - ((i * 29) % 120), 4, 5);
    }
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `800 ${Math.floor(W / 7)}px Helvetica, Arial`; c.fillText(title, W / 2, H - 22);
  });
  const clockTex = paintTexture(256, 256, (c, W) => {
    c.fillStyle = "#f6efe2"; c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 7); c.fill();
    c.strokeStyle = "#2a2a30"; c.lineWidth = 8; c.stroke();
    c.fillStyle = "#2a2a30";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.fillRect(W / 2 + Math.sin(a) * 98 - 3, W / 2 - Math.cos(a) * 98 - 8, 6, i % 3 ? 10 : 20); }
    c.lineCap = "round";
    c.lineWidth = 10; c.beginPath(); c.moveTo(W / 2, W / 2); const ha = ((7 + 2 / 60) / 12) * Math.PI * 2; c.lineTo(W / 2 + Math.sin(ha) * 56, W / 2 - Math.cos(ha) * 56); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, W / 2); const ma = (2 / 60) * Math.PI * 2; c.lineTo(W / 2 + Math.sin(ma) * 86, W / 2 - Math.cos(ma) * 86); c.stroke();
    c.fillStyle = "#d9533a"; c.beginPath(); c.arc(W / 2, W / 2, 9, 0, 7); c.fill();
  });

  // ------------------------------------------------------------- shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0 + 0.2, R.zFront - R.zBack + 0.2), texMat(floorTex, { rough: 0.55 }));
  (floor.material as THREE.MeshStandardMaterial).envMapIntensity = 0.5;
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (R.zFront + R.zBack) / 2); floor.receiveShadow = true; g.add(floor);
  // ceiling (single-sided: only seen from below)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.zFront - R.zBack), mat("#f5efe4", { rough: 1, env: 0 }));
  ceil.castShadow = true; ceil.rotation.x = Math.PI / 2; ceil.position.set(0, R.h, (R.zFront + R.zBack) / 2); ceil.receiveShadow = true; g.add(ceil);
  const T = 0.12, zc = R.zBack - T / 2;
  // back wall around the window
  const wallBox = (x0: number, x1: number, y0: number, y1: number, m: THREE.Material) => add(box([x1 - x0, y1 - y0, T], m, [(x0 + x1) / 2, (y0 + y1) / 2, zc]));
  wallBox(R.x0 - T, WIN.x0, 0, R.h, wallC); wallBox(WIN.x1, R.x1 + T, 0, R.h, wallC);
  wallBox(WIN.x0, WIN.x1, 0, WIN.y0, wallC); wallBox(WIN.x0, WIN.x1, WIN.y1, R.h, wallC);
  // left wall (sage)
  add(box([T, R.h, R.zFront - R.zBack + T], wallSage, [R.x0 - T / 2, R.h / 2, (R.zFront + R.zBack) / 2 - T / 2]));
  // right wall with the door opening
  const rw = (z0: number, z1: number, y0: number, y1: number) => add(box([T, y1 - y0, z1 - z0], wallC, [R.x1 + T / 2, (y0 + y1) / 2, (z0 + z1) / 2]));
  rw(R.zBack - T, DOOR.z0, 0, R.h); rw(DOOR.z1, R.zFront, 0, R.h); rw(DOOR.z0, DOOR.z1, DOOR.h, R.h);
  // skirting boards + crown
  add(box([R.x1 - R.x0, 0.09, 0.025], trim, [0, 0.045, R.zBack + 0.0125]), false);
  add(box([0.025, 0.09, R.zFront - R.zBack], trim, [R.x0 + 0.0125, 0.045, (R.zFront + R.zBack) / 2]), false);
  add(box([0.025, 0.09, DOOR.z0 - R.zBack], trim, [R.x1 - 0.0125, 0.045, (DOOR.z0 + R.zBack) / 2]), false);
  add(box([0.025, 0.09, R.zFront - DOOR.z1], trim, [R.x1 - 0.0125, 0.045, (R.zFront + DOOR.z1) / 2]), false);
  add(box([R.x1 - R.x0, 0.06, 0.04], trim, [0, R.h - 0.03, R.zBack + 0.02]), false);
  add(box([0.04, 0.06, R.zFront - R.zBack], trim, [R.x0 + 0.02, R.h - 0.03, (R.zFront + R.zBack) / 2]), false);
  // picture rail band on the back wall (above window sill height, cream/white two-tone)
  add(box([R.x1 - R.x0, 0.025, 0.012], trim, [0, 0.95, R.zBack + 0.006]), false);

  // window reveal, frame, mullions, sill
  const fw = 0.05;
  add(box([WIN.x1 - WIN.x0 + 0.1, fw, 0.16], trim, [(WIN.x0 + WIN.x1) / 2, WIN.y1 + fw / 2, R.zBack - 0.0]));
  add(box([WIN.x1 - WIN.x0 + 0.1, fw, 0.16], trim, [(WIN.x0 + WIN.x1) / 2, WIN.y0 - fw / 2, R.zBack - 0.0]));
  for (const x of [WIN.x0 - fw / 2, WIN.x1 + fw / 2]) add(box([fw, WIN.y1 - WIN.y0, 0.16], trim, [x, (WIN.y0 + WIN.y1) / 2, R.zBack]));
  add(box([0.03, WIN.y1 - WIN.y0, 0.05], trim, [(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, R.zBack - 0.04]));
  add(box([WIN.x1 - WIN.x0, 0.03, 0.05], trim, [(WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2 + 0.05, R.zBack - 0.04]));
  add(box([WIN.x1 - WIN.x0 + 0.2, 0.035, 0.22], trim, [(WIN.x0 + WIN.x1) / 2, WIN.y0 - 0.0175 - fw, R.zBack + 0.1]));
  // curtain rod + curtains with pleats
  add(cyl(0.012, 1.95, dark, [0.7, 1.95, R.zBack + 0.12]), false).rotation.z = Math.PI / 2;
  for (const x of [-0.05, 1.45]) add(sph(0.025, dark, [x < 0 ? -0.28 : 1.68, 1.95, R.zBack + 0.12], false));
  const curt = mat(night ? "#c58b3e" : "#d99a45", { rough: 0.95, env: 0 });
  const curtLn = mat(night ? "#b57a30" : "#c98a38", { rough: 0.95, env: 0 });
  for (const [cx, w] of [[-0.14, 0.34], [1.54, 0.34]] as const) {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const px = cx - w / 2 + (i + 0.5) * (w / n), len = 1.45 - Math.abs(i - n / 2 + 0.5) * 0.02;
      add(cyl(0.032, len, i % 2 ? curt : curtLn, [px, 1.92 - len / 2, R.zBack + 0.13 + (i % 2) * 0.012]), false);
    }
    add(box([w + 0.02, 0.1, 0.07], curt, [cx, 0.62 + (cx < 0 ? 0 : 0), R.zBack + 0.12]), false); // gathered tie-back band
  }
  // window sill clutter
  const sillY = WIN.y0 - fw - 0.0;
  const pot = (x: number, z: number, c: string, r = 0.05, h = 0.07) => { add(cyl(r, h, mat(c, { rough: 0.8 }), [x, sillY + h / 2 + 0.02, z]), false); };
  pot(0.2, R.zBack + 0.1, "#c9694a"); pot(1.15, R.zBack + 0.1, "#e8e2d4", 0.06, 0.08); pot(1.28, R.zBack + 0.12, "#7a9aa8", 0.04, 0.06);
  const leafM = mat("#5a8a4a", { rough: 0.9 }), leafM2 = mat("#78a65a", { rough: 0.9 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; add(sph([0.025, 0.07, 0.02], i % 2 ? leafM : leafM2, [0.2 + Math.sin(a) * 0.04, sillY + 0.15 + (i % 3) * 0.02, R.zBack + 0.1 + Math.cos(a) * 0.03], false)); }
  for (let i = 0; i < 5; i++) add(sph([0.03, 0.05, 0.03], leafM2, [1.15 + (i - 2) * 0.03, sillY + 0.15 + (i % 2) * 0.03, R.zBack + 0.1], false));
  add(sph(0.03, mat("#e8b84a", { rough: 0.7 }), [0.6, sillY + 0.06, R.zBack + 0.1], false)); // little brass cat bell
  add(cyl(0.02, 0.07, mat("#d9533a", { rough: 0.5 }), [0.46, sillY + 0.055, R.zBack + 0.12], false)); // toy figure

  // ------------------------------------------------------------- bed
  const bx = -1.65, bz0 = -2.08, bLen = 1.94;
  add(roundBox([1.06, 0.2, bLen - 0.06], 0.04, wood, [bx, 0.1, bz0 + bLen / 2]));
  add(roundBox([1.2, 0.74, 0.07], 0.03, wood, [bx, 0.43, bz0 + 0.035]));
  for (const x of [-0.45, 0.45]) add(box([0.07, 0.86, 0.07], wood, [bx + x * 1.2, 0.43, bz0 + 0.04]));
  add(roundBox([1.1, 0.13, bLen - 0.1], 0.05, mat("#f3ede2", { rough: 0.9, env: 0.1 }), [bx, 0.265, bz0 + bLen / 2 + 0.0]));
  // sheet layer + rumpled duvet pushed to the back/foot, left clear where Alex sits
  const duvet = mat("#3f7f88", { rough: 0.95, env: 0.05 }), duvetLt = mat("#5a9aa0", { rough: 0.95, env: 0.05 });
  add(roundBox([1.14, 0.1, 0.95], 0.05, duvet, [bx, 0.38, -0.62]));
  const lump = (x: number, z: number, sx: number, sy: number, sz: number, m = duvet) => add(sph([sx, sy, sz], m, [x, 0.43, z], false));
  lump(bx - 0.22, -0.5, 0.3, 0.07, 0.24); lump(bx + 0.24, -0.78, 0.28, 0.08, 0.2, duvetLt); lump(bx + 0.02, -1.08, 0.38, 0.09, 0.2); lump(bx + 0.3, -0.38, 0.2, 0.06, 0.22, duvetLt); lump(bx - 0.3, -0.92, 0.24, 0.07, 0.17, duvetLt);
  const flap = add(roundBox([1.0, 0.07, 0.34], 0.03, duvetLt, [bx - 0.04, 0.45, -1.15]), false); flap.rotation.set(0.0, 0.18, 0.06);
  add(roundBox([0.12, 0.28, 0.9], 0.05, duvet, [bx + 0.6, 0.22, -0.72]), false).rotation.z = 0.12; // duvet spilling over the edge
  add(roundBox([1.02, 0.05, 0.3], 0.02, mat("#e0a23a", { rough: 0.95 }), [bx, 0.46, -0.28]), false); // folded throw at the foot
  for (const [px, pz, ry] of [[bx - 0.24, bz0 + 0.24, 0.1], [bx + 0.28, bz0 + 0.27, -0.2]] as const) {
    add(roundBox([0.44, 0.12, 0.3], 0.06, white, [px, 0.37, pz]), false).rotation.y = ry;
  }
  add(roundBox([0.36, 0.1, 0.24], 0.05, mat("#d9893f", { rough: 0.9 }), [bx - 0.5, 0.36, bz0 + 0.62]), false).rotation.y = 0.5; // accent cushion
  // plush octopus
  const plush = mat("#e07a8a", { rough: 0.9 });
  add(sph(0.075, plush, [bx + 0.45, 0.4, bz0 + 0.62], false));
  for (let i = 0; i < 4; i++) add(sph([0.02, 0.045, 0.02], plush, [bx + 0.45 + (i - 1.5) * 0.04, 0.34, bz0 + 0.68], false));
  add(sph(0.012, dark, [bx + 0.43, 0.42, bz0 + 0.69], false)); add(sph(0.012, dark, [bx + 0.48, 0.42, bz0 + 0.69], false));
  add(blobShadow(1.3, 2.1, 0.5)).position.set(bx, 0.004, bz0 + bLen / 2);

  // ------------------------------------------------------------- nightstand + lamp + clock
  const nsx = -0.9, nsz = -1.93;
  add(roundBox([0.32, 0.4, 0.3], 0.02, woodLt, [nsx, 0.2, nsz]));
  add(box([0.28, 0.12, 0.012], mat("#b88a58", { rough: 0.6 }), [nsx, 0.28, nsz + 0.155])); add(box([0.28, 0.12, 0.012], mat("#b88a58", { rough: 0.6 }), [nsx, 0.13, nsz + 0.155]));
  add(sph(0.014, mat("#2a2a30", { metal: 0.5, rough: 0.4 }), [nsx, 0.28, nsz + 0.17], false)); add(sph(0.014, mat("#2a2a30", { metal: 0.5, rough: 0.4 }), [nsx, 0.13, nsz + 0.17], false));
  add(blobShadow(0.5, 0.45, 0.5)).position.set(nsx, 0.004, nsz + 0.04);
  // lamp (private materials so it can switch on)
  const lampX = nsx + 0.06, lampZ = nsz - 0.04;
  add(cyl(0.05, 0.02, mat("#caa56a", { rough: 0.4, metal: 0.4 }), [lampX, 0.41, lampZ]), false);
  add(cyl(0.012, 0.18, mat("#caa56a", { rough: 0.4, metal: 0.4 }), [lampX, 0.5, lampZ]), false);
  const shadeM = new THREE.MeshStandardMaterial({ color: new THREE.Color("#f3e3c4"), emissive: new THREE.Color("#ffc878"), emissiveIntensity: 0, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.1 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 0.14, 20, 1, true), shadeM); shade.position.set(lampX, 0.64, lampZ); g.add(shade);
  const bulbM = new THREE.MeshBasicMaterial({ color: 0x3a3226 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), bulbM); bulb.position.set(lampX, 0.6, lampZ); g.add(bulb);
  const lampLight = new THREE.PointLight(0xffc27a, 0, 3.2, 1.6); lampLight.position.set(lampX, 0.62, lampZ + 0.08); g.add(lampLight);
  // alarm clock (digits painted, emissive)
  const clockM = textPlane("7:02", 0.1, 0.045, { color: "#ff6a3a", bg: "#120b08", emissive: true, ei: 1.1, weight: "800", radius: 0.01 });
  add(roundBox([0.13, 0.07, 0.07], 0.015, mat("#2a2b33", { rough: 0.5 }), [nsx - 0.09, 0.435, nsz + 0.02]), false);
  clockM.position.set(nsx - 0.09, 0.44, nsz + 0.057); g.add(clockM);
  add(cyl(0.03, 0.075, mat("#b9dce8", { rough: 0.1, opacity: 0.55 }), [nsx + 0.1, 0.4375, nsz + 0.07]), false); // water glass
  add(box([0.1, 0.03, 0.14], mat("#c24d4d", { rough: 0.8 }), [nsx - 0.0, 0.415, nsz + 0.06]), false).rotation.y = 0.3; // book
  add(box([0.09, 0.025, 0.12], mat("#3a6ea5", { rough: 0.8 }), [nsx - 0.0, 0.4425, nsz + 0.06]), false).rotation.y = 0.5;
  const charger = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(nsx - 0.12, 0.4, nsz - 0.1), new THREE.Vector3(nsx - 0.2, 0.3, nsz - 0.05), new THREE.Vector3(nsx - 0.24, 0.02, nsz - 0.08)]), 10, 0.004, 5), mat("#e9e6df", { rough: 0.6 })); g.add(charger);

  // ------------------------------------------------------------- sideboard + router + modem
  const sbx = -0.41, sbz = -1.93;
  add(roundBox([0.44, 0.5, 0.3], 0.02, mat("#8a6a4a", { rough: 0.6 }), [sbx, 0.25, sbz]));
  for (const x of [-0.11, 0.11]) { add(box([0.19, 0.4, 0.012], mat("#9b7a58", { rough: 0.6 }), [sbx + x, 0.25, sbz + 0.155])); add(sph(0.012, mat("#caa56a", { metal: 0.5, rough: 0.4 }), [sbx + x * 0.5, 0.26, sbz + 0.17], false)); }
  add(blobShadow(0.62, 0.45, 0.5)).position.set(sbx, 0.004, sbz + 0.04);
  const rx = sbx - 0.04, rz = sbz + 0.02;
  add(roundBox([0.3, 0.05, 0.17], 0.02, mat("#f1f0ec", { rough: 0.45 }), [rx, 0.525, rz]));
  for (const [dx, tilt] of [[-0.11, -0.12], [0.11, 0.12]] as const) { const ant = add(cyl(0.007, 0.2, mat("#e2e0da", { rough: 0.5 }), [rx + dx, 0.64, rz - 0.04]), false); ant.rotation.z = tilt; }
  add(box([0.22, 0.003, 0.003], dark, [rx, 0.527, rz + 0.088]), false);
  const ledCols = [new THREE.Color("#3dff7a"), new THREE.Color("#3dff7a"), new THREE.Color("#58b4ff"), new THREE.Color("#ffb13d")];
  const leds = ledCols.map((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(0.05) });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.01, 0.006), m); l.position.set(rx - 0.09 + i * 0.045, 0.527, rz + 0.09); g.add(l);
    return { m, c };
  });
  add(roundBox([0.16, 0.07, 0.13], 0.015, mat("#2d2f38", { rough: 0.5 }), [sbx + 0.14, 0.535, sbz + 0.02]), false);
  const modemLed = new THREE.MeshBasicMaterial({ color: new THREE.Color("#3dff7a").multiplyScalar(0.05) });
  const ml = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.006), modemLed); ml.position.set(sbx + 0.12, 0.54, sbz + 0.088); g.add(ml);
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(rx + 0.1, 0.52, rz - 0.07), new THREE.Vector3(rx + 0.2, 0.48, rz - 0.1), new THREE.Vector3(sbx + 0.14, 0.5, sbz - 0.02)]), 8, 0.006, 5), mat("#3a6ea5", { rough: 0.6 })), false);
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(rx - 0.1, 0.52, rz - 0.08), new THREE.Vector3(rx - 0.22, 0.3, rz - 0.13), new THREE.Vector3(rx - 0.2, 0.01, rz - 0.1), new THREE.Vector3(rx + 0.1, 0.01, rz - 0.13)]), 14, 0.005, 5), dark), false);
  add(cyl(0.04, 0.07, mat("#e8e2d4", { rough: 0.6 }), [sbx - 0.14, 0.535, sbz - 0.02]), false); // small plant pot
  for (let i = 0; i < 5; i++) add(sph([0.018, 0.05, 0.012], leafM2, [sbx - 0.14 + (i - 2) * 0.02, 0.62, sbz - 0.02], false)).rotation.z = (i - 2) * 0.28;
  add(box([0.1, 0.13, 0.012], wood, [sbx + 0.1, 0.62, sbz - 0.05]), false); // framed photo on the sideboard
  add(box([0.085, 0.11, 0.004], mat("#9ec8d8", { rough: 0.5 }), [sbx + 0.1, 0.62, sbz - 0.042]), false);

  // ------------------------------------------------------------- desk, monitor, keyboard
  const dx0 = 0.05, dx1 = 1.55, dw = dx1 - dx0, dcx = (dx0 + dx1) / 2, dz = R.zBack + 0.33;
  add(roundBox([dw, 0.045, 0.66], 0.015, woodLt, [dcx, DESK.top - 0.0225, dz]));
  for (const [x, z] of [[dx0 + 0.04, dz - 0.28], [dx1 - 0.04, dz - 0.28], [dx0 + 0.04, dz + 0.28], [dx1 - 0.04, dz + 0.28]]) add(box([0.045, DESK.top - 0.045, 0.045], dark, [x, (DESK.top - 0.045) / 2, z]), false);
  add(box([0.4, 0.4, 0.5], mat("#e8e2d4", { rough: 0.6 }), [dx1 - 0.25, 0.22, dz]), false); // drawer unit
  for (const y of [0.1, 0.22, 0.34]) add(box([0.34, 0.1, 0.01], mat("#d8d0bf", { rough: 0.6 }), [dx1 - 0.25, y, dz + 0.255]), false);
  add(blobShadow(1.8, 0.9, 0.45)).position.set(dcx, 0.004, dz);
  const deskY = DESK.top;
  add(roundBox([0.9, 0.006, 0.36], 0.003, mat("#2a3a44", { rough: 0.9 }), [0.7, deskY + 0.003, dz + 0.08]), false); // desk mat
  // monitor
  const mx = 0.62, mz = dz - 0.12, my = deskY + 0.34;
  add(box([0.1, 0.012, 0.09], dark, [mx, deskY + 0.006, mz]), false); add(box([0.03, 0.2, 0.025], dark, [mx, deskY + 0.1, mz - 0.01]), false);
  add(roundBox([0.7, 0.4, 0.035], 0.012, dark, [mx, my, mz - 0.03]));
  const scrW = 0.65, scrH = 0.355, scrZ = mz - 0.03 + 0.0175 + 0.001;
  const pageTex = paintTexture(640, 360, (c, W, H) => {
    c.fillStyle = "#eef1f6"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#d9deea"; c.fillRect(0, 0, W, 34); c.fillStyle = "#fff"; c.beginPath(); c.roundRect(60, 7, W - 120, 20, 10); c.fill();
    c.fillStyle = "#8a93a6"; c.font = "600 13px Helvetica"; c.fillText("lumo.search / results", 80, 21);
    c.fillStyle = "#3339a9"; c.font = "800 34px Helvetica"; c.fillText("Lumo", 40, 82);
    c.fillStyle = "#fff"; c.strokeStyle = "#cfd5e2"; c.lineWidth = 2; c.beginPath(); c.roundRect(150, 56, 380, 38, 19); c.fill(); c.stroke();
    c.fillStyle = "#566074"; c.font = "500 16px Helvetica"; c.fillText("how to fix wifi not working", 172, 80);
    c.fillStyle = "#e0e5f0"; for (let i = 0; i < 4; i++) c.fillRect(40, 270 + i * 0, 0, 0);
    c.fillStyle = "#566074"; c.font = "700 18px Helvetica"; c.textAlign = "center"; c.fillText("Waiting for connection…", W / 2, 268);
    c.font = "500 14px Helvetica"; c.fillStyle = "#8a93a6"; c.fillText("This page can't be reached", W / 2, 292);
  });
  const wallTex = paintTexture(640, 360, (c, W, H) => {
    const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#1d2a52"); gr.addColorStop(1, "#3c2a5a"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,0.1)"; c.beginPath(); c.arc(W * 0.7, H * 0.4, 90, 0, 7); c.fill();
  });
  const screenPage = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), texMat(pageTex, { emissive: true, ei: night ? 0.5 : 0.75 }));
  screenPage.position.set(mx, my, scrZ + 0.0); screenPage.visible = !night; g.add(screenPage);
  const screenWall = new THREE.Mesh(new THREE.PlaneGeometry(scrW, scrH), texMat(wallTex, { emissive: true, ei: 0.22 }));
  screenWall.position.set(mx, my, scrZ); screenWall.visible = night; g.add(screenWall);
  // spinner (dots on a ring; rotation is a pure function of t)
  const spin = new THREE.Group(); spin.position.set(mx, my - 0.015, scrZ + 0.003); g.add(spin);
  const spinDots: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#3339a9").multiplyScalar(0.3 + 0.7 * (i / 9)) }));
    d.position.set(Math.cos((i / 10) * Math.PI * 2) * 0.05, Math.sin((i / 10) * Math.PI * 2) * 0.05, 0); spin.add(d); spinDots.push(d);
  }
  spin.visible = !night;
  // keyboard, mouse, speakers, headphones, lamp
  const kb = add(roundBox([0.38, 0.014, 0.12], 0.006, mat("#d8d6d0", { rough: 0.5 }), [0.58, deskY + 0.0145, dz + 0.17]), false);
  kb.rotation.y = 0.02;
  for (let r = 0; r < 4; r++) add(box([0.34, 0.006, 0.018], mat("#8f8e8a", { rough: 0.5 }), [0.58, deskY + 0.024, dz + 0.13 + r * 0.025]), false);
  add(roundBox([0.045, 0.02, 0.07], 0.01, mat("#d8d6d0", { rough: 0.5 }), [0.27, deskY + 0.016, dz + 0.2]), false);
  for (const x of [0.22, 1.0]) add(roundBox([0.09, 0.17, 0.09], 0.015, mat("#2d2f38", { rough: 0.5 }), [x, deskY + 0.085, dz - 0.15]), false);
  add(cyl(0.03, 0.015, dark, [1.12, deskY + 0.008, dz + 0.05]), false); add(cyl(0.008, 0.22, dark, [1.12, deskY + 0.12, dz + 0.05]), false);
  const hp = add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), mat("#d9533a", { rough: 0.5 })), false); hp.position.set(1.12, deskY + 0.25, dz + 0.05); hp.rotation.z = 0;
  add(sph([0.025, 0.04, 0.02], mat("#d9533a", { rough: 0.5 }), [1.06, deskY + 0.2, dz + 0.05], false)); add(sph([0.025, 0.04, 0.02], mat("#d9533a", { rough: 0.5 }), [1.18, deskY + 0.2, dz + 0.05], false));
  // articulated desk lamp (back-left corner, leaning away from the monitor)
  add(cyl(0.05, 0.015, dark, [0.16, deskY + 0.008, dz - 0.2]), false);
  const arm1 = add(cyl(0.007, 0.26, dark, [0.116, deskY + 0.13, dz - 0.2]), false); arm1.rotation.z = 0.35;
  const arm2 = add(cyl(0.007, 0.24, dark, [-0.024, deskY + 0.33, dz - 0.2]), false); arm2.rotation.z = 0.9;
  const lamphead = add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.07, 14, 1, true), new THREE.MeshStandardMaterial({ color: "#e8e2d4", side: THREE.DoubleSide, roughness: 0.5 })), false); lamphead.position.set(-0.12, deskY + 0.42, dz - 0.2); lamphead.rotation.z = 0.9;
  // desk accessories
  const mug = makeMug("#e8b84a", true); mug.position.set(0.95, deskY, dz + 0.08); g.add(mug);
  add(cyl(0.035, 0.08, mat("#3a6ea5", { rough: 0.6 }), [1.3, deskY + 0.04, dz - 0.18]), false);
  for (const [dx, c, tl] of [[-0.012, "#d9533a", 0.1], [0.0, "#f2c14e", 0], [0.012, "#3339a9", -0.12]] as const) add(cyl(0.004, 0.1, mat(c, { rough: 0.5 }), [1.3 + dx, deskY + 0.12, dz - 0.18]), false).rotation.z = tl;
  for (let i = 0; i < 3; i++) add(box([0.06, 0.003, 0.06], mat(["#ffe06a", "#ff9ec2", "#9ee0ff"][i], { rough: 0.9 }), [0.38 + i * 0.012, deskY + 0.0075 + i * 0.003, dz + 0.22]), false).rotation.y = i * 0.5;
  add(roundBox([0.16, 0.025, 0.12], 0.008, mat("#e0a23a", { rough: 0.8 }), [0.2, deskY + 0.0145, dz - 0.02]), false).rotation.y = 0.2; // notebook
  add(cyl(0.035, 0.05, mat("#c9694a", { rough: 0.8 }), [1.46, deskY + 0.025, dz + 0.18]), false); // succulent pot
  for (let i = 0; i < 6; i++) add(sph([0.016, 0.034, 0.016], leafM, [1.46 + Math.cos(i) * 0.02, deskY + 0.07, dz + 0.18 + Math.sin(i) * 0.02], false)).rotation.z = Math.cos(i) * 0.5;
  // gamepad
  add(roundBox([0.1, 0.03, 0.06], 0.012, mat("#3b3f4d", { rough: 0.5 }), [0.12, deskY + 0.016, dz - 0.2]), false).rotation.y = -0.3;
  // cable run behind the desk
  add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.6, deskY + 0.12, dz - 0.15), new THREE.Vector3(0.55, deskY - 0.1, dz - 0.31), new THREE.Vector3(0.4, 0.2, dz - 0.31), new THREE.Vector3(0.25, 0.02, dz - 0.3)]), 14, 0.006, 5), dark), false);
  // chair (swivels: exposed group)
  const chair = new THREE.Group(); chair.position.set(DESK.chair[0], 0, DESK.chair[1]); g.add(chair);
  const cm = mat("#33414e", { rough: 0.85 }), cb = mat("#1d2229", { rough: 0.5, metal: 0.3 });
  const cadd = (m: THREE.Object3D) => { chair.add(m); return m; };
  cadd(roundBox([0.44, 0.07, 0.42], 0.03, cm, [0, DESK.seatH - 0.035, 0]));
  cadd(roundBox([0.4, 0.46, 0.06], 0.03, cm, [0, DESK.seatH + 0.26, 0.2]));
  cadd(cyl(0.02, DESK.seatH - 0.08, cb, [0, (DESK.seatH - 0.07) / 2 + 0.03, 0]));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const leg = cadd(box([0.04, 0.02, 0.22], cb, [Math.sin(a) * 0.11, 0.05, Math.cos(a) * 0.11])); leg.rotation.y = a; cadd(sph(0.02, cb, [Math.sin(a) * 0.21, 0.025, Math.cos(a) * 0.21], false)); }
  for (const x of [-0.24, 0.24]) cadd(box([0.04, 0.02, 0.26], cb, [x, DESK.seatH + 0.1, 0.0]));
  // hoodie draped over the chair back
  const hood = roundBox([0.38, 0.22, 0.05], 0.03, mat("#8c8f99", { rough: 0.95 }), [0, DESK.seatH + 0.42, 0.235]); chair.add(hood);
  hood.rotation.x = -0.1;
  add(blobShadow(0.7, 0.7, 0.45)).position.set(DESK.chair[0], 0.004, DESK.chair[1]);

  // ------------------------------------------------------------- shelves, posters, string lights, clock
  const bookCols = ["#c24d4d", "#3a6ea5", "#e0a23a", "#4a9a6b", "#8f5fb0", "#e8e2d4", "#d9533a", "#2f8f9d", "#7a4a2a", "#d86a9a"];
  const bookGeo = new THREE.BoxGeometry(1, 1, 1);
  const bookInst = (n: number, x0: number, y: number, z: number, rowW: number, hMin: number, hMax: number, along: "x" | "z", dirSign = 1) => {
    const im = new THREE.InstancedMesh(bookGeo, new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.2 }), n);
    const r = rr(Math.floor(x0 * 100 + z * 10 + y * 7)); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let cur = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.025 + r() * 0.02, h = hMin + r() * (hMax - hMin), d = 0.15 + r() * 0.04, lean = i === n - 1 ? 0.25 : 0;
      cur += w / 2;
      if (cur > rowW) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
      const px = along === "x" ? x0 + cur * dirSign : x0, pz = along === "z" ? z + cur * dirSign : z;
      e.set(0, 0, lean); q.setFromEuler(e);
      m4.compose(new THREE.Vector3(along === "x" ? px : x0, y + h / 2, along === "z" ? pz : z), q, along === "x" ? new THREE.Vector3(w, h, d) : new THREE.Vector3(d, h, w));
      im.setMatrixAt(i, m4); im.setColorAt(i, new THREE.Color(bookCols[Math.floor(r() * bookCols.length)]));
      cur += w / 2 + 0.003;
    }
    im.castShadow = true; im.receiveShadow = false; g.add(im);
  };
  // left-wall floating shelves above the bed head
  for (const [y, z0] of [[1.22, -1.95], [1.62, -1.75]] as const) {
    add(box([0.2, 0.03, 0.95], woodLt, [R.x0 + 0.1, y, z0 + 0.45]), false);
    bookInst(14, R.x0 + 0.1, y + 0.015, z0 + 0.0, 0.55, 0.11, 0.2, "z");
  }
  add(box([0.12, 0.03, 0.11], mat("#e8e2d4", { rough: 0.6 }), [R.x0 + 0.1, 1.255, -1.06]), false);
  add(sph([0.045, 0.06, 0.045], mat("#c9694a", { rough: 0.7 }), [R.x0 + 0.1, 1.66, -0.98], false));
  add(sph(0.04, leafM2, [R.x0 + 0.1, 1.71, -0.98], false)); add(sph(0.032, leafM, [R.x0 + 0.1, 1.64, -1.1], false));
  add(cyl(0.03, 0.08, mat("#e8b84a", { rough: 0.5, metal: 0.3 }), [R.x0 + 0.1, 1.275, -1.25], false));
  // posters (left wall, facing +X) and framed art (back wall, facing +Z)
  const P1 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.72), texMat(poster(300, 432, "rocket", "#1c2a5a", "#5a3a8a", "PIXEL ROCKET"), { rough: 0.9 })); P1.position.set(R.x0 + 0.014, 1.3, -0.45); P1.rotation.y = Math.PI / 2; g.add(P1);
  const P2 = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.45), texMat(poster(372, 270, "trail", "#f7b267", "#f4845f", "TRAIL 24"), { rough: 0.9 })); P2.position.set(R.x0 + 0.014, 1.35, 0.5); P2.rotation.y = Math.PI / 2; g.add(P2);
  const P3 = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.55), texMat(poster(240, 330, "city", "#2f4a7a", "#e8856a", "NIGHT LINE"), { rough: 0.9 })); P3.position.set(R.x0 + 0.014, 1.0, 0.95); P3.rotation.y = Math.PI / 2; g.add(P3);
  for (const P of [P1, P2, P3]) {
    const fr = P.geometry as THREE.PlaneGeometry; const w = fr.parameters.width, h = fr.parameters.height;
    add(box([0.012, h + 0.03, w + 0.03], wood, [R.x0 + 0.006, P.position.y, P.position.z]), false);
  }
  // framed art on the back wall (left of the sideboard) + wall clock on the left wall
  for (const [x, y, w, h, kind, a, b, t] of [[-0.62, 1.12, 0.3, 0.38, "wave", "#2f8f9d", "#1e3a4a", ""], [-0.2, 1.22, 0.22, 0.22, "wave", "#d9533a", "#f2c14e", ""]] as const) {
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), texMat(poster(180, Math.round(180 * h / w), kind, a, b, t), { rough: 0.9 })); art.position.set(x, y, R.zBack + 0.016); g.add(art);
    add(box([w + 0.025, h + 0.025, 0.012], wood, [x, y, R.zBack + 0.006]), false);
  }
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.1, 28), texMat(clockTex, { rough: 0.6 })); clock.position.set(R.x0 + 0.01, 1.82, 1.3); clock.rotation.y = Math.PI / 2; g.add(clock);
  // corkboard (right of the desk)
  add(box([0.6, 0.42, 0.02], mat("#b98a5a", { rough: 0.95 }), [1.9, 1.22, R.zBack + 0.01]), false);
  add(box([0.64, 0.46, 0.012], wood, [1.9, 1.22, R.zBack + 0.004]), false);
  const noteCols = ["#ffe06a", "#ff9ec2", "#9ee0ff", "#b6f0a0", "#fff", "#ffc27a"];
  for (let i = 0; i < 9; i++) { const nx = 1.7 + (i % 4) * 0.11 + (rnd() - 0.5) * 0.03, ny = 1.34 - Math.floor(i / 4) * 0.12 + (rnd() - 0.5) * 0.03; add(box([0.07, 0.07, 0.004], mat(noteCols[i % noteCols.length], { rough: 0.9 }), [nx, ny, R.zBack + 0.022]), false).rotation.z = (rnd() - 0.5) * 0.4; add(sph(0.007, mat("#d9533a"), [nx, ny + 0.025, R.zBack + 0.026], false)); }
  // string lights over the bed head (private bulb material -> can switch on)
  const bulbOn = new THREE.MeshBasicMaterial({ color: 0x4a3f2e });
  const sCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(R.x0 + 0.05, 1.95, -0.2), new THREE.Vector3(R.x0 + 0.05, 1.82, -1.0), new THREE.Vector3(-1.95, 1.8, -2.06), new THREE.Vector3(-1.2, 1.9, -2.07), new THREE.Vector3(-0.55, 1.78, -2.07), new THREE.Vector3(-0.15, 1.9, -2.07)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 40, 0.003, 4), dark));
  for (let i = 0; i < 18; i++) { const p = sCurve.getPoint((i + 0.5) / 18); const b = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), bulbOn); b.position.copy(p).add(new THREE.Vector3(0, -0.02, 0)); g.add(b); }

  // ------------------------------------------------------------- floor stuff: rug, plant, bookcase, dresser, door
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), texMat(rugTex, { rough: 1 })); rug.rotation.x = -Math.PI / 2; rug.rotation.z = 0.04; rug.position.set(0.15, 0.006, 0.5); rug.receiveShadow = true; g.add(rug);
  // tall bookcase on the right wall
  const bcx = R.x1 - 0.17, bcz0 = -1.4, bcz1 = -0.45;
  add(box([0.03, 1.5, bcz1 - bcz0], woodLt, [bcx + 0.14, 0.75, (bcz0 + bcz1) / 2]), false);
  for (const z of [bcz0, bcz1]) add(box([0.3, 1.5, 0.03], woodLt, [bcx, 0.75, z]));
  for (const y of [0.02, 0.38, 0.74, 1.1, 1.485]) add(box([0.3, 0.03, bcz1 - bcz0], woodLt, [bcx, y, (bcz0 + bcz1) / 2]), false);
  for (const y of [0.395, 0.755, 1.115]) bookInst(22, bcx, y + 0.015, bcz0 + 0.03, bcz1 - bcz0 - 0.08, 0.16, 0.3, "z");
  add(sph(0.05, mat("#d9893f", { rough: 0.6 }), [bcx, 1.54, -0.9], false)); add(box([0.12, 0.06, 0.18], mat("#4a9a6b", { rough: 0.7 }), [bcx, 1.515, -0.6]), false);
  add(blobShadow(0.55, 1.15, 0.4)).position.set(bcx, 0.004, (bcz0 + bcz1) / 2);
  // floor plant (right-back corner)
  add(cyl(0.12, 0.2, mat("#c9694a", { rough: 0.8 }), [2.16, 0.1, -1.82]));
  for (let i = 0; i < 9; i++) { const a = i * 0.7; add(sph([0.07, 0.2, 0.025], i % 2 ? leafM : leafM2, [2.16 + Math.cos(a) * 0.1, 0.38 + (i % 3) * 0.08, -1.82 + Math.sin(a) * 0.1], false)).rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); }
  add(blobShadow(0.5, 0.5, 0.4)).position.set(2.16, 0.004, -1.82);
  // dresser + mirror + knick-knacks (left wall, front)
  add(roundBox([0.46, 0.62, 1.0], 0.02, mat("#b88a58", { rough: 0.6 }), [R.x0 + 0.24, 0.31, 0.95]));
  for (const z of [0.7, 0.95, 1.2]) { add(box([0.01, 0.15, 0.28], mat("#c79a68", { rough: 0.6 }), [R.x0 + 0.485, 0.31 + (z - 0.95) * 0.0, z])); add(sph(0.012, dark, [R.x0 + 0.5, 0.31, z], false)); }
  add(blobShadow(0.8, 1.25, 0.4)).position.set(R.x0 + 0.26, 0.004, 0.95);
  const mirror = add(new THREE.Mesh(new THREE.CircleGeometry(0.19, 28), mat("#a8c4d4", { rough: 0.05, metal: 0.9, env: 1 })), false); mirror.position.set(R.x0 + 0.015, 1.05, 0.95); mirror.rotation.y = Math.PI / 2;
  add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 28), wood), false).position.set(R.x0 + 0.02, 1.05, 0.95); g.children[g.children.length - 1].rotation.y = Math.PI / 2;
  add(cyl(0.03, 0.09, mat("#9ec8d8", { rough: 0.2 }), [R.x0 + 0.15, 0.665, 0.6]), false); add(cyl(0.022, 0.07, mat("#e8b84a", { rough: 0.3, metal: 0.3 }), [R.x0 + 0.2, 0.655, 0.78]), false);
  add(roundBox([0.16, 0.025, 0.12], 0.01, mat("#e8e2d4", { rough: 0.5 }), [R.x0 + 0.22, 0.635, 1.12]), false);
  for (let i = 0; i < 4; i++) add(sph(0.014, mat(["#e5483a", "#3a6ea5", "#e8b84a", "#4a9a6b"][i], { rough: 0.4 }), [R.x0 + 0.2 + (i % 2) * 0.03, 0.655, 1.1 + Math.floor(i / 2) * 0.03], false));
  // laundry basket with clothes, sneakers, backpack, skateboard
  add(cyl(0.15, 0.3, mat("#c9a77a", { rough: 0.95 }), [-1.55, 0.15, 1.75]));
  for (const [c, dx, dz2] of [["#3b6ea5", -0.04, 0.0], ["#d9533a", 0.06, 0.03], ["#e8e2d4", 0.0, -0.06]] as const) add(sph([0.1, 0.05, 0.08], mat(c, { rough: 0.95 }), [-1.55 + dx, 0.32, 1.75 + dz2], false));
  add(sph([0.05, 0.03, 0.09], mat("#d9533a", { rough: 0.95 }), [-1.42, 0.02, 1.55], false)).rotation.y = 0.6; // dropped sock
  for (const [x, z, ry] of [[-0.55, 0.22, 0.5], [-0.38, 0.1, 0.9]] as const) {
    const sn = new THREE.Group(); sn.position.set(x, 0, z); sn.rotation.y = ry; g.add(sn);
    sn.add(roundBox([0.1, 0.07, 0.24], 0.035, mat("#f5f5f2", { rough: 0.6 }), [0, 0.04, 0])); sn.add(roundBox([0.105, 0.02, 0.25], 0.01, mat("#d9533a", { rough: 0.6 }), [0, 0.012, 0]));
  }
  const bp = add(roundBox([0.3, 0.38, 0.17], 0.06, mat("#4a5a7a", { rough: 0.85 }), [1.35, 0.19, -0.72]));
  bp.rotation.y = -0.4; add(roundBox([0.2, 0.15, 0.04], 0.02, mat("#3a4a68", { rough: 0.85 }), [1.38, 0.15, -0.64]), false).rotation.y = -0.4;
  const sk = add(roundBox([0.2, 0.025, 0.7], 0.02, mat("#1c1c22", { rough: 0.6 }), [-2.18, 0.4, 1.7]), false); sk.rotation.set(0, 0, -1.25); // skateboard leaning on the wall
  for (const dz2 of [-0.22, 0.22]) add(cyl(0.04, 0.08, mat("#e8b84a", { rough: 0.5 }), [-2.16, 0.4 + dz2 * 0.0, 1.7 + dz2]), false).rotation.x = Math.PI / 2;
  // reading floor lamp, front-left corner
  add(cyl(0.07, 0.02, dark, [-1.9, 0.01, 2.05]), false); add(cyl(0.012, 1.15, dark, [-1.9, 0.6, 2.05]), false);
  const flShade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.2, 20, 1, true), shadeM); flShade.position.set(-1.9, 1.2, 2.05); g.add(flShade);

  // ------------------------------------------------------------- door + frame (open inwards)
  const dh = DOOR.h, dz0 = DOOR.z0, dz1 = DOOR.z1;
  add(box([0.14, dh + 0.05, 0.05], trim, [R.x1 - 0.0, dh / 2 + 0.025, dz0 - 0.025]), false);
  add(box([0.14, dh + 0.05, 0.05], trim, [R.x1 - 0.0, dh / 2 + 0.025, dz1 + 0.025]), false);
  add(box([0.14, 0.05, dz1 - dz0 + 0.1], trim, [R.x1, dh + 0.025, (dz0 + dz1) / 2]), false);
  const doorG = new THREE.Group(); doorG.position.set(R.x1 - 0.04, 0, dz0); g.add(doorG);
  const leaf = roundBox([0.04, dh - 0.02, dz1 - dz0 - 0.03], 0.012, mat("#e8dcc8", { rough: 0.55 }), [0, dh / 2, (dz1 - dz0) / 2]); doorG.add(leaf);
  doorG.add(roundBox([0.045, 0.5, 0.5], 0.01, mat("#ddd0b8", { rough: 0.55 }), [0, 1.0, 0.38]), roundBox([0.045, 0.5, 0.5], 0.01, mat("#ddd0b8", { rough: 0.55 }), [0, 0.35, 0.38]));
  doorG.add(sph(0.025, mat("#caa56a", { metal: 0.7, rough: 0.3 }), [-0.03, 0.8, 0.67], false));
  doorG.rotation.y = -1.38;

  // ------------------------------------------------------------- light shafts + dust (morning)
  const shaftGroup = new THREE.Group(); g.add(shaftGroup);
  const dustPts = (() => {
    const n = 46, pos = new Float32Array(n * 3);
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xfff0cf, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; shaftGroup.add(pts);
    const seeds = Array.from({ length: n }, (_, i) => { const r = rr(900 + i); return { u: r(), v: r(), w: r(), ph: r() * 6.28, sp: 0.2 + r() * 0.5 }; });
    return { pts, seeds, pos };
  })();
  let shaftDir = new THREE.Vector3(-4.5, -5.5, 6.5).normalize();
  const shaftTex = paintTexture(64, 128, (c, W, H) => {
    const img = c.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / (W - 1), v = y / (H - 1); const a = Math.pow(Math.sin(Math.PI * u), 1.3) * Math.pow(1 - v, 1.4); const i = (y * W + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(255 * a); }
    c.putImageData(img, 0, 0);
  });
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: 0xffd9a0, fog: false });
  const buildShafts = (dir: THREE.Vector3) => {
    shaftDir = dir.clone().normalize();
    const L = 4.4 / Math.abs(shaftDir.z), n = 5;
    for (let k = 0; k < n; k++) {
      const xk = lerp(WIN.x0 + 0.1, WIN.x1 - 0.1, (k + 0.5) / n);
      const a = new THREE.Vector3(xk, WIN.y0, R.zBack), b = new THREE.Vector3(xk, WIN.y1, R.zBack);
      const a2 = a.clone().addScaledVector(shaftDir, L), b2 = b.clone().addScaledVector(shaftDir, L);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...b2.toArray(), ...a2.toArray()], 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(geo, shaftMat); m.renderOrder = 5; m.frustumCulled = false; shaftGroup.add(m);
    }
  };
  if (!night) buildShafts(shaftDir);
  shaftGroup.visible = !night;

  // ------------------------------------------------------------- corridor behind the door
  const corr = new THREE.Group(); g.add(corr);
  if (o.corridor) {
    const { x0, x1, z0, z1, h } = CORR;
    const cwall = mat("#ecdcc4", { rough: 0.95, env: 0.04 }), cwallLo = mat("#8fa8a0", { rough: 0.9, env: 0.04 });
    const cadd2 = (obj: THREE.Object3D, sh = true) => { corr.add(obj); obj.castShadow = sh; return obj; };
    const cfloor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), texMat(floorTex, { rough: 0.55 })); cfloor.rotation.x = -Math.PI / 2; cfloor.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); cfloor.receiveShadow = true; corr.add(cfloor);
    const cceil = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat("#f5efe4", { rough: 1, env: 0 })); cceil.castShadow = true; cceil.rotation.x = Math.PI / 2; cceil.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); corr.add(cceil);
    cadd2(box([x1 - x0, h, 0.1], cwall, [(x0 + x1) / 2, h / 2, z0 - 0.05]));
    cadd2(box([x1 - x0, h, 0.1], cwall, [(x0 + x1) / 2, h / 2, z1 + 0.05]));
    cadd2(box([x1 - x0, 0.7, 0.012], cwallLo, [(x0 + x1) / 2, 0.35, z1 - 0.006]), false); cadd2(box([x1 - x0, 0.025, 0.02], trim, [(x0 + x1) / 2, 0.7, z1 - 0.01]), false);
    cadd2(box([x1 - x0, 0.09, 0.025], trim, [(x0 + x1) / 2, 0.045, z1 - 0.0125]), false); cadd2(box([x1 - x0, 0.09, 0.025], trim, [(x0 + x1) / 2, 0.045, z0 + 0.0125]), false);
    // front door at the far end (frosted glass lit by the morning outside)
    cadd2(box([0.1, h, z1 - z0 + 0.2], cwall, [x1 + 0.05, h / 2, (z0 + z1) / 2]));
    const fdoor = cadd2(roundBox([0.05, 1.7, 0.85], 0.02, mat("#35506b", { rough: 0.5 }), [x1 - 0.03, 0.85, 0.75]));
    const glassM = new THREE.MeshBasicMaterial({ color: new THREE.Color(night ? "#2a3a5c" : "#fff0cc").multiplyScalar(night ? 1 : 1.5) });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.62), glassM); glass.rotation.y = -Math.PI / 2; glass.position.set(x1 - 0.057, 1.15, 0.75); corr.add(glass);
    for (const dz2 of [-0.2, 0.2]) cadd2(box([0.01, 0.62, 0.03], trim, [x1 - 0.056, 1.15, 0.75 + dz2 * 0.0 + dz2 * 0.0]), false).position.z = 0.75 + dz2 * 0.0;
    cadd2(sph(0.03, mat("#caa56a", { metal: 0.7, rough: 0.3 }), [x1 - 0.07, 0.85, 0.42], false));
    cadd2(box([0.12, 1.78, 0.9 + 0.12], trim, [x1 - 0.06, 0.89, 0.75]), false).scale.set(0.2, 1, 1);
    const fdLight = new THREE.PointLight(night ? 0x6a86c0 : 0xffe2b0, night ? 0.6 : 1.6, 5, 1.6); fdLight.position.set(x1 - 0.6, 1.15, 0.75); corr.add(fdLight);
    // runner rug, shoes, coat hooks, console table, mirror, plant, frames
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), mat("#d9893f", { rough: 1 })); runner.rotation.x = -Math.PI / 2; runner.position.set((x0 + x1) / 2 + 0.1, 0.008, 0.75); corr.add(runner);
    for (const dz2 of [-0.18, 0.18]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.03), mat("#f0e2c0", { rough: 1 })); st.rotation.x = -Math.PI / 2; st.position.set((x0 + x1) / 2 + 0.1, 0.01, 0.75 + dz2); corr.add(st); }
    cadd2(box([0.8, 0.04, 0.14], wood, [3.4, 1.3, z1 - 0.07]), false);
    for (let i = 0; i < 5; i++) { cadd2(sph(0.018, mat("#caa56a", { metal: 0.5 }), [3.1 + i * 0.16, 1.32, z1 - 0.025], false)); }
    for (const [x, c] of [[3.15, "#d9533a"], [3.4, "#3b6ea5"], [3.62, "#6b7a5c"]] as const) cadd2(roundBox([0.14, 0.42, 0.06], 0.03, mat(c, { rough: 0.95 }), [x, 1.05, z1 - 0.07]), false);
    cadd2(roundBox([0.18, 0.2, 0.05], 0.03, mat("#8a5a2b", { rough: 0.9 }), [3.9, 0.95, z1 - 0.06]), false); // bag
    cadd2(box([0.5, 0.08, 0.22], wood, [3.4, 0.08, z1 - 0.12]), false);
    for (const [x, c] of [[3.28, "#2f5a8a"], [3.5, "#e8e2d4"]] as const) { cadd2(roundBox([0.1, 0.07, 0.2], 0.035, mat(c, { rough: 0.7 }), [x, 0.14, z1 - 0.12]), false); }
    // console table + bowl + keys + plant, with mirror above (z0 side)
    cadd2(box([0.8, 0.04, 0.22], woodLt, [5.0, 0.62, z0 + 0.13]), false);
    for (const dx of [-0.36, 0.36]) cadd2(box([0.04, 0.6, 0.04], wood, [5.0 + dx, 0.31, z0 + 0.13]), false);
    cadd2(cyl(0.06, 0.04, mat("#7a9aa8", { rough: 0.4 }), [4.8, 0.66, z0 + 0.13]), false); cadd2(sph(0.012, mat("#e8b84a", { metal: 0.6 }), [4.8, 0.69, z0 + 0.13], false));
    cadd2(cyl(0.05, 0.1, mat("#e8e2d4", { rough: 0.7 }), [5.25, 0.69, z0 + 0.13]), false);
    for (let i = 0; i < 6; i++) cadd2(sph([0.02, 0.06, 0.02], i % 2 ? leafM : leafM2, [5.25 + Math.cos(i) * 0.025, 0.8, z0 + 0.13 + Math.sin(i) * 0.025], false)).rotation.z = Math.cos(i) * 0.5;
    const cm2 = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), mat("#a8c4d4", { rough: 0.05, metal: 0.9, env: 1 })); cm2.position.set(5.0, 1.2, z0 + 0.012); corr.add(cm2);
    const cr = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 28), wood); cr.position.set(5.0, 1.2, z0 + 0.016); corr.add(cr);
    for (const [x, y, w, hh, c] of [[3.3, 1.45, 0.2, 0.26, "#2f8f9d"], [3.6, 1.5, 0.24, 0.18, "#d9533a"], [5.6, 1.42, 0.22, 0.3, "#f2c14e"]] as const) { cadd2(box([w + 0.02, hh + 0.02, 0.012], wood, [x, y, z0 + 0.006]), false); cadd2(box([w, hh, 0.006], mat(c, { rough: 0.8 }), [x, y, z0 + 0.012]), false); }
    // ceiling lamp (pendant) + radiator + shoe rack + umbrella
    const penM = new THREE.MeshStandardMaterial({ color: "#f3e3c4", emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: night ? 1.0 : 0.3, roughness: 0.9 });
    const pend = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), penM); pend.position.set(4.3, 1.92, 0.75); corr.add(pend);
    cadd2(cyl(0.004, 0.2, dark, [4.3, 2.05, 0.75]), false);
    cadd2(box([0.6, 0.38, 0.06], mat("#f2eee6", { rough: 0.5 }), [5.9, 0.35, z0 + 0.04]), false);
    cadd2(cyl(0.025, 0.55, mat("#3a6ea5", { rough: 0.6 }), [4.0, 0.28, z1 - 0.08]), false).rotation.z = 0.08;
    const cLight = new THREE.PointLight(0xffd9a0, night ? 0.8 : 0.5, 4.5, 1.6); cLight.position.set(4.3, 1.7, 0.75); corr.add(cLight);
  }
  corr.visible = !!o.corridor;

  // ------------------------------------------------------------- handles
  const stringsOn = (k: number) => { bulbOn.color.setRGB(0.29, 0.25, 0.18).lerp(new THREE.Color(1.6, 1.25, 0.7), clamp(k)); };
  stringsOn(night ? 1 : 0);
  return {
    group: g,
    chair,
    doorG,
    lampPos: new THREE.Vector3(lampX, 0.62, lampZ),
    nightstandTop: new THREE.Vector3(nsx, 0.4, nsz),
    routerPos: new THREE.Vector3(rx, 0.55, rz),
    /** k 0..1 */
    setLamp(k: number) { k = clamp(k); shadeM.emissiveIntensity = 1.35 * k; bulbM.color.setRGB(0.23, 0.2, 0.15).lerp(new THREE.Color(2.2, 1.7, 0.9), k); lampLight.intensity = (night ? 1.3 : 0.9) * k; },
    setStrings: stringsOn,
    /** router LEDs. mode: 'ok' = green power + data blinks, 'dead' = only power dim, 'off' = nothing, 'boot' = amber search blink */
    setRouter(t: number, mode: "ok" | "dead" | "off" | "boot") {
      leds.forEach((l, i) => {
        let k = 0;
        if (mode === "ok") k = i === 0 ? 1 : i === 1 ? (Math.sin(t * 31 + i) > -0.2 ? 1 : 0.15) : i === 2 ? (Math.sin(t * 17) > 0.1 ? 1 : 0.1) : 0;
        else if (mode === "dead") k = i === 0 ? 0.8 : 0;
        else if (mode === "boot") k = i === 3 ? (Math.sin(t * 9) > 0 ? 1 : 0.1) : i === 0 ? 0.8 : 0;
        const c = mode === "boot" && i === 0 ? new THREE.Color("#ffb13d") : l.c;
        l.m.color.copy(c).multiplyScalar(0.04 + 2.0 * k);
      });
      modemLed.color.copy(new THREE.Color("#3dff7a")).multiplyScalar(mode === "ok" ? 1.6 : mode === "dead" ? 0.05 : 0.04);
    },
    setSpinner(t: number, visible: boolean) { spin.visible = visible; spin.rotation.z = -t * 5.5; },
    setWindowShafts(v: boolean) { shaftGroup.visible = v; },
    animateDust(t: number) {
      const { seeds, pos, pts } = dustPts;
      seeds.forEach((s, i) => {
        // sample inside the sun volume: window rectangle swept along the light direction
        const wx = lerp(WIN.x0 + 0.05, WIN.x1 - 0.05, s.u), wy = lerp(WIN.y0 + 0.05, WIN.y1 - 0.05, s.v), k = (0.3 + s.w * 3.2) / Math.abs(shaftDir.z);
        pos[i * 3] = wx + shaftDir.x * k + Math.sin(t * s.sp + s.ph) * 0.05; pos[i * 3 + 1] = wy + shaftDir.y * k + Math.sin(t * s.sp * 0.7 + s.ph * 2) * 0.04; pos[i * 3 + 2] = R.zBack + shaftDir.z * k + Math.cos(t * s.sp + s.ph) * 0.04;
      });
      (pts.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    },
    dispose() { floorTex.dispose(); rugTex.dispose(); pageTex.dispose(); wallTex.dispose(); clockTex.dispose(); },
  };
}
void smooth;
