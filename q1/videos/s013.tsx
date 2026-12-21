import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../../components/brand/tokens";
import { easeInCubic, easeOutBack, easeOutCubic, inv, lerp, mulberry32, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { motes, panel } from "../kit/stage";
import { chains, halo, keywords, lc, phrase, sceneFog, textPlane } from "../kit/props/film-c-common";
import script from "../scripts/s013.json";

const ACCENT = SCHOOL.cs; // #8fb7ef
const sc = script as unknown as Script;
const timing = getTiming(sc);
const COLS = 7, ROWS = 14, DW = 0.9, DH = 0.6; // drawer pitch
const NUM = COLS * ROWS;
const dpos = (n: number): [number, number] => { const r = Math.floor(n / COLS), c = n % COLS; return [(c - (COLS - 1) / 2) * DW, r * DH + DH / 2]; };
const D37 = 37, D52 = 52, D53 = 53;
const MX = -1.2, MZ = 3.3; // machine

function gearGeo(R: number, r: number, n: number, depth: number) {
  const sh = new THREE.Shape();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, w = (Math.PI * 2) / n; const p = (rad: number, k: number) => [Math.cos(a + w * k) * rad, Math.sin(a + w * k) * rad] as const;
    const pts = [p(r, 0.0), p(R, 0.18), p(R, 0.42), p(r, 0.6)]; pts.forEach((q, j) => { if (i === 0 && j === 0) sh.moveTo(q[0], q[1]); else sh.lineTo(q[0], q[1]); });
  }
  sh.closePath(); const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.35, 0, Math.PI * 2, true); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g;
}
function tagTex(name: string, hex = "#dbe7fa") {
  const cv = document.createElement("canvas"); cv.width = 320; cv.height = 180; const c = cv.getContext("2d")!;
  c.fillStyle = hex; c.beginPath(); c.roundRect(0, 0, 320, 180, 26); c.fill(); c.strokeStyle = "#5b7fb4"; c.lineWidth = 6; c.stroke();
  c.fillStyle = "#1a2a47"; c.beginPath(); c.arc(40, 90, 12, 0, 7); c.fill(); c.fillStyle = "#5b7fb4"; c.font = `700 22px ${FONT_MONO}`; c.fillText("KEY", 80, 44);
  c.fillStyle = "#14213b"; c.font = `800 66px ${FONT_SANS}`; c.fillText(name, 80, 120);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function buildArchive(ctx: ShotCtx) {
  const T = ctx.T; const g = new THREE.Group(); const S = (i: number) => T.sentence(i); const f = (n: string, nth = 0) => T.find(n, nth);
  const fogApply = sceneFog(g, "#070b16", 0.018);
  g.add(new THREE.HemisphereLight(0x9ec4ff, 0x0a1020, 0.22));
  const key = new THREE.DirectionalLight(0xdbeaff, 0.7); key.position.set(3, 12, 14); g.add(key);
  const l1 = new THREE.PointLight(0x8fb7ef, 30, 22, 1.6); l1.position.set(-5, 5, 6); g.add(l1);
  const l2 = new THREE.PointLight(0xbfd8ff, 24, 20, 1.6); l2.position.set(5, 8, 7); g.add(l2);
  const lm = new THREE.PointLight(0x8fb7ef, 14, 9, 1.6); lm.position.set(MX + 0.3, 2.4, MZ + 2); g.add(lm);
  const flashL = new THREE.PointLight(0xff5a6a, 0, 8, 1.4); g.add(flashL);
  // floor + back wall + ceiling
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ color: lc("#0a1020"), metalness: 0.88, roughness: 0.2, envMap: ctx.env, envMapIntensity: 0.7 }));
  floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, -0.001, -5); g.add(floorM);
  const back = new THREE.Mesh(new THREE.BoxGeometry(90, 26, 0.5), new THREE.MeshStandardMaterial({ color: lc("#0c1426"), roughness: 0.8, metalness: 0.2 })); back.position.set(0, 12, -1.2); g.add(back);
  for (let i = -8; i <= 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 24, 0.2), new THREE.MeshStandardMaterial({ color: lc("#16223c"), roughness: 0.5, metalness: 0.6 })); b.position.set(i * 3.2, 12, -0.9); g.add(b); }
  for (let i = 0; i < 6; i++) { const bm = new THREE.Mesh(new THREE.BoxGeometry(60, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: lc("#111a30"), metalness: 0.6, roughness: 0.5 })); bm.position.set(0, 15, 6 - i * 3.5); g.add(bm); }
  // light cones
  const mkCone = (x: number, z: number) => {
    const geo = new THREE.ConeGeometry(2.6, 15, 32, 1, true); const p = geo.attributes.position; const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = Math.pow(1 - (p.getY(i) / 15 + 0.5), 1.5); const c = lc("#9ec4ff"); cols[i * 3] = c.r * k; cols[i * 3 + 1] = c.g * k; cols[i * 3 + 2] = c.b * k; }
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.position.set(x, 7.5, z); return m;
  };
  g.add(mkCone(-4, 5), mkCone(4, 6), mkCone(0, 9));
  const dust = motes(220, [18, 16, 14], "#bcd6ff", 8, 0.045); dust.points.position.set(0, 6, 4); g.add(dust.points);
  // ---- wall ----
  const wallStatic = new THREE.Group(); g.add(wallStatic);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(COLS * DW + 0.3, ROWS * DH + 0.3, 0.7), new THREE.MeshStandardMaterial({ color: lc("#0b1224"), roughness: 0.6, metalness: 0.5 })); cab.position.set(0, ROWS * DH / 2, -0.38); wallStatic.add(cab);
  const dMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.75, roughness: 0.38, envMap: ctx.env, envMapIntensity: 0.9, emissive: lc("#0e1a30"), emissiveIntensity: 0.4 });
  const dyn = new Set([D37, D52, D53]);
  const dr = new THREE.InstancedMesh(new THREE.BoxGeometry(DW - 0.06, DH - 0.06, 0.1), dMat, NUM); dr.frustumCulled = false; wallStatic.add(dr);
  const hnd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: lc("#9ec4ff"), toneMapped: false }), NUM); hnd.frustumCulled = false; wallStatic.add(hnd);
  const O = new THREE.Object3D(); const baseCol = lc("#3d4c6a"); const cc = new THREE.Color();
  const lcv = document.createElement("canvas"); const CW = 160, CH = 100; lcv.width = COLS * CW; lcv.height = ROWS * CH; const lcx = lcv.getContext("2d")!; lcx.textAlign = "center"; lcx.textBaseline = "middle";
  for (let n = 0; n < NUM; n++) {
    if (dyn.has(n)) continue; const r = Math.floor(n / COLS), c = n % COLS; const cy = (ROWS - 1 - r) * CH + CH * 0.36, cx = c * CW + CW / 2;
    lcx.fillStyle = "rgba(150,190,255,0.22)"; lcx.beginPath(); lcx.roundRect(cx - 40, cy - 22, 80, 44, 8); lcx.fill(); lcx.fillStyle = "#cfe3ff"; lcx.font = `700 34px ${FONT_MONO}`; lcx.fillText(String(n), cx, cy + 2);
  }
  const ltex = new THREE.CanvasTexture(lcv); ltex.colorSpace = THREE.SRGBColorSpace; ltex.anisotropy = 8;
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(COLS * DW, ROWS * DH), new THREE.MeshBasicMaterial({ map: ltex, transparent: true, toneMapped: false, depthWrite: false })); lp.position.set(0, ROWS * DH / 2, 0.056); wallStatic.add(lp);
  // pegs (even spread)
  const pegs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: lc("#8fb7ef"), toneMapped: false }), NUM); pegs.frustumCulled = false; wallStatic.add(pegs);
  const pr = mulberry32(21); const pegOrder = Array.from({ length: NUM }, (_, i) => ({ i, r: pr() })); const pegT = new Float32Array(NUM); pegOrder.forEach((p) => { pegT[p.i] = p.r < 0.78 ? p.r / 0.78 : 9; });
  // cloned side walls (the "millions")
  const clones: THREE.Group[] = []; // filled after first update when instance matrices exist
  // ---- dynamic drawers ----
  const dm = new THREE.MeshStandardMaterial({ color: lc("#4f6c9c"), metalness: 0.75, roughness: 0.35, envMap: ctx.env, envMapIntensity: 0.8, emissive: lc("#8fb7ef"), emissiveIntensity: 0.07 });
  const trayM = new THREE.MeshStandardMaterial({ color: lc("#1b2742"), metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide, emissive: lc("#1a2c4c"), emissiveIntensity: 0.5 });
  const mkDyn = (n: number) => {
    const grp = new THREE.Group(); const [x, y] = dpos(n); grp.position.set(x, y, 0);
    const face = new THREE.Mesh(new THREE.BoxGeometry(DW - 0.06, DH - 0.06, 0.1), dm); face.position.z = 0.0; grp.add(face);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: lc("#ffffff"), toneMapped: false })); h.position.set(0, -0.1, 0.07); grp.add(h);
    const lab = textPlane(String(n), { h: 0.19, color: "#ffffff", weight: 800, mono: true, bg: "#2a4a80", bgAlpha: 0.9, padX: 50 }); lab.mesh.position.set(0, 0.1, 0.056); grp.add(lab.mesh);
    const tray = new THREE.Group(); const dp = 0.78, w = DW - 0.12, hh = 0.26;
    const bot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, dp), trayM); bot.position.set(0, -DH / 2 + 0.07, -dp / 2); tray.add(bot);
    for (const sx of [-1, 1]) { const sd = new THREE.Mesh(new THREE.BoxGeometry(0.025, hh, dp), trayM); sd.position.set(sx * w / 2, -DH / 2 + 0.07 + hh / 2, -dp / 2); tray.add(sd); }
    const bk = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.025), trayM); bk.position.set(0, -DH / 2 + 0.07 + hh / 2, -dp); tray.add(bk);
    grp.add(tray); g.add(grp); return { grp, face, lab, tray };
  };
  const d37 = mkDyn(D37), d52 = mkDyn(D52), d53 = mkDyn(D53);
  const glowT = halo(ACCENT, 3.2, 0); glowT.position.set(dpos(D37)[0], dpos(D37)[1], 0.5); g.add(glowT);
  // ---- machine ----
  const steel = new THREE.MeshStandardMaterial({ color: lc("#37465f"), metalness: 0.9, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1 });
  const mach = new THREE.Group(); mach.position.set(MX, 0, MZ); g.add(mach);
  const mb = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.1), steel); mb.position.y = 0.55; mach.add(mb);
  const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.3, 0.9, 28, 1, true), new THREE.MeshStandardMaterial({ color: lc("#8fb7ef"), metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide, emissive: lc("#3a6fb0"), emissiveIntensity: 0.4 })); hop.position.y = 1.55; mach.add(hop);
  const rimH = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.03, 8, 36), new THREE.MeshBasicMaterial({ color: lc("#bfe0ff"), toneMapped: false })); rimH.rotation.x = Math.PI / 2; rimH.position.y = 2.0; mach.add(rimH);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.62), new THREE.MeshBasicMaterial({ color: lc("#0a1426"), toneMapped: false })); win.position.set(0, 0.62, 0.552); mach.add(win);
  const g1 = new THREE.Mesh(gearGeo(0.26, 0.2, 12, 0.07), new THREE.MeshStandardMaterial({ color: lc("#9ec4ff"), metalness: 0.9, roughness: 0.25, emissive: lc("#4b86d6"), emissiveIntensity: 0.6 })); g1.position.set(-0.3, 0.62, 0.6); mach.add(g1);
  const g2 = new THREE.Mesh(gearGeo(0.2, 0.15, 10, 0.07), g1.material); g2.position.set(0.14, 0.62, 0.6); mach.add(g2);
  const g3 = new THREE.Mesh(gearGeo(0.15, 0.11, 8, 0.07), g1.material); g3.position.set(0.45, 0.78, 0.6); mach.add(g3);
  const mlab = textPlane("hash()", { h: 0.26, color: "#dff0ff", weight: 800, mono: true, bg: "#16294d", bgAlpha: 0.95, border: ACCENT }); mlab.mesh.position.set(0, 1.0, 0.56); mach.add(mlab.mesh);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.62), steel); chute.position.set(1.15, 0.62, 0.2); chute.rotation.z = -0.22; mach.add(chute);
  for (const sz of [-1, 1]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.03), steel); rl.position.set(1.15, 0.7, 0.2 + sz * 0.3); rl.rotation.z = -0.22; mach.add(rl); }
  const piston = new THREE.Group(); piston.position.set(1.55, 1.8, 0.2); mach.add(piston);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), steel); rod.position.y = 0.5; piston.add(rod); const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.34), new THREE.MeshStandardMaterial({ color: lc("#bfe0ff"), emissive: lc("#4b86d6"), emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.3 })); piston.add(head);
  const pHalo = halo("#8fb7ef", 4.2, 0.0); pHalo.position.set(0, 0.7, 0.9); mach.add(pHalo);
  // glyphs
  const gly = ["×31", "+7", "%98", "xor", "37"].map((t) => textPlane(t, { h: 0.3, color: "#bfe0ff", weight: 800, mono: true })); gly.forEach((q) => { g.add(q.mesh); q.setOpacity(0); });
  // ---- tags ----
  const mkTag = (name: string) => { const grp = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ map: tagTex(name), roughness: 0.5, metalness: 0.2, emissive: lc("#dbe7fa"), emissiveIntensity: 0.0 }); const edge = new THREE.MeshStandardMaterial({ color: lc("#5b7fb4"), metalness: 0.5, roughness: 0.4 }); const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.36, 0.03), [edge, edge, edge, edge, m, edge]); grp.add(body); const hl = halo("#bfe0ff", 1.6, 0); grp.add(hl); grp.visible = false; g.add(grp); return { grp, hl, body, m }; };
  const tMaya = mkTag("Maya"), tAda = mkTag("Ada"), tLeo = mkTag("Leo");
  const stampNum = textPlane("37", { h: 0.22, color: "#ffffff", weight: 900, mono: true, bg: "#2a63c0", bgAlpha: 0.95, border: "#bfe0ff" }); tMaya.grp.add(stampNum.mesh); stampNum.mesh.position.set(0.17, -0.06, 0.02);
  const num52a = textPlane("52", { h: 0.2, color: "#ffffff", weight: 900, mono: true, bg: "#2a63c0", bgAlpha: 0.95, border: "#bfe0ff" }); tAda.grp.add(num52a.mesh); num52a.mesh.position.set(0.17, -0.06, 0.02);
  const num52b = textPlane("52", { h: 0.2, color: "#ffffff", weight: 900, mono: true, bg: "#2a63c0", bgAlpha: 0.95, border: "#bfe0ff" }); tLeo.grp.add(num52b.mesh); num52b.mesh.position.set(0.17, -0.06, 0.02);
  const link = chains(1, 12, 0.012, new THREE.MeshBasicMaterial({ color: lc("#ffffff"), toneMapped: false })); g.add(link.mesh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 8, 40), new THREE.MeshBasicMaterial({ color: lc("#ff6a78"), transparent: true, opacity: 0, toneMapped: false })); g.add(ring);
  const colLbl = textPlane("COLLISION", { h: 0.3, color: "#ffe8ea", weight: 900, letter: 6, bg: "#5a1a26", bgAlpha: 0.92, border: "#ff6a78" }); colLbl.mesh.position.set(0.0, 5.35, 0.7); g.add(colLbl.mesh);
  const chLbl = textPlane("chain", { h: 0.22, color: "#dff0ff", weight: 800, mono: true, bg: "#16294d", bgAlpha: 0.92, border: ACCENT }); chLbl.mesh.position.set(0.0, 5.3, 0.8); g.add(chLbl.mesh);
  const prLbl = textPlane("probe", { h: 0.22, color: "#dff0ff", weight: 800, mono: true, bg: "#16294d", bgAlpha: 0.92, border: ACCENT }); prLbl.mesh.position.set(0.4, 5.3, 0.8); g.add(prLbl.mesh);
  // ---- counters (S5) ----
  const cmk = (label: string, items: string) => panel(ctx, 3.2, [720, 360], (c, t) => {
    c.fillStyle = "#0c1830"; c.beginPath(); c.roundRect(0, 0, 720, 360, 32); c.fill(); c.strokeStyle = ACCENT; c.lineWidth = 6; c.stroke();
    c.fillStyle = "#bfe0ff"; c.font = `800 60px ${FONT_SANS}`; c.textAlign = "left"; c.fillText(items, 40, 100); c.fillStyle = "#6f8fbf"; c.font = `600 32px ${FONT_MONO}`; c.fillText("lookup time", 40, 160);
    const k = (t * 0.7) % 1; const fill = Math.min(1, k / 0.22); c.fillStyle = "#16294d"; c.beginPath(); c.roundRect(40, 196, 640, 46, 23); c.fill(); c.fillStyle = ACCENT; c.beginPath(); c.roundRect(40, 196, Math.max(30, 640 * 0.12 * fill), 46, 23); c.fill();
    c.fillStyle = "#dff0ff"; c.font = `800 44px ${FONT_SANS}`; c.fillText("about the same", 40, 306);
  }, { glow: ACCENT, radius: 32 });
  const cSmall = cmk("small", "10 items"), cBig = cmk("big", "10 million items"); g.add(cSmall.group, cBig.group);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(COLS * DW + 0.4, 0.16), new THREE.MeshBasicMaterial({ color: lc("#ff7a88"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scan.position.set(0, 0, 0.12); g.add(scan);
  // ---- bin (overcrowded) ----
  const bin = new THREE.Group(); bin.position.set(3.1, 0, 2.6); g.add(bin);
  const binBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 1.0), new THREE.MeshStandardMaterial({ color: lc("#1b2742"), metalness: 0.5, roughness: 0.5 })); binBox.position.y = 0.3; bin.add(binBox);
  const NBT = 26; const bt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.28, 0.03), new THREE.MeshStandardMaterial({ color: lc("#dbe7fa"), roughness: 0.5, emissive: lc("#ff6a78"), emissiveIntensity: 0.5 }), NBT); bt.frustumCulled = false; bin.add(bt);
  const br = mulberry32(14); const btp = Array.from({ length: NBT }, (_, i) => ({ x: (br() - 0.5) * 1.1, y: 0.6 + (i / NBT) * 0.9 + br() * 0.1, z: (br() - 0.5) * 0.8, r: [br() * 2, br() * 2, br() * 2] as [number, number, number] }));
  const binGlow = halo("#ff6a78", 3.4, 0); binGlow.position.set(0, 0.9, 0.3); bin.add(binGlow);
  // ---- times ----
  const tKey = f("key").s - 0.2, tFun = f("hash function").s, tOut = S(3).s + 0.25, tStamp = f("returns a number").s + 0.25;
  const tFly = S(4).s + 0.15, tOpen37 = f("open it").s - 0.45;
  const tWide = S(5).s;
  const tAdaIn = S(6).s + 0.4, tCol = f("same drawer").s + 0.15, tColW = f("collision").s;
  const tChain = f("chaining").s, tProbe = f("probing").s - 0.35;
  const tSpread = S(8).s + 0.25;
  const rowsDone = (abs: number, r: number) => easeOutBack(inv(0.1 + r * 0.11, 0.8 + r * 0.11, abs), 1.2);
  let clonesBuilt = false;
  const update = (abs: number) => {
    fogApply(); dust.update(abs);
    // wall rise + dim/focus
    const d3 = smooth(inv(S(4).s + 0.2, S(4).s + 0.9, abs)) * (1 - smooth(inv(S(5).s - 0.2, S(5).s + 0.4, abs)));
    const d5 = smooth(inv(S(6).s - 0.2, S(6).s + 0.4, abs)) * (1 - smooth(inv(S(8).s - 0.5, S(8).s + 0.1, abs)));
    const dim = 1 - Math.max(0.72 * d3, 0.6 * d5);
    for (let n = 0; n < NUM; n++) {
      const r = Math.floor(n / COLS), c = n % COLS; const u = Math.max(0.0001, rowsDone(abs, r)); const [x, y] = dpos(n);
      const hidden = dyn.has(n) ? 0 : 1;
      O.position.set(x, y, (1 - u) * -0.5); O.scale.setScalar(u * hidden + 0.0001); O.rotation.set(0, 0, 0); O.updateMatrix(); dr.setMatrixAt(n, O.matrix);
      O.position.set(x, y - 0.1, 0.07 + (1 - u) * -0.5); O.scale.setScalar(u * hidden + 0.0001); O.updateMatrix(); hnd.setMatrixAt(n, O.matrix);
      cc.copy(baseCol).multiplyScalar(dim * (0.85 + 0.15 * ((c + r) % 2))); dr.setColorAt(n, cc);
      // pegs
      const pu = easeOutBack(inv(tSpread + pegT[n] * 2.4, tSpread + pegT[n] * 2.4 + 0.4, abs), 1.8) * (pegT[n] < 5 ? 1 : 0);
      O.position.set(x, y + 0.1, 0.075); O.scale.setScalar(Math.max(0.0001, pu)); O.updateMatrix(); pegs.setMatrixAt(n, O.matrix);
    }
    dr.instanceMatrix.needsUpdate = true; hnd.instanceMatrix.needsUpdate = true; pegs.instanceMatrix.needsUpdate = true; if (dr.instanceColor) dr.instanceColor.needsUpdate = true;
    lp.material.opacity = smooth(inv(0.4, 1.4, abs)) * (0.35 + 0.65 * dim);
    // dynamic drawers rise with wall
    for (const [d, n] of [[d37, D37], [d52, D52], [d53, D53]] as const) { const u = Math.max(0.0001, rowsDone(abs, Math.floor(n / COLS))); d.grp.scale.setScalar(u); d.grp.position.z = (1 - u) * -0.5; }
    // drawer 37
    const o37 = easeOutBack(inv(tOpen37, tOpen37 + 0.7, abs), 1.3) * (1 - smooth(inv(S(5).s + 0.6, S(5).s + 1.4, abs)));
    d37.tray.position.z = 0; d37.face.position.z = o37 * 0.78; d37.lab.mesh.position.z = 0.056 + o37 * 0.78; (d37.grp.children[1] as THREE.Mesh).position.z = 0.07 + o37 * 0.78; d37.tray.scale.z = Math.max(0.01, o37); d37.tray.position.z = o37 * 0.78 - 0.0; d37.tray.visible = o37 > 0.02;
    (dm as any).emissiveIntensity = 0.15;
    glowT.material.opacity = smooth(inv(tFly - 0.2, tFly + 0.8, abs)) * (1 - smooth(inv(S(5).s - 0.2, S(5).s + 0.6, abs))) * 0.55;
    // drawer 52 / 53
    const o52 = easeOutBack(inv(S(6).s + 0.05, S(6).s + 0.65, abs), 1.2) * (1 - smooth(inv(S(8).s - 0.3, S(8).s + 0.3, abs))); const rat = abs > tCol && abs < tCol + 0.5 ? Math.sin((abs - tCol) * 70) * 0.02 * (1 - (abs - tCol) / 0.5) : 0;
    d52.face.position.set(rat, 0, o52 * 0.78); d52.lab.mesh.position.z = 0.056 + o52 * 0.78; (d52.grp.children[1] as THREE.Mesh).position.z = 0.07 + o52 * 0.78; d52.tray.scale.z = Math.max(0.01, o52); d52.tray.position.z = o52 * 0.78; d52.tray.visible = o52 > 0.02;
    const o53 = easeOutBack(inv(tProbe - 0.2, tProbe + 0.5, abs), 1.2) * (1 - smooth(inv(S(8).s - 0.3, S(8).s + 0.3, abs))); d53.face.position.z = o53 * 0.78; d53.lab.mesh.position.z = 0.056 + o53 * 0.78; (d53.grp.children[1] as THREE.Mesh).position.z = 0.07 + o53 * 0.78; d53.tray.scale.z = Math.max(0.01, o53); d53.tray.position.z = o53 * 0.78; d53.tray.visible = o53 > 0.02;
    // machine
    const run = inv(tFun, tFun + 0.5, abs) * (1 - smooth(inv(tStamp + 1.5, tStamp + 2.5, abs))); const spin = (abs - tFun) * 4 * (abs > tFun ? 1 : 0) * (1 - 0.8 * smooth(inv(tStamp + 1.5, tStamp + 3.5, abs)));
    g1.rotation.z = spin; g2.rotation.z = -spin * 1.3 + 0.3; g3.rotation.z = spin * 1.7; (g1.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + run * 1.2; pHalo.material.opacity = run * 0.5; lm.intensity = 14 + run * 22;
    mach.position.y = Math.sin(abs * 40) * 0.004 * run;
    const pst = smooth(inv(tStamp - 0.25, tStamp, abs)) * (1 - smooth(inv(tStamp, tStamp + 0.35, abs)));
    piston.position.y = lerp(1.8, 0.88, pst);
    gly.forEach((q, i) => {
      const t0 = tFun + 0.5 + i * 0.5; const u = inv(t0, t0 + 1.6, abs); const ok = u > 0 && u < 1;
      q.mesh.visible = ok; if (!ok) return; q.setOpacity(Math.sin(Math.PI * u)); q.mesh.position.set(MX + (i - 2) * 0.45 + Math.sin(u * 4 + i) * 0.2, 1.0 + u * 2.4, MZ + 0.9 + u * 0.4);
    });
    // Maya tag path
    const tm = tMaya; let mp: [number, number, number] = [0, 0, 0]; let mr = 0; let vis = true;
    const tipX = MX, tipY = 2.6, tipZ = MZ; const outA: [number, number, number] = [MX + 1.0, 0.85, MZ + 0.2], outB: [number, number, number] = [MX + 1.85, 0.62, MZ + 0.35]; const dp = dpos(D37);
    if (abs < tKey) vis = false;
    else if (abs < tFun + 0.3) { const u = inv(tKey, tFun + 0.3, abs); mp = [tipX, lerp(7.5, tipY, easeInCubic(u * 0.999 + 0.0 * u)), tipZ]; mr = u * 0.4; }
    else if (abs < tOut) vis = false;
    else if (abs < tStamp + 1.8) { const u = easeOutCubic(inv(tOut, tOut + 1.0, abs)); mp = [lerp(outA[0], outB[0], u), lerp(outA[1], outB[1], u), lerp(outA[2], outB[2], u)]; mr = -0.22 * (1 - u); }
    else if (abs < tFly) { mp = [...outB]; }
    else if (abs < tOpen37 + 0.6) { const u = smooth(inv(tFly, tOpen37 + 0.6, abs)); mp = [lerp(outB[0], dp[0], u), lerp(outB[1], dp[1], u) + Math.sin(u * Math.PI) * 0.8, lerp(outB[2], 1.1, u)]; mr = u * 0.1; }
    else { const u = easeOutCubic(inv(tOpen37 + 0.6, tOpen37 + 1.2, abs)); mp = [dp[0], lerp(dp[1] + 0.2, dp[1] - 0.12, u), lerp(1.1, 0.38, u)]; }
    if (abs > S(5).s + 0.7) vis = false;
    tm.grp.visible = vis && !(abs >= tFun + 0.3 && abs < tOut); tm.grp.position.set(...mp); tm.grp.rotation.set(abs > tOpen37 + 1.0 ? -0.1 : -0.25 * (abs > tStamp ? 1 : 0), 0, mr);
    const stU = easeOutBack(inv(tStamp, tStamp + 0.35, abs), 2.4); stampNum.setOpacity(stU > 0.02 ? 1 : 0); stampNum.mesh.scale.setScalar(Math.max(0.01, stU));
    tm.hl.material.opacity = smooth(inv(tOpen37 + 0.6, tOpen37 + 1.4, abs)) * 0.7; tm.hl.scale.setScalar(1.6);
    // Ada & Leo (collision, chain, probe)
    const a52 = dpos(D52), a53 = dpos(D53);
    const adaY = a52[1] - 0.04, adaZ = 0.34;
    { const u = inv(tAdaIn, tAdaIn + 0.9, abs); const ok = abs > tAdaIn - 0.01 && abs < S(8).s + 0.4; tAda.grp.visible = ok;
      const fallY = lerp(a52[1] + 4.0, adaY + 0.02, easeInCubic(Math.min(1, u))); const land = easeOutBack(inv(tAdaIn + 0.9, tAdaIn + 1.1, abs), 3);
      tAda.grp.position.set(a52[0] + (abs > tChain ? 0.0 : -0.04), u < 1 ? fallY : adaY, u < 1 ? lerp(1.2, adaZ + 0.2, u) : adaZ - 0.05); tAda.grp.rotation.set(-0.2, 0, u < 1 ? 0.3 * (1 - u) : 0); tAda.hl.material.opacity = 0.25; }
    { const t0 = tCol - 0.85; const u = inv(t0, tCol, abs); const ok = abs > t0 - 0.01 && abs < S(8).s + 0.4; tLeo.grp.visible = ok && !(abs > tProbe + 1.6 && false);
      let pos: [number, number, number]; let rz = 0;
      const sit: [number, number, number] = [a52[0] + 0.22, adaY + 0.13, adaZ + 0.08]; const chainP: [number, number, number] = [a52[0], adaY, adaZ + 0.34];
      if (abs < tCol) { pos = [lerp(a52[0] + 0.5, sit[0], u), lerp(a52[1] + 3.6, sit[1], easeInCubic(u)), lerp(1.3, sit[2], u)]; rz = 0.4 * (1 - u); }
      else if (abs < tChain) { const b = inv(tCol, tCol + 0.5, abs); pos = [sit[0] + Math.sin(b * 3.2) * 0.05 * (1 - b), sit[1] + Math.abs(Math.sin(b * 9)) * 0.22 * (1 - b), sit[2]]; rz = -0.14 * b; }
      else if (abs < tProbe) { const b = smooth(inv(tChain, tChain + 0.8, abs)); pos = [lerp(sit[0], chainP[0], b), lerp(sit[1], chainP[1], b), lerp(sit[2], chainP[2], b)]; rz = lerp(-0.14, 0, b); }
      else { const b = smooth(inv(tProbe, tProbe + 1.5, abs)); pos = [lerp(chainP[0], a53[0], b), lerp(chainP[1], a53[1] - 0.1, b) + Math.sin(b * Math.PI) * 0.7, lerp(chainP[2], 0.38, b)]; rz = 0; }
      tLeo.grp.position.set(...pos); tLeo.grp.rotation.set(-0.2, 0, rz); tLeo.hl.material.opacity = 0.25; }
    const cl = smooth(inv(tChain + 0.5, tChain + 1.3, abs)) * (1 - smooth(inv(tProbe - 0.1, tProbe + 0.3, abs)));
    link.setLine(0, (u) => [a52[0], adaY + 0.02, lerp(adaZ + 0.14, adaZ + 0.2, u)], 0); link.commit();
    chLbl.setOpacity(cl); chLbl.mesh.position.set(a52[0], a52[1] + 0.85, 0.9); chLbl.mesh.visible = cl > 0.02;
    prLbl.setOpacity(smooth(inv(tProbe + 0.2, tProbe + 0.8, abs)) * (1 - smooth(inv(S(8).s - 0.5, S(8).s, abs)))); prLbl.mesh.position.set((a52[0] + a53[0]) / 2 + 0.35, a52[1] + 0.85, 0.9);
    // collision fx
    const ck = inv(tCol, tCol + 0.7, abs); ring.visible = ck > 0 && ck < 1; ring.position.set(a52[0], adaY + 0.1, adaZ + 0.1); ring.scale.setScalar(0.4 + ck * 2.6); (ring.material as THREE.MeshBasicMaterial).opacity = (1 - ck) * 0.9;
    flashL.position.set(a52[0], a52[1] + 0.3, 1.2); flashL.intensity = ck > 0 && ck < 0.5 ? 70 * (1 - ck * 2) : 0;
    colLbl.setOpacity(smooth(inv(tColW, tColW + 0.3, abs)) * (1 - smooth(inv(tChain - 0.4, tChain, abs)))); colLbl.mesh.position.set(a52[0], a52[1] + 0.9, 1.0); num52a.setOpacity(1); num52b.setOpacity(1);
    // scan + counters
    const sk = inv(tWide + 0.15, tWide + 1.9, abs); scan.position.y = sk * ROWS * DH; (scan.material as THREE.MeshBasicMaterial).opacity = sk > 0 && sk < 1 ? 0.7 * Math.sin(Math.PI * sk) : 0;
    const cIn = easeOutBack(inv(f("ten items").s - 0.6, f("ten items").s + 0.3, abs), 1.4) * (1 - smooth(inv(S(6).s - 0.4, S(6).s + 0.1, abs)));
    cSmall.group.visible = cIn > 0.02; cBig.group.visible = cIn > 0.02;
    cSmall.group.position.set(0, 8.9, 8); cBig.group.position.set(0, 7.0, 8); cSmall.group.scale.setScalar(Math.max(0.01, cIn) * 0.78); cBig.group.scale.setScalar(Math.max(0.01, cIn) * 0.78);
    cSmall.paint(abs - f("ten items").s); cBig.paint(abs - f("ten items").s);
    // clones
    if (!clonesBuilt && abs > 0) { clonesBuilt = true; for (const sx of [-1, 1, -2, 2]) { const c2 = wallStatic.clone(); c2.position.set(sx * (COLS * DW + 1.2), 0, -0.2); c2.visible = false; g.add(c2); clones.push(c2); } }
    clones.forEach((c2) => { c2.visible = abs > tWide - 0.2; });
    // bin
    const bk = smooth(inv(tSpread, tSpread + 0.8, abs)) * (1 - smooth(inv(tSpread + 2.4, tSpread + 4.2, abs)));
    bin.visible = bk > 0.02; bin.scale.setScalar(Math.max(0.01, bk));
    for (let i = 0; i < NBT; i++) { const p = btp[i]; O.position.set(p.x, p.y + Math.sin(abs * 2 + i) * 0.015, p.z); O.rotation.set(p.r[0], p.r[1], p.r[2]); O.scale.setScalar(1); O.updateMatrix(); bt.setMatrixAt(i, O.matrix); }
    bt.instanceMatrix.needsUpdate = true; binGlow.material.opacity = 0.5 * bk * (1 - smooth(inv(tSpread + 1.6, tSpread + 4, abs)));
  };
  return { g, update };
}

const sh = (build: (w: ReturnType<typeof buildArchive>, ctx: ShotCtx, P: boolean) => ShotInstance["cam"]) => (ctx: ShotCtx): ShotInstance => { const w = buildArchive(ctx); return { group: w.g, cam: build(w, ctx, ctx.fmt.portrait), update: (_t: number, abs: number) => w.update(abs) }; };

export const film: FilmDef = {
  id: "s013", date: "2027-01-13", slug: "How-A-Hash-Table-Finds-Things-Instantly", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  grade: { bloom: 0.5, vignette: 0.45, exposure: 1.0 },
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const L = (a: number, b: number) => T.start(b) - T.start(a);
    return [
      { id: "wall", start: 0, end: T.start(2), build: sh((w, c, P) => { const d = T.start(2); return [{ t: 0, p: [0, 1.4, 18], l: [0, 2.4, 0], fov: P ? 38 : 30, v: 0.4 }, { t: d * 0.5, p: [0.4, 4.0, 15], l: [0, 4.2, 0], fov: P ? 38 : 30, v: 0.9 }, { t: d, p: [-0.2, 7.2, 11.5], l: [0, 7.0, 0], fov: P ? 38 : 30, v: 0.2 }]; }) },
      { id: "machine", start: T.start(2), end: T.start(4), trans: "dip", build: sh((w, c, P) => { const l = L(2, 4); return [{ t: 0, p: [-3.8, 4.4, 12.8], l: [MX, 1.4, MZ], fov: P ? 34 : 28, v: 0.4 }, { t: l * 0.45, p: [-0.6, 3.0, 11.4], l: [MX + 0.1, 1.6, MZ], fov: P ? 34 : 28, v: 0.8 }, { t: l, p: [0.6, 2.6, 10.6], l: [MX + 0.7, 1.2, MZ], fov: P ? 34 : 28, v: 0.3 }]; }) },
      { id: "drawer", start: T.start(4), end: T.start(5), trans: "whip", build: sh((w, c, P) => [{ t: 0, p: [0.4, 2.4, 8.6], l: [MX + 0.9, 1.2, MZ], fov: P ? 34 : 28, v: 0.4 }, { t: 1.4, p: [0.6, 4.2, 8.2], l: [-0.8, 3.3, 0.8], fov: P ? 32 : 26, v: 0.9 }, { t: 3.0, p: [1.6, 4.7, 5.4], l: [-0.9, 3.3, 0.35], fov: P ? 30 : 24, v: 0.4 }, { t: 5.2, p: [2.0, 4.8, 4.9], l: [-0.9, 3.25, 0.35], fov: P ? 30 : 24, v: 0 }]) },
      { id: "wide", start: T.start(5), end: T.start(6), trans: "pulse", build: sh((w, c, P) => [{ t: 0, p: [-1.5, 3.0, 11], l: [-0.3, 3.4, 0], fov: P ? 40 : 32, v: 0.4 }, { t: 3.2, p: [0.5, 5.4, 25], l: [0, 4.4, 0], fov: P ? 46 : 36, v: 0.8 }, { t: 6.5, p: [0.5, 6.0, 29], l: [0, 4.6, 0], fov: P ? 46 : 36, v: 0 }]) },
      { id: "collision", start: T.start(6), end: T.start(7), trans: "whip", build: sh((w, c, P) => [{ t: 0, p: [2.0, 9.4, 8.2], l: [0.1, 4.4, 0.4], fov: P ? 36 : 28, v: 0.4 }, { t: 2.6, p: [1.5, 8.8, 6.8], l: [0.1, 4.3, 0.45], fov: P ? 36 : 28, v: 0.6 }, { t: 4.8, p: [1.2, 8.6, 6.5], l: [0.1, 4.3, 0.45], fov: P ? 36 : 28, v: 0 }]) },
      { id: "fix", start: T.start(7), end: T.start(8), trans: "dip", build: sh((w, c, P) => { const l = L(7, 8); return [{ t: 0, p: [1.0, 8.8, 6.6], l: [0.1, 4.3, 0.4], fov: P ? 36 : 28, v: 0.4 }, { t: l * 0.5, p: [1.4, 8.8, 6.9], l: [0.3, 4.3, 0.4], fov: P ? 36 : 28, v: 0.6 }, { t: l, p: [2.0, 8.6, 6.8], l: [0.5, 4.3, 0.4], fov: P ? 36 : 28, v: 0 }]; }) },
      { id: "spread", start: T.start(8), end: T.total, trans: "flash", build: sh((w, c, P) => [{ t: 0, p: [1.0, 1.8, 16], l: [0.5, 3.6, 0], fov: P ? 40 : 32, v: 0.4 }, { t: 4.8, p: [0.5, 3.4, 21], l: [0.5, 4.4, 0], fov: P ? 42 : 34, v: 0 }]) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const w = (text: string, n: string, extra: Partial<{ sub: string; color: string; size: number }> = {}, nth = 0, pe = 0.12) => { const p = phrase(T, n, nth, 0, pe); return { text, s: p.s, e: p.e, ...extra }; };
    const items = [
      w("Millions", "millions"), w("Almost no time", "almost no time", { size: 104 }),
      w("Hash table", "hash table", { size: 126 }), w("Numbered drawers", "numbered drawers", { size: 96 }),
      w("Key", "key"), w("Hash function", "hash function", { size: 108 }),
      w("Arithmetic", "arithmetic", { size: 118 }), w("A number", "returns a number", { size: 120 }),
      w("Straight there", "straight there", { size: 112 }),
      w("No scanning", "no scanning", { size: 120 }), w("Same time", "same time", { size: 126 }),
      w("Collision", "collision", { size: 140, color: "#ffb3bb" }),
      w("Chaining", "chaining", { size: 138 }), w("Probing", "probing", { size: 140 }),
      w("Spread evenly", "evenly", { size: 120 }),
    ];
    return keywords(t, items, fmt, ACCENT);
  },
};
