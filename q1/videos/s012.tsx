import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, FONT_SERIF } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, lerp, mulberry32, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { panel } from "../kit/stage";
import { backdrop, chains, halo, keywords, lc, phrase, sceneFog, textPlane } from "../kit/props/film-c-common";
import script from "../scripts/s012.json";

const ACCENT = "#c0bbff";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const SX = 1.55; // sign x
const FX = 2.5; // facade x

type SignDef = { label: string; z: number; side: 1 | -1; flipT: number; y: number; seed: number; kind?: "netflix" | "block" | "bakery" | "yours" };

function makePaper(label: string, seed: number, dim = 0) {
  const W = 384, H = 272; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  const tones = ["#f2ead7", "#ecdfc4", "#efe6d2", "#e9dcc2"]; c.fillStyle = tones[seed % 4]; c.fillRect(0, 0, W, H);
  c.strokeStyle = "#3b2f25"; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); c.lineWidth = 2; c.strokeRect(26, 26, W - 52, H - 52);
  c.fillStyle = "#2a211a"; c.textAlign = "center"; c.textBaseline = "middle"; let fs = 76; c.font = `800 ${fs}px ${FONT_SERIF}`;
  while (c.measureText(label).width > W - 80 && fs > 24) { fs -= 4; c.font = `800 ${fs}px ${FONT_SERIF}`; }
  c.fillText(label, W / 2, H / 2 - 6); c.font = `600 22px ${FONT_SERIF}`; c.fillStyle = "#6a5a48"; c.fillText("· OPEN ·", W / 2, H - 52);
  if (dim > 0) { c.fillStyle = `rgba(8,6,16,${dim})`; c.fillRect(0, 0, W, H); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function makeWindow(label: string, seed: number, bread = false) {
  const W = 384, H = 272; const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!; const r = mulberry32(seed * 7 + 3);
  c.fillStyle = "#15122f"; c.fillRect(0, 0, W, H); c.fillStyle = "#231f4a"; c.fillRect(0, 0, W, 38);
  ["#ff8f8f", "#ffd27f", "#8fe0a8"].forEach((h, i) => { c.fillStyle = h; c.beginPath(); c.arc(22 + i * 22, 19, 6, 0, 7); c.fill(); });
  c.fillStyle = "#c0bbff"; c.font = `700 20px ${FONT_MONO}`; c.textAlign = "left"; c.fillText(label.toLowerCase(), 100, 26);
  if (bread) {
    c.fillStyle = "#e9b26a"; c.beginPath(); c.ellipse(110, 135, 64, 44, 0, 0, 7); c.fill(); c.strokeStyle = "#a8742f"; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(80 + i * 28, 108); c.lineTo(94 + i * 28, 140); c.stroke(); }
    c.fillStyle = "#f7f2e4"; c.font = `800 38px ${FONT_SANS}`; c.fillText("Order", 205, 112); c.fillStyle = "#8d86d8"; c.font = `600 22px ${FONT_SANS}`; c.fillText("pick up at 8:00", 205, 142);
    c.fillStyle = "#c0bbff"; c.beginPath(); c.roundRect(40, 205, W - 80, 44, 22); c.fill(); c.fillStyle = "#15122f"; c.font = `800 24px ${FONT_SANS}`; c.textAlign = "center"; c.fillText("Add to basket", W / 2, 235);
  } else {
    c.fillStyle = "#f7f2e4"; c.font = `800 40px ${FONT_SANS}`; c.fillText(label.charAt(0) + label.slice(1).toLowerCase(), 30, 92);
    c.fillStyle = "#8d86d8"; c.fillRect(30, 108, 150, 10);
    for (let i = 0; i < 3; i++) { c.fillStyle = "#2d2860"; c.beginPath(); c.roundRect(30 + i * 108, 140, 96, 70, 14); c.fill(); c.fillStyle = i === Math.floor(r() * 3) ? "#c0bbff" : "#6d66c8"; c.fillRect(42 + i * 108, 192 - r() * 40, 72, 6); c.fillRect(42 + i * 108, 156, 40 + r() * 30, 8); }
    c.strokeStyle = "#c0bbff"; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= 8; i++) { const x = 200 + i * 20, y = 108 - r() * 28 - i * 2; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function buildAvenue(ctx: ShotCtx) {
  const T = ctx.T; const g = new THREE.Group(); const S = (i: number) => T.sentence(i); const tot = T.total;
  const PATH: [number, number][] = [[0, 14], [S(2).s - 0.1, 6], [S(4).s - 0.1, -10], [S(6).s - 0.1, -17], [S(8).s - 0.1, -31], [S(9).s - 0.1, -37], [tot + 1, -40]];
  const zc = (t: number) => { if (t <= PATH[0][0]) return PATH[0][1]; for (let i = 0; i < PATH.length - 1; i++) { if (t <= PATH[i + 1][0]) { const u = (t - PATH[i][0]) / (PATH[i + 1][0] - PATH[i][0]); return lerp(PATH[i][1], PATH[i + 1][1], u); } } return PATH[PATH.length - 1][1]; };
  const tOf = (z: number) => { if (z >= PATH[0][1]) return 0; for (let i = 0; i < PATH.length - 1; i++) { if (z >= PATH[i + 1][1]) { const u = (PATH[i][1] - z) / (PATH[i][1] - PATH[i + 1][1]); return lerp(PATH[i][0], PATH[i + 1][0], u); } } return tot; };
  const fogApply = sceneFog(g, "#0e0c22", 0.03);
  g.add(backdrop([[0, "#05040d"], [0.47, "#241c52"], [0.5, "#6a5ec0"], [0.56, "#2a2060"], [1, "#07061a"]]));
  const endGlow = halo("#8f86ff", 46, 0.5); endGlow.position.set(0, 4, -120); g.add(endGlow);
  g.add(new THREE.HemisphereLight(0x8f86ff, 0x120a2a, 0.55));
  const rimD = new THREE.DirectionalLight(0xbdb4ff, 1.1); rimD.position.set(-4, 9, 12); g.add(rimD);
  const lamps: THREE.PointLight[] = []; for (let i = 0; i < 4; i++) { const pl = new THREE.PointLight(0xb8aeff, 0, 16, 1.5); pl.position.set(i % 2 ? 1.2 : -1.2, 3, -8 - i * 12); g.add(pl); lamps.push(pl); }
  // ---- sign list ----
  const f = (n: string, nth = 0) => T.find(n, nth).s;
  const sp: SignDef[] = [];
  const ahead = (t: number, a: number) => zc(t) - a;
  sp.push({ label: "BOOKS", side: -1, flipT: f("bookselling") + 0.15, z: ahead(f("bookselling") + 0.15, 6.5), y: 2.5, seed: 1 });
  sp.push({ label: "VIDEO RENTAL", side: 1, flipT: f("video rental") + 0.05, z: ahead(f("video rental") + 0.05, 6.5), y: 2.7, seed: 2 });
  sp.push({ label: "MUSIC", side: -1, flipT: f("music") + 0.05, z: ahead(f("music") + 0.05, 6.5), y: 2.4, seed: 3 });
  const zPair = ahead(f("netflix"), 9.5);
  sp.push({ label: "NETFLIX", side: -1, flipT: f("netflix") + 0.1, z: zPair, y: 2.6, seed: 4, kind: "netflix" });
  sp.push({ label: "BLOCKBUSTER", side: 1, flipT: 1e9, z: zPair, y: 2.6, seed: 5, kind: "block" });
  (["banking", "cars", "farming", "healthcare"] as const).forEach((w, i) => sp.push({ label: w.toUpperCase(), side: i % 2 ? -1 : 1, flipT: f(w) + 0.1, z: ahead(f(w) + 0.1, 6.5 + (i % 2) * 0.8), y: 2.5 + (i % 3) * 0.18, seed: 6 + i }));
  sp.push({ label: "BAKERY", side: -1, flipT: f("ordering app") + 0.1, z: -39.2, y: 2.35, seed: 20, kind: "bakery" });
  const tLast = f("code is part") - 0.05;
  sp.push({ label: "YOURS", side: 1, flipT: tLast, z: -47, y: 2.7, seed: 21, kind: "yours" });
  const fillLabels = ["SHOES", "CAFE", "TAILOR", "TOYS", "FLORIST", "TRAVEL", "PRINT", "GAMES", "PHOTO", "TICKETS", "GROCER", "GYM", "BIKES", "RADIO", "MAPS", "PETS"];
  const fills: SignDef[] = []; let fi = 0;
  for (let k = 0; k < 14; k++) {
    const z = 4 - k * 4.6; const side: 1 | -1 = k % 2 ? 1 : -1;
    if (sp.some((s) => s.side === side && Math.abs(s.z - z) < 3.4)) continue;
    let ft = Math.max(S(2).s + 0.5 + fi * 0.45, tOf(z + 7.5) + 0.3); if (z < -46) ft = tLast + Math.abs(z + 47) * 0.07 + 0.1; if (z < -30 && z >= -46) ft = Math.max(ft, S(7).s + 0.5 + (z + 30) * -0.1);
    fills.push({ label: fillLabels[fi % fillLabels.length], z, side, flipT: ft, y: 2.4 + (k % 3) * 0.22, seed: 30 + k }); fi++;
  }
  const signs = [...sp, ...fills];
  // ---- floor ----
  const rcv = document.createElement("canvas"); rcv.width = 256; rcv.height = 1024; const rc = rcv.getContext("2d")!; rc.fillStyle = "#9a9a9a"; rc.fillRect(0, 0, 256, 1024); const rr = mulberry32(9);
  for (let i = 0; i < 90; i++) { const x = rr() * 256, y = rr() * 1024, w = 20 + rr() * 70; const gr = rc.createRadialGradient(x, y, 2, x, y, w); gr.addColorStop(0, "rgba(20,20,20,0.95)"); gr.addColorStop(1, "rgba(20,20,20,0)"); rc.fillStyle = gr; rc.beginPath(); rc.ellipse(x, y, w, w * 1.6, 0, 0, 7); rc.fill(); }
  const rtex = new THREE.CanvasTexture(rcv); rtex.wrapS = rtex.wrapT = THREE.RepeatWrapping; rtex.repeat.set(1, 5);
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(14, 230), new THREE.MeshStandardMaterial({ color: lc("#0a0916"), metalness: 0.85, roughness: 1, roughnessMap: rtex, envMap: ctx.env, envMapIntensity: 1.1, transparent: true, opacity: 0.86 }));
  floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, 0, -70); g.add(floorM);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.01, 1.2), new THREE.MeshBasicMaterial({ color: lc("#9d93ff"), transparent: true, opacity: 0.5, toneMapped: false }), 40); const D = new THREE.Object3D();
  for (let i = 0; i < 40; i++) { D.position.set(0, 0.006, 12 - i * 3.2); D.updateMatrix(); dashes.setMatrixAt(i, D.matrix); } g.add(dashes);
  // ---- buildings + windows ----
  const br = mulberry32(11); const bMat = new THREE.MeshStandardMaterial({ color: lc("#141232"), metalness: 0.5, roughness: 0.55, envMap: ctx.env, envMapIntensity: 0.6 });
  type Win = { x: number; y: number; z: number; ry: number; r: number; warm: boolean; ign: number };
  const wins: Win[] = []; const strips: [number, number, number, number][] = [];
  for (const side of [-1, 1] as const) {
    let z = 14;
    while (z > -118) {
      const bw = 3.0 + br() * 1.8; const bh = z < -60 ? 7 + br() * 12 : 5 + br() * 5.5; const zc0 = z - bw / 2;
      const m = new THREE.Mesh(new THREE.BoxGeometry(4, bh, bw - 0.12), bMat); m.position.set(side * (FX + 2), bh / 2, zc0); g.add(m);
      strips.push([side * (FX - 0.02), bh, zc0, bw - 0.2]);
      const cols = Math.max(2, Math.floor((bw - 0.5) / 0.85)), rows = Math.floor((bh - 1.9) / 1.15);
      for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) wins.push({ x: side * (FX - 0.01), y: 1.9 + b * 1.15, z: z - 0.4 - (a + 0.5) * ((bw - 0.6) / cols) , ry: side > 0 ? -Math.PI / 2 : Math.PI / 2, r: br(), warm: br() < 0.3, ign: 0 });
      // ground floor shopfront slab
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.5, 1.25), new THREE.MeshBasicMaterial({ color: lc("#2a2350"), toneMapped: false })); sf.position.set(side * (FX - 0.02), 0.78, zc0); sf.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(sf);
      z -= bw;
    }
  }
  // ignite times
  const sFlip = signs.filter((s) => s.flipT < 1e8 && s.kind !== "yours");
  const yours = signs.find((s) => s.kind === "yours")!;
  wins.forEach((w) => {
    let best = sFlip[0]; let bd = 1e9; for (const s of sFlip) { const d = Math.abs(s.z - w.z); if (d < bd) { bd = d; best = s; } }
    const cover = 0.42 + 0.5 * (best.flipT / tot);
    if (w.r < 0.12) w.ign = -1; else if (w.r < cover * 0.93 && bd < 9) w.ign = best.flipT + 0.35 + bd * 0.06 + w.r * 0.8; else w.ign = tLast + Math.abs(w.z - yours.z) * 0.07 + w.r * 0.9;
  });
  const NW = wins.length; const winGeo = new THREE.PlaneGeometry(0.46, 0.64); const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: true });
  const winM = new THREE.InstancedMesh(winGeo, winMat, NW); winM.frustumCulled = false; const winMirror = new THREE.InstancedMesh(winGeo, winMat, NW); winMirror.frustumCulled = false;
  wins.forEach((w, i) => { D.position.set(w.x, w.y, w.z); D.rotation.set(0, w.ry, 0); D.scale.set(1, 1, 1); D.updateMatrix(); winM.setMatrixAt(i, D.matrix); D.position.y = -w.y; D.scale.set(1, -1, 1); D.updateMatrix(); winMirror.setMatrixAt(i, D.matrix); winM.setColorAt(i, new THREE.Color()); winMirror.setColorAt(i, new THREE.Color()); });
  g.add(winM, winMirror);
  const stripM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: lc("#a99cff"), toneMapped: false, transparent: true, opacity: 0.55 }), strips.length);
  strips.forEach((s, i) => { D.position.set(s[0], s[1], s[2]); D.rotation.set(0, 0, 0); D.scale.set(1, 1, s[3]); D.updateMatrix(); stripM.setMatrixAt(i, D.matrix); }); g.add(stripM);
  // ---- sign objects ----
  const edge = new THREE.MeshStandardMaterial({ color: lc("#2a2748"), metalness: 0.8, roughness: 0.4 });
  const sg = signs.map((s) => {
    const grp = new THREE.Group(); grp.position.set(s.side * SX, s.y, s.z); g.add(grp);
    const dimF = s.kind === "block" ? 0 : 0;
    const paper = new THREE.MeshStandardMaterial({ map: makePaper(s.label, s.seed, dimF), roughness: 0.85, metalness: 0, emissive: lc("#ffe8c0"), emissiveIntensity: 0.12 });
    const wtex = makeWindow(s.label, s.seed, s.kind === "bakery");
    const win = new THREE.MeshStandardMaterial({ map: wtex, emissiveMap: wtex, emissive: 0xffffff, emissiveIntensity: 1.15, roughness: 0.4 });
    const card = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.95, 0.05), [edge, edge, edge, edge, paper, win]); grp.add(card);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(FX - SX + 0.2, 0.05, 0.05), edge); arm.position.set(s.side * (FX - SX) / 2 + s.side * 0.02, 0.62, 0); grp.add(arm);
    for (const hx of [-0.5, 0.5]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), edge); h.position.set(hx, 0.52, 0); grp.add(h); }
    const hl = halo(ACCENT, 2.3, 0); hl.position.set(0, 0, -0.1); grp.add(hl);
    const mh = halo(ACCENT, 2.0, 0); mh.position.set(s.side * SX, -s.y, s.z); g.add(mh);
    return { s, grp, card, hl, mh, paper };
  });
  // pair link
  const nf = signs.find((s) => s.kind === "netflix")!, bl = signs.find((s) => s.kind === "block")!;
  const link = chains(1, 24, 0.018, new THREE.MeshBasicMaterial({ color: lc("#d7d2ff"), toneMapped: false })); g.add(link.mesh);
  const pulse = halo("#ffffff", 0.6, 0.0); g.add(pulse);
  // ---- essay plate ----
  const plate = panel(ctx, 2.3, [900, 560], (c) => {
    c.fillStyle = "#f4ecd9"; c.beginPath(); c.roundRect(0, 0, 900, 560, 26); c.fill();
    c.fillStyle = "#231c16"; c.textAlign = "center"; c.font = `800 46px ${FONT_SERIF}`; c.fillText("THE ESSAY", 450, 84); c.fillRect(90, 104, 720, 4);
    c.font = `600 40px ${FONT_SERIF}`; c.fillText("Wall Street Journal", 450, 190); c.font = `500 34px ${FONT_SERIF}`; c.fillStyle = "#5a4a3a"; c.fillText("August 2011", 450, 246);
    c.fillStyle = "#c9bda4"; for (let i = 0; i < 5; i++) c.fillRect(110, 310 + i * 38, 680 - (i % 3) * 120, 14);
  }, { glow: ACCENT, radius: 26, animated: false });
  plate.group.position.set(0, 2.5, 3.5); g.add(plate.group);
  // ---- bakery shop + tractor ----
  const awnCv = document.createElement("canvas"); awnCv.width = 256; awnCv.height = 64; const ac = awnCv.getContext("2d")!; for (let i = 0; i < 8; i++) { ac.fillStyle = i % 2 ? "#f7f2e4" : "#e8644a"; ac.fillRect(i * 32, 0, 32, 64); }
  const awnT = new THREE.CanvasTexture(awnCv); awnT.colorSpace = THREE.SRGBColorSpace;
  const awn = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 2.8), new THREE.MeshStandardMaterial({ map: awnT, roughness: 0.8, emissive: lc("#ffffff"), emissiveMap: awnT, emissiveIntensity: 0.25 })); awn.position.set(-FX + 0.5, 1.75, -40.2); awn.rotation.z = -0.28; g.add(awn);
  const shopW = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.1), new THREE.MeshBasicMaterial({ color: lc("#ffcf8a"), toneMapped: false })); shopW.position.set(-FX + 0.03, 0.85, -40.2); shopW.rotation.y = Math.PI / 2; g.add(shopW);
  for (let i = 0; i < 4; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), new THREE.MeshStandardMaterial({ color: lc("#c98a3c"), roughness: 0.6 })); lf.scale.set(1.5, 0.8, 1); lf.position.set(-FX + 0.3, 0.55, -39.5 - i * 0.55); lf.rotation.y = Math.PI / 2; g.add(lf); }
  const tr = new THREE.Group(); tr.position.set(1.05, 0, -43.6); tr.rotation.y = 0.5; g.add(tr);
  const trMat = new THREE.MeshStandardMaterial({ color: lc("#d98b3a"), metalness: 0.45, roughness: 0.45, envMap: ctx.env, envMapIntensity: 0.8 });
  const tire = new THREE.MeshStandardMaterial({ color: lc("#14131a"), roughness: 0.9 });
  const tb = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.62), trMat); tb.position.set(0.1, 0.62, 0); tr.add(tb);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.34, 0.5), trMat); hood.position.set(0.55, 0.85, 0); tr.add(hood);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.56), new THREE.MeshStandardMaterial({ color: lc("#3a3f58"), metalness: 0.2, roughness: 0.2, transparent: true, opacity: 0.7 })); cab.position.set(-0.25, 1.05, 0); tr.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.66), trMat); roof.position.set(-0.25, 1.38, 0); tr.add(roof);
  for (const zz of [-0.4, 0.4]) { const w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 20), tire); w1.rotation.x = Math.PI / 2; w1.position.set(-0.4, 0.42, zz); tr.add(w1); const w2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 16), tire); w2.rotation.x = Math.PI / 2; w2.position.set(0.68, 0.25, zz * 0.85); tr.add(w2); }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), edge); pipe.position.set(0.75, 1.15, 0.12); tr.add(pipe);
  const scr = panel(ctx, 0.46, [512, 384], (c, t) => {
    c.fillStyle = "#15122f"; c.fillRect(0, 0, 512, 384); c.strokeStyle = "#c0bbff"; c.lineWidth = 6; c.strokeRect(6, 6, 500, 372);
    c.fillStyle = "#c0bbff"; c.font = `700 34px ${FONT_MONO}`; c.fillText("field map", 28, 64); c.strokeStyle = "#6d66c8"; c.lineWidth = 3;
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(28 + i * 90, 90); c.lineTo(28 + i * 90, 340); c.stroke(); } for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(28, 100 + i * 60); c.lineTo(488, 100 + i * 60); c.stroke(); }
    const px = 40 + ((t * 40) % 420); c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(px, 160 + Math.sin(t) * 30, 16, 0, 7); c.fill();
  }, { glow: ACCENT, radius: 6 }); scr.group.position.set(-0.03, 1.05, 0.0); scr.group.rotation.y = Math.PI / 2; scr.group.position.x = 0.05; tr.add(scr.group); scr.group.position.set(0.03, 1.02, 0); scr.group.rotation.y = Math.PI / 2;
  const scrLight = halo("#9d93ff", 1.6, 0); scrLight.position.set(0.3, 1.05, 0); tr.add(scrLight);
  // ---- rain ----
  const NR = 700; const rr2 = mulberry32(4); const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.3, 0.008), new THREE.MeshBasicMaterial({ color: lc("#c0bbff"), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), NR); rain.frustumCulled = false; g.add(rain);
  const rp = Array.from({ length: NR }, () => ({ x: (rr2() - 0.5) * 5, y: rr2() * 11, z: 16 - rr2() * 80, v: 9 + rr2() * 5 }));
  const col = new THREE.Color();
  const update = (abs: number) => {
    fogApply();
    // lamps
    lamps.forEach((l, i) => { const z0 = zc(abs) - 6 - i * 9; l.position.set(i % 2 ? 1.0 : -1.0, 3.0, z0); l.intensity = 28 * smooth(inv(S(2).s, S(2).s + 3, abs)); });
    // rain (relative to camera path)
    const cz = zc(abs);
    for (let i = 0; i < NR; i++) { const p = rp[i]; const y = ((p.y - abs * p.v) % 11 + 11) % 11; D.position.set(p.x, y, cz - 3 - ((16 - p.z) % 45)); D.rotation.set(0, 0, 0.05); D.scale.set(1, 1, 1); D.updateMatrix(); rain.setMatrixAt(i, D.matrix); }
    rain.instanceMatrix.needsUpdate = true;
    // windows
    for (let i = 0; i < NW; i++) {
      const w = wins[i]; let k = w.ign < 0 ? 0.5 : smooth(inv(w.ign, w.ign + 0.45, abs)); const burst = w.ign >= 0 ? Math.max(0, 1 - Math.abs(abs - w.ign - 0.2) * 2.2) : 0;
      const base = 0.07 + k * (0.7 + burst * 0.9); if (w.warm) col.setRGB(base * 1.9, base * 1.35, base * 0.75); else col.setRGB(base * 1.15, base * 1.05, base * 1.9);
      winM.setColorAt(i, col); col.multiplyScalar(0.28); winMirror.setColorAt(i, col);
    }
    if (winM.instanceColor) winM.instanceColor.needsUpdate = true; if (winMirror.instanceColor) winMirror.instanceColor.needsUpdate = true;
    // signs
    sg.forEach(({ s, grp, card, hl, mh, paper }) => {
      const u = inv(s.flipT, s.flipT + 0.62, abs); const fl = easeOutBack(u, 1.9);
      const idle = Math.sin(abs * 1.2 + s.seed) * 0.06 * (1 - u);
      card.rotation.y = Math.PI * fl + idle; const pop = Math.sin(Math.PI * Math.min(1, u)) * 0.16; let sc2 = 1 + pop;
      if (s.kind === "netflix") sc2 *= 1 + 0.28 * smooth(inv(s.flipT + 0.4, s.flipT + 2.2, abs));
      const lit = smooth(inv(s.flipT + 0.15, s.flipT + 0.6, abs)); let ha = lit * (0.22 + 0.06 * Math.sin(abs * 2 + s.seed));
      if (s.kind === "block") { const tb2 = f("blockbuster"); const fade = smooth(inv(tb2, tb2 + 1.0, abs)); const fk = abs > tb2 ? (Math.sin(abs * 31) > -0.3 ? 1 : 0.4) : 1; paper.emissiveIntensity = 0.12 * (1 - fade); paper.color.setScalar((1 - 0.85 * fade) * fk); ha = 0; }
      card.scale.setScalar(sc2); grp.position.y = s.y + (s.kind === "netflix" ? 0.1 * smooth(inv(s.flipT, s.flipT + 2, abs)) : 0);
      (hl.material as THREE.SpriteMaterial).opacity = ha * (s.kind === "yours" ? 1.8 : 1) * (1 + 0.9 * Math.max(0, 1 - Math.abs(abs - s.flipT - 0.3) * 2)); (mh.material as THREE.SpriteMaterial).opacity = ha * 0.5;
      hl.scale.setScalar(2.3 * (s.kind === "netflix" ? 1.3 : 1)); mh.position.y = -grp.position.y;
    });
    // link line between pair
    const lk = smooth(inv(f("blockbuster") - 0.4, f("blockbuster") + 0.5, abs)); const ya = nf.y + 0.1;
    link.setLine(0, (u2) => [lerp(nf.side * SX, bl.side * SX, u2), lerp(ya, bl.y, u2) + Math.sin(u2 * Math.PI) * 0.35, nf.z], lk); link.commit();
    const pu = ((abs - f("blockbuster")) * 0.7) % 1; pulse.position.set(lerp(bl.side * SX, nf.side * SX, pu), lerp(bl.y, ya, pu) + Math.sin(pu * Math.PI) * 0.35, nf.z); (pulse.material as THREE.SpriteMaterial).opacity = lk * 0.9;
    // plate
    const pt = inv(S(1).s - 0.1, S(1).s + 1.0, abs); const po = inv(S(1).e - 1.0, S(1).e, abs);
    plate.group.visible = pt > 0 && po < 1; plate.group.position.set(lerp(2.4, 0, easeOutCubic(pt)) - po * 3.2, 2.55 + Math.sin(abs * 1.2) * 0.04, zc(abs) - 8.5); plate.group.rotation.y = (1 - easeOutCubic(pt)) * -0.6 - po * 0.5; plate.paint(0); plate.setOpacity(1 - po * po);
    // tractor screen
    scr.paint(abs); scrLight.material.opacity = smooth(inv(f("computer") - 0.2, f("computer") + 0.5, abs)) * 0.7; scr.group.visible = true; scr.setOpacity(0.25 + 0.75 * smooth(inv(f("computer") - 0.2, f("computer") + 0.5, abs)));
  };
  return { g, update, zc, tLast, yours, sp };
}


/** S1: the wet avenue of paper signs; the essay plate slides past. */
function sOpen(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const z = w.zc; const d = T.start(2);
  return { group: w.g,
    cam: [{ t: 0, p: [0.2, 1.1, 14.5], l: [0, 2.0, 2], fov: P ? 44 : 34, v: 0.4 }, { t: d * 0.5, p: [0.0, 1.9, z(d * 0.5) + 1], l: [0, 2.1, z(d * 0.5) - 12], fov: P ? 44 : 34, v: 0.8 }, { t: d, p: [-0.1, 2.0, z(d)], l: [0, 2.2, z(d) - 12], fov: P ? 44 : 34, v: 0.8 }],
    update: (_t: number, abs: number) => w.update(abs) };
}
/** S2: forward dolly; signs flip as the claim lands. */
function sDolly(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const z = w.zc; const s0 = T.start(2); const L = T.start(4) - s0; const A = (t: number) => z(s0 + t);
  return { group: w.g,
    cam: [{ t: 0, p: [-0.1, 2.0, A(0)], l: [0, 2.2, A(0) - 12], fov: P ? 44 : 34, v: 0.8 }, { t: L * 0.5, p: [0.25, 1.9, A(L * 0.5)], l: [0.1, 2.3, A(L * 0.5) - 11], fov: P ? 44 : 34, v: 1 }, { t: L, p: [-0.1, 2.0, A(L)], l: [0, 2.4, A(L) - 12], fov: P ? 44 : 34, v: 0.8 }],
    update: (_t: number, abs: number) => w.update(abs) };
}
/** S3: Netflix vs Blockbuster, then a crane up over banking / cars / farming / healthcare. */
function sPair(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const z = w.zc; const s0 = T.start(4); const L = T.start(6) - s0; const A = (t: number) => z(s0 + t); const zp = w.sp[3].z;
  return { group: w.g,
    cam: [{ t: 0, p: [0.0, 1.5, A(0) + 0.5], l: [0, 2.4, zp], fov: P ? 40 : 32, v: 0.4 }, { t: 1.5, p: [0.0, 1.9, A(1.5)], l: [0, 2.5, A(1.5) - 10], fov: P ? 42 : 34, v: 0.9 }, { t: L, p: [0.2, 3.6, A(L) + 1.0], l: [0, 1.9, A(L) - 12], fov: P ? 46 : 36, v: 0.4 }],
    update: (_t: number, abs: number) => w.update(abs) };
}
/** S4: steady dolly as the street fills with light. */
function sSteady(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const z = w.zc; const s0 = T.start(6); const L = T.start(8) - s0; const A = (t: number) => z(s0 + t);
  return { group: w.g,
    cam: [{ t: 0, p: [0.5, 3.4, A(0) + 1.0], l: [0, 1.9, A(0) - 12], fov: P ? 46 : 36, v: 0.4 }, { t: L * 0.5, p: [-0.3, 2.2, A(L * 0.5)], l: [0.1, 2.4, A(L * 0.5) - 12], fov: P ? 44 : 34, v: 1 }, { t: L, p: [0.0, 1.9, A(L)], l: [-0.3, 2.2, A(L) - 8], fov: P ? 44 : 34, v: 0.5 }],
    update: (_t: number, abs: number) => w.update(abs) };
}
/** S5: bakery ordering app, then the tractor's computer. */
function sSmall(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const z = w.zc; const s0 = T.start(8); const L = T.start(9) - s0;
  const tm = T.find("tractor").s - s0;
  return { group: w.g,
    cam: [{ t: 0, p: [0.3, 1.8, z(s0)], l: [-1.4, 2.0, -40], fov: P ? 40 : 32, v: 0.5 }, { t: Math.max(1.5, tm - 0.4), p: [0.0, 1.8, -34.6], l: [-1.5, 1.8, -39.6], fov: P ? 38 : 30, v: 0.4 }, { t: tm + 0.5, p: [-0.4, 1.3, -37.8], l: [0.9, 0.9, -43.3], fov: P ? 38 : 30, v: 0.5 }, { t: L, p: [-0.2, 1.3, -38.6], l: [0.85, 0.95, -43.3], fov: P ? 38 : 30, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs) };
}
/** S6: the last paper sign flips, the street lights up, crane and pull back. */
function sFinale(ctx: ShotCtx): ShotInstance {
  const w = buildAvenue(ctx); const P = ctx.fmt.portrait; const T = ctx.T; const s0 = T.start(9); const L = T.total - s0;
  return { group: w.g,
    cam: [{ t: 0, p: [-0.4, 3.0, -32.5], l: [0.3, 2.3, -50], fov: P ? 44 : 34, v: 0.5 }, { t: 2.2, p: [-0.1, 4.6, -30.5], l: [0.2, 2.0, -52], fov: P ? 46 : 36, v: 0.7 }, { t: L, p: [0.2, 9.0, -21], l: [0, 1.5, -55], fov: P ? 48 : 38, v: 0 }],
    update: (_t: number, abs: number) => w.update(abs) };
}

export const film: FilmDef = {
  id: "s012", date: "2027-01-12", slug: "Software-Is-Eating-The-World", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  grade: { bloom: 0.6, vignette: 0.45, exposure: 1.05 },
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "avenue", start: 0, end: T.start(2), build: sOpen },
    { id: "flips", start: T.start(2), end: T.start(4), trans: "pulse", build: sDolly },
    { id: "pair", start: T.start(4), end: T.start(6), trans: "whip", build: sPair },
    { id: "steady", start: T.start(6), end: T.start(8), trans: "dip", build: sSteady },
    { id: "small", start: T.start(8), end: T.start(9), trans: "whip", build: sSmall },
    { id: "finale", start: T.start(9), end: T.total, trans: "flash", build: sFinale },
  ],
  overlay: ({ t, T, fmt }) => {
    const w = (text: string, n: string, extra: Partial<{ sub: string; color: string; size: number }> = {}, nth = 0, pe = 0.12) => { const p = phrase(T, n, nth, 0, pe); return { text, s: p.s, e: p.e, ...extra }; };
    const items = [
      w("Software", "software"), w("Eating the world", "eating the world", { size: 112 }),
      w("Andreessen", "andreessen", { size: 124 }), w("2011", "2011"),
      w("Industry after industry", "industry after industry", { size: 92 }),
      w("Beat the giants", "beaten", { size: 120 }),
      w("Netflix", "netflix"), w("Blockbuster", "blockbuster", { size: 118, color: "#c9c4e6" }),
      w("Banking", "banking"), w("Cars", "cars"), w("Farming", "farming"), w("Healthcare", "healthcare", { size: 130 }),
      w("Right direction", "direction", { size: 118 }),
      w("Every company", "nearly every company", { size: 108 }), w("Tech or not", "or not", { size: 130 }),
      w("Bakery", "bakery"), w("Tractor", "tractor"),
      w("The ground", "ground", { size: 130 }),
    ];
    return keywords(t, items, fmt, ACCENT);
  },
};
