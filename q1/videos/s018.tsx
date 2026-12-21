import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutBack, easeOutExpo, inv, smooth, win } from "../../components/core/math";
import { rr } from "../../components/scene/ui";
import { panel } from "../kit/stage";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { beam, ck, drift, fade, fw, halo, Kin, label, Note, pbr, ramp, col, mono } from "../kit/props/film-g-kit";
import { BLUE, BLUE_HI, PAPER, RED, chutePt, rig, studio, ZEND, ZG, TH } from "../kit/props/film-g-cards";
import script from "../scripts/s018.json";

const sc = script as unknown as Script;
const timing = getTiming(sc);
const HOT = [2, 5, 9, 12, 17, 20, 25];

function world(ctx: ShotCtx) { const g = new THREE.Group(); studio(ctx.env, g); const r = rig(ctx.env, g); const m = drift(90, [14, 6, 14], "#ffe2b0", 18, 0.05); m.points.position.y = 1.8; g.add(m.points); return { g, r, m }; }
const hoverPos = (i: number) => new THREE.Vector3((i - 3) * 0.52, 2.35, 1.1);
/** lay the 7 flagged cards on the chute / lift them with arms. rest: chute-local z per card, u: lift 0..1 */
function placeBad(r: ReturnType<typeof rig>, i: number, rest: number, u: number, tagK: number, vis: number) {
  const b = r.bad[i]; const a = chutePt(rest, 0.1); const h = hoverPos(i); const e = easeOutExpo(u);
  const p = a.clone().lerp(h, e); p.y += Math.sin(u * Math.PI) * 0.3;
  b.card.position.copy(p); b.card.rotation.set((-Math.PI / 2 + TH) * (1 - e), 0, 0); b.card.scale.setScalar(1 - 0.22 * e); fade(b.card, vis);
  const top = p.y - 0.25; const bottom = -0.9; const len = Math.max(0.01, top - bottom); b.arm.scale.y = len; b.arm.position.set(p.x, bottom + len / 2, p.z); b.arm.visible = u > 0.02 && u < 0.999 || (u >= 0.999 && vis > 0.5);
  b.tag.position.set(p.x, p.y + 0.42 + (i % 2) * 0.22, p.z + 0.05); fade(b.tag, tagK * vis);
}

/** 1: river of paper cards pours toward camera. */
function shot1(ctx: ShotCtx, st: number): ShotInstance {
  const { g, r, m } = world(ctx); const { T } = ctx; const tS = fw(T, "seven", 0, { sent: 0, f: 0.6 }).s;
  r.bad.forEach((b) => { b.card.visible = false; b.tag.visible = false; b.arm.visible = false; });
  return {
    group: g,
    cam: [ck(0, [1.8, 2.6, 13.0], [0, 2.3, -3], 36, 0.6, 0.1), ck(T.start(1) - st, [-0.8, 3.4, 12.0], [0, 2.3, -3], 36, 0, 0.1)],
    update: (l, abs) => { r.flow(abs, { hot: HOT, hotK: ramp(abs, tS, tS + 0.4) * (0.6 + 0.4 * Math.sin(abs * 8)) }); r.setGate(0, 0, abs); r.setTray(0); m.update(abs); void l; },
  };
}
/** 2: a choking gate (jam), a silent drop, then ours opens clean. */
function shot2(ctx: ShotCtx, st: number): ShotInstance {
  const { g, r, m } = world(ctx); const { T } = ctx; const tCh = fw(T, "chokes", 0, { sent: 1, f: 0.3 }).s, tDr = fw(T, "drops", 0, { sent: 1, f: 0.55 }).s, tNe = fw(T, "neither", 0, { sent: 1, f: 0.95 }).s;
  r.bad.forEach((b, i) => { if (i) { b.card.visible = false; b.tag.visible = false; b.arm.visible = false; } });
  const lt = label("Foundy Flashcards", 0.2, { color: "#fff", weight: 900, bg: "rgba(51,57,169,.9)", pad: 0.4 }); lt.position.set(0, 3.3, 0.6); g.add(lt);
  return {
    group: g,
    cam: [ck(0, [4.6, 2.8, 9.2], [0, 1.8, 0.4], 36, 0.6, 0.1), ck(tDr - st, [3.4, 2.5, 9.0], [0, 1.7, 0.6], 36, 0.4, 0.1), ck(T.start(2) - st, [-2.6, 2.8, 10.0], [0, 1.6, 0.8], 36, 0, 0.1)],
    update: (l, abs) => {
      const j = ramp(abs, tCh - 0.2, tCh + 0.5) * (1 - ramp(abs, tNe - 0.1, tNe + 0.4));
      r.flow(abs, { jam: j }); r.setGate(j, ramp(abs, tNe, tNe + 0.5) * 0.8, abs); r.setTray(0);
      const b = r.bad[0]; const u = inv(tDr, tDr + 1.2, abs); const p = chutePt(1.0 + u * 1.0, 0.1); p.x = 1.2 + u * 0.8; p.y -= u * u * 3.2;
      b.card.position.copy(p); b.card.rotation.set(-Math.PI / 2 + TH + u * 2.4, u * 1.5, u * 0.8); fade(b.card, u > 0 ? 1 - ramp(abs, tDr + 0.9, tDr + 1.2) : 0);
      fade(lt, ramp(abs, tNe, tNe + 0.4)); m.update(abs); void l;
    },
  };
}
/** 3: each card is scanned; ninety-three slot into the tray; seven are lifted out with line tags. */
function shot3(ctx: ShotCtx, st: number): ShotInstance {
  const { g, r, m } = world(ctx); const { T } = ctx; const tS2 = T.sentence(2).s, tS3 = T.sentence(3).s, tS4 = T.sentence(4).s, tSv = fw(T, "seven", 1, { sent: 4, f: 0.1 }).s;
  const ta = (i: number) => tS3 + 0.3 + i * 0.34; const rest = (i: number) => ZG + 0.7 + (6 - i) * 0.46;
  return {
    group: g,
    cam: [ck(0, [3.4, 2.6, 8.8], [0, 1.7, 0.3], 36, 0.6, 0.1), ck(tS3 - st, [2.0, 2.4, 10.0], [0, 1.5, 1.0], 36, 0.4, 0.1), ck(tS4 - st, [0.5, 2.6, 12.4], [0, 1.6, 1.4], 36, 0.4, 0.1), ck(T.start(5) - st, [0.2, 2.7, 13.0], [0, 1.7, 1.4], 36, 0, 0.1)],
    update: (l, abs) => {
      const scan = ramp(abs, tS2 - 0.1, tS2 + 0.3); r.flow(abs, { hot: HOT, hotK: 0 }); r.setGate(0, scan, abs);
      r.setTray(ramp(abs, tS3 + 0.3, tS3 + 2.6) * 0.95);
      r.bad.forEach((b, i) => { const zraw = ZG - 0.4 + 2.3 * (abs - ta(i)); const rz = Math.min(zraw, rest(i)); const vis = zraw > -7.5 ? 1 : 0; const u = ramp(abs, tS4 + 0.15 + i * 0.1, tS4 + 0.9 + i * 0.1); placeBad(r, i, rz, u, ramp(abs, tS4 + 0.6 + i * 0.1, tS4 + 1.0 + i * 0.1), abs > ta(i) - 3.0 ? vis : 0); });
      void tSv; m.update(abs); void l;
    },
  };
}
function miniTray(env: THREE.Texture, x: number, w = 1.5) {
  const t = new THREE.Group(); const gl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 1.0), new THREE.MeshPhysicalMaterial({ color: col("#cfe0ff"), metalness: 0, roughness: 0.05, transparent: true, opacity: 0.2, envMap: env, envMapIntensity: 2, clearcoat: 1, depthWrite: false })); gl.position.y = 0.25; t.add(gl);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.05, 1.1), pbr(env, "#b9bfff", { m: 0.8, r: 0.2, e: BLUE_HI, ei: 0.3 })); rim.position.y = 0.52; t.add(rim); t.position.set(x, -0.88, 0); return t;
}
const cardMesh = (env: THREE.Texture, txt: string, bg: string, fg: string) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.05, 0.04), pbr(env, PAPER, { m: 0.05, r: 0.6 }))); const l = label(txt, 0.5, { color: fg, weight: 900, bg, pad: 0.35 }); l.position.z = 0.03; g.add(l); return g; };
/** 4: an orphan answer starts its own block, never glued to the unfinished question. */
function shot4(ctx: ShotCtx, st: number): ShotInstance {
  const { env, T } = ctx; const g = new THREE.Group(); studio(env, g); const m = drift(70, [12, 5, 10], "#ffe2b0", 21, 0.05); m.points.position.y = 1.5; g.add(m.points);
  const tQ = miniTray(env, -1.2), tA = miniTray(env, 1.2); g.add(tQ, tA);
  const q = cardMesh(env, "Q", BLUE, "#fff"); q.position.set(-1.2, 0.0, 0); g.add(q); const dots = label("no answer yet", 0.16, { color: "#ffd9a0", font: mono, weight: 800 }); dots.position.set(-1.0, 1.2, 0.1); g.add(dots);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.02, 8, 48), beam("#ffb040", 0.8)); ring.position.set(-1.2, 0.0, 0.1); ring.scale.set(1, 1.3, 1); g.add(ring);
  const a = cardMesh(env, "A", "#ffcf80", "#2a1a05"); g.add(a); const lbA = label("own block", 0.18, { color: "#fff", weight: 900, font: mono, bg: BLUE, pad: 0.4 }); lbA.position.set(1.0, 1.2, 0.1); g.add(lbA);
  const gap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.03), beam("#fff1c8", 0.9, false)); gap.position.set(0, 0.35, 0.3); g.add(gap); const lg = label("gap", 0.16, { color: "#fff1c8", font: mono, weight: 800 }); lg.position.set(0, 0.62, 0.3); g.add(lg);
  const x1 = label("x", 0.6, { color: RED, weight: 900 }); x1.position.set(0, 0.0, 0.5); g.add(x1);
  const tAn = fw(T, "answer", 0, { sent: 5, f: 0.4 }).s, tSep = fw(T, "separate", 0, { sent: 5, f: 0.9 }).s, tS6 = T.sentence(6).s, tGl = fw(T, "glued", 0, { sent: 6, f: 0.6 }).s;
  return {
    group: g,
    cam: [ck(0, [0.2, 1.8, 13.4], [0, 0.3, 0], 34, 0.4, 0.1), ck(tSep - st, [0.1, 1.6, 12.6], [0, 0.3, 0], 34, 0.4, 0.1), ck(tGl - st, [0, 1.3, 11.4], [0, 0.3, 0], 34, 0.3, 0.1), ck(T.start(7) - st, [0.1, 1.3, 11.8], [0, 0.3, 0], 34, 0, 0.1)],
    update: (l, abs) => {
      const qin = ramp(abs, T.sentence(5).s, T.sentence(5).s + 0.6); fade(q, qin); fade(dots, ramp(abs, T.sentence(5).s + 0.4, T.sentence(5).s + 0.9)); fade(ring, qin * (0.5 + 0.5 * Math.sin(abs * 4)));
      const u = inv(tAn, tSep, abs); const e = easeOutExpo(u); a.position.set(1.2 + 0.0, 4.2 - 4.2 * e + 0.05 * (1 - e), 0.0); a.rotation.z = (1 - e) * 0.9; fade(a, ramp(abs, tAn - 0.1, tAn + 0.15));
      fade(lbA, ramp(abs, tSep, tSep + 0.4)); fade(gap, ramp(abs, tS6, tS6 + 0.4)); fade(lg, ramp(abs, tS6 + 0.1, tS6 + 0.5));
      const gl = inv(tGl - 0.3, tGl + 0.5, abs); fade(x1, gl > 0 && gl < 1 ? Math.sin(gl * Math.PI) : 0); x1.scale.setScalar(0.6 + gl * 0.8);
      m.update(abs); void l;
    },
  };
}
/** 5: unparsed fragments are reported one by one in a report panel. */
function shot5(ctx: ShotCtx, st: number): ShotInstance {
  const { g, r, m } = world(ctx); const { T } = ctx; const tS7 = T.sentence(7).s, tNot = fw(T, "reported", 0, { sent: 7, f: 0.6 }).s;
  r.bad.forEach((b) => { b.card.visible = false; b.tag.visible = false; b.arm.visible = false; });
  const rows = ["line 12", "line 31", "line 56", "line 74"]; const tr = (i: number) => tS7 + 1.0 + i * 0.7;
  const pn = panel(ctx, 2.7, [840, 1000], (c, t) => {
    c.fillStyle = "#f6efe0"; rr(c, 0, 0, 840, 1000, 36); c.fill(); c.fillStyle = BLUE; c.fillRect(0, 0, 840, 120); c.fillStyle = "#fff"; c.font = `800 46px ${FONT_SANS}`; c.fillText("Import report", 40, 76);
    c.fillStyle = "#6b5a40"; c.font = `600 30px ${FONT_MONO}`; c.fillText("illustration, simplified", 40, 175);
    rows.forEach((s, i) => { const k = Math.max(0, Math.min(1, (t - (tr(i) - st)) / 0.4)); if (k <= 0) return; c.globalAlpha = k; const y = 250 + i * 150 + (1 - k) * 24; c.fillStyle = "#ffe0dc"; rr(c, 30, y - 56, 780, 110, 22); c.fill(); c.fillStyle = RED; c.fillRect(30, y - 56, 12, 110); c.fillStyle = "#2a2018"; c.font = `800 44px ${FONT_MONO}`; c.fillText(s, 70, y - 4); c.font = `600 32px ${FONT_SANS}`; c.fillStyle = "#6b5a40"; c.fillText("could not be understood", 70, y + 38); c.globalAlpha = 1; });
  }, { glow: BLUE_HI });
  pn.group.position.set(0.0, 2.6, 1.6); g.add(pn.group);
  const chips = rows.map(() => halo("#ff8a80", 0.35, 0.9)); chips.forEach((c) => g.add(c));
  return {
    group: g,
    cam: [ck(0, [1.0, 2.8, 12.4], [0, 2.3, 0.5], 34, 0.4, 0.1), ck(T.start(8) - st, [0.2, 3.0, 12.0], [0, 2.4, 0.5], 34, 0, 0.1)],
    update: (l, abs) => {
      r.flow(abs, { hot: HOT, hotK: 0 }); r.setGate(0, 0.3, abs); r.setTray(0.95); pn.paint(abs - st); pn.setOpacity(ramp(abs, tS7 - 0.1, tS7 + 0.5)); pn.group.position.y = 2.6 + Math.sin(abs * 0.9) * 0.05;
      chips.forEach((c, i) => { const u = inv(tr(i) - 0.7, tr(i), abs); const a = chutePt(1.5 + i * 0.4, 0.2); const b = new THREE.Vector3(-0.8, 3.3 - i * 0.24, 1.7); const p = a.clone().lerp(b, easeOutExpo(u)); p.y += Math.sin(u * Math.PI) * 0.6; c.position.copy(p); fade(c, u > 0 && u < 1 ? 1 : 0); });
      void tNot; m.update(abs); void l;
    },
  };
}
/** 6: low angle along the chute - nothing falls off; calm hold on the tray and the seven tagged cards. */
function shot6(ctx: ShotCtx, st: number): ShotInstance {
  const { g, r, m } = world(ctx); const { T } = ctx; const tS8 = T.sentence(8).s, tS9 = T.sentence(9).s;
  return {
    group: g,
    cam: [ck(0, [1.8, 0.9, 7.6], [0, 1.9, -3], 38, 0.5, 0.08), ck(tS9 - st - 0.2, [1.2, 1.1, 7.0], [0, 1.9, -2.5], 38, 0.3, 0.08), ck(tS9 - st + 1.6, [0.3, 2.5, 13.0], [0, 1.5, 1.4], 36, 0.2, 0.1), ck(T.total - st, [0.2, 2.55, 13.4], [0, 1.55, 1.4], 36, 0, 0.1)],
    update: (l, abs) => {
      const calm = ramp(abs, tS9 + 0.2, tS9 + 1.6); r.flow(abs, { speed: 2.3 * (1 - 0.8 * calm) }); r.setGate(0, 0.35 * (1 - calm), abs); r.setTray(0.95);
      r.bad.forEach((b, i) => placeBad(r, i, 1.0, ramp(abs, tS9 - 0.2 + i * 0.05, tS9 + 0.4 + i * 0.05), ramp(abs, tS9 + 0.3 + i * 0.05, tS9 + 0.7 + i * 0.05), ramp(abs, tS9 - 0.2, tS9 - 0.1)));
      void tS8; m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s018", date: "2027-01-18", slug: "One-Hundred-Cards-Seven-Mistakes", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 104, root: 43, mode: "major", seed: 18, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "river", start: 0, end: S(1), build: (c) => shot1(c, 0) },
      { id: "gate", start: S(1), end: S(2), trans: "pulse", build: (c) => shot2(c, S(1)) },
      { id: "scan-lift", start: S(2), end: S(5), trans: "whip", build: (c) => shot3(c, S(2)) },
      { id: "orphan", start: S(5), end: S(7), trans: "flash", build: (c) => shot4(c, S(5)) },
      { id: "report", start: S(7), end: S(8), trans: "dip", build: (c) => shot5(c, S(7)) },
      { id: "calm", start: S(8), end: T.total, trans: "whip", build: (c) => shot6(c, S(8)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const s = (i: number) => T.sentence(i); const w = (n: string, sent: number, f = 0.5, nth = 0) => fw(T, n, nth, { sent, f });
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text} t={t} a={a} b={b} text={text} top={100} size={fmt.portrait ? 124 : 96} accent={C.orange} {...o} />;
    const cnt = Math.round(93 * ramp(t, s(3).s + 0.3, s(3).s + 2.6)); const kc = win(t, s(3).s + 0.2, s(3).s + 0.5, s(4).s - 0.3, s(4).s + 0.1);
    return <>
      <Note t={t} text="Simplified illustration" from={0.8} to={s(2).s - 0.2} top={60} />
      <Note t={t} text="Simplified illustration" from={s(3).s} to={s(5).s - 0.2} top={60} />
      {k(w("hundred", 0, 0.2).s - 0.1, w("seven", 0, 0.6).s - 0.1, "100 cards")}
      {k(w("seven", 0, 0.6).s - 0.05, s(0).e + 0.4, "7 mistakes")}
      {k(w("chokes", 1, 0.3).s - 0.1, w("drops", 1, 0.55).s - 0.1, "Chokes", { color: "#ffb0a8" })}
      {k(w("drops", 1, 0.55).s - 0.05, w("neither", 1, 0.95).s - 0.2, "Drops", { color: "#ffb0a8" })}
      {k(w("neither", 1, 0.95).s - 0.2, s(1).e + 0.3, "Neither")}
      {k(w("every", 2, 0.3).s - 0.1, s(2).e + 0.3, "Every card")}
      {kc > 0.01 && <div style={{ position: "absolute", left: 0, right: 0, top: 100, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: 190, letterSpacing: -6, color: C.cream, opacity: kc, textShadow: "0 6px 34px rgba(0,0,0,.65)" }}>{cnt}<span style={{ color: C.orange }}>.</span></div>}
      {k(w("seven", 4, 0.1, 1).s - 0.1, s(4).e + 0.3, "7 flagged", { color: "#ffb0a8" })}
      {k(w("answer", 5, 0.4).s - 0.1, s(5).e + 0.2, "Own block", { size: 118 })}
      {k(w("glued", 6, 0.6).s - 0.3, s(6).e + 0.2, "Never glued", { size: 118 })}
      {k(w("reported", 7, 0.6).s - 0.2, s(7).e + 0.2, "Reported")}
      {k(w("lose", 8, 0.4).s - 0.2, s(8).e + 0.3, "Never lose input", { size: 100, dot: false })}
      {k(w("where", 9, 0.9).s - 0.5, s(9).e + 0.2, "What + where", { size: 112 })}
    </>;
  },
};
void FONT_MONO; void easeOutBack; void smooth; void ZEND;
