import * as THREE from "three";
import { clamp, mulberry32, smooth } from "../../../../components/core/math";
import { box, cyl, glowMat, mat, paintTexture, roundBox, sph } from "../kit/materials";
import { textPlane } from "../kit/props";
import { hf } from "./net_dc";

/** Seabed + shoreline diorama. Local +X runs from deep water (-X) to the beach (+X); the cable follows x. Water surface is y=0. */
const SHORE = 9.5;
export const seaH = (x: number, z: number) => {
  const s = smooth(clamp((x + 22) / 31));
  const beach = smooth(clamp((x - SHORE + 0.5) / 6));
  const sandWaves = 0.05 * Math.sin(x * 2.4 + z * 0.5) * (1 - beach) + 0.07 * Math.sin(x * 0.7 + z * 0.9) * Math.sin(z * 0.45 + 1.3);
  const bumps = 0.12 * Math.sin(z * 0.35 + x * 0.21) * (1 - beach) * (1 - s * 0.5);
  return -6.2 * (1 - s) - 0.14 * s + beach * 0.62 + sandWaves + bumps;
};
export const seaCableZ = (x: number) => 0.9 * Math.sin(x * 0.19) + 0.35 * Math.sin(x * 0.53 + 1);
const CABLE_START = -26, CABLE_END = 15.2;

function gradientSphere(r: number, stops: [number, string][]) {
  const tex = paintTexture(8, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false, fog: false }));
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

export function buildSea() {
  const group = new THREE.Group();
  const under = new THREE.Group(), above = new THREE.Group();
  group.add(under, above);

  // ----- terrain -----
  const NX = 260, NZ = 90, XW = [-60, 30], ZW = [-34, 34];
  const tg = new THREE.PlaneGeometry(XW[1] - XW[0], ZW[1] - ZW[0], NX, NZ);
  tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  const sandHi = new THREE.Color("#d8c08a"), sandLo = new THREE.Color("#a99a72"), deep = new THREE.Color("#1c5470"), wet = new THREE.Color("#5b5444"), hazeC = new THREE.Color("#12506c");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (XW[0] + XW[1]) / 2, z = pos.getZ(i);
    const h = seaH(x, z);
    pos.setX(i, x); pos.setY(i, h);
    if (h > 0) { c.copy(sandHi); const w = clamp(1 - h / 0.18); c.lerp(wet, w * 0.7); c.multiplyScalar(0.85 + 0.15 * Math.sin(x * 5 + z * 3)); }
    else { const dp = clamp(-h / 5.5); c.copy(sandLo).lerp(deep, Math.pow(dp, 0.7)); c.lerp(hazeC, clamp((Math.abs(z) - 6) / 20) * 0.7 + clamp((-x - 12) / 40) * 0.3); }
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  tg.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  terrain.receiveShadow = true;
  group.add(terrain);

  // ----- cable (armoured, with repeaters), laid on the sand -----
  const pts: THREE.Vector3[] = [];
  for (let x = CABLE_START; x <= CABLE_END; x += 0.5) pts.push(new THREE.Vector3(x, seaH(x, seaCableZ(x)) + 0.05, seaCableZ(x)));
  const curve = new THREE.CatmullRomCurve3(pts);
  const cableM = mat("#59656f", { rough: 0.45, metal: 0.4 });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 520, 0.07, 8), cableM);
  cable.castShadow = true; cable.receiveShadow = true; group.add(cable);
  const glowTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 520, 0.085, 8), new THREE.MeshBasicMaterial({ color: 0x4fc8ff, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending }));
  under.add(glowTube);
  // repeaters (fat canisters) every ~9 units, and cable ties/markers
  for (const x of [-18, -8.5, 0.6]) {
    const p = curve.getPointAt((x - CABLE_START) / (CABLE_END - CABLE_START)); const tg2 = curve.getTangentAt((x - CABLE_START) / (CABLE_END - CABLE_START));
    const rep = new THREE.Group(); rep.add(cyl(0.13, 0.7, mat("#8a95a3", { metal: 0.7, rough: 0.35 }), [0, 0, 0]), sph(0.13, mat("#8a95a3", { metal: 0.7, rough: 0.35 }), [0, 0.35, 0]), sph(0.13, mat("#8a95a3", { metal: 0.7, rough: 0.35 }), [0, -0.35, 0]), cyl(0.145, 0.06, mat("#d98a1f", { rough: 0.5 }), [0, 0.12, 0]));
    rep.position.copy(p).add(new THREE.Vector3(0, 0.1, 0)); rep.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg2); under.add(rep);
  }
  // data pulses travelling along the cable
  const pulseGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false });
  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(pulseGeo, pulseMat); group.add(m); pulses.push(m); }
  // protection half-pipes across the shallows + ducts on the beach
  for (let i = 0; i < 14; i++) {
    const x = 5.2 + i * 0.7; const z = seaCableZ(x); const y = seaH(x, z);
    const t = curve.getTangentAt((x - CABLE_START) / (CABLE_END - CABLE_START));
    const seg = box([0.62, 0.075, 0.2], i % 2 ? mat("#b4472f", { rough: 0.6 }) : mat("#8a3a28", { rough: 0.6 }), [x, y + 0.06, z], true);
    seg.rotation.y = -Math.atan2(t.z, t.x); group.add(seg);
  }
  // marker posts + manholes on the beach
  for (let i = 0; i < 4; i++) { const x = 11.2 + i * 1.1, z = seaCableZ(x) + 0.7; const y = seaH(x, z); group.add(cyl(0.03, 0.4, mat("#f08a24", { rough: 0.5 }), [x, y + 0.2, z]), cyl(0.045, 0.04, mat("#ffffff"), [x, y + 0.42, z])); }
  for (let i = 0; i < 2; i++) { const x = 11.8 + i * 2.2; const z = seaCableZ(x) - 0.55; group.add(cyl(0.2, 0.03, mat("#4b4f55", { metal: 0.5, rough: 0.5 }), [x, seaH(x, z) + 0.015, z]), cyl(0.12, 0.034, mat("#363a40", { metal: 0.5 }), [x, seaH(x, z) + 0.02, z])); }

  // ----- rocks -----
  const rr = mulberry32(12);
  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat("#3a4c55", { rough: 0.95, flat: true }), 90);
  const d = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const x = -34 + rr() * 42, z = (rr() - 0.5) * 34;
    if (Math.abs(z - seaCableZ(x)) < 2.2) { d.scale.setScalar(0.0001); d.position.set(0, -50, 0); }
    else { const s = 0.1 + rr() * rr() * 0.42; d.scale.set(s * (0.8 + rr() * 0.6), s * (0.5 + rr() * 0.4), s * (0.8 + rr() * 0.6)); d.position.set(x, seaH(x, z) + s * 0.25, z); }
    d.rotation.set(rr() * 3, rr() * 3, rr() * 3); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix);
  }
  rocks.castShadow = true; rocks.receiveShadow = true; under.add(rocks);

  // ----- kelp / sea grass (sways) -----
  const NK = 120;
  const kelp = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1, 0.012), mat("#2f8a57", { rough: 0.7, opacity: 1 }), NK);
  const kb: { x: number; z: number; h: number; ph: number; y: number }[] = [];
  const kr = mulberry32(77);
  for (let i = 0; i < NK; i++) { const x = -26 + kr() * 32, z = (kr() - 0.5) * 26; if (Math.abs(z - seaCableZ(x)) < 0.9) { i--; continue; } kb.push({ x, z, h: 0.5 + kr() * 1.6, ph: kr() * 6, y: seaH(x, z) }); }
  kelp.castShadow = false; kelp.receiveShadow = false; kelp.frustumCulled = false; under.add(kelp);
  // coral heads
  const coralM = [mat("#d9627a", { rough: 0.6 }), mat("#e0a03a", { rough: 0.6 }), mat("#7f5fc4", { rough: 0.6 })];
  for (let i = 0; i < 26; i++) { const x = -22 + kr() * 26, z = (kr() - 0.5) * 20; if (Math.abs(z - seaCableZ(x)) < 1.0) continue; const y = seaH(x, z); const cm = coralM[i % 3]; const cg = new THREE.Group(); for (let k = 0; k < 4; k++) cg.add(cyl(0.025 + kr() * 0.02, 0.22 + kr() * 0.25, cm, [(kr() - 0.5) * 0.18, 0.1, (kr() - 0.5) * 0.18], false)); cg.position.set(x, y, z); cg.rotation.y = kr() * 6; under.add(cg); }

  // ----- fish school (deterministic loop) -----
  const NF = 34;
  const fish = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 10, 8), mat("#9fb8c8", { rough: 0.4, metal: 0.3 }), NF);
  fish.castShadow = false; fish.frustumCulled = false; under.add(fish);

  // ----- marine snow -----
  const NS = 500;
  const sp = new Float32Array(NS * 3);
  const sr = mulberry32(9); const sb: number[] = [];
  for (let i = 0; i < NS; i++) sb.push(-20 + sr() * 36, sr() * 5.2 - 5.8, (sr() - 0.5) * 18, sr());
  const snow = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xcfe8f5, size: 0.028, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }));
  snow.geometry.setAttribute("position", new THREE.BufferAttribute(sp, 3)); snow.frustumCulled = false; under.add(snow);

  // ----- water surface + light shafts + underwater backdrop -----
  const caus = paintTexture(256, 256, (g, W, H) => { g.fillStyle = "#2c6f8c"; g.fillRect(0, 0, W, H); const r = mulberry32(3); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(190,240,255,${0.05 + r() * 0.16})`; g.lineWidth = 2 + r() * 5; g.beginPath(); const x = r() * W, y = r() * H; g.arc(x, y, 10 + r() * 36, 0, 7); g.stroke(); } });
  caus.wrapS = caus.wrapT = THREE.RepeatWrapping; caus.repeat.set(10, 7);
  const waterMat = new THREE.MeshStandardMaterial({ map: caus, color: 0xffffff, transparent: true, opacity: 0.78, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide, emissive: 0x0d4a68, emissiveIntensity: 0.55 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(-35 + SHORE * 0 + 12, 0, 0); water.scale.set(1, 1, 1);
  // clip the sea plane at the shore: it simply ends past SHORE (the beach is above it)
  water.position.x = (-60 + SHORE + 0.6) / 2; (water.geometry as THREE.PlaneGeometry).dispose(); water.geometry = new THREE.PlaneGeometry(SHORE + 0.6 + 60, 70);
  group.add(water);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 40), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.45, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(SHORE + 0.2, 0.012, 0); above.add(foam);
  const shaftM = new THREE.MeshBasicMaterial({ color: 0x8fd8f0, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const shafts: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2 + hf(i) * 0.5, 1.2 + hf(i + 5) * 1.1, 7.2, 12, 1, true), shaftM); s.position.set(-16 + i * 3.6, -3.2, -6 + hf(i * 3) * 12); s.rotation.z = 0.16; s.userData.k = i; under.add(s); shafts.push(s); }
  const uwBack = gradientSphere(120, [[0, "#10506c"], [0.45, "#0d3f58"], [1, "#04141f"]]); under.add(uwBack);

  // ----- cable ship (seen from below at x ≈ -13) -----
  const ship = new THREE.Group();
  const hull = mat("#3d5a7a", { rough: 0.5, metal: 0.2, emissive: "#0b1a2a", ei: 1 }), white = mat("#e8edf2", { rough: 0.5 }), orange = mat("#e0701c", { rough: 0.5 });
  ship.add(roundBox([7.2, 0.9, 1.9], 0.25, hull, [0, 0.0, 0]), box([7.0, 0.04, 1.8], mat("#7b8794", { rough: 0.7 }), [0, 0.46, 0]));
  ship.add(roundBox([1.7, 0.7, 1.4], 0.1, white, [-2.3, 0.85, 0]), roundBox([1.2, 0.5, 1.2], 0.08, white, [-2.3, 1.45, 0]), box([1.25, 0.12, 1.25], mat("#233347"), [-2.3, 1.45, 0.0]));
  ship.add(cyl(0.12, 1.6, orange, [-0.4, 1.3, 0.5]), cyl(0.12, 1.6, orange, [-0.4, 1.3, -0.5]), box([0.12, 0.12, 1.2], orange, [-0.4, 2.1, 0]));
  const arm = box([2.4, 0.1, 0.1], orange, [1.6, 1.8, 0]); arm.rotation.z = -0.45; ship.add(arm);
  ship.add(cyl(0.7, 0.6, mat("#2b3138", { rough: 0.7 }), [2.2, 0.75, 0]), cyl(0.75, 0.08, orange, [2.2, 1.05, 0]));
  ship.add(box([7.1, 0.02, 0.02], glowMat("#ffd9a0", 1.2), [0, 0.1, 0.96]));
  const winG = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.12, 0.02), glowMat("#ffe3b0", 1.5), 6);
  for (let i = 0; i < 6; i++) { d.position.set(-2.95 + i * 0.28, 0.9, 0.71); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); winG.setMatrixAt(i, d.matrix); }
  ship.add(winG);
  ship.position.set(-13.5, 0.02, 3.2); ship.rotation.y = 0.18; ship.userData.base = ship.position.y; group.add(ship);
  // cable running from the ship's stern down to the seabed
  const dropCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-10.2, 0.2, 3.4), new THREE.Vector3(-10.5, -1.8, 2.6), new THREE.Vector3(-11.2, -3.8, 1.8), new THREE.Vector3(-12.5, seaH(-12.5, seaCableZ(-12.5)) + 0.06, seaCableZ(-12.5))]);
  under.add(new THREE.Mesh(new THREE.TubeGeometry(dropCurve, 40, 0.05, 6), cableM));

  // ----- beach: landing station -----
  const bx = 17.6, by = seaH(17.6, 0.2);
  const bld = new THREE.Group(); bld.position.set(bx, by, 0.2);
  const conc = mat("#8e959e", { rough: 0.85 }), concD = mat("#6a7079", { rough: 0.85 });
  bld.add(roundBox([3.0, 1.35, 1.9], 0.04, conc, [0, 0.675, 0]), box([3.15, 0.1, 2.05], concD, [0, 1.4, 0]), box([3.15, 0.18, 0.1], concD, [0, 1.52, 1.0]), box([3.15, 0.18, 0.1], concD, [0, 1.52, -1.0]), box([0.1, 0.18, 2.05], concD, [1.57, 1.52, 0]), box([0.1, 0.18, 2.05], concD, [-1.57, 1.52, 0]));
  bld.add(box([0.8, 1.1, 0.06], mat("#27456b", { rough: 0.6 }), [0.7, 0.55, 0.96]), box([0.12, 0.05, 0.04], mat("#c0c8d0", { metal: 0.8 }), [1.0, 0.55, 1.0]));
  for (const wx of [-1.0, -0.2]) { bld.add(box([0.6, 0.48, 0.05], mat("#2a3038", { rough: 0.6 }), [wx, 0.82, 0.96]), box([0.54, 0.42, 0.04], glowMat("#ffd9a0", 1.5), [wx, 0.82, 0.985]), box([0.02, 0.42, 0.045], mat("#2a3038"), [wx, 0.82, 0.99]), box([0.54, 0.02, 0.045], mat("#2a3038"), [wx, 0.82, 0.99])); }
  const sign = textPlane(["SANDY BAY", "CABLE LANDING STATION"], 1.6, 0.38, { bg: "#0f2a4a", color: "#e8f2ff", radius: 0.02, emissive: true, ei: 0.55 }); sign.position.set(-0.1, 1.2, 0.965); bld.add(sign);
  // AC unit, pipes, mast, dish
  bld.add(box([0.7, 0.55, 0.4], mat("#c9ced4", { rough: 0.5 }), [-1.95, 0.28, -0.3]), cyl(0.2, 0.03, mat("#2b2f35"), [-1.95, 0.57, -0.3]));
  bld.add(cyl(0.05, 0.9, mat("#4b5260", { metal: 0.5 }), [1.0, 0.6, -0.98]), cyl(0.05, 1.0, mat("#4b5260", { metal: 0.5 }), [1.4, 0.6, -0.98]));
  const mast = new THREE.Group(); mast.position.set(1.1, 1.45, -0.4);
  for (const [mx, mz] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]] as const) mast.add(cyl(0.012, 2.6, mat("#b7bdc6", { metal: 0.6 }), [mx, 1.3, mz]));
  for (let i = 0; i < 9; i++) mast.add(box([0.17, 0.012, 0.012], mat("#b7bdc6", { metal: 0.6 }), [0, 0.2 + i * 0.28, 0.08], false));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 12, 0, Math.PI * 2, 0, 1.0), mat("#e6eaef", { rough: 0.4, side: THREE.DoubleSide })); dish.position.set(0.0, 1.9, 0.2); dish.rotation.x = Math.PI / 2 - 0.2; dish.rotation.z = 0.3; mast.add(dish);
  const redM = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
  const redLamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), redM); redLamp.position.set(0, 2.62, 0); mast.add(redLamp);
  bld.add(mast); above.add(bld);
  // fence
  const fence = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), mat("#5f6670", { metal: 0.5 }), 20);
  let fi = 0;
  for (let i = 0; i < 9; i++) { d.position.set(bx - 2.2 + i * 0.55, by + 0.35, 2.1); d.scale.setScalar(1); d.rotation.set(0, 0, 0); d.updateMatrix(); fence.setMatrixAt(fi++, d.matrix); }
  for (let i = 0; i < 4; i++) { d.position.set(bx - 2.2, by + 0.35, 2.1 - (i + 1) * 0.7); d.updateMatrix(); fence.setMatrixAt(fi++, d.matrix); }
  fence.count = fi; above.add(fence);
  above.add(box([4.4, 0.03, 0.03], mat("#8a919b", { metal: 0.5 }), [bx + 0.0, by + 0.58, 2.1]), box([4.4, 0.03, 0.03], mat("#8a919b", { metal: 0.5 }), [bx, by + 0.3, 2.1]), box([0.03, 0.03, 2.8], mat("#8a919b", { metal: 0.5 }), [bx - 2.2, by + 0.58, 0.7]));
  // lamp post (practical)
  const lamp = new THREE.Group(); lamp.position.set(bx - 3.2, by, 1.8);
  lamp.add(cyl(0.03, 1.7, mat("#2d3239", { metal: 0.5 }), [0, 0.85, 0]), box([0.34, 0.05, 0.14], mat("#2d3239"), [0.12, 1.72, 0]), box([0.28, 0.025, 0.1], glowMat("#ffe1a8", 2.2), [0.12, 1.68, 0]));
  above.add(lamp);
  // driftwood, bucket, tufts, towels (beach life)
  above.add(cyl(0.05, 1.1, mat("#6b5238", { rough: 0.95 }), [11.4, seaH(11.4, 3.0) + 0.05, 3.0]), cyl(0.04, 0.7, mat("#7a5e42", { rough: 0.95 }), [12.4, seaH(12.4, -2.8) + 0.04, -2.8]));
  (above.children[above.children.length - 2] as THREE.Mesh).rotation.set(1.5, 0, 0.7); (above.children[above.children.length - 1] as THREE.Mesh).rotation.set(1.3, 0, -0.5);
  above.add(cyl(0.09, 0.14, mat("#e0463a", { rough: 0.5 }), [10.7, seaH(10.7, -2.2) + 0.07, -2.2]), cyl(0.07, 0.01, mat("#e0463a"), [10.7, seaH(10.7, -2.2) + 0.145, -2.2]));
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.3, 4), mat("#5d7a3a", { rough: 0.8 }), 60);
  const tr = mulberry32(41);
  for (let i = 0; i < 60; i++) { const x = 13 + tr() * 11, z = (tr() - 0.5) * 8; d.position.set(x, seaH(x, z) + 0.12, z); d.scale.setScalar(0.7 + tr() * 0.9); d.rotation.set((tr() - 0.5) * 0.4, tr() * 3, (tr() - 0.5) * 0.4); d.updateMatrix(); tufts.setMatrixAt(i, d.matrix); }
  tufts.castShadow = false; above.add(tufts);
  const skyB = gradientSphere(140, [[0, "#02040c"], [0.38, "#0a1430"], [0.47, "#2c4676"], [0.5, "#c58f86"], [0.53, "#1c2b4a"], [1, "#0a1020"]]);
  above.add(skyB);
  // stars + moon for the beach sky
  const stp = new Float32Array(900 * 3); const rs = mulberry32(55);
  for (let i = 0; i < 900; i++) { const th = rs() * 6.283, ph = Math.acos(0.04 + rs() * 0.96); const r = 130; stp[i * 3] = r * Math.sin(ph) * Math.cos(th); stp[i * 3 + 1] = r * Math.cos(ph); stp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
  const stars = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
  stars.geometry.setAttribute("position", new THREE.BufferAttribute(stp, 3)); stars.frustumCulled = false; above.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf3f0e4, toneMapped: false })); moon.position.set(-60, 60, -90); above.add(moon);
  const lampLight = new THREE.PointLight(0xffd9a0, 2.6, 8, 1.8); lampLight.position.set(bx - 3.0, by + 1.6, 1.8); above.add(lampLight);
  const shipLight = new THREE.PointLight(0xffd9a0, 2.2, 12, 1.8); shipLight.position.set(-11, 0.9, 3.8); under.add(shipLight);

  return {
    group, under, above, lights: [lampLight, shipLight],
    update(t: number) {
      // data pulses ride the cable (never stop; this is the healthy network)
      pulses.forEach((p, i) => { const u = (t * 0.07 + i / pulses.length) % 1; p.position.copy(curve.getPointAt(u)); p.position.y += 0.02; p.scale.setScalar(0.8 + 0.4 * Math.sin(t * 5 + i)); });
      kb.forEach((k, i) => { const sw = Math.sin(t * 0.9 + k.ph) * 0.25; d.position.set(k.x, k.y + k.h / 2, k.z); d.rotation.set(0, k.ph, sw); d.position.x += Math.sin(sw) * k.h * 0.5; d.scale.set(1, k.h, 1); d.updateMatrix(); kelp.setMatrixAt(i, d.matrix); });
      kelp.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NF; i++) {
        const grp = i % 3, ph = hf(i * 5.1) * 6.28;
        const a = t * (0.16 + grp * 0.03) + ph;
        const cx = -12 + grp * 6, cz = -5 + grp * 4;
        d.position.set(cx + Math.cos(a) * (5 + grp), -2.2 - grp * 0.6 + Math.sin(a * 2.3 + i) * 0.3, cz + Math.sin(a) * (2.4 + grp));
        d.rotation.set(0, -a + Math.PI / 2, 0); d.scale.set(0.34, 0.1, 0.07); d.updateMatrix(); fish.setMatrixAt(i, d.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NS; i++) { const b = i * 4; sp[i * 3] = sb[b] + Math.sin(t * 0.15 + sb[b + 3] * 9) * 0.4; sp[i * 3 + 1] = -5.8 + ((sb[b + 1] + 5.8 + t * 0.05 * (0.4 + sb[b + 3])) % 5.2); sp[i * 3 + 2] = sb[b + 2]; }
      (snow.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      shafts.forEach((s) => { const k = s.userData.k as number; (s.material as THREE.MeshBasicMaterial); s.scale.x = 1 + 0.06 * Math.sin(t * 0.4 + k); });
      shaftM.opacity = 0.05 + 0.02 * Math.sin(t * 0.5);
      caus.offset.set(t * 0.02, t * 0.013);
      ship.position.y = 0.02 + Math.sin(t * 0.6) * 0.05; ship.rotation.z = Math.sin(t * 0.5) * 0.015;
      foam.position.x = SHORE + 0.2 + Math.sin(t * 0.7) * 0.22; (foam.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.16 * Math.sin(t * 0.7 + 1);
      redM.color.setRGB(Math.floor(t) % 2 === 0 ? 3 : 0.15, 0.1, 0.05);
    },
  };
}
export type Sea = ReturnType<typeof buildSea>;
