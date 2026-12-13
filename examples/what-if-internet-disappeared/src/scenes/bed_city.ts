import * as THREE from "three";
import { clamp, mulberry32 } from "../../../../components/core/math";
import { box, cyl, mat, paintTexture, roundBox } from "../kit/materials";

/**
 * Skyline seen from Alex's bedroom window (shared by s1 day and s9 night). The room's back wall is z=-2.1; the window looks
 * down -Z. Street level is GY, the bedroom is a second-floor flat. Everything here is static except the night cars,
 * which are a pure function of t.
 */
export const GY = -3.4;

export type CityMode = "day" | "night";

const FACADE_DAY = ["#ecd9b8", "#e0c6a6", "#d4bda4", "#f0e2c8", "#c3d0da", "#e2b99c", "#e6dcc6", "#cfc5b0", "#dde2dd", "#f3cfa8"];
const FACADE_NIGHT = ["#1c2238", "#222a42", "#181d30", "#262e48", "#1e2840", "#20233a"];

export function makeCity(mode: CityMode, seed = 11) {
  const night = mode === "night";
  const g = new THREE.Group();
  const rnd = mulberry32(seed);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];

  // ---------- sky dome (gradient, stars, moon) ----------
  const skyTex = paintTexture(8, 512, (c, W, H) => {
    const gr = c.createLinearGradient(0, H, 0, 0); // bottom of texture = horizon (sphere uv v=0 is the south pole, so paint full sphere)
    if (night) {
      gr.addColorStop(0, "#050914"); gr.addColorStop(0.42, "#0a1330"); gr.addColorStop(0.5, "#27437a"); gr.addColorStop(0.56, "#142550"); gr.addColorStop(0.75, "#080f26"); gr.addColorStop(1, "#04070f");
    } else {
      gr.addColorStop(0, "#9a8f84"); gr.addColorStop(0.42, "#d8c6ab"); gr.addColorStop(0.5, "#ffdcae"); gr.addColorStop(0.56, "#cfe0ee"); gr.addColorStop(0.78, "#8bb6e0"); gr.addColorStop(1, "#5d95d2");
    }
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;
  g.add(sky);
  if (night) {
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = rnd() * Math.PI * 2, el = 0.08 + Math.pow(rnd(), 0.8) * 1.4; // above the skyline
      const r = 300;
      pos[i * 3] = Math.cos(az) * Math.cos(el) * r; pos[i * 3 + 1] = Math.sin(el) * r; pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * r;
      const b = 0.45 + rnd() * 0.55, warm = rnd();
      col[i * 3] = b * (0.85 + warm * 0.15); col[i * 3 + 1] = b * 0.92; col[i * 3 + 2] = b;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    sg.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false, transparent: true, opacity: 0.95 }));
    stars.renderOrder = -9;
    g.add(stars);
    // moon + halo
    const moonTex = paintTexture(256, 256, (c, W) => {
      const h = c.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2);
      h.addColorStop(0, "rgba(190,215,255,0.55)"); h.addColorStop(0.3, "rgba(140,175,235,0.18)"); h.addColorStop(1, "rgba(120,160,230,0)");
      c.fillStyle = h; c.fillRect(0, 0, W, W);
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    halo.position.set(-40, 110, -200); g.add(halo);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe9ff).multiplyScalar(1.5), fog: false }));
    moon.position.set(-40, 110, -199.5); g.add(moon);
    // craters
    for (const [x, y, r] of [[-1.5, 1.2, 0.9], [1.6, -0.8, 0.7], [0.4, 2.2, 0.5], [-2.2, -1.7, 0.6]] as const) {
      const c2 = new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color: 0xa8b8d8, fog: false }));
      c2.position.set(-40 + x, 110 + y, -199.3); g.add(c2);
    }
  }

  // ---------- ground, street ----------
  const ground = box([420, 0.2, 420], mat(night ? "#0c101c" : "#8e9096", { rough: 1, env: 0 }), [0, GY - 0.1, -120], false);
  ground.receiveShadow = false;
  g.add(ground);
  const road = box([420, 0.04, 1.5], mat(night ? "#0a0d16" : "#4b4e57", { rough: 0.95, env: 0.05 }), [0, GY + 0.02, -5.6], false);
  g.add(road);
  for (const z of [-4.5, -6.7]) g.add(box([420, 0.06, 0.55], mat(night ? "#2a3045" : "#c9c5bb", { rough: 0.9, env: 0 }), [0, GY + 0.03, z], false));
  // lane dashes (instanced)
  {
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.01, 0.045), new THREE.MeshBasicMaterial({ color: night ? 0x7d8aa8 : 0xe9e4d2 }), 80);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 80; i++) { m4.makeTranslation(-40 + i * 1.0, GY + 0.045, -5.6); dash.setMatrixAt(i, m4); }
    g.add(dash);
  }

  // ---------- building windows are collected and instanced once ----------
  const winM: THREE.Matrix4[] = [], winC: THREE.Color[] = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  const addWin = (x: number, y: number, z: number, w: number, h: number, c: THREE.Color) => {
    m4.compose(p3.set(x, y, z), q, s3.set(w, h, 1)); winM.push(m4.clone()); winC.push(c);
  };
  const litCols = ["#ffd58a", "#ffe6b3", "#ffc56e", "#cfe4ff", "#fff1d0", "#ffb86b"].map((c) => new THREE.Color(c));
  const dayCols = ["#a9c3d8", "#9bb8cf", "#b7cfe0", "#8fadc6", "#c8dbe8"].map((c) => new THREE.Color(c));
  const darkCols = ["#0b1020", "#0d1326", "#0a0e1c"].map((c) => new THREE.Color(c));

  const building = (x: number, z: number, w: number, d: number, h: number, litP: number, pal: readonly string[]) => {
    const body = box([w, h, d], mat(pick(pal), { rough: 0.9, env: 0.05 }), [x, GY + h / 2, z], false);
    body.receiveShadow = false;
    g.add(body);
    // cornice + roof slab
    g.add(box([w + 0.08, 0.05, d + 0.08], mat(night ? "#2d3652" : "#e8dcc8", { rough: 0.85, env: 0.05 }), [x, GY + h + 0.025, z], false));
    // window grid on the +Z face
    const cw = 0.42, rh = 0.5;
    const cols = Math.max(1, Math.floor((w - 0.2) / cw)), rows = Math.max(1, Math.floor((h - 0.6) / rh));
    const x0 = x - (cols * cw) / 2 + cw / 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wy = GY + 0.55 + r * rh + 0.18, wx = x0 + c * cw;
      const col = night ? (rnd() < litP ? pick(litCols) : pick(darkCols)) : pick(dayCols).clone().multiplyScalar(0.92 + rnd() * 0.16);
      addWin(wx, wy, z + d / 2 + 0.012, 0.24, 0.3, col);
    }
    // ground-floor shopfront strip on low buildings
    if (h < 5.5 && z > -10) g.add(box([w - 0.1, 0.34, 0.03], mat(night ? "#2a2540" : pick(["#7a4f3a", "#3f6b5e", "#8a6b3a", "#5a4a6b"]), { rough: 0.7 }), [x, GY + 0.2, z + d / 2 + 0.016], false));
    // roof clutter
    if (rnd() < 0.7) g.add(box([0.22 + rnd() * 0.2, 0.14, 0.2], mat(night ? "#273049" : "#9a9890", { rough: 0.8 }), [x + (rnd() - 0.5) * (w - 0.5), GY + h + 0.12, z + (rnd() - 0.5) * (d - 0.4)], false));
    if (rnd() < 0.3) g.add(cyl(0.11, 0.3, mat(night ? "#30394f" : "#8a6a50", { rough: 0.8 }), [x + (rnd() - 0.5) * (w - 0.6), GY + h + 0.2, z - d * 0.15], false));
    if (h > 9 && rnd() < 0.8) {
      g.add(cyl(0.015, 1.1, mat("#6a7080", { rough: 0.6 }), [x, GY + h + 0.6, z], false));
      if (night) g.add(box([0.05, 0.05, 0.05], new THREE.MeshBasicMaterial({ color: 0xff3d2e }), [x, GY + h + 1.17, z], false));
    }
  };
  const row = (zc: number, x0: number, x1: number, wMin: number, wMax: number, hMin: number, hMax: number, d: number, litP: number, gap = 0.06, zJit = 0.4) => {
    let x = x0;
    while (x < x1) {
      const w = wMin + rnd() * (wMax - wMin), h = hMin + Math.pow(rnd(), 1.3) * (hMax - hMin);
      building(x + w / 2, zc + (rnd() - 0.5) * zJit, w, d, h, litP, night ? FACADE_NIGHT : FACADE_DAY);
      x += w + gap;
    }
  };
  row(-8.6, -34, 34, 1.5, 2.6, 2.6, 4.6, 1.6, 0.4);
  const k = night ? 1 : 0.6; // the daytime view keeps the skyline lower so the sky shows
  row(-14, -48, 48, 1.8, 3.0, 4.5 * k + 0.5, 9.5 * k, 2.2, 0.5, 0.15, 1.2);
  row(-26, -70, 70, 2.4, 4.2, 8 * k, 20 * k, 3, 0.55, 0.3, 4);
  row(-48, -110, 110, 3.2, 5.5, 14 * k, 34 * k, 4, 0.6, 0.4, 8);
  row(-80, -150, 150, 4, 7, 18 * k, 46 * k, 5, 0.6, 0.6, 12);

  const wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide }), winM.length);
  winM.forEach((m, i) => { wins.setMatrixAt(i, m); wins.setColorAt(i, winC[i]); });
  wins.instanceMatrix.needsUpdate = true; if (wins.instanceColor) wins.instanceColor.needsUpdate = true;
  wins.frustumCulled = false;
  g.add(wins);

  // ---------- street furniture ----------
  const lampPostM = mat("#2c3040", { rough: 0.6, metal: 0.3 });
  const lampHeadM = new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0xffd9a0).multiplyScalar(1.6) : 0xcfd3d8 });
  for (let i = -16; i <= 16; i++) {
    const x = i * 2.6 + (i % 2) * 0.4;
    g.add(cyl(0.025, 0.95, lampPostM, [x, GY + 0.5, -4.3], false));
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), lampHeadM); hd.position.set(x, GY + 1.0, -4.3); g.add(hd);
  }
  // trees on the near pavement (instanced canopies)
  const trunkM = mat("#4a3426", { rough: 1 }), leafM = mat(night ? "#17302a" : "#6a9a52", { rough: 0.95, env: 0.05 });
  for (let i = -12; i <= 12; i++) {
    const x = i * 3.1 + rnd() * 1.2;
    g.add(cyl(0.035, 0.5, trunkM, [x, GY + 0.28, -4.95], false));
    const sp = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), leafM); sp.scale.set(0.34 + rnd() * 0.1, 0.3 + rnd() * 0.08, 0.34 + rnd() * 0.1); sp.position.set(x, GY + 0.66, -4.95); g.add(sp);
  }
  // parked cars (static) in the lay-by
  const carCols = ["#b4452c", "#2f5a8a", "#e0b84a", "#d8d4cc", "#3e6f5a", "#5b5f6e"];
  for (let i = 0; i < 18; i++) {
    const x = -26 + i * 3.1 + rnd() * 1.4;
    if (Math.abs(x) < 0.9) continue;
    const c = roundBox([0.62, 0.17, 0.3], 0.06, mat(pick(carCols), { rough: 0.45, metal: 0.2 }), [x, GY + 0.12, -6.55], false);
    g.add(c, roundBox([0.34, 0.12, 0.27], 0.05, mat(night ? "#10141f" : "#9cb2c4", { rough: 0.3, metal: 0.2 }), [x - 0.02, GY + 0.25, -6.55], false));
  }
  // night traffic: instanced cars with head/tail lights, deterministic in t
  const nCars = night ? 9 : 0;
  const carBody = night ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.15, 0.24), mat("#20263a", { rough: 0.5 }), nCars) : null;
  const carLamps = night ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.04, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0c8).multiplyScalar(2) }), nCars) : null;
  const carTails = night ? new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.04, 0.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3a2a).multiplyScalar(1.6) }), nCars) : null;
  const carSpec = Array.from({ length: nCars }, (_, i) => ({ x0: rnd() * 60, v: (0.35 + rnd() * 0.5) * (i % 2 ? 1 : -1), z: i % 2 ? -5.95 : -5.25 }));
  if (carBody && carLamps && carTails) { g.add(carBody, carLamps, carTails); carBody.frustumCulled = carLamps.frustumCulled = carTails.frustumCulled = false; }

  return {
    group: g,
    /** pure function of t */
    update(t: number) {
      if (!carBody || !carLamps || !carTails) return;
      const m = new THREE.Matrix4();
      carSpec.forEach((c, i) => {
        const x = ((((c.x0 + c.v * t) % 60) + 60) % 60) - 30;
        m.makeTranslation(x, GY + 0.12, c.z); carBody.setMatrixAt(i, m);
        const dir = c.v > 0 ? 1 : -1;
        m.makeTranslation(x + dir * 0.26, GY + 0.12, c.z); carLamps.setMatrixAt(i, m);
        m.makeTranslation(x - dir * 0.26, GY + 0.12, c.z); carTails.setMatrixAt(i, m);
      });
      carBody.instanceMatrix.needsUpdate = carLamps.instanceMatrix.needsUpdate = carTails.instanceMatrix.needsUpdate = true;
    },
    dispose() { skyTex.dispose(); wins.dispose(); },
  };
}
void clamp;
