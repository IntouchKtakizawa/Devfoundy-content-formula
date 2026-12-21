import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { backdrop, canvasTex, kin, label, orb } from "../kit/props/film-b-common";
import { CHAIN, COLS, FLOOR_Y, N, PX, PY, TARGET, WallTimes, accentRGB, slabBrightness, slabX, slabY, wallTimes } from "../kit/props/film-b-wall";
import script from "../scripts/s007.json";

const GREEN = "#c7db7b";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const [GR, GG, GB] = accentRGB(GREEN);
const CEN: [number, number, number] = [0, 0, 0];

/** the wall of glass slabs (1 slab = 1,024 names, 1,024 slabs = 1,048,576) + hall */
function buildWall(ctx: ShotCtx, W: WallTimes, T: Timeline) {
  const g = new THREE.Group();
  g.add(backdrop([[0, "#03080a"], [0.5, "#06100e"], [1, "#020504"]]));
  g.add(new THREE.AmbientLight(0x9fb8aa, 0.3));
  const key = new THREE.DirectionalLight(0xdfffe8, 1.6); key.position.set(3, 8, 12); g.add(key);
  const rim = new THREE.PointLight(new THREE.Color(GREEN), 45, 50, 1.4); rim.position.set(-9, 4, 4); g.add(rim);
  const fill = new THREE.PointLight(0x8e92ff, 26, 50, 1.4); fill.position.set(9, -2, 8); g.add(fill);
  const base = new THREE.InstancedMesh(new THREE.BoxGeometry(PX * 0.9, PY * 0.88, 0.1), new THREE.MeshPhysicalMaterial({ color: "#12241d", roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.72, clearcoat: 1, clearcoatRoughness: 0.3, envMap: ctx.env, envMapIntensity: 0.7 }), N);
  const litGeo = new THREE.BoxGeometry(PX * 0.66, PY * 0.62, 0.02);
  const lit = new THREE.InstancedMesh(litGeo, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N);
  const mir = new THREE.InstancedMesh(litGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.5, 0.5), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) { m4.setPosition(slabX(i), slabY(i), 0); base.setMatrixAt(i, m4); m4.setPosition(slabX(i), slabY(i), 0.07); lit.setMatrixAt(i, m4); mir.setMatrixAt(i, m4); }
  const col = new THREE.Color(); lit.setColorAt(0, col); mir.instanceColor = lit.instanceColor;
  mir.scale.y = -1; mir.position.y = 2 * FLOOR_Y; mir.renderOrder = 5; lit.renderOrder = 3;
  g.add(base, lit, mir);
  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 140), new THREE.MeshStandardMaterial({ color: "#050b09", roughness: 0.18, metalness: 0.9, envMap: ctx.env, envMapIntensity: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR_Y, 20); g.add(floor);
  // receding pillars + floor guide lines (the hall)
  const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 22, 0.7), new THREE.MeshStandardMaterial({ color: "#0b1713", roughness: 0.3, metalness: 0.8, envMap: ctx.env, envMapIntensity: 0.9 }), 28);
  const rimL = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 22, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(GR * 0.7, GG * 0.7, GB * 0.7), toneMapped: false }), 28);
  for (let j = 0; j < 14; j++) for (let s = 0; s < 2; s++) { const x = (s ? 1 : -1) * 12, z = 8 - j * 7; m4.setPosition(x, 4, z); pil.setMatrixAt(j * 2 + s, m4); m4.setPosition(x + (s ? -0.37 : 0.37), 4, z + 0.37); rimL.setMatrixAt(j * 2 + s, m4); }
  g.add(pil, rimL);
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.02, 90), new THREE.MeshBasicMaterial({ color: new THREE.Color(GR * 0.35, GG * 0.35, GB * 0.35), toneMapped: false }), 9);
  for (let j = 0; j < 9; j++) { m4.setPosition((j - 4) * 3, FLOOR_Y + 0.02, -30 + 40); lines.setMatrixAt(j, m4); }
  g.add(lines);
  // sorted row markers on the left margin
  const marks = [["A", 0], ["D", 4], ["H", 9], ["L", 13], ["P", 18], ["S", 22], ["W", 27], ["Z", 31]] as [string, number][];
  marks.forEach(([ch, r]) => { const l = label(ch, 0.34, { color: GREEN, font: FONT_MONO, weight: 700, glow: GREEN }); l.position.set(-5.35, (15.5 - r) * PY, 0.12); g.add(l); });
  // the name we are after
  const tag = label("Rosa", 0.5, { color: "#0a120e", bg: GREEN, font: FONT_SANS, weight: 800, radius: 40 }); tag.position.set(slabX(TARGET) + 1.1, slabY(TARGET) + 0.75, 0.25); g.add(tag);
  const tg = glowSprite(GREEN, 2.6, 0.6); tg.position.set(slabX(TARGET), slabY(TARGET), 0.3); g.add(tg);
  // seam beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(GR * 1.6, GG * 1.6, GB * 1.6), toneMapped: false, transparent: true })); beam.position.z = 0.16; g.add(beam);
  const earl = label("EARLIER", 0.5, { color: GREEN, weight: 800, glow: GREEN }), later = label("LATER", 0.5, { color: GREEN, weight: 800, glow: GREEN }); g.add(earl, later);
  const scanBox = new THREE.Mesh(new THREE.BoxGeometry(PX * 1.15, PY * 1.1, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 1.7), toneMapped: false, transparent: true })); scanBox.position.z = 0.18; g.add(scanBox);
  const m = motes(220, [26, 16, 30], GREEN, 7, 0.07); m.points.position.set(0, 0, 8); g.add(m.points);

  const update = (abs: number) => {
    const scanOn = abs >= W.scan0 && abs < W.scan1 + 0.3; const si = Math.floor(Math.max(0, abs - W.scan0) * 34);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      let b = slabBrightness(i, abs, W);
      if (scanOn && i <= si) b += Math.max(0.12, 1.1 - (si - i) / 12);
      c.setRGB(GR * b, GG * b, GB * b); lit.setColorAt(i, c);
    }
    lit.instanceColor!.needsUpdate = true;
    // scan cursor
    scanBox.visible = scanOn && si < N; if (scanBox.visible) { scanBox.position.x = slabX(si); scanBox.position.y = slabY(si); }
    // beam for the step being played (seam of the previous interval)
    let k = 0; for (let q = 1; q <= 20; q++) { if (abs >= W.step(q) - 0.55) k = q; }
    const ph = k > 10 ? 1 : 0; const kk = k - ph * 10; const prevEnd = k >= 1 ? W.step(k) + 0.35 : 0;
    const vis = k >= 1 && abs < prevEnd && !(abs >= W.dive - 0.05 && abs < W.step(11) - 0.55);
    beam.visible = vis; earl.visible = later.visible = false;
    if (vis) {
      const mid = CHAIN.mids[kk]; const len = CHAIN.lens[kk]; const a = inv(W.step(k) - 0.55, W.step(k) - 0.3, abs) * (1 - inv(W.step(k) + 0.1, prevEnd, abs));
      (beam.material as THREE.MeshBasicMaterial).opacity = a;
      if (len >= COLS) { const r = mid / COLS; const y = (16 - r) * PY; beam.scale.set(COLS * PX + 0.9, 0.05, 1); beam.position.set(0, y, 0.16); if (k === 1) { earl.visible = later.visible = abs < W.step(1) + 0.1; earl.position.set(3.7, y + 0.4, 0.2); later.position.set(3.7, y - 0.4, 0.2); } }
      else { const cc = mid % COLS; const x = (cc - 16) * PX + PX * 0.5 * 0; beam.scale.set(0.05, PY * 1.4, 1); beam.position.set(x + PX * 0.5 - PX * 0.5, slabY(TARGET), 0.16); }
    }
    (base.material as THREE.MeshPhysicalMaterial).opacity = 0.72 - 0.55 * smooth(inv(W.step(20) + 0.3, W.step(20) + 0.9, abs));
    tg.material.opacity = 0.6 + 0.25 * Math.sin(abs * 5); tg.scale.setScalar(2.6);
    tag.visible = abs > 1.6 && abs < T.sentence(2).s + 0.2; m.update(abs);
  };
  return { g, update, beam };
}

const hall = (T: Timeline, W: WallTimes, cam: (L: (x: number) => number) => ShotInstance["cam"], from: number, extra?: (ctx: ShotCtx, w: ReturnType<typeof buildWall>) => ((local: number, abs: number) => void) | void) =>
  (ctx: ShotCtx): ShotInstance => {
    const w = buildWall(ctx, W, T); const ex = extra ? extra(ctx, w) : undefined;
    return { group: w.g, cam: cam((x) => x - from), update: (l, abs) => { w.update(abs); if (ex) ex(l, abs); } };
  };

/** number plate 2^20 = 1,048,576, digits arriving with the narration */
function plateShot(T: Timeline, W: WallTimes, from: number) {
  return hall(T, W, (L) => [orb([0, -1.2, 0], 36, 0.2, 0.05, { t: 0, frac: 0.42 }), orb([0, -1.0, 0], 31, -0.18, 0.08, { t: L(T.sentence(6).e + 0.1), frac: 0.42, v: 0.3 })], from, (ctx, w) => {
    const PW = 1100, PH = 560;
    const tex = canvasTex(PW, PH, () => undefined); const cv = tex.image as HTMLCanvasElement; const c = cv.getContext("2d")!;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4 * (PH / PW)), mat); plate.position.set(0, -2.0, 2.2); plate.renderOrder = 10; w.g.add(plate);
    const halo = glowSprite(GREEN, 9, 0.3); halo.position.set(0, -2.0, 1.8); halo.renderOrder = 9; w.g.add(halo);
    const part = (s: number, t: number) => smooth(inv(s, s + 0.35, t));
    return (l, abs) => {
      const appear = smooth(inv(T.sentence(6).s - 0.1, T.sentence(6).s + 0.5, abs)); plate.visible = appear > 0.01; plate.scale.setScalar(0.92 + 0.08 * easeOutBack(appear, 1.4)); mat.opacity = appear; halo.visible = appear > 0.01;
      c.clearRect(0, 0, PW, PH); c.fillStyle = "rgba(6,14,11,0.82)"; c.beginPath(); c.roundRect(0, 0, PW, PH, 46); c.fill(); c.strokeStyle = GREEN; c.globalAlpha = 0.7; c.lineWidth = 5; c.stroke(); c.globalAlpha = 1;
      c.textBaseline = "alphabetic"; c.fillStyle = C.cream; c.font = `900 230px ${FONT_SANS}`; c.textAlign = "left";
      const tw = c.measureText("2").width; c.fillText("2", PW / 2 - 150, 250); c.fillStyle = GREEN; c.font = `900 120px ${FONT_SANS}`; c.fillText("20", PW / 2 - 150 + tw + 10, 150);
      c.font = `800 38px ${FONT_MONO}`; c.fillStyle = "rgba(247,242,228,.6)"; c.textAlign = "center"; c.fillText("two to the power of twenty", PW / 2, 78);
      const parts: [string, number][] = [["1", W.million], [",048", W.thousand], [",576", W.hundred]];
      let x = 0; c.font = `800 150px ${FONT_MONO}`; const widths = parts.map(([s]) => c.measureText(s).width); const total = widths.reduce((a, b) => a + b, 0); x = PW / 2 - total / 2;
      parts.forEach(([s, t0], i) => { c.globalAlpha = part(t0 - 0.1, abs); c.fillStyle = i === 2 ? GREEN : C.cream; c.textAlign = "left"; c.fillText(s, x, 440 - (1 - part(t0 - 0.1, abs)) * -20); x += widths[i]; });
      c.globalAlpha = 1; tex.needsUpdate = true;
    };
  });
}

/** closing: the single slab, a sorted row that glows in order, an unsorted row that stays dim */
function finalShot(T: Timeline, W: WallTimes, from: number) {
  return hall(T, W, (L) => [orb([0, 0, 0], 38, 0.0, 0.05, { t: 0, frac: 0.42 }), orb([slabX(TARGET), slabY(TARGET), 0], 30, 0, 0.03, { t: L(W.step(20)) + 0.4, frac: 0.42, v: 0.2 }), orb([0, 0.9, 3], 14, 0.05, 0.04, { t: L(T.sentence(8).s) + 0.15, frac: 0.42, v: 0.2 }), orb([0, 0.7, 3], 15, -0.08, 0.1, { t: L(T.total), frac: 0.42, v: 0 })], from, (ctx, w) => {
    const row = new THREE.Group(); row.position.set(0, 1.0, 3); w.g.add(row);
    const letters = ["A", "C", "F", "K", "P", "S", "V", "Z"]; const shuf = ["P", "A", "V", "C", "Z", "F", "S", "K"];
    const slabGeo = new THREE.BoxGeometry(0.78, 1.0, 0.14); const lg = new THREE.PlaneGeometry(0.6, 0.78);
    const mk = (y: number, ls: string[]) => ls.map((ch, i) => {
      const grp = new THREE.Group(); grp.position.set((i - 3.5) * 0.95, y, 0);
      const gl = new THREE.Mesh(slabGeo, new THREE.MeshPhysicalMaterial({ color: "#12241d", roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.8, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.8 })); grp.add(gl);
      const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const lt = new THREE.Mesh(lg, lm); lt.position.z = 0.09; grp.add(lt);
      const tl = label(ch, 0.4, { color: "#f7f2e4", font: FONT_MONO, weight: 800 }); tl.position.z = 0.12; grp.add(tl); row.add(grp); return { lm, tl };
    });
    const top = mk(0.75, letters), bot = mk(-0.7, shuf);
    const badge = label("SORTED", 0.62, { color: "#0a120e", bg: GREEN, weight: 900, radius: 60 }); badge.position.set(0, 2.0, 0.1); row.add(badge);
    const note = label("UNSORTED", 0.34, { color: "rgba(247,242,228,.55)", weight: 800, font: FONT_MONO }); note.position.set(0, -1.6, 0.1); row.add(note);
    row.traverse((o) => { o.renderOrder = 10; });
    const bg = glowSprite(GREEN, 8, 0.0); bg.position.set(0, 1.4, 2.4); w.g.add(bg);
    return (l, abs) => {
      const ap = smooth(inv(W.binary - 0.2, W.binary + 0.5, abs)); row.visible = ap > 0.01; row.scale.setScalar(0.55 * (0.9 + 0.1 * ap));
      const sw = W.sortedWord;
      top.forEach(({ lm, tl }, i) => { const k = smooth(inv(sw - 0.3 + i * 0.12, sw + 0.1 + i * 0.12, abs)); lm.color.setRGB(GR * (0.1 + 0.07 * i) * k * ap * 2.2, GG * (0.1 + 0.07 * i) * k * ap * 2.2, GB * (0.1 + 0.07 * i) * k * ap * 2.2); (tl.material as THREE.MeshBasicMaterial).opacity = ap; });
      bot.forEach(({ lm, tl }) => { lm.color.setRGB(GR * 0.04 * ap, GG * 0.04 * ap, GB * 0.04 * ap); (tl.material as THREE.MeshBasicMaterial).opacity = 0.55 * ap; });
      const bp = smooth(inv(sw - 0.2, sw + 0.4, abs)); (badge.material as THREE.MeshBasicMaterial).opacity = bp; badge.visible = bp > 0.01; note.visible = ap > 0.5; (note.material as THREE.MeshBasicMaterial).opacity = 0.9 * ap;
      bg.material.opacity = 0.32 * bp;
    };
  });
}

export const film: FilmDef = {
  id: "s007", date: "2027-01-07", slug: "Twenty-Questions-Beat-A-Million", title: sc.title, format: "short", accent: GREEN, script: sc, timing,
  music: () => ({ bpm: 108, root: 40, mode: "dorian", seed: 207, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const W = wallTimes(T); const s = (i: number) => T.start(i);
    const tl = (L: (x: number) => number) => L(0);
    void tl;
    return [
      { id: "reveal", start: 0, end: s(1), build: hall(T, W, () => [
        { t: 0, p: [slabX(TARGET) + 0.5, slabY(TARGET) + 0.25, 2.4], l: [slabX(TARGET), slabY(TARGET), 0], fov: 30, v: 0.2 },
        { t: 1.5, p: [1.4, -1.3, 10], l: [1.1, -1.5, 0], fov: 30, v: 0.6 },
        orb(CEN, 40, 0.1, 0.03, { t: s(1), frac: 0.45, v: 0.2 }),
      ], 0) },
      { id: "scan", start: s(1), end: s(3), trans: "dip", build: hall(T, W, (L) => [orb(CEN, 40, 0.28, 0.1, { t: 0, frac: 0.45 }), orb([-0.5, 2.8, 0], 22, -0.12, 0.05, { t: L(s(2)), frac: 0.45, v: 0.4 }), orb([-2.2, 4.0, 0], 14, 0.1, 0.04, { t: L(s(3)), frac: 0.45, v: 0.1 })], s(1)) },
      { id: "bisect", start: s(3), end: s(5), trans: "pulse", build: hall(T, W, (L) => [orb(CEN, 38, -0.32, 0.08, { t: 0, frac: 0.45 }), orb(CEN, 32, 0.18, 0.05, { t: L(s(5)), frac: 0.45, v: 0.3 })], s(3)) },
      { id: "again", start: s(5), end: s(6), trans: "whip", build: hall(T, W, (L) => [orb([0, -1.4, 0], 36, 0.2, 0.06, { t: 0, frac: 0.45 }), orb([0, -2.1, 0], 22, -0.1, 0.04, { t: L(s(6)), frac: 0.45, v: 0.3 })], s(5)) },
      { id: "plate", start: s(6), end: s(7), trans: "cut", build: plateShot(T, W, s(6)) },
      { id: "collapse", start: s(7), end: T.total, trans: "flash", build: (() => {
        const W2 = W; const from = s(7); const L = (x: number) => x - from;
        const keys = (): ShotInstance["cam"] => [
          orb(CEN, 38, -0.1, 0.05, { t: 0, frac: 0.45 }),
          orb([slabX(TARGET), slabY(TARGET), 0], 30, 0.05, 0.04, { t: L(W2.step(7)), frac: 0.45, v: 0.3 }),
          orb([slabX(TARGET), slabY(TARGET), 0], 3.2, 0.0, 0.02, { t: L(W2.dive) - 0.04, frac: 0.45, v: 0 }),
          orb(CEN, 36, 0.12, 0.05, { t: L(W2.dive) + 0.04, frac: 0.45, v: 0 }),
          orb(CEN, 34, -0.08, 0.04, { t: L(W2.step(20)) + 0.2, frac: 0.45, v: 0.3 }),
          orb([0, 0.9, 3], 14, 0.05, 0.04, { t: L(T.sentence(8).s) + 0.15, frac: 0.42, v: 0.2 }),
          orb([0, 0.7, 3], 15, -0.08, 0.1, { t: L(T.total), frac: 0.42, v: 0 }),
        ];
        const fin = finalShot(T, W2, from);
        return (ctx: ShotCtx): ShotInstance => { const inst = fin(ctx); return { ...inst, cam: keys() }; };
      })() },
    ];
  },
  overlay: ({ t, T }) => {
    const W = wallTimes(T); const s = (i: number) => T.sentence(i);
    const cnt = W.count(t);
    const showCnt = t >= W.middle - 0.1 && t < s(7).e + 0.25;
    const phaseIn = smooth(inv(W.middle - 0.1, W.middle + 0.3, t)) * (1 - smooth(inv(s(7).e, s(7).e + 0.25, t)));
    const lk = Math.floor(Math.max(0, t - W.scan0) * 34);
    return (
      <>
        {kin(t, "*20* guesses.\nOne in a *million.*", s(0).s + 0.2, s(0).e + 0.1, { key: "a", accent: GREEN, size: 104 })}
        {kin(t, "Sorted\n*A to Z*", s(1).s + 0.15, s(1).e + 0.1, { key: "b", accent: GREEN })}
        {t >= W.scan0 - 0.1 && t < W.scan1 && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, color: C.cream, opacity: smooth(inv(W.scan0 - 0.1, W.scan0 + 0.2, t)), textShadow: "0 6px 30px rgba(0,0,0,.7)" }}>
            <div style={{ fontSize: 56, color: "rgba(247,242,228,.6)", letterSpacing: 4 }}>LOOK</div>
            <div style={{ fontSize: 150, lineHeight: 1, color: GREEN }}>{lk.toLocaleString("en-US")}</div>
            <div style={{ fontSize: 44, color: "rgba(247,242,228,.6)" }}>of 1,048,576</div>
          </div>
        )}
        {showCnt && (
          <div style={{ position: "absolute", left: 0, right: 0, top: 140, textAlign: "center", fontFamily: FONT_SANS, opacity: phaseIn, textShadow: "0 6px 30px rgba(0,0,0,.7)" }}>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 48, letterSpacing: 6, color: "rgba(247,242,228,.65)" }}>GUESS</div>
            <div style={{ fontWeight: 900, fontSize: 190, lineHeight: 0.95, color: cnt >= 20 ? GREEN : C.cream, transform: `scale(${1 + 0.06 * Math.exp(-Math.pow((t - W.step(Math.max(1, cnt))) * 7, 2))})` }}>{cnt}<span style={{ fontSize: 80, color: "rgba(247,242,228,.45)" }}> / 20</span></div>
          </div>
        )}
        {kin(t, "Only on *sorted* data", W.sortedWord - 0.3, s(8).e + 0.2, { key: "z", accent: GREEN, size: 90, top: 150 })}
      </>
    );
  },
};
void easeOutCubic;
