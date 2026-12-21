import React from "react";
import * as THREE from "three";
import { C, SCHOOL } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes, col } from "../kit/stage";
import { backdrop, labelSprite, liveLabel, track, Kin } from "../kit/props/film-e-common";
import { AMBER, brass, digitSlab, gearGeometry, hash01, knob, lcgDigits, lock, shadowHand } from "../kit/props/film-e-gears";
import script from "../scripts/s026.json";

const ACCENT = SCHOOL.professional; // #f2c36b
const sc = script as unknown as Script;
const timing = getTiming(sc);
const SEED = 42;
const DIG = lcgDigits(SEED, 12);
const OTHER = lcgDigits(9071, 12);
const RATE = 0.19
const N = 12;
const A_SEED = Math.PI * 2 + 0.9;

function warmWorld(ctx: ShotCtx, g: THREE.Group, bgSeed = 1) {
  g.add(new THREE.AmbientLight(0xffe2b0, 0.3));
  const key = new THREE.DirectionalLight(0xffd9a0, 1.9); key.position.set(4, 8, 7); g.add(key);
  const l1 = new THREE.PointLight(0xffb454, 70, 40, 1.5); l1.position.set(-5, 5, 4); g.add(l1);
  const l2 = new THREE.PointLight(0xff8a3c, 45, 40, 1.6); l2.position.set(5, 1, 3); g.add(l2);
  const back = backdrop("#1d120a", "#050302", "#c98a3a", 0.45, 150, 90, 0.45); back.position.set(0, 14, -40); g.add(back);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(16, 96), new THREE.MeshStandardMaterial({ color: "#20150a", metalness: 1, roughness: 0.34, envMap: ctx.env, envMapIntensity: 0.28 }));
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  // far gear silhouettes for depth
  const far: THREE.Mesh[] = [];
  [[-7, 6, -16, 5.5, 18], [6.5, 1.5, -19, 7.5, 24], [-1, 9, -22, 6, 20]].forEach(([x, y, z, r, n], i) => {
    const m = new THREE.Mesh(gearGeometry(n, r, 0.8, { holes: 5 }), new THREE.MeshStandardMaterial({ color: "#3a2a14", metalness: 0.9, roughness: 0.5, envMap: ctx.env, envMapIntensity: 0.6 })); m.position.set(x, y, z); m.userData.i = i; g.add(m); far.push(m);
  });
  const m = motes(140, [18, 9, 14], "#ffd99a", 31 + bgSeed, 0.06); m.points.position.y = 3; g.add(m.points);
  return { far, motes: m };
}

function tickWorld(w: ReturnType<typeof warmWorld>, abs: number) { w.far.forEach((f, i) => (f.rotation.z = abs * (0.04 + i * 0.015) * (i % 2 ? -1 : 1))); w.motes.update(abs); }

/** Planetary gear train; angle drives the sun, carrier and planets consistently (ring fixed). */
function planetary(env: THREE.Texture) {
  const g = new THREE.Group(); const m = brass(env, "#b98a3d", 0.3), dark = brass(env, "#7d5a26", 0.4);
  const ring = new THREE.Mesh(gearGeometry(36, 1.8, 0.34, { inner: true }), dark); g.add(ring);
  const sun = new THREE.Mesh(gearGeometry(12, 0.6, 0.3, { holes: 4, bore: 0.1 }), brass(env, "#d3a24c", 0.26)); sun.position.z = 0.02; g.add(sun);
  const carrier = new THREE.Group(); carrier.position.z = -0.24; g.add(carrier);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.08, 64), brass(env, "#4a3719", 0.5)); plate.rotation.x = Math.PI / 2; carrier.add(plate);
  const planets: THREE.Mesh[] = [];
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3; const p = new THREE.Mesh(gearGeometry(12, 0.6, 0.3, { holes: 4, bore: 0.08 }), m); p.position.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.26); carrier.add(p); planets.push(p);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 16), brass(env, "#e6c777", 0.2)); pin.rotation.x = Math.PI / 2; pin.position.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.2); carrier.add(pin);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.6, 24), brass(env, "#e6c777", 0.2)); hub.rotation.x = Math.PI / 2; hub.position.z = 0.1; g.add(hub);
  const glow = glowSprite(ACCENT, 6, 0.28); glow.position.z = -0.6; g.add(glow);
  const set = (ths: number) => {
    const thc = ths / 4; sun.rotation.z = ths; carrier.rotation.z = thc;
    planets.forEach((p) => { p.rotation.z = -(ths - thc) * 1 + Math.PI / 12; });
  };
  return { group: g, set };
}

const gearAngle = (T: Timeline, abs: number) => { const u = Math.max(0, abs - T.sentence(1).s); return 1.0 * (u * u) / (u + 1.5); };

function machine(ctx: ShotCtx, cam: ShotInstance["cam"], o: { coin?: boolean; loop?: boolean } = {}): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const w = warmWorld(ctx, g, 1);
  const s = (i: number) => T.sentence(i);
  const train = planetary(ctx.env); train.group.position.set(0, 3.7, 0); train.group.scale.setScalar(0.5); g.add(train.group);
  const kn = knob(ctx.env); kn.group.position.set(-1.2, 2.0, 0.2); kn.group.scale.setScalar(0.75); g.add(kn.group);
  const seedLbl = liveLabel(1.9, [560, 130], { size: 78, color: ACCENT, weight: 800, bg: "rgba(12,7,3,.85)", border: ACCENT, borderW: 5, glow: ACCENT, letter: 4 }); seedLbl.mesh.position.set(0.3, 2.0, 0.2); g.add(seedLbl.mesh);
  const s1 = digitSlab(ctx.env, 2.7, "RUN 1"), s2 = digitSlab(ctx.env, 2.7, "RUN 2");
  s1.group.position.set(0, 1.25, 0.2); s2.group.position.set(0, 0.6, 0.2); g.add(s1.group, s2.group);
  const sg = glowSprite(ACCENT, 5.2, 0.25); sg.position.set(0, 0.95, -0.2); g.add(sg);
  // coin on a plate
  const cg = new THREE.Group(); cg.position.set(0, 0.07, 2.3);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.1, 64), brass(ctx.env, "#8a6428", 0.3));
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.09, 64), brass(ctx.env, "#c9a24a", 0.38)); coin.position.y = 0.09;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.025, 8, 64), brass(ctx.env, "#e0bc66", 0.4)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.13;
  cg.add(plate, coin, rim); cg.visible = !!o.coin; g.add(cg);
  const spot = new THREE.SpotLight(0xffe0a8, 90, 20, 0.5, 0.8, 1.4); spot.position.set(0, 7, 5); spot.target.position.set(0, 2.2, 0); g.add(spot, spot.target);

  return {
    group: g, cam,
    update: (_l, abs) => {
      tickWorld(w, abs);
      train.set(gearAngle(T, abs));
      if (o.coin) { const k = 1 - smooth(inv(s(1).s, s(1).s + 0.9, abs)); cg.visible = k > 0.01; cg.scale.setScalar(Math.max(0.001, k)); }
      seedLbl.mesh.visible = abs > s(1).s + 1.5;
      // seed knob + label
      const a = track(abs, [[0, 0], [s(2).s + 0.5, 0], [s(2).s + 1.3, A_SEED], [s(3).s + 0.1, A_SEED], [s(3).s + 0.55, 0], [s(3).s + 0.6, 0], [s(3).s + 1.1, A_SEED], [T.total, A_SEED]]);
      kn.set(a); const set42 = (abs > s(2).s + 1.2 && abs < s(3).s + 0.3) || abs > s(3).s + 1.0; seedLbl.repaint(set42 ? "SEED  42" : "SEED  --");
      // run 1
      const t2 = s(2).s + 1.4;
      if (abs < t2) { if (abs > s(1).s + 0.3) s1.paint(DIG, N, { scramble: Math.floor(abs * 14) }); else s1.paint(DIG, 0); }
      else { const n = Math.min(N, Math.floor((abs - t2) / RATE) + 1); s1.paint(DIG, n, { flash: o.loop ? Math.floor(abs * 3) % N : abs > s(3).s ? Math.min(N - 1, Math.floor((abs - (s(3).s + 1.2)) / RATE)) : n < N ? n - 1 : undefined }); }
      s2.group.visible = abs >= s(3).s + 0.1 || !!o.loop; sg.visible = s2.group.visible;
      const t3 = s(3).s + 1.2; const n2 = abs < t3 ? 0 : Math.min(N, Math.floor((abs - t3) / RATE) + 1);
      s2.paint(DIG, n2, { flash: o.loop ? Math.floor(abs * 3) % N : n2 > 0 && n2 < N ? n2 - 1 : undefined });
    },
  };
}

/** Sentence 4: a bug-replay tick strip run twice, and a terrain rebuilt from the same seed. */
function uses(ctx: ShotCtx, cam: ShotInstance["cam"]): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const w = warmWorld(ctx, g, 2); const s4 = T.sentence(4).s;
  const N = 44; const geo = new THREE.PlaneGeometry(3.4, 3.4, N, N); geo.rotateX(-Math.PI / 2);
  const noise = (x: number, z: number) => { const f = (a: number, b: number) => hash01(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(SEED, 83492791)); const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz); const a = f(ix, iz), b = f(ix + 1, iz), c = f(ix, iz + 1), d = f(ix + 1, iz + 1); return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sz; };
  const pos = geo.attributes.position as THREE.BufferAttribute; const H: number[] = []; const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); const h = noise(x * 1.5 + 8, z * 1.5 + 8) * 0.8 + noise(x * 3.3 + 3, z * 3.3 + 3) * 0.35 - 0.2; H.push(Math.max(0, h) * 1.35); }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const ter = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, envMap: ctx.env, envMapIntensity: 0.6, side: THREE.DoubleSide }));
  const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col(ACCENT), wireframe: true, transparent: true, opacity: 0.22, toneMapped: false }));
  const tg = new THREE.Group(); tg.add(ter, wire); tg.position.set(0, 3.0, 0); g.add(tg);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 0.12, 64), brass(ctx.env, "#6d5028", 0.35)); base.position.set(0, 2.9, 0); g.add(base);
  const lab = labelSprite("seed 42", 1.5, [420, 130], { size: 70, color: ACCENT, weight: 800, bg: "rgba(12,7,3,.85)", border: ACCENT, borderW: 5 }); lab.position.set(0, 4.55, 0); g.add(lab);
  // tick strips
  const mkStrip = (tag: string, y: number) => {
    const px: [number, number] = [1200, 200]; const c = document.createElement("canvas"); c.width = px[0]; c.height = px[1]; const x = c.getContext("2d")!;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4 * 200 / 1200), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); mesh.position.set(0, y, 0.3); g.add(mesh);
    let last = -2;
    const paint = (p: number, bugHit: boolean) => {
      const key = Math.round(p * 60) * 2 + (bugHit ? 1 : 0); if (key === last) return; last = key;
      x.clearRect(0, 0, px[0], px[1]); x.fillStyle = "rgba(12,7,3,.88)"; x.beginPath(); x.roundRect(4, 4, px[0] - 8, px[1] - 8, 26); x.fill(); x.strokeStyle = bugHit ? "#ff6a4a" : ACCENT; x.lineWidth = 5; x.stroke();
      x.fillStyle = "rgba(242,195,107,.6)"; x.font = "700 30px Helvetica, Arial, sans-serif"; x.textAlign = "left"; x.fillText(tag, 36, 48);
      const M = 52; for (let i = 0; i < M; i++) { const hh = 20 + hash01(i * 17 + SEED) * 50; const xx = 40 + i * ((px[0] - 80) / M); const on = i / M <= p; x.fillStyle = i === 37 ? (p > 37 / M ? "#ff6a4a" : "rgba(255,106,74,.35)") : on ? ACCENT : "rgba(242,195,107,.22)"; x.fillRect(xx, 120 - hh / 2 + 12, 9, hh); }
      tex.needsUpdate = true;
    };
    return { mesh, paint };
  };
  const A = mkStrip("RUN 1", 1.45), B = mkStrip("REPLAY", 0.5);
  const m = w; void m;
  const sweep = (abs: number, a: number, b: number) => inv(a, b, abs);
  return {
    group: g, cam,
    update: (_l, abs) => {
      tickWorld(w, abs); const l = abs - s4;
      const p = track(l, [[0, 0], [0.3, 0], [1.7, 1], [3.0, 1], [3.8, 0], [4.2, 0], [5.3, 1], [9, 1]]);
      for (let i = 0; i < pos.count; i++) { const h = H[i] * p; pos.setY(i, h); const k = Math.min(1, h / 1.1); cols[i * 3] = 0.25 + 0.7 * k; cols[i * 3 + 1] = 0.16 + 0.6 * k * k; cols[i * 3 + 2] = 0.06 + 0.25 * k * k * k; }
      pos.needsUpdate = true; (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true; geo.computeVertexNormals();
      tg.rotation.y = 0.5 + abs * 0.22; tg.rotation.x = 0.12;
      const pa = sweep(l, 0.3, 2.4), pb = sweep(l, 2.2, 4.4);
      A.paint(pa, pa > 37 / 52 && pa < 0.85); B.paint(pb, pb > 37 / 52 && pb < 0.85);
      lab.visible = l > 0.3; (lab.material as THREE.SpriteMaterial).opacity = easeOutCubic(inv(0.3, 0.8, l));
    },
  };
}

/** Sentences 5 and 6: prediction attempt on a plain lock, then on a sturdy lock fed by a chaotic source. */
function attack(ctx: ShotCtx, cam: ShotInstance["cam"], secure: boolean): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); const w = warmWorld(ctx, g, secure ? 4 : 3); const sI = secure ? 6 : 5; const s0 = T.sentence(sI).s;
  const lk = lock(ctx.env, secure); lk.group.position.set(secure ? 0.9 : 0, secure ? 3.35 : 3.75, 0); g.add(lk.group);
  const kn = knob(ctx.env); kn.group.position.set(-1.3, 2.55, 0.2); kn.group.scale.setScalar(0.8); if (!secure) g.add(kn.group);
  const lbl = liveLabel(1.9, [560, 130], { size: 78, color: ACCENT, weight: 800, bg: "rgba(12,7,3,.85)", border: ACCENT, borderW: 5, glow: ACCENT, letter: 4 }); lbl.mesh.position.set(0.35, 2.55, 0.2); if (!secure) { g.add(lbl.mesh); lbl.repaint("SEED  42"); }
  const real = digitSlab(ctx.env, 3.0, secure ? "SECURE SOURCE" : "OUTPUT"); real.group.position.set(0, 0.95, 0.2); g.add(real.group);
  const ghost = digitSlab(ctx.env, 3.0, "PREDICTED", "#d9684a"); ghost.group.position.set(0, 1.65, 0.2); g.add(ghost.group);
  const hand = shadowHand(); hand.group.position.set(3.4, 2.55, 0.35); g.add(hand.group);
  const redFlash = glowSprite("#ff3a2a", 4.5, 0); redFlash.position.set(0, 1.65, 0.4); g.add(redFlash);
  // chaotic source
  const NP = 46; const src = new THREE.Group(); src.position.set(-1.75, 3.0, 0.1); const sp: THREE.Sprite[] = [];
  if (secure) {
    const pal = ["#ffffff", "#ffd98a", "#8fb7ef", "#f398aa", "#c7db7b"];
    for (let i = 0; i < NP; i++) { const s = glowSprite(pal[i % pal.length], 0.45, 0.9); src.add(s); sp.push(s); }
    g.add(src);
    const pts = [new THREE.Vector3(-1.5, 2.95, 0.1), new THREE.Vector3(-0.9, 2.65, 0.15), new THREE.Vector3(-0.2, 3.2, 0.1), new THREE.Vector3(0.15, 3.35, 0.1)];
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 8), new THREE.MeshBasicMaterial({ color: col(ACCENT), toneMapped: false })); g.add(tube);
  }
  return {
    group: g, cam,
    update: (_l, abs) => {
      tickWorld(w, abs); const l = abs - s0;
      const rate = 0.17, t0 = 0.5; const n = abs < s0 + t0 ? 0 : Math.min(N, Math.floor((l - t0) / rate) + 1);
      const realD = secure ? OTHER : DIG;
      real.paint(realD, n, { flash: n > 0 && n < N ? n - 1 : undefined });
      // ghost: ahead of the real digits when predictable; wrong when secure
      const reach = track(l, [[0, 0], [0.9, 0], [2.0, 1], [secure ? 2.4 : 9, 1]]);
      const gShown = secure ? (l > 2.2 ? Math.min(N, n + 3) : 0) : (l > 1.8 ? Math.min(N, n + 8) : 0);
      ghost.paint(secure ? DIG : DIG, gShown, { wrong: secure });
      ghost.group.visible = (secure ? l > 2.0 : l > 1.6);
      // hand
      const hx = secure ? track(l, [[0, 4.2], [1.6, 1.8], [2.3, 1.8], [3.0, 5.0], [9, 5.0]]) : track(l, [[0, 4.2], [1.4, 1.5], [9, 1.5]]);
      hand.group.position.x = hx; const curl = 0.25 * Math.sin(abs * 5); hand.fingers.forEach((f, i) => (f.rotation.z = curl * (i % 2 ? 1 : -1) * (secure && l > 2.3 ? 3 : 1)));
      const vanish = secure ? 1 - smooth(inv(2.4, 3.4, l)) : 1; hand.group.scale.setScalar(Math.max(0.001, vanish)); hand.group.visible = vanish > 0.01 && abs > s0 - 0.05;
      if (!secure) { kn.set(reach * 0.5); (lk.led.material as THREE.MeshBasicMaterial).color.set(l > 2.4 ? "#ff3a2a" : ACCENT); }
      else {
        sp.forEach((p, i) => { const k = Math.floor(abs * 22); const hx2 = hash01(k * 13 + i * 5), hy = hash01(k * 7 + i * 11), hz = hash01(k * 3 + i * 17); p.position.set((hx2 - 0.5) * 1.3, (hy - 0.5) * 1.1, (hz - 0.5) * 0.7); (p.material as THREE.SpriteMaterial).opacity = 0.3 + 0.7 * hash01(k * 29 + i); p.scale.setScalar(0.25 + 0.5 * hash01(k * 31 + i * 3)); });
        (lk.led.material as THREE.MeshBasicMaterial).color.set(ACCENT);
        (redFlash.material as THREE.SpriteMaterial).opacity = 0.9 * Math.max(0, 1 - Math.abs(l - 2.6) / 0.35);
      }
    },
  };
}

export const film: FilmDef = {
  id: "s026", date: "2027-01-26", slug: "Computers-Cannot-Be-Random", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 88, root: 38, mode: "minor", seed: 2601, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const d = (a: number, b: number) => T.end(b) - T.start(a);
    const w = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
    const WL: [number, number, number] = [0, 1.25, 0];
    return [
      { id: "coin", start: 0, end: T.start(2), build: (c) => machine(c, [{ t: 0, p: w(0.8, 2.8, 11.5), l: [0, -0.8, 2.3], fov: 28 }, { t: 2.0, p: w(0.4, 2.4, 10.2), l: [0, -0.8, 2.3], fov: 28, v: 0.3 }, { t: 3.4, p: w(0.9, 3.6, 4.4), l: [0.4, 3.7, 0], fov: 28, v: 0.3 }, { t: 5.3, p: w(0.6, 3.4, 5.0), l: [0.2, 3.5, 0], fov: 28, v: 0.3 }, { t: d(0, 1) - 0.2, p: w(0, 2.0, 16.5), l: WL, fov: 31, v: 0.3 }], { coin: true }) },
      { id: "seed", start: T.start(2), end: T.start(3), trans: "pulse", build: (c) => machine(c, [{ t: 0, p: w(-3.2, 3.0, 11), l: [-0.2, 1.9, 0], fov: 31 }, { t: d(2, 2), p: w(2.2, 2.4, 11.5), l: [0, 1.8, 0], fov: 31, v: 0.6 }]) },
      { id: "replay", start: T.start(3), end: T.start(4), trans: "whip", build: (c) => machine(c, [{ t: 0, p: w(2.4, 1.8, 11.5), l: [0, 1.5, 0], fov: 31 }, { t: d(3, 3), p: w(-1.5, 1.4, 10), l: [0, 1.3, 0], fov: 31, v: 0.5 }]) },
      { id: "uses", start: T.start(4), end: T.start(5), trans: "flash", build: (c) => uses(c, [{ t: 0, p: w(0, 3.8, 14), l: [0, 1.7, 0], fov: 32 }, { t: d(4, 4), p: w(0.8, 3.2, 12.5), l: [0, 1.6, 0], fov: 32, v: 0.5 }]) },
      { id: "predict", start: T.start(5), end: T.start(6), trans: "dip", build: (c) => attack(c, [{ t: 0, p: w(-0.1, 2.8, 12.6), l: [0.4, 1.5, 0], fov: 32 }, { t: d(5, 5), p: w(0.6, 2.9, 12.0), l: [0.5, 2.0, 0], fov: 32, v: 0.5 }], false) },
      { id: "secure", start: T.start(6), end: T.start(7), trans: "whip", build: (c) => attack(c, [{ t: 0, p: w(0.9, 2.6, 12.8), l: [0.4, 1.5, 0], fov: 32 }, { t: d(6, 6), p: w(0.3, 2.8, 12.2), l: [0.4, 2.0, 0], fov: 32, v: 0.5 }], true) },
      { id: "loop", start: T.start(7), end: T.total, trans: "pulse", build: (c) => machine(c, [{ t: 0, p: w(0.7, 3.8, 6.0), l: [0, 3.6, 0], fov: 30 }, { t: 2.2, p: w(0, 2.4, 16.5), l: WL, fov: 31, v: 0.2 }, { t: T.total - T.start(7), p: w(0, 2.3, 16), l: WL, fov: 31, v: 0 }], { loop: true }) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const k = (a: number, b: number, text: string, hi?: string, sub?: string, size?: number) => <Kin t={t} a={a} b={b} text={text} hi={hi} sub={sub} fmt={fmt} accent={ACCENT} size={size} />;
    const s = (i: number) => T.sentence(i);
    return <>
      {k(s(0).s + 0.6, s(0).e + 0.15, "No coin flips", "coin", undefined, 112)}
      {k(T.find("pseudorandom").s - 0.1, s(1).e + 0.1, "Pseudorandom", undefined, "just a formula", 92)}
      {k(T.find("seed").s - 0.1, s(2).e + 0.1, "The seed", "seed", "one starting number", 128)}
      {k(T.find("same seed").s - 0.05, s(3).e + 0.1, "Same seed", "Same", "same sequence", 120)}
      {k(T.find("replay").s - 0.1, s(4).e + 0.15, "Replayable", undefined, "bugs and worlds", 110)}
      {k(T.find("predictable").s - 0.1, s(5).e + 0.1, "Predictable", undefined, undefined, 112)}
      {k(T.find("secure").s - 0.1, s(6).e + 0.1, "Secure source", "Secure", undefined, 100)}
      {k(T.find("pattern").s - 0.45, T.total - 1.9, "A well-kept pattern", "pattern", undefined, 84)}
    </>;
  },
};
