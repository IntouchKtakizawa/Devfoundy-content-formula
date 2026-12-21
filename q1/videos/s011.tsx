import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../../components/brand/tokens";
import { easeInCubic, easeOutBack, easeOutCubic, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { motes, panel } from "../kit/stage";
import { chains, halo, keywords, lc, phrase, sceneFog, textPlane } from "../kit/props/film-c-common";
import script from "../scripts/s011.json";

const ACCENT = SCHOOL.creative; // #f398aa
const sc = script as unknown as Script;
const timing = getTiming(sc);
const HX = 0.65, HR = 0.95; // hole centre x / radius
const PX = -2.4, PTOP = 2.6; // signpost
const ARROW_A = -0.62, ARROW_L = 3.1;

function arrowGeo() {
  const sh = new THREE.Shape(); const L = ARROW_L, h = 0.24, hh = 0.5, hl = 0.8;
  sh.moveTo(0.12, -h); sh.lineTo(L - hl, -h); sh.lineTo(L - hl, -hh); sh.lineTo(L, 0); sh.lineTo(L - hl, hh); sh.lineTo(L - hl, h); sh.lineTo(0.12, h); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); geo.translate(0, 0, -0.07); return geo;
}

function buildStage(ctx: ShotCtx) {
  const T = ctx.T; const g = new THREE.Group(); const S = (i: number) => T.sentence(i);
  const fogApply = sceneFog(g, "#07060c", 0.012);
  g.add(new THREE.AmbientLight(0xffffff, 0.12));
  const spot = new THREE.SpotLight(0xffe6ee, 900, 40, 0.26, 0.7, 2); spot.position.set(HX, 14, 0.5); spot.target.position.set(HX, 0, 0); g.add(spot, spot.target);
  const rimL = new THREE.PointLight(lc(ACCENT), 40, 18, 1.6); rimL.position.set(-6, 3, -5); g.add(rimL);
  const fillL = new THREE.PointLight(0x8e92ff, 22, 22, 1.6); fillL.position.set(6, 2.5, 6); g.add(fillL);
  const flash = new THREE.PointLight(0xff3a52, 0, 12, 1.3); flash.position.set(0.6, 1.4, 1.2); g.add(flash);
  // floor
  const fShape = new THREE.Shape(); fShape.moveTo(-70, -70); fShape.lineTo(70, -70); fShape.lineTo(70, 70); fShape.lineTo(-70, 70); fShape.closePath();
  const hp = new THREE.Path(); hp.absarc(HX, 0, HR, 0, Math.PI * 2, true); fShape.holes.push(hp);
  const floorM = new THREE.Mesh(new THREE.ShapeGeometry(fShape, 48), new THREE.MeshStandardMaterial({ color: lc("#08070d"), metalness: 0.92, roughness: 0.16, envMap: ctx.env, envMapIntensity: 0.55, side: THREE.DoubleSide }));
  floorM.rotation.x = Math.PI / 2; floorM.position.y = -0.03; g.add(floorM);
  const plat = new THREE.Mesh(new THREE.RingGeometry(HR, 4.6, 64, 1), new THREE.MeshStandardMaterial({ color: lc("#1b1822"), metalness: 0.85, roughness: 0.22, envMap: ctx.env, envMapIntensity: 0.9 }));
  plat.rotation.x = -Math.PI / 2; plat.position.set(HX, 0, 0); g.add(plat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(HR, 0.035, 10, 72), new THREE.MeshBasicMaterial({ color: lc(ACCENT), toneMapped: false })); rim.rotation.x = Math.PI / 2; rim.position.set(HX, 0.02, 0); g.add(rim);
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.02, 8, 90), new THREE.MeshBasicMaterial({ color: lc(ACCENT), transparent: true, opacity: 0.35, toneMapped: false })); rim2.rotation.x = Math.PI / 2; rim2.position.set(HX, 0.015, 0); g.add(rim2);
  // shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 60, 48, 1, true), new THREE.MeshStandardMaterial({ color: lc("#0c0912"), side: THREE.BackSide, roughness: 0.6, metalness: 0.4 })); shaft.position.set(HX, -30, 0); g.add(shaft);
  const NR = 30; const ringM = new THREE.InstancedMesh(new THREE.TorusGeometry(HR - 0.02, 0.025, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NR); ringM.frustumCulled = false;
  const D = new THREE.Object3D(); for (let i = 0; i < NR; i++) { D.position.set(HX, -0.9 - i * 1.5, 0); D.rotation.x = Math.PI / 2; D.updateMatrix(); ringM.setMatrixAt(i, D.matrix); ringM.setColorAt(i, new THREE.Color(0, 0, 0)); } g.add(ringM);
  // spot cone
  const mkCone = (r: number, hgt: number, op: number) => {
    const geo = new THREE.ConeGeometry(r, hgt, 48, 1, true); const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = 1 - (pos.getY(i) / hgt + 0.5); const v = Math.pow(k, 1.4); const c = lc("#ffc4d2"); cols[i * 3] = c.r * v; cols[i * 3 + 1] = c.g * v; cols[i * 3 + 2] = c.b * v; }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    m.position.set(HX, hgt / 2, 0); return m;
  };
  const cone = mkCone(3.6, 14, 0.07); g.add(cone);
  const pool = halo(ACCENT, 9, 0.18); pool.position.set(HX, 0.1, 0); g.add(pool);
  const dust = motes(120, [10, 12, 10], "#ffd6e0", 3, 0.05); dust.points.position.set(HX, 6, 0); g.add(dust.points);
  // signpost + arrow
  const metal = new THREE.MeshStandardMaterial({ color: lc("#b9b4c4"), metalness: 0.9, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, PTOP + 0.1, 16), metal); post.position.set(PX, (PTOP + 0.1) / 2, 0); g.add(post);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.1, 24), metal); base.position.set(PX, 0.05, 0); g.add(base);
  const arrow = new THREE.Group(); arrow.position.set(PX, PTOP, 0);
  const arrowMesh = new THREE.Mesh(arrowGeo(), new THREE.MeshStandardMaterial({ color: lc(ACCENT), metalness: 0.5, roughness: 0.28, emissive: lc(ACCENT), emissiveIntensity: 0.45, envMap: ctx.env, envMapIntensity: 1 })); arrow.add(arrowMesh); g.add(arrow);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), metal); pin.position.set(PX, PTOP, 0); g.add(pin);
  const plaque = textPlane("ALGOL W  ·  1965", { h: 0.38, color: "#2a1018", weight: 900, mono: true, bg: "#f7e0e6", border: ACCENT, letter: 2 }); plaque.mesh.position.set(PX, 1.35, 0.14); g.add(plaque.mesh);
  const plaqueArm = new THREE.Mesh(new THREE.BoxGeometry(plaque.width + 0.1, 0.03, 0.03), metal); plaqueArm.position.set(PX, 1.58, 0.1); g.add(plaqueArm);
  // cable
  const cableMat = new THREE.MeshStandardMaterial({ color: lc("#ffe0e8"), emissive: lc(ACCENT), emissiveIntensity: 0.9, roughness: 0.4 });
  const cable = chains(1, 36, 0.05, cableMat); g.add(cable.mesh);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), new THREE.MeshBasicMaterial({ color: lc("#ffffff"), toneMapped: false })); g.add(plug);
  // program block
  const crackRef = { k: 0 };
  const block = panel(ctx, 1.5, [720, 460], (c, t) => {
    c.fillStyle = "#16121f"; c.beginPath(); c.roundRect(0, 0, 720, 460, 36); c.fill(); c.strokeStyle = ACCENT; c.lineWidth = 6; c.stroke();
    c.fillStyle = ACCENT; c.font = `700 40px ${FONT_MONO}`; c.fillText("program", 40, 74);
    c.fillStyle = "#e8dfe6"; c.font = `500 44px ${FONT_MONO}`; c.fillText("let n = ptr.length", 40, 190); c.fillStyle = "#8a8296"; c.fillText("print(n)", 40, 260);
    const k = crackRef.k; if (k > 0) {
      c.strokeStyle = "#ff3a52"; c.lineWidth = 7; c.shadowColor = "#ff3a52"; c.shadowBlur = 24; const pts = [[360, 0], [330, 90], [400, 150], [350, 240], [440, 310], [380, 400], [420, 460]];
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); const n = Math.max(1, Math.round((pts.length - 1) * k)); for (let i = 1; i <= n; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
      c.beginPath(); c.moveTo(350, 240); c.lineTo(180, 300); c.lineTo(120, 420); c.stroke(); c.shadowBlur = 0;
    }
  }, { glow: ACCENT, radius: 36 }); g.add(block.group);
  // shards
  const NSH = 90; const sr = mulberry32(5);
  const shMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: lc("#ff5a78"), emissive: lc("#ff3a52"), emissiveIntensity: 0.9, roughness: 0.4, flatShading: true }), NSH); shMesh.frustumCulled = false; g.add(shMesh);
  const sh = Array.from({ length: NSH }, () => ({ v: [(sr() - 0.5) * 6, 1.5 + sr() * 4.5, (sr() - 0.2) * 4] as [number, number, number], r: [sr() * 9, sr() * 9, sr() * 9] as [number, number, number], s: 0.4 + sr() * 1.1, o: [(sr() - 0.5) * 1.3, (sr() - 0.5) * 0.8] }));
  // conference
  const conf = new THREE.Group(); g.add(conf); conf.visible = false;
  const dark = new THREE.MeshStandardMaterial({ color: lc("#0b0a10"), roughness: 0.7, metalness: 0.2 });
  const stageBox = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 4.6), new THREE.MeshStandardMaterial({ color: lc("#2c2733"), metalness: 0.7, roughness: 0.3, envMap: ctx.env, envMapIntensity: 0.9 })); stageBox.position.set(-1.2, 0.12, -5); conf.add(stageBox);
  const lect = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.55), new THREE.MeshStandardMaterial({ color: lc("#3a3442"), metalness: 0.8, roughness: 0.35, envMap: ctx.env })); lect.position.set(-1.4, 0.82, -4.6); conf.add(lect);
  const spk = new THREE.Group(); const spB = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 6, 14), dark); spB.position.y = 1.25; const spH = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), dark); spH.position.y = 1.95; spk.add(spB, spH); spk.position.set(-1.4, 0.27, -5.2); conf.add(spk);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: lc(ACCENT), toneMapped: false })); mic.position.set(-1.4, 1.45, -4.55); conf.add(mic);
  const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.6), new THREE.MeshBasicMaterial({ color: lc("#1a1220"), toneMapped: false })); bigScreen.position.set(-1.2, 3.1, -7.2); conf.add(bigScreen);
  const bsf = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: lc(ACCENT), toneMapped: false })); bsf.position.set(-1.2, 4.43, -7.18); conf.add(bsf);
  const aud: THREE.Mesh[] = []; const ar = mulberry32(17);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), dark); hd.position.set(-5.2 + i * 1.3 + (ar() - 0.5) * 0.4 + (row % 2) * 0.6, 0.78 + row * 0.12, 4.2 + row * 1.35); const bd = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 4, 10), dark); bd.position.set(hd.position.x, hd.position.y - 0.5, hd.position.z); conf.add(hd, bd); aud.push(hd); }
  const stageSpot = mkCone(2.4, 12, 0.1); stageSpot.position.set(-1.4, 6, -5); conf.add(stageSpot);
  const stagePool = halo(ACCENT, 7, 0.3); stagePool.position.set(-1.4, 0.4, -5); conf.add(stagePool);
  // Option box
  const optG = new THREE.Group(); g.add(optG); optG.visible = false;
  const glassEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.0, 1.5, 2.0)), new THREE.LineBasicMaterial({ color: lc(ACCENT), toneMapped: false })); glassEdge.position.y = 0.75; optG.add(glassEdge);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.0), new THREE.MeshPhysicalMaterial({ color: lc("#ffd8e2"), transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, envMap: ctx.env, envMapIntensity: 1.4, depthWrite: false })); glass.position.y = 0.75; optG.add(glass);
  const lid = new THREE.Group(); lid.position.set(0, 1.5, -1.0); const lidM = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 2.0), new THREE.MeshStandardMaterial({ color: lc(ACCENT), emissive: lc(ACCENT), emissiveIntensity: 0.18, metalness: 0.2, roughness: 0.6 })); lidM.position.z = 1.0; lid.add(lidM); optG.add(lid);
  const lblOpt = textPlane("Option", { h: 0.5, color: "#fff0f4", weight: 900, bg: "#3a1a26", bgAlpha: 0.85, border: ACCENT, letter: 3 }); lblOpt.mesh.position.set(0, 0.75, 1.03); optG.add(lblOpt.mesh);
  const lblMay = textPlane("Maybe", { h: 0.5, color: "#fff0f4", weight: 900, bg: "#3a1a26", bgAlpha: 0.85, border: ACCENT, letter: 3 }); lblMay.mesh.position.set(0, 0.75, 1.03); optG.add(lblMay.mesh);
  const valOrb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), new THREE.MeshStandardMaterial({ color: lc("#ffffff"), emissive: lc(ACCENT), emissiveIntensity: 1.4, roughness: 0.2 })); valOrb.position.y = 0.75; optG.add(valOrb);
  const noneRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 40), new THREE.MeshBasicMaterial({ color: lc("#bba8b0"), toneMapped: false })); noneRing.position.y = 0.75; optG.add(noneRing);
  const lblVal = textPlane("value", { h: 0.3, color: "#ffffff", weight: 800, mono: true }); lblVal.mesh.position.set(0, 1.25, 0.2); optG.add(lblVal.mesh);
  const lblNone = textPlane("none", { h: 0.3, color: "#c9b8c0", weight: 800, mono: true }); lblNone.mesh.position.set(0, 1.25, 0.2); optG.add(lblNone.mesh);
  const chk = textPlane("checked ✓", { h: 0.32, color: "#10231a", weight: 900, bg: "#bff0d6", border: "#7fd1b9", letter: 1 }); chk.mesh.position.set(0, 1.95, 0.9); optG.add(chk.mesh);
  // gate
  const gate = new THREE.Group(); gate.position.set(HX, 0, 2.3); g.add(gate); gate.visible = false;
  for (const sx of [-1.4, 1.4]) { const gp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), metal); gp.position.set(sx, 1.15, 0); gate.add(gp); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: lc("#ffdbe3"), emissive: lc(ACCENT), emissiveIntensity: 1.1, metalness: 0.4, roughness: 0.3 })); gate.add(bar);
  const lblComp = textPlane("COMPILER", { h: 0.36, color: "#fff0f4", weight: 900, bg: "#3a1a26", bgAlpha: 0.9, border: ACCENT, letter: 5 }); lblComp.mesh.position.set(0, 0, 0.14); bar.add(lblComp.mesh);
  const beam = chains(1, 30, 0.03, new THREE.MeshBasicMaterial({ color: lc("#ffe0e8"), toneMapped: false })); g.add(beam.mesh);

  // times
  const tPlaque = S(1).s + 0.9; const tSnap = T.find("easy").s - 0.2; const tCableS = S(3).s + 0.4; const tNothing = T.find("nothing").s;
  const tBlock = S(4).s + 0.1; const tCrash = T.find("crashes").s - 0.05;
  const tFall = S(6).s; const tBox = S(7).s + 0.3; const tOpen = T.find("option").s; const tMaybe = T.find("maybe").s;
  const tGate = T.find("refuses").s - 0.2; const tCheck = T.find("check").s;
  const arrowQ = new THREE.Euler();
  const update = (abs: number) => {
    fogApply();
    dust.update(abs);
    // arrow idle + snap
    const sn = easeOutBack(inv(tSnap, tSnap + 0.35, abs), 2.6);
    const restOff = (1 - sn) * 0.7; const wob = abs < tSnap ? Math.sin(abs * 1.3) * 0.05 : 0;
    let shake = 0; if (abs > tCrash && abs < tCrash + 0.9) shake = Math.sin((abs - tCrash) * 55) * 0.05 * (1 - inv(tCrash, tCrash + 0.9, abs));
    // point at box (sentence 9) vs hole
    const tAim = S(9).s + 1.2; const aim = smooth(inv(tAim, tAim + 1.2, abs));
    const obA = easeOutBack(inv(tBox, tBox + 0.8, abs), 1.2); const az = ARROW_A + restOff * 0.5 + shake + 0.44 * smooth(inv(tBox, tBox + 0.9, abs)) + aim * 0.03; void obA;
    arrow.rotation.set(0, restOff * 1.1 + wob, az);
    arrow.position.y = PTOP + Math.sin(abs * 0.9) * 0.03;
    const sp = abs < S(5).s - 0.2 ? 0 : 1;
    // plaque
    const pk = smooth(inv(tPlaque, tPlaque + 0.6, abs)); plaque.setOpacity(pk); plaqueArm.visible = pk > 0.02; plaque.mesh.position.y = 1.35 - (1 - pk) * 0.2;
    // cable
    const cv = easeOutCubic(inv(tCableS, tCableS + 1.3, abs)); const tipX = PX + Math.cos(ARROW_A) * ARROW_L * 0.97, tipY = PTOP + Math.sin(ARROW_A) * ARROW_L * 0.97;
    const sway = Math.sin(abs * 1.7) * 0.12 * (1 - 0.5 * smooth(inv(tCableS + 2, tCableS + 4, abs)));
    const endY = lerp(tipY, -1.9, cv);
    const cableFn = (u: number): [number, number, number] => [tipX + Math.sin(u * 2.4) * sway * u + (u * 0.0), lerp(tipY, endY, u) + Math.sin(u * Math.PI) * 0.05, 0.02];
    const fallen = abs > tFall ? 1 : 0; cable.setLine(0, cableFn, cv > 0.001 ? 1 - smooth(inv(tBox - 0.1, tBox + 0.5, abs)) : 0); cable.commit(); void fallen;
    const ce = cableFn(1); plug.position.set(ce[0], ce[1] - 0.02, ce[2]); plug.visible = cv > 0.05 && abs < tBox; plug.rotation.z = Math.sin(abs * 2) * 0.15;
    // fade last part to nothing: plug glow dims into the hole
    (plug.material as THREE.MeshBasicMaterial).opacity = 1;
    // block
    const bu = inv(tBlock, tCrash - 0.35, abs); const alive = abs >= tBlock && abs < tCrash;
    block.group.visible = alive; if (alive) {
      const x = lerp(-4.3, 1.0, easeOutCubic(bu)); const y = lerp(1.3, 0.95, smooth(bu)); block.group.position.set(x, y, 0.55 + Math.sin(abs * 2) * 0.01);
      block.group.rotation.set(0, 0.25 * (1 - bu), Math.sin(abs * 3) * 0.03); crackRef.k = smooth(inv(tCrash - 0.9, tCrash - 0.05, abs)); block.paint(abs); block.setOpacity(smooth(inv(tBlock, tBlock + 0.4, abs)));
      if (abs > tCrash - 0.9) block.group.position.x += Math.sin(abs * 80) * 0.02;
    }
    // shards + flash
    const age = abs - tCrash; const bx = 1.0, by = 0.95;
    sh.forEach((s, i) => {
      if (age < 0 || age > 3.2) { D.scale.setScalar(0); D.position.set(0, -50, 0); } else {
        D.position.set(bx + s.o[0] * 0.4 + s.v[0] * age, by + s.o[1] * 0.3 + s.v[1] * age - 4.9 * age * age, 0.5 + s.v[2] * age);
        D.rotation.set(s.r[0] * age, s.r[1] * age, s.r[2] * age); D.scale.setScalar(s.s * (1 - inv(1.6, 3.2, age)));
      } D.updateMatrix(); shMesh.setMatrixAt(i, D.matrix);
    }); shMesh.instanceMatrix.needsUpdate = true;
    flash.intensity = age > 0 && age < 0.7 ? 260 * (1 - age / 0.7) * (Math.floor(age * 20) % 2 === 0 ? 1 : 0.5) : 0;
    (rim.material as THREE.MeshBasicMaterial).color.set(age > 0 && age < 0.8 ? "#ff3a52" : ACCENT);
    // conference
    const cS = S(5).s - 0.15, cE = S(5).e - 0.1; const cIn = smooth(inv(cS, cS + 0.7, abs)) * (1 - smooth(inv(cE - 0.7, cE, abs)));
    conf.visible = cIn > 0.01; conf.scale.setScalar(0.001 + cIn * 0.999 + 0.0); conf.position.set(0, -(1 - cIn) * 0.6, 4); const hideSign = cIn > 0.25; for (const o of [post, base, arrow, pin, plaque.mesh, plaqueArm, cable.mesh, plug]) if (hideSign) o.visible = false; else if (o !== plug && o !== plaque.mesh && o !== plaqueArm) o.visible = true;
    stageSpot.material = stageSpot.material; (stageSpot.material as THREE.MeshBasicMaterial).opacity = 0.1 * cIn;
    cone.scale.set(1 + 0.8 * (cIn), 1, 1 + 0.8 * cIn); (cone.material as THREE.MeshBasicMaterial).opacity = 0.07 * (1 - 0.6 * cIn);
    // falling rings
    for (let i = 0; i < NR; i++) {
      const pulse = Math.max(0, Math.sin((abs - tFall) * 5 - i * 0.55)) * (abs > tFall - 0.3 ? 1 : 0.1);
      const v = 0.12 + pulse * 1.6; ringM.setColorAt(i, new THREE.Color(v, v * 0.45, v * 0.6));
    } if (ringM.instanceColor) ringM.instanceColor.needsUpdate = true;
    // option box
    const ob = easeOutBack(inv(tBox, tBox + 0.8, abs), 1.4); optG.visible = ob > 0.01; optG.position.set(HX, 0.0, 0); optG.scale.setScalar(Math.max(0.001, ob));
    const open = smooth(inv(tOpen - 0.1, tOpen + 0.6, abs)); lid.rotation.x = -open * 1.9; lid.visible = open < 0.97;
    const labelO = abs < tMaybe ? 1 : 0; lblOpt.setOpacity(labelO * smooth(inv(tBox + 0.3, tBox + 0.8, abs))); lblMay.setOpacity(1 - labelO);
    const alt = Math.floor(Math.max(0, abs - tOpen - 0.5) / 1.25) % 2 === 0; const showStates = open > 0.9;
    const aSwap = 0.5 + 0.5 * Math.sin(Math.max(0, abs - tOpen - 0.5) * Math.PI / 1.25 + Math.PI / 2);
    valOrb.visible = showStates && alt; noneRing.visible = showStates && !alt; lblVal.setOpacity(showStates && alt ? 1 : 0); lblNone.setOpacity(showStates && !alt ? 1 : 0);
    valOrb.scale.setScalar(1 + 0.08 * Math.sin(abs * 4));
    chk.setOpacity(smooth(inv(tCheck - 0.05, tCheck + 0.4, abs))); chk.mesh.position.y = 1.95 + Math.sin(abs * 1.5) * 0.03;
    // gate
    const gl = smooth(inv(tGate, tGate + 0.9, abs)); gate.visible = gl > 0.01; bar.position.set(0, lerp(2.8, 0.5, gl), 0);
    // beam from arrow to box after check
    const bm = easeOutCubic(inv(tCheck + 0.2, tCheck + 1.4, abs)); const azz = ARROW_A + 0.44 + aim * 0.03; const tp = [PX + Math.cos(azz) * ARROW_L, PTOP + Math.sin(azz) * ARROW_L];
    beam.setLine(0, (u) => [lerp(tp[0], HX - 0.2, u), lerp(tp[1], 1.55, u) + Math.sin(u * Math.PI) * 0.0, 0.05], bm * (ob > 0.9 ? 1 : 0)); beam.commit();
    void sp; void aSwap; void arrowQ;
  };
  return { g, update, tFall, spot };
}

/** Shot 1: void, spotlight, signpost pointing at the hole. */
function sVoid(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [-2.4, 4.8, 17], l: [-0.8, -0.40, 0], fov: P ? 34 : 28, v: 0.4 }, { t: 4.5, p: [-1.6, 4.2, 15.5], l: [-0.8, -0.30, 0], fov: P ? 34 : 28, v: 0.7 }, { t: 9.0, p: [-1.0, 3.6, 14.2], l: [-0.6, -0.30, 0], fov: P ? 34 : 28, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sSnap(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [-4.2, 2.6, 15.5], l: [-1.4, 0.60, 0], fov: P ? 34 : 28, v: 0.4 }, { t: 3.0, p: [-1.6, 3.0, 14.2], l: [-0.6, 0.10, 0], fov: P ? 34 : 28, v: 0.8 }, { t: 3.8, p: [1.6, 4.8, 12.4], l: [0.7, -0.90, 0], fov: P ? 32 : 26, v: 0.6 }, { t: 6.2, p: [2.0, 5.2, 10.8], l: [0.8, -1.20, 0], fov: P ? 32 : 26, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sCrash(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [-0.8, 3.2, 16], l: [-0.8, 0.00, 0], fov: P ? 34 : 28, v: 0.4 }, { t: 3.0, p: [-0.2, 2.9, 15], l: [-0.6, 0.00, 0], fov: P ? 34 : 28, v: 0.4 }, { t: 5.2, p: [0.2, 2.6, 14], l: [-0.4, 0.00, 0], fov: P ? 34 : 28, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sConf(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [3.4, 2.6, 13.5], l: [-0.6, 1.4, -1], fov: P ? 38 : 30, v: 0.5 }, { t: 2.6, p: [0.8, 2.2, 10.5], l: [-1.3, 1.5, -1.0], fov: P ? 36 : 30, v: 0.6 }, { t: 5.0, p: [-0.2, 3.0, 14.2], l: [0.2, 0.9, 0], fov: P ? 34 : 28, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sFall(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [HX + 0.4, 5.4, 3.6], l: [HX, 0, 0.1], fov: P ? 40 : 34, v: 0.5 }, { t: 1.3, p: [HX, 1.6, 0.35], l: [HX, -3.0, 0], fov: P ? 52 : 44, v: 1.3 }, { t: 5.0, p: [HX, -17, 0.05], l: [HX, -24, 0], fov: P ? 56 : 46, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sBox(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait; const d = ctx.T.sentence(8).e - ctx.T.sentence(7).s;
  return {
    group: w.g,
    cam: [{ t: 0, p: [-1.4, 3.6, 12.2], l: [-0.3, 0.10, 0], fov: P ? 34 : 28, v: 0.4 }, { t: 4.5, p: [1.8, 3.0, 11.6], l: [0.2, 0.10, 0], fov: P ? 34 : 28, v: 0.6 }, { t: d, p: [0.8, 2.8, 11.2], l: [0.4, 0.10, 0], fov: P ? 34 : 28, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}
function sGate(ctx: ShotCtx): ShotInstance {
  const w = buildStage(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [0.4, 3.0, 13.2], l: [-0.5, 0.20, 0], fov: P ? 36 : 30, v: 0.4 }, { t: 4, p: [1.4, 3.8, 16.5], l: [-0.5, 0.00, 0], fov: P ? 36 : 30, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}

const fmtNum = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export const film: FilmDef = {
  id: "s011", date: "2027-01-11", slug: "The-Billion-Dollar-Mistake", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  grade: { bloom: 0.62, vignette: 0.5, exposure: 1.0 },
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "void", start: 0, end: T.start(2), build: sVoid },
    { id: "snap", start: T.start(2), end: T.start(4), trans: "pulse", build: sSnap },
    { id: "crash", start: T.start(4), end: T.start(5), trans: "whip", build: sCrash },
    { id: "conference", start: T.start(5), end: T.start(6), trans: "dip", build: sConf },
    { id: "fall", start: T.start(6), end: T.start(7), trans: "whip", build: sFall },
    { id: "box", start: T.start(7), end: T.start(9), trans: "flash", build: sBox },
    { id: "gate", start: T.start(9), end: T.total, trans: "dip", build: sGate },
  ],
  overlay: ({ t, T, fmt }) => {
    const w = (text: string, n: string, extra: Partial<{ sub: string; color: string; size: number }> = {}, nth = 0, pe = 0.12) => { const p = phrase(T, n, nth, 0, pe); return { text, s: p.s, e: p.e, ...extra }; };
    const items = [
      w("Null", "null"), w("Billion-dollar mistake", "billion-dollar mistake", { size: 104, sub: "Tony Hoare" }),
      w("ALGOL W", "algol w", { size: 128 }), w("1965", "1965"),
      w("So easy", "so easy"),
      w("Nothing", "nothing", { color: "#ffd1da" }),
      w("Crash", "crashes", { size: 170, color: "#ff8a9d" }),
      w("2009", "2009"), w("London", "london"), w("Apologised", "apologised", { size: 118 }),
      w("Type system", "type system", { size: 118 }),
      w("Option", "option"), w("Maybe", "maybe"),
      w("Compiler", "compiler"), w("Check", "check"),
    ];
    const s6 = T.sentence(6); const bd = T.find("billion dollars"); const u = easeOutCubic(inv(s6.s + 0.5, bd.e + 0.2, t)); const k = win(t, s6.s + 0.35, s6.s + 0.8, s6.e - 0.3, s6.e);
    const counter = k > 0 ? (
      <div style={{ position: "absolute", left: 0, right: 0, top: fmt.portrait ? 170 : 90, textAlign: "center", opacity: k }}>
        <div style={{ fontFamily: FONT_MONO, fontWeight: 800, fontSize: fmt.portrait ? 92 : 72, color: C.cream, letterSpacing: -2, textShadow: "0 8px 40px rgba(0,0,0,.7)" }}>${fmtNum(1e9 * u)}</div>
        <div style={{ marginTop: 12, fontFamily: FONT_MONO, fontWeight: 700, fontSize: 34, letterSpacing: 6, color: ACCENT, textTransform: "uppercase" }}>over {Math.round(40 * u)} years</div>
      </div>
    ) : null;
    return <>{keywords(t, items, fmt, ACCENT)}{counter}</>;
  },
};
