import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import { makeNPC } from "../kit/character";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph } from "../kit/materials";
import { textPlane } from "../kit/props";
import {
  Anim, Cast, Room, RD, RH, RW, V3, bookRow, cast, ceilingPendant, chair, clipboard, deskPhone, desk, gradPlane, monitor, mugAt, noticeBoard, paper,
  plant, screenPlane, shell, shelfUnit, sign, sm, spinner, talkEnv, tileTex, wallClock,
} from "./svc_kit";

const CARD = ["#b88b5a", "#c39a68", "#a97d4f", "#cfa877"];
function pallet(parent: THREE.Object3D, pos: V3, cols: number, rows: number, seed: number, yaw = 0) {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw;
  for (let i = 0; i < 3; i++) g.add(box([0.62, 0.035, 0.1], mat("#b58a56", { rough: 0.9 }), [0, 0.06, -0.26 + i * 0.26]));
  for (let i = 0; i < 3; i++) g.add(box([0.1, 0.06, 0.62], mat("#a67c4a", { rough: 0.9 }), [-0.26 + i * 0.26, 0.015, 0]));
  g.add(box([0.64, 0.025, 0.64], mat("#b58a56", { rough: 0.9 }), [0, 0.095, 0]));
  const rnd = mulberry32(seed);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (let z = 0; z < cols; z++) {
    const s = 0.62 / cols; const b = box([s - 0.008, 0.2, s - 0.008], mat(CARD[Math.floor(rnd() * 4)], { rough: 0.85 }), [-0.31 + s * (x + 0.5), 0.22 + y * 0.2, -0.31 + s * (z + 0.5)]);
    g.add(b);
  }
  parent.add(g);
  return g;
}

/* ------------------------------------------------------------------ WAREHOUSE / logistics office */
export function buildWarehouse(cx: number): Room {
  const anim: Anim[] = []; const cs: Cast[] = [];
  const floor = new THREE.MeshStandardMaterial({ map: tileTex("#8d9096", "#868991", "#6f737a", 4, 3), roughness: 0.9 });
  const r = shell(cx, { floor, wall: "#b6bec6", trim: "#e5a63d", base: "#3d4249", lamp: "#e8f1ff", lampI: 1.2, wainscot: "#66727d", win: { x0: 0.5, x1: 2.4, y0: 0.0, y1: 1.85 } });
  // dock view: truck backed up to the door
  r.add(gradPlane(6, 1.9, "#a9bccd", "#d5dde3", [0.8, 0.95, -6.0]));
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), mat("#6c7078", { rough: 0.95 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0.8, -0.01, -4.1); yard.receiveShadow = true; r.add(yard);
  const tr = new THREE.Group(); tr.position.set(1.45, 0, -4.2); r.add(tr);
  tr.add(box([2.3, 0.08, 3.4], mat("#8a9099"), [0, 0.3, 0.0], false), box([2.3, 1.6, 0.06], mat("#e6e9ec", { rough: 0.5 }), [0, 1.1, -1.7], false), box([0.06, 1.6, 3.4], mat("#e6e9ec", { rough: 0.5 }), [-1.15, 1.1, 0], false), box([0.06, 1.6, 3.4], mat("#e6e9ec", { rough: 0.5 }), [1.15, 1.1, 0], false), box([2.4, 0.06, 3.5], mat("#dde1e5", { rough: 0.5 }), [0, 1.93, 0], false));
  tr.add(box([2.4, 0.18, 0.04], mat("#2f5fa8", { rough: 0.5 }), [0, 0.7, 1.72], false));
  [[-0.5, -0.9], [0.5, -0.9], [0.0, 0.1]].forEach(([x, z], i) => pallet(tr, [x, 0.34, z], 2, 2 + (i % 2), 100 + i, i * 0.2));
  [-1, 1].forEach((s) => r.add(cyl(0.3, 0.2, mat("#222"), [1.45 + s * 1.0, 0.3, -2.6], false).rotateZ(Math.PI / 2)));
  // ramp lip
  r.add(box([1.9, 0.04, 0.5], mat("#7a8088", { metal: 0.4, rough: 0.5 }), [1.45, 0.01, -2.1], false));
  // roller door slats pulled up above the opening
  for (let i = 0; i < 6; i++) r.add(box([2.1, 0.06, 0.05], mat("#aab3bc", { metal: 0.4, rough: 0.5 }), [1.45, 1.9 + i * 0.06 + 0.02, -RD / 2 + 0.16], false));
  // hand-written whiteboard (routes)
  r.add(box([2.3, 1.3, 0.04], mat("#c8ced4", { metal: 0.5, rough: 0.4 }), [-1.45, 1.3, -RD / 2 + 0.1]));
  const wb = screenPlane(2.2, 1.2, (g, W, H) => {
    g.fillStyle = "#f7f8f5"; g.fillRect(0, 0, W, H); g.fillStyle = "#1f3f9a"; g.textBaseline = "middle";
    g.font = `700 ${H * 0.1}px "Marker Felt", "Comic Sans MS", cursive`; g.fillText("TODAY'S ROUTES", W * 0.04, H * 0.09);
    g.strokeStyle = "#555"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H * 0.18); g.lineTo(W, H * 0.18); for (let i = 1; i < 4; i++) { g.moveTo(W * (0.24 * i + 0.04), H * 0.18); g.lineTo(W * (0.24 * i + 0.04), H); } g.stroke();
    g.fillStyle = "#222"; g.font = `600 ${H * 0.065}px "Marker Felt", "Comic Sans MS", cursive`;
    ["TRUCK 1", "TRUCK 2", "TRUCK 3"].forEach((s, i) => g.fillText(s, W * (0.27 + 0.23 * i), H * 0.25));
    const rows = [["Depot A  8:00", "North  9:30", "Harbour 11:00"], ["Depot B  8:30", "Mill rd  10:00", "Station 12:15"], ["Dock 2   9:00", "Market 10:45", "Depot A  14:00"], ["pallets: 18", "pallets: 24", "pallets: 12"]];
    g.fillText("Dev", W * 0.04, H * 0.38); g.fillText("Pia", W * 0.04, H * 0.55); g.fillText("Kofi", W * 0.04, H * 0.72); g.fillText("Count", W * 0.04, H * 0.89);
    rows.forEach((row, ri) => row.forEach((s, ci) => { g.fillStyle = ri === 3 ? "#c4402f" : ci % 2 ? "#1c7a4a" : "#222"; g.fillText(s, W * (0.25 + 0.245 * ci), H * (0.38 + ri * 0.17)); }));
    g.strokeStyle = "#c4402f"; g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.27, H * 0.46); g.lineTo(W * 0.5, H * 0.46); g.stroke();
  }, 0.0, 250);
  (wb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.1;
  wb.position.set(-1.45, 1.3, -RD / 2 + 0.125); r.add(wb);
  r.add(box([2.3, 0.04, 0.1], mat("#9aa3ab", { metal: 0.6 }), [-1.45, 0.64, -RD / 2 + 0.16], false));
  [0, 1, 2].forEach((i) => r.add(cyl(0.01, 0.1, mat(["#1f3f9a", "#c4402f", "#1c7a4a"][i]), [-2.1 + i * 0.12, 0.7, -RD / 2 + 0.16], false).rotateZ(Math.PI / 2)));
  // safety signs, clock, extinguisher, hi-vis hooks
  wallClock(r, [-2.4, 2.1, -RD / 2 + 0.1], 0, 0.15);
  sign(r, ["HARDHATS", "REQUIRED"], 0.4, 0.26, [-0.45, 2.05, -RD / 2 + 0.1], { bg: "#e5a63d", color: "#1b1d22" });
  sign(r, ["DOCK 2", "OPEN"], 0.36, 0.22, [0.0, 2.05, -RD / 2 + 0.1], { bg: "#2f7f4a", color: "#f2f2ee" });
  r.add(cyl(0.05, 0.3, mat("#c4402f", { rough: 0.4 }), [0.1, 0.25, -RD / 2 + 0.2]), cyl(0.015, 0.1, mat("#222"), [0.1, 0.45, -RD / 2 + 0.2]));
  for (let i = 0; i < 3; i++) r.add(cyl(0.012, 0.1, mat("#555a63"), [-2.55 + i * 0.0, 1.55, -RD / 2 + 0.2 - 0 + i * 0], false).rotateX(Math.PI / 2));
  // floor safety stripes (yellow/black walkway)
  for (let i = 0; i < 18; i++) r.add(box([0.1, 0.004, 0.16], mat(i % 2 ? "#e5a63d" : "#25272c", { rough: 0.7 }), [-RW / 2 + 0.3 + i * 0.3, 0.004, 1.5], false));
  r.add(box([RW - 0.4, 0.004, 0.06], mat("#e5a63d", { rough: 0.7 }), [0, 0.004, 0.82], false));
  // pallet rack on the right wall
  const rk = new THREE.Group(); rk.position.set(RW / 2 - 0.6, 0, -0.6); rk.rotation.y = -Math.PI / 2; r.add(rk);
  [-0.9, 0.9].forEach((x) => rk.add(box([0.06, 2.0, 0.06], mat("#2f5fa8", { rough: 0.5 }), [x, 1.0, 0]), box([0.06, 2.0, 0.06], mat("#2f5fa8", { rough: 0.5 }), [x, 1.0, 0.4])));
  [0.5, 1.15, 1.8].forEach((y, i) => { rk.add(box([1.9, 0.05, 0.08], mat("#e5742c", { rough: 0.5 }), [0, y, -0.02]), box([1.9, 0.05, 0.08], mat("#e5742c", { rough: 0.5 }), [0, y, 0.42])); rk.add(box([1.8, 0.02, 0.4], mat("#8a7458", { rough: 0.9 }), [0, y + 0.03, 0.2], false)); });
  const rrn = mulberry32(31);
  [0.55, 1.2, 1.85].forEach((y, row) => { for (let i = 0; i < 4; i++) { if (row === 2 && i === 3) continue; const bw = 0.3 + rrn() * 0.12, bh = 0.26 + rrn() * 0.1; rk.add(box([bw, bh, 0.34], mat(CARD[Math.floor(rrn() * 4)], { rough: 0.85 }), [-0.7 + i * 0.47, y + 0.05 + bh / 2, 0.2])); } });
  // pallets on the floor + stacked cartons + cones + hand pallet jack
  pallet(r, [-2.1, 0, 0.4], 2, 3, 7, 0.1); pallet(r, [-1.35, 0, 0.55], 2, 2, 8, -0.15); pallet(r, [2.2, 0, 0.9], 2, 1, 9, 0.3);
  for (let i = 0; i < 3; i++) r.add(cyl(0.05, 0.14, mat("#ec6a2c"), [0.2 + i * 0.35, 0.07, 1.25], false), cyl(0.07, 0.02, mat("#ec6a2c"), [0.2 + i * 0.35, 0.01, 1.25], false));
  // forklift (stylised)
  const fk = new THREE.Group(); fk.position.set(0.55, 0, 0.2); fk.rotation.y = 0.5; r.add(fk);
  fk.add(roundBox([0.55, 0.38, 0.9], 0.05, mat("#e5a63d", { rough: 0.5 }), [0, 0.33, -0.1]), roundBox([0.5, 0.22, 0.4], 0.05, mat("#1f2227", { rough: 0.6 }), [0, 0.68, -0.35]));
  [[-1, -0.4], [1, -0.4], [-1, 0.2], [1, 0.2]].forEach(([a, b]) => fk.add(cyl(0.12, 0.1, mat("#1b1b1b"), [a * 0.3, 0.12, b * 0.7 + 0.1]).rotateZ(Math.PI / 2)));
  [-1, 1].forEach((s) => { fk.add(box([0.04, 1.0, 0.05], mat("#44484f", { metal: 0.6, rough: 0.4 }), [s * 0.14, 0.7, 0.45])); fk.add(box([0.06, 0.04, 0.7], mat("#44484f", { metal: 0.6, rough: 0.4 }), [s * 0.15, 0.1, 0.8])); fk.add(box([0.04, 0.9, 0.04], mat("#e5a63d"), [s * 0.24, 0.95, -0.4])); });
  fk.add(box([0.52, 0.04, 0.5], mat("#e5a63d"), [0, 1.4, -0.4]), box([0.5, 0.035, 0.04], mat("#e5a63d"), [0, 1.43, -0.65]), sph(0.02, glowMat("#ffb24a", 1.5), [0, 1.46, -0.4], false));
  // desk: monitor on spinner, dead handheld scanner, labels, tape
  const dk = desk(r, [1.5, 0, 1.0], [1.4, 0.65, 0.7], "#a9afb6", "#454a52", 0.62);
  monitor(dk, anim, [-0.35, 0.62, -0.05], 0.1, 0.42, { title: "STOCKROOM SYSTEM", msg: "Cannot reach server", accent: "#c4402f", rows: ["Pick list 441", "Dock 2  outbound", "Sync pending"], bg: "#171c23" });
  const hh = new THREE.Group(); hh.position.set(0.15, 0.665, 0.1); hh.rotation.set(-0.3, 0.3, 0); dk.add(hh);
  hh.add(roundBox([0.09, 0.2, 0.04], 0.015, mat("#e5742c", { rough: 0.5 }), [0, 0.0, 0]), box([0.075, 0.07, 0.006], mat("#10151d", { rough: 0.3 }), [0, 0.04, 0.02], false));
  const hs = spinner(0.04, "#8fb7e8"); hs.position.set(0, 0.04, 0.0235); hh.add(hs); anim.push((t) => { hs.rotation.z = -t * 5.2; });
  hh.add(box([0.05, 0.02, 0.006], glowMat("#ff5a3c", 1.4), [0, -0.02, 0.0215], false));
  paper(dk, [0.5, 0.625, 0.08], 9, 0.2, 0.21, 0.3); mugAt(dk, [-0.6, 0.625, 0.2], "#e5a63d");
  dk.add(cyl(0.055, 0.035, mat("#cfd3d8", { rough: 0.5 }), [0.4, 0.64, 0.2]));
  const cb = clipboard("#2a4a8a"); cb.position.set(0.6, 0.64, 0.22); cb.rotation.set(-1.5, 0, 0.5); dk.add(cb);
  chair(r, 1.3, 0.55, Math.PI + 0.3, "#44484f", 0.3);
  plant(r, -RW / 2 + 0.35, -1.5, 0.8, "#5a6470"); plant(r, 2.35, 1.5, 0.7, "#5a6470");
  ceilingPendant(r, [-0.6, RH - 0.02, 0.2], "#fff0cf"); ceilingPendant(r, [1.4, RH - 0.02, -0.2], "#fff0cf");
  // Dev at the whiteboard (hardhat + vest)
  const dev = makeNPC(28, { top: "vest", topColor: "#4a5a6a", accent: "#e5ff3a", hair: "short", hairColor: "#17120f", skin: "#7a4b2f", accessory: ["hardhat"], capColor: "#f2c02c", bottomColor: "#2f3a4a" });
  const mk = new THREE.Group(); mk.add(cyl(0.012, 0.12, mat("#c4402f"), [0, 0, 0]).rotateX(Math.PI / 2)); dev.handR.add(mk);
  cs.push(cast(dev, (t) => ({ pos: [cx - 0.15, 0, -1.3] as V3, yaw: -0.5, armR: { pose: "reach", target: [cx - 0.55 + Math.sin(t * 0.9) * 0.03, 1.08 + Math.sin(t * 1.4) * 0.02, -RD / 2 + 0.2] as V3 }, armL: { pose: "hips" }, look: [cx - 0.7, 1.15, -RD / 2 + 0.2], lookW: 0.55, talk: talkEnv(t, 0.4) * 0.5, expr: { worry: 0.15 }, headTilt: 0.04 })));
  const pia = makeNPC(106, { top: "vest", topColor: "#35506b", accent: "#e5ff3a", hair: "bun", accessory: ["hardhat"], capColor: "#f2f2ee" });
  const cbp = clipboard("#2a4a8a"); pia.handL.add(cbp); cbp.position.set(0, 0.03, 0.08);
  cs.push(cast(pia, (t) => ({ pos: [cx - 1.8, 0, -0.6] as V3, yaw: 0.45, armL: { pose: "hold" }, armR: { pose: "rest" }, look: [cx - 1.2, 1.2, -RD / 2 + 0.2], lookW: 0.6, talk: 0, expr: { confused: 0.2 }, headTilt: Math.sin(t * 0.6) * 0.03 })));
  return { group: r, anim, cast: cs, cx };
}

/* ------------------------------------------------------------------ BANK counter */
export function buildBank(cx: number): Room {
  const anim: Anim[] = []; const cs: Cast[] = [];
  const floor = new THREE.MeshStandardMaterial({ map: tileTex("#d9d2c3", "#bfb7a6", "#a9a191", 5.4, 3.8), roughness: 0.35, envMapIntensity: 0.4 });
  const r = shell(cx, { floor, wall: "#e4dac4", trim: "#f6efe0", base: "#5a4330", lamp: "#fff0d0", lampI: 1.2, wainscot: "#6b4a32" });
  // vault door on the left wall back
  const vt = new THREE.Group(); vt.position.set(-2.2, 1.0, -RD / 2 + 0.14); r.add(vt);
  const vd = cyl(0.62, 0.14, mat("#8b939c", { metal: 0.8, rough: 0.3 }), [0, 0, 0]); vd.rotation.x = Math.PI / 2; vt.add(vd);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 32), mat("#5e656d", { metal: 0.8, rough: 0.3 })); ring.position.z = 0.04; vt.add(ring);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), mat("#c9a45a", { metal: 0.8, rough: 0.25 })); wheel.position.z = 0.12; vt.add(wheel);
  for (let i = 0; i < 4; i++) { const sp = cyl(0.012, 0.4, mat("#c9a45a", { metal: 0.8, rough: 0.25 }), [0, 0, 0.12]); sp.rotation.z = i * Math.PI / 4; vt.add(sp); }
  vt.add(sph(0.045, mat("#c9a45a", { metal: 0.8, rough: 0.25 }), [0, 0, 0.14], false));
  // wall decor
  wallClock(r, [-0.9, 2.0, -RD / 2 + 0.1], 0, 0.2);
  sign(r, ["FORWARD BANK", "est. 1921"], 0.9, 0.3, [0.7, 2.0, -RD / 2 + 0.1], { bg: "#27402f", color: "#e9d9a0", frame: "#c9a45a" });
  noticeBoard(r, [2.05, 1.35, -RD / 2 + 0.1], 0.65, 0.5, 91, 0, ["RATES", "OPENING HOURS", "PAPER FORMS", "FORMS DESK 2"]);
  shelfUnit(r, [-0.15, 0, -RD / 2 + 0.3], 1.3, 3, 222, "#6b4a32");
  r.add(box([1.8, 0.04, 0.3], mat("#6b4a32", { rough: 0.6 }), [1.2, 0.9, -RD / 2 + 0.25]));
  bookRow(r, [0.45, 0.92, -RD / 2 + 0.25], 18, 12, ["#2f4f3a", "#6a2f2f", "#2b3a5e", "#c9a45a"], 0.3);
  // counter + glass partition + teller windows
  const ct = new THREE.Group(); ct.position.set(0.3, 0, -0.45); r.add(ct);
  ct.add(roundBox([3.8, 0.74, 0.55], 0.02, mat("#7b5538", { rough: 0.5 }), [0, 0.37, 0]));
  ct.add(roundBox([3.9, 0.05, 0.66], 0.015, mat("#3a2a1f", { rough: 0.3 }), [0, 0.765, 0]));
  for (let i = 0; i < 6; i++) ct.add(box([0.5, 0.52, 0.015], mat("#6b4a32", { rough: 0.55 }), [-1.55 + i * 0.62, 0.38, 0.28], false), box([0.42, 0.44, 0.012], mat("#8a6240", { rough: 0.5 }), [-1.55 + i * 0.62, 0.38, 0.288], false));
  [-1.2, 0.1, 1.4].forEach((x) => { ct.add(box([0.04, 0.55, 0.04], mat("#c9a45a", { metal: 0.7, rough: 0.3 }), [x, 1.05, 0.2]), box([1.1, 0.04, 0.04], mat("#c9a45a", { metal: 0.7, rough: 0.3 }), [x + 0.55, 1.33, 0.2])); });
  [-0.55, 0.75, 2.05].forEach((x) => ct.add(box([1.1, 0.5, 0.01], mat("#dbe9f5", { opacity: 0.12, rough: 0.05 }), [x - 0.0, 1.05, 0.2], false)));
  ct.add(box([0.5, 0.012, 0.28], mat("#c9a45a", { metal: 0.7, rough: 0.3 }), [-0.55, 0.795, 0.08], false));
  // signage on the counter
  sign(ct, ["SYSTEMS RUNNING LOCALLY", "Paper forms accepted"], 1.0, 0.34, [-1.0, 0.98, 0.34], { bg: "#fdf7e3", color: "#25402e", frame: "#c9a45a" }).rotation.x = -0.12;
  sign(ct, ["DESK 2", "FORMS"], 0.32, 0.2, [1.65, 0.9, 0.34], { bg: "#27402f", color: "#e9d9a0", frame: "#c9a45a" });
  // paper strain: ledger, stamps, ink pad, stacks, filing boxes
  const led = new THREE.Group(); led.position.set(0.6, 0.79, -0.04); ct.add(led);
  led.add(box([0.36, 0.02, 0.26], mat("#27402f", { rough: 0.7 }), [0, 0, 0], false), box([0.17, 0.014, 0.24], mat("#f4efe0", { rough: 0.9 }), [-0.09, 0.016, 0], false), box([0.17, 0.014, 0.24], mat("#f4efe0", { rough: 0.9 }), [0.09, 0.016, 0], false));
  for (let i = 0; i < 7; i++) { led.add(box([0.14, 0.002, 0.003], mat("#7a8aa8"), [-0.09, 0.025, -0.09 + i * 0.03], false), box([0.14, 0.002, 0.003], mat("#7a8aa8"), [0.09, 0.025, -0.09 + i * 0.03], false)); }
  ct.add(cyl(0.032, 0.07, mat("#7b5538", { rough: 0.5 }), [0.85, 0.835, -0.14]), box([0.09, 0.006, 0.07], mat("#2f4f9a", { rough: 0.9 }), [0.95, 0.8, -0.12], false));
  paper(ct, [-0.7, 0.79, -0.05], 30, 0.1, 0.21, 0.3); paper(ct, [-0.45, 0.79, -0.08], 22, -0.15, 0.21, 0.3, "#efe6c0"); paper(ct, [-0.2, 0.79, 0.0], 14, 0.3, 0.21, 0.3);
  ct.add(box([0.3, 0.2, 0.4], mat("#8a6e4a", { rough: 0.8 }), [-1.55, 0.9, -0.1]), box([0.31, 0.03, 0.41], mat("#9a7e56", { rough: 0.8 }), [-1.55, 1.015, -0.1], false));
  deskPhone(ct, [1.3, 0.79, -0.22], 0.2, "#25262b");
  // trolley of files
  const tf = new THREE.Group(); tf.position.set(-1.65, 0, -1.2); r.add(tf);
  tf.add(box([0.55, 0.03, 0.4], mat("#7b5538"), [0, 0.45, 0]), box([0.55, 0.03, 0.4], mat("#7b5538"), [0, 0.15, 0]), box([0.03, 0.5, 0.03], mat("#c9a45a", { metal: 0.6 }), [-0.26, 0.25, -0.17]), box([0.03, 0.5, 0.03], mat("#c9a45a", { metal: 0.6 }), [0.26, 0.25, -0.17]));
  paper(tf, [-0.1, 0.465, 0], 34, 0.1, 0.24, 0.32); for (let i = 0; i < 5; i++) tf.add(box([0.05, 0.2, 0.28], mat(["#6a3a3a", "#2f4f3a", "#2b3a5e", "#c9a45a", "#8a8f99"][i], { rough: 0.8 }), [0.1 + i * 0.07, 0.58, 0], false));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => tf.add(sph(0.03, mat("#222"), [a * 0.24, 0.03, b * 0.15], false)));
  // queue stanchions with ropes + ticket sign
  const post = (x: number, z: number) => { r.add(cyl(0.035, 0.015, mat("#c9a45a", { metal: 0.8, rough: 0.25 }), [x, 0.008, z]), cyl(0.012, 0.8, mat("#c9a45a", { metal: 0.8, rough: 0.25 }), [x, 0.4, z]), sph(0.03, mat("#c9a45a", { metal: 0.8, rough: 0.25 }), [x, 0.82, z], false)); };
  [[-1.1, 1.0], [0.1, 1.0], [1.3, 1.0], [2.3, 1.0]].forEach(([x, z]) => post(x, z));
  for (let i = 0; i < 3; i++) { const x = -1.1 + i * 1.2 + (i === 2 ? 0.5 : 0); const len = i === 2 ? 1.0 : 1.2; const c = cyl(0.013, len, mat("#8a1f2f", { rough: 0.8 }), [x + len / 2, 0.74 - 0.06 * (i % 2), 1.0], false); c.rotation.z = Math.PI / 2; r.add(c); }
  sign(r, ["PLEASE WAIT HERE", "Teller is writing by hand"], 0.62, 0.3, [-1.7, 0.95, 1.0], { bg: "#fdf7e3", color: "#25402e", frame: "#c9a45a" });
  // armchairs, plants, rug, pendants, writing stand
  const rug = box([2.4, 0.01, 1.0], mat("#7a2f3a", { rough: 0.95 }), [0.9, 0.006, 0.5], false); r.add(rug);
  r.add(box([2.3, 0.012, 0.9], mat("#a64a55", { rough: 0.95 }), [0.9, 0.012, 0.5], false));
  plant(r, -RW / 2 + 0.4, 1.4, 1.0, "#6a4a30"); plant(r, RW / 2 - 0.4, -1.5, 1.0, "#6a4a30"); plant(r, RW / 2 - 0.45, 1.4, 0.8, "#6a4a30");
  r.add(roundBox([0.7, 0.04, 0.4], 0.015, mat("#7b5538", { rough: 0.5 }), [-1.75, 0.85, 0.7]), box([0.04, 0.85, 0.04], mat("#c9a45a", { metal: 0.6 }), [-1.75, 0.42, 0.7]), cyl(0.2, 0.03, mat("#7b5538"), [-1.75, 0.015, 0.7]));
  paper(r, [-1.75, 0.87, 0.7], 5, 0.2, 0.2, 0.27);
  ceilingPendant(r, [-1.0, RH - 0.02, 0.2], "#ffe3a8"); ceilingPendant(r, [0.9, RH - 0.02, 0.2], "#ffe3a8"); ceilingPendant(r, [2.0, RH - 0.02, 0.4], "#ffe3a8");
  // Tom (teller) + queue
  const tom = makeNPC(27, { top: "blazer", topColor: "#2f3a52", accent: "#c4402f", hair: "side", hairColor: "#2a1d14", skin: "#d29a6a", accessory: ["tie", "glasses"] });
  cs.push(cast(tom, (t) => { const k = Math.max(0, Math.sin(t * 1.5)); return ({ pos: [cx + 0.9, 0, -1.02] as V3, yaw: -0.05, armR: { pose: "reach", target: [cx + 0.7, 0.84 - 0.04 * sm(k, 0.8, 1), -0.47] as V3 }, armL: { pose: "reach", target: [cx + 1.1, 0.82, -0.52] as V3 }, look: [cx + 0.9, 0.95, 0.2], lookW: 0.8, talk: talkEnv(t, 3.3) * 0.7, expr: { smile: 0.25 }, lean: 0.06 }); }));
  const qs: [number, number, number, V3 | null][] = [[102, 0.9, Math.PI, null], [103, 0.2, Math.PI / 2 - 0.4, null], [104, -0.45, Math.PI / 2 - 0.25, null], [105, -1.1, Math.PI / 2 - 0.35, null]];
  const looks = [{ top: "coat", topColor: "#7a5f4a", hair: "short", accessory: ["beanie"] }, { top: "hoodie", topColor: "#46688a", hair: "long" }, { top: "tee", topColor: "#8a4f6a", hair: "curly", accessory: ["backpack"] }, { top: "shirt", topColor: "#59705a", hair: "buzz", accessory: ["glasses"] }] as const;
  qs.forEach(([seed, x, yaw], i) => {
    const q = makeNPC(seed, looks[i] as never);
    const form = clipboard("#c4c9d2"); form.scale.setScalar(0.8); form.position.set(0, 0.03, 0.06); q.handL.add(form);
    cs.push(cast(q, (t) => ({ pos: [cx + x, 0, i === 0 ? 0.42 : 0.55] as V3, yaw, armL: { pose: i === 0 ? "reach" : "hold", target: i === 0 ? [cx + 0.75, 0.86, -0.12] as V3 : undefined }, armR: { pose: i === 2 ? "headScratch" : i === 3 ? "cross" : "rest" }, look: i === 0 ? [cx + 0.9, 1.05, -1.0] : [cx + 0.9, 1.0, 0.45], lookW: 0.8, talk: i === 0 ? talkEnv(t, 5.1) * 0.6 : 0, expr: { worry: i > 1 ? 0.25 : 0.05, smile: i === 0 ? 0.2 : 0 }, sway: Math.sin(t * 0.8 + i) * 0.01 })));
  });
  return { group: r, anim, cast: cs, cx };
}
void textPlane; void RW; void RD; void chair; void mugAt; void shelfUnit; void bookRow; void sign; void noticeBoard; void plant; void paper; void screenPlane; void glowMat; void sm; void spinner; void talkEnv; void paintTexture; void gradPlane; void monitor; void RH; void deskPhone; void desk; void wallClock; void tileTex; void ceilingPendant; void clipboard;
