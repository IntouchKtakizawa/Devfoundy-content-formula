import React from "react";
import * as THREE from "three";
import { C, FONT_MONO } from "../../components/brand/tokens";
import { easeOutBack, easeOutExpo, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { RoundedBoxGeometry } from "../../components/core/common";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite } from "../kit/stage";
import { backdrop, fade, glowMat, lights, solidMat, textPlane } from "../kit/props/film-a-common";
import { Pop } from "../kit/props/film-a-ui";
import script from "../scripts/s003.json";

const ACCENT = C.orange;
const PLAN = "#b9c4ff";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* world: probe flies toward -z. Planet ahead. Two arcs: planned (lavender) and actual (orange). */
const PLANET_C = V(1.5, -8.4, -20), PLANET_R = 8;
const P = (u: number, k: number) => V(-0.4 + 0.5 * Math.sin(u * 2), 3.0 - 1.7 * Math.pow(u, 1.5) - 2.2 * u * u * k, 6 - 24 * u);

function arcTube(k: number, hex: string, r = 0.026) {
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 80; i++) pts.push(P(i / 80, k));
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, r, 6, false);
  const mesh = new THREE.Mesh(geo, glowMat(hex, 2.4, 0.95));
  const per = 160 * 6 * 6; const set = (rr: number) => { geo.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, rr)) * 160) * 36); mesh.visible = rr > 0.002; };
  void per; set(1); return { mesh, set };
}

function cells(w = 256, h = 128) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d")!;
  g.fillStyle = "#1b2c78"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7f9cff"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo((i / 8) * w, 0); g.lineTo((i / 8) * w, h); g.stroke(); }
  for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, (j / 4) * h); g.lineTo(w, (j / 4) * h); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Procedural probe: foil body, dish, two solar wings, thruster nozzles. Faces -z. */
function makeProbe(env: THREE.Texture) {
  const g = new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({ color: "#d9b25c", metalness: 0.9, roughness: 0.32, envMap: env, envMapIntensity: 1.6, transparent: true });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.5, 0.8, 3, 0.06), foil); g.add(body);
  const wingMat = new THREE.MeshStandardMaterial({ map: cells(), emissiveMap: cells(), emissive: "#6a86ff", emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.3, envMap: env, transparent: true });
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.62), wingMat); w1.position.set(-1.25, 0, 0.05); g.add(w1);
  const w2 = w1.clone(); w2.position.x = 1.25; g.add(w2);
  [-0.55, 0.55].forEach((x) => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45), solidMat("#cfd3e8", 0.3, 0.8)); a.rotation.z = Math.PI / 2; a.position.set(x * 1.08, 0, 0.05); g.add(a); });
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), solidMat("#f2f2f8", 0.25, 0.4)); dish.position.set(0, 0.36, -0.1); dish.rotation.x = -0.35; g.add(dish);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2), solidMat("#aaa", 0.4, 0.6)); mast.position.set(0, 0.27, -0.1); g.add(mast);
  for (const [x, y] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) { const n = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 10), solidMat("#2a2a35", 0.4, 0.8)); n.rotation.x = Math.PI / 2; n.position.set(x, y, 0.46); g.add(n); }
  g.scale.setScalar(0.9);
  return g;
}

function planetTex() {
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 512; const g = cv.getContext("2d")!;
  g.fillStyle = "#a8402a"; g.fillRect(0, 0, 1024, 512); const r = mulberry32(21);
  for (let i = 0; i < 420; i++) { const x = r() * 1024, y = r() * 512, rad = 20 + r() * 90; const gr = g.createRadialGradient(x, y, 0, x, y, rad); const dark = r() > 0.5; gr.addColorStop(0, dark ? "rgba(70,20,12,.45)" : "rgba(230,130,80,.35)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function space(ctx: ShotCtx, g: THREE.Group, seed = 4, withPlanet = true) {
  g.add(backdrop("#0a0716", "#20123f", "#0a0716", 160));
  lights(g, { key: "#fff1e0", rim: ACCENT, fill: "#6e72ff", amb: 0.35, keyI: 3.0 });
  // stars
  const r = mulberry32(seed); const pos = new Float32Array(700 * 3);
  for (let i = 0; i < 700; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = 100 + r() * 30; pos[i * 3] = d * Math.sin(b) * Math.cos(a); pos[i * 3 + 1] = d * Math.cos(b); pos[i * 3 + 2] = d * Math.sin(b) * Math.sin(a); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.8 })));
  // planet + atmosphere
  const pl = new THREE.Mesh(new THREE.SphereGeometry(PLANET_R, 64, 48), new THREE.MeshStandardMaterial({ map: planetTex(), roughness: 0.9, metalness: 0, envMapIntensity: 0.3 }));
  pl.position.copy(PLANET_C); if (withPlanet) g.add(pl);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(PLANET_R * 1.12, 64, 48), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec3 vN; void main(){ float f = pow(clamp(1.0 - abs(normalize(vN).z), 0.0, 1.0), 3.2); gl_FragColor = vec4(vec3(1.0,0.45,0.25) * f * 1.6, f); }" }));
  atm.position.copy(PLANET_C); const hz = glowSprite("#ff8a5a", 30, 0.28); hz.position.copy(PLANET_C).add(V(0, 3, 2)); if (withPlanet) g.add(atm, hz);
  // faint gridlines (rulers of the void)
  const grid = new THREE.GridHelper(120, 60, "#6e72ff", "#3b3f9a"); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.22; grid.position.y = -4; g.add(grid);
}

function ruler(len: number, hex: string, text: string, sub: string, ticks: number) {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.07, 0.07), glowMat(hex, 2.6, 0.95)); g.add(bar);
  for (let i = 0; i <= ticks; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.05), glowMat(hex, 2.2, 0.9)); t.position.x = -len / 2 + (i / ticks) * len; t.position.y = 0.1; g.add(t); }
  const l = textPlane(text, { h: 0.34, weight: 800, glow: hex }); l.setText(text, "#ffffff"); l.mesh.position.set(0, 0.58, 0); g.add(l.mesh);
  const s = textPlane(sub, { h: 0.24, weight: 700, font: FONT_MONO }); s.setText(sub, hex); s.mesh.position.set(0, -0.3, 0); g.add(s.mesh);
  return g;
}

/** pull camera back from its target by k and lower the look-at so the hero sits in the upper frame */
const framed = (b: (c: ShotCtx) => ShotInstance, k: number, down = 0.9) => (c: ShotCtx): ShotInstance => {
  const i = b(c);
  i.cam = i.cam.map((c0) => { const [px, py, pz] = c0.p, [lx, ly, lz] = c0.l; return { ...c0, p: [lx + (px - lx) * k, ly + (py - ly) * k, lz + (pz - lz) * k] as [number, number, number], l: [lx, ly - down, lz] as [number, number, number] }; });
  return i;
};
const probeAt = (probe: THREE.Group, u: number, k: number, t: number) => {
  const p = P(u, k), q = P(Math.min(1, u + 0.01), k); probe.position.copy(p);
  const d = q.clone().sub(p).normalize(); probe.lookAt(p.clone().sub(d)); probe.rotateZ(Math.sin(t * 0.6) * 0.08);
};

/* ---- A: cold open ---- */
function shotA(ctx: ShotCtx): ShotInstance {
  const g = new THREE.Group(); space(ctx, g, 4, false);
  const probe = makeProbe(ctx.env); g.add(probe);
  const halo = glowSprite(ACCENT, 2.2, 0.35); g.add(halo);
  return {
    group: g,
    cam: [{ t: 0, p: [-2.2, 2.4, 10.5], l: [0.2, 1.9, 4.2], fov: 34, v: 0.5 }, { t: 3.4, p: [1.4, 3.1, 7.6], l: [0.2, 1.4, 3.6], fov: 32, v: 0 }],
    update: (t) => { const k = easeOutExpo(inv(0, 2.6, t)); probe.position.set(lerp(-5, -0.2, k), 2.0 + Math.sin(t * 0.8) * 0.06, 4.2); probe.rotation.set(0.12, Math.PI - 0.15 + (1 - k) * 0.5, 0); probe.scale.setScalar(0.9); halo.position.copy(probe.position); },
  };
}

/* ---- B: descent toward the red planet, price plate ---- */
function shotB(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); space(ctx, g, 5);
  const probe = makeProbe(ctx.env); g.add(probe);
  const plan = arcTube(0, PLAN); g.add(plan.mesh);
  const s1 = T.sentence(1), s2 = T.sentence(2); const wRed = T.find("red", 0);
  const trail = glowSprite(ACCENT, 1.6, 0.4); g.add(trail);
  return {
    group: g,
    cam: [{ t: 0, p: [4.8, 4.6, 12], l: [0.2, 0.8, -5], fov: 36, v: 0.4 }, { t: 6, p: [3.6, 3.6, 7], l: [0.4, 0.4, -8], fov: 36, v: 0.5 }, { t: 10.2, p: [3.0, 2.6, 2.5], l: [0.4, 0.2, -10], fov: 38, v: 0 }],
    update: (_l, abs) => {
      const u = lerp(0.02, 0.38, smooth(inv(s1.s - 0.4, s2.s, abs)));
      probeAt(probe, u, 0, abs); probe.scale.setScalar(0.9 * 1.25);
      plan.set(smooth(inv(s1.s, wRed.s + 1.5, abs)) * 1.0);
      trail.position.copy(probe.position).add(V(0, 0, 0.8)); fade(trail, 0.6);
      void s2;
    },
  };
}

/* ---- C: tracking behind the probe, thruster puffs; lbf*s ruler slides in ---- */
function shotC(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); space(ctx, g, 6);
  const probe = makeProbe(ctx.env); g.add(probe);
  const plan = arcTube(0, PLAN); g.add(plan.mesh);
  const s2 = T.sentence(2), s3 = T.sentence(3); const wLbf = T.find("pound-force", 0);
  const U0 = 0.25, U1 = 0.62; const start = T.start(2), end = T.start(4);
  const uAt = (abs: number) => lerp(U0, U1, smooth(inv(start, end, abs)));
  const puffT = [0, 1, 2, 3, 4, 5].map((i) => s2.s + 0.6 + i * 0.5);
  const puffs = puffT.map(() => { const s = glowSprite(ACCENT, 1, 0); g.add(s); return s; });
  const beads = puffT.map(() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat(ACCENT, 3, 1)); g.add(b); return b; });
  const rl = ruler(2.45, ACCENT, "pound-force seconds", "lbf·s", 4); g.add(rl);
  return {
    group: g,
    cam: [{ t: 0, p: [-0.5, 2.6, 3.2], l: [-0.3, 1.0, -4], fov: 36, v: 1 }, { t: 8.8, p: [-0.5, 2.1, -6.8], l: [-0.3, 0.6, -13], fov: 36, v: 1 }],
    update: (local, abs) => {
      const u = uAt(abs); probeAt(probe, u, 0, abs); probe.scale.setScalar(0.9);
      plan.set(1);
      puffT.forEach((pt, i) => {
        const uu = uAt(pt); const pos = P(uu, 0); const age = abs - pt; const k = inv(0, 0.7, age);
        puffs[i].position.copy(pos).add(V(0, 0, 0.5)); puffs[i].scale.setScalar(0.3 + k * 1.4);
        const m = puffs[i].material as THREE.SpriteMaterial; m.opacity = age < 0 ? 0 : (1 - k) * 0.95;
        beads[i].position.copy(pos); fade(beads[i], smooth(inv(0, 0.2, age)));
      });
      const e = easeOutExpo(inv(wLbf.s - 0.4, wLbf.s + 0.6, abs)); const anchor = P(Math.min(1, u + 0.12), 0);
      rl.position.set(anchor.x + lerp(3.5, 0.15, e), anchor.y + 0.85, anchor.z - 1.5); rl.rotation.y = 0.0; fade(rl, e);
      void local; void s3;
    },
  };
}

/* ---- D: newton-seconds ruler, gap exposed, arcs split a hair ---- */
function shotD(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); space(ctx, g, 7);
  const plan = arcTube(0, PLAN, 0.03), act = arcTube(1, ACCENT, 0.03); g.add(plan.mesh, act.mesh);
  const rA = ruler(2.45, ACCENT, "pound-force seconds", "1 lbf·s", 4); const rB = ruler(0.55, "#9cb6ff", "newton-seconds", "1 N·s", 1);
  const hold = new THREE.Group(); hold.add(rA); rB.position.set(0, -1.15, 0); hold.add(rB); g.add(hold);
  hold.position.set(-1.0, 3.7, -7.5); hold.rotation.y = Math.PI / 2; hold.scale.setScalar(1.05);
  const s4 = T.sentence(4), s5 = T.sentence(5); const wGap = T.find("misjudged", 0), wAbout = T.find("about", 1);
  const probe = makeProbe(ctx.env); g.add(probe); void wAbout;
  const split = glowSprite("#ffffff", 1.4, 0.0); g.add(split);
  return {
    group: g,
    cam: [{ t: 0, p: [8.0, 3.4, -1.0], l: [-0.5, 2.4, -7.5], fov: 36, v: 0.5 }, { t: 6, p: [7.2, 3.0, -5.5], l: [-0.5, 2.0, -10], fov: 34, v: 0.5 }, { t: 11.4, p: [6.2, 2.4, -8.2], l: [-0.3, 1.4, -13], fov: 34, v: 0 }],
    update: (_l, abs) => {
      const e = easeOutExpo(inv(s4.s, s4.s + 0.7, abs)); fade(rB, e); rB.position.x = lerp(-0.0, 0, e);
      const reveal = smooth(inv(s4.s + 0.6, wGap.s + 0.5, abs)); plan.set(1); act.set(reveal * 0.95);
      probeAt(probe, lerp(0.35, 0.72, reveal), 1, abs); probe.scale.setScalar(0.9 * 1.15);
      const sp = smooth(inv(s5.s + 3.0, s5.e - 0.2, abs)); const q = P(0.55, 1); split.position.copy(q); fade(split, 0.7 * sp * (0.7 + 0.3 * Math.sin(abs * 8)));
      hold.position.y = 3.7 + Math.sin(abs * 0.8) * 0.06; fade(rA, 1);
    },
  };
}

/* ---- E: arcs diverge, probe drops too low, flare ---- */
function shotE(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); space(ctx, g, 8);
  const plan = arcTube(0, PLAN, 0.03), act = arcTube(1, ACCENT, 0.035); g.add(plan.mesh, act.mesh);
  const probe = makeProbe(ctx.env); g.add(probe);
  const s6 = T.sentence(6), s7 = T.sentence(7);
  const flare = glowSprite("#ffd2a0", 5, 0); g.add(flare);
  const hitPos = P(1, 1);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 48), new THREE.MeshBasicMaterial({ color: "#ffb27a", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); ring.position.copy(hitPos); g.add(ring);
  return {
    group: g,
    cam: [
      { t: 0, p: [4.6, 3.4, -2.0], l: [0.2, 1.2, -9.5], fov: 36, v: 0.4 },
      { t: 3.2, p: [3.6, 2.4, -8.0], l: [0.3, 0.4, -16], fov: 34, v: 0.4 },
      { t: 4.3, p: [9.0, 5.0, -4.0], l: [0.5, -0.5, -16], fov: 40, v: 1 },
      { t: 7.8, p: [14, 6.5, 1.0], l: [0.5, -1.5, -14], fov: 42, v: 0 },
    ],
    update: (_l, abs) => {
      plan.set(1); act.set(1);
      const u = lerp(0.62, 1.0, easeOutExpo(inv(s6.s, s7.s - 0.4, abs)) * 0.0 + smooth(inv(s6.s - 0.2, s7.s + 0.9, abs)));
      probeAt(probe, u, 1, abs); probe.scale.setScalar(0.9 * 1.3);
      const hit = inv(s7.s + 0.9, s7.s + 1.5, abs); fade(probe, 1 - smooth(inv(s7.s + 1.0, s7.s + 1.5, abs)));
      flare.position.copy(hitPos); fade(flare, smooth(hit) * (1 - inv(s7.s + 1.6, s7.s + 3.8, abs)) * 0.9); flare.scale.setScalar(3 + inv(s7.s + 0.9, s7.s + 3, abs) * 5);
      const r = inv(s7.s + 0.95, s7.s + 2.3, abs); ring.scale.setScalar(1 + r * 9); (ring.material as THREE.MeshBasicMaterial).opacity = r > 0 ? (1 - r) * 0.8 : 0; ring.lookAt(hitPos.clone().add(V(0, 0, 1)));
    },
  };
}

/* ---- F: unit tags snap on, arcs reconverge ---- */
function shotF(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); space(ctx, g, 9);
  const plan = arcTube(0, PLAN, 0.03), act = arcTube(1, ACCENT, 0.03); g.add(plan.mesh, act.mesh);
  const mk = (txt: string, hex: string, y: number) => {
    const grp = new THREE.Group();
    const plate = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.62, 0.08, 3, 0.1), new THREE.MeshStandardMaterial({ color: "#0d0c11", roughness: 0.4, metalness: 0.3, transparent: true, opacity: 0.92 })); grp.add(plate);
    const t = textPlane(txt, { h: 0.34, font: FONT_MONO, weight: 700 }); t.setText(txt, hex); t.mesh.position.z = 0.06; grp.add(t.mesh);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.1), glowMat(hex, 2.5, 1)); bar.position.x = -1.38; grp.add(bar);
    grp.position.set(-1.2, y, -9.0); grp.rotation.y = 0.9; g.add(grp); return grp;
  };
  const tA = mk("impulse_Ns", PLAN, 4.0), tB = mk("impulse_lbfs", ACCENT, 3.1);
  const s8 = T.sentence(8); const wUnits = T.find("units", 0), wMis = T.find("mismatch", 0);
  const probe = makeProbe(ctx.env); g.add(probe);
  const k0 = wMis.e;
  return {
    group: g,
    cam: [{ t: 0, p: [6.5, 3.0, -1.0], l: [-1.0, 1.8, -7], fov: 36, v: 0.4 }, { t: 7, p: [8.8, 3.8, 3.5], l: [-1.2, 1.6, -8], fov: 38, v: 0 }],
    update: (_l, abs) => {
      const snap = easeOutBack(inv(wUnits.s - 0.1, wUnits.s + 0.5, abs), 1.6), snap2 = easeOutBack(inv(wUnits.s + 0.35, wUnits.s + 0.95, abs), 1.6);
      tA.position.x = -1.2 - (1 - Math.min(1, snap)) * 3; tB.position.x = -1.2 - (1 - Math.min(1, snap2)) * 3;
      fade(tA, smooth(inv(wUnits.s - 0.1, wUnits.s + 0.3, abs))); fade(tB, smooth(inv(wUnits.s + 0.35, wUnits.s + 0.75, abs)));
      plan.set(1); act.set(1);
      // arcs reconverge: lerp actual tube toward planned by rebuilding positions is costly; instead fade the actual arc out as the tags lock in
      fade(act.mesh, 1 - 0.0 * smooth(inv(s8.s + 2.5, s8.s + 4.5, abs)) - 0.8 * smooth(inv(s8.s + 2.5, s8.s + 4.5, abs)));
      probeAt(probe, 0.45, 0, abs); probe.scale.setScalar(0.9 * 1.1); void k0;
    },
  };
}

export const film: FilmDef = {
  id: "s003", date: "2027-01-03", slug: "The-125-Million-Dollar-Unit-Mix-Up", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "void", start: 0, end: T.start(1), build: framed(shotA, 2.3, 0.2) },
    { id: "descent", start: T.start(1), end: T.start(2), trans: "pulse", build: framed(shotB, 1.7, 0.3) },
    { id: "puffs", start: T.start(2), end: T.start(4), trans: "whip", build: framed(shotC, 1.75, 0.3) },
    { id: "rulers", start: T.start(4), end: T.start(6), trans: "flash", build: framed(shotD, 1.5, 0.5) },
    { id: "skim", start: T.start(6), end: T.start(8), trans: "whip", build: framed(shotE, 1.5, 0.5) },
    { id: "labels", start: T.start(8), end: T.total, trans: "dip", build: framed(shotF, 1.5, 0.5) },
  ],
  overlay: ({ t, T, fmt }) => {
    const s0 = T.sentence(0), s1 = T.sentence(1);
    const wDollar = T.find("hundred", 0); const wLbf = T.find("pound-force", 0), wNs = T.find("newton-seconds", 0);
    const wHalf = T.find("four", 0), wLow = T.find("too low", 0), wMis = T.find("single mismatch", 0), wLes = T.find("lesson", 0);
    const top = 190;
    return <>
      <Pop t={t} a={s0.s + 0.1} b={s0.e + 0.4} top={top} size={150}>One wrong <span style={{ color: ACCENT }}>unit</span></Pop>
      <Pop t={t} a={s1.s + 0.2} b={wDollar.s - 0.3} top={top} size={110}>September 1999</Pop>
      <Pop t={t} a={wDollar.s - 0.1} b={T.sentence(1).e + 0.2} top={top} size={140} color={C.cream}>≈ <span style={{ color: ACCENT }}>$125</span> million</Pop>
      <Pop t={t} a={wHalf.s - 0.3} b={T.sentence(5).e + 0.2} top={top} size={112}>1 lbf·s <span style={{ color: ACCENT }}>≈ 4.5</span> N·s</Pop>
      <Pop t={t} a={wLow.s - 0.1} b={wLow.e + 0.9} top={top} size={150} color={C.cream}>Too <span style={{ color: ACCENT }}>low</span></Pop>
      <Pop t={t} a={wMis.s - 0.1} b={T.sentence(7).e + 0.1} top={top} size={104}>One <span style={{ color: ACCENT }}>mismatch</span></Pop>
      <Pop t={t} a={wLes.s - 0.1} b={T.total - 1.8} top={top} size={96}>Units in <span style={{ color: ACCENT }}>names</span><br />and <span style={{ color: ACCENT }}>types</span></Pop>
    </>;
  },
};
