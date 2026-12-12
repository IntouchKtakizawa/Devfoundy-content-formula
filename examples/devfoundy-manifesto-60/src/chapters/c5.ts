import * as THREE from "three";
import { C } from "../../../../components/brand/tokens";
import { CameraRig, CamKey } from "../../../../components/core/camera";
import { makeDust } from "../../../../components/core/common";
import { makeNet } from "../../../../components/core/network";
import { clamp, easeInQuart, easeOutCubic, easeOutExpo, inv, mulberry32, smooth, wobble } from "../../../../components/core/math";
import { CH } from "../config";
import { Chapter, Ctx, disposeGroup, fibSphere, makeCloud, ringTexture } from "./shared";

/**
 * 05 · BEYOND TODAY (110–140 s). Three procedural worlds, three scales.
 *  A  110–122.5  a low flight down a canyon of light: shader terrain, 100 growing towers, arcs of data between them
 *  B  122.5–132.5 a connected planet: dot-matrix globe, great-circle links with travelling pulses, orbiting rings
 *  C  132.5–140  a galaxy of networks, seen from far; at 138 s it spirals into the single point that opens chapter 6
 * Every position is a function of time, so a frame renders the same wherever it is rendered.
 */
const TA = 110, TB = 122.5, TC = 132.5;
const SPEED = 36; // canyon flight, units / second
const xc = (z: number) => Math.sin(z * 0.012) * 28;

const NOISE_GLSL = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return s; }
float terrainH(vec2 xz){
  float c = sin(xz.y * 0.012) * 28.0;
  float mask = smoothstep(7.0, 70.0, abs(xz.x - c));
  float r = 1.0 - abs(2.0 * fbm(xz * 0.011) - 1.0);
  return mask * (4.0 + 78.0 * r * r);
}`;

function valueNoise3(x: number, y: number, z: number) {
  const h = (a: number, b: number, c: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h(ix, iy, iz), h(ix + 1, iy, iz), sx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), sx), sy),
    l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), sx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), sx), sy),
    sz,
  );
}

export function buildC5(ctx: Ctx): Chapter {
  const { Q } = ctx;
  const a = CH[4].a, b = CH[4].b;
  const group = new THREE.Group();
  const rnd = mulberry32(505);
  const gA = new THREE.Group(), gB = new THREE.Group(), gC = new THREE.Group();
  group.add(gA, gB, gC);

  // ═════════════════════════ A · canyon of light ═════════════════════════
  const terrainMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uWake: { value: 0 } },
    extensions: { derivatives: true } as never,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      ${NOISE_GLSL}
      void main(){ vec3 p = position; p.y = terrainH(p.xz); vW = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCam; uniform float uTime, uWake; varying vec3 vW;
      float line(float v){ float f = fract(v); float d = min(f, 1.0 - f); float w = fwidth(v) * 1.2; return 1.0 - smoothstep(0.0, w, d); }
      void main(){
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
        if (n.y < 0.0) n = -n;
        vec3 L = normalize(vec3(0.25, 0.2, -1.0));
        float sun = pow(max(dot(n, L), 0.0), 1.3);
        float sky = max(n.y, 0.0);
        vec3 base = vec3(0.045, 0.043, 0.07) + vec3(0.09, 0.10, 0.2) * sky + vec3(0.95, 0.34, 0.16) * sun * 0.55;
        float cont = line(vW.y * 0.16);
        float gridX = line(vW.x / 9.0), gridZ = line(vW.z / 9.0);
        float g = max(gridX, gridZ) * 0.35;
        float hh = clamp(vW.y / 60.0, 0.0, 1.0);
        vec3 lineCol = mix(vec3(0.98, 0.39, 0.24), vec3(0.75, 0.73, 1.0), hh);
        float pulse = 0.55 + 0.45 * sin(vW.z * 0.05 - uTime * 2.2 + vW.y * 0.2);
        vec3 col = base + lineCol * (cont * 0.9 * pulse + g * 0.45);
        float d = length(vW - uCam);
        float fog = 1.0 - exp(-pow(d / 330.0, 1.7));
        vec3 fogCol = mix(vec3(0.07, 0.06, 0.16), vec3(0.72, 0.28, 0.16), pow(clamp(1.0 - abs(vW.y - uCam.y) / 90.0, 0.0, 1.0), 4.0) * 0.55);
        gl_FragColor = vec4(mix(col, fogCol, fog), 1.0);
      }`,
  });
  const tGeo = new THREE.PlaneGeometry(620, 760, 240, 300);
  tGeo.rotateX(-Math.PI / 2);
  tGeo.translate(0, 0, -250);
  const terrain = new THREE.Mesh(tGeo, terrainMat);
  terrain.frustumCulled = false;
  gA.add(terrain);

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uSun: { value: 1 } },
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vD; uniform float uSun;
      float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 d = normalize(vD);
        float y = d.y;
        vec3 S = normalize(vec3(0.05, 0.075, -1.0));
        vec3 zen = mix(vec3(0.02, 0.02, 0.05), vec3(0.08, 0.07, 0.24), smoothstep(0.0, 0.55, y));
        float band = exp(-abs(y - 0.02) * 9.0);
        vec3 col = zen + vec3(0.95, 0.36, 0.18) * band * 0.38 * uSun + vec3(0.2, 0.2, 0.6) * band * 0.2;
        float sd = max(dot(d, S), 0.0);
        col += vec3(1.0, 0.62, 0.38) * (pow(sd, 120.0) * 2.2 + pow(sd, 10.0) * 0.45) * uSun;
        vec3 cell = floor(d * 170.0);
        float st = step(0.9965, h3(cell)) * smoothstep(0.06, 0.4, y);
        col += vec3(0.85, 0.85, 1.0) * st * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 16), skyMat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  gA.add(sky);

  // towers lining the canyon floor, growing before the camera reaches them
  const towers: { z: number; x: number; h: number; w: number; arrive: number }[] = [];
  for (let z = 30; z > -430; z -= 8.5 + rnd() * 4) {
    for (const side of [-1, 1]) {
      if (rnd() < 0.12) continue;
      towers.push({ z, x: xc(z) + side * (4.6 + rnd() * 3.4), h: 7 + Math.pow(rnd(), 1.8) * 46, w: 0.5 + rnd() * 0.9, arrive: TA + (50 - z) / SPEED });
    }
  }
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x1b1a24, roughness: 0.25, metalness: 0.85, envMap: ctx.env, envMapIntensity: 1.0, emissive: new THREE.Color(C.blue), emissiveIntensity: 0.25 });
  const tw = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), towerMat, towers.length);
  const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(C.orange).multiplyScalar(2.2), toneMapped: false });
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), capMat, towers.length);
  tw.frustumCulled = caps.frustumCulled = false;
  gA.add(tw, caps);
  // arcs of data between neighbouring towers
  const arcEdges: [THREE.Vector3, THREE.Vector3][] = [];
  const topOf = (i: number) => new THREE.Vector3(towers[i].x, towers[i].h, towers[i].z);
  for (let i = 0; i < towers.length - 2; i++) {
    for (const j of [i + 1, i + 2]) {
      if (rnd() < 0.5) continue;
      const p0 = topOf(i), p1 = topOf(j);
      let prev = p0;
      for (let s = 1; s <= 7; s++) {
        const u = s / 7;
        const p = p0.clone().lerp(p1, u);
        p.y += Math.sin(Math.PI * u) * (3 + p0.distanceTo(p1) * 0.22);
        arcEdges.push([prev, p]);
        prev = p;
      }
    }
  }
  const arcs = makeNet(arcEdges, { color: C.blueLight, width: 1.4 * Q, opacity: 0.8, pulseColor: C.orange, pulseSize: 0.55 * Q, pulseEvery: 3, seed: 15, resolution: [ctx.W, ctx.H] });
  gA.add(arcs.group);
  const dustA = makeDust({ count: 2500, box: [-60, 60, 0, 60, -440, 60], size: 5, seed: 44, color: "#ffd0b8", drift: 0.8 });
  (dustA.material as THREE.ShaderMaterial).uniforms.uRes.value = ctx.H;
  gA.add(dustA);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.orange), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, fog: false }));
  sunSprite.scale.set(900, 400, 1);
  gA.add(sunSprite);
  const lightA = new THREE.DirectionalLight(0xffc9a8, 1.6);
  lightA.position.set(0.2, 0.25, -1).multiplyScalar(100);
  gA.add(lightA, new THREE.AmbientLight(0x3a3a7a, 0.7));

  // flight path along the canyon
  const keysA: CamKey[] = [];
  for (let t = TA; t <= TB - 0.2 + 1e-6; t += 1.1) {
    const z = 50 - SPEED * (t - TA);
    const z2 = z - 70;
    const alt = 12 + 7 * smooth(inv(TB - 4.5, TB - 0.2, t)) + 3 * Math.sin((t - TA) * 0.7);
    keysA.push({ t, p: [xc(z) + Math.sin((t - TA) * 0.8) * 2.4, alt, z], l: [xc(z2), alt * 0.6 + 4 + 14 * smooth(inv(TB - 3, TB, t)), z2], fov: 52 + 6 * Math.sin((t - TA) * 0.5), roll: (xc(z2) - xc(z)) * 0.012 });
  }
  const rigA = new CameraRig(keysA);

  // ═════════════════════════ B · the connected planet ═════════════════════════
  const RG = 30;
  const landPts: number[] = [], seaPts: number[] = [];
  const fs = fibSphere(70000, RG, 0.0, 3);
  for (let i = 0; i < fs.length; i += 3) {
    const x = fs[i], y = fs[i + 1], z = fs[i + 2];
    const n = valueNoise3(x * 0.09 + 3, y * 0.09 + 7, z * 0.09 + 1) * 0.6 + valueNoise3(x * 0.2, y * 0.2, z * 0.2) * 0.4;
    (n > 0.5 ? landPts : seaPts).push(x, y, z);
  }
  const land = makeCloud({ pos: Float32Array.from(landPts), seed: 61, size: 20, colA: C.cream, colB: C.blueLight, Q });
  const sea = makeCloud({ pos: Float32Array.from(seaPts.filter((_, i) => i % 9 < 3)), seed: 62, size: 13, colA: "#5258e0", colB: C.blueLight, Q });
  land.u.uGain.value = 2.8;
  sea.u.uGain.value = 1.6;
  gB.add(land.points, sea.points);
  const occluder = new THREE.Mesh(new THREE.SphereGeometry(RG * 0.985, 48, 32), new THREE.MeshBasicMaterial({ color: 0x050508 }));
  gB.add(occluder);
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(RG * 1.07, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `varying vec3 vN, vV; void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 3.2); gl_FragColor = vec4(vec3(0.35, 0.4, 1.0) * f * 0.3, 1.0); }`,
    }),
  );
  gB.add(atmo);
  // great-circle links between random land points
  const lp = (i: number) => new THREE.Vector3(landPts[i * 3], landPts[i * 3 + 1], landPts[i * 3 + 2]);
  const nLand = landPts.length / 3;
  const links: [THREE.Vector3, THREE.Vector3][] = [];
  const cityPos: number[] = [];
  for (let k = 0; k < 90; k++) {
    const A = lp(Math.floor(rnd() * nLand)), B = lp(Math.floor(rnd() * nLand));
    const ang = A.angleTo(B);
    if (ang < 0.5) continue;
    cityPos.push(A.x, A.y, A.z, B.x, B.y, B.z);
    let prev = A.clone();
    for (let s = 1; s <= 26; s++) {
      const u = s / 26;
      const p = A.clone().normalize().lerp(B.clone().normalize(), u).normalize().multiplyScalar(RG * (1.003 + Math.sin(Math.PI * u) * (0.05 + ang * 0.2)));
      links.push([prev, p]);
      prev = p;
    }
  }
  const linkNet = makeNet(links, { color: C.orangeSoft, width: 1.5 * Q, opacity: 0.75, pulseColor: "#ffffff", pulseSize: 0.5 * Q, pulseEvery: 6, seed: 22, resolution: [ctx.W, ctx.H] });
  gB.add(linkNet.group);
  const cities = makeCloud({ pos: Float32Array.from(cityPos), seed: 63, size: 9, colA: C.orange, colB: C.orangeSoft, Q });
  cities.u.uGain.value = 3.2;
  gB.add(cities.points);
  // orbital rings and satellites
  const ringsB: THREE.Mesh[] = [];
  const sats: { m: THREE.Mesh; r: number; tilt: THREE.Euler; sp: number; ph: number }[] = [];
  [[40, 0.5, 0.1], [47, -0.9, 0.5], [54, 1.3, -0.4]].forEach(([r, tx, tz], i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 6, 180), new THREE.MeshBasicMaterial({ color: new THREE.Color(C.blueLight).multiplyScalar(1.4), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.rotation.set(tx, 0, tz);
    gB.add(m);
    ringsB.push(m);
    for (let s = 0; s < 12; s++) {
      const sm = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: 0xcfcde0, roughness: 0.25, metalness: 0.9, envMap: ctx.env, emissive: new THREE.Color(C.orange), emissiveIntensity: 0.4 }));
      gB.add(sm);
      sats.push({ m: sm, r, tilt: m.rotation.clone(), sp: 0.12 + i * 0.03, ph: (s / 12) * Math.PI * 2 });
    }
  });
  gB.add(new THREE.DirectionalLight(0xffffff, 2.4), new THREE.AmbientLight(0x404070, 0.8));
  const dustB = makeDust({ count: 1600, box: [-120, 120, -80, 80, -120, 120], size: 4, seed: 70, color: "#b8bbff", drift: 0.5 });
  (dustB.material as THREE.ShaderMaterial).uniforms.uRes.value = ctx.H;
  gB.add(dustB);
  const keysB: CamKey[] = [
    { t: TB, p: [74, 18, 96], l: [0, 0, 0], fov: 36 },
    { t: 125, p: [34, 6, 70], l: [0, 4, 0], fov: 34 },
    { t: 127.6, p: [-16, 14, 50], l: [-6, 6, 0], fov: 40, roll: 0.03 },
    { t: 130, p: [-52, 10, 20], l: [0, 0, 0], fov: 38, roll: -0.03 },
    { t: 132.45, p: [-76, 26, -26], l: [0, 0, 0], fov: 36, v: 0.5 },
  ];
  const rigB = new CameraRig(keysB);

  // ═════════════════════════ C · a galaxy of networks ═════════════════════════
  const NG = 90000;
  const gal = new Float32Array(NG * 3);
  const g1 = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.9;
  for (let i = 0; i < NG; i++) {
    if (i < 14000) {
      const r = Math.abs(g1()) * 14;
      const o = [g1() * 9, g1() * 5, g1() * 9];
      gal.set([o[0] + Math.cos(i) * r * 0.3, o[1], o[2] + Math.sin(i) * r * 0.3], i * 3);
    } else {
      const arm = i % 2;
      const r = 8 + Math.pow(rnd(), 0.75) * 118;
      const th = r * 0.052 + arm * Math.PI + g1() * (0.5 / (1 + r * 0.02));
      gal.set([Math.cos(th) * r, g1() * Math.max(0.6, 3.2 - r * 0.02), Math.sin(th) * r], i * 3);
    }
  }
  const galaxy = makeCloud({ pos: gal, seed: 81, size: 17, colA: C.orange, colB: C.blueLight, Q, fog: 0.0006, reveal: 0 });
  galaxy.u.uRevealEdge.value = 30;
  galaxy.u.uGain.value = 3.4;
  gC.add(galaxy.points);
  const gNodes: THREE.Vector3[] = [];
  for (let i = 0; i < 520; i++) {
    const k = 14000 + Math.floor(rnd() * (NG - 14000));
    if (Math.hypot(gal[k * 3], gal[k * 3 + 2]) > 18) gNodes.push(new THREE.Vector3(gal[k * 3], gal[k * 3 + 1], gal[k * 3 + 2]));
  }
  const gEdges: [THREE.Vector3, THREE.Vector3][] = [];
  gNodes.forEach((p, i) => {
    let n = 0;
    for (let j = i + 1; j < gNodes.length && n < 3; j++) if (p.distanceTo(gNodes[j]) < 15) {
      gEdges.push([p, gNodes[j]]);
      n++;
    }
  });
  const gNet = makeNet(gEdges, { color: C.blueLight, width: 1.3 * Q, opacity: 0.75, pulseColor: C.orange, pulseSize: 0.7 * Q, pulseEvery: 2, seed: 33, resolution: [ctx.W, ctx.H] });
  gC.add(gNet.group);
  const gNodeCloud = makeCloud({ pos: Float32Array.from(gNodes.flatMap((v) => [v.x, v.y, v.z])), seed: 82, size: 26, colA: C.cream, colB: C.orangeSoft, Q, fog: 0.0006, reveal: 0 });
  gNodeCloud.u.uRevealEdge.value = 30;
  gNodeCloud.u.uGain.value = 3.2;
  gC.add(gNodeCloud.points);
  const dustC = makeDust({ count: 3000, box: [-180, 180, -60, 60, -180, 180], size: 4, seed: 88, color: "#c8c6ff", drift: 0.3 });
  (dustC.material as THREE.ShaderMaterial).uniforms.uRes.value = ctx.H;
  gC.add(dustC);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glow, color: new THREE.Color(C.orangeSoft), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  gC.add(core);
  const keysC: CamKey[] = [
    { t: TC, p: [-72, 10, 72], l: [0, 0, 0], fov: 44, roll: 0.05 },
    { t: 135, p: [-10, 52, 108], l: [0, 0, 0], fov: 40, roll: 0 },
    { t: 137.2, p: [14, 74, 92], l: [0, 0, 0], fov: 38, roll: -0.03 },
    { t: 139, p: [4, 50, 76], l: [0, 0, 0], fov: 32 },
    { t: 139.95, p: [0, 0.3, 30], l: [0, 0.3, 0], fov: 30, roll: 0, v: 0 },
  ];
  const rigC = new CameraRig(keysC);

  const ringS = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture(), color: new THREE.Color(C.cream), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  group.add(ringS);

  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(), tp = new THREE.Vector3();

  const update = (t: number) => {
    gA.visible = t < TB;
    gB.visible = t >= TB && t < TC;
    gC.visible = t >= TC;
    ringS.visible = false;
    const cam = ctx.camera;
    if (t < TB) {
      for (let i = 0; i < towers.length; i++) {
        const T = towers[i];
        const g = easeOutExpo(inv(T.arrive - 4.5, T.arrive - 0.5, t));
        const h = Math.max(0.001, T.h * g);
        m4.compose(tp.set(T.x, h / 2, T.z), q0, sc.set(T.w, h, T.w));
        tw.setMatrixAt(i, m4);
        m4.compose(tp.set(T.x, h + 0.3, T.z), q0, sc.set(T.w * 1.25, 0.7, T.w * 1.25));
        caps.setMatrixAt(i, m4);
      }
      tw.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
      arcs.setReveal(1);
      arcs.setOpacity(smooth(inv(TA + 1, TA + 4, t)));
      arcs.setTime(t);
      rigA.apply(cam, t);
      terrainMat.uniforms.uTime.value = t;
      terrainMat.uniforms.uCam.value.copy(cam.position);
      sky.position.copy(cam.position);
      sunSprite.position.set(cam.position.x * 0.9, cam.position.y + 40, cam.position.z - 900);
    } else if (t < TC) {
      const u = t - TB;
      gB.rotation.y = u * 0.045 + 0.4;
      const reveal = smooth(inv(TB, TB + 1.6, t));
      for (const c of [land, sea, cities]) {
        c.u.uTime.value = t;
        c.u.uOpacity.value = reveal;
      }
      linkNet.setReveal(smooth(inv(TB + 0.6, TB + 5, t)));
      linkNet.setOpacity(reveal);
      linkNet.setTime(t);
      ringsB.forEach((m) => (m.visible = reveal > 0.2));
      for (const s of sats) {
        const an = s.ph + t * s.sp;
        tp.set(Math.cos(an) * s.r, 0, Math.sin(an) * s.r).applyEuler(s.tilt);
        s.m.position.copy(tp);
        s.m.rotation.set(an, an * 0.7, 0);
        s.m.visible = reveal > 0.2;
      }
      rigB.apply(cam, t);
    } else {
      const R = 4 + 140 * easeOutCubic(inv(TC, TC + 3.5, t));
      const pull = easeInQuart(inv(138.0, 139.95, t));
      for (const c of [galaxy, gNodeCloud]) {
        c.u.uTime.value = t;
        c.u.uReveal.value = R;
        c.u.uPull.value = pull;
        c.u.uOpacity.value = 1 - smooth(inv(139.5, 139.97, t));
      }
      gC.rotation.y = (t - TC) * 0.035;
      gNet.setReveal(smooth(inv(TC + 0.5, TC + 4.5, t)));
      gNet.setOpacity(1 - smooth(inv(138.6, 139.6, t)));
      gNet.setTime(t);
      const ns = Math.max(0.001, 1 - Math.pow(pull, 1.3));
      gNet.group.scale.setScalar(ns);
      const gl = smooth(inv(138.8, 139.95, t));
      (core.material as THREE.SpriteMaterial).opacity = 0.2 * smooth(inv(TC, TC + 2, t)) * (1 - gl) + 0.9 * gl;
      core.scale.setScalar(8 * (1 - gl) + 1.5 * gl);
      rigC.apply(cam, t);
      cam.position.x += wobble(t * 0.6) * 0.4 * (1 - smooth(inv(139, 139.9, t)));
    }
    // shockwave on the two hand-offs
    for (const [tt, col] of [[TB, 0xffd0b8], [TC, 0xc0bbff]] as [number, number][]) {
      const rt = (t - tt) / 1.4;
      if (rt > 0 && rt < 1) {
        ringS.visible = true;
        (ringS.material as THREE.SpriteMaterial).color.setHex(col);
        (ringS.material as THREE.SpriteMaterial).opacity = (1 - rt) * 0.8;
        const d = 3;
        ringS.position.copy(cam.position).add(new THREE.Vector3(0, 0, -d).applyQuaternion(cam.quaternion));
        ringS.scale.setScalar(d * 2.4 * easeOutExpo(rt));
      }
    }
  };

  return {
    a,
    b,
    group,
    update,
    grade(t, g) {
      if (t < TB) {
        g.bloom = 0.5;
        g.vignette = 0.45;
        g.exposure = 1.0;
        g.aberr = 0.01;
      } else if (t < TC) {
        g.bloom = 0.5;
        g.vignette = 0.4;
      } else {
        g.bloom = 0.55 + 0.25 * smooth(inv(138.8, 139.95, t));
        g.vignette = 0.42;
      }
    },
    dispose() {
      disposeGroup(group);
    },
  };
}
