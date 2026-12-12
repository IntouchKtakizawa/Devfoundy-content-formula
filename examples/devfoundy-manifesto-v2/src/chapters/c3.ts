import * as THREE from "three";
import { C } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { makeDust, RoundedBoxGeometry } from "../../../../components/core/common";
import { clamp, easeInCubic, easeInOutCubic, hashString, inv, mulberry32, smooth, wobble } from "../../../../components/core/math";
import { CH } from "../config";
import { Chapter, Ctx, disposeGroup, makeBurst } from "./shared";

/**
 * 03 · THE PROCESS (50–80 s). 1,400 cubes build a tower, bring it down, rebuild it as a sphere, crush it to a
 * seed, fail with a helix, blast apart, slow to a hover, and finally rebuild as a twisting ziggurat. Every phase
 * starts exactly where the previous one ended (end states are precomputed), so motion is continuous. The five
 * words land on the phase boundaries: QUESTION 65.0, EXPERIMENT 66.25, FAIL 67.5, LEARN 68.75, REBUILD 70.0.
 */
const N = 1400;
const CY = 9; // centre height of the structures
const STEP = 1.15;

type Form = { pos: Float32Array; quat: Float32Array };
type Kind = "assemble" | "hold" | "shatter" | "blast" | "collapse" | "hover" | "disperse";
type Phase = { t0: number; t1: number; kind: Kind; to?: Form; delay?: (i: number) => number; arc?: number; spin?: number; speed?: number };

const tq = new THREE.Quaternion();
const tq2 = new THREE.Quaternion();
const tv = new THREE.Vector3();
const tv2 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const e3 = new THREE.Euler();

function makeForm(fill: (i: number, p: THREE.Vector3, q: THREE.Quaternion) => void): Form {
  const pos = new Float32Array(N * 3), quat = new Float32Array(N * 4);
  const p = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    q.identity();
    fill(i, p, q);
    pos.set([p.x, p.y, p.z], i * 3);
    quat.set([q.x, q.y, q.z, q.w], i * 4);
  }
  return { pos, quat };
}

export function buildC3(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[2].a, b = CH[2].b;
  const group = new THREE.Group();
  const rnd = mulberry32(303);

  // ── formations ──────────────────────────────────────────────────────────────
  const scatter = makeForm((i, p, q) => {
    const u = rnd() * 2 - 1, th = rnd() * 6.283, s = Math.sqrt(1 - u * u), r = 18 + rnd() * 22;
    p.set(s * Math.cos(th) * r, CY + u * r * 0.7, s * Math.sin(th) * r);
    q.setFromEuler(e3.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
  });
  const tower = makeForm((i, p) => {
    const ix = i % 10, iz = Math.floor(i / 10) % 10, iy = Math.floor(i / 100);
    p.set((ix - 4.5) * STEP, iy * STEP + 0.6, (iz - 4.5) * STEP);
  });
  const sphere = makeForm((i, p, q) => {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
    p.set(Math.cos(th) * r * 8.8, CY + y * 8.8, Math.sin(th) * r * 8.8);
    tq2.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tv.copy(p).sub(tv2.set(0, CY, 0)).normalize());
    q.copy(tq2);
  });
  const ball = makeForm((i, p, q) => {
    const u = rnd() * 2 - 1, th = rnd() * 6.283, s = Math.sqrt(1 - u * u), r = 0.8 + rnd() * 1.9;
    p.set(s * Math.cos(th) * r, CY + u * r, s * Math.sin(th) * r);
    q.setFromEuler(e3.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
  });
  const helix = makeForm((i, p, q) => {
    const strand = i % 2, s = Math.floor(i / 2) / (N / 2);
    const ang = s * Math.PI * 7 + strand * Math.PI;
    p.set(Math.cos(ang) * 4.6, 0.6 + s * 19, Math.sin(ang) * 4.6);
    q.setFromAxisAngle(UP, -ang);
  });
  // twisting ziggurat: concentric rings per level, each level turned a little further
  const zig = (() => {
    const list: [number, number, number, number][] = [];
    for (let k = 0; list.length < N; k++) {
      const R = 8.8 - k * 0.34;
      for (let rho = Math.max(R, 1.3); rho > 0.9 && list.length < N; rho -= 1.25) {
        const n = Math.max(6, Math.round((2 * Math.PI * rho) / STEP));
        for (let j = 0; j < n && list.length < N; j++) list.push([rho, (j / n) * Math.PI * 2 + k * 0.32, k * STEP + 0.6, k]);
      }
      if (k > 40) break;
    }
    while (list.length < N) list.push([0.5, list.length, 20, 20]);
    return makeForm((i, p, q) => {
      const [rho, ang, y] = list[i];
      p.set(Math.cos(ang) * rho, y, Math.sin(ang) * rho);
      q.setFromAxisAngle(UP, -ang);
    });
  })();

  // ── phase table (global seconds) ────────────────────────────────────────────
  const byHeight = (f: Form) => (i: number) => clamp((f.pos[i * 3 + 1] / 18) * 0.45, 0, 0.45);
  const byRandom = (i: number) => (hashString("d" + i) % 1000) / 1000 * 0.45;
  const phases: Phase[] = [
    { t0: 50, t1: 54, kind: "assemble", to: tower, delay: byHeight(tower), arc: 5, spin: 5 },
    { t0: 54, t1: 57.5, kind: "hold" },
    { t0: 57.5, t1: 60.6, kind: "shatter", speed: 7 },
    { t0: 60.6, t1: 64.2, kind: "assemble", to: sphere, delay: byRandom, arc: 7, spin: 4 },
    { t0: 64.2, t1: 65.0, kind: "hold" },
    { t0: 65.0, t1: 66.25, kind: "collapse", to: ball, delay: byRandom, arc: 0, spin: 3 },
    { t0: 66.25, t1: 67.5, kind: "assemble", to: helix, delay: byHeight(helix), arc: 3, spin: 7 },
    { t0: 67.5, t1: 68.75, kind: "blast", speed: 24 },
    { t0: 68.75, t1: 70.0, kind: "hover", speed: 1.4 },
    { t0: 70.0, t1: 74.4, kind: "assemble", to: zig, delay: byHeight(zig), arc: 4, spin: 6 },
    { t0: 74.4, t1: 78.0, kind: "hold" },
    { t0: 78.0, t1: 80.0, kind: "disperse", speed: 30 },
  ];

  // per-instance randomness
  const rA = new Float32Array(N * 6);
  for (let i = 0; i < rA.length; i++) rA[i] = rnd() * 2 - 1;
  const arcDir = (i: number, out: THREE.Vector3) => out.set(rA[i * 6], rA[i * 6 + 1], rA[i * 6 + 2]).normalize();
  const axisOf = (i: number, out: THREE.Vector3) => out.set(rA[i * 6 + 3], rA[i * 6 + 4], rA[i * 6 + 5]).normalize();

  const outPos = new THREE.Vector3();
  const outQ = new THREE.Quaternion();
  const sQ = new THREE.Quaternion();
  const sP = new THREE.Vector3();
  const a0 = new THREE.Vector3();
  const FLOOR = 0.6;

  /** Where instance i is at time t within phase k, written to outPos / outQ. `start*` are its state at the phase start. */
  function evalPhase(k: number, i: number, t: number, start: Float32Array, startQ: Float32Array) {
    const ph = phases[k];
    sP.set(start[i * 3], start[i * 3 + 1], start[i * 3 + 2]);
    sQ.set(startQ[i * 4], startQ[i * 4 + 1], startQ[i * 4 + 2], startQ[i * 4 + 3]);
    const dur = ph.t1 - ph.t0;
    const u = clamp((t - ph.t0) / dur);
    const tau = clamp(t - ph.t0, 0, dur);
    outPos.copy(sP);
    outQ.copy(sQ);
    switch (ph.kind) {
      case "hold":
        outPos.y += Math.sin(t * 2 + i) * 0.015;
        return;
      case "assemble":
      case "collapse": {
        const to = ph.to!;
        const d = ph.delay ? ph.delay(i) : 0;
        const e = easeInOutCubic(clamp((u - d) / (1 - 0.45)));
        tv.set(to.pos[i * 3], to.pos[i * 3 + 1], to.pos[i * 3 + 2]);
        outPos.lerpVectors(sP, tv, e);
        arcDir(i, a0).multiplyScalar(Math.sin(Math.PI * e) * (ph.arc ?? 0));
        outPos.add(a0);
        tq.set(to.quat[i * 4], to.quat[i * 4 + 1], to.quat[i * 4 + 2], to.quat[i * 4 + 3]);
        outQ.slerpQuaternions(sQ, tq, e);
        axisOf(i, tv2);
        tq2.setFromAxisAngle(tv2, Math.sin(Math.PI * e) * (ph.spin ?? 0));
        outQ.premultiply(tq2);
        return;
      }
      case "shatter": {
        // top falls first (delay by height), tumbles, hits the floor and skids
        const dly = clamp(sP.y / 18, 0, 1) * 0.5;
        const s = Math.max(0, tau - (1 - clamp(sP.y / 18, 0, 1)) * 0.0 - dly * 0.0);
        const g = 24;
        const vy0 = 2 + Math.abs(rA[i * 6 + 1]) * (ph.speed ?? 5) * 0.6;
        const hDir = tv.set(sP.x, 0, sP.z);
        const hl = hDir.length() || 1;
        const k1 = 0.55;
        const sp = ((ph.speed ?? 6) * (0.4 + Math.abs(rA[i * 6 + 2]))) / hl;
        const horiz = (1 - Math.exp(-k1 * Math.max(0, s - (1 - sP.y / 18) * 0.15))) / k1;
        outPos.x = sP.x + sP.x * sp * horiz * 0.35 + rA[i * 6 + 3] * horiz * 2.2;
        outPos.z = sP.z + sP.z * sp * horiz * 0.35 + rA[i * 6 + 4] * horiz * 2.2;
        const st = Math.max(0, s - (1 - clamp(sP.y / 18, 0, 1)) * 0.5);
        let y = sP.y + vy0 * st - 0.5 * g * st * st;
        if (y < FLOOR) {
          const disc = vy0 * vy0 + 2 * g * (sP.y - FLOOR);
          const th = (vy0 + Math.sqrt(Math.max(0, disc))) / g;
          const vb = (vy0 - g * th) * -0.28;
          const s2 = st - th;
          y = FLOOR + 0.5 * (vb * s2 * 2 - g * s2 * s2) * 1;
          y = Math.max(FLOOR, FLOOR + vb * s2 - 0.5 * g * s2 * s2);
        }
        outPos.y = y;
        axisOf(i, tv2);
        tq2.setFromAxisAngle(tv2, st * (2 + Math.abs(rA[i * 6]) * 5) * Math.exp(-st * 0.7));
        outQ.premultiply(tq2);
        return;
      }
      case "blast": {
        tv.set(sP.x, sP.y - CY, sP.z);
        const dist = tv.length() || 1;
        tv.multiplyScalar(1 / dist);
        const sp = (ph.speed ?? 20) * (0.35 + Math.abs(rA[i * 6 + 2]) * 0.9);
        const drag = 1.1;
        const trav = (1 - Math.exp(-drag * tau)) / drag;
        outPos.copy(sP).addScaledVector(tv, sp * trav);
        outPos.y -= 2.2 * tau * tau;
        outPos.y = Math.max(FLOOR, outPos.y);
        axisOf(i, tv2);
        tq2.setFromAxisAngle(tv2, tau * (3 + Math.abs(rA[i * 6]) * 9) * Math.exp(-tau * 0.5));
        outQ.premultiply(tq2);
        return;
      }
      case "hover": {
        // time dilation: the debris barely drifts, turning slowly
        const sp = (ph.speed ?? 1) * (0.3 + Math.abs(rA[i * 6 + 2]));
        const ease = 1 - Math.pow(1 - u, 2);
        outPos.set(sP.x + rA[i * 6 + 3] * sp * ease * 2, sP.y + (0.6 + rA[i * 6 + 4]) * sp * ease * 1.6, sP.z + rA[i * 6 + 5] * sp * ease * 2);
        outPos.y = Math.max(FLOOR, outPos.y);
        axisOf(i, tv2);
        tq2.setFromAxisAngle(tv2, tau * 0.6);
        outQ.premultiply(tq2);
        return;
      }
      case "disperse": {
        tv.set(sP.x, sP.y - CY, sP.z).normalize();
        const e = easeInCubic(u);
        outPos.copy(sP).addScaledVector(tv, (ph.speed ?? 20) * e).addScaledVector(arcDir(i, a0), 6 * e);
        outPos.z += 40 * e;
        axisOf(i, tv2);
        tq2.setFromAxisAngle(tv2, e * 7);
        outQ.premultiply(tq2);
        return;
      }
    }
  }

  // precompute every phase's end state so each phase starts where the last one stopped
  const endPos: Float32Array[] = [];
  const endQ: Float32Array[] = [];
  phases.forEach((ph, k) => {
    const sp = k === 0 ? scatter.pos : endPos[k - 1];
    const sq = k === 0 ? scatter.quat : endQ[k - 1];
    const P = new Float32Array(N * 3), Qa = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      evalPhase(k, i, ph.t1, sp, sq);
      P.set([outPos.x, outPos.y, outPos.z], i * 3);
      Qa.set([outQ.x, outQ.y, outQ.z, outQ.w], i * 4);
    }
    endPos.push(P);
    endQ.push(Qa);
  });

  // ── meshes ──────────────────────────────────────────────────────────────────
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.09);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.7, envMap: ctx.env, envMapIntensity: 0.85, emissive: new THREE.Color(C.blue), emissiveIntensity: 0.03 });
  const cubes = new THREE.InstancedMesh(geo, mat, N);
  const palette = [C.cream, C.cream, C.cream, "#3a3841", "#3a3841", C.orange, C.blueLight, "#e9e4d4"];
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) cubes.setColorAt(i, col.set(palette[hashString("c" + i) % palette.length]));
  cubes.frustumCulled = false;
  const world = new THREE.Group();
  world.add(cubes);
  group.add(world);
  // mirror: same matrices and colours, flipped about the floor, seen through a translucent dark floor
  const mirrorG = new THREE.Group();
  const mirror = new THREE.InstancedMesh(geo, mat, N);
  mirror.instanceMatrix = cubes.instanceMatrix;
  mirror.instanceColor = cubes.instanceColor;
  mirror.frustumCulled = false;
  mirrorG.add(mirror);
  mirrorG.scale.y = -1;
  group.add(mirrorG);
  world.rotation.y = 0;

  const fc = document.createElement("canvas");
  fc.width = fc.height = 256;
  const fg = fc.getContext("2d")!;
  const grd = fg.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, "#d0d0d0");
  grd.addColorStop(0.35, "#a8a8a8");
  grd.addColorStop(0.8, "#ffffff");
  fg.fillStyle = grd;
  fg.fillRect(0, 0, 256, 256);
  const alpha = new THREE.CanvasTexture(fc);
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x07060b, transparent: true, alphaMap: alpha, opacity: 0.8, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.renderOrder = 2;
  group.add(floor);
  const gc = document.createElement("canvas");
  gc.width = gc.height = 128;
  const gg = gc.getContext("2d")!;
  gg.strokeStyle = "rgba(150,155,255,0.6)";
  gg.lineWidth = 2;
  gg.strokeRect(0, 0, 128, 128);
  const gridTex = new THREE.CanvasTexture(gc);
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(260 / 4, 260 / 4);
  gridTex.anisotropy = 16;
  gridTex.colorSpace = THREE.SRGBColorSpace;
  const gridMat = new THREE.MeshBasicMaterial({ map: gridTex, alphaMap: alpha, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), gridMat);
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = 0.02;
  grid.renderOrder = 3;
  group.add(grid);

  const key = new THREE.DirectionalLight(0xfff1e6, 2.2);
  key.position.set(14, 30, 18);
  const rim = new THREE.PointLight(0x7f84ff, 380, 120, 1.3);
  const flashL = new THREE.PointLight(0xfb633e, 0, 140, 1.4);
  flashL.position.set(0, CY, 0);
  group.add(key, rim, flashL, new THREE.AmbientLight(0x20203a, 0.35));

  const scan = new THREE.Mesh(new THREE.TorusGeometry(15, 0.07, 6, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.cream).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  scan.rotation.x = Math.PI / 2;
  group.add(scan);

  const dust = makeDust({ count: 1800, box: [-60, 60, 0, 50, -60, 60], size: 4.5, seed: 77, color: "#c9c6ff", drift: 0.5 });
  (dust.material as THREE.ShaderMaterial).uniforms.uRes.value = ctx.H;
  group.add(dust);
  const sparksFail = makeBurst({ count: 2600, speed: 30, size: 3, colA: C.orange, colB: C.orangeSoft, seed: 5, Q, drag: 1.3, grav: 7, life: 3.2 });
  sparksFail.u.uOrigin.value.set(0, CY, 0);
  const sparksBuild = makeBurst({ count: 1800, speed: 22, size: 2.6, colA: C.blueLight, colB: C.cream, seed: 6, Q, drag: 1.5, grav: 0, life: 2.8 });
  sparksBuild.u.uOrigin.value.set(0, 8, 0);
  const sparksSeed = makeBurst({ count: 900, speed: 12, size: 2.2, colA: C.cream, colB: C.blueLight, seed: 7, Q, drag: 1.8, grav: 0, life: 2.0 });
  sparksSeed.u.uOrigin.value.set(0, CY, 0);
  group.add(sparksFail.points, sparksBuild.points, sparksSeed.points);

  const keys: CamKey[] = [
    { t: 50, p: [0, 12, 70], l: [0, 8, 0], fov: 30 },
    { t: 54, p: [24, 13, 46], l: [0, 9, 0], fov: 30 },
    { t: 58, p: [34, 9, 22], l: [0, 6, 0], fov: 32 },
    { t: 61.5, p: [14, 6, 30], l: [0, 8, 0], fov: 32 },
    { t: 64.5, p: [-10, 11, 34], l: [0, 10, 0], fov: 28 },
    { t: 65.6, p: [-4, 10.5, 24], l: [0, 10, 0], fov: 26 },
    { t: 66.8, p: [6, 9, 28], l: [0, 10, 0], fov: 28 },
    { t: 67.6, p: [0, 10, 40], l: [0, 10, 0], fov: 34 },
    { t: 69.5, p: [-14, 8, 30], l: [0, 10, 0], fov: 30 },
    { t: 72, p: [-22, 8, 46], l: [0, 13, 0], fov: 32 },
    { t: 75.5, p: [20, 14, 52], l: [0, 13, 0], fov: 34 },
    { t: 78.2, p: [9, 12, 40], l: [0, 12, 0], fov: 34 },
    { t: 79.95, p: [0, 11, 22], l: [0, 11, 0], fov: 38, v: 0 },
  ];
  const rig = new CameraRig(keys);
  const m4 = new THREE.Matrix4();
  const one = new THREE.Vector3(1, 1, 1);
  const sc = new THREE.Vector3();

  const update = (t: number) => {
    let k = phases.length - 1;
    for (let j = 0; j < phases.length; j++) if (t < phases[j].t1) {
      k = j;
      break;
    }
    const sp = k === 0 ? scatter.pos : endPos[k - 1];
    const sq = k === 0 ? scatter.quat : endQ[k - 1];
    const intro = smooth(inv(50, 51.8, t));
    const outro = 1 - 0.6 * smooth(inv(78.6, 80, t));
    for (let i = 0; i < N; i++) {
      evalPhase(k, i, t, sp, sq);
      const s = (0.62 + 0.38 * (hashString("s" + i) % 100) / 100) * intro * outro;
      m4.compose(outPos, outQ, sc.copy(one).multiplyScalar(Math.max(0.0001, s)));
      cubes.setMatrixAt(i, m4);
    }
    cubes.instanceMatrix.needsUpdate = true;
    world.rotation.y = 0.0; // formations are authored in world space
    group.rotation.y = 0;
    rim.position.set(Math.cos(t * 0.4) * 40, 28, Math.sin(t * 0.4) * 40);

    // events
    sparksSeed.u.uT.value = t - 65.0;
    sparksFail.u.uT.value = t - 67.5;
    sparksBuild.u.uT.value = t - 70.0;
    const failF = Math.exp(-Math.max(0, t - 67.5) * 4.5) * (t >= 67.5 ? 1 : 0);
    const buildF = Math.exp(-Math.max(0, t - 70.0) * 3.2) * (t >= 70 ? 1 : 0);
    flashL.intensity = failF * 2600 + buildF * 1500 + (t >= 65 && t < 65.6 ? 700 * (1 - (t - 65) / 0.6) : 0);
    flashL.color.set(buildF > failF ? "#cfd1ff" : C.orange);
    const ls = inv(68.75, 70.0, t);
    scan.visible = ls > 0 && ls < 1;
    scan.position.y = ls * 20;
    (scan.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.PI * ls);
    floorMat.opacity = 0.8;

    rig.apply(ctx.camera, t);
    // shake: a hard hit at FAIL, a softer one at REBUILD and when the tower lands
    const amp = 0.9 * failF + 0.45 * buildF + 0.5 * Math.exp(-Math.max(0, t - 57.5) * 3.5) * (t >= 57.5 ? 1 : 0);
    if (amp > 0.001) {
      ctx.camera.position.x += wobble(t * 31, 1) * amp;
      ctx.camera.position.y += wobble(t * 29, 2) * amp * 0.7;
      ctx.camera.rotateZ(wobble(t * 23, 3) * amp * 0.012);
    }
  };

  return {
    a,
    b,
    group,
    update,
    grade(t, g) {
      g.bloom = 0.34 + 0.2 * Math.exp(-Math.max(0, t - 67.5) * 3) * (t >= 67.5 ? 1 : 0);
      g.vignette = 0.42;
      g.aberr = 0.008 + 0.02 * Math.exp(-Math.max(0, t - 67.5) * 5) * (t >= 67.5 ? 1 : 0);
      g.exposure = 1 - 0.18 * smooth(inv(68.75, 69.1, t)) * (1 - smooth(inv(69.7, 70.0, t)));
    },
    dispose() {
      disposeGroup(group);
    },
  };
}


