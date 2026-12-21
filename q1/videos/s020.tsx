import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, inv, smooth, win } from "../../components/core/math";
import { RoundedBoxGeometry } from "../../components/core/common";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { Kin, arcKeys, backdrop, glowPool, labelMesh, rrect } from "../kit/props/film-d-common";
import { BUBBLE_LINES, blurredCode, makeBubble, makeDesk, makeDuck } from "../kit/props/film-d-duck";
import { FONT_SANS } from "../../components/brand/tokens";
import script from "../scripts/s020.json";

const ACCENT = "#f2c36b"; // amber (SCHOOL.professional)
const sc = script as unknown as Script;
const timing = getTiming(sc);
const AMBER = "#ffb257";

/** Shared desk world: duck, lamp, background code, bokeh. */
function world(ctx: ShotCtx) {
  const T = ctx.T; const g = new THREE.Group();
  g.add(backdrop([[0, "#0e0807"], [0.45, "#2b1a10"], [0.7, "#3b2414"], [1, "#0b0705"]]));
  g.add(new THREE.AmbientLight("#ffe2bd", 0.28));
  const key = new THREE.DirectionalLight("#ffe9cf", 0.9); key.position.set(3, 6, 8); g.add(key);
  const rim = new THREE.PointLight("#7f86ff", 30, 30, 1.6); rim.position.set(4, 3, -5); g.add(rim);
  const desk = makeDesk(ctx.env); g.add(desk.group);
  const duck = makeDuck(ctx.env); g.add(duck.group);
  const bokeh = motes(26, [20, 9, 6], AMBER, 5, 1.1); bokeh.points.position.set(0, 3, -7); (bokeh.points.material as THREE.PointsMaterial).opacity = 0.35; g.add(bokeh.points);
  const dust = motes(110, [9, 6, 7], "#ffd9a0", 7, 0.045); dust.points.position.set(0, 1.8, 0.5); g.add(dust.points);
  const code = blurredCode(ACCENT, 11); g.add(code.group);
  const pool = glowPool(AMBER, 10, 0.4); pool.position.set(-0.8, 0.02, -0.3); g.add(pool);
  const halo = glowSprite(AMBER, 7, 0.5); halo.position.set(-0.85, 2.95, -1.9); g.add(halo);
  const S8 = T.sentence(8);
  const update = (abs: number) => {
    const boost = 1 + 0.5 * smooth(inv(S8.s, S8.s + 1.6, abs));
    const lamp = (0.3 + 0.7 * smooth(inv(0, 1.4, abs))) * boost;
    desk.lampLight.intensity = 26 * lamp; desk.shadeMat.emissiveIntensity = 0.4 * lamp; halo.material.opacity = 0.35 * lamp; pool.material.opacity = 0.22 * lamp;
    duck.group.position.y = 0.035 * Math.sin(abs * 1.7); duck.group.rotation.z = 0.025 * Math.sin(abs * 1.1 + 1); duck.group.rotation.y = 0.05 * Math.sin(abs * 0.6);
    duck.head.rotation.z = 0.05 * Math.sin(abs * 0.9); duck.head.rotation.x = 0.03 * Math.sin(abs * 1.3);
    bokeh.update(abs); dust.update(abs); code.update(abs);
  };
  return { g, duck, desk, update };
}

/** Speech bubbles: appear one by one on "line by line", the faulty one flares on "not true". Pure function of absolute time. */
function bubbles(ctx: ShotCtx, T: Timeline) {
  const g = new THREE.Group();
  const S3 = T.sentence(3), S4 = T.sentence(4), S5 = T.find("not true"), S7 = T.find("assumptions"), S8 = T.sentence(8);
  const rest: [number, number, number][] = [[-0.82, 3.45, 1.0], [0.82, 3.45, 1.0], [-0.82, 2.8, 1.1], [0.82, 2.8, 1.1], [0, 2.15, 1.2]];
  const items = BUBBLE_LINES.map((tx, k) => {
    const b = makeBubble(tx, ACCENT, 1.55); g.add(b.mesh);
    const hot = k === 3 ? labelMesh(1.55, 760, 230, (c) => {
      c.shadowColor = "rgba(255,170,60,.9)"; c.shadowBlur = 40;
      c.fillStyle = "#ffb43a"; rrect(c, 24, 14, 712, 156, 52); c.fill(); c.beginPath(); c.moveTo(150, 168); c.lineTo(112, 216); c.lineTo(214, 168); c.closePath(); c.fill();
      c.shadowColor = "transparent"; c.font = `700 52px ui-monospace, Menlo, monospace`; c.fillStyle = "#2a1205"; c.textBaseline = "middle"; c.fillText(tx, 62, 92);
    }) : null;
    if (hot) { hot.repaint(0); g.add(hot.mesh); }
    return { b, hot, t0: S3.s + 0.9 + (k / 4) * (S4.e - 0.6 - S3.s - 0.9) };
  });
  const glow = glowSprite("#ffb43a", 4.6, 0); g.add(glow);
  const badge = labelMesh(0.62, 256, 256, (c, p) => {
    c.fillStyle = "#ffb43a"; c.shadowColor = "rgba(255,170,60,.9)"; c.shadowBlur = 30; c.beginPath(); c.arc(128, 128, 96, 0, Math.PI * 2); c.fill(); c.shadowColor = "transparent";
    c.strokeStyle = "#2a1205"; c.lineWidth = 22; c.lineCap = "round"; c.lineJoin = "round";
    const pts: [number, number][] = [[78, 134], [114, 170], [182, 92]]; const L1 = Math.hypot(36, 36), L2 = Math.hypot(68, 78), tot = L1 + L2; const d = p * tot;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    if (d <= L1) { const u = d / L1; c.lineTo(pts[0][0] + 36 * u, pts[0][1] + 36 * u); } else { c.lineTo(pts[1][0], pts[1][1]); const u = (d - L1) / L2; c.lineTo(pts[1][0] + 68 * u, pts[1][1] - 78 * u); }
    c.stroke();
  }, true);
  g.add(badge.mesh);
  const dissolve = motes(120, [4.6, 2.4, 1.2], AMBER, 41, 0.07); dissolve.points.position.set(0, 2.9, 1.3); g.add(dissolve.points);
  const dm = dissolve.points.material as THREE.PointsMaterial;
  const update = (abs: number) => {
    const fk = easeOutCubic(inv(S5.s - 0.1, S5.s + 0.6, abs)); const ck = inv(S7.s - 0.1, S7.s + 0.9, abs);
    const fade = 1 - smooth(inv(S8.s + 0.05, S8.s + 1.5, abs));
    items.forEach((it, k) => {
      const a = easeOutBack(inv(it.t0, it.t0 + 0.7, abs), 1.5); const age = abs - it.t0;
      const vis = inv(it.t0, it.t0 + 0.25, abs);
      const pulse = age > 0 ? 1 + 0.07 * Math.sin(age * 15) * Math.exp(-age * 2.4) : 1;
      const faulty = k === 3; const f = faulty ? fk : 0;
      const sx = (rest[k][0] > 0 ? 1 : -1) * 1.6, sy = rest[k][1] + 1.4;
      let x = rest[k][0] * (1 - 0) + sx * (1 - a) * 0.6, y = rest[k][1] + (sy - rest[k][1]) * (1 - a) * 0.5, z = rest[k][2];
      let sc = a * pulse;
      if (faulty) { x = x * (1 - f) + 0 * f; y = y * (1 - f) + 2.45 * f; z += 0.3 * f; sc *= 1 + 0.32 * f; }
      const bob = Math.sin(abs * 1.3 + k * 1.7) * 0.04;
      const op = vis * (faulty ? Math.max(0, 1 - f) : 1 - 0.68 * fk) * (faulty ? 1 : 1);
      const fadeOp = faulty ? 1 : fade;
      [it.b.mesh, it.hot?.mesh].forEach((m) => { if (m) { m.position.set(x, y + bob, z); m.scale.setScalar(Math.max(0.001, sc)); } });
      it.b.setOpacity(op * fadeOp);
      if (it.hot) it.hot.setOpacity(vis * f * fade);
    });
    const fm = items[3].hot!.mesh.position;
    glow.position.set(fm.x, fm.y, fm.z - 0.15); glow.material.opacity = 0.85 * fk * fade * (0.85 + 0.15 * Math.sin(abs * 5));
    badge.mesh.position.set(fm.x + 0.85, fm.y + 0.34, fm.z + 0.2); badge.repaint(ck); badge.setOpacity(inv(0, 0.1, ck) * fade); badge.mesh.scale.setScalar(easeOutBack(inv(0, 0.25, ck), 2));
    const dk = win(abs, S8.s, S8.s + 0.5, T.sentence(9).s - 0.2, T.sentence(9).s + 1.2); dm.opacity = 0.9 * dk; dissolve.points.position.y = 2.9 + 0.25 * inv(S8.s, S8.s + 4, abs); dissolve.update(abs);
  };
  return { group: g, update };
}

function hero(ctx: ShotCtx): ShotInstance {
  const w = world(ctx);
  return {
    group: w.g,
    cam: [{ t: 0, p: [3.6, 2.5, 15.5], l: [0, 0.75, 0], fov: 32, v: 0.5 }, { t: 3.4, p: [1.8, 1.9, 12], l: [0, 0.65, 0.2], fov: 32 }, { t: 6.5, p: [0.6, 1.6, 10.2], l: [0, 0.55, 0.3], fov: 32, v: 0.3 }],
    update: (_t, abs) => w.update(abs),
  };
}

function bookShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const w = world(ctx); const S2 = T.sentence(2);
  const book = new THREE.Group();
  const cover = new THREE.MeshStandardMaterial({ color: "#1d1b3a", roughness: 0.5, metalness: 0.1, envMap: ctx.env, transparent: true });
  const pages = new THREE.MeshStandardMaterial({ color: "#efe6d0", roughness: 0.8, transparent: true });
  const spine = new THREE.MeshStandardMaterial({ color: "#ffb43a", emissive: "#ff9a1f", emissiveIntensity: 1.4, roughness: 0.4, transparent: true });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.25, 1.75, 0.3, 2, 0.02), [cover, cover, cover, cover, cover, cover]); book.add(body);
  const pg = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 0.22), pages); pg.position.x = 0.06; book.add(pg);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.75, 0.32), spine); sp.position.x = -0.63; book.add(sp);
  const face = labelMesh(1.15, 600, 840, (c) => {
    c.fillStyle = "#1d1b3a"; c.fillRect(0, 0, 600, 840); c.fillStyle = "#ffb43a"; c.fillRect(54, 60, 90, 10);
    c.font = `900 70px ${FONT_SANS}`; c.fillStyle = "#f7f2e4"; c.textBaseline = "top"; ["THE", "PRAGMATIC", "PROGRAMMER"].forEach((s, i) => c.fillText(s, 54, 120 + i * 84));
    c.fillStyle = "#ffb43a"; c.beginPath(); c.arc(300, 560, 90, 0, Math.PI * 2); c.fill(); c.fillStyle = "#1d1b3a"; c.beginPath(); c.arc(300, 540, 40, 0, Math.PI * 2); c.fill();
  }); face.repaint(0); face.mesh.position.z = 0.155; book.add(face.mesh);
  const glowS = glowSprite("#ffb43a", 3.2, 0.5); glowS.position.set(-0.7, 0, -0.1); book.add(glowS);
  w.g.add(book);
  const mats = [cover, pages, spine];
  return {
    group: w.g,
    cam: [...arcKeys(0, 0.4, 12.5, 10.5, -0.95, -0.2, 0.9, 1.5, [0.5, 0.45, 0.2], 0, 5, 4, 32)],
    update: (t, abs) => {
      w.update(abs);
      const k = easeOutCubic(inv(0.1, 1.3, t)); const out = 1 - smooth(inv(S2.e - S2.s - 1.0, S2.e - S2.s + 0.3, t));
      book.position.set(3.9 - 2.1 * k, 0.88 + 0.06 * Math.sin(t * 1.4), 0.4); book.rotation.set(0, -0.55 + 0.25 * k + 0.05 * Math.sin(t * 0.8), -0.04);
      mats.forEach((m) => { m.opacity = out; }); face.setOpacity(out); glowS.material.opacity = 0.55 * out * (0.8 + 0.2 * Math.sin(t * 4)); book.visible = out > 0.01;
    },
  };
}

function bubbleShot(ctx: ShotCtx): ShotInstance {
  const w = world(ctx); const b = bubbles(ctx, ctx.T); w.g.add(b.group);
  const ring = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(0, 1.35, 1.65); w.g.add(m); return m; });
  const OL = ctx.T.find("out loud");
  return {
    group: w.g,
    cam: [{ t: 0, p: [2.3, 2.6, 15.2], l: [0, 0.9, 0.4], fov: 32, v: 0.7 }, { t: 5.5, p: [-1.3, 2.5, 14.8], l: [0, 0.95, 0.4], fov: 32 }, { t: 12.7, p: [0.9, 2.5, 14], l: [0, 1.0, 0.4], fov: 32, v: 0.3 }],
    update: (_t, abs) => {
      w.update(abs); b.update(abs);
      ring.forEach((m, i) => { const a = (abs - OL.s - i * 0.45) / 1.5; const on = abs > OL.s - 0.05 && abs < OL.e + 1.6 && a > 0 && a < 1; const u = Math.max(0, Math.min(1, a)); m.scale.setScalar(0.4 + 1.5 * u); (m.material as THREE.MeshBasicMaterial).opacity = on ? 0.7 * (1 - u) : 0; });
    },
  };
}

function faceShot(ctx: ShotCtx): ShotInstance {
  const w = world(ctx); const b = bubbles(ctx, ctx.T); w.g.add(b.group);
  return {
    group: w.g,
    cam: [{ t: 0, p: [1.3, 2.3, 13], l: [0, 1.3, 0.6], fov: 32, v: 0.6 }, { t: 4, p: [0.7, 2.0, 11.4], l: [0, 1.35, 0.8], fov: 32 }, { t: 7.5, p: [0.2, 1.85, 9.8], l: [0, 1.4, 0.9], fov: 32, v: 0.2 }],
    update: (_t, abs) => { w.update(abs); b.update(abs); },
  };
}

function wideShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const w = world(ctx); const b = bubbles(ctx, T); w.g.add(b.group);
  const S9 = T.sentence(9);
  const out = labelMesh(1.9, 760, 230, (c, t) => {
    c.setLineDash([22, 16]); c.lineWidth = 6; c.strokeStyle = ACCENT; rrect(c, 24, 14, 712, 156, 52); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(150, 168); c.lineTo(112, 216); c.lineTo(214, 168); c.stroke();
    if (Math.floor(t * 1.8) % 2 === 0) { c.fillStyle = ACCENT; c.fillRect(70, 56, 12, 70); }
  }, true);
  out.mesh.position.set(0.35, 2.75, 1.3); w.g.add(out.mesh);
  return {
    group: w.g,
    cam: [{ t: 0, p: [1.0, 2.6, 10.6], l: [0, 1.4, 0.2], fov: 32, v: 0.5 }, { t: 4, p: [0.2, 3.0, 14], l: [0, 1.15, 0], fov: 32 }, { t: 8.5, p: [-0.5, 3.1, 15.8], l: [0, 1.1, 0], fov: 32, v: 0 }],
    update: (_t, abs) => { w.update(abs); b.update(abs); out.repaint(abs); out.setOpacity(smooth(inv(S9.s - 0.1, S9.s + 0.6, abs))); out.mesh.position.y = 2.75 + Math.sin(abs * 1.2) * 0.05; },
  };
}

export const film: FilmDef = {
  id: "s020", date: "2027-01-20", slug: "The-Rubber-Duck", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "hero", start: 0, end: T.start(2), build: hero },
    { id: "book", start: T.start(2), end: T.start(3), trans: "dip", build: bookShot },
    { id: "bubbles", start: T.start(3), end: T.start(6), trans: "whip", build: bubbleShot },
    { id: "face", start: T.start(6), end: T.start(8), trans: "pulse", build: faceShot },
    { id: "wide", start: T.start(8), end: T.total, trans: "dip", build: wideShot },
  ],
  overlay: ({ t, T, fmt }) => {
    const top = fmt.portrait ? 170 : 90; const sz = fmt.portrait ? 128 : 96; const A = ACCENT;
    const F = (s: string, n = 0) => T.find(s, n);
    const s = (i: number) => T.sentence(i);
    const nt = F("no tool"), na = F("no account"), nc = F("no cost"), ol = F("out loud"), lb = F("line by line"), nt2 = F("not true"), ys = F("yours"), asm = F("assumptions"), dc = F("decades");
    return (
      <>
        <Kin t={t} a={s(0).s + 0.25} b={s(0).e + 0.5} text="Rubber duck." top={top} size={sz} accent={A} />
        <Kin t={t} a={dc.s - 0.1} b={dc.e + 0.9} text="Decades." top={top} size={sz} accent={A} />
        <Kin t={t} a={s(2).s + 0.9} b={s(2).e + 0.1} text="1999" top={top} size={sz * 1.1} accent={A} sub="The Pragmatic Programmer" />
        <Kin t={t} a={lb.s - 0.1} b={lb.e + 0.9} text="Line by line." top={top} size={sz * 0.9} accent={A} />
        <Kin t={t} a={ol.s - 0.05} b={ol.e + 1.3} text="Out loud." top={top} size={sz} accent={A} />
        <Kin t={t} a={nt2.s - 0.2} b={s(5).e + 0.2} text="Not true." top={top} size={sz} accent={C.orange} color={C.cream} />
        <Kin t={t} a={ys.s - 0.2} b={s(6).e + 0.2} text="Yours." top={top} size={sz} accent={A} />
        <Kin t={t} a={asm.s - 0.15} b={s(7).e + 0.2} text="Assumptions" top={top} size={sz * 0.84} accent={A} />
        <Kin t={t} a={nt.s - 0.05} b={na.s - 0.05} text="No tool" top={top} size={sz} accent={A} bar={false} />
        <Kin t={t} a={na.s - 0.05} b={nc.s - 0.05} text="No account" top={top} size={sz} accent={A} bar={false} />
        <Kin t={t} a={nc.s - 0.05} b={s(8).e + 0.4} text="No cost." top={top} size={sz} accent={A} />
        <Kin t={t} a={s(9).s + 0.5} b={s(9).s + 3.2} text="Line one." top={top} size={sz * 0.9} accent={A} />
      </>
    );
  },
};
