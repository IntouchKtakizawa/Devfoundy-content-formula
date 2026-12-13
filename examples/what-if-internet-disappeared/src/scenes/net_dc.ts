import * as THREE from "three";
import { clamp, mulberry32, smooth } from "../../../../components/core/math";
import { Actor, makeNPC } from "../kit/character";
import { box, cyl, glowMat, mat, paintTexture, roundBox, texMat } from "../kit/materials";
import { textPlane } from "../kit/props";

/** deterministic hash -> [0,1) */
export const hf = (n: number) => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

/** global time the external uplink dies ("Without that connection") */
export const UPLINK_CUT = 130.7;

const RACK_H = 1.5, RW = 0.42, RD = 0.62, UNITS = 20, UNIT_H = 0.072;
type RackSpec = { x: number; z: number; f: 1 | -1 };

function rackFrontTex(variant: number) {
  return paintTexture(256, 920, (g, W, H) => {
    const r = mulberry32(40 + variant * 7);
    g.fillStyle = "#10151c"; g.fillRect(0, 0, W, H);
    const uh = H / UNITS;
    for (let k = 0; k < UNITS; k++) {
      const y = H - (k + 1) * uh;
      const kind = Math.floor(r() * 4);
      g.fillStyle = ["#2a323d", "#222a34", "#303946", "#1d242d"][kind]; g.fillRect(5, y + 3, W - 10, uh - 6);
      g.strokeStyle = "#07090c"; g.lineWidth = 2; g.strokeRect(5, y + 3, W - 10, uh - 6);
      if (kind <= 1) { g.fillStyle = "#0a0d11"; for (let i = 0; i < 18; i++) g.fillRect(14 + i * 6.2, y + 11, 3, uh - 22); }
      else if (kind === 2) { for (let i = 0; i < 6; i++) { g.fillStyle = "#0d1015"; g.fillRect(14 + i * 25, y + 10, 21, uh - 20); g.fillStyle = "#3b4757"; g.fillRect(16 + i * 25, y + 12, 17, 3); } }
      else { g.fillStyle = "#14181f"; g.fillRect(12, y + 9, 110, uh - 18); g.fillStyle = "#48607e"; g.fillRect(16, y + 14, 40 + r() * 50, 3); g.fillStyle = "#6b7d96"; g.fillRect(16, y + 24, 20 + r() * 40, 2); }
      g.fillStyle = "#0b0e12"; g.fillRect(178, y + 8, 70, uh - 16);
    }
  });
}

/** blinking LED field on an InstancedMesh, deterministic in t */
function ledField(pos: [number, number, number][], size: number, seed: number) {
  const n = pos.length;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  const d = new THREE.Object3D();
  pos.forEach((p, i) => { d.position.set(...p); d.scale.setScalar(size); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); mesh.setColorAt(i, new THREE.Color(0, 0, 0)); });
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  const col = new THREE.Color();
  const pal = [[0.25, 2.0, 0.55], [0.25, 2.0, 0.55], [0.25, 2.0, 0.55], [0.3, 1.0, 2.4], [0.3, 1.0, 2.4], [2.4, 1.3, 0.2]];
  return {
    mesh,
    update(t: number) {
      for (let i = 0; i < n; i++) {
        const k = i + seed * 977;
        const rate = 0.5 + hf(k * 1.7) * 4.5;
        const slot = Math.floor(t * rate + hf(k) * 10);
        const p = 0.4 + hf(k * 0.31) * 0.55;
        const on = hf(slot * 7.1 + k * 3.3) < p;
        const c = pal[Math.floor(hf(k * 2.3) * pal.length)];
        const m = on ? 1 : 0.04;
        mesh.setColorAt(i, col.setRGB(c[0] * m, c[1] * m, c[2] * m));
      }
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}

/** a set of server racks (InstancedMesh body + textured fronts + blinking LEDs) */
function rackSet(list: RackSpec[], seed: number) {
  const group = new THREE.Group();
  const d = new THREE.Object3D();
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat("#232a33", { rough: 0.45, metal: 0.5 }), list.length);
  list.forEach((r, i) => { d.position.set(r.x, RACK_H / 2, r.z); d.scale.set(RD, RACK_H, RW); d.rotation.set(0, 0, 0); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix); });
  bodies.castShadow = true; bodies.receiveShadow = true;
  group.add(bodies);
  const plane = new THREE.PlaneGeometry(1, 1);
  for (let v = 0; v < 3; v++) {
    const sub = list.filter((_, i) => i % 3 === v);
    const m = new THREE.InstancedMesh(plane, new THREE.MeshStandardMaterial({ map: rackFrontTex(v), roughness: 0.5, metalness: 0.3, envMap: null }), sub.length);
    sub.forEach((r, i) => { d.position.set(r.x + r.f * (RD / 2 + 0.002), 0.75, r.z); d.rotation.set(0, r.f * Math.PI / 2, 0); d.scale.set(RW - 0.02, 1.44, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.receiveShadow = true;
    group.add(m);
  }
  // top caps + feet trims
  const leds: [number, number, number][] = [];
  list.forEach((r) => { for (let k = 0; k < UNITS; k++) for (let j = 0; j < 3; j++) leds.push([r.x + r.f * (RD / 2 + 0.006), 0.03 + (k + 0.5) * UNIT_H, r.z - r.f * (0.1 + j * 0.03)]); });
  const lf = ledField(leds, 0.012, seed);
  // LED boxes are cubes but the front is along x, so flatten via the instance matrices is not needed at this size
  group.add(lf.mesh);
  return { group, update: lf.update };
}

const gridTex = (bg: string, line: string, cells: number) => paintTexture(512, 512, (g, W, H) => {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = line; g.lineWidth = 3;
  const s = W / cells;
  for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, H); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
  const r = mulberry32(5);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 3, 3); }
});

function networkMapTex() {
  return paintTexture(768, 384, (g, W, H) => {
    g.fillStyle = "#06101c"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#0d2a44"; g.fillRect(0, 0, W, 34);
    g.fillStyle = "#9fd4ff"; g.font = "700 20px Helvetica, Arial"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("EXCHANGE FABRIC  -  PEERING MAP", 16, 18);
    const r = mulberry32(88);
    const nodes: [number, number][] = [];
    for (let i = 0; i < 26; i++) nodes.push([40 + r() * (W - 80), 60 + r() * (H - 90)]);
    g.lineWidth = 1.5;
    nodes.forEach((a, i) => { const b = nodes[(i * 7 + 3) % nodes.length], c = nodes[(i * 5 + 11) % nodes.length]; g.strokeStyle = "rgba(90,200,255,0.55)"; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = "rgba(90,200,255,0.3)"; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); });
    nodes.forEach((a, i) => { g.fillStyle = i % 5 === 0 ? "#ffcf6a" : "#6fe0a8"; g.beginPath(); g.arc(a[0], a[1], i % 5 === 0 ? 7 : 5, 0, 7); g.fill(); });
  });
}

/** Data centre hall + exchange (meet-me) room. Local origin = start of the centre cold aisle; aisles run toward -Z. */
export function buildDataCenter() {
  const group = new THREE.Group();
  const lights: THREE.PointLight[] = [];
  const dark = mat("#2b333f", { rough: 0.8 }), wallM = mat("#46505e", { rough: 0.9 }), trimM = mat("#1b2028", { rough: 0.7 });

  // ----- floor (raised tiles) -----
  const ft = gridTex("#848d99", "#3b424c", 2); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(30, 34);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(15, 17), texMat(ft, { rough: 0.32 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -5.2); floor.receiveShadow = true; group.add(floor);
  // perforated cold-aisle tiles (cool air glow)
  const perf = paintTexture(128, 512, (g, W, H) => { g.fillStyle = "#0a1624"; g.fillRect(0, 0, W, H); for (let y = 6; y < H; y += 12) for (let x = 6; x < W; x += 12) { g.fillStyle = "rgba(90,170,255,0.8)"; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } g.strokeStyle = "#1c3a5c"; g.lineWidth = 3; g.strokeRect(0, 0, W, H); });
  perf.wrapS = perf.wrapT = THREE.RepeatWrapping; perf.repeat.set(1, 7);
  const aisleXs = [-4, 0, 4];
  for (const c of aisleXs) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 7.9), texMat(perf, { emissive: true, ei: 0.55 }));
    m.rotation.x = -Math.PI / 2; m.position.set(c, 0.004, -4.1); group.add(m);
    for (const s of [-1, 1]) { group.add(box([0.045, 0.004, 7.9], mat("#f2c230", { rough: 0.6 }), [c + s * 0.5, 0.004, -4.1], false)); }
  }

  // ----- racks -----
  const list: RackSpec[] = [];
  for (const c of aisleXs) for (let i = 0; i < 16; i++) { const z = -0.5 - i * 0.44; list.push({ x: c - 0.96, z, f: 1 }, { x: c + 0.96, z, f: -1 }); }
  const racks = rackSet(list, 1);
  group.add(racks.group);

  // ----- walls, ceiling, trims -----
  const H = 2.35;
  const wall = (w: number, h: number, p: [number, number, number], m = wallM) => { const b = box([w, h, 0.12], m, p, false); b.receiveShadow = true; return b; };
  group.add(wall(15, H, [0, H / 2, 4]));
  const sideW = (x: number, ctr: number, len: number) => { const b = box([0.12, H, len], wallM, [x, H / 2, ctr], false); b.receiveShadow = true; return b; };
  group.add(sideW(-7.5, -5.2, 17), sideW(7.5, -5.2, 17));
  // end wall with a door opening (x in [-0.8,0.8], h 1.75)
  group.add(wall(6.7, H, [-4.15, H / 2, -8.3]), wall(6.7, H, [4.15, H / 2, -8.3]), wall(1.6, H - 1.75, [0, 1.75 + (H - 1.75) / 2, -8.3]));
  group.add(box([0.1, 1.75, 0.2], trimM, [-0.85, 0.875, -8.3], false), box([0.1, 1.75, 0.2], trimM, [0.85, 0.875, -8.3], false), box([1.8, 0.1, 0.2], trimM, [0, 1.78, -8.3], false));
  // exchange room shell
  group.add(sideW(-5, -11.2, 5.8), sideW(5, -11.2, 5.8), wall(10, H, [0, H / 2, -14.1], mat("#394252", { rough: 0.9 })));
  const ceilT = gridTex("#20252d", "#14181e", 4); ceilT.wrapS = ceilT.wrapT = THREE.RepeatWrapping; ceilT.repeat.set(9, 10);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(15, 18), texMat(ceilT, { rough: 0.9 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -5.5); group.add(ceil);
  // skirting, wall stripe
  for (const x of [-7.43, 7.43]) { group.add(box([0.05, 0.12, 17], trimM, [x, 0.06, -5.2], false)); group.add(box([0.03, 0.14, 17], mat("#2f7bd6", { rough: 0.6 }), [x * 0.9995, 1.1, -5.2], false)); }
  group.add(box([15, 0.12, 0.05], trimM, [0, 0.06, 3.93], false), box([15, 0.14, 0.03], mat("#2f7bd6", { rough: 0.6 }), [0, 1.1, 3.93], false));

  // ----- ceiling light strips -----
  const stripM = glowMat("#bcd8ff", 1.5);
  const strips = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), stripM, 24);
  const dm = new THREE.Object3D(); let si = 0;
  for (const c of aisleXs) for (let k = 0; k < 6; k++) { dm.position.set(c, H - 0.025, 1.9 - k * 1.7); dm.scale.set(0.16, 0.03, 1.1); dm.updateMatrix(); strips.setMatrixAt(si++, dm.matrix); }
  for (let k = 0; k < 4; k++) { dm.position.set(-2 + k * 1.33, H - 0.025, -11.2); dm.scale.set(0.16, 0.03, 1.4); dm.updateMatrix(); strips.setMatrixAt(si++, dm.matrix); }
  for (let k = 0; k < 2; k++) { dm.position.set(-1 + k * 2, H - 0.025, -13); dm.scale.set(0.16, 0.03, 0.9); dm.updateMatrix(); strips.setMatrixAt(si++, dm.matrix); }
  strips.count = si; group.add(strips);

  // ----- overhead cable trays with cable bundles + hanger rods -----
  const cableCols = ["#f08a24", "#2f8fe0", "#f2c230", "#222222", "#35c08a", "#c7d0dc"];
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 6), mat("#9aa3ae", { metal: 0.6 }), 60);
  let ri = 0;
  for (const c of aisleXs) for (const s of [-1, 1]) {
    const x = c + s * 0.96;
    group.add(box([0.46, 0.03, 7.5], mat("#6f7886", { metal: 0.5, rough: 0.45 }), [x, 1.88, -3.9], false));
    group.add(box([0.02, 0.07, 7.5], mat("#6f7886", { metal: 0.5 }), [x - 0.22, 1.9, -3.9], false), box([0.02, 0.07, 7.5], mat("#6f7886", { metal: 0.5 }), [x + 0.22, 1.9, -3.9], false));
    for (let k = 0; k < 5; k++) { const cb = cyl(0.017, 7.4, mat(cableCols[(k + (s > 0 ? 2 : 0) + Math.abs(c)) % cableCols.length], { rough: 0.5 }), [x - 0.14 + k * 0.07, 1.915, -3.9], false); cb.rotation.x = Math.PI / 2; group.add(cb); }
    for (let k = 0; k < 4; k++) { dm.position.set(x, 2.1, -0.7 - k * 2.0); dm.scale.setScalar(1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); rods.setMatrixAt(ri++, dm.matrix); }
  }
  rods.count = ri; group.add(rods);
  // cross trough toward the exchange room (yellow fibre duct)
  group.add(box([0.3, 0.12, 3.2], mat("#e8b923", { rough: 0.5 }), [0, 2.05, -9.7], false));
  group.add(box([6.5, 0.12, 0.3], mat("#e8b923", { rough: 0.5 }), [-3.2, 2.05, -7.9], false));

  // ----- signage -----
  const aisleSign = (c: number, label: string) => {
    for (const side of [0, 1]) { const s = textPlane(label, 0.62, 0.17, { bg: "#0b2a52", color: "#cfe6ff", radius: 0.02, emissive: true, ei: 0.8 }); s.position.set(c, 2.08, 1.4 + (side ? -0.04 : 0.02)); if (side) s.rotation.y = Math.PI; group.add(s); }
    group.add(cyl(0.006, 0.28, mat("#aab", { metal: 0.6 }), [c - 0.26, 2.2, 1.38], false), cyl(0.006, 0.28, mat("#aab", { metal: 0.6 }), [c + 0.26, 2.2, 1.38], false));
  };
  aisleSign(-4, "COLD AISLE A"); aisleSign(0, "COLD AISLE B"); aisleSign(4, "COLD AISLE C");
  const meet = textPlane("MEET-ME ROOM", 1.4, 0.2, { bg: "#0b2a52", color: "#e6f2ff", radius: 0.02, emissive: true, ei: 0.9 });
  meet.position.set(0, 2.06, -8.22); group.add(meet);
  const exit = textPlane("EXIT", 0.34, 0.12, { bg: "#0d8a4c", color: "#eafff3", radius: 0.015, emissive: true, ei: 1.1 });
  exit.position.set(-1.35, 1.9, -8.22); group.add(exit);
  const warn = textPlane(["AUTHORISED", "PERSONNEL ONLY"], 0.4, 0.26, { bg: "#c5382c", color: "#fff", radius: 0.02 });
  warn.position.set(3.3, 1.35, -8.22); group.add(warn);
  const rowTag = (x: number, z: number, f: number, n: string) => { const s = textPlane(n, 0.12, 0.05, { bg: "#dfe6ee", color: "#1b2430", radius: 0.006 }); s.position.set(x + f * (RD / 2 + 0.004), 1.44, z); s.rotation.y = f * Math.PI / 2; group.add(s); };
  for (const c of aisleXs) for (let i = 0; i < 16; i += 3) { rowTag(c - 0.96, -0.5 - i * 0.44, 1, `A${(Math.abs(c) + i).toString().padStart(2, "0")}`); rowTag(c + 0.96, -0.5 - i * 0.44, -1, `B${(Math.abs(c) + i).toString().padStart(2, "0")}`); }

  // ----- uplink panel (the external link; dies on cue) -----
  const board = roundBox([1.1, 0.8, 0.06], 0.02, mat("#1d2733", { rough: 0.5 }), [1.65, 1.15, -8.2]);
  group.add(board);
  const uTitle = textPlane(["UPLINK", "TO THE WORLD"], 0.9, 0.34, { bg: null, color: "#9fd0ff", emissive: true, ei: 0.8 }); uTitle.position.set(1.65, 1.3, -8.168); group.add(uTitle);
  const lampGeo = new THREE.SphereGeometry(0.035, 14, 10);
  const lampMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 3; i++) { const lm = new THREE.MeshBasicMaterial({ color: 0x1aff7a, toneMapped: false }); lampMats.push(lm); const m = new THREE.Mesh(lampGeo, lm); m.position.set(1.35 + i * 0.3, 0.98, -8.15); group.add(m); }
  for (let k = 0; k < 6; k++) group.add(cyl(0.012, 1.2, mat(cableCols[k], { rough: 0.5 }), [1.48 + k * 0.035, 1.95, -8.2], false));
  const pulseGeo = new THREE.SphereGeometry(0.018, 8, 6);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, toneMapped: false, transparent: true });
  const pulses: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(pulseGeo, pulseMat); group.add(p); pulses.push(p); }

  // ----- props: extinguisher, cart with laptop, spare rack, cameras, clock -----
  const ext = new THREE.Group();
  ext.add(cyl(0.05, 0.28, mat("#c02e22", { rough: 0.4 }), [0, 0.14, 0]), cyl(0.02, 0.06, mat("#222"), [0, 0.31, 0]), box([0.1, 0.02, 0.02], mat("#222"), [0.03, 0.33, 0]));
  ext.position.set(-7.3, 0.55, 0.6); ext.scale.setScalar(1.3); group.add(ext, box([0.05, 0.5, 0.24], trimM, [-7.43, 0.55, 0.6], false));
  const cart = new THREE.Group();
  cart.add(box([0.5, 0.03, 0.34], mat("#54606e", { metal: 0.5, rough: 0.4 }), [0, 0.34, 0]), box([0.5, 0.03, 0.34], mat("#54606e", { metal: 0.5, rough: 0.4 }), [0, 0.1, 0]));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cart.add(cyl(0.012, 0.34, mat("#8a94a1", { metal: 0.6 }), [sx * 0.23, 0.22, sz * 0.15], false)); cart.add(cyl(0.03, 0.025, mat("#111"), [sx * 0.23, 0.03, sz * 0.15], false)); }
  cart.add(roundBox([0.3, 0.015, 0.22], 0.006, mat("#9aa4b1", { metal: 0.7, rough: 0.35 }), [0, 0.365, 0.02]));
  const lapScr = box([0.3, 0.2, 0.012], mat("#14181f"), [0, 0.47, -0.08]); lapScr.rotation.x = -0.18; cart.add(lapScr);
  const lapFace = textPlane(["diagnostics", "all racks nominal"], 0.27, 0.17, { bg: "#07281c", color: "#7dffbf", emissive: true, ei: 0.9, radius: 0.004 }); lapFace.position.set(0, 0.47, -0.072); lapFace.rotation.x = -0.18; lapFace.rotation.y = Math.PI; cart.add(lapFace);
  cart.add(box([0.14, 0.08, 0.1], mat("#d8731a"), [0.12, 0.395, 0.05]), cyl(0.03, 0.05, mat("#cfd6de"), [-0.14, 0.12, 0.05]));
  cart.position.set(-0.45, 0, -2.2); cart.rotation.y = 0.5; group.add(cart);
  for (const [x, z] of [[-6.0, 1.4], [6.0, 1.4], [-2, -8.0], [2, -8.0]] as const) { const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("#101216", { rough: 0.2 })); dome.position.set(x, H - 0.02, z); dome.rotation.x = Math.PI; group.add(dome); }
  // exchange-room fixtures
  const exRacks = rackSet([{ x: -4.5, z: -9.4, f: 1 }, { x: -4.5, z: -9.84, f: 1 }, { x: -4.5, z: -10.28, f: 1 }, { x: -4.5, z: -10.72, f: 1 }, { x: 4.5, z: -9.4, f: -1 }, { x: 4.5, z: -9.84, f: -1 }, { x: 4.5, z: -10.28, f: -1 }, { x: 4.5, z: -10.72, f: -1 }], 2);
  group.add(exRacks.group);
  // patch wall
  const pw = new THREE.Group(); pw.position.set(0, 0, -14.02);
  const ports: [number, number, number][] = [];
  for (let p = 0; p < 3; p++) {
    pw.add(box([1.5, 1.05, 0.05], mat("#262d38", { rough: 0.5, metal: 0.4 }), [-1.7 + p * 1.7, 1.0, 0]));
    for (let r = 0; r < 6; r++) for (let c = 0; c < 18; c++) { const x = -1.7 + p * 1.7 - 0.68 + c * 0.08, y = 1.0 - 0.4 + r * 0.16; pw.add(box([0.05, 0.05, 0.02], mat("#0b0e12"), [x, y, 0.03], false)); ports.push([x, y + 0.03, 0.062]); }
  }
  const rp = mulberry32(31);
  for (let k = 0; k < 44; k++) {
    const a = ports[Math.floor(rp() * ports.length)], b = ports[Math.floor(rp() * ports.length)];
    if (Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05) continue;
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.18 - rp() * 0.25, 0.2 + rp() * 0.1);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), mid, new THREE.Vector3(...b));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0115, 5), mat(["#f2c230", "#27c4d6", "#f08a24", "#2f6fe0", "#e8e8ea", "#38c06c"][k % 6], { rough: 0.45 }));
    tube.castShadow = false; pw.add(tube);
  }
  group.add(pw);
  const portLeds = ledField(ports.map((p) => [p[0], p[1] + 0.045, p[2] + 0.01] as [number, number, number]).map((p) => [p[0], p[1], p[2] - 14.02 + 0.0] as [number, number, number]), 0.009, 3);
  group.add(portLeds.mesh);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), texMat(networkMapTex(), { emissive: true, ei: 0.9 }));
  screen.position.set(0, 1.55, -14.03 + 0.0); screen.position.y = 1.7; screen.position.z = -14.0; group.add(screen);
  group.add(box([2.5, 1.3, 0.04], trimM, [0, 1.7, -14.04], false));
  // desk + chair in exchange room
  group.add(box([1.5, 0.05, 0.6], mat("#5a4a3a", { rough: 0.6 }), [0, 0.5, -12.6]), box([0.05, 0.5, 0.5], dark, [-0.7, 0.25, -12.6]), box([0.05, 0.5, 0.5], dark, [0.7, 0.25, -12.6]), box([0.5, 0.01, 0.3], mat("#14181f"), [0, 0.53, -12.7]));
  const scr2 = textPlane("ROUTER CONSOLE", 0.46, 0.24, { bg: "#06141f", color: "#5fd0ff", emissive: true, ei: 0.9, radius: 0.005 }); scr2.position.set(0, 0.7, -12.85); group.add(scr2, box([0.5, 0.28, 0.02], trimM, [0, 0.7, -12.87], false));
  group.add(box([0.02, 0.2, 0.02], dark, [0, 0.6, -12.85]));
  // floor cable trunk linking aisles to the exchange
  group.add(box([0.5, 0.05, 0.9], mat("#d9a521"), [-0.9, 0.025, -8.9]), box([0.5, 0.05, 0.9], mat("#d9a521"), [0.9, 0.025, -8.9]));

  // ----- lights (practical, no shadows) -----
  const l1 = new THREE.PointLight(0x79aaff, 2.6, 9, 1.8); l1.position.set(0, 1.9, -1.2); lights.push(l1);
  const l2 = new THREE.PointLight(0x79aaff, 2.2, 9, 1.8); l2.position.set(0, 1.9, -5.6); lights.push(l2);
  const l3 = new THREE.PointLight(0x9cc0ff, 2.0, 8, 1.8); l3.position.set(0, 1.9, -11.2); lights.push(l3);
  group.add(l1, l2, l3);

  // ----- technician (scale reference) -----
  const tech = makeNPC(131, { hair: "short", top: "vest", topColor: "#2c3a4e", accent: "#ffd23a", bottom: "trousers", bottomColor: "#262a33", accessory: ["hardhat", "lanyard"], capColor: "#f2c230" });
  group.add(tech.root);
  const tablet = new THREE.Group();
  tablet.add(roundBox([0.12, 0.17, 0.012], 0.006, mat("#15171c", { rough: 0.35 })));
  const tabScr = textPlane(["status", "nominal"], 0.105, 0.15, { bg: "#07281c", color: "#7dffbf", emissive: true, ei: 0.9, radius: 0.004 }); tabScr.position.z = 0.0065; tablet.add(tabScr);
  tablet.position.set(0, 0, 0.0); tech.handR.add(tablet); tablet.rotation.set(-0.5, 0, 0);

  // ----- dust motes in the aisle light -----
  const nm = 160;
  const mp = new Float32Array(nm * 3);
  const mseed = mulberry32(17);
  const mbase: number[] = [];
  for (let i = 0; i < nm; i++) mbase.push((mseed() - 0.5) * 1.2, mseed() * 1.9, -mseed() * 8, mseed(), mseed());
  const motes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xaecaff, size: 0.012, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.geometry.setAttribute("position", new THREE.BufferAttribute(mp, 3)); motes.frustumCulled = false; group.add(motes);

  const exLed = exRacks.update;
  return {
    group, lights, tech, racks,
    update(t: number) {
      racks.update(t); exLed(t); portLeds.update(t);
      // uplink: green until the cut, then dark amber/red and the traffic pulses stop
      const dead = smooth(clamp((t - UPLINK_CUT) / 0.5));
      const flicker = t > UPLINK_CUT ? (hf(Math.floor(t * 3)) > 0.55 ? 1 : 0.35) : 1;
      lampMats.forEach((lm, i) => { if (dead < 0.5) lm.color.setRGB(0.1, 1.6, 0.5); else lm.color.setRGB(i === 0 ? 2.2 * flicker : 0.25, i === 0 ? 0.2 * flicker : 0.03, 0.02); });
      pulses.forEach((p, i) => { const u = (t * (0.5 + i * 0.07) + i * 0.17) % 1; p.position.set(1.48 + i * 0.035, 0.7 + u * 1.45, -8.2); p.visible = t < UPLINK_CUT; });
      const pos = mp;
      for (let i = 0; i < nm; i++) { const b = i * 5; pos[i * 3] = mbase[b] + Math.sin(t * 0.3 + mbase[b + 3] * 6) * 0.08; pos[i * 3 + 1] = (mbase[b + 1] + t * 0.03 * (0.5 + mbase[b + 4])) % 1.9 + 0.05; pos[i * 3 + 2] = mbase[b + 2]; }
      (motes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
    /** technician: checks a tablet at a rack in the cold aisle */
    poseTech(t: number) {
      tech.update(t, { pos: [-0.3, 0, -7.0], yaw: -Math.PI / 2 + 0.3, dist: 0, speed: 0, armL: { pose: "hips" }, armR: { pose: "hold" }, look: [-0.96, 1.05, -7.1], expr: { smile: 0.2 }, headTilt: 0.05 });
    },
  };
}
export type DataCenter = ReturnType<typeof buildDataCenter>;
export type { Actor };
