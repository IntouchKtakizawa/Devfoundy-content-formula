import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, SCHOOL } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { RoundedBoxGeometry } from "../../components/core/common";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { backdrop, fade, glowMat, lights, textPlane } from "../kit/props/film-a-common";
import { Pop } from "../kit/props/film-a-ui";
import script from "../scripts/s005.json";

const ACCENT = SCHOOL.programming; // #c7db7b
const RED = "#ff4b4b";
const sc = script as unknown as Script;
const timing = getTiming(sc);

const SNIPS: { lang: string; lines: string[] }[] = [
  { lang: "JS", lines: ["function sum(a, b) {", "  return a + b;", "}", "", "sum(2, 3); // 5"] },
  { lang: "PY", lines: ["def total(items):", "    return sum(items)", "", "total([1, 2, 3])", "# 6"] },
  { lang: "SQL", lines: ["SELECT name", "FROM users", "WHERE id = 1;", "", "-- one row"] },
];
const W = 460, H = 640;
function paintCard(c: CanvasRenderingContext2D, snip: number, hi = 0, checks = 0, hot = false) {
  const s = SNIPS[snip % 3];
  c.clearRect(0, 0, W, H);
  c.fillStyle = "rgba(10,20,16,0.92)"; c.beginPath(); c.roundRect(0, 0, W, H, 28); c.fill();
  c.strokeStyle = hot ? RED : ACCENT; c.globalAlpha = 0.7; c.lineWidth = 4; c.stroke(); c.globalAlpha = 1;
  c.fillStyle = hot ? RED : ACCENT; c.beginPath(); c.roundRect(28, 28, 92, 44, 12); c.fill();
  c.fillStyle = "#0d0c11"; c.font = `800 28px ${FONT_MONO}`; c.textAlign = "center"; c.fillText(s.lang, 74, 60); c.textAlign = "left";
  c.font = `600 26px ${FONT_MONO}`;
  s.lines.forEach((l, i) => {
    const y = 140 + i * 56;
    if (i < hi) { c.fillStyle = "rgba(199,219,125,0.20)"; c.fillRect(18, y - 34, W - 36, 46); }
    c.fillStyle = hot ? "#ffb3b3" : "#e8f0c2"; c.fillText(l, 36, y);
    if (i < checks && l.trim()) { c.fillStyle = ACCENT; c.font = `800 30px ${FONT_MONO}`; c.fillText("✓", W - 66, y); c.font = `600 26px ${FONT_MONO}`; }
  });
  c.fillStyle = "rgba(199,219,125,0.35)"; for (let i = 0; i < 3; i++) c.fillRect(36, H - 90 + i * 22, 160 + i * 70, 8);
}
function cardTex(snip: number) {
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  paintCard(c, snip); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { cv, c, t };
}

const N = 14, R = 2.3;
const slotAngle = (i: number, abs: number) => (i / N) * Math.PI * 2 + abs * 0.16;

/** the whole exam hall world: pure function of time. called twice (real + mirrored reflection). */
function buildWorld(ctx: ShotCtx) {
  const T = ctx.T; const root = new THREE.Group();
  const s1 = T.sentence(1), s2 = T.sentence(2), s3 = T.sentence(3), s4 = T.sentence(4), s5 = T.sentence(5), s6 = T.sentence(6), s7 = T.sentence(7);
  const wJs = T.find("javascript", 0), wPy = T.find("python", 0), wSql = T.find("sql", 0), wFails = T.find("fails", 0), wBuild = T.find("build", 0), wMid = T.find("midnight", 0);
  // sheets
  const texs = [0, 1, 2].map(cardTex);
  const hero = cardTex(0);
  type Sheet = { g: THREE.Group; glass: THREE.Mesh; card: THREE.Mesh; mat: THREE.MeshBasicMaterial; edge: THREE.LineSegments };
  const mk = (map: THREE.Texture): Sheet => {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.4, 0.05, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: ACCENT, roughness: 0.08, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.22, emissive: ACCENT, emissiveIntensity: 0.15, envMapIntensity: 1.4 }));
    g.add(glass);
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, color: "#ffffff" });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.25), mat); card.position.z = 0.04; g.add(card);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 1.4, 0.05)), new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.8 })); g.add(edge);
    root.add(g); return { g, glass, card, mat, edge };
  };
  const sheets: Sheet[] = []; for (let i = 0; i < N; i++) sheets.push(mk(i === 0 ? hero.t : texs[i % 3].t));
  const HERO = 0, ROUTE = [2, 6, 10];
  const FAIL = ((Math.round(-(0.16 * wFails.s * N) / (Math.PI * 2)) % N) + N) % N;
  // central beam
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 0.9; root.add(beam);
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 3.6, 12), glowMat("#ffffff", 3, 1)); beamCore.position.y = 0.9; root.add(beamCore);
  const halo = glowSprite(ACCENT, 2.4, 0.35); halo.position.y = 0.9; root.add(halo);
  // scan sweep disc (shader, guarded)
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(2 * (R + 1.0), 2 * (R + 1.0)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uPhi: { value: 0 }, uAmp: { value: 0 }, uCol: { value: new THREE.Color(ACCENT) } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec2 vUv; uniform float uPhi; uniform float uAmp; uniform vec3 uCol; void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x + 0.00001); float d = mod(uPhi - a, 6.2831853); float k = exp(-d * 2.6) * smoothstep(1.0, 0.2, r) * smoothstep(0.1, 0.3, r); float ring = smoothstep(0.02, 0.0, abs(r - 0.78)) * 0.35; gl_FragColor = vec4(uCol * (k * 1.4 + ring) * uAmp, 1.0); }",
  }));
  sweep.rotation.x = -Math.PI / 2; sweep.position.y = 0.06; root.add(sweep);
  // lanes
  const laneAng = [Math.PI * 0.5 + 0.0, Math.PI * 0.5 + 2.094, Math.PI * 0.5 + 4.189].map((a) => a);
  const laneLabels = ["JavaScript · Node's vm", "Python · Python 3", "SQL · node:sqlite"];
  const lanes = laneAng.map((a, i) => {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 4.6), glowMat(i === 0 ? "#e8f26a" : i === 1 ? "#8fe3a8" : "#9fe0e0", 2.2, 0.9)); bar.position.z = 2.3; g.add(bar);
    const t = textPlane(laneLabels[i], { h: 0.2, weight: 800, font: FONT_MONO, glow: ACCENT }); t.setText(laneLabels[i], "#f2f7d6"); t.mesh.rotation.x = -Math.PI / 2; t.mesh.position.set(0, 0.05, 4.1); g.add(t.mesh);
    g.rotation.y = a - Math.PI / 2; g.position.y = 0.04; root.add(g); return g;
  });
  // fail slab + shards
  const slabG = new THREE.Group(); root.add(slabG);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.9, 0.16, 3, 0.05), new THREE.MeshPhysicalMaterial({ color: "#3b0d0d", roughness: 0.2, metalness: 0.3, clearcoat: 1, transparent: true, emissive: RED, emissiveIntensity: 0.55 })); slabG.add(slab);
  const stamp = textPlane("BUILD FAILED", { h: 0.42, weight: 900, glow: RED }); stamp.setText("BUILD FAILED", "#ffd0d0"); stamp.mesh.position.z = 0.1; slabG.add(stamp.mesh);
  const NS = 40; const shardGeo = new THREE.BoxGeometry(0.18, 0.1, 0.05); const shards = new THREE.InstancedMesh(shardGeo, glowMat(RED, 1.6, 0.9), NS); root.add(shards);
  const rnd = mulberry32(5); const sv = Array.from({ length: NS }, () => ({ x: (rnd() - 0.5) * 2.6, y: (rnd() - 0.5) * 0.8, vx: (rnd() - 0.5) * 4, vy: 1 + rnd() * 3, vz: 1 + rnd() * 3, s: 0.5 + rnd() }));
  const dummy = new THREE.Object3D();
  // heroes' reference stamp
  const stampG = new THREE.Group(); hero.t.needsUpdate = true; root.add(stampG);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 48), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, side: THREE.DoubleSide, depthWrite: false })); stampG.add(ring);
  const stTxt = textPlane("reference solution", { h: 0.14, weight: 800, font: FONT_MONO, glow: ACCENT }); stTxt.setText("reference solution", "#eaf6b8"); stTxt.mesh.position.y = -0.38; stampG.add(stTxt.mesh);
  const chk = textPlane("✓", { h: 0.3, weight: 900, glow: ACCENT }); chk.setText("✓", ACCENT); stampG.add(chk.mesh);
  let lastHi = -1, lastChk = -1, lastHot = false;

  const update = (abs: number) => {
    const driftIn = smooth(inv(s2.s + 0.15, s2.s + 1.5, abs)), feed = smooth(inv(s3.s + 0.8, s3.s + 1.8, abs)) * (1 - smooth(inv(s4.s - 0.8, s4.s - 0.1, abs)));
    const back = 1 - smooth(inv(s4.s - 0.9, s4.s - 0.1, abs));
    const heroShow = driftIn * back; // 1 = in front showcase / beam
    const scanOn = smooth(inv(s3.s + 0.3, s3.s + 1.0, abs)) * (1 - smooth(inv(s5.s + 2.0, s5.s + 3.0, abs)) * 0.0);
    const steady = smooth(inv(s6.s + 1.2, s7.s + 0.5, abs)); // calm pulses
    const dimEnd = smooth(inv(s7.s + 0.8, timing.total - 2.2, abs));
    sweep.material.uniforms.uPhi.value = abs * 2.4; sweep.material.uniforms.uAmp.value = (0.12 + 0.88 * scanOn) * (1 - dimEnd * 0.9) * smooth(inv(0.2, 1.2, abs));
    beam.material.opacity = (0.28 + 0.22 * scanOn) * (1 - dimEnd * 0.5); beamCore.scale.set(1 + 0.4 * Math.sin(abs * 9) * scanOn, 1, 1 + 0.4 * Math.sin(abs * 9) * scanOn);
    fade(halo, (0.25 + 0.2 * scanOn + 0.5 * dimEnd) * (0.9 + 0.1 * Math.sin(abs * 3)));
    // routing windows
    const routeT = [wJs.s - 0.1, wPy.s - 0.1, wSql.s - 0.1];
    const laneOn = win(abs, s4.s - 0.1, s4.s + 0.5, s5.s - 0.4, s5.s + 0.2);
    lanes.forEach((l, i) => fade(l, laneOn));
    // fail
    const flare = smooth(inv(wFails.s - 0.1, wFails.s + 0.35, abs)); const eject = smooth(inv(wFails.s + 0.5, wFails.s + 1.7, abs)); const fall = smooth(inv(s6.s + 0.1, s6.s + 2.2, abs));
    // sheets
    sheets.forEach((sh, i) => {
      const a = slotAngle(i, abs); let x = Math.sin(a) * R, z = Math.cos(a) * R, y = 0.95 + Math.sin(abs * 0.7 + i * 1.7) * 0.07; let sc2 = 1;
      let ry = a; let glow = 0.15 + 0.35 * Math.max(0, Math.cos((abs * 2.4 - (Math.atan2(x, z) * -1 + 0.0)) % (Math.PI * 2))) * scanOn * 0; // base
      // scan pulse: when the sweep front passes the sheet angle
      const ang = Math.atan2(-z, x); const dd = ((abs * 2.4 - ang) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); const pulse = Math.exp(-dd * 2.6) * scanOn;
      glow += pulse * 0.9;
      if (i === HERO) {
        const showX = 0, showY = 1.05, showZ = lerp(2.9, 0.9, feed);
        x = lerp(x, showX, heroShow); y = lerp(y, showY, heroShow); z = lerp(z, showZ, heroShow); sc2 = lerp(1, lerp(1.45, 1.1, feed), heroShow); ry = lerp(a, 0, heroShow);
      }
      if (ROUTE.includes(i)) {
        const k = ROUTE.indexOf(i); const go = smooth(inv(routeT[k], routeT[k] + 0.8, abs)) * (1 - smooth(inv(s5.s - 0.4, s5.s + 0.5, abs)));
        const la = laneAng[k]; const tx = Math.cos(la) * 3.6, tz = Math.sin(la) * 3.6; // lane dir
        const lx = Math.sin(la - Math.PI / 2 + Math.PI) , lz = 0; void lx; void lz;
        const dirx = Math.cos(la - Math.PI / 2 + Math.PI / 2 * 0) , dirz = 0; void dirx; void dirz;
        const ex = Math.sin(laneAng[k] - Math.PI / 2) * 3.7, ez = Math.cos(laneAng[k] - Math.PI / 2) * 3.7; void tx; void tz;
        x = lerp(x, ex, go); z = lerp(z, ez, go); ry = lerp(ry, Math.atan2(ex, ez), go); glow += 0.8 * go;
      }
      let hot = false;
      if (i === FAIL) { hot = flare > 0.05; glow += flare * (0.7 + 0.5 * Math.sin(abs * 30) * (1 - eject)); x = lerp(x, x * 2.4 + 0.5, eject); z = lerp(z, z * 2.4 + 1.8, eject); y = lerp(y, 2.8, eject) - fall * 5.5; sc2 = 1 + 0.2 * eject; ry += eject * 2.0 * Math.sin(abs * 3); }
      if (steady > 0 && i !== FAIL) glow = lerp(glow, 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(abs * 2.2 + i * 0.6)), steady);
      glow *= 1 - dimEnd * 0.85;
      sh.g.position.set(x, y, z); sh.g.rotation.set(0, ry, 0); sh.g.scale.setScalar(sc2);
      (sh.glass.material as THREE.MeshPhysicalMaterial).emissiveIntensity = glow; (sh.glass.material as THREE.MeshPhysicalMaterial).emissive.set(hot ? RED : ACCENT);
      (sh.edge.material as THREE.LineBasicMaterial).color.set(hot ? RED : ACCENT); (sh.edge.material as THREE.LineBasicMaterial).opacity = 0.35 + Math.min(0.65, glow);
      sh.mat.color.setScalar(0.65 + Math.min(0.5, glow * 0.6));
      const vis = i === FAIL ? 1 - smooth(inv(s6.s + 1.6, s6.s + 2.4, abs)) : 1;
      sh.g.visible = vis > 0.01;
    });
    // hero card line-by-line check
    const prog = inv(s3.s + 1.4, s3.e + 0.2, abs) * 5.5; const hi = Math.min(5, Math.floor(prog) + (prog > 0 ? 1 : 0)), ck = Math.min(5, Math.floor(prog));
    if (hi !== lastHi || ck !== lastChk) { paintCard(hero.c, 0, hi, ck, false); hero.t.needsUpdate = true; lastHi = hi; lastChk = ck; }
    void lastHot;
    // reference stamp
    const st = easeOutBack(inv(s2.s + 1.3, s2.s + 1.9, abs), 2.0) * heroShow;
    stampG.position.set(0.52, 1.7, 3.0); stampG.scale.setScalar(Math.max(0.001, st) * 1.0); stampG.rotation.z = -0.25; fade(stampG, smooth(inv(s2.s + 1.3, s2.s + 1.6, abs)) * (1 - smooth(inv(s3.s + 0.6, s3.s + 1.1, abs))));
    // fail slab
    const slam = easeOutBack(inv(wBuild.s - 0.8, wBuild.s - 0.2, abs), 1.5); const shat = inv(wBuild.e + 0.1, wBuild.e + 0.5, abs);
    slabG.position.set(0, 1.0, 1.4); slabG.scale.setScalar(lerp(2.4, 1, Math.min(1, slam))); slabG.rotation.set(0.1, 0, -0.06); fade(slabG, smooth(inv(wBuild.s - 0.9, wBuild.s - 0.5, abs)) * (1 - smooth(shat)));
    const stt = Math.max(0, abs - (wBuild.e + 0.1));
    for (let k = 0; k < NS; k++) { const q = sv[k]; dummy.position.set(q.x + q.vx * stt * 0.5, 1.0 + q.y + q.vy * stt - 4 * stt * stt, 1.4 + q.vz * stt * 0.6); dummy.rotation.set(stt * 5 * q.s, stt * 4, stt * 3); const on = abs > wBuild.e + 0.1 && stt < 1.6 ? 1 : 0; dummy.scale.setScalar(Math.max(0.0001, on * (1 - inv(0.9, 1.6, stt)) * q.s)); dummy.updateMatrix(); shards.setMatrixAt(k, dummy.matrix); }
    shards.instanceMatrix.needsUpdate = true;
  };
  return { root, update };
}

function hall(ctx: ShotCtx) {
  const g = new THREE.Group(); const FLOOR = -0.25;
  g.add(backdrop("#04100a", "#0d2418", "#04100a", 90));
  lights(g, { key: "#e9fff0", rim: ACCENT, fill: "#5fe0b0", amb: 0.3, keyI: 2.0 });
  // columns of the hall
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 14, 0.5), new THREE.MeshStandardMaterial({ color: "#0a1a12", roughness: 0.5, metalness: 0.4, emissive: ACCENT, emissiveIntensity: 0.05 })); col.position.set(Math.sin(a) * 15, 5, Math.cos(a) * 15); g.add(col);
    const ln = new THREE.Mesh(new THREE.BoxGeometry(0.04, 14, 0.04), glowMat(ACCENT, 1.2, 0.6)); ln.position.set(Math.sin(a) * 14.7, 5, Math.cos(a) * 14.7); g.add(ln); }
  const real = buildWorld(ctx); real.root.position.y = 0; g.add(real.root);
  const mir = new THREE.Group(); mir.position.y = 2 * FLOOR; mir.scale.y = -1; const refl = buildWorld(ctx); mir.add(refl.root); g.add(mir);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#07140e", roughness: 0.16, metalness: 0.5, transparent: true, opacity: 0.8, envMap: ctx.env, envMapIntensity: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; g.add(floor);
  const m = motes(140, [14, 7, 14], ACCENT, 6, 0.045); m.points.position.y = 1.6; g.add(m.points);
  return { g, update: (abs: number) => { real.update(abs); refl.update(abs); m.update(abs); } };
}

const shotWith = (cam: ShotInstance["cam"]) => (ctx: ShotCtx): ShotInstance => { const h = hall(ctx); return { group: h.g, cam, update: (_l, abs) => h.update(abs) }; };

const fov = 34;
const camA: ShotInstance["cam"] = [{ t: 0, p: [-7.2, 1.9, 10.2], l: [0, -0.1, 0], fov, v: 0.4 }, { t: 2.8, p: [-4.2, 2.1, 9.6], l: [0, 0.0, 0], fov, v: 0 }];
const camB: ShotInstance["cam"] = [{ t: 0, p: [-3.6, 2.6, 11.5], l: [0, 0.1, 0], fov, v: 0.4 }, { t: 3, p: [1.5, 2.9, 11.8], l: [0, 0.1, 0], fov, v: 0.4 }, { t: 6.0, p: [5.4, 3.0, 10.2], l: [0, 0.1, 0], fov, v: 0 }];
const camC: ShotInstance["cam"] = [{ t: 0, p: [3.4, 2.4, 11.0], l: [0, 0.0, 0.6], fov, v: 0.4 }, { t: 5.9, p: [0.6, 1.5, 7.9], l: [0, 0.2, 1.4], fov: 32, v: 0 }];
const camD: ShotInstance["cam"] = [{ t: 0, p: [0.6, 1.6, 7.6], l: [0, 0.1, 1.2], fov: 32, v: 0.4 }, { t: 3.5, p: [-1.6, 2.2, 6.0], l: [0, 0.2, 0.8], fov: 30, v: 0.4 }, { t: 6.4, p: [0.9, 3.0, 6.8], l: [0, 0.1, 0.5], fov: 32, v: 0 }];
const camE: ShotInstance["cam"] = [{ t: 0, p: [0.0, 9.0, 8.0], l: [0, 0, 0.3], fov, v: 0.4 }, { t: 5.4, p: [0.6, 8.6, 6.6], l: [0, 0.0, 0.0], fov, v: 0 }];
const camF: ShotInstance["cam"] = [{ t: 0, p: [0.5, 1.8, 11.5], l: [0, 0.4, 0], fov, v: 0.4 }, { t: 2.4, p: [0.1, 1.4, 8.0], l: [0, 0.7, 0.4], fov: 32, v: 1 }, { t: 3.9, p: [0.0, 1.5, 7.8], l: [0, 0.8, 1.0], fov: 32, v: 0.3 }];
const camG: ShotInstance["cam"] = [{ t: 0, p: [0.0, 1.5, 5.6], l: [0, 0.8, 0], fov: 32, v: 0.4 }, { t: 3.5, p: [2.0, 2.4, 10.5], l: [0, 0.1, 0], fov, v: 0.5 }, { t: 7, p: [-2.6, 2.6, 12.5], l: [0, 0.0, 0], fov, v: 0.3 }, { t: 10.8, p: [-2.4, 2.8, 13.5], l: [0, -0.1, 0], fov, v: 0 }];

export const film: FilmDef = {
  id: "s005", date: "2027-01-05", slug: "Code-That-Grades-Itself", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "ring", start: 0, end: T.start(1), build: shotWith(camA) },
    { id: "dense", start: T.start(1), end: T.start(2), trans: "pulse", build: shotWith(camB) },
    { id: "solution", start: T.start(2), end: T.start(3), trans: "whip", build: shotWith(camC) },
    { id: "beam", start: T.start(3), end: T.start(4), trans: "pulse", build: shotWith(camD) },
    { id: "lanes", start: T.start(4), end: T.start(5), trans: "whip", build: shotWith(camE) },
    { id: "fail", start: T.start(5), end: T.start(6), trans: "flash", build: shotWith(camF) },
    { id: "calm", start: T.start(6), end: T.total, trans: "dip", build: shotWith(camG) },
  ],
  overlay: ({ t, T, fmt }) => {
    const s0 = T.sentence(0), s1 = T.sentence(1), s2 = T.sentence(2), s3 = T.sentence(3), s4 = T.sentence(4), s5 = T.sentence(5), s6 = T.sentence(6), s7 = T.sentence(7);
    const top = 190; const wSev = T.find("seventy", 0), wFree = T.find("free", 0), wTests = T.find("tests", 0), wFails = T.find("fails", 0), wMid = T.find("midnight", 0), wMach = T.find("machine", 0);
    return <>
      <Pop t={t} a={s0.s + 0.2} b={s0.e + 0.3} top={top} size={110}>Tested <span style={{ color: ACCENT }}>before</span><br />you see it</Pop>
      <Pop t={t} a={wSev.s - 0.5} b={wFree.e + 0.2} top={top} size={140}>70<span style={{ color: ACCENT }}>+</span> courses</Pop>
      <Pop t={t} a={wFree.e + 0.2} b={s2.s - 0.1} top={top} size={120}>Free · <span style={{ color: ACCENT }}>code exercises</span></Pop>
      <Pop t={t} a={s2.s + 0.3} b={s3.s - 0.1} top={top} size={112}>Author&apos;s <span style={{ color: ACCENT }}>reference</span><br />solution</Pop>
      <Pop t={t} a={s3.s + 0.3} b={s4.s - 0.15} top={top} size={116}>Solution <span style={{ color: ACCENT }}>vs</span> tests</Pop>
      <Pop t={t} a={s4.s + 0.1} b={s5.s - 0.15} top={top} size={104}>JS · Python · SQL</Pop>
      <Pop t={t} a={wFails.s - 0.2} b={s6.s - 0.15} top={top} size={120} color="#ffd0d0">Fails its tests<br /><span style={{ color: RED }}>fails the build</span></Pop>
      <Pop t={t} a={wMach.s - 0.3} b={s7.s - 0.2} top={top} size={110}>A <span style={{ color: ACCENT }}>machine</span> catches it</Pop>
      <Pop t={t} a={s7.s + 0.2} b={T.total - 1.8} top={top} size={108}>No lesson <span style={{ color: ACCENT }}>secretly</span><br />wrong</Pop>
      {void wTests}{void wMid}
    </>;
  },
};
