import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../../components/brand/tokens";
import { easeInCubic, easeOutBack, easeOutCubic, inv, lerp, mulberry32, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { motes, panel } from "../kit/stage";
import { backdrop, chains, halo, keywords, lc, phrase, rockCluster, sceneFog, textPlane } from "../kit/props/film-c-common";
import script from "../scripts/s010.json";

const ACCENT = SCHOOL.ai; // #ae9de9
const sc = script as unknown as Script;
const timing = getTiming(sc);
const FOG = "#2a1d52";

const NP = 32; // improvised planks
const XA = -6.6, XB = 6.6;
const ZA = 2.7, ZB = -2.7;
const rnd = (a: number) => { const r = mulberry32(a); return r; };

type Plank = { hx: number; hy: number; hz: number; ryaw: number; rz: number; ox: number; oy: number; oz: number; r0: [number, number, number]; order: number; col: THREE.Color; swap: number; };

function buildWorld(ctx: ShotCtx) {
  const T = ctx.T; const g = new THREE.Group();
  const S = (i: number) => T.sentence(i);
  // ---------- sky, light, fog ----------
  g.add(backdrop([[0, "#0b0a1c"], [0.44, "#241a4d"], [0.495, "#e5829f"], [0.53, "#7a4aa6"], [0.68, "#2a1d57"], [1, "#0d0b22"]]));
  const sun = halo("#ff9fb0", 70, 0.55); sun.position.set(-18, 8, -150); g.add(sun);
  const sun2 = halo("#ffd0a8", 26, 0.6); sun2.position.set(-18, 8, -149); g.add(sun2);
  g.add(new THREE.HemisphereLight(0xb6a6ff, 0x4a2050, 1.6));
  const rim = new THREE.DirectionalLight(0xffb39a, 3.0); rim.position.set(-12, 7, -14); g.add(rim);
  const key = new THREE.DirectionalLight(0xe0d8ff, 2.6); key.position.set(8, 12, 14); g.add(key);
  const errLight = new THREE.PointLight(0xff2a4a, 0, 9, 1.4); errLight.position.set(0, 1.8, ZA + 0.6); g.add(errLight);
  const fogApply = sceneFog(g, FOG, 0.024);

  // ---------- canyon ----------
  const r = rnd(7); const rocks = ["#1b1338", "#241a48", "#2e2259", "#160f30"];
  for (const sd of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 26), new THREE.MeshStandardMaterial({ color: lc("#34285f"), roughness: 0.8, metalness: 0.1 }));
    slab.position.set(sd * (7.2 + 8), -0.7, 0); g.add(slab);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(16, 44, 22), new THREE.MeshStandardMaterial({ color: lc("#1d1540"), roughness: 0.95, metalness: 0.05 }));
    wall.position.set(sd * (7.2 + 8) + sd * 0.4, -23.4, 0); g.add(wall);
    // strata ledges and boulders on the inner face
    for (let i = 0; i < 9; i++) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(1.2 + r() * 1.6, 0.25 + r() * 0.3, 6 + r() * 14), new THREE.MeshStandardMaterial({ color: lc(rocks[i % 4]), roughness: 0.9 }));
      led.position.set(sd * (7.1 - 0.2 - r() * 0.6), -1.8 - i * 1.7 - r(), (r() - 0.5) * 10); g.add(led);
    }
    g.add(rockCluster(r, [3, 4, 12], [sd * 7.8, -4.5, 0], 6, rocks));
  }
  for (let i = 0; i < 7; i++) { // far mesas
    const m = new THREE.Mesh(new THREE.BoxGeometry(16 + r() * 22, 8 + r() * 14, 8), new THREE.MeshStandardMaterial({ color: lc("#2a1d57"), roughness: 1, metalness: 0 }));
    m.position.set(-90 + i * 30 + r() * 10, -4 + (r() - 0.5) * 3, -105 - r() * 40); g.add(m);
  }
  const abyss = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: lc("#10091f"), roughness: 0.4, metalness: 0.6, envMap: ctx.env, envMapIntensity: 0.6 }));
  abyss.rotation.x = -Math.PI / 2; abyss.position.y = -18; g.add(abyss);
  const mist: THREE.Sprite[] = [];
  for (let i = 0; i < 7; i++) { const h = halo(i % 2 ? "#c06aa8" : "#6a52b8", 20, 0.22); h.position.set((i - 3) * 6, -5 - (i % 3) * 2.2, (i % 2 ? 4 : -5)); mist.push(h); g.add(h); }
  // abutments
  for (const [z, hex] of [[ZA, ACCENT], [ZB, "#bcd0ff"]] as [number, string][]) for (const sd of [-1, 1]) {
    const ab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 2.4), new THREE.MeshStandardMaterial({ color: lc("#3c2d6e"), roughness: 0.5, metalness: 0.4, emissive: lc(hex), emissiveIntensity: 0.12 }));
    ab.position.set(sd * 7.5, -0.12, z); g.add(ab);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 2.3), new THREE.MeshBasicMaterial({ color: lc(hex), toneMapped: false })); strip.position.set(sd * 6.84, 0.16, z); g.add(strip);
  }
  const fl = motes(150, [26, 12, 24], ACCENT, 5, 0.09); fl.points.position.set(0, 1.5, 0); g.add(fl.points);
  const fl2 = motes(70, [30, 10, 30], "#ffb6c8", 9, 0.07); fl2.points.position.set(0, 2, -4); g.add(fl2.points);

  // ---------- improvised bridge A ----------
  const pr = rnd(31); const planks: Plank[] = [];
  const swapSet = [13, 15, 17, 20, 22]; const SLIP = 18;
  for (let i = 0; i < NP; i++) {
    const hx = lerp(XA, XB, i / (NP - 1)) + (pr() - 0.5) * 0.08;
    planks.push({ hx, hy: (pr() - 0.5) * 0.06, hz: ZA + (pr() - 0.5) * 0.12, ryaw: (pr() - 0.5) * 0.2, rz: (pr() - 0.5) * 0.07,
      ox: (pr() - 0.5) * 6, oy: -1.2 + pr() * 5.2, oz: (pr() - 0.5) * 8, r0: [pr() * 6, pr() * 6, pr() * 6], order: Math.min(1, Math.max(0, i / (NP - 1) + (pr() - 0.5) * 0.12)),
      col: lc(["#a9784f", "#c99a6b", "#8b5f3d", "#d2aa7c"][Math.floor(pr() * 4)]), swap: swapSet.indexOf(i) });
  }
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.1, emissive: lc(ACCENT), emissiveIntensity: 0.16, envMap: ctx.env, envMapIntensity: 0.7 });
  const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.09, 1.7), woodMat, NP); pm.frustumCulled = false; g.add(pm);
  pm.setColorAt(0, new THREE.Color(1, 1, 1));
  const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(0.38, 0.02, 1.74), new THREE.MeshBasicMaterial({ color: lc(ACCENT), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), NP); edge.frustumCulled = false; g.add(edge);
  const ropeMat = new THREE.MeshStandardMaterial({ color: lc("#d8c9ff"), emissive: lc(ACCENT), emissiveIntensity: 0.6, roughness: 0.6 });
  const ropes = chains(2, 30, 0.028, ropeMat); g.add(ropes.mesh);
  const D = new THREE.Object3D(); const E = new THREE.Euler(); const tmpC = new THREE.Color();

  // figure (joyful traveller)
  const fig = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.26, 4, 10), new THREE.MeshStandardMaterial({ color: lc("#ffd2a0"), emissive: lc("#ff9a6a"), emissiveIntensity: 0.4, roughness: 0.5 }));
  body.position.y = 0.28; const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), new THREE.MeshStandardMaterial({ color: lc("#fff0dc"), roughness: 0.5, emissive: lc("#ffb28a"), emissiveIntensity: 0.3 }));
  head.position.y = 0.58; fig.add(body, head); g.add(fig);

  // ---------- engineered bridge B ----------
  const steel = new THREE.MeshStandardMaterial({ color: lc("#cfd8ec"), metalness: 0.92, roughness: 0.28, envMap: ctx.env, envMapIntensity: 1.1 });
  const darkDeck = new THREE.MeshStandardMaterial({ color: lc("#26274a"), metalness: 0.7, roughness: 0.35, envMap: ctx.env, envMapIntensity: 0.9 });
  const NS = 14; const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(1.04, 0.26, 2.0), darkDeck, NS); deck.frustumCulled = false; g.add(deck);
  const deckLine = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.02, 0.06), new THREE.MeshBasicMaterial({ color: lc("#d7e4ff"), toneMapped: false }), NS * 2); deckLine.frustumCulled = false; g.add(deckLine);
  const edgeL = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: lc("#bcd0ff"), toneMapped: false }));
  edgeL.position.set(0, 0.14, ZB + 0.98); g.add(edgeL); const edgeR = edgeL.clone(); edgeR.position.z = ZB - 0.98; g.add(edgeR);
  type Mem = { a: THREE.Vector3; b: THREE.Vector3; t: number; w: number };
  const mems: Mem[] = []; const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const XS: number[] = []; for (let i = 0; i <= 12; i++) XS.push(-7.2 + i * 1.2);
  for (const zs of [-1, 1]) {
    const z = ZB + zs * 0.98; const H = 1.5;
    XS.forEach((x, i) => {
      const tt = (i / 12);
      mems.push({ a: V(x, 0.14, z), b: V(x, H, z), t: tt, w: 0.07 });
      if (i < 12) {
        mems.push({ a: V(x, H, z), b: V(XS[i + 1], H, z), t: tt, w: 0.08 });
        mems.push({ a: i % 2 ? V(x, H, z) : V(x, 0.14, z), b: i % 2 ? V(XS[i + 1], 0.14, z) : V(XS[i + 1], H, z), t: tt, w: 0.05 });
      }
    });
  }
  XS.forEach((x, i) => { if (i % 2 === 0) mems.push({ a: V(x, 1.5, ZB - 0.98), b: V(x, 1.5, ZB + 0.98), t: i / 12, w: 0.05 }); });
  const truss = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steel, mems.length); truss.frustumCulled = false; g.add(truss);
  // towers + stays
  const towerX = [-3.9, 3.9]; const TH = 4.6;
  for (const tx of towerX) for (const zs of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, TH, 0.2), steel); leg.position.set(tx, TH / 2, ZB + zs * 1.02); g.add(leg);
  }
  for (const tx of towerX) { const cb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.2), steel); cb.position.set(tx, TH - 0.1, ZB); g.add(cb); const cap = halo("#e8f0ff", 1.4, 0.8); cap.position.set(tx, TH + 0.15, ZB); g.add(cap); }
  const STAYS: { tx: number; z: number; dx: number }[] = [];
  for (const tx of towerX) for (const zs of [-1, 1]) for (const dir of [-1, 1]) for (let k = 1; k <= 4; k++) STAYS.push({ tx, z: ZB + zs * 1.02, dx: dir * k * 0.95 });
  const stayMat = new THREE.MeshStandardMaterial({ color: lc("#f2f6ff"), emissive: lc("#9db8ff"), emissiveIntensity: 0.8, metalness: 0.5, roughness: 0.3 });
  const stays = chains(STAYS.length, 9, 0.022, stayMat); g.add(stays.mesh);
  // blueprint sheet
  const BW = 1800, BH = 560; const bpCv = document.createElement("canvas"); bpCv.width = BW; bpCv.height = BH; const bpc = bpCv.getContext("2d")!;
  const bpTex = new THREE.CanvasTexture(bpCv); bpTex.colorSpace = THREE.SRGBColorSpace; bpTex.anisotropy = 8;
  const bpMat = new THREE.MeshBasicMaterial({ map: bpTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false });
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(15, 15 * BH / BW), bpMat); bp.position.set(0, 4.4, ZB - 3.6); g.add(bp);
  let bpLast = -1;
  const drawBP = (prog: number) => {
    const c = bpc; c.clearRect(0, 0, BW, BH);
    c.fillStyle = "rgba(24,22,70,0.55)"; c.fillRect(0, 0, BW, BH);
    c.strokeStyle = "rgba(180,170,255,0.18)"; c.lineWidth = 1.5;
    for (let x = 0; x <= BW; x += 45) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, BH); c.stroke(); }
    for (let y = 0; y <= BH; y += 45) { c.beginPath(); c.moveTo(0, y); c.lineTo(BW, y); c.stroke(); }
    c.save(); c.beginPath(); c.rect(0, 0, BW * prog, BH); c.clip();
    c.strokeStyle = "#e6e2ff"; c.lineWidth = 3.5; c.shadowColor = ACCENT; c.shadowBlur = 14;
    const X = (x: number) => BW / 2 + (x / 7.5) * (BW / 2 - 40); const Y = (y: number) => BH - 90 - y * 78;
    c.beginPath(); c.moveTo(X(-7.2), Y(0)); c.lineTo(X(7.2), Y(0)); c.stroke();
    XS.forEach((x, i) => { c.beginPath(); c.moveTo(X(x), Y(0)); c.lineTo(X(x), Y(1.5)); c.stroke(); if (i < 12) { c.beginPath(); c.moveTo(X(x), Y(1.5)); c.lineTo(X(XS[i + 1]), Y(1.5)); c.moveTo(i % 2 ? X(x) : X(x), i % 2 ? Y(1.5) : Y(0)); c.lineTo(X(XS[i + 1]), i % 2 ? Y(0) : Y(1.5)); c.stroke(); } });
    for (const tx of towerX) { c.lineWidth = 5; c.beginPath(); c.moveTo(X(tx), Y(0)); c.lineTo(X(tx), Y(TH)); c.stroke(); c.lineWidth = 2.5; for (const dir of [-1, 1]) for (let k = 1; k <= 4; k++) { c.beginPath(); c.moveTo(X(tx), Y(TH - 0.1)); c.lineTo(X(tx + dir * k * 0.95), Y(0.14)); c.stroke(); } }
    c.shadowBlur = 0; c.fillStyle = "#e6e2ff"; c.font = `600 30px ${FONT_MONO}`; c.fillText("ELEVATION   1 : 50", 36, 48); c.fillText("LOAD  TEST", BW - 270, 48);
    c.strokeStyle = "rgba(230,226,255,0.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(X(-7.2), Y(-0.7)); c.lineTo(X(7.2), Y(-0.7)); c.moveTo(X(-7.2), Y(-0.55)); c.lineTo(X(-7.2), Y(-0.85)); c.moveTo(X(7.2), Y(-0.55)); c.lineTo(X(7.2), Y(-0.85)); c.stroke();
    c.restore();
    c.strokeStyle = ACCENT; c.lineWidth = 5; c.shadowColor = ACCENT; c.shadowBlur = 20; c.strokeRect(10, 10, BW - 20, BH - 20);
    bpTex.needsUpdate = true;
  };
  // test weights + traffic
  const mkCar = (hex: string, w = 0.9) => { const cg = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, 0.62), new THREE.MeshStandardMaterial({ color: lc(hex), roughness: 0.35, metalness: 0.5, envMap: ctx.env, envMapIntensity: 1 })); b.position.y = 0.3; const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.5), new THREE.MeshBasicMaterial({ color: lc("#fff0c8"), toneMapped: false })); hl.position.set(w / 2, 0.3, 0); const tl = hl.clone(); (tl.material as THREE.MeshBasicMaterial) = new THREE.MeshBasicMaterial({ color: lc("#ff4a5a"), toneMapped: false }); tl.position.x = -w / 2; cg.add(b, hl, tl); cg.visible = false; g.add(cg); return cg; };
  const weights: THREE.Mesh[] = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: lc("#8f98b8"), metalness: 0.95, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.2, emissive: lc("#a9b8ff"), emissiveIntensity: 0.15 })); m.visible = false; g.add(m); return m; });
  const carsA = [mkCar("#b9a4ff"), mkCar("#d9ccff"), mkCar("#9c86f2")];
  const carsB = [mkCar("#b9a4ff"), mkCar("#d9ccff"), mkCar("#9c86f2")];

  // ---------- timings ----------
  const tArrive0 = S(2).s + 0.15, tArriveSpan = Math.max(2, S(2).e - S(2).s - 1.5);
  const swapT = (k: number) => S(3).s + 0.35 + k * 0.42;
  const tHover = S(1).s + 0.2;
  const tB0 = S(5).s + 0.35;
  const tSlip = S(7).s + 2.15;
  const tSway0 = S(8).s + 0.2;
  const fS = S(4);
  const tTraffic = S(7).s + 0.55;

  // A deck x-profile
  const ropeFn = (zz: number, abs: number, amp: number) => (u: number): [number, number, number] => {
    const x = lerp(XA - 0.6, XB + 0.6, u); const sag = 0.9 * Math.sin(Math.PI * u);
    return [x, 0.78 - sag + Math.sin(abs * 1.9 + x * 0.6) * 0.08 * amp, zz];
  };
  const update = (abs: number) => {
    fogApply();
    mist.forEach((m, i) => { m.position.x = (i - 3) * 6 + Math.sin(abs * 0.12 + i) * 2.4; });
    fl.update(abs); fl2.update(abs + 3);
    // ---- A planks ----
    const swayAmp = smooth(inv(tSway0, tSway0 + 1.5, abs)) * (1 - 0.65 * smooth(inv(S(9).s + 0.6, S(9).s + 3.4, abs)));
    const slipU = inv(tSlip, tSlip + 1.6, abs);
    for (let i = 0; i < NP; i++) {
      const p = planks[i]; const tArr = tArrive0 + p.order * tArriveSpan;
      const appear = easeOutBack(inv(tHover + p.order * 0.9, tHover + p.order * 0.9 + 0.6, abs));
      const u = easeOutCubic(inv(tArr, tArr + 1.25, abs));
      let x = lerp(p.hx + p.ox, p.hx, u), y = lerp(p.hy + p.oy + Math.sin(abs * 0.9 + i) * 0.18, p.hy, u), z = lerp(p.hz + p.oz, p.hz, u);
      let rx = lerp(p.r0[0], 0, u), ry = lerp(p.r0[1], p.ryaw, u), rz = lerp(p.r0[2], p.rz, u);
      let scl = appear; let flash = 0;
      if (p.swap >= 0) {
        const sw = swapT(p.swap);
        if (abs > sw && abs < sw + 0.34) { flash = (Math.floor((abs - sw) * 22) % 2 === 0) ? 1 : 0.4; }
        const out = inv(sw + 0.34, sw + 0.8, abs), back = easeOutCubic(inv(sw + 0.9, sw + 1.7, abs));
        if (abs >= sw + 0.34 && abs < sw + 0.9) { y += easeOutCubic(out) * 1.8; rx += out * 3; scl *= 1 - out; }
        else if (abs >= sw + 0.9) { y += (1 - back) * 2.6; rx += (1 - back) * -2.2; x += (1 - back) * 0.4; ry += (1 - back) * 0.9; }
      }
      // sway wave
      if (swayAmp > 0 && u >= 1) { y += Math.sin(abs * 1.8 + p.hx * 0.5) * 0.11 * swayAmp; rz += Math.sin(abs * 1.8 + p.hx * 0.5 + 0.7) * 0.05 * swayAmp; z += Math.sin(abs * 1.3 + p.hx * 0.3) * 0.12 * swayAmp; }
      if (i === SLIP && slipU > 0) {
        const fall = slipU * slipU; rx += easeInCubic(Math.min(1, slipU * 1.4)) * 1.15; y -= fall * fall * 9.5 + 0.1 * Math.sin(slipU * 30) * (1 - slipU); z += fall * 0.6; scl *= 1 - inv(0.75, 1, slipU);
      } else if (Math.abs(i - SLIP) <= 2 && abs > tSlip - 0.3) { const k2 = Math.max(0, 1 - (abs - tSlip) / 2.2) * (abs > tSlip ? 1 : 0.4); rz += Math.sin(abs * 31 + i) * 0.04 * k2; y += Math.sin(abs * 27 + i * 2) * 0.012 * k2; }
      D.position.set(x, y, z); E.set(rx, ry, rz, "YXZ"); D.setRotationFromEuler(E); D.scale.setScalar(Math.max(0.0001, scl)); D.updateMatrix(); pm.setMatrixAt(i, D.matrix);
      D.scale.set(Math.max(0.0001, scl * (0.35 + 0.65 * u)), 1, Math.max(0.0001, scl)); D.updateMatrix(); edge.setMatrixAt(i, D.matrix);
      // colour (wood or red error flash; replacement planks are a little lighter)
      tmpC.copy(p.col); if (p.swap >= 0 && abs > swapT(p.swap) + 0.9) tmpC.lerp(lc("#f0d9a8"), 0.45);
      if (flash > 0) tmpC.set(3.2 * flash, 0.12, 0.2);
      pm.setColorAt(i, tmpC);
    }
    pm.instanceMatrix.needsUpdate = true; edge.instanceMatrix.needsUpdate = true; if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    // error flash light
    let el = 0; for (let k = 0; k < swapSet.length; k++) { const sw = swapT(k); if (abs > sw && abs < sw + 0.34) el = Math.max(el, ((Math.floor((abs - sw) * 22) % 2 === 0) ? 1 : 0.35) * 70); }
    errLight.intensity = el; errLight.position.x = lerp(-1.5, 2.8, 0.5);
    // ropes
    const ropeVis = easeOutCubic(inv(tArrive0 + 0.4, tArrive0 + tArriveSpan, abs));
    ropes.setLine(0, ropeFn(ZA + 0.9, abs, swayAmp * 3), ropeVis); ropes.setLine(1, ropeFn(ZA - 0.9, abs, swayAmp * 3), ropeVis); ropes.commit();
    // figure
    const fu = inv(fS.s + 0.15, fS.e - 0.15, abs);
    if (fu > 0 && fu < 1) {
      fig.visible = true; const fx = lerp(XA, XB, fu); fig.position.set(fx, 0.05 + Math.abs(Math.sin(abs * 8.5)) * 0.09 + (abs - fS.s > 1.5 ? Math.max(0, Math.sin(abs * 3.1)) * 0.0 : 0), ZA - 0.05); fig.rotation.z = Math.sin(abs * 8.5) * 0.08; fig.rotation.y = 0;
    } else fig.visible = false;
    // ---- B ----
    const dIn = easeOutCubic(inv(S(1).s + 0.1, S(1).s + 1.3, abs));
    for (let i = 0; i < NS; i++) {
      const x = -6.74 + i * 1.04; D.position.set(x, -0.0, ZB); D.rotation.set(0, 0, 0); D.scale.set(Math.max(0.0001, dIn), Math.max(0.0001, dIn), Math.max(0.0001, dIn)); D.updateMatrix(); deck.setMatrixAt(i, D.matrix);
      for (let s2 = 0; s2 < 2; s2++) { D.position.set(x, 0.136, ZB + (s2 ? -0.5 : 0.5)); D.scale.set(dIn, dIn, dIn); D.updateMatrix(); deckLine.setMatrixAt(i * 2 + s2, D.matrix); }
    }
    deck.instanceMatrix.needsUpdate = true; deckLine.instanceMatrix.needsUpdate = true;
    const tTruss = tB0 + 0.2; const tTrussSpan = Math.max(2, S(5).e - S(5).s + 1.2);
    const dirv = new THREE.Vector3(), mid = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3();
    mems.forEach((m, i) => {
      const k = easeOutBack(inv(tTruss + m.t * tTrussSpan, tTruss + m.t * tTrussSpan + 0.55, abs), 1.2);
      dirv.copy(m.b).sub(m.a); const len = dirv.length(); mid.copy(m.a).addScaledVector(dirv, 0.5 * Math.max(0, k)); q.setFromUnitVectors(up, dirv.normalize());
      // box unit along Y: use scale (w, len*k, w)
      D.position.copy(mid); D.quaternion.copy(q); D.scale.set(m.w * Math.max(0, k), Math.max(0.0001, len * Math.max(0, k)), m.w * Math.max(0, k)); D.updateMatrix(); truss.setMatrixAt(i, D.matrix);
    });
    truss.instanceMatrix.needsUpdate = true; D.quaternion.identity();
    // stays tighten
    const slack = 1 - smooth(inv(S(6).s + 0.05, S(6).s + 1.9, abs)); const stayVis = easeOutCubic(inv(tB0 + 1.3, tB0 + 2.6, abs));
    STAYS.forEach((st, i) => {
      const ax = st.tx, ay = TH - 0.1 - (Math.abs(st.dx) / 4) * 0.0 ; const bx = st.tx + st.dx, by = 0.14;
      stays.setLine(i, (u) => [lerp(ax, bx, u), lerp(ay, by, u) - 0.9 * slack * Math.sin(Math.PI * u) * (0.4 + Math.abs(st.dx) * 0.2), st.z], stayVis);
    });
    stays.commit();
    // blueprint
    const bpK = inv(S(5).s + 0.1, S(5).s + 2.4, abs); bpMat.opacity = smooth(inv(S(5).s, S(5).s + 0.8, abs)) * (0.92 - 0.2 * smooth(inv(S(8).s, S(8).s + 1, abs)));
    const q16 = Math.round(bpK * 60) / 60; if (q16 !== bpLast) { bpLast = q16; drawBP(q16); }
    // weights
    weights.forEach((w, i) => {
      const t0 = S(6).s + 0.9 + i * 1.15; const u = inv(t0, t0 + 3.4, abs);
      if (u <= 0 || u >= 1) { w.visible = false; return; }
      w.visible = true; const x = lerp(-7.4, 7.4, u); w.position.set(x, 0.43, ZB + (i - 1) * 0.45); w.rotation.z = -x * 1.6; w.rotation.y = 0.3 * i;
    });
    // traffic
    const lay = (cars: THREE.Group[], z: number, mid: boolean) => cars.forEach((c, i) => {
      const t0 = tTraffic + i * 0.85; let x = -8.5 + (abs - t0) * 3.3; let vis = abs > t0 && x < 8.8;
      let rzC = 0; let y = 0.04;
      if (mid) { // A: lead car meets the slipping plank
        const stopX = planks[SLIP].hx - 1.15 - i * 1.2;
        if (x > stopX) { x = stopX + (x - stopX) * Math.max(0, 1 - inv(tSlip - 0.3, tSlip + 0.5, abs)); }
        if (i === 0 && abs > tSlip) { const tp = easeInCubic(inv(tSlip, tSlip + 1.4, abs)); rzC = -tp * 0.13; y -= tp * 0.04; }
      }
      c.visible = vis; c.position.set(x, y, z + (i % 2 ? 0.25 : -0.25)); c.rotation.z = rzC;
    });
    lay(carsA, ZA, true); lay(carsB, ZB, false);
  };
  return { g, update, planks, SLIP, S, tSlip };
}


// ---------------------------------------------------------------- shots
/** S1: the postcard floats above the gap; two bridge sites light up. */
function sPost(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const g = w.g; const T = ctx.T; const P = ctx.fmt.portrait;
  const tc = T.find("vibe coding", 0);
  const card = panel(ctx, 8.4, [1280, 720], (c, t) => {
    c.fillStyle = "#17143a"; c.beginPath(); c.roundRect(0, 0, 1280, 720, 40); c.fill();
    c.strokeStyle = ACCENT; c.lineWidth = 6; c.stroke();
    c.fillStyle = ACCENT; c.font = `700 56px ${FONT_MONO}`; c.fillText("2025", 70, 120);
    c.fillStyle = "#e8e2ff"; c.fillRect(70, 160, 1140, 3);
    const k = Math.min(1, Math.max(0, (t - tc.s) / 0.9)); const s = "vibe coding".slice(0, Math.round(11 * k));
    c.fillStyle = C.cream; c.font = `900 150px ${FONT_SANS}`; c.fillText(s, 70, 360);
    if (Math.floor(t * 2.4) % 2 === 0 && t > T.sentence(0).s) { const tw = c.measureText(s).width; c.fillStyle = ACCENT; c.fillRect(80 + tw, 250, 22, 130); }
    c.fillStyle = "rgba(232,226,255,0.22)"; for (let i = 0; i < 3; i++) { c.beginPath(); c.roundRect(70, 460 + i * 62, 1140 - i * 220, 26, 13); c.fill(); }
  }, { glow: ACCENT, radius: 40 });
  card.group.position.set(0, P ? 7.4 : 5.6, 1.2); g.add(card.group);
  const lA = textPlane("VIBE CODING", { h: 0.8, color: "#e8e2ff", weight: 900, letter: 8, bg: "#241a4d", bgAlpha: 0.7, border: ACCENT }); lA.mesh.position.set(0, 2.4, ZA + 0.2); g.add(lA.mesh);
  const lB = textPlane("ENGINEERING", { h: 0.8, color: "#e8f0ff", weight: 900, letter: 8, bg: "#1b2150", bgAlpha: 0.7, border: "#bcd0ff" }); lB.mesh.position.set(0, 3.0, ZB + 0.2); g.add(lB.mesh);
  const nameT = T.sentence(1).s + 0.5;
  return {
    group: g,
    cam: [{ t: 0, p: [-5, 13, 40], l: [0, 3.6, 0], fov: P ? 40 : 30, v: 0.6 }, { t: 3.4, p: [-2, 10, 36], l: [0, 3.0, 0], fov: P ? 40 : 30, v: 0.8 }, { t: 7.8, p: [2.5, 8, 31], l: [0, 2.0, 0], fov: P ? 40 : 30, v: 0 }],
    update: (t: number, abs: number) => {
      w.update(abs); card.paint(t);
      card.setOpacity(smooth(inv(0.1, 0.8, t)) * (1 - smooth(inv(T.sentence(1).e - 0.5, T.sentence(1).e, t))));
      card.group.position.y = (P ? 7.4 : 5.6) + Math.sin(t * 0.9) * 0.12 - smooth(inv(2.5, 7.6, t)) * 1.1; card.group.rotation.y = Math.sin(t * 0.5) * 0.12; card.group.rotation.x = -0.05;
      lA.setOpacity(smooth(inv(nameT, nameT + 0.5, abs)) * (0.55 + 0.45 * Math.sin(abs * 3) * 0 + 0.45)); lB.setOpacity(smooth(inv(nameT + 0.7, nameT + 1.2, abs)));
      lA.mesh.position.y = 2.4 + Math.sin(abs * 1.1) * 0.06; lB.mesh.position.y = 3.0 + Math.sin(abs * 1.0 + 1) * 0.06;
    },
  };
}

/** S2: lateral dolly along the improvised deck as planks float into place. */
function sDolly(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const P = ctx.fmt.portrait;
  const span = Math.max(3, ctx.T.sentence(2).e - ctx.T.sentence(2).s);
  return {
    group: w.g,
    cam: [{ t: 0, p: [-6, 3.4, 15.5], l: [-5.2, 0.4, ZA], fov: P ? 34 : 28, v: 0.4 }, { t: span * 0.55, p: [-1.2, 3.2, 15], l: [0, 0.3, ZA], fov: P ? 34 : 28, v: 1 }, { t: span, p: [5.4, 3.4, 15], l: [4.2, 0.4, ZA], fov: P ? 34 : 28, v: 0.5 }, { t: span + 3.4, p: [1.3, 2.6, 11.5], l: [0.6, 0.0, ZA], fov: P ? 32 : 26, v: 0 }, { t: span + 7, p: [0.7, 2.4, 10.8], l: [0.4, -0.05, ZA], fov: P ? 32 : 26, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}

/** S3: drone over the deck while a traveller crosses happily. */
function sDrone(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const P = ctx.fmt.portrait;
  return {
    group: w.g,
    cam: [{ t: 0, p: [-5.5, 9.5, 11.5], l: [-4.2, 0, ZA], fov: P ? 34 : 28, v: 0.5 }, { t: 2.2, p: [0.4, 8.8, 10.4], l: [0, 0, ZA], fov: P ? 34 : 28, v: 1 }, { t: 5.2, p: [5.6, 7.6, 9.8], l: [4.6, 0, ZA], fov: P ? 34 : 28, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}

/** S4: swing around the cliff end to the engineered bridge, then track along it. */
function sEngineer(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const P = ctx.fmt.portrait; const g = w.g;
  const dur = ctx.T.sentence(6).e - ctx.T.sentence(5).s;
  const lbl = textPlane("ENGINEERING", { h: 0.5, color: "#e8f0ff", weight: 900, letter: 8, bg: "#1b2150", bgAlpha: 0.7, border: "#bcd0ff" }); lbl.mesh.position.set(0, 5.6, ZB); lbl.mesh.rotation.y = Math.PI; g.add(lbl.mesh);
  return {
    group: g,
    cam: [{ t: 0, p: [-12, 4.8, 12], l: [-2.5, 1.2, ZA - 2], fov: P ? 36 : 30, v: 0.5 }, { t: 1.7, p: [-14, 4.4, -3], l: [-3.0, 1.2, ZB], fov: P ? 36 : 30, v: 0.8 }, { t: 3.3, p: [-9, 3.8, -15.5], l: [-1.2, 1.5, ZB], fov: P ? 36 : 30, v: 0.7 }, { t: dur * 0.72, p: [0.2, 3.4, -16], l: [1.0, 1.5, ZB], fov: P ? 36 : 30, v: 0.8 }, { t: dur, p: [4.6, 3.8, -15.5], l: [2.4, 1.6, ZB], fov: P ? 36 : 30, v: 0 }],
    update: (_t: number, abs: number) => { w.update(abs); lbl.setOpacity(smooth(inv(0.6, 1.2, _t)) * (1 - smooth(inv(2.8, 3.4, _t)))); },
  };
}

/** S5: traffic arrives, a plank slips (signature). */
function sSlip(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const P = ctx.fmt.portrait;
  const px = w.planks[w.SLIP].hx; const sl = w.tSlip - ctx.T.sentence(7).s;
  return {
    group: w.g,
    cam: [{ t: 0, p: [px - 5.5, 2.8, 10.5], l: [px - 2.2, 0.1, ZA], fov: P ? 32 : 26, v: 0.6 }, { t: sl - 0.4, p: [px - 2.6, 2.4, 9.6], l: [px - 0.7, 0.1, ZA], fov: P ? 32 : 26, v: 0.2 }, { t: sl + 1.6, p: [px - 2.2, 2.2, 9.2], l: [px - 0.4, -0.2, ZA], fov: P ? 32 : 26, v: 0 }, { t: sl + 3, p: [px - 2.0, 2.4, 9.6], l: [px - 0.4, -0.3, ZA], fov: P ? 32 : 26, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs),
  };
}

/** S6: end-on, both bridges side by side (one sways), then a slow pull back across the dusk canyon. */
function sPull(ctx: ShotCtx): ShotInstance {
  const w = buildWorld(ctx); const g = w.g; const P = ctx.fmt.portrait;
  const T = ctx.T; const dur = T.total - T.sentence(8).s + 0.12;
  const l1 = textPlane("GUESSED", { h: 0.8, color: "#e8e2ff", weight: 900, letter: 8, bg: "#241a4d", bgAlpha: 0.75, border: ACCENT }); l1.mesh.position.set(-3, 2.2, ZA); l1.mesh.rotation.y = -Math.PI / 2; g.add(l1.mesh);
  const l2 = textPlane("UNDERSTOOD", { h: 0.8, color: "#e8f0ff", weight: 900, letter: 8, bg: "#1b2150", bgAlpha: 0.75, border: "#bcd0ff" }); l2.mesh.position.set(-3, 5.4, ZB); l2.mesh.rotation.y = -Math.PI / 2; g.add(l2.mesh);
  return {
    group: g,
    cam: [{ t: 0, p: [-23, 5.2, 0.0], l: [0, 0.8, 0], fov: P ? 42 : 30, v: 0.4 }, { t: 3.2, p: [-25, 6.4, 2.0], l: [0, 0.8, 0], fov: P ? 42 : 30, v: 0.8 }, { t: dur, p: [-27, 10, 15], l: [0, 0.4, 0], fov: P ? 42 : 30, v: 0 }],
    update: (t: number, abs: number) => { w.update(abs); const k = smooth(inv(0.3, 0.9, t)) * (1 - smooth(inv(dur - 3, dur - 1.8, t))); l1.setOpacity(k); l2.setOpacity(k); },
  };
}

export const film: FilmDef = {
  id: "s010", date: "2027-01-10", slug: "Vibe-Coding-Versus-Engineering", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  grade: { bloom: 0.55, vignette: 0.45, exposure: 1.0 },
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "postcard", start: 0, end: T.start(2), build: sPost },
    { id: "dolly", start: T.start(2), end: T.start(4), trans: "dip", build: sDolly },
    { id: "drone", start: T.start(4), end: T.start(5), trans: "whip", build: sDrone },
    { id: "engineer", start: T.start(5), end: T.start(7), trans: "pulse", build: sEngineer },
    { id: "slip", start: T.start(7), end: T.start(8), trans: "whip", build: sSlip },
    { id: "pull", start: T.start(8), end: T.total, trans: "flash", build: sPull },
  ],
  overlay: ({ t, T, fmt }) => {
    const k = (n: string, nth = 0, a = 0, b = 0.12) => phrase(T, n, nth, a, b);
    const w = (text: string, n: string, extra: Partial<{ sub: string; color: string; size: number }> = {}, nth = 0, pe = 0.12) => { const p = k(n, nth, 0, pe); return { text, s: p.s, e: p.e, ...extra }; };
    const items = [
      w("2025", "2025"), w("Vibe coding", "vibe coding", { sub: "Andrej Karpathy", size: 132 }),
      w("Describe", "describe"), w("Accept", "accept"), w("Barely read", "barely read", { size: 126 }),
      w("Paste", "paste"), w("Retry", "again", { color: "#ffb3c1" }),
      w("Weekend toy", "weekend toy", { size: 130 }), w("Joyful", "joyful"),
      w("Code you ship", "code you ship", { size: 118 }),
      w("Understand", "understand"), w("Test", "test"), w("Fix", "fix"), w("3 AM", "three in the morning", { size: 150 }),
      w("Guessed planks", "guessed planks", { size: 118 }), w("Real traffic", "real traffic", { size: 126, color: "#ffb3c1" }),
      w("Vibes", "vibes"), w("Understanding", "understanding", { size: 112 }),
    ];
    return keywords(t, items, fmt, ACCENT);
  },
};
