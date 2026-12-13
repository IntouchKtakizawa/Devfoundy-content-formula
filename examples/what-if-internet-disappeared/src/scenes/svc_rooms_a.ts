import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import { makeNPC } from "../kit/character";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph, texMat } from "../kit/materials";
import { textPlane } from "../kit/props";
import {
  Anim, Cast, Room, RD, RH, RW, V3, bookRow, cast, ceilingPendant, chair, clipboard, deskPhone, desk, gradPlane, monitor, mugAt, noticeBoard, paper,
  plant, screenPlane, shell, shelfUnit, sign, sm, talkEnv, tileTex, wallClock,
} from "./svc_kit";

/* ------------------------------------------------------------------ HOSPITAL ward desk */
export function buildHospital(cx: number): Room {
  const anim: Anim[] = []; const cs: Cast[] = [];
  const floor = new THREE.MeshStandardMaterial({ map: tileTex("#c4d0d3", "#b6c4c8", "#a4b3b8", 5.4, 3.8), roughness: 0.45, envMapIntensity: 0.3 });
  const r = shell(cx, { floor, wall: "#d7e6e2", trim: "#f2f6f5", base: "#51606a", lamp: "#f4fbff", lampI: 1.4, wainscot: "#7fb5ae", win: { x0: -2.35, x1: -1.25, y0: 0.95, y1: 1.95 } });
  // window view: soft sky + neighbouring block
  r.add(gradPlane(3, 2.4, "#bcd4e8", "#e6eef2", [-1.8, 1.2, -2.8]));
  r.add(box([1.2, 1.1, 0.2], mat("#9aa7b3"), [-2.3, 0.75, -2.7], false));
  for (let i = 0; i < 6; i++) r.add(box([0.14, 0.18, 0.02], glowMat("#f6e8c0", 0.6), [-2.6 + (i % 3) * 0.3, 0.7 + Math.floor(i / 3) * 0.35, -2.58], false));
  // green guide stripe + yellow hazard strip on floor
  r.add(box([0.1, 0.004, RD - 0.2], mat("#3f9a82", { rough: 0.6 }), [-0.45, 0.004, 0], false));
  r.add(box([0.1, 0.004, RD - 0.2], mat("#e5a63d", { rough: 0.6 }), [0.05, 0.004, 0], false));
  // handrail + sanitiser + sign + clock + notice board
  r.add(cyl(0.022, RW - 0.4, mat("#e9eef0", { rough: 0.4 }), [0, 0.95, -RD / 2 + 0.17]).rotateZ(Math.PI / 2));
  [-2.1, 0, 2.1].forEach((x) => r.add(box([0.03, 0.03, 0.09], mat("#b4bec6", { metal: 0.6, rough: 0.35 }), [x, 0.95, -RD / 2 + 0.12], false)));
  sign(r, ["WARD 4", "Reception"], 0.62, 0.3, [0.25, 2.05, -RD / 2 + 0.1], { bg: "#2f7f78", color: "#f2fbfa", frame: "#e9eef0" });
  wallClock(r, [-0.7, 2.0, -RD / 2 + 0.09]);
  noticeBoard(r, [1.45, 1.42, -RD / 2 + 0.1], 1.0, 0.62, 61);
  r.add(roundBox([0.1, 0.2, 0.06], 0.02, mat("#f1f4f6", { rough: 0.4 }), [-1.0, 1.25, -RD / 2 + 0.1]), box([0.05, 0.02, 0.06], mat("#4aa3ff"), [-1.0, 1.2, -RD / 2 + 0.14], false));
  sign(r, ["HANDWASH", "BEFORE ENTRY"], 0.34, 0.2, [-1.0, 1.55, -RD / 2 + 0.1], { bg: "#e8f2f6", color: "#235a73" });
  // staff-only double doors on the left wall (decor)
  r.add(box([0.04, 1.7, 1.1], mat("#cfd8dc", { rough: 0.5 }), [-RW / 2 + 0.16, 0.85, 0.2]));
  r.add(box([0.05, 0.5, 0.35], glowMat("#bcd8e8", 0.25), [-RW / 2 + 0.185, 1.3, 0.2], false), box([0.05, 0.5, 0.35], glowMat("#bcd8e8", 0.25), [-RW / 2 + 0.185, 1.3, 0.62], false));
  r.add(box([0.06, 0.04, 0.5], mat("#aeb7bd", { metal: 0.7, rough: 0.3 }), [-RW / 2 + 0.2, 0.9, 0.4], false));
  // reception counter
  const cnt = new THREE.Group(); cnt.position.set(-0.85, 0, 0.35); r.add(cnt);
  cnt.add(roundBox([2.5, 0.64, 0.5], 0.02, mat("#eef2f3", { rough: 0.45 }), [0, 0.32, 0]));
  cnt.add(roundBox([2.6, 0.045, 0.62], 0.015, mat("#3b6f8a", { rough: 0.35 }), [0, 0.66, 0]));
  cnt.add(box([2.4, 0.34, 0.01], mat("#3f9a82", { rough: 0.5 }), [0, 0.3, 0.255], false));
  const rs = (() => { const s = new THREE.Group(); s.position.set(0.75, 0, 0.1); return s; })(); cnt.add(rs);
  // items on the counter
  monitor(cnt, anim, [-0.95, 0.685, 0.0], 0.45, 0.4, { title: "PATIENT RECORDS", msg: "Connecting...", accent: "#2f7f78", rows: ["Bed 12  Henderson", "Bed 14  Ali", "Bed 15  Ruiz"] });
  deskPhone(cnt, [-0.15, 0.688, 0.05], -0.2, "#e9eef0", true);
  paper(cnt, [0.45, 0.688, 0.03], 18, 0.1);
  paper(cnt, [0.62, 0.688, 0.0], 12, -0.2, 0.2, 0.28, "#f2e8b8");
  const cb = clipboard("#3b6f8a"); cb.position.set(0.9, 0.7, 0.12); cb.rotation.set(-1.45, 0, 0.3); cnt.add(cb);
  cnt.add(cyl(0.04, 0.09, mat("#3b6f8a"), [0.2, 0.735, -0.1]));
  for (let i = 0; i < 4; i++) cnt.add(cyl(0.004, 0.14, mat(["#d4453a", "#2f5fa8", "#222", "#2f7f78"][i]), [0.19 + i * 0.01, 0.8, -0.1]));
  cnt.add(cyl(0.035, 0.018, mat("#c9a45a", { metal: 0.7, rough: 0.3 }), [1.0, 0.7, -0.12]), sph(0.016, mat("#c9a45a", { metal: 0.7, rough: 0.3 }), [1.0, 0.725, -0.12], false));
  mugAt(cnt, [1.15, 0.688, -0.05], "#e0e8f0");
  plant(cnt, 1.12, 0.15, 0.55);
  cnt.add(roundBox([0.07, 0.17, 0.06], 0.02, mat("#f1f4f6", { rough: 0.4 }), [-1.2, 0.77, 0.12]));
  // bed bay, back right
  const bed = new THREE.Group(); bed.position.set(1.55, 0, -1.0); r.add(bed);
  bed.add(roundBox([1.0, 0.1, 2.0 * 0.8], 0.02, mat("#c9d0d6", { rough: 0.4, metal: 0.4 }), [0, 0.33, 0]));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bed.add(cyl(0.025, 0.28, mat("#aab3ba", { metal: 0.6, rough: 0.35 }), [a * 0.45, 0.14, b * 0.65]), sph(0.032, mat("#222"), [a * 0.45, 0.032, b * 0.65], false)));
  bed.add(roundBox([0.94, 0.12, 1.55], 0.045, mat("#e8eff4", { rough: 0.9 }), [0, 0.44, 0]));
  bed.add(roundBox([0.96, 0.1, 1.0], 0.045, mat("#5f9fbb", { rough: 0.95 }), [0, 0.5, 0.2]));
  bed.add(box([0.96, 0.025, 0.12], mat("#e8eff4", { rough: 0.9 }), [0, 0.555, -0.32], false));
  bed.add(roundBox([0.5, 0.09, 0.3], 0.04, mat("#f3f6f8", { rough: 0.9 }), [0, 0.54, -0.6]));
  bed.add(sph(0.12, mat("#d9a679", { rough: 0.6 }), [0, 0.64, -0.58]), sph([0.13, 0.05, 0.12], mat("#c8c6c2", { rough: 0.9 }), [0, 0.73, -0.56], false));
  bed.add(roundBox([1.0, 0.5, 0.06], 0.02, mat("#6d7f8c", { rough: 0.6 }), [0, 0.6, -0.85]), roundBox([1.0, 0.28, 0.06], 0.02, mat("#6d7f8c", { rough: 0.6 }), [0, 0.5, 0.82]));
  bed.add(box([0.03, 0.2, 0.6], mat("#aab3ba", { metal: 0.6, rough: 0.35 }), [-0.5, 0.62, -0.3]), box([0.03, 0.2, 0.6], mat("#aab3ba", { metal: 0.6, rough: 0.35 }), [0.5, 0.62, -0.3]));
  // ECG monitor on a pole with scrolling trace
  const ecgTex = paintTexture(256, 64, (g, W, H) => {
    g.fillStyle = "#06120c"; g.fillRect(0, 0, W, H); g.strokeStyle = "#35ff7a"; g.lineWidth = 2.4; g.beginPath();
    for (let x = 0; x <= W; x++) { const p = (x % 64) / 64; let y = H / 2; if (p > 0.1 && p < 0.16) y -= 5; else if (p > 0.3 && p < 0.34) y += 7; else if (p >= 0.34 && p < 0.4) y -= 26; else if (p >= 0.4 && p < 0.44) y += 12; else if (p > 0.6 && p < 0.7) y -= 6; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  });
  ecgTex.wrapS = THREE.RepeatWrapping;
  const ecg = new THREE.Group(); ecg.position.set(0.75, 0, -1.25); r.add(ecg);
  ecg.add(cyl(0.015, 1.15, mat("#9aa3ab", { metal: 0.6, rough: 0.4 }), [0, 0.575, 0]), cyl(0.15, 0.02, mat("#79828a", { metal: 0.5 }), [0, 0.01, 0]), roundBox([0.42, 0.3, 0.1], 0.02, mat("#262a30", { rough: 0.4 }), [0, 1.3, 0]));
  const ecgS = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1), new THREE.MeshBasicMaterial({ map: ecgTex, toneMapped: false })); ecgS.position.set(0, 1.34, 0.052); ecg.add(ecgS);
  const ecgT = screenPlane(0.34, 0.08, (g, W, H) => { g.fillStyle = "#06101c"; g.fillRect(0, 0, W, H); g.fillStyle = "#4aa3ff"; g.font = `700 ${H * 0.5}px Helvetica`; g.textBaseline = "middle"; g.fillText("HR 72   SpO2 98", W * 0.04, H / 2); }, 0.9, 200); ecgT.position.set(0, 1.235, 0.052); ecg.add(ecgT);
  anim.push((t) => { ecgTex.offset.x = -((t * 0.35) % 1); });
  // IV stand
  const iv = new THREE.Group(); iv.position.set(2.15, 0, -0.6); r.add(iv);
  iv.add(cyl(0.012, 1.6, mat("#b7c0c7", { metal: 0.7, rough: 0.3 }), [0, 0.8, 0]), cyl(0.18, 0.02, mat("#8f979e", { metal: 0.5 }), [0, 0.01, 0]), roundBox([0.12, 0.2, 0.04], 0.02, mat("#cfe7f5", { opacity: 0.55, rough: 0.2 }), [0, 1.5, 0], false), box([0.22, 0.015, 0.015], mat("#b7c0c7", { metal: 0.7 }), [0, 1.62, 0]));
  // bedside cabinet + flowers + water jug
  bed.add(roundBox([0.4, 0.55, 0.4], 0.02, mat("#e2e8ec", { rough: 0.5 }), [0.95, 0.275, -0.55]), box([0.34, 0.02, 0.01], mat("#aab3ba"), [0.95, 0.4, -0.34], false));
  bed.add(cyl(0.05, 0.14, mat("#dfeaf2", { opacity: 0.7, rough: 0.15 }), [0.95, 0.62, -0.55], false), sph(0.1, mat("#e46b8a", { rough: 0.8 }), [0.95, 0.77, -0.55], false), sph(0.07, mat("#f4d36a", { rough: 0.8 }), [0.9, 0.8, -0.5], false), sph(0.06, mat("#f2f2ee", { rough: 0.8 }), [1.0, 0.76, -0.5], false));
  // privacy curtain on a ceiling track (partly drawn)
  r.add(box([0.04, 0.03, 1.4], mat("#aab3ba", { metal: 0.5 }), [0.62, RH - 0.15, -1.2]));
  for (let i = 0; i < 9; i++) r.add(box([0.025, 1.75, 0.15], mat(i % 2 ? "#8fc6d4" : "#a4d2dd", { rough: 0.95 }), [0.62 + Math.sin(i * 1.6) * 0.03, 1.2, -1.85 + i * 0.15], false));
  // waiting chairs along the right wall + a waiting visitor
  [0.55, 1.0, 1.45].forEach((z, i) => {
    const c = new THREE.Group(); c.position.set(RW / 2 - 0.55, 0, z - 0.2); c.rotation.y = -Math.PI / 2; r.add(c);
    c.add(roundBox([0.4, 0.06, 0.38], 0.02, mat("#2f7f78", { rough: 0.7 }), [0, 0.3, 0]), roundBox([0.4, 0.32, 0.05], 0.02, mat("#2f7f78", { rough: 0.7 }), [0, 0.5, -0.19]));
    c.add(box([0.03, 0.28, 0.03], mat("#9aa3ab", { metal: 0.6 }), [-0.17, 0.14, 0.14]), box([0.03, 0.28, 0.03], mat("#9aa3ab", { metal: 0.6 }), [0.17, 0.14, 0.14]), box([0.03, 0.28, 0.03], mat("#9aa3ab", { metal: 0.6 }), [-0.17, 0.14, -0.14]), box([0.03, 0.28, 0.03], mat("#9aa3ab", { metal: 0.6 }), [0.17, 0.14, -0.14]));
    void i;
  });
  r.add(roundBox([0.42, 0.04, 0.3], 0.015, mat("#c9a77c", { rough: 0.5 }), [RW / 2 - 0.35, 0.34, 0.2]), box([0.03, 0.34, 0.03], mat("#9aa3ab", { metal: 0.6 }), [RW / 2 - 0.35, 0.17, 0.2]));
  paper(r, [RW / 2 - 0.35, 0.36, 0.2], 3, 0.4, 0.14, 0.2, "#e7c7a6");
  plant(r, RW / 2 - 0.4, -1.5, 1.0); plant(r, -RW / 2 + 0.4, -1.5, 0.9, "#6e8aa0", "#4a8a55");
  // paper chart trolley
  const tr = new THREE.Group(); tr.position.set(0.35, 0, -0.55); r.add(tr);
  tr.add(box([0.6, 0.03, 0.4], mat("#c6ced4", { metal: 0.4, rough: 0.4 }), [0, 0.5, 0]), box([0.6, 0.03, 0.4], mat("#c6ced4", { metal: 0.4, rough: 0.4 }), [0, 0.2, 0]), box([0.03, 0.62, 0.03], mat("#8f979e", { metal: 0.6 }), [-0.28, 0.31, -0.17]), box([0.03, 0.62, 0.03], mat("#8f979e", { metal: 0.6 }), [0.28, 0.31, -0.17]), box([0.5, 0.03, 0.03], mat("#8f979e", { metal: 0.6 }), [0, 0.62, -0.17]));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => tr.add(sph(0.03, mat("#222"), [a * 0.25, 0.03, b * 0.16], false)));
  const rnd = mulberry32(5);
  for (let i = 0; i < 6; i++) { const f = box([0.04, 0.2, 0.28], mat(["#d9b95f", "#6fa3c4", "#e0e0d8", "#c96a5a"][i % 4], { rough: 0.8 }), [-0.22 + i * 0.06, 0.62, 0], false); f.rotation.z = (rnd() - 0.5) * 0.1; tr.add(f); }
  paper(tr, [0.1, 0.52, 0], 8, 0.2, 0.24, 0.3);
  // wall-mounted whiteboard of bed assignments (handwritten, paper)
  r.add(box([1.1, 0.68, 0.03], mat("#f6f7f4", { rough: 0.3 }), [-1.85, 1.42, -RD / 2 + 0.09]));
  const wbT = screenPlane(1.0, 0.6, (g, W, H) => {
    g.fillStyle = "#f6f7f4"; g.fillRect(0, 0, W, H); g.fillStyle = "#2a4aa8"; g.font = `700 ${H * 0.12}px "Comic Sans MS", Marker Felt, cursive`; g.textBaseline = "middle"; g.fillText("BEDS - WRITTEN BY HAND", W * 0.05, H * 0.1);
    g.fillStyle = "#222"; g.font = `500 ${H * 0.1}px "Comic Sans MS", Marker Felt, cursive`;
    ["12  Henderson   obs 4h", "14  Ali        meds 2pm", "15  Ruiz       discharge", "16  free"].forEach((s, i) => g.fillText(s, W * 0.06, H * (0.3 + i * 0.17)));
    g.strokeStyle = "#c4402f"; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.04, H * 0.88); g.lineTo(W * 0.5, H * 0.9); g.stroke();
  }, 0.0, 200);
  (wbT.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.12;
  wbT.position.set(-1.85, 1.42, -RD / 2 + 0.108); r.add(wbT);
  // Priya behind the counter + extra visitor
  const priya = makeNPC(26, { top: "scrubs", topColor: "#2f9a8c", accent: "#d8f2ee", hair: "bun", hairColor: "#2a1b17", accessory: ["lanyard"] });
  const visitor = makeNPC(101, { top: "coat", topColor: "#6b7f95", hair: "short", accessory: ["glasses"] });
  const handset = new THREE.Group(); handset.add(roundBox([0.04, 0.03, 0.17], 0.012, mat("#e9eef0", { rough: 0.4 }), [0, 0, 0]), sph(0.026, mat("#e9eef0"), [0, 0, 0.085], false), sph(0.026, mat("#e9eef0"), [0, 0, -0.085], false));
  handset.position.set(0.02, 0.0, 0.0); handset.rotation.set(0.0, 0, 0); priya.handR.add(handset);
  const cb2 = clipboard("#7a5a3c"); cb2.rotation.set(0.0, 0, 0); cb2.position.set(0, 0.03, 0.08); priya.handL.add(cb2);
  cs.push(cast(priya, (t) => ({ pos: [cx - 0.95, 0, -0.25] as V3, yaw: 0.28, armR: { pose: "ear" }, armL: { pose: "hold" }, look: [cx + 0.4, 1.0, 5], lookW: 0.4, talk: talkEnv(t, 1.3), expr: { smile: 0.25, worry: 0.1 }, headTilt: 0.08 + Math.sin(t * 1.3) * 0.02 })));
  cs.push(cast(visitor, (t) => ({ pos: [cx + RW / 2 - 0.55, 0, 0.55 - 0.2] as V3, yaw: -Math.PI / 2 - 0.3, sit: 1, seatH: 0.3, armL: { pose: "hold" }, armR: { pose: "hold" }, look: [cx - 1.0, 0.95, 0.35], lookW: 0.6, expr: { worry: 0.2 }, lean: 0.1 + Math.sin(t * 0.7) * 0.02 })));
  ceilingPendant(r, [1.2, RH - 0.02, 0.9], "#fff4d8");
  return { group: r, anim, cast: cs, cx };
}

/* ------------------------------------------------------------------ AIRPORT operations room */
export function buildAirport(cx: number): Room {
  const anim: Anim[] = []; const cs: Cast[] = [];
  const floor = new THREE.MeshStandardMaterial({ map: tileTex("#5a6a80", "#52627a", "#44546a", 6.5, 4.5), roughness: 0.9 });
  const r = shell(cx, { floor, wall: "#6f86a4", trim: "#d8dee7", base: "#2c3646", lamp: "#e4efff", lampI: 1.3, wainscot: "#4c6180", win: { x0: -1.9, x1: 1.0, y0: 0.7, y1: 2.05 } });
  // apron view
  r.add(gradPlane(6, 1.9, "#8ea8c2", "#c9d6e0", [0, 0.95, -6.0]));
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), mat("#5b6168", { rough: 0.95 })); apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.01, -4.1); apron.receiveShadow = true; r.add(apron);
  r.add(box([6, 0.01, 0.12], mat("#e8c64a", { rough: 0.7 }), [0, 0.0, -3.2], false), box([6, 0.01, 0.08], mat("#e7e9ec", { rough: 0.7 }), [0, 0.0, -5.6], false));
  for (let i = 0; i < 5; i++) r.add(box([0.6, 0.01, 0.1], mat("#e7e9ec", { rough: 0.7 }), [-2.4 + i * 1.2, 0.0, -6.2], false));
  // parked jet silhouette (stylised)
  const jet = new THREE.Group(); jet.position.set(0.3, 0, -4.4); jet.rotation.y = 0.2; r.add(jet);
  const hull = mat("#e9edf1", { rough: 0.45, metal: 0.1 });
  const fus = cyl(0.42, 3.9, hull, [0, 0.95, 0], false); fus.rotation.z = Math.PI / 2; jet.add(fus);
  jet.add(sph([0.42, 0.42, 0.42], hull, [1.95, 0.95, 0], false), sph([0.55, 0.38, 0.42], hull, [-1.95, 1.0, 0], false));
  jet.add(box([0.55, 0.06, 4.2], hull, [0.1, 0.85, 0], false).rotateY(0.0), box([0.8, 0.8, 0.05], mat("#2f5fa8", { rough: 0.5 }), [-1.8, 1.55, 0], false));
  jet.add(box([0.5, 0.05, 1.5], hull, [-1.75, 1.0, 0], false), cyl(0.2, 0.55, mat("#c4cad2", { metal: 0.5, rough: 0.35 }), [0.35, 0.56, 1.1], false).rotateZ(Math.PI / 2), cyl(0.2, 0.55, mat("#c4cad2", { metal: 0.5, rough: 0.35 }), [0.35, 0.56, -1.1], false).rotateZ(Math.PI / 2));
  for (let i = 0; i < 14; i++) jet.add(box([0.1, 0.09, 0.02], mat("#33424f", { rough: 0.3 }), [-1.4 + i * 0.22, 1.08, 0.42], false));
  jet.add(box([3.7, 0.06, 0.012], mat("#2f5fa8"), [0, 0.88, 0.415], false));
  // gate truck, steps, cones, windsock beyond
  r.add(box([0.9, 0.5, 0.4], mat("#e5a63d", { rough: 0.6 }), [-2.6, 0.25, -3.7], false), box([0.4, 0.28, 0.4], mat("#31404f"), [-2.2, 0.55, -3.7], false));
  for (let i = 0; i < 4; i++) r.add(cyl(0.05, 0.12, mat("#ec6a2c"), [-1.0 + i * 0.4, 0.06, -3.1], false));
  r.add(cyl(0.015, 1.1, mat("#c8ccd2"), [2.6, 0.55, -5.0], false), sph([0.2, 0.06, 0.06], mat("#ec6a2c"), [2.8, 1.05, -5.0], false));
  for (let i = 0; i < 6; i++) r.add(sph(0.025, glowMat(i % 2 ? "#ffd27a" : "#9fd0ff", 1.8), [-2.5 + i * 1.0, 0.03, -6.5], false));
  // blinds half-open on the window
  for (let i = 0; i < 6; i++) r.add(box([2.9, 0.03, 0.02], mat("#b9c3cf", { rough: 0.6 }), [-0.45, 2.0 - i * 0.05, -RD / 2 + 0.12], false));
  // back-wall left: wall chart + poster
  sign(r, ["TOWER", "CONTACT SHEET", "118.30  121.90", "TEL 0142-201"], 0.62, 0.5, [-2.28, 1.3, -RD / 2 + 0.1], { bg: "#f2f0e6", color: "#222a36" });
  wallClock(r, [-2.28, 1.95, -RD / 2 + 0.1], 0, 0.14);
  // back-wall right: flight strip rack with paper strips
  const rack = new THREE.Group(); rack.position.set(1.95, 1.35, -RD / 2 + 0.1); r.add(rack);
  rack.add(box([0.75, 1.15, 0.03], mat("#2a3140", { rough: 0.5 }), [0, 0, 0]));
  const stripCols = ["#f4ecd0", "#f2c9c0", "#cfe6f2", "#f6e58d"]; const rr = mulberry32(14);
  for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) { const s = box([0.3, 0.07, 0.01], mat(stripCols[Math.floor(rr() * 4)], { rough: 0.85 }), [-0.19 + c * 0.38, 0.47 - i * 0.1, 0.02], false); s.position.x += (rr() - 0.5) * 0.015; rack.add(s); rack.add(box([0.09, 0.012, 0.012], mat("#33384a"), [s.position.x - 0.08, s.position.y, 0.03], false)); }
  rack.add(box([0.75, 0.04, 0.05], mat("#aab3be", { metal: 0.6 }), [0, -0.6, 0.02]));
  // console desk along the right wall + radar screens
  const dk = new THREE.Group(); dk.position.set(RW / 2 - 0.65, 0, 0.3); dk.rotation.y = -Math.PI / 2; r.add(dk);
  dk.add(roundBox([2.4, 0.05, 0.7], 0.015, mat("#6b7380", { rough: 0.4 }), [0, 0.6, 0]), box([2.3, 0.57, 0.62], mat("#2f3745", { rough: 0.6 }), [0, 0.29, -0.02]));
  const radarTex = paintTexture(256, 256, (g, W, H) => {
    g.fillStyle = "#04120c"; g.fillRect(0, 0, W, H); g.strokeStyle = "#1f8a55"; g.lineWidth = 1.6;
    [30, 60, 90, 118].forEach((rad) => { g.beginPath(); g.arc(W / 2, H / 2, rad, 0, 7); g.stroke(); });
    g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W / 2, H - 4); g.moveTo(4, H / 2); g.lineTo(W - 4, H / 2); g.stroke();
    g.fillStyle = "#6cff9e"; [[150, 90], [90, 160], [176, 168], [70, 70]].forEach(([x, y]) => g.fillRect(x, y, 6, 6));
    g.font = "bold 14px Helvetica"; g.fillText("LH402", 156, 88); g.fillText("AX88", 96, 158); g.fillText("OK3", 182, 166);
  });
  const radar = new THREE.Group();
  radar.add(new THREE.Mesh(new THREE.CircleGeometry(0.205, 40), new THREE.MeshBasicMaterial({ map: radarTex, toneMapped: false })));
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.02), new THREE.MeshBasicMaterial({ color: 0x6cff9e, transparent: true, opacity: 0.7, toneMapped: false })); sweep.position.x = 0.1; const pivot = new THREE.Group(); pivot.add(sweep); pivot.position.z = 0.002; radar.add(pivot);
  anim.push((t) => { pivot.rotation.z = -t * 1.7; });
  const rg = new THREE.Group(); rg.position.set(-0.75, 0.9, -0.12); rg.rotation.x = -0.25;
  rg.add(roundBox([0.5, 0.5, 0.06], 0.02, mat("#1b1e24", { rough: 0.4 })), radar.translateZ(0.034)); dk.add(rg);
  dk.add(cyl(0.015, 0.3, mat("#222"), [-0.75, 0.75, -0.14]));
  monitor(dk, anim, [0.0, 0.625, -0.12], 0.15, 0.5, { title: "AIRSIDE DATA LINK", msg: "LINK DOWN - local only", accent: "#b8461f", rows: ["Gate B4  boarding", "Gate B6  delayed", "Slot  manual"], bg: "#1a1517" });
  monitor(dk, anim, [0.7, 0.625, -0.12], 0.3, 0.42, { title: "WEATHER", msg: "No external feed", accent: "#2a6aa8", spin: false, rows: ["Wind 240 / 8 kt", "Vis 9 km", "QNH 1015"] });
  // radio gear + headset + checklist + mug on desk
  const radio = new THREE.Group(); radio.position.set(-1.0, 0.625, 0.12); dk.add(radio);
  radio.add(roundBox([0.5, 0.14, 0.26], 0.02, mat("#2b2f38", { rough: 0.35 }), [0, 0.07, 0]), box([0.2, 0.05, 0.005], glowMat("#ffb24a", 1.4), [-0.1, 0.1, 0.133], false), cyl(0.028, 0.03, mat("#b8bec8", { metal: 0.6, rough: 0.3 }), [0.1, 0.1, 0.14]).rotateX(Math.PI / 2), cyl(0.028, 0.03, mat("#b8bec8", { metal: 0.6, rough: 0.3 }), [0.18, 0.1, 0.14]).rotateX(Math.PI / 2), cyl(0.007, 0.5, mat("#222"), [0.22, 0.38, -0.08]));
  const ck = clipboard("#2f3745"); ck.scale.setScalar(1.5); ck.position.set(0.55, 0.64, 0.14); ck.rotation.set(-1.5, 0, 0.1); dk.add(ck);
  paper(dk, [0.2, 0.625, 0.17], 14, 0.05, 0.2, 0.28);
  mugAt(dk, [0.95, 0.625, 0.15], "#c8d0da");
  dk.add(cyl(0.05, 0.015, mat("#222"), [-0.3, 0.64, 0.16]), cyl(0.008, 0.2, mat("#222"), [-0.3, 0.73, 0.16]), sph([0.08, 0.04, 0.06], mat("#e8e4d2"), [-0.3, 0.84, 0.12], false));
  // binders shelf on the left wall
  shelfUnit(r, [-RW / 2 + 0.35, 0, -0.2], 1.4, 4, 77, "#58626f");
  r.children[r.children.length - 1].rotation.y = Math.PI / 2;
  plant(r, -RW / 2 + 0.4, 1.0, 0.9, "#7a8ba0"); plant(r, -2.2, -1.6, 0.8, "#7a8ba0", "#4a8a55");
  r.add(box([3.2, 0.012, 2.2], mat("#3d5a80", { rough: 0.95 }), [0.9, 0.007, 0.3], false), box([3.0, 0.014, 2.0], mat("#4a6a94", { rough: 0.95 }), [0.9, 0.009, 0.3], false));
  ceilingPendant(r, [-0.4, RH - 0.02, 0.4], "#cfe3ff");
  // Captain Lee, seated, turned toward camera
  const lee = makeNPC(25, { top: "shirt", topColor: "#eef1f5", accent: "#223a6a", hair: "short", hairColor: "#2b2320", skin: "#d29a6a", accessory: ["headset", "mustache"] });
  const ckl = clipboard("#2f3745"); ckl.position.set(0.0, 0.0, 0.1); lee.handL.add(ckl);
  chair(r, RW / 2 - 1.25, 0.3, Math.PI / 2 + 0.5, "#2f3b52", 0.3);
  cs.push(cast(lee, (t) => ({ pos: [cx + RW / 2 - 1.28, 0, 0.3 - 0.05] as V3, yaw: 0.95, sit: 1, seatH: 0.31, armL: { pose: "hold" }, armR: { pose: "type" }, look: [cx + 0.5, 0.95, 0.2], lookW: 0.5, talk: talkEnv(t, 4.1) * 0.8, lean: 0.12, expr: { smile: 0.1, worry: 0.1 }, headTilt: Math.sin(t * 0.8) * 0.03 })));
  return { group: r, anim, cast: cs, cx };
}

/* ------------------------------------------------------------------ EMERGENCY comms room */
export function buildComms(cx: number): Room {
  const anim: Anim[] = []; const cs: Cast[] = [];
  const floor = new THREE.MeshStandardMaterial({ map: tileTex("#4d4a46", "#46433f", "#3a3835", 5.4, 3.8), roughness: 0.9 });
  const r = shell(cx, { floor, wall: "#586a6d", trim: "#d6d0c2", base: "#33302d", lamp: "#ffe9c4", lampI: 0.9, wainscot: "#3f4e50" });
  // big wall map with pins
  const mapTex = paintTexture(768, 384, (g, W, H) => {
    g.fillStyle = "#9bc0d4"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#cfd9b4";
    [[[40, 90], [200, 40], [330, 80], [400, 190], [330, 300], [180, 340], [60, 280], [20, 180]], [[470, 60], [700, 70], [740, 170], [640, 250], [560, 330], [500, 250], [520, 150]]].forEach((p) => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); });
    g.strokeStyle = "#b9c79a"; g.lineWidth = 3; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(40 + i * 90, 0); g.lineTo(60 + i * 90, H); g.stroke(); }
    g.strokeStyle = "#e9eef2"; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 60 + i * 70); g.lineTo(W, 50 + i * 72); g.stroke(); }
    g.strokeStyle = "#c97a3a"; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 300); g.bezierCurveTo(200, 200, 260, 280, 380, 150); g.stroke();
    g.fillStyle = "#3b6e8c"; g.font = "bold 22px Helvetica"; g.fillText("REGION  NORTH SECTOR", 28, 34); g.fillText("COAST", 520, 360);
  });
  const mp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.8 })); mp.position.set(0.5, 1.4, -RD / 2 + 0.13); r.add(mp);
  r.add(box([2.7, 1.4, 0.04], mat("#2a2d33", { rough: 0.5 }), [0.5, 1.4, -RD / 2 + 0.1]));
  const pins = [[-0.4, 1.2], [-0.1, 1.55], [0.3, 1.0], [0.9, 1.65], [1.4, 1.2], [0.7, 1.35], [1.1, 1.0], [-0.7, 0.95]] as const;
  pins.forEach(([x, y], i) => r.add(sph(0.032, mat(["#d4453a", "#2f5fa8", "#e5a63d", "#2f9a62"][i % 4], { rough: 0.4 }), [x + 0.5 - 0.5 + 0.0, y, -RD / 2 + 0.17], false)));
  const cord = (a: number, b: number) => { const A = pins[a], B = pins[b]; const len = Math.hypot(B[0] - A[0], B[1] - A[1]); const c = cyl(0.004, len, mat("#d4453a"), [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, -RD / 2 + 0.165], false); c.rotation.z = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2; return c; };
  [[0, 1], [1, 3], [2, 5], [5, 4], [6, 4], [0, 7]].forEach(([a, b]) => r.add(cord(a, b)));
  wallClock(r, [-1.9, 1.95, -RD / 2 + 0.1]); wallClock(r, [-1.45, 1.95, -RD / 2 + 0.1], 0, 0.1);
  sign(r, ["CALLSIGN LOG", "CH 16 / 156.8"], 0.55, 0.3, [-1.7, 1.45, -RD / 2 + 0.1], { bg: "#f3efe0", color: "#262b36" });
  noticeBoard(r, [2.05, 1.05, -RD / 2 + 0.1], 0.6, 0.5, 33, 0, ["CALL ORDER", "ON-CALL ROTA", "SHIFT B", "PHONE TREE"]);
  // equipment rack + big radio set on the long desk, left wall
  const dk = new THREE.Group(); dk.position.set(-RW / 2 + 0.62, 0, 0.0); dk.rotation.y = Math.PI / 2; r.add(dk);
  dk.add(roundBox([3.0, 0.05, 0.75], 0.015, mat("#7a5f43", { rough: 0.45 }), [0, 0.6, 0]), box([2.9, 0.57, 0.65], mat("#3b3f48", { rough: 0.6 }), [0, 0.29, -0.02]));
  const radio = new THREE.Group(); radio.position.set(-0.45, 0.625, 0.0); dk.add(radio);
  radio.add(roundBox([1.0, 0.3, 0.42], 0.025, mat("#2e3239", { rough: 0.35, metal: 0.3 }), [0, 0.15, 0]));
  radio.add(box([0.38, 0.1, 0.01], glowMat("#ffae42", 1.7), [-0.22, 0.2, 0.215], false));
  radio.add(textPlane("146.520", 0.36, 0.09, { color: "#2a1604", bg: null, px: 220 }).translateX(-0.22).translateY(0.2).translateZ(0.222));
  [0.12, 0.26, 0.4].forEach((x) => { radio.add(cyl(0.04, 0.04, mat("#c8ced8", { metal: 0.7, rough: 0.28 }), [x, 0.21, 0.23]).rotateX(Math.PI / 2)); radio.add(box([0.006, 0.05, 0.006], mat("#222"), [x, 0.21, 0.255], false)); });
  for (let i = 0; i < 6; i++) radio.add(box([0.14, 0.008, 0.005], mat("#111"), [0.3, 0.06 + i * 0.012, 0.215], false));
  for (let i = 0; i < 8; i++) radio.add(sph(0.011, glowMat(i < 3 ? "#35ff7a" : i < 6 ? "#ffd24a" : "#ff5a3c", 1.5), [-0.4 + i * 0.04, 0.085, 0.22], false));
  dk.add(box([0.5, 0.18, 0.28], mat("#2e3239", { rough: 0.35 }), [0.45, 0.715, -0.12]), box([0.44, 0.03, 0.01], glowMat("#35ff7a", 0.9), [0.45, 0.77, 0.03], false));
  const ant = cyl(0.007, 1.4, mat("#aeb4bc", { metal: 0.7 }), [-0.95, 1.3, -0.25]); dk.add(ant); dk.add(cyl(0.05, 0.03, mat("#222"), [-0.95, 0.64, -0.25]));
  // mic on a stand
  dk.add(cyl(0.05, 0.02, mat("#222"), [0.85, 0.64, 0.16]), cyl(0.008, 0.2, mat("#222"), [0.85, 0.74, 0.16]), sph(0.035, mat("#555a63", { metal: 0.5, rough: 0.3 }), [0.85, 0.85, 0.16], false));
  // phones: three desk phones (telephone lines) + one handset off the hook
  deskPhone(dk, [-1.38, 0.625, 0.1], 0.15, "#2a2d35"); deskPhone(dk, [-1.12, 0.625, 0.1], 0.1, "#b8392f", true); deskPhone(dk, [1.2, 0.625, -0.2], 0.0, "#2a2d35");
  const lg = new THREE.Group(); lg.position.set(1.05, 0.625, 0.22); dk.add(lg);
  lg.add(box([0.3, 0.025, 0.22], mat("#2f5f8f", { rough: 0.7 }), [0, 0.0125, 0]), box([0.28, 0.01, 0.2], mat("#f2eedf", { rough: 0.9 }), [0, 0.03, 0], false));
  for (let i = 0; i < 7; i++) lg.add(box([0.22, 0.003, 0.004], mat("#6a7384"), [0, 0.036, -0.08 + i * 0.026], false));
  paper(dk, [0.35, 0.625, 0.2], 10, 0.3, 0.2, 0.28); mugAt(dk, [1.4, 0.625, 0.2], "#e8e4da");
  // lamp
  dk.add(cyl(0.05, 0.02, mat("#222"), [1.35, 0.64, -0.28]), cyl(0.007, 0.28, mat("#222"), [1.35, 0.78, -0.28]), sph([0.1, 0.06, 0.09], mat("#d8d4c8"), [1.35, 0.95, -0.2], false), sph([0.06, 0.02, 0.06], glowMat("#ffe0a0", 2), [1.35, 0.9, -0.2], false));
  // right desk with a second station: map table w/ binders, phone tree whiteboard
  const rd = desk(r, [1.55, 0, 0.9], [1.5, 0.6, 0.7], "#8a8b90", "#44484f", 0.58);
  rd.add(sph(0.01, mat("#222"), [0, 0.6, 0]));
  [-0.2, 0.2].forEach((x) => bookRow(rd, [x - 0.2, 0.585, 0.05], 6, 90 + x * 10, undefined, 0.2));
  deskPhone(rd, [0.5, 0.585, 0.05], -0.1, "#2a2d35");
  paper(rd, [0.1, 0.585, 0.12], 8, 0.4, 0.21, 0.3);
  r.add(box([0.7, 1.0, 0.03], mat("#f5f5f2", { rough: 0.3 }), [2.0, 0.95, -1.35]).rotateY(0), box([0.04, 1.0, 0.03], mat("#9aa3ab"), [1.6, 0.5, -1.35]));
  // shelving + paper stacks + cables
  shelfUnit(r, [-0.9, 0, -RD / 2 + 0.3], 1.6, 3, 41, "#4f5560");
  shelfUnit(r, [2.0, 0, -RD / 2 + 0.3], 1.0, 2, 43, "#4f5560");
  for (let i = 0; i < 5; i++) r.add(cyl(0.012, 1.0, mat("#1d1f24"), [-1.3 + i * 0.05, 0.5, -RD / 2 + 0.18]).rotateZ(0.02 * i));
  plant(r, 2.3, -1.4, 0.9, "#6e7a8a"); plant(r, -0.2, 1.1, 0.7);
  const bk = box([0.5, 0.012, 0.7], mat("#6a3a3a", { rough: 0.95 }), [0.4, 0.008, 1.1], false); bk.rotation.y = 0.15; r.add(bk);
  ceilingPendant(r, [-1.1, RH - 0.02, 0.0], "#ffe9c4"); ceilingPendant(r, [1.3, RH - 0.02, 0.4], "#ffe9c4");
  // June at the radio set
  const june = makeNPC(29, { top: "shirt", topColor: "#3f6f9a", accent: "#e5a63d", hair: "pony", hairColor: "#1f1511", skin: "#a8714a", accessory: ["headset"] });
  chair(r, -RW / 2 + 1.75, 0.0, -Math.PI / 2 + 0.45, "#6a3a3a", 0.3);
  cs.push(cast(june, (t) => ({ pos: [cx - RW / 2 + 1.7, 0, 0.0] as V3, yaw: -1.1, sit: 1, seatH: 0.31, armL: { pose: "reach", target: [cx - RW / 2 + 0.7, 0.75, 0.4] as V3 }, armR: { pose: "reach", target: [cx - RW / 2 + 0.72 + Math.sin(t * 1.1) * 0.02, 0.9, -0.1] as V3 }, look: [cx - RW / 2 + 0.6, 0.9, 0.0], lookW: 0.45, talk: talkEnv(t, 2.2), lean: 0.08, expr: { smile: 0.15 }, headTilt: Math.sin(t * 0.9) * 0.04 })));
  return { group: r, anim, cast: cs, cx };
}
void sm; void texMat;
