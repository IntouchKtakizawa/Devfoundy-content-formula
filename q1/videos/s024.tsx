import React from "react";
import * as THREE from "three";
import { C, SCHOOL } from "../../components/brand/tokens";
import { easeOutCubic, easeOutExpo, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { addLights, glowSprite, motes, col } from "../kit/stage";
import { backdrop, labelPlane, labelSprite, liveLabel, labelTex, track, Kin } from "../kit/props/film-e-common";
import script from "../scripts/s024.json";

const ACCENT = SCHOOL.creative; // #f398aa
const sc = script as unknown as Script;
const timing = getTiming(sc);

const LOGITS = [2.4, 1.8, 1.2, 0.5, -0.3];
const WORDS = ["blue", "clear", "grey", "wide", "pink"];
const XS = [-1.6, -0.8, 0, 0.8, 1.6];
const TW_Z = -0.8;
const TMIN = 0.2, TMAX = 4.5;

const probs = (T: number) => { const e = LOGITS.map((l) => Math.exp(l / T)); const s = e.reduce((a, b) => a + b, 0); return e.map((x) => x / s); };

/** Temperature setting over the film: pure function of absolute time, anchored to the narration. */
function tempAt(T: Timeline, t: number) {
  const s3 = T.sentence(3), s4 = T.sentence(4), s6 = T.sentence(6), s9 = T.sentence(9);
  const lo = Math.log(0.22), hi = Math.log(TMAX);
  return Math.exp(track(t, [[0, 0], [s3.s + 0.15, 0], [s3.s + 1.0, -0.55], [s3.s + 1.9, 0.5], [s3.e + 0.05, 0], [s4.s + 0.3, 0], [s4.s + 1.5, lo], [s6.s + 0.25, lo], [s6.s + 1.7, hi], [s9.s - 0.3, hi], [s9.s + 1.4, 0], [T.total, 0]]));
}
const dialAngle = (T: number) => ((Math.log(T) - Math.log(TMIN)) / (Math.log(TMAX) - Math.log(TMIN)) - 0.5) * (Math.PI * 1.5);

function makeDial() {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({ color: "#6b3a4a", metalness: 0.9, roughness: 0.22, clearcoat: 0.6, envMapIntensity: 1.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.02, 0.22, 72), metal); body.rotation.x = Math.PI / 2; g.add(body);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.045, 20, 96), new THREE.MeshPhysicalMaterial({ color: ACCENT, metalness: 1, roughness: 0.18, envMapIntensity: 1.5 })); bezel.position.z = 0.115; g.add(bezel);
  // face with printed labels
  const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!;
  const gr = x.createRadialGradient(256, 230, 20, 256, 256, 256); gr.addColorStop(0, "#2c1620"); gr.addColorStop(1, "#150a10");
  x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
  x.fillStyle = "rgba(247,242,228,.88)"; x.font = "800 38px Helvetica, Arial, sans-serif"; x.textAlign = "center";
  x.fillText("LOW", 112, 440); x.fillText("HIGH", 400, 440);
  x.font = "700 24px Helvetica, Arial, sans-serif"; x.fillStyle = ACCENT; (x as unknown as { letterSpacing: string }).letterSpacing = "4px"; x.fillText("TEMPERATURE", 256, 158);
  const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.88, 72), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55, metalness: 0.2 })); face.position.z = 0.112; g.add(face);
  // ticks
  const N = 28; const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.13, 0.03), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  const d = new THREE.Object3D(); const ang: number[] = [];
  for (let i = 0; i < N; i++) { const a = (i / (N - 1) - 0.5) * Math.PI * 1.5; ang.push(a); d.position.set(Math.sin(a) * 0.74, Math.cos(a) * 0.74, 0.14); d.rotation.set(0, 0, -a); d.updateMatrix(); ticks.setMatrixAt(i, d.matrix); ticks.setColorAt(i, new THREE.Color("#4a2a36")); }
  g.add(ticks);
  // needle
  const needle = new THREE.Group(); needle.position.z = 0.16;
  const nb = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.62, 0.04), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: col(ACCENT), emissiveIntensity: 2.4, roughness: 0.3 })); nb.position.y = 0.31; needle.add(nb);
  const tip = glowSprite(ACCENT, 0.5, 0.7); tip.position.y = 0.62; needle.add(tip);
  g.add(needle);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 48), new THREE.MeshPhysicalMaterial({ color: "#d9c3cb", metalness: 1, roughness: 0.18, envMapIntensity: 1.6 })); hub.rotation.x = Math.PI / 2; hub.position.z = 0.19; g.add(hub);
  const halo = glowSprite(ACCENT, 4.2, 0.22); halo.position.z = -0.2; g.add(halo);
  const readout = liveLabel(1.1, [330, 120], { size: 78, color: C.cream, weight: 800, bg: "rgba(12,6,10,.8)", border: ACCENT, borderW: 5, glow: ACCENT }); readout.mesh.position.set(2.25, 0, 0.3); g.add(readout.mesh);
  const tmp = new THREE.Color(); const lit = col("#ffd0dc"), dim = col("#4a2a36");
  const set = (T: number) => {
    const a = dialAngle(T); needle.rotation.z = -a;
    for (let i = 0; i < N; i++) { tmp.copy(ang[i] <= a + 0.001 ? lit.clone().lerp(col(ACCENT), 0.4) : dim); ticks.setColorAt(i, tmp); }
    if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true;
    readout.repaint(T < 1 ? `T ${T.toFixed(2)}` : `T ${T.toFixed(1)}`);
  };
  return { group: g, set };
}

type Opts = { sparkles?: boolean; prompt?: boolean; cam: (T: Timeline, dur: number) => ShotInstance["cam"] };

/** The studio: reflective floor, dial in front, five probability towers behind. Everything derives from tempAt(abs). */
function studio(ctx: ShotCtx, o: Opts, dur: number): ShotInstance {
  const T = ctx.T; const g = new THREE.Group(); addLights(g, ACCENT);
  const spot = new THREE.SpotLight("#ffd9e4", 220, 40, 0.55, 0.7, 1.4); spot.position.set(0, 12, 8); spot.target.position.set(0, 1, TW_Z); g.add(spot, spot.target);
  const back = backdrop("#2a0f1d", "#0b0509", "#f398aa", 0.5, 120, 70, 0.55); back.position.set(0, 12, -34); g.add(back);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 96), new THREE.MeshStandardMaterial({ color: "#2c1220", metalness: 1, roughness: 0.3, envMap: ctx.env, envMapIntensity: 0.3, transparent: true, opacity: 0.8 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.26, 128), new THREE.MeshBasicMaterial({ color: col(ACCENT), transparent: true, opacity: 0.35, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.01, TW_Z); g.add(ring);

  const dial = makeDial(); dial.group.position.set(0, 3.3, -1.9); dial.group.scale.setScalar(0.76); g.add(dial.group);

  const geo = new THREE.CylinderGeometry(0.3, 0.3, 1, 48); geo.translate(0, 0.5, 0);
  const mk = (mirror: boolean) => {
    const grp = new THREE.Group(); if (mirror) grp.scale.y = -1; grp.position.set(0, 0, 0);
    return grp;
  };
  const towersG = mk(false), mirrorG = mk(true); g.add(towersG, mirrorG);
  type Tw = { mesh: THREE.Mesh; mir: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; cap: THREE.Sprite; chip: THREE.Sprite };
  const tw: Tw[] = XS.map((x, i) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: "#e58aa4", metalness: 0.15, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: col(ACCENT), emissiveIntensity: 0.4, envMapIntensity: 1.3 });
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, 0, TW_Z); towersG.add(mesh);
    const mm = new THREE.Mesh(geo, mat); mm.position.set(x, 0, TW_Z); mirrorG.add(mm);
    const cap = glowSprite(ACCENT, 1.1, 0.4); g.add(cap);
    const chip = labelSprite(WORDS[i], 0.82, [256, 120], { size: 64, color: C.cream, bg: "rgba(24,8,16,.82)", border: ACCENT, borderW: 5 }); g.add(chip);
    return { mesh, mir: mm, mat, cap, chip };
  });
  const mirrorMatFade = 0.35; void mirrorMatFade;

  const s2 = T.sentence(2), s7 = T.sentence(7), s8 = T.sentence(8);
  // sparkles
  const mkSp = (hex: string) => { const gg = new THREE.Group(); const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 20), new THREE.MeshBasicMaterial({ color: col(hex), toneMapped: false })); const gl = glowSprite(hex, 1.1, 0.95); gg.add(core, gl); gg.visible = false; g.add(gg); return gg; };
  const sp1 = mkSp("#fff1f6"), sp2 = mkSp("#ffd36b");
  const seq = [1, 3, 0, 2, 4, 1, 2, 0]; const HOP = 0.52;
  const card = labelSprite("The sky is …", 2.6, [640, 190], { size: 74, color: C.cream, bg: "rgba(20,8,14,.84)", border: ACCENT, borderW: 6, sub: "same prompt, asked twice", subSize: 34, subColor: ACCENT });
  card.position.set(0, 2.3, TW_Z); card.visible = false; g.add(card);
  const m = motes(150, [22, 10, 22], "#ffc4d4", 24, 0.07); m.points.position.y = 3; g.add(m.points);

  const topOf = (i: number, hs: number[]) => new THREE.Vector3(XS[i], hs[i], TW_Z);
  const place = (sp: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, u: number) => { sp.position.lerpVectors(a, b, u); sp.position.y += Math.sin(Math.PI * u) * 0.9; };

  return {
    group: g, cam: o.cam(T, dur),
    update: (_l, abs) => {
      const Tt = tempAt(T, abs); const p = probs(Tt);
      dial.set(Tt);
      const hs: number[] = [];
      tw.forEach((w, i) => {
        const rise = easeOutExpo(inv(s2.s - 0.1 + i * 0.1, s2.s + 1.0 + i * 0.1, abs));
        const h = 0.07 + rise * p[i] * 2.1; hs.push(h);
        w.mesh.scale.y = h; w.mir.scale.y = h;
        w.mat.emissiveIntensity = 0.12 + p[i] * 1.0;
        w.cap.position.set(XS[i], h + 0.02, TW_Z); (w.cap.material as THREE.SpriteMaterial).opacity = 0.15 + p[i] * 0.9 * rise;
        w.chip.position.set(XS[i], h + 0.55, TW_Z); (w.chip.material as THREE.SpriteMaterial).opacity = rise;
      });
      // sparkle hops (sentence 7) and paired picks (sentence 8)
      sp1.visible = sp2.visible = false;
      if (o.sparkles) {
        const t0 = s7.s + 0.15;
        if (abs >= t0 && abs < s8.s - 0.1) {
          const k = Math.floor((abs - t0) / HOP), u = ((abs - t0) / HOP) - k; const a = seq[k % seq.length], b = seq[(k + 1) % seq.length];
          sp1.visible = true; place(sp1, topOf(a, hs), topOf(b, hs), smooth(u)); sp1.scale.setScalar(1 + 0.2 * Math.sin(abs * 18));
          const w = tw[b]; if (u > 0.85) w.mat.emissiveIntensity += 1.6 * (u - 0.85) / 0.15;
        }
        const pairs: [number, number][] = [[0, 3], [2, 4], [1, 0]];
        const pt0 = s8.s + 0.15; const PH = 0.95;
        if (abs >= pt0 && abs < s8.e + 0.4) {
          const k = Math.min(pairs.length - 1, Math.floor((abs - pt0) / PH)); const u = Math.min(1, ((abs - pt0) - k * PH) / 0.5);
          const sp0 = new THREE.Vector3(0, 2.3, TW_Z);
          sp1.visible = sp2.visible = true;
          place(sp1, sp0, topOf(pairs[k][0], hs), easeOutCubic(u)); place(sp2, sp0, topOf(pairs[k][1], hs), easeOutCubic(u));
          sp1.position.y += 0.0; if (u > 0.9) { tw[pairs[k][0]].mat.emissiveIntensity += 1.4; tw[pairs[k][1]].mat.emissiveIntensity += 1.4; }
        }
      }
      if (o.prompt) { card.visible = abs > s8.s - 0.1 && abs < s8.e + 0.5; (card.material as THREE.SpriteMaterial).opacity = smooth(inv(s8.s - 0.1, s8.s + 0.25, abs)); }
      m.update(abs);
    },
  };
}

const dur = (T: Timeline, a: number, b: number) => T.end(b) - T.start(a);

export const film: FilmDef = {
  id: "s024", date: "2027-01-24", slug: "The-Temperature-Dial", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 88, root: 45, mode: "lydian", seed: 2401, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const w = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
    const L: [number, number, number] = [0, 0.15, -0.8];
    return [
      { id: "macro", start: 0, end: T.start(2), build: (c) => studio(c, { cam: (T, d) => {
          const s1 = T.sentence(1).s - T.start(0);
          return [{ t: 0, p: w(0.5, 3.5, 5.2), l: [0, 3.05, -1.9], fov: 28 }, { t: s1 - 0.1, p: w(-0.15, 3.45, 4.5), l: [0, 3.0, -1.9], fov: 28, v: 0.6 }, { t: d - 0.1, p: w(0, 1.8, 17), l: L, fov: 30, v: 0.3 }];
        } }, dur(T, 0, 1)) },
      { id: "towers", start: T.start(2), end: T.start(4), trans: "pulse", build: (c) => studio(c, { cam: (T, d) => [{ t: 0, p: w(-4.6, 2.2, 13.5), l: [0, 0.45, -1.2], fov: 30 }, { t: d, p: w(4.2, 2.6, 14.5), l: [0, 0.45, -1.2], fov: 30, v: 0.7 }] }, dur(T, 2, 3)) },
      { id: "cold", start: T.start(4), end: T.start(6), trans: "whip", build: (c) => studio(c, { cam: (T, d) => [{ t: 0, p: w(4.2, 2.8, 13), l: [-0.4, 1.1, -1], fov: 30 }, { t: d * 0.55, p: w(0.4, 2.4, 9), l: [-1.4, 1.4, TW_Z], fov: 30, v: 0.5 }, { t: d, p: w(-0.5, 2.2, 7.4), l: [-1.5, 1.25, TW_Z], fov: 30, v: 0 }] }, dur(T, 4, 5)) },
      { id: "hot", start: T.start(6), end: T.start(7), trans: "pulse", build: (c) => studio(c, { cam: (T, d) => [{ t: 0, p: w(-5.4, 1.2, 13), l: [0, 0.9, -1], fov: 32 }, { t: d, p: w(5.2, 1.8, 13.5), l: [0, 0.9, -1], fov: 32, v: 0.8 }] }, dur(T, 6, 6)) },
      { id: "picks", start: T.start(7), end: T.start(9), trans: "flash", build: (c) => studio(c, { sparkles: true, prompt: true, cam: (T, d) => [{ t: 0, p: w(0, 2.2, 17.5), l: [0, 0.3, -1.2], fov: 30 }, { t: d, p: w(0.4, 2.1, 15.5), l: [0, 0.3, -1.2], fov: 30, v: 0.6 }] }, dur(T, 7, 8)) },
      { id: "rest", start: T.start(9), end: T.total, trans: "dip", build: (c) => studio(c, { cam: (T, d) => [{ t: 0, p: w(-1.2, 1.9, 16.5), l: L, fov: 30 }, { t: d, p: w(0.5, 2.0, 15.5), l: L, fov: 30, v: 0 }] }, T.total - T.start(9)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const k = (a: number, b: number, text: string, hi?: string, sub?: string, top?: number, size?: number) => <Kin t={t} a={a} b={b} text={text} hi={hi} sub={sub} fmt={fmt} accent={ACCENT} top={top} size={size} />;
    const s = (i: number) => T.sentence(i);
    return <>
      {k(s(0).s + 0.9, s(0).e + 0.2, "One number", "number")}
      {k(T.find("temperature").s - 0.05, s(1).e + 0.1, "Temperature", undefined, undefined)}
      {k(T.find("score").s - 0.05, s(2).e + 0.1, "Scores", undefined, undefined)}
      {k(T.find("rescales").s - 0.05, s(3).e + 0.1, "Rescaled", undefined, undefined)}
      {k(T.find("low").s - 0.05, s(4).e + 0.2, "Turn it low", "low")}
      {k(T.find("safe").s - 0.05, s(5).e + 0.1, "Steady", undefined, undefined)}
      {k(T.find("high").s - 0.05, s(6).e + 0.2, "Turn it high", "high")}
      {k(T.find("surprising").s - 0.1, s(7).e + 0.1, "Varied", undefined, undefined)}
      {k(s(8).s + 0.1, s(8).e + 0.2, "Different answers", undefined, undefined, 90, 96)}
      {k(T.find("depends").s - 0.1, T.total - 1.8, "It depends", "depends")}
    </>;
  },
};
