import * as THREE from "three";
import { C, FONT_SERIF } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { easeInCubic, easeOutBack, easeOutExpo, hashString, inv, mulberry32, smooth, wobble } from "../../../../components/core/math";
import { makeDust } from "../../../../components/core/common";
import { makeNet } from "../../../../components/core/network";
import { BEAT, CH } from "../config";
import { Chapter, Ctx, disposeGroup, makeCloud, ringTexture, sampleText } from "./shared";

/**
 * 02 · CURIOSITY (25–50 s). The point wakes on the beat; a shockwave and a first crystal seed a network of
 * ideas that grows through 3D space while the camera orbits it. At 43.8 s the network itself dissolves, edge by
 * edge, into the particles of "What if?". It bursts outward into chapter 3 at 50 s.
 */
const T0 = 26.25; // first pulse after one beat of stillness = beat 42

export function buildC2(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[1].a, b = CH[1].b;
  const group = new THREE.Group();
  const rnd = mulberry32(2025);

  // lights: warm key, indigo rim, orange kicker (the same palette as the logo stage)
  const key = new THREE.DirectionalLight(0xffe9dc, 2.2);
  key.position.set(8, 12, 10);
  const rim = new THREE.PointLight(0x7f84ff, 900, 70, 1.4);
  const kick = new THREE.PointLight(0xfb633e, 500, 60, 1.5);
  group.add(key, rim, kick, new THREE.AmbientLight(0x2a2850, 0.6));

  // ── generate the idea network (deterministic growth) ────────────────────────
  const N = 360;
  const P: THREE.Vector3[] = [new THREE.Vector3()];
  const parent: number[] = [-1];
  while (P.length < N) {
    const pi = Math.floor(Math.pow(rnd(), 0.55) * P.length); // bias toward recent = outward growth
    const d = new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.7, rnd() - 0.5).normalize().multiplyScalar(3.2 + rnd() * 3.6);
    const np = P[pi].clone().add(d);
    if (P.some((q) => q.distanceTo(np) < 2.6)) continue;
    P.push(np);
    parent.push(pi);
  }
  const birth = P.map((_, i) => T0 + 0.4 + Math.pow(i / (N - 1), 0.82) * 14.5);
  type Edge = { a: number; b: number; t: number };
  const edges: Edge[] = [];
  P.forEach((p, i) => {
    if (i > 0) edges.push({ a: parent[i], b: i, t: birth[i] });
  });
  P.forEach((p, i) => {
    let added = 0;
    for (let j = 0; j < i && added < 2; j++) if (j !== parent[i] && p.distanceTo(P[j]) < 7.4 && rnd() < 0.45) {
      edges.push({ a: j, b: i, t: birth[i] + 0.2 });
      added++;
    }
  });
  edges.sort((x, y) => x.t - y.t);
  const net = makeNet(
    edges.map((e) => [P[e.a], P[e.b]] as [THREE.Vector3, THREE.Vector3]),
    { color: C.blueLight, width: 1.7 * Q, opacity: 0.85, pulseColor: C.orange, pulseSize: 0.55 * Q, pulseEvery: 3, seed: 9, resolution: [ctx.W, ctx.H] },
  );
  group.add(net.group);

  // nodes: metallic spheres, instanced, scaled in at their birth time
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.85, envMap: ctx.env, envMapIntensity: 1.3, emissive: new THREE.Color(C.blue), emissiveIntensity: 0.35 });
  const nodes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 2), nodeMat, N);
  const cols = [new THREE.Color(C.cream), new THREE.Color(C.blueLight), new THREE.Color(C.orange), new THREE.Color(C.cream)];
  P.forEach((_, i) => nodes.setColorAt(i, cols[hashString("n" + i) % 4]));
  group.add(nodes);
  const mtx = new THREE.Matrix4();
  const qid = new THREE.Quaternion();
  const sc = new THREE.Vector3();

  // glass crystals at selected nodes
  const solids = [new THREE.OctahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 0), new THREE.DodecahedronGeometry(1, 0), new THREE.TetrahedronGeometry(1.2, 0)];
  const glass = new THREE.MeshStandardMaterial({ color: 0x1c1b4a, roughness: 0.08, metalness: 0.95, envMap: ctx.env, envMapIntensity: 1.6, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const wireMat = new THREE.LineBasicMaterial({ color: new THREE.Color(C.cream).multiplyScalar(1.5), transparent: true, opacity: 0.9, toneMapped: false });
  const crystals: { g: THREE.Group; node: number; size: number; spin: number; born: number }[] = [];
  for (let i = 8; i < N; i += 12 + Math.floor(rnd() * 4)) {
    const geo = solids[crystals.length % 4];
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, glass), new THREE.LineSegments(new THREE.EdgesGeometry(geo), wireMat));
    g.position.copy(P[i]);
    group.add(g);
    crystals.push({ g, node: i, size: 1.1 + rnd() * 1.5, spin: (rnd() - 0.5) * 0.6, born: birth[i] + 0.35 });
  }
  // the first crystal: a seed octahedron at the origin that the network grows out of
  const seed = new THREE.Group();
  seed.add(new THREE.Mesh(solids[1], glass), new THREE.LineSegments(new THREE.EdgesGeometry(solids[1]), wireMat));
  group.add(seed);

  group.add(makeDust({ count: 1400, box: [-70, 70, -40, 40, -70, 70], size: 5, seed: 33, color: "#a9acff", drift: 0.6 }));
  group.children[group.children.length - 1].traverse((o) => {
    const m = (o as THREE.Points).material as THREE.ShaderMaterial | undefined;
    if (m?.uniforms?.uRes) m.uniforms.uRes.value = ctx.H;
  });

  // ── the opening point + shockwave ───────────────────────────────────────────
  const coreMat = new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color("#ffffff"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const haloMat = new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.blueLight), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const core = new THREE.Sprite(coreMat), halo = new THREE.Sprite(haloMat);
  group.add(halo, core);
  const ringMat = new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.orangeSoft), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const ring = new THREE.Sprite(ringMat);
  group.add(ring);

  // ── "What if?": the edges dissolve into particles ──────────────────────────
  const count = 42000;
  const from = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const e = edges[Math.floor(rnd() * edges.length)];
    const u = rnd();
    from[i * 3] = P[e.a].x + (P[e.b].x - P[e.a].x) * u;
    from[i * 3 + 1] = P[e.a].y + (P[e.b].y - P[e.a].y) * u;
    from[i * 3 + 2] = P[e.a].z + (P[e.b].z - P[e.a].z) * u;
  }
  const text = sampleText("What if?", (px) => `italic 500 ${px}px ${FONT_SERIF}`, count, 30, 5);
  const cloud = makeCloud({ pos: from, target: text, seed: 8, size: 7, colA: C.cream, colB: C.orangeSoft, Q, fog: 0 });
  cloud.u.uSwirl.value = 5;
  cloud.u.uGain.value = 2.6;
  const textG = new THREE.Group();
  textG.add(cloud.points);
  group.add(textG);

  const keys: CamKey[] = [
    { t: 25, p: [0, 0.2, 14], l: [0, 0, 0], fov: 30, v: 0 },
    { t: 28, p: [5, 1.5, 12], l: [0, 0, 0], fov: 30 },
    { t: 32, p: [13, 5, 17], l: [0, 0, -3], fov: 32, roll: 0.02 },
    { t: 36, p: [27, 8, 4], l: [0, 0, 0], fov: 36, roll: -0.02 },
    { t: 40, p: [24, 14, -20], l: [0, 0, 0], fov: 38, roll: 0.03 },
    { t: 43.8, p: [9.5, 4.6, -34], l: [0, 0, 0], fov: 30, roll: 0 },
    { t: 49.9, p: [7, 3.5, -31], l: [0, 0, 0], fov: 30, v: 0 },
  ];
  const rig = new CameraRig(keys);
  const endCam = new THREE.Vector3(7, 3.5, -31);
  textG.lookAt(endCam);

  const update = (t: number) => {
    const beatPulse = Math.pow(Math.max(0, 1 - ((t - a) % BEAT) / BEAT), 3);
    // point
    const dissolve = smooth(inv(43.3, 45.0, t));
    const alive = 1 - smooth(inv(T0 + 0.1, T0 + 1.2, t)) * 0.0;
    coreMat.opacity = 1 - smooth(inv(T0 + 1.5, T0 + 3, t));
    core.scale.setScalar(0.18 + 0.1 * beatPulse * (t < T0 ? 1 : 0.4));
    haloMat.opacity = (0.55 + 0.3 * beatPulse) * (1 - smooth(inv(T0 + 1, T0 + 3.5, t))) * alive;
    haloS(halo, 1.6 + 0.5 * beatPulse + 6 * Math.exp(-Math.max(0, t - T0) * 2.2) * (t >= T0 ? 1 : 0));
    core.visible = halo.visible = coreMat.opacity > 0.003;
    // shockwave
    const rt = (t - T0) / 2.0;
    ring.visible = rt > 0 && rt < 1;
    ring.scale.setScalar(0.5 + 46 * easeOutExpo(Math.min(1, Math.max(0, rt))));
    ringMat.opacity = Math.max(0, 1 - rt) * 0.8;
    // seed crystal
    const sd = easeOutBack(inv(T0 - 0.2, T0 + 1.3, t), 1.8);
    seed.scale.setScalar(Math.max(0.001, 1.5 * sd * (1 - smooth(inv(T0 + 4, T0 + 6.5, t)))));
    seed.rotation.set(t * 0.35, t * 0.5, 0);
    seed.visible = sd > 0.002;

    // network growth
    let lo = 0, hi = edges.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (edges[mid].t <= t) lo = mid + 1;
      else hi = mid;
    }
    net.setReveal(lo / edges.length);
    net.setTime(t);
    net.setOpacity(1 - dissolve);
    for (let i = 0; i < N; i++) {
      const k = easeOutBack(inv(birth[i], birth[i] + 0.7, t), 2.2) * (1 - dissolve);
      const bob = 1 + 0.12 * Math.sin(t * 2.2 + i);
      sc.setScalar(Math.max(0.0001, k * bob));
      mtx.compose(P[i], qid, sc);
      nodes.setMatrixAt(i, mtx);
    }
    nodes.instanceMatrix.needsUpdate = true;
    nodes.visible = dissolve < 0.995;
    for (const c of crystals) {
      const k = easeOutBack(inv(c.born, c.born + 1.0, t), 1.6) * (1 - dissolve);
      c.g.scale.setScalar(Math.max(0.0001, k * c.size));
      c.g.rotation.set(t * c.spin, t * c.spin * 1.4 + c.node, 0);
      c.g.visible = k > 0.002;
    }
    rim.position.set(Math.cos(t * 0.3) * 30, 14, Math.sin(t * 0.3) * 30);
    kick.position.set(Math.cos(t * 0.3 + 2.4) * 26, -8, Math.sin(t * 0.3 + 2.4) * 26);

    // "What if?"
    const morph = smooth(inv(43.6, 46.4, t));
    cloud.u.uTime.value = t;
    cloud.u.uMix.value = morph;
    cloud.u.uSwirl.value = 6 * (1 - inv(46.4, 47.2, t));
    const boom = easeInCubic(inv(48.9, 49.95, t));
    textG.scale.setScalar(1 + boom * 3.2);
    cloud.u.uOpacity.value = smooth(inv(43.5, 44.4, t)) * (1 - smooth(inv(49.55, 49.97, t))) * (0.92 + 0.08 * Math.sin(t * 1.7));
    cloud.points.visible = cloud.u.uOpacity.value > 0.003;
    textG.position.set(wobble(t * 0.3) * 0.15, wobble(t * 0.27, 2) * 0.1, 0);

    rig.apply(ctx.camera, t);
  };
  function haloS(h: THREE.Sprite, s: number) {
    h.scale.setScalar(s);
  }

  return {
    a,
    b,
    group,
    update,
    grade(t, g) {
      g.bloom = 0.5 + 0.2 * smooth(inv(43.5, 46, t));
      g.vignette = 0.45;
      g.exposure = 1 - 0.15 * smooth(inv(43.5, 45, t));
    },
    dispose() {
      disposeGroup(group);
    },
  };
}
