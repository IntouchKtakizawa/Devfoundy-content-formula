import React from "react";
import * as THREE from "three";
import { FONT_SANS, FONT_SERIF } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { clamp, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes, col } from "../kit/stage";
import { F, additive, canvasTex, darkFloor, kin, labelPlane } from "../kit/props/film-f-common";
import { cardTex, digitWheelTex, gearGeo, windowTex } from "../kit/props/film-f-ada";
import script from "../scripts/s029.json";

const PEACH = "#ffb482";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const T = new Timeline(timing);
const S = (i: number) => T.sentence(i);
const tYear = F(T, "eighteen forty-three").s;
const tAda = F(T, "ada lovelace").s;
const tEngineW = F(T, "analytical engine").s;
const tCards = F(T, "punched cards").s;
const tLoom = F(T, "looms").s;
const tBern = F(T, "bernoulli numbers").s;
const tMusic = F(T, "music").s;
const tGP = F(T, "general-purpose").s;
const tLap = F(T, "laptop");
const tSoft = F(T, "software").s;
const tCent = F(T, "century").s;
const tDisS = S(6).s + 0.4, tDisE = tLap.e + 0.1;

const NC = 8; // cards
const NW = 11; // wheels per column
const COLX = [-1.05, -0.55, -0.05, 0.45];

function world(ctx: ShotCtx): { group: THREE.Group; update: (abs: number) => void } {
  const g = new THREE.Group();
  // ---- lights ----
  g.add(new THREE.AmbientLight(0xffe2c4, 0.5));
  const key = new THREE.DirectionalLight(0xffdcb8, 2.6); key.position.set(4, 8, 9); g.add(key);
  const rim = new THREE.PointLight(col(PEACH), 70, 40, 1.5); rim.position.set(-6, 4, -3); g.add(rim);
  const lamp = new THREE.PointLight(0xffc98a, 60, 30, 1.6); lamp.position.set(3, 6, 4); g.add(lamp);
  // ---- backdrop ----
  g.add(darkFloor(ctx.env, 0, 80, "#1c1008", 0.34, 0.55));
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), additive(windowTex(), "#ff8a4a", 0.13)); win1.position.set(0, 6, -9); g.add(win1);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5, 14), additive(canvasTex(64, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "rgba(255,200,150,.9)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 256); }), "#ffb482", 0.1)); shaft.position.set(2, 5, -4); shaft.rotation.z = -0.35; g.add(shaft);
  const dark = new THREE.MeshStandardMaterial({ color: "#3a2711", metalness: 1, roughness: 0.45, envMap: ctx.env, envMapIntensity: 0.8 });
  const bg: [THREE.Mesh, number][] = [];
  ([[-4.2, 4.2, -6.5, 2.2, 30, 0.12], [3.8, 6.4, -7.5, 2.8, 36, -0.09], [4.6, 1.4, -5.5, 1.5, 22, 0.15], [-3.0, 0.8, -4.5, 1.1, 18, -0.2]] as const).forEach(([x, y, z, r, t, sp]) => {
    const m = new THREE.Mesh(gearGeo(t, r, r * 0.88, r * 0.12, 0.3), dark); m.position.set(x, y, z); g.add(m); bg.push([m, sp]);
  });
  const rnd = mulberry32(29);
  const shelf = new THREE.MeshStandardMaterial({ color: "#241608", metalness: 0.3, roughness: 0.7 });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8 + rnd() * 1.2, 0.5 + rnd() * 1.6, 0.8), shelf); b.position.set(-9 + i * 3.4 + rnd(), 0.5 + rnd(), -9.5 + rnd()); g.add(b); }
  const lampS = [[-3.2, 6.8, -3], [3.6, 7.4, -3.5], [0.4, 8, -6]];
  for (const [x, y, z] of lampS) { const s = glowSprite("#ffc27a", 2.2, 0.55); s.position.set(x, y, z); g.add(s); }
  const mt = motes(110, [12, 8, 10], "#ffd2a0", 29, 0.045); mt.points.position.set(0, 3, 0); g.add(mt.points);

  // ---- materials ----
  const brass = new THREE.MeshStandardMaterial({ color: "#c99a52", metalness: 1, roughness: 0.28, envMap: ctx.env, envMapIntensity: 1.5, emissive: col(PEACH), emissiveIntensity: 0, transparent: true });
  const brassD = new THREE.MeshStandardMaterial({ color: "#8d6630", metalness: 1, roughness: 0.4, envMap: ctx.env, envMapIntensity: 1.2, emissive: col(PEACH), emissiveIntensity: 0, transparent: true });
  const wheelTex = digitWheelTex();
  const wheelSide = new THREE.MeshStandardMaterial({ map: wheelTex, metalness: 0.9, roughness: 0.32, envMap: ctx.env, envMapIntensity: 1.2, emissive: col(PEACH), emissiveIntensity: 0, transparent: true });
  const engMats = [brass, brassD, wheelSide];

  // ---- engine ----
  const root = new THREE.Group(); g.add(root);
  const eg = new THREE.Group(); eg.position.x = -0.3; root.add(eg);
  const baseP = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.18, 1.4, 3, 0.04), brassD); baseP.position.set(0.1, 0.09, 0); eg.add(baseP);
  const topP = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.14, 1.4, 3, 0.04), brassD); topP.position.set(0.1, 3.18, 0); eg.add(topP);
  for (const x of [-1.45, 1.65]) for (const z of [-0.55, 0.55]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 14), brass); r.position.set(x, 1.62, z); eg.add(r); }
  const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.075, 40);
  const wheels: THREE.Mesh[] = [];
  const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 3.0, 10);
  COLX.forEach((x, c) => {
    const rod = new THREE.Mesh(rodGeo, brass); rod.position.set(x, 1.65, -0.15); eg.add(rod);
    for (let i = 0; i < NW; i++) { const w = new THREE.Mesh(wheelGeo, [wheelSide, brass, brass]); w.position.set(x, 0.38 + i * 0.245, -0.15); eg.add(w); wheels.push(w); }
  });
  // mill gears (right)
  const gA = new THREE.Mesh(gearGeo(24, 0.62, 0.54, 0.08, 0.1), brass); gA.position.set(1.35, 0.95, 0.5); eg.add(gA);
  const gB = new THREE.Mesh(gearGeo(18, 0.47, 0.4, 0.07, 0.1), brassD); gB.position.set(1.35, 2.05, 0.6); eg.add(gB);
  const gC = new THREE.Mesh(gearGeo(12, 0.32, 0.26, 0.06, 0.1), brass); gC.position.set(0.7, 2.3, 0.5); eg.add(gC);
  const rodsF = [[1.35, 0.95], [1.35, 2.05], [0.7, 2.3]];
  for (const [x, y] of rodsF) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), brass); r.rotation.x = Math.PI / 2; r.position.set(x, y, 0.4); eg.add(r); }
  const plaque = labelPlane("ANALYTICAL ENGINE", 2.3, 0.2, { color: "#ffd9a8", font: FONT_SERIF, px: 768, weight: 700 }); plaque.position.set(0.1, 0.12, 0.72); eg.add(plaque);
  const plaqueM = plaque.material as THREE.MeshBasicMaterial;

  // ---- ribbon of cards ----
  const curve = new THREE.CatmullRomCurve3([[-2.1, 5.8, 0.3], [-1.75, 4.9, 0.45], [-1.25, 4.0, 0.6], [-0.95, 3.4, 0.75], [-0.85, 3.0, 0.8]].map((a) => new THREE.Vector3(...(a as [number, number, number]))));
  const cardGeo = new THREE.PlaneGeometry(0.46, 0.29);
  const cards: { grp: THREE.Group; mat: THREE.MeshStandardMaterial; back: THREE.Mesh; i: number }[] = [];
  for (let i = 0; i < NC; i++) {
    const { map, alpha } = cardTex(i);
    const mat = new THREE.MeshStandardMaterial({ color: "#b8a888", map, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, emissive: col(PEACH), emissiveMap: map, emissiveIntensity: 0, transparent: true });
    const m = new THREE.Mesh(cardGeo, mat);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.27), new THREE.MeshBasicMaterial({ color: col("#ffb070").multiplyScalar(2.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); back.position.z = -0.04;
    const grp = new THREE.Group(); grp.add(back, m); root.add(grp); cards.push({ grp, mat, back, i });
  }
  // reader frame + spool
  const reader = new THREE.Group();
  for (const [sx, sy, w, h] of [[-0.62, 0, 0.07, 1.0], [0.62, 0, 0.07, 1.0], [0, 0.5, 1.3, 0.07], [0, -0.5, 1.3, 0.07]] as const) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), brass); b.position.set(sx, sy, 0); reader.add(b); }
  const pins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.25, 8), brass, 40); const pd = new THREE.Object3D();
  for (let i = 0; i < 40; i++) { pd.position.set(-0.5 + (i % 10) * 0.111, -0.18 + Math.floor(i / 10) * 0.12, 0.3); pd.rotation.set(Math.PI / 2, 0, 0); pd.updateMatrix(); pins.setMatrixAt(i, pd.matrix); }
  reader.add(pins);
  const rp = curve.getPointAt(0.42); reader.position.set(rp.x, rp.y, rp.z + 0.1); reader.rotation.z = 0.5; root.add(reader);
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 32), brassD); spool.rotation.x = Math.PI / 2; spool.position.set(-2.2, 6.0, 0.15); root.add(spool);
  const spoolR = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 10, 40), brass); spoolR.position.copy(spool.position); spoolR.position.z += 0.38; root.add(spoolR);

  // ---- notes page (Ada's notes) ----
  const pageTex = canvasTex(420, 560, (c) => {
    c.fillStyle = "#f3e7c9"; c.fillRect(0, 0, 420, 560); c.strokeStyle = "#a07a3c"; c.lineWidth = 5; c.strokeRect(8, 8, 404, 544);
    c.fillStyle = "#4a3214"; c.font = "800 54px Georgia, serif"; c.textAlign = "left"; c.fillText("Notes", 40, 90);
    c.font = "600 30px Georgia, serif"; c.fillText("1843", 40, 134);
    c.strokeStyle = "#6b4a1e"; c.lineWidth = 3; const r2 = mulberry32(5);
    for (let k = 0; k < 14; k++) { c.beginPath(); let x = 40; const y = 190 + k * 26; c.moveTo(x, y); while (x < 360 - r2() * 90) { x += 12; c.lineTo(x, y + (r2() - 0.5) * 7); } c.stroke(); }
  });
  const pageMat = new THREE.MeshBasicMaterial({ map: pageTex, transparent: true, toneMapped: false, side: THREE.DoubleSide });
  const page = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.0, 0.02, 2, 0.01), pageMat); page.position.set(-1.4, 2.3, 2.6); g.add(page);

  // ---- stave + notes ----
  const stave = new THREE.Group(); stave.position.set(0.55, 4.1, 0.6);
  const lineM = new THREE.MeshBasicMaterial({ color: col("#ffd9a8").multiplyScalar(1.4), transparent: true, toneMapped: false });
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.012, 0.01), lineM); l.position.set(1.1, k * 0.12, 0); stave.add(l); }
  g.add(stave);
  const noteM = new THREE.MeshBasicMaterial({ color: col("#ffd9a8").multiplyScalar(1.8), transparent: true, toneMapped: false });
  const NN = 9; const notes: { grp: THREE.Group; sx: number; sy: number; ex: number; ey: number }[] = [];
  const steps = [0, 2, 4, 3, 5, 4, 2, 1, 0];
  for (let k = 0; k < NN; k++) {
    const grp = new THREE.Group(); const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), noteM); head.scale.set(1.4, 1, 0.5); head.rotation.z = 0.35; grp.add(head);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.3, 0.01), noteM); stem.position.set(0.075, 0.15, 0); grp.add(stem); g.add(grp);
    notes.push({ grp, sx: COLX[k % 4] - 0.3, sy: 3.3, ex: 0.55 + 0.25 + k * 0.24, ey: 4.1 + steps[k] * 0.06 });
  }

  // ---- laptop ----
  const lap = new THREE.Group(); g.add(lap);
  const alum = new THREE.MeshStandardMaterial({ color: "#d3ccc2", metalness: 1, roughness: 0.28, envMap: ctx.env, envMapIntensity: 1.5, transparent: true });
  const keys = new THREE.MeshStandardMaterial({ color: "#2a2018", metalness: 0.4, roughness: 0.6, transparent: true });
  const scrTex = canvasTex(64, 64, (c) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#ffd9b0"); gr.addColorStop(1, "#ff9d5f"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const scrM = new THREE.MeshBasicMaterial({ map: scrTex, transparent: true, toneMapped: false, color: col("#ffffff").multiplyScalar(1.15) });
  const lbase = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.1, 1.7, 3, 0.04), alum); lbase.position.y = 0.05; lap.add(lbase);
  const lkeys = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.02, 0.9), keys); lkeys.position.set(0, 0.105, 0.1); lap.add(lkeys);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.1, -0.85); hinge.rotation.x = -0.26; lap.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.6, 0.06, 3, 0.03), alum); lid.position.y = 0.8; hinge.add(lid);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.42), scrM); scr.position.set(0, 0.8, 0.034); hinge.add(scr);
  const lapGlow = glowSprite(PEACH, 6, 0); lapGlow.position.set(0, 1.0, 0.3); lap.add(lapGlow);
  lap.visible = false;

  // ---- dissolve particles ----
  const NP = 1100; const pr = mulberry32(2929);
  const src = new Float32Array(NP * 3), dst = new Float32Array(NP * 3), rr = new Float32Array(NP * 2), pos = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) {
    src[i * 3] = -1.6 + pr() * 3.3; src[i * 3 + 1] = pr() * 3.4; src[i * 3 + 2] = -0.5 + pr() * 1.2;
    if (pr() > 0.45) { dst[i * 3] = (pr() - 0.5) * 2.5; dst[i * 3 + 1] = 0.1; dst[i * 3 + 2] = (pr() - 0.5) * 1.7; }
    else { const h = pr() * 1.6; dst[i * 3] = (pr() - 0.5) * 2.5; dst[i * 3 + 1] = 0.1 + h * Math.cos(0.26); dst[i * 3 + 2] = -0.85 - h * Math.sin(0.26); }
    rr[i * 2] = pr(); rr[i * 2 + 1] = pr() - 0.5;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: col("#ffc490"), size: 0.07, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); pts.frustumCulled = false; g.add(pts);

  const tmpM = new THREE.Matrix4(), vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), vt = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  const dm = new THREE.Object3D();
  const act = (abs: number) => smooth(inv(S(4).s, S(4).s + 2, abs)) * (1 - smooth(inv(S(5).e, S(5).e + 2, abs)));

  const update = (abs: number) => {
    const solid = smooth(inv(S(2).s + 0.1, S(2).s + 2.4, abs));
    const ghost = smooth(inv(S(1).s + 0.3, S(1).s + 1.8, abs));
    const dis = smooth(inv(tDisS, tDisE, abs));
    const reb = smooth(inv(S(7).s - 0.1, S(7).s + 1.8, abs));
    const engA = Math.max(Math.max(solid, 0.18 * ghost) * (1 - dis), reb);
    const cardA = Math.max(1 - dis, reb);
    const em = (1 - solid) * 1.1 * (1 - reb);
    for (const m of engMats) { m.opacity = engA; m.emissiveIntensity = em; m.depthWrite = engA > 0.97; m.visible = engA > 0.005; }
    plaqueM.opacity = engA * solid;
    const sh = reb;
    root.scale.setScalar(lerp(1, 0.58, sh)); root.position.set(lerp(0, -0.75, sh), 0, 0);
    // wheels / gears
    const spin = abs * 0.5 + 3.2 * Math.pow(act(abs), 1) * (abs - S(4).s) * 0.12;
    wheels.forEach((w, i) => { w.rotation.y = spin * (0.5 + (i % 5) * 0.23) + i * 0.7; });
    gA.rotation.z = abs * 0.45 + spin * 0.08; gB.rotation.z = -(abs * 0.45 + spin * 0.08) * 24 / 18 + 0.1; gC.rotation.z = (abs * 0.45 + spin * 0.08) * 24 / 12 * 0.5 + 0.2;
    bg.forEach(([m, sp], i) => { m.rotation.z = abs * sp + i; });
    // cards
    const feed = abs * 0.062;
    const front = inv(S(4).s + 0.2, S(4).e - 0.2, abs);
    cards.forEach((c) => {
      const raw = (((c.i / NC + feed) % 1) + 1) % 1; const u = raw * 0.94;
      curve.getPointAt(u, vx); curve.getTangentAt(u, vt);
      vt.z *= 0.2; vt.normalize(); vy.crossVectors(up, vt).normalize(); vz.crossVectors(vt, vy).normalize();
      tmpM.makeBasis(vt, vy, vz); c.grp.quaternion.setFromRotationMatrix(tmpM); c.grp.position.copy(vx);
      const edge = smooth(inv(0, 0.04, raw)) * (1 - smooth(inv(0.88, 0.97, raw)));
      c.grp.scale.setScalar(Math.max(0.001, edge * cardA)); c.grp.visible = edge * cardA > 0.01;
      const seq = smooth(clamp((front * 1.0 - raw) / 0.12)) * (front > 0 ? 1 : 0);
      const gl = Math.max(seq * (front < 1.0 ? 1 : 0.7), (abs > S(3).s && abs < S(4).s ? 0.35 : 0));
      c.mat.emissiveIntensity = 0.02 + 0.35 * gl + (abs > S(4).e ? 0.1 : 0);
      (c.back.material as THREE.MeshBasicMaterial).opacity = 0.8 + 0.2 * gl;
    });
    reader.visible = cardA > 0.01; spool.visible = reader.visible; spoolR.visible = reader.visible; spool.rotation.y = abs * 0.3;
    // page
    const pk = win(abs, S(1).s - 0.2, S(1).s + 0.6, S(2).s - 0.1, S(2).s + 0.7);
    page.visible = pk > 0.01; pageMat.opacity = pk; page.position.y = 2.3 + Math.sin(abs * 1.1) * 0.06; page.rotation.set(0.05, 0.35 + Math.sin(abs * 0.6) * 0.06, -0.06 + Math.sin(abs * 0.9) * 0.02);
    // stave + notes
    const sk = smooth(inv(tMusic - 0.5, tMusic + 0.2, abs)) * (1 - smooth(inv(tDisS, tDisS + 0.6, abs)));
    stave.visible = sk > 0.01; lineM.opacity = sk;
    notes.forEach((n, k) => {
      const t0 = tMusic - 0.1 + k * 0.22; const e = smooth(inv(t0, t0 + 1.1, abs));
      n.grp.visible = e > 0.01 && sk > 0.01; n.grp.position.set(lerp(n.sx, n.ex, e), lerp(n.sy, n.ey, e) + Math.sin(e * Math.PI) * 0.5, 0.8);
      n.grp.scale.setScalar(0.6 + 0.4 * e);
    });
    // laptop + dissolve
    const lp = dis;
    lap.visible = lp > 0.01 || reb > 0; const lx = lerp(0, 1.2, reb), ls = lerp(1.15, 0.62, reb);
    lap.position.set(lx, 0, 0); lap.scale.setScalar(ls); lap.rotation.y = Math.sin(abs * 0.4) * 0.1 - 0.15 * reb;
    for (const m of [alum, keys]) { m.opacity = lp; }
    scrM.opacity = lp; (lapGlow.material as THREE.SpriteMaterial).opacity = 0.45 * lp;
    const pa = dis > 0.001 && dis < 0.999;
    pts.visible = pa;
    if (pa) {
      for (let i = 0; i < NP; i++) {
        const e = smooth(clamp(dis * 1.6 - rr[i * 2] * 0.6)); const sw = Math.sin(e * Math.PI) * rr[i * 2 + 1] * 1.6;
        pos[i * 3] = lerp(src[i * 3] - 0.3, dst[i * 3] * ls + lx, e) + sw; pos[i * 3 + 1] = lerp(src[i * 3 + 1], dst[i * 3 + 1] * ls, e) + Math.sin(e * Math.PI) * 0.4; pos[i * 3 + 2] = lerp(src[i * 3 + 2], dst[i * 3 + 2] * ls, e);
      }
      pg.attributes.position.needsUpdate = true;
    }
    mt.update(abs);
    rim.intensity = 70 * (1 - 0.3 * dis); void dm;
  };
  return { group: g, update };
}

const shot = (cam: (D: number) => ShotInstance["cam"], D: number) => (ctx: ShotCtx): ShotInstance => { const w = world(ctx); return { group: w.group, cam: cam(D), update: (_l: number, abs: number) => w.update(abs) }; };
const v = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const film: FilmDef = {
  id: "s029", date: "2027-01-29", slug: "The-First-Programmer", title: sc.title, format: "short", accent: PEACH, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  grade: { bloom: 0.5 },
  shots: (TT): ShotDef[] => {
    const d = (a: number, b: number) => TT.start(b) - TT.start(a);
    return [
      { id: "macro", start: 0, end: TT.start(1), build: shot((D) => [
        { t: 0, p: v(-1.0, 4.35, 5.0), l: v(-1.35, 4.05, 0.4), fov: 30, v: 0.6 },
        { t: D, p: v(-1.7, 4.9, 4.4), l: v(-1.5, 4.5, 0.4), fov: 30, v: 0 }], TT.start(1)) },
      { id: "notes", start: TT.start(1), end: TT.start(2), trans: "dip", build: shot((D) => [
        { t: 0, p: v(-0.5, 2.4, 8.2), l: v(-0.6, 2.0, 2.2), fov: 32, v: 0.5 },
        { t: D, p: v(0.4, 2.3, 14.6), l: v(0.0, 1.3, 0), fov: 34, v: 0 }], d(1, 2)) },
      { id: "engine", start: TT.start(2), end: TT.start(4), trans: "cut", build: shot((D) => [
        { t: 0, p: v(2.4, 1.0, 7.4), l: v(0.9, 0.8, 0.5), fov: 32, v: 0.7 },
        { t: D * 0.5, p: v(0.6, 2.2, 15.8), l: v(0, 1.0, 0), fov: 34, v: 0.5 },
        { t: D, p: v(-0.9, 3.4, 9.5), l: v(-1.1, 3.2, 0.6), fov: 32, v: 0 }], d(2, 4)) },
      { id: "sequence", start: TT.start(4), end: TT.start(5), trans: "pulse", build: shot((D) => [
        { t: 0, p: v(-2.2, 5.0, 7.6), l: v(-1.2, 4.0, 0.5), fov: 32, v: 0.5 },
        { t: D, p: v(0.0, 2.6, 9.6), l: v(-0.7, 2.6, 0.5), fov: 32, v: 0 }], d(4, 5)) },
      { id: "music", start: TT.start(5), end: TT.start(6), trans: "whip", build: shot((D) => [
        { t: 0, p: v(0.2, 3.0, 12.5), l: v(-0.1, 1.8, 0), fov: 34, v: 0.4 },
        { t: D, p: v(0.4, 3.6, 14.2), l: v(0.3, 2.2, 0), fov: 34, v: 0 }], d(5, 6)) },
      { id: "laptop", start: TT.start(6), end: TT.start(7), trans: "flash", build: shot((D) => [
        { t: 0, p: v(-0.4, 2.2, 13.8), l: v(0.1, 1.0, 0), fov: 34, v: 0.3 },
        { t: D, p: v(0.5, 1.8, 11.6), l: v(0.1, 0.9, 0), fov: 33, v: 0 }], d(6, 7)) },
      { id: "calm", start: TT.start(7), end: TT.total, trans: "dip", build: shot((D) => [
        { t: 0, p: v(0.1, 1.9, 11.0), l: v(0.1, 0.5, 0), fov: 33, v: 0.3 },
        { t: D, p: v(0.2, 2.1, 13.6), l: v(0.2, 0.5, 0), fov: 33, v: 0 }], TT.total - TT.start(7)) },
    ];
  },
  overlay: ({ t }) => {
    const top = 220;
    const SERIF = FONT_SERIF;
    return <>
      {kin("a", t, F(T, "before").s - 0.1, S(0).e, <>Before computers</>, { top, size: 112, font: SERIF, weight: 700, spacing: -2 })}
      {kin("b", t, F(T, "a program").s - 0.1, S(0).e + 0.3, <>a <span style={{ color: PEACH }}>program</span></>, { top: 330, size: 150, font: SERIF, weight: 800 })}
      {kin("yr", t, tYear - 0.1, S(1).e - 0.2, <>1843</>, { top: 200, size: 230, color: PEACH, font: SERIF, weight: 800 })}
      {kin("ada", t, tAda - 0.1, S(1).e - 0.2, <>Ada Lovelace</>, { top: 480, size: 96, font: SERIF, weight: 700, spacing: -1 })}
      {kin("eng", t, tEngineW - 0.1, S(2).e, <>Analytical<br />Engine</>, { top: 200, size: 130, font: SERIF, weight: 800, color: "#ffe2c0" })}
      {kin("cards", t, tCards - 0.1, S(3).e, <>Punched cards</>, { top: 200, size: 112, font: SERIF, weight: 800, color: PEACH })}
      {kin("loom", t, tLoom - 0.15, S(3).e + 0.1, <>from weaving looms</>, { top: 340, size: 76, font: SERIF, weight: 600, spacing: -1 })}
      {kin("bern", t, tBern - 0.15, S(4).e, <>Bernoulli<br />numbers</>, { top: 200, size: 128, font: SERIF, weight: 800, color: "#ffe2c0" })}
      {kin("big", t, S(5).s + 0.2, tMusic - 0.1, <>Something bigger</>, { top: 200, size: 108, font: SERIF, weight: 800 })}
      {kin("mus", t, tMusic - 0.1, S(5).e, <>even <span style={{ color: PEACH }}>music</span></>, { top: 200, size: 150, font: SERIF, weight: 800 })}
      {kin("gp", t, tGP - 0.1, tLap.s - 0.2, <>General-purpose<br />machine</>, { top: 200, size: 104, font: SERIF, weight: 800 })}
      {kin("lap", t, tLap.s - 0.15, S(6).e, <>= your <span style={{ color: PEACH }}>laptop</span></>, { top: 200, size: 128, font: SERIF, weight: 800 })}
      {kin("soft", t, tSoft - 0.1, tCent - 0.5, <>Software first</>, { top: 190, size: 128, font: SERIF, weight: 800, color: PEACH })}
      {kin("cent", t, tCent - 0.4, S(7).e - 0.1, <>hardware: a century later</>, { top: 190, size: 78, font: SERIF, weight: 700, spacing: -1 })}
    </>;
  },
};
void FONT_SANS;
