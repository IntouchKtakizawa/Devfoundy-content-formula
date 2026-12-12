import * as THREE from "three";
import { C, FONT_MONO } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { easeInQuart, easeOutCubic, inv, mulberry32, smooth, wobble } from "../../../../components/core/math";
import { CH } from "../config";
import { ballPoint, Chapter, Ctx, disposeGroup, fibSphere, makeCloud, makeTextSprite } from "./shared";

/**
 * 01 · UNCERTAINTY (0–25 s). Absolute darkness, one particle, then an immense field of mathematical structures
 * (strange attractors, a ripple lattice, a torus knot, graph-paper "projections") revealed outward from it.
 * From 21.6 s everything spirals into a single point, the hand-off to chapter 2.
 */

type Fn = (x: number, y: number, z: number) => [number, number, number];

function integrate(f: Fn, p0: [number, number, number], steps: number, dt: number, skip: number, every = 1) {
  let [x, y, z] = p0;
  const out: number[] = [];
  for (let i = 0; i < steps + skip; i++) {
    // RK4
    const k1 = f(x, y, z);
    const k2 = f(x + (dt / 2) * k1[0], y + (dt / 2) * k1[1], z + (dt / 2) * k1[2]);
    const k3 = f(x + (dt / 2) * k2[0], y + (dt / 2) * k2[1], z + (dt / 2) * k2[2]);
    const k4 = f(x + dt * k3[0], y + dt * k3[1], z + dt * k3[2]);
    x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    z += (dt / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    if (i >= skip && (i - skip) % every === 0) out.push(x, y, z);
  }
  return out;
}

const lorenz: Fn = (x, y, z) => [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z];
const aizawa: Fn = (x, y, z) => {
  const a = 0.95, b = 0.7, c = 0.6, d = 3.5, e = 0.25, f = 0.1;
  return [(z - b) * x - d * y, d * x + (z - b) * y, c + a * z - (z * z * z) / 3 - (x * x + y * y) * (1 + e * z) + f * z * x * x * x];
};
const thomas: Fn = (x, y, z) => {
  const b = 0.208186;
  return [Math.sin(y) - b * x, Math.sin(z) - b * y, Math.sin(x) - b * z];
};

function place(raw: number[], scale: number, center: [number, number, number], at: [number, number, number], rotY: number, rotX: number) {
  const out = new Float32Array(raw.length);
  const e = new THREE.Euler(rotX, rotY, 0);
  const v = new THREE.Vector3();
  for (let i = 0; i < raw.length; i += 3) {
    v.set((raw[i] - center[0]) * scale, (raw[i + 1] - center[1]) * scale, (raw[i + 2] - center[2]) * scale).applyEuler(e);
    out[i] = v.x + at[0];
    out[i + 1] = v.y + at[1];
    out[i + 2] = v.z + at[2];
  }
  return out;
}

function concat(...a: Float32Array[]) {
  const out = new Float32Array(a.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of a) {
    out.set(x, o);
    o += x.length;
  }
  return out;
}

function paintProjection(kind: number, size = 512) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const rnd = mulberry32(kind * 77 + 5);
  g.strokeStyle = "rgba(192,187,255,0.9)";
  g.fillStyle = "rgba(247,242,228,0.95)";
  g.lineWidth = 2;
  g.strokeRect(6, 6, size - 12, size - 12);
  g.strokeStyle = "rgba(192,187,255,0.22)";
  for (let i = 1; i < 16; i++) {
    g.beginPath();
    g.moveTo((i * size) / 16, 8);
    g.lineTo((i * size) / 16, size - 8);
    g.moveTo(8, (i * size) / 16);
    g.lineTo(size - 8, (i * size) / 16);
    g.stroke();
  }
  g.strokeStyle = "rgba(247,242,228,0.8)";
  g.lineWidth = 2.5;
  if (kind === 0) {
    g.beginPath();
    g.moveTo(40, size / 2);
    g.lineTo(size - 40, size / 2);
    g.moveTo(size / 2, 40);
    g.lineTo(size / 2, size - 40);
    g.stroke();
    g.strokeStyle = "rgba(251,99,62,0.95)";
    g.lineWidth = 4;
    g.beginPath();
    for (let x = 40; x <= size - 40; x += 4) {
      const y = size / 2 - Math.sin(((x - size / 2) / size) * 14) * 110 * Math.exp(-Math.pow((x - size / 2) / 300, 2));
      x === 40 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  } else if (kind === 1) {
    for (let i = 0; i < 70; i++) {
      const x = 60 + rnd() * (size - 120);
      const y = size - 60 - ((x - 60) / (size - 120)) * (size - 150) - (rnd() - 0.5) * 120;
      g.beginPath();
      g.arc(x, y, 5, 0, 7);
      g.fill();
    }
    g.strokeStyle = "rgba(251,99,62,0.95)";
    g.lineWidth = 4;
    g.setLineDash([14, 10]);
    g.beginPath();
    g.moveTo(50, size - 60);
    g.lineTo(size - 50, 90);
    g.stroke();
  } else {
    // a cube and its projection onto a plane
    const P: [number, number][] = [
      [150, 170], [330, 150], [350, 330], [170, 350],
      [210, 120], [390, 100], [410, 280], [230, 300],
    ];
    const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    g.beginPath();
    for (const [a, b] of E) {
      g.moveTo(P[a][0], P[a][1]);
      g.lineTo(P[b][0], P[b][1]);
    }
    g.stroke();
    g.strokeStyle = "rgba(251,99,62,0.9)";
    g.setLineDash([10, 9]);
    g.beginPath();
    for (const [x, y] of P) {
      g.moveTo(x, y);
      g.lineTo(x * 0.6 + 120, y * 0.6 + 190);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const MATH = ["∇·E = ρ/ε₀", "e^{iπ} + 1 = 0", "∫ f(x) dx", "Σ 1/n²", "P(x) = ?", "f(x) = ?", "∂u/∂t = α∇²u", "lim x→∞", "φ = (1+√5)/2", "dx/dt = σ(y − x)", "H = −Σ p log p", "a² + b² = c²", "O(n log n)", "?", "∮ B·dl", "π"];

export function buildC1(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[0].a, b = CH[0].b;
  const group = new THREE.Group();
  const rnd = mulberry32(11);

  // ── structures ───────────────────────────────────────────────────────────────
  const L = place(integrate(lorenz, [1, 1, 1], 15000, 0.0045, 800), 1.5, [0, 0, 27], [-46, 6, -26], 0.5, 0.2);
  const A = place(integrate(aizawa, [0.1, 0, 0], 15000, 0.012, 600), 26, [0, 0, 0.6], [38, -6, -58], -0.4, 0.5);
  const T = place(integrate(thomas, [0.1, 0, 0], 13000, 0.12, 400), 9.5, [0, 0, 0], [4, 34, -96], 0.3, 0.7);
  // torus knot (3,7) with a little thickness
  const knot: number[] = [];
  for (let i = 0; i < 9000; i++) {
    const u = (i / 9000) * Math.PI * 2 * 1;
    const p = 3, q = 7;
    const r = 2 + Math.cos(q * u);
    const o = ballPoint(rnd, 0.35);
    knot.push((r * Math.cos(p * u) + o[0]) * 9, (r * Math.sin(p * u) + o[1]) * 9, (-Math.sin(q * u) + o[2]) * 9);
  }
  const K = place(knot, 1, [0, 0, 0], [-6, -4, -128], 0.2, 1.1);
  // ripple lattice
  const lat: number[] = [];
  for (let i = 0; i < 150; i++)
    for (let j = 0; j < 150; j++) {
      const x = (i / 149 - 0.5) * 190, z = (j / 149 - 0.5) * 190;
      const r = Math.hypot(x, z);
      lat.push(x, -38 + 5.5 * Math.sin(r / 6) * Math.exp(-r / 120) + 2.2 * Math.sin(x / 7) * Math.cos(z / 9), z - 40);
    }
  const S0 = place(integrate(lorenz, [1, 1, 1], 7000, 0.0045, 800), 0.42, [0, 0, 27], [0, 0, 0], 0.4, 0.3);
  const shells = concat(S0, fibSphere(1600, 3.6, 0.02, 6), fibSphere(2600, 7.5, 0.02, 7), fibSphere(4200, 13, 0.015, 8), fibSphere(5200, 24, 0.012, 3), fibSphere(7000, 44, 0.012, 4), fibSphere(8000, 74, 0.01, 5));
  const halo = new Float32Array(16000 * 3);
  for (let i = 0; i < 16000; i++) halo.set(ballPoint(rnd, 190), i * 3);

  const cloudMath = makeCloud({ pos: concat(L, A, T, shells), seed: 21, size: 8.5, colA: C.blueLight, colB: C.cream, Q, fog: 0.0011, reveal: 0 });
  const cloudLat = makeCloud({ pos: concat(Float32Array.from(lat), halo), seed: 22, size: 6.5, colA: "#6a70ff", colB: C.blueLight, Q, fog: 0.0012, reveal: 0 });
  const cloudWarm = makeCloud({ pos: K, seed: 23, size: 9, colA: C.orange, colB: C.orangeSoft, Q, fog: 0.001, reveal: 0 });
  group.add(cloudMath.points, cloudLat.points, cloudWarm.points);
  const clouds = [cloudMath, cloudLat, cloudWarm];

  // ── fragmented projections (graph-paper shards) ─────────────────────────────
  const texs = [0, 1, 2].map((k) => paintProjection(k));
  const shards: { m: THREE.Mesh; base: THREE.Vector3; spin: THREE.Vector3; r0: number; dist: number }[] = [];
  for (let i = 0; i < 38; i++) {
    const dir = new THREE.Vector3(...ballPoint(rnd, 1)).normalize();
    const dist = 26 + rnd() * 110;
    const size = 5 + rnd() * 13;
    const mat = new THREE.MeshBasicMaterial({ map: texs[i % 3], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    group.add(m);
    shards.push({ m, base: dir.multiplyScalar(dist), spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.18), r0: rnd() * 6.28, dist });
  }

  // ── annotations ─────────────────────────────────────────────────────────────
  const notes: { s: THREE.Sprite; base: THREE.Vector3; dist: number; o: number }[] = [];
  MATH.forEach((txt, i) => {
    const o = 0.32 + rnd() * 0.3;
    const s = makeTextSprite(txt, `500 54px ${FONT_MONO}`, i % 5 === 4 ? C.orangeSoft : C.blueLight, 2.6 + rnd() * 2.6, 0);
    const dir = new THREE.Vector3(...ballPoint(rnd, 1)).normalize();
    const dist = 22 + rnd() * 90;
    group.add(s);
    notes.push({ s, base: dir.multiplyScalar(dist), dist, o });
  });

  // ── the lone particle ───────────────────────────────────────────────────────
  const coreMat = new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color("#ffffff"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
  const haloMat = new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.blueLight), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
  const core = new THREE.Sprite(coreMat);
  const haloS = new THREE.Sprite(haloMat);
  group.add(haloS, core);

  const keys: CamKey[] = [
    { t: 0, p: [0.4, 0.1, 8.5], l: [0, 0, 0], fov: 28, roll: 0.01 },
    { t: 6, p: [2.5, 1.2, 13], l: [0, 0, -2], fov: 30 },
    { t: 11, p: [13, 5, 30], l: [-6, 0, -22], fov: 34, roll: -0.02 },
    { t: 16, p: [27, 12, 54], l: [-10, -2, -42], fov: 40, roll: 0.02 },
    { t: 20.5, p: [30, 15, 72], l: [0, 0, -12], fov: 44, roll: 0.03 },
    { t: 24.95, p: [0, 0.2, 14], l: [0, 0, 0], fov: 30, roll: 0, v: 0 },
  ];
  const rig = new CameraRig(keys);

  const update = (t: number) => {
    const R = 4 + 176 * Math.pow(inv(3.8, 22, t), 1.55);
    const reveal = t < 3.8 ? 0 : R;
    const pull = easeInQuart(inv(21.6, 24.9, t));
    const out = 1 - smooth(inv(24.3, 24.95, t));
    for (const c of clouds) {
      c.u.uTime.value = t;
      c.u.uReveal.value = reveal;
      c.u.uPull.value = pull;
      c.u.uOpacity.value = out * (0.9 + 0.1 * Math.sin(t * 0.5));
    }
    group.rotation.y = t * 0.006;

    // shards drift, appear as the reveal front passes them, and are swept into the collapse
    for (const s of shards) {
      const k = pull * 0.95;
      s.m.position.copy(s.base).multiplyScalar(1 - Math.pow(k, 1.4));
      s.m.position.y += wobble(t * 0.2 + s.r0) * 0.8;
      s.m.rotation.set(s.r0 + t * s.spin.x, s.r0 * 2 + t * s.spin.y + k * 6, t * s.spin.z);
      const vis = smooth(inv(s.dist - 14, s.dist, R)) * (t < 3.8 ? 0 : 1);
      (s.m.material as THREE.MeshBasicMaterial).opacity = 0.5 * vis * out;
      s.m.visible = vis * out > 0.004;
    }
    for (const n of notes) {
      n.s.position.copy(n.base).multiplyScalar(1 - Math.pow(pull * 0.95, 1.4));
      n.s.position.y += wobble(t * 0.25 + n.dist) * 0.5;
      const vis = smooth(inv(n.dist - 12, n.dist, R)) * (t < 3.8 ? 0 : 1);
      n.s.material.opacity = n.o * vis * out;
      n.s.visible = vis * out > 0.004;
    }

    // lone particle: flickers into being at 2.0 s (a few unsteady pulses first), then breathes
    const born = smooth(inv(2.0, 3.8, t));
    const flick = t < 3.4 ? 0.55 + 0.45 * Math.sin(t * 23) * Math.sin(t * 9.1) : 1;
    const breathe = 0.85 + 0.15 * Math.sin(t * 2.4);
    const endGlow = 1 + 3.2 * smooth(inv(23.5, 24.95, t));
    coreMat.opacity = Math.min(1, born * flick) * (t > 24.5 ? 1 : 1);
    core.scale.setScalar((0.11 + 0.05 * easeOutCubic(inv(2, 4, t))) * breathe * endGlow);
    haloMat.opacity = 0.45 * born * flick;
    haloS.scale.setScalar((0.9 + 0.3 * Math.sin(t * 1.3)) * (1 + 2.0 * smooth(inv(23.5, 24.95, t))));
    core.visible = haloS.visible = born > 0.001;

    rig.apply(ctx.camera, t);
  };

  return {
    a,
    b,
    group,
    update,
    grade(t, g) {
      g.bloom = 0.62;
      g.vignette = 0.52;
      g.grain = 0.018;
      g.exposure = 1 + 0.5 * smooth(inv(23.8, 24.95, t));
    },
    dispose() {
      disposeGroup(group);
      texs.forEach((x) => x.dispose());
    },
  };
}

