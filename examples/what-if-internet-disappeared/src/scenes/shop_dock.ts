import * as THREE from "three";
import { mulberry32 } from "../../../../components/core/math";
import { Batch, GEO, box, cyl, glowMat, mat, paintTexture, roundBox, screen, textPlane, type Spin } from "./shop_parts";
import { texMat } from "../kit/materials";
import type { Anim, Built } from "./shop_store";

/** Warehouse / loading dock: x -9..9, z -15.6..-3, ceiling 3.2, bay opening at x -1.7..1.7 on the back wall, truck beyond. */
export function buildDock(group: THREE.Group): Built {
  const spin: Spin[] = [], anims: Anim[] = [];
  const cartons = new Batch(), wraps: THREE.Mesh[] = [];
  const CARTON = ["#c9a56e", "#bf9a62", "#d2b07c", "#b8935c", "#c4a066"];
  const rnd = mulberry32(2024);
  const steel = mat("#aeb5bd", { metal: 0.5, rough: 0.4 }), dark = mat("#2b2f35", { rough: 0.6 });
  const concrete = mat("#8d9096", { rough: 0.9 });

  // ---- floor: poured concrete with joints, yellow lane lines
  const slab = paintTexture(256, 256, (g, W, H) => {
    const r = mulberry32(9);
    g.fillStyle = "#8f9298"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "60,62,68" : "200,202,208"},${0.025 + r() * 0.04})`; g.fillRect(r() * W, r() * H, 2 + r() * 8, 2 + r() * 8); }
    g.strokeStyle = "#6f7278"; g.lineWidth = 3; g.strokeRect(0, 0, W, H);
  });
  slab.wrapS = slab.wrapT = THREE.RepeatWrapping; slab.repeat.set(4, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 12.8), texMat(slab, { rough: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -9.3); floor.receiveShadow = true; group.add(floor);
  const yel = mat("#e8b923", { rough: 0.6 });
  for (const x of [-2.1, 2.1]) group.add(box([0.1, 0.004, 11.5], yel, [x, 0.003, -9.2], false));
  group.add(box([4.3, 0.004, 0.1], yel, [0, 0.003, -13.2], false), box([4.3, 0.004, 0.1], yel, [0, 0.003, -5.0], false));
  for (const [x, z] of [[-6.5, -9], [-6.5, -12], [5.6, -12.8]] as const) { group.add(box([2.4, 0.004, 0.07], yel, [x, 0.003, z - 1.2], false), box([2.4, 0.004, 0.07], yel, [x, 0.003, z + 1.2], false)); }

  // ---- shell: side walls (corrugated), back wall with bay, partition, ceiling, trusses
  const rib = paintTexture(64, 64, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#cfd4d8" : "#e3e6e8"; g.fillRect(i * 8, 0, 8, H); } });
  rib.wrapS = rib.wrapT = THREE.RepeatWrapping; rib.repeat.set(26, 1);
  const wallTex = texMat(rib, { rough: 0.8 });
  const sideWall = (x: number, flip: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 3.2), wallTex); m.rotation.y = flip * Math.PI / 2; m.position.set(x, 1.6, -9.3); m.receiveShadow = true; group.add(m);
  };
  sideWall(-9, 1); sideWall(9, -1);
  const back = mat("#d4d8dc", { rough: 0.85 });
  group.add(box([7.2, 3.2, 0.3], back, [-5.3, 1.6, -15.75], false), box([7.2, 3.2, 0.3], back, [5.3, 1.6, -15.75], false), box([3.4, 1.25, 0.3], back, [0, 2.575, -15.75], false));
  group.add(box([18.4, 0.1, 13.2], mat("#b9bec4", { rough: 0.9 }), [0, 3.25, -9.3], false));
  for (let z = -14.5; z < -3; z += 2.9) { group.add(box([18, 0.14, 0.14], dark, [0, 3.1, z], false)); }
  for (const x of [-6, -3, 0, 3, 6]) group.add(box([0.12, 0.12, 12.4], dark, [x, 3.0, -9.3], false));
  // painted dado + safety stripe, service pipes, wall banners
  const dado = mat("#2f5aa8", { rough: 0.8 });
  for (const sx of [-1, 1]) { group.add(box([0.06, 0.55, 12.6], dado, [sx * 8.94, 0.275, -9.3], false), box([0.07, 0.06, 12.6], yel, [sx * 8.94, 0.58, -9.3], false)); const p = cyl(0.05, 12.4, mat("#c9ced3", { metal: 0.5, rough: 0.4 }), [sx * 8.8, 2.2, -9.3], false); p.rotation.x = Math.PI / 2; group.add(p); const p2 = cyl(0.035, 12.4, mat("#2f7fc4", { metal: 0.4, rough: 0.5 }), [sx * 8.8, 2.05, -9.3], false); p2.rotation.x = Math.PI / 2; group.add(p2); }
  group.add(box([7.2, 0.55, 0.06], dado, [-5.3, 0.275, -15.55], false), box([7.2, 0.55, 0.06], dado, [5.3, 0.275, -15.55], false), box([7.2, 0.06, 0.07], yel, [-5.3, 0.58, -15.55], false), box([7.2, 0.06, 0.07], yel, [5.3, 0.58, -15.55], false));
  group.add(box([18, 0.55, 0.06], dado, [0, 0.275, -3.25], false), box([18, 0.06, 0.07], yel, [0, 0.58, -3.25], false));
  group.add(textPlane(["INBOUND  ·  OUTBOUND  ·  RETURNS"], 3.4, 0.3, { bg: "#202327", color: "#f6f3e6", px: 220, radius: 0.02 }).translateX(-5.3).translateY(2.3).translateZ(-15.55));
  group.add(textPlane(["PICK  FACE  A"], 2.0, 0.3, { bg: "#e8772e", color: "#fff", px: 220, radius: 0.02 }).translateX(5.3).translateY(2.3).translateZ(-15.55));
  // clerestory glow windows
  const win = glowMat("#d8e8ff", 0.6);
  for (const sx of [-1, 1]) for (let z = -14; z < -3.5; z += 2.6) { const w = box([0.03, 0.5, 1.9], win, [sx * 8.97, 2.55, z], false); group.add(w); group.add(box([0.05, 0.54, 0.05], dark, [sx * 8.96, 2.55, z - 0.97], false)); }
  // high-bay lamps (glow, no real light)
  const lampM = glowMat("#fff8ea", 1.0);
  for (const x of [-5, 0, 5]) for (const z of [-5.5, -9.5, -13.2]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.28, 12, 1, true), mat("#cfd3d8", { side: THREE.DoubleSide, metal: 0.4 })); cone.position.set(x, 2.9, z); cone.castShadow = false; group.add(cone);
    group.add(cyl(0.2, 0.01, lampM, [x, 2.76, z], false));
  }

  // ---- bay opening, roll-up door slats, bumpers, sign
  const rail = mat("#e8b923", { rough: 0.5 });
  group.add(box([0.14, 1.95, 0.34], rail, [-1.77, 0.975, -15.6]), box([0.14, 1.95, 0.34], rail, [1.77, 0.975, -15.6]), box([3.68, 0.14, 0.34], rail, [0, 1.97, -15.6], false));
  for (let i = 0; i < 4; i++) group.add(box([3.4, 0.07, 0.12], mat(i % 2 ? "#b9bec4" : "#c9ced3", { metal: 0.3, rough: 0.5 }), [0, 2.17 + i * 0.075, -15.45], false));
  for (const x of [-1.5, 1.5]) group.add(box([0.3, 0.4, 0.18], mat("#1c1e22", { rough: 0.9 }), [x, 0.35, -15.38]));
  group.add(textPlane(["DOCK 2", "OUTBOUND"], 1.2, 0.46, { bg: "#1f4f8a", color: "#fff", emissive: true, ei: 0.5, px: 240, radius: 0.03 }).translateX(0).translateY(2.65).translateZ(-15.58).rotateY(0));
  for (const x of [-2.4, 2.4, -1.2, 1.2]) { group.add(cyl(0.07, 0.4, yel, [x, 0.2, -13.9]), cyl(0.072, 0.06, dark, [x, 0.28, -13.9], false)); }

  // ---- yard + truck + sky
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), mat("#53575f", { rough: 0.95 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, -0.5, -29); yard.receiveShadow = true; group.add(yard);
  group.add(box([4.2, 0.5, 0.9], concrete, [0, -0.25, -16.2], false));
  const skyTex = paintTexture(1024, 256, (g, W, H) => {
    const r = mulberry32(77);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#bdd0e6"); gr.addColorStop(0.7, "#e2eaf2"); gr.addColorStop(1, "#d0d6dc");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) { const w = 50 + r() * 90, h = 30 + r() * 80; g.fillStyle = `hsl(${210 + r() * 14},${8 + r() * 8}%,${70 + r() * 10}%)`; g.fillRect(i * 60 + r() * 20, H - 36 - h, w, h + 36); }
    for (let i = 0; i < 9; i++) { g.fillStyle = "#7d9a86"; g.beginPath(); g.arc(40 + i * 120 + r() * 40, H - 38, 22 + r() * 14, 0, 7); g.fill(); }
    g.fillStyle = "#aab0b6"; g.fillRect(0, H - 36, W, 36);
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 22), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false, color: new THREE.Color(0.8, 0.82, 0.86) })); sky.position.set(0, 7.5, -44); group.add(sky);
  const white = mat("#eef0f2", { rough: 0.5 });
  const T = -15.6; // truck rear face
  group.add(box([0.06, 1.75, 6.6], white, [-1.2, 0.875, T - 3.3]), box([0.06, 1.75, 6.6], white, [1.2, 0.875, T - 3.3]), box([2.46, 0.06, 6.6], white, [0, 1.75, T - 3.3], false));
  group.add(box([2.4, 0.06, 6.6], mat("#7d6a52", { rough: 0.9 }), [0, -0.03, T - 3.3], false), box([2.4, 1.75, 0.06], white, [0, 0.875, T - 6.6], false));
  group.add(box([0.05, 1.7, 1.5], mat("#dfe3e6"), [-1.5, 0.85, T - 0.8]), box([0.05, 1.7, 1.5], mat("#dfe3e6"), [1.5, 0.85, T - 0.8]));
  group.add(box([2.6, 0.12, 0.1], dark, [0, -0.12, T - 0.05], false));
  for (const x of [-1.15, 1.15]) group.add(box([0.1, 0.1, 0.04], glowMat("#ff3b30", 0.7), [x, 0.05, T - 0.02], false));
  for (const z of [-19.2, -20.3]) for (const x of [-1.05, 1.05]) { const w = cyl(0.32, 0.3, mat("#1b1c20", { rough: 0.9 }), [x, -0.18, z]); w.rotation.z = Math.PI / 2; group.add(w); const hub = cyl(0.14, 0.32, steel, [x, -0.18, z], false); hub.rotation.z = Math.PI / 2; group.add(hub); }
  group.add(box([2.2, 0.16, 6.4], dark, [0, -0.22, T - 3.3], false));
  group.add(roundBox([2.3, 1.7, 1.7], 0.1, mat("#2f6fb0", { rough: 0.5 }), [0, 0.35, T - 7.5]), box([2.0, 0.55, 0.03], glowMat("#9fc8e8", 0.3), [0, 0.8, T - 8.36], false));
  // truck cargo: two rows of wrapped pallets, one stack tipped half-unloaded
  for (let row = 0; row < 3; row++) for (const x of [-0.58, 0.58]) {
    const z = T - 1.1 - row * 1.3;
    const layers = 3 + Math.floor(rnd() * 2);
    palletAt(group, cartons, wraps, x, 0.0, z, 0, 2, 2, layers, rnd, CARTON);
  }

  // ---- racking (right wall)
  const blue = mat("#2f5aa8", { rough: 0.5 }), org = mat("#e8772e", { rough: 0.5 });
  for (let i = 0; i <= 4; i++) { const z = -14.4 + i * 2.7; for (const x of [5.8, 7.2]) group.add(box([0.07, 2.9, 0.07], blue, [x, 1.45, z])); }
  for (let i = 0; i < 4; i++) {
    const zc = -14.4 + i * 2.7 + 1.35;
    for (const y of [0.9, 1.7, 2.5]) {
      for (const x of [5.8, 7.2]) group.add(box([0.06, 0.1, 2.7], org, [x, y, zc], false));
      group.add(box([1.4, 0.02, 2.6], mat("#6a5a44", { rough: 0.9 }), [6.5, y + 0.06, zc], false));
    }
    for (const [y, n] of [[0.0, 2], [0.9, 2], [1.7, 2], [2.5, rnd() < 0.5 ? 1 : 2]] as const) {
      for (let k = 0; k < n; k++) if (!(i === 3 && y === 1.7 && k === 1)) palletAt(group, cartons, wraps, 6.5, y + (y === 0 ? 0.0 : 0.07), zc - 0.6 + k * 1.2, 0, 2, 2, y === 2.5 ? 2 : 3, rnd, CARTON, y === 0);
    }
  }
  group.add(textPlane(["RACK  B", "Bays 1–4"], 0.9, 0.35, { bg: "#2f5aa8", color: "#fff", px: 240, radius: 0.02 }).translateX(5.7).translateY(2.0).translateZ(-9.0).rotateY(-Math.PI / 2));

  // ---- floor stacks near the camera + loose cartons
  palletAt(group, cartons, wraps, -5.4, 0, -6.4, 0.1, 2, 2, 4, rnd, CARTON);
  palletAt(group, cartons, wraps, -4.6, 0, -6.6, -0.2, 2, 2, 3, rnd, CARTON);
  palletAt(group, cartons, wraps, -5.2, 0, -9.0, 0.05, 2, 2, 5, rnd, CARTON);
  palletAt(group, cartons, wraps, 4.6, 0, -5.0, 0.3, 2, 2, 3, rnd, CARTON);
  palletAt(group, cartons, wraps, -2.9, 0, -10.4, -0.1, 2, 2, 2, rnd, CARTON);
  palletAt(group, cartons, wraps, -5.4, 0, -11.2, 0, 2, 2, 4, rnd, CARTON);
  palletAt(group, cartons, wraps, -6.6, 0, -11.2, 0, 2, 2, 3, rnd, CARTON);
  palletAt(group, cartons, wraps, 0.9, 0, -11.2, 0.1, 2, 2, 3, rnd, CARTON);
  palletAt(group, cartons, wraps, -1.7, 0, -12.5, 0, 2, 2, 2, rnd, CARTON);
  for (let i = 0; i < 9; i++) cartons.add([-7.2 + (i % 3) * 0.3, 0.1 + Math.floor(i / 3) * 0.2, -4.6 + (i % 2) * 0.05], [0.28, 0.2, 0.26], CARTON[i % 5], [0, rnd() * 0.2, 0]);
  // pigeonholes for parcels on the partition, roll cage, hand truck
  const pg = mat("#4d5d70", { rough: 0.6 });
  group.add(box([2.6, 1.15, 0.04], mat("#3a4656"), [-1.0, 0.6, -3.22], false), box([2.6, 0.04, 0.46], pg, [-1.0, 1.19, -3.45], false), box([2.6, 0.04, 0.46], pg, [-1.0, 0.02, -3.45], false));
  for (let i = 0; i <= 5; i++) group.add(box([0.04, 1.15, 0.46], pg, [-2.3 + i * 0.52, 0.6, -3.45], false));
  for (let i = 1; i < 3; i++) group.add(box([2.6, 0.04, 0.46], pg, [-1.0, i * 0.38, -3.45], false));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) if ((r * 5 + c) % 4 !== 3) cartons.add([-2.04 + c * 0.52, 0.2 + r * 0.38, -3.45], [0.4 + (c % 2) * 0.03, 0.22 + (r % 2) * 0.04, 0.34], CARTON[(r + c) % 5]);
  const cage = new THREE.Group();
  const wire = mat("#9aa3ad", { metal: 0.6, rough: 0.35 });
  for (const [x, z] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) cage.add(box([0.03, 1.2, 0.03], wire, [x, 0.7, z], false));
  for (const y of [0.12, 0.5, 0.9, 1.3]) cage.add(box([0.84, 0.02, 0.02], wire, [0, y, 0.35], false), box([0.84, 0.02, 0.02], wire, [0, y, -0.35], false), box([0.02, 0.02, 0.7], wire, [0.4, y, 0], false), box([0.02, 0.02, 0.7], wire, [-0.4, y, 0], false));
  cage.add(box([0.8, 0.04, 0.7], wire, [0, 0.12, 0], false), box([0.3, 0.3, 0.28], mat("#c9a56e"), [-0.15, 0.3, 0.05]), box([0.3, 0.26, 0.28], mat("#d2b07c"), [0.18, 0.28, -0.08]), box([0.34, 0.3, 0.3], mat("#bf9a62"), [0, 0.58, 0.0]));
  for (const [x, z] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) cage.add(cyl(0.05, 0.04, dark, [x, 0.05, z], false));
  cage.position.set(5.0, 0, -4.2); cage.rotation.y = 0.3; group.add(cage);
  const ht = new THREE.Group();
  ht.add(box([0.03, 0.9, 0.03], mat("#c0392b"), [-0.12, 0.45, 0], false), box([0.03, 0.9, 0.03], mat("#c0392b"), [0.12, 0.45, 0], false), box([0.3, 0.02, 0.2], mat("#c0392b"), [0, 0.02, 0.1], false), box([0.28, 0.03, 0.03], mat("#c0392b"), [0, 0.88, 0], false));
  ht.rotation.x = -0.25; ht.position.set(0.8, 0.05, -3.45); group.add(ht);
  group.add(cartons.build(GEO.box, mat("#ffffff", { rough: 0.85 }), true));
  wraps.forEach((w) => group.add(w));

  // ---- forklift
  const fl = forklift(); fl.position.set(3.0, 0, -8.8); fl.rotation.y = Math.PI * 0.97; group.add(fl);
  // hand pallet jack
  const pj = new THREE.Group();
  pj.add(box([0.12, 0.025, 0.6], mat("#c0392b"), [-0.1, 0.05, 0.3], false), box([0.12, 0.025, 0.6], mat("#c0392b"), [0.1, 0.05, 0.3], false), box([0.34, 0.12, 0.08], mat("#c0392b"), [0, 0.1, 0], false), cyl(0.012, 0.5, steel, [0, 0.3, -0.2], false));
  pj.children[pj.children.length - 1].rotation.x = -0.6; pj.position.set(-0.4, 0, -12.0); pj.rotation.y = 0.5; group.add(pj);

  // ---- partition wall furniture: door, whiteboard, noticeboard, desk + monitor, lockers
  group.add(box([1.1, 1.6, 0.06], mat("#8a8f96", { rough: 0.5 }), [-7.0, 0.8, -3.22], false), box([0.4, 0.4, 0.02], glowMat("#d8ecff", 0.35), [-7.0, 1.2, -3.24], false));
  group.add(textPlane(["TO STORE"], 0.6, 0.14, { bg: "#1f4f8a", color: "#fff", px: 260 }).translateX(-7.0).translateY(1.75).translateZ(-3.25).rotateY(Math.PI));
  const wb = whiteboard(); wb.position.set(3.0, 0.95, -3.225); wb.rotation.y = Math.PI; group.add(wb);
  group.add(box([2.5, 0.04, 0.12], steel, [3.0, 0.42, -3.24], false));
  for (const [x, c] of [[2.4, "#2f7fc4"], [2.55, "#c9302c"], [2.7, "#1d1d1d"]] as const) { const pen = cyl(0.012, 0.1, mat(c), [x, 0.46, -3.26], false); pen.rotation.z = Math.PI / 2; group.add(pen); }
  // notice board
  const nb = textPlane(["SAFETY FIRST", "Hi-vis on the dock", "Forklift lane: 5 mph"], 1.3, 0.8, { bg: "#e9dfc2", color: "#2b2b2b", px: 220, radius: 0.02 }); nb.position.set(-1.2, 1.35, -3.225); nb.rotation.y = Math.PI; group.add(nb, box([1.4, 0.9, 0.04], mat("#7a5632"), [-1.2, 1.35, -3.17], false));
  // clock on the partition
  const clock = textPlane(["10 : 42"], 0.5, 0.2, { bg: "#202327", color: "#ffb02e", emissive: true, ei: 0.5, px: 260, radius: 0.02 }); clock.position.set(-3.6, 2.2, -3.225); clock.rotation.y = Math.PI; group.add(clock);
  group.add(box([18, 0.12, 0.1], dark, [0, 2.55, -3.25], false), box([18, 0.1, 0.1], mat("#c9ced3", { metal: 0.4 }), [0, 2.3, -3.25], false));
  group.add(textPlane(["DISPATCH"], 1.5, 0.34, { bg: "#1f4f8a", color: "#fff", emissive: true, ei: 0.45, px: 220, radius: 0.03 }).translateX(2.9).translateY(2.1).translateZ(-3.22).rotateY(Math.PI));
  group.add(textPlane(["RECEIVING"], 1.5, 0.34, { bg: "#1e8a4c", color: "#fff", emissive: true, ei: 0.45, px: 220, radius: 0.03 }).translateX(-1.0).translateY(2.1).translateZ(-3.22).rotateY(Math.PI));
  // desk + dead inventory screen
  group.add(box([1.7, 0.05, 0.75], mat("#9b7b57", { rough: 0.6 }), [-3.8, 0.53, -3.65]), box([0.06, 0.52, 0.7], mat("#444a52"), [-4.6, 0.26, -3.65]), box([0.06, 0.52, 0.7], mat("#444a52"), [-3.0, 0.26, -3.65]));
  group.add(roundBox([0.5, 0.34, 0.04], 0.015, dark, [-3.9, 0.82, -3.6]), box([0.1, 0.18, 0.08], dark, [-3.9, 0.64, -3.6]));
  const sc = screen(0.46, 0.3, ["", "SYNCING INVENTORY", "no connection"], { bg: "#0f1722", color: "#9fd0ff", spinner: spin, px: 640 }); sc.position.set(-3.9, 0.82, -3.62); sc.rotation.y = Math.PI; group.add(sc);
  group.add(box([0.38, 0.02, 0.13], dark, [-3.9, 0.565, -3.87], false), box([0.07, 0.02, 0.1], dark, [-3.5, 0.565, -3.87], false));
  group.add(cyl(0.035, 0.05, mat("#d94a3a"), [-3.3, 0.585, -3.75], false), box([0.22, 0.01, 0.3], mat("#f4f1ea"), [-4.3, 0.56, -3.75], false), box([0.2, 0.012, 0.28], mat("#f2e9c7"), [-4.25, 0.57, -3.77], false));
  group.add(cyl(0.01, 0.2, steel, [-4.5, 0.66, -3.95], false), box([0.1, 0.03, 0.08], steel, [-4.5, 0.78, -3.9], false));
  // chair
  group.add(cyl(0.18, 0.04, mat("#2b3a55"), [-3.8, 0.3, -4.25]), cyl(0.02, 0.28, steel, [-3.8, 0.15, -4.25], false), box([0.34, 0.34, 0.04], mat("#2b3a55"), [-3.8, 0.5, -4.43]));
  // lockers (left wall)
  for (let i = 0; i < 6; i++) group.add(box([0.5, 1.4, 0.42], mat(i % 2 ? "#5d7184" : "#6f8396", { metal: 0.3, rough: 0.5 }), [-8.7, 0.7, -5.2 - i * 0.52]), box([0.01, 0.2, 0.18], mat("#222"), [-8.44, 1.1, -5.2 - i * 0.52], false));
  group.add(textPlane(["STAFF LOCKERS"], 1.3, 0.2, { bg: "#202327", color: "#ffd479", px: 240, radius: 0.015 }).translateX(-8.42).translateY(1.55).translateZ(-6.4).rotateY(Math.PI / 2));
  // work bench with parcel scales, wall of tools
  group.add(box([0.8, 0.05, 2.0], mat("#7c8794", { metal: 0.3 }), [-8.5, 0.5, -9.0]), box([0.06, 0.5, 1.9], dark, [-8.2, 0.25, -9.0], false), box([0.06, 0.5, 1.9], dark, [-8.8, 0.25, -9.0], false));
  group.add(box([0.35, 0.05, 0.35], steel, [-8.5, 0.55, -8.6], false), box([0.1, 0.08, 0.1], dark, [-8.5, 0.6, -8.3], false), cyl(0.12, 0.22, mat("#c0392b"), [-8.5, 0.66, -9.5], false));
  for (let i = 0; i < 5; i++) group.add(box([0.3, 0.2, 0.25], mat(CARTON[i % 5], { rough: 0.9 }), [-8.4, 0.62, -9.9 + i * 0.01 - 0.2 * (i % 2)], false));
  // scanner charging dock + fire extinguisher + exit sign + cones
  group.add(box([0.4, 0.06, 0.2], dark, [-5.4, 0.9, -3.2], false), box([0.1, 0.12, 0.05], dark, [-5.5, 0.97, -3.2], false), box([0.1, 0.12, 0.05], dark, [-5.3, 0.97, -3.2], false));
  group.add(cyl(0.07, 0.3, mat("#c9302c", { rough: 0.4 }), [-8.8, 0.15, -4.2]), cyl(0.012, 0.04, dark, [-8.8, 0.32, -4.2], false));
  group.add(textPlane(["EXIT  ➜"], 0.6, 0.2, { bg: "#1e8a4c", color: "#fff", emissive: true, ei: 0.7, px: 260, radius: 0.02 }).translateX(-8.0).translateY(2.1).translateZ(-3.225).rotateY(Math.PI));
  for (const [x, z] of [[2.0, -4.6], [-2.0, -4.6], [3.4, -12.4], [-3.0, -13.2]] as const) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 10), mat("#f0742a", { rough: 0.6 })); c.position.set(x, 0.14, z); c.castShadow = true; group.add(c); group.add(cyl(0.065, 0.03, mat("#f4f1ea"), [x, 0.13, z], false)); }
  return { spin, anims };
}

/** wrapped pallet at (x,y,z): wooden base, nx*nz cartons per layer, `layers` high */
function palletAt(group: THREE.Group, cartons: Batch, wraps: THREE.Mesh[], x: number, y: number, z: number, ry: number, nx: number, nz: number, layers: number, rnd: () => number, cols: string[], floorStack = true) {
  const wood = mat("#b58a55", { rough: 0.9 });
  const c = Math.cos(ry), s = Math.sin(ry);
  const W = (lx: number, lz: number): [number, number] => [x + c * lx + s * lz, z - s * lx + c * lz];
  const base = box([0.56, 0.02, 0.56], wood, [x, y + 0.09, z], false); base.rotation.y = ry; group.add(base);
  for (const lx of [-0.24, 0, 0.24]) { const [px, pz] = W(lx, 0); const r = box([0.07, 0.07, 0.56], wood, [px, y + 0.045, pz], false); r.rotation.y = ry; group.add(r); }
  const cw = 0.26, ch = 0.2;
  for (let l = 0; l < layers; l++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const [px, pz] = W((i - (nx - 1) / 2) * 0.27, (k - (nz - 1) / 2) * 0.27);
    cartons.add([px, y + 0.1 + ch / 2 + l * ch, pz], [cw, ch - 0.005, cw], cols[Math.floor(rnd() * cols.length)], [0, ry, 0]);
  }
  if (floorStack) {
    const h = layers * ch + 0.02;
    const w = new THREE.Mesh(GEO.box, mat("#f4f8ff", { opacity: 0.16, rough: 0.2 }));
    w.scale.set(0.6, h, 0.6); w.position.set(x, y + 0.1 + h / 2, z); w.rotation.y = ry; w.castShadow = false; wraps.push(w);
  }
}

function forklift() {
  const g = new THREE.Group();
  const org = mat("#e8772e", { rough: 0.45 }), dk = mat("#2b2f35", { rough: 0.6 }), blk = mat("#17181b", { rough: 0.9 }), st = mat("#9aa3ad", { metal: 0.6, rough: 0.35 });
  g.add(roundBox([0.62, 0.26, 0.86], 0.04, org, [0, 0.3, 0]), roundBox([0.62, 0.34, 0.3], 0.05, mat("#c9601f", { rough: 0.5 }), [0, 0.34, -0.5]));
  g.add(box([0.5, 0.05, 0.4], dk, [0, 0.5, -0.05]), box([0.46, 0.2, 0.05], dk, [0, 0.62, -0.25]));
  const wheel = (x: number, z: number, r: number) => { const w = cyl(r, 0.14, blk, [x, r, z]); w.rotation.z = Math.PI / 2; g.add(w); const h = cyl(r * 0.5, 0.15, st, [x, r, z], false); h.rotation.z = Math.PI / 2; g.add(h); };
  wheel(0.36, 0.28, 0.17); wheel(-0.36, 0.28, 0.17); wheel(0.34, -0.38, 0.13); wheel(-0.34, -0.38, 0.13);
  for (const [x, z] of [[0.26, 0.2], [-0.26, 0.2], [0.26, -0.3], [-0.26, -0.3]]) g.add(box([0.03, 0.9, 0.03], dk, [x, 0.95, z], false));
  g.add(box([0.6, 0.03, 0.56], dk, [0, 1.4, -0.05], false));
  g.add(cyl(0.05, 0.05, mat("#e8b923"), [0, 1.45, -0.05], false), cyl(0.01, 0.2, dk, [0.0, 0.7, 0.08], false));
  for (const x of [-0.17, 0.17]) g.add(box([0.05, 1.5, 0.06], st, [x, 0.75, 0.5]));
  g.add(box([0.5, 0.1, 0.05], dk, [0, 0.65, 0.54], false));
  for (const x of [-0.16, 0.16]) g.add(box([0.07, 0.03, 0.78], st, [x, 0.52, 0.92]));
  // raised pallet with cartons on the forks
  g.add(box([0.52, 0.025, 0.52], mat("#b58a55", { rough: 0.9 }), [0, 0.585, 0.95], false));
  for (let i = 0; i < 4; i++) g.add(box([0.25, 0.2, 0.25], mat(["#c9a56e", "#bf9a62", "#d2b07c", "#b8935c"][i]), [((i % 2) - 0.5) * 0.26, 0.7, 0.95 + (Math.floor(i / 2) - 0.5) * 0.26]));
  g.add(box([0.5, 0.2, 0.25], mat("#c9a56e"), [0, 0.9, 0.95]));
  return g;
}

function whiteboard() {
  const g = new THREE.Group();
  const W = 2.4, H = 1.1;
  const tex = paintTexture(1200, 550, (c, w, h) => {
    c.fillStyle = "#f7f8f6"; c.fillRect(0, 0, w, h);
    const r = mulberry32(12);
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(150,155,160,${0.03 + r() * 0.04})`; c.fillRect(r() * w, r() * h, 20 + r() * 80, 2); }
    c.textBaseline = "middle"; c.lineCap = "round";
    const hand = '"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive';
    const ln = (txt: string, x: number, y: number, col: string, sz = 46, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.font = `700 ${sz}px ${hand}`; c.fillText(txt, 0, 0); c.restore(); };
    ln("ROUTES  –  TODAY", 60, 60, "#1e50a8", 62, -0.01);
    c.strokeStyle = "#1e50a8"; c.lineWidth = 6; c.beginPath(); c.moveTo(60, 100); c.bezierCurveTo(300, 108, 500, 96, 700, 104); c.stroke();
    ln("VAN 1   Northside   14 drops", 60, 170, "#1d1d1d", 46, 0.004);
    ln("VAN 2   Harbour     11 drops", 60, 250, "#1d1d1d", 46, -0.004);
    ln("TRUCK 3 → Store 4   (loading)", 60, 330, "#1d1d1d", 46, 0.003);
    ln("VAN 4   Old Town     9 drops", 60, 410, "#1d1d1d", 46, -0.003);
    c.strokeStyle = "#1e8a4c"; c.lineWidth = 7;
    for (const y of [170, 250]) { c.beginPath(); c.moveTo(880, y - 6); c.lineTo(905, y + 18); c.lineTo(960, y - 28); c.stroke(); }
    ln("NO SYSTEM –", 800, 330, "#c9302c", 44, -0.05); ln("write it down!", 800, 385, "#c9302c", 44, -0.05);
    c.strokeStyle = "#c9302c"; c.lineWidth = 5; c.strokeRect(780, 296, 380, 130);
    ln("check pallet count ✓", 60, 490, "#1e50a8", 36, 0.004);
  });
  g.add(box([W + 0.1, H + 0.1, 0.04], mat("#c4c9ce", { metal: 0.5, rough: 0.35 }), [0, 0, -0.03], false));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, envMapIntensity: 0.2 })); p.receiveShadow = true; g.add(p);
  return g;
}
