import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS, SCHOOL } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { easeInOutCubic, easeOutBack, easeOutCubic, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { Kin, backdrop, glowPool, labelMesh, rrect } from "../kit/props/film-d-common";
import { N, bitsFor, cellDist, flipMask, frameOutline, makeBoard } from "../kit/props/film-d-hash";
import script from "../scripts/s022.json";

const ACCENT = SCHOOL.ai; // lavender
const MINT = SCHOOL.education;
const sc = script as unknown as Script;
const timing = getTiming(sc);
const A = bitsFor(5); const MASK = flipMask(9); const B = A.map((b, i) => (MASK[i] ? 1 - b : b));
type Board = ReturnType<typeof makeBoard>;

/** Void with a faint glossy plane, lights, glow pool. */
function stage(ctx: ShotCtx, floorY = -2.4) {
  const g = new THREE.Group(); g.add(backdrop([[0, "#050409"], [0.5, "#0d0a18"], [1, "#050409"]]));
  g.add(new THREE.AmbientLight("#b9a9ff", 0.45));
  const key = new THREE.DirectionalLight("#ffffff", 1.1); key.position.set(3, 8, 5); g.add(key);
  const rim = new THREE.PointLight(ACCENT, 60, 40, 1.6); rim.position.set(-5, 3, -3); g.add(rim);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: "#0b0914", metalness: 0.95, roughness: 0.18, envMap: ctx.env, envMapIntensity: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.y = floorY; g.add(fl);
  const pool = glowPool(ACCENT, 11, 0.28); pool.position.y = floorY + 0.01; g.add(pool);
  const m = motes(120, [14, 9, 14], ACCENT, 4, 0.05); m.points.position.y = 0.5; g.add(m.points);
  return { g, m };
}

type Cfg = { bits: number[]; wave?: number; pop?: number; lit?: number; centerGlow?: number; start?: number };
/** Pure-function board driver. */
function drive(b: Board, abs: number, cfg: Cfg) {
  for (let idx = 0; idx < N * N; idx++) {
    const d = cellDist(idx); const jit = ((idx * 37) % 11) / 11;
    let bit = cfg.bits[idx]; let hop = 0.02 * Math.sin(abs * 1.3 + idx * 0.7); let halo = (cfg.lit ?? 0) * 0.28;
    if (cfg.wave !== undefined) {
      const tf = cfg.wave + d * 0.2 + jit * 0.12;
      const p = smooth(inv(tf, tf + 0.5, abs));
      if (MASK[idx]) { bit = A[idx] + (1 - 2 * A[idx]) * p; hop += Math.sin(Math.PI * p) * 0.35; } else { bit = A[idx]; hop += Math.sin(Math.PI * inv(tf, tf + 0.45, abs)) * 0.1; }
      halo += 0.95 * Math.exp(-Math.pow((abs - tf - 0.2) / 0.32, 2));
    }
    if (cfg.centerGlow !== undefined && idx === 3 * N + 4) halo += cfg.centerGlow * (0.75 + 0.2 * Math.sin(abs * 4));
    let sc = 1;
    if (cfg.pop !== undefined) sc = easeOutBack(inv(cfg.pop + d * 0.07, cfg.pop + d * 0.07 + 0.55, abs), 1.6);
    if (cfg.start !== undefined) { bit = bit; }
    b.pose(idx, bit, hop, halo, sc);
  }
}

const tile = (text: string, w: number, px: [number, number], hi?: number, color = "#f7f2e4") => {
  const l = labelMesh(w, px[0], px[1], (c) => {
    c.fillStyle = "rgba(20,16,36,.85)"; rrect(c, 6, 6, px[0] - 12, px[1] - 12, 34); c.fill(); c.lineWidth = 6; c.strokeStyle = ACCENT; rrect(c, 6, px[0] > 0 ? 6 : 6, px[0] - 12, px[1] - 12, 34); c.stroke();
    c.font = `700 ${Math.round(px[1] * 0.46)}px ${FONT_MONO}`; c.textBaseline = "middle"; const tw = c.measureText(text).width; let x = (px[0] - tw) / 2;
    [...text].forEach((ch, i) => { c.fillStyle = hi === i ? "#ffd166" : color; c.fillText(ch, x, px[1] / 2 + 4); x += c.measureText(ch).width; });
  }); l.repaint(0); return l;
};

/** Shot 1: void, one glowing cube, board assembles. */
function openShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const b = makeBoard(ctx.env, ACCENT); b.group.scale.setScalar(0.88); st.g.add(b.group);
  const S1 = T.sentence(1); const fp = T.find("fingerprint");
  const fr = frameOutline(ACCENT); fr.position.y = -0.4; st.g.add(fr);
  const halo = glowSprite(ACCENT, 3.5, 0.6); st.g.add(halo);
  return {
    group: st.g,
    cam: [{ t: 0, p: [3.2, 6.0, 12], l: [0, -1.4, 0], fov: 32, v: 0.5 }, { t: 4, p: [-1.8, 6.6, 11], l: [0, -1.5, 0], fov: 32 }, { t: 8.5, p: [-4.2, 7.0, 9.5], l: [0, -1.5, 0], fov: 32, v: 0.2 }],
    update: (_t, abs) => {
      drive(b, abs, { bits: A, pop: S1.s - 0.9, centerGlow: 1 - inv(S1.s - 0.2, S1.s + 1.4, abs) * 0.5 });
      fr.material.opacity = 0.85 * smooth(inv(fp.s - 0.2, fp.s + 0.8, abs)); halo.position.set(0.29 * 0.88, 0.3, 0.29 * 0.88 * 0.55); halo.material.opacity = 0.5 * (1 - 0.6 * inv(S1.s, S1.s + 1.5, abs));
      st.m.update(abs);
    },
  };
}

/** Shot 2: 256 label, a book and a single letter both fill the same-sized fingerprint. */
function sizeShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const b = makeBoard(ctx.env, ACCENT); b.group.scale.setScalar(0.88); st.g.add(b.group);
  const S2 = T.sentence(2); const wb = T.find("whole book"); const sl = T.find("single letter");
  const fr = frameOutline(ACCENT); fr.position.y = -0.4; st.g.add(fr);
  const num = labelMesh(2.6, 640, 300, (c) => { c.font = `900 250px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = ACCENT; c.shadowBlur = 40; c.fillStyle = "#f7f2e4"; c.fillText("256", 320, 150); }); num.repaint(0); num.mesh.position.set(0, 1.0, -2.4); num.mesh.rotation.x = -0.45; st.g.add(num.mesh);
  const bookMat = new THREE.MeshStandardMaterial({ color: "#3b3170", metalness: 0.4, roughness: 0.35, envMap: ctx.env });
  const book = new THREE.Group(); book.add(new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.22, 1.6, 3, 0.04), bookMat));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.5), new THREE.MeshStandardMaterial({ color: "#efe9ff", roughness: 0.8 })); pages.position.set(0.04, 0, 0); book.add(pages);
  const cover = labelMesh(1.0, 400, 540, (c) => { c.fillStyle = "#3b3170"; c.fillRect(0, 0, 400, 540); c.fillStyle = "#c0bbff"; for (let i = 0; i < 9; i++) c.fillRect(60, 70 + i * 46, i % 3 === 2 ? 160 : 280, 14); }); cover.repaint(0); cover.mesh.rotation.x = -Math.PI / 2; cover.mesh.position.y = 0.116; book.add(cover.mesh); st.g.add(book);
  const letter = tile("a", 0.7, [200, 200]); letter.mesh.rotation.x = -0.9; st.g.add(letter.mesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.2; st.g.add(ring);
  const fly = (abs: number, t0: number, from: THREE.Vector3, obj: THREE.Object3D, s0: number) => {
    const u = inv(t0, t0 + 1.2, abs); const e = easeInOutCubic(u); const to = new THREE.Vector3(0, 0.6, 0);
    obj.position.lerpVectors(from, to, e); obj.position.y += Math.sin(Math.PI * e) * 1.4; obj.scale.setScalar(s0 * (1 - 0.85 * e)); obj.visible = u > 0 && u < 1;
  };
  return {
    group: st.g,
    cam: [{ t: 0, p: [-4.2, 7.0, 9.5], l: [0, -1.3, 0], fov: 32, v: 0.3 }, { t: 4.5, p: [0.6, 6.4, 11.5], l: [0, -1.1, 0], fov: 32 }, { t: 8.5, p: [3.8, 6.6, 10.5], l: [0, -1.2, 0], fov: 32, v: 0.2 }],
    update: (_t, abs) => {
      drive(b, abs, { bits: A, lit: 0.3 + 0.3 * Math.exp(-Math.pow((abs - wb.s - 1.2) / 0.5, 2)) + 0.3 * Math.exp(-Math.pow((abs - sl.s - 1.2) / 0.5, 2)) });
      num.setOpacity(smooth(inv(S2.s + 1.8, S2.s + 2.6, abs)) * 0.95); num.mesh.position.y = 1.0 + 0.06 * Math.sin(abs * 1.1);
      fly(abs, wb.s, new THREE.Vector3(-3.4, 2.4, 1.5), book, 1.1); fly(abs, sl.s, new THREE.Vector3(3.2, 2.2, 1.2), letter.mesh, 1);
      const pulse = (t0: number) => inv(t0 + 1.0, t0 + 2.2, abs);
      const pu = Math.max(0, Math.min(1, pulse(wb.s))) , pu2 = Math.max(0, Math.min(1, pulse(sl.s)));
      const r1 = pu > 0 && pu < 1 ? pu : pu2 > 0 && pu2 < 1 ? pu2 : -1; ring.visible = r1 > 0; ring.scale.setScalar(0.5 + 3.4 * Math.max(0, r1)); (ring.material as THREE.MeshBasicMaterial).opacity = r1 > 0 ? 0.7 * (1 - r1) : 0;
      fr.material.opacity = 0.7 + 0.3 * Math.sin(abs * 3) * (r1 > 0 ? 1 : 0); st.m.update(abs);
    },
  };
}

/** Shot 3: change one letter, avalanche wave, camera goes top-down. */
function avalancheShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const b = makeBoard(ctx.env, ACCENT); b.group.scale.setScalar(0.88); st.g.add(b.group);
  const S4 = T.sentence(4), S5 = T.sentence(5); const ol = T.find("one letter", 1); const tw = ol.e + 0.1;
  const t1 = tile("hello", 1.9, [420, 150], undefined), t2 = tile("hallo", 1.9, [420, 150], 1); t1.mesh.position.set(0, 0.2, -2.9); t2.mesh.position.copy(t1.mesh.position); t1.mesh.rotation.x = t2.mesh.rotation.x = -0.9; st.g.add(t1.mesh, t2.mesh);
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 64), new THREE.MeshBasicMaterial({ color: "#f7f2e4", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); wave.rotation.x = -Math.PI / 2; wave.position.set(-0.5 * 0.58 * 0.88, 0.1, 0.5 * 0.58 * 0.88 * 0); st.g.add(wave);
  const fr = frameOutline(ACCENT); fr.position.y = -0.4; st.g.add(fr);
  const base = S4.s - 0.12;
  return {
    group: st.g,
    cam: [{ t: 0, p: [3.8, 6.0, 11.5], l: [0, -1.2, 0], fov: 32, v: 0.4 }, { t: S4.e - base + 0.5, p: [-2.2, 7.0, 9.8], l: [0, -0.8, 0], fov: 32 }, { t: S5.s - base + 1.5, p: [0.0, 16, 5.0], l: [0, -0.5, 1.2], fov: 32, v: 0.3 }, { t: S5.e - base + 1.5, p: [0.0, 17, 4.4], l: [0, -0.5, 1.1], fov: 32, v: 0.1 }],
    update: (_t, abs) => {
      drive(b, abs, { bits: A, wave: tw, centerGlow: abs < tw + 0.5 ? 1 : 0 });
      const sw = smooth(inv(tw - 0.4, tw, abs)); t1.setOpacity(1 - sw); t2.setOpacity(sw);
      const u = inv(tw, tw + 1.9, abs); wave.scale.setScalar(0.3 + 4.4 * easeOutCubic(u)); (wave.material as THREE.MeshBasicMaterial).opacity = u > 0 && u < 1 ? 0.8 * (1 - u) : 0;
      st.m.update(abs);
    },
  };
}

/** Shot 4: two near-identical inputs, two unrelated fingerprints. */
function twoShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const S6 = T.sentence(6);
  const bA = makeBoard(ctx.env, ACCENT), bB = makeBoard(ctx.env, "#f398aa"); [bA, bB].forEach((b) => b.group.scale.setScalar(0.46));
  bA.group.position.set(0, 0, 1.4); bB.group.position.set(0, 0, -2.0); st.g.add(bA.group, bB.group);
  const tA = tile("hello", 1.5, [420, 150]), tB = tile("hallo", 1.5, [420, 150], 1); tA.mesh.position.set(0, 0.4, 3.2); tB.mesh.position.set(0, 0.4, -0.3); tA.mesh.rotation.x = tB.mesh.rotation.x = -0.9; st.g.add(tA.mesh, tB.mesh);
  const fa = frameOutline(ACCENT, 4.6 * 0.46 + 0.3); fa.position.set(0, -0.2, 1.4); const fb = frameOutline("#f398aa", 4.6 * 0.46 + 0.3); fb.position.set(0, -0.2, -2.0); st.g.add(fa, fb);
  return {
    group: st.g,
    cam: [{ t: 0, p: [3.2, 6.8, 10], l: [0, -1.0, 1.2], fov: 32, v: 0.4 }, { t: 3.7, p: [-2.4, 7.4, 9.6], l: [0, -1.0, 1.2], fov: 32, v: 0.2 }],
    update: (_t, abs) => { const k = smooth(inv(S6.s - 0.1, S6.s + 0.8, abs)); drive(bA, abs, { bits: A, pop: S6.s - 0.4 }); drive(bB, abs, { bits: B, pop: S6.s + 0.3 }); tA.setOpacity(k); tB.setOpacity(k); fa.material.opacity = fb.material.opacity = 0.8 * k; st.m.update(abs); },
  };
}

/** Shot 5: one-way arrow, crossed-out reverse. */
function oneWayShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const S7 = T.sentence(7); const nt = T.find("not encryption");
  const b = makeBoard(ctx.env, ACCENT); b.group.scale.setScalar(0.52); b.group.position.set(0, 0, 1.6); st.g.add(b.group);
  const tl = tile("hello", 1.7, [420, 150]); tl.mesh.position.set(0, 0.5, -2.7); tl.mesh.rotation.x = -0.9; st.g.add(tl.mesh);
  const arrMat = new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false });
  const fwd = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 16), arrMat); sh.rotation.x = Math.PI / 2; sh.position.z = 0; fwd.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 20), arrMat); hd.rotation.x = Math.PI / 2; hd.position.z = 0.95; fwd.add(hd); fwd.position.set(0.5, 0.4, -0.9); st.g.add(fwd);
  const bmat = new THREE.MeshBasicMaterial({ color: "#8a8795", toneMapped: false, transparent: true });
  const rev = new THREE.Group(); for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 12), bmat); d.rotation.x = Math.PI / 2; d.position.z = -0.1 - i * 0.42; rev.add(d); } const rh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.34, 20), bmat); rh.rotation.x = -Math.PI / 2; rh.position.z = -1.95; rev.add(rh); rev.position.set(-0.5, 0.4, 0.5); st.g.add(rev);
  const xm = new THREE.MeshBasicMaterial({ color: "#ff5a6a", toneMapped: false, transparent: true }); const X = new THREE.Group();
  for (const s of [-1, 1]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 1.1), xm); bar.rotation.y = s * Math.PI / 4; X.add(bar); } X.position.set(-0.5, 0.55, -0.7); st.g.add(X);
  const xl = tile("no way back", 1.9, [480, 130], undefined, "#ffb4bc"); xl.mesh.position.set(-0.5, 0.2, -1.0); xl.mesh.visible = false;
  return {
    group: st.g,
    cam: [{ t: 0, p: [3.4, 6.2, 9.4], l: [0, -0.9, 1.2], fov: 32, v: 0.4 }, { t: 5, p: [-2.2, 6.6, 9.0], l: [0, -0.9, 1.2], fov: 32, v: 0.2 }],
    update: (_t, abs) => {
      drive(b, abs, { bits: A, lit: 0.2 }); const a = smooth(inv(S7.s - 0.1, S7.s + 0.9, abs)); const r = smooth(inv(nt.s - 0.1, nt.s + 0.8, abs));
      tl.setOpacity(a); fwd.scale.setScalar(Math.max(0.001, a)); rev.visible = r > 0.01; bmat.opacity = r * 0.9; X.visible = r > 0.01; X.scale.setScalar(Math.max(0.001, easeOutBack(r, 2))); xm.opacity = r; st.m.update(abs);
    },
  };
}

/** Shot 6: a copy is compared with the original, they match, steady lavender hold. */
function matchShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const st = stage(ctx); const S8 = T.sentence(8), S9 = T.sentence(9);
  const bo = makeBoard(ctx.env, ACCENT), bc = makeBoard(ctx.env, ACCENT); [bo, bc].forEach((b) => b.group.scale.setScalar(0.5));
  bo.group.position.set(0, 0, -2.0); bc.group.position.set(0, 0, 1.6); st.g.add(bo.group, bc.group);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.12), new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); scan.rotation.x = -Math.PI / 2; st.g.add(scan);
  const tick = labelMesh(0.9, 256, 256, (c, p) => {
    c.fillStyle = "rgba(127,209,185,.2)"; c.beginPath(); c.arc(128, 128, 110, 0, Math.PI * 2); c.fill(); c.lineWidth = 12; c.strokeStyle = MINT; c.beginPath(); c.arc(128, 128, 110, 0, Math.PI * 2); c.stroke();
    c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 22; const L1 = 52, L2 = 105, d = p * (L1 + L2); c.beginPath(); c.moveTo(76, 134);
    if (d <= L1) c.lineTo(76 + d * 0.707, 134 + d * 0.707); else { c.lineTo(113, 171); const u = d - L1; c.lineTo(113 + u * 0.7, 171 - u * 0.7); } c.stroke();
  }, true); tick.mesh.position.set(0, 1.3, 0); tick.mesh.rotation.x = -0.6; st.g.add(tick.mesh);
  const bz = S8.s;
  return {
    group: st.g,
    cam: [{ t: 0, p: [0.0, 8.5, 9.5], l: [0, -1.0, 1.2], fov: 32, v: 0.3 }, { t: 9, p: [0.0, 9.2, 10.5], l: [0, -0.9, 1.2], fov: 32, v: 0 }],
    update: (_t, abs) => {
      const slide = easeInOutCubic(inv(bz + 0.2, bz + 1.6, abs)); bc.group.position.set(0, 0.8 * Math.sin(Math.PI * slide), 1.6);
      const z = 2.2 + (-2.2 - 2.2) * 0; const lit = smooth(inv(S9.s, S9.s + 1.0, abs));
      drive(bo, abs, { bits: A, lit: 0.1 + 0.3 * lit }); drive(bc, abs, { bits: A, lit: 0.1 + 0.3 * lit });
      const su = inv(bz + 1.8, bz + 3.2, abs); scan.visible = su > 0 && su < 1; scan.position.set(0, 0.45, 1.6 - 3.6 * su); (scan.material as THREE.MeshBasicMaterial).opacity = 0.8;
      const tk = inv(S9.s - 0.2, S9.s + 1.0, abs); tick.repaint(tk); tick.setOpacity(inv(0, 0.1, tk)); tick.mesh.position.y = 1.3 + 0.05 * Math.sin(abs * 1.4); void z; st.m.update(abs);
    },
  };
}

export const film: FilmDef = {
  id: "s022", date: "2027-01-22", slug: "One-Letter-Changes-Everything", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "open", start: 0, end: T.start(2), build: openShot },
    { id: "size", start: T.start(2), end: T.start(4), trans: "dip", build: sizeShot },
    { id: "avalanche", start: T.start(4), end: T.start(6), trans: "pulse", build: avalancheShot },
    { id: "two", start: T.start(6), end: T.start(7), trans: "whip", build: twoShot },
    { id: "oneway", start: T.start(7), end: T.start(8), trans: "dip", build: oneWayShot },
    { id: "match", start: T.start(8), end: T.total, trans: "dip", build: matchShot },
  ],
  overlay: ({ t, T, fmt }) => {
    const top = fmt.portrait ? 170 : 90; const sz = fmt.portrait ? 128 : 96; const s = (i: number) => T.sentence(i);
    const fp = T.find("fingerprint"), same = T.find("same size"), ol = T.find("one letter", 1), ava = T.find("avalanche"), unr = T.find("unrelated"), enc = T.find("not encryption"), chk = T.find("checking"), mt = T.find("matches");
    const w = Math.round(50 * smooth(inv(ol.e + 0.1, ol.e + 3.4, t)));
    return (
      <>
        <Kin t={t} a={s(0).s + 0.2} b={s(0).e + 0.9} text="One letter." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={fp.s - 0.1} b={s(1).e + 0.2} text="Fingerprint." top={top} size={sz * 0.92} accent={ACCENT} />
        <Kin t={t} a={s(2).s + 1.2} b={s(2).e + 0.2} text="256 bits." top={top} size={sz} accent={ACCENT} sub="64 cubes stand in for 256 bits" />
        <Kin t={t} a={same.s - 0.1} b={s(3).e + 0.2} text="Same size." top={top} size={sz} accent={ACCENT} />
        {t >= ol.e && t < s(4).e + 0.1 ? <Kin t={t} a={ol.e + 0.4} b={s(4).e + 0.1} text={`About ${w}% flip.`} top={top} size={sz * 0.84} accent={ACCENT} bar={false} /> : null}
        <Kin t={t} a={ava.s - 0.1} b={s(5).e + 0.3} text="Avalanche." top={top} size={sz * 0.92} accent={ACCENT} />
        <Kin t={t} a={unr.s - 0.2} b={s(6).e + 0.2} text="Unrelated." top={top} size={sz} accent="#f398aa" />
        <Kin t={t} a={enc.s - 0.1} b={s(7).e + 0.2} text="Not encryption." top={top} size={sz * 0.78} accent={ACCENT} />
        <Kin t={t} a={chk.s - 0.1} b={s(8).e + 0.2} text="Checking." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={mt.s - 0.1} b={s(9).e + 0.1} text="Same data." top={top} size={sz} accent={MINT} />
      </>
    );
  },
};
