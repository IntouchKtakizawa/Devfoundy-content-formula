import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { inv } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { beam, ck, drift, fade, fw, halo, Kin, label, mono, ramp, col } from "../kit/props/film-g-kit";
import { glassWindow, hall, scroll, ScrollState, WIN_H } from "../kit/props/film-g-scroll";
import script from "../scripts/s015.json";

const AI = "#ae9de9"; // Academy AI purple (calendar accent)
const sc = script as unknown as Script;
const timing = getTiming(sc);

function base(ctx: ShotCtx) {
  const g = new THREE.Group(); g.add(hall(ctx.env));
  const sc2 = scroll(ctx.env, -0.9); g.add(sc2.group);
  const win = glassWindow(ctx.env, AI); g.add(win);
  const m = drift(120, [16, 8, 10], AI, 15, 0.06); m.points.position.set(0, 1, 1); g.add(m.points);
  return { g, sc2, win, m };
}
const mkLab = (g: THREE.Group, t: string, h: number, o: Parameters<typeof label>[2], x = 0, y = 0) => { const l = label(t, h, o); l.position.set(x, y, 0.45); g.add(l); return l; };
const chipLab = (c: string) => ({ color: "#10081f", weight: 900, font: mono, bg: c });
/** camera keys following a window-x function: keys every dt seconds from abs t0..t1 */
function follow(st: number, t0: number, t1: number, n: number, wx: (a: number) => number, mk: (t: number, x: number) => ReturnType<typeof ck>) {
  const out = []; for (let i = 0; i <= n; i++) { const a = t0 + ((t1 - t0) * i) / n; out.push(mk(Math.max(0, a - st), wx(a))); } return out;
}

/** 1: window hovers over a long scroll of glowing text lines. */
function shot1(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const wx = (a: number) => Math.sin(a * 0.5) * 0.25 + (a - st) * 0.1;
  return {
    group: g,
    cam: [ck(0, [-3.5, 1.2, 17], [-1, 0, 0], 32, 0.6, 0.09), ck(1.6, [-0.5, 1.0, 16], [0.3, 0, 0], 32, 0.5, 0.09), ck(T.start(1) - st, [1.6, 0.9, 15.4], [0.7, 0, 0], 32, 0, 0.09)],
    update: (l, abs) => { const x = wx(abs); win.position.x = x; sc2.set({ lineK: 0.0, wx: x, mode: "plain" }); m.update(abs); void l; },
  };
}
/** 2: lines resolve into token chips; a word splits into tokens. */
function shot2(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const tTk = fw(T, "tokens", 0, { sent: 1, f: 0.4 }).s, tPi = fw(T, "pieces", 0, { sent: 1, f: 0.8 }).s;
  const L = ["win", "dow", "s"].map((t, i) => mkLab(g, t, 0.34, { color: "#10081f", weight: 900, font: mono, bg: ["#ae9de9", "#7eb0ff", "#7fe8c0"][i] }, -0.7 + i * 0.7 + (i === 2 ? -0.2 : 0), 1.85));
  return {
    group: g,
    cam: [ck(0, [1.6, 0.9, 15.4], [0.7, 0, 0], 32, 0.4, 0.09), ck(tTk - st, [1.2, 1.4, 13.6], [0.5, 0.2, 0], 30, 0.4, 0.09), ck(T.start(2) - st, [0.6, 1.5, 12.6], [0.3, 0.3, 0], 30, 0, 0.09)],
    update: (l, abs) => {
      const x = 0.4 + (abs - st) * 0.1; win.position.x = x; sc2.set({ lineK: ramp(abs, tTk - 0.2, tTk + 0.9), wx: x, mode: "plain" });
      L.forEach((q, i) => { fade(q, ramp(abs, tPi + i * 0.25 - 0.3, tPi + i * 0.25)); q.position.x = x - 0.7 + i * 0.7 + (i === 2 ? -0.2 : 0) + (1 - ramp(abs, tPi + i * 0.25 - 0.3, tPi + i * 0.25 + 0.3)) * 0.0; q.position.y = 1.85 - (1 - ramp(abs, tPi - 0.3 + i * 0.25, tPi + 0.4 + i * 0.25)) * -0.3; });
      m.update(abs); void l;
    },
  };
}
/** 3: three groups inside the window, one shared gauge. */
function shot3(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const tQ = fw(T, "question", 0, { sent: 2, f: 0.3 }).s, tE = fw(T, "earlier", 0, { sent: 2, f: 0.55 }).s, tR = fw(T, "reply", 0, { sent: 2, f: 0.9 }).s, tS3 = T.sentence(3).s;
  const x0 = 0.4 + (T.start(2) - T.start(1)) * 0.1 + 0.6;
  const tq = mkLab(g, "question", 0.15, chipLab("#7eb0ff"), x0 + 0.2, 1.7), te = mkLab(g, "earlier messages", 0.15, chipLab("#ae9de9"), x0 - 1.0, 1.95), tr = mkLab(g, "reply", 0.15, chipLab("#7fe8c0"), x0 + 1.3, 1.7);
  const gb = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.2, 0.1), new THREE.MeshPhysicalMaterial({ color: col("#1a1230"), metalness: 0.6, roughness: 0.2, clearcoat: 1 })); gb.position.set(x0, -1.95, 0.4); g.add(gb);
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.09), beam("#7eb0ff", 1, false)), f2 = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.09), beam("#7fe8c0", 1, false)); g.add(f1, f2);
  const gl = mkLab(g, "one shared limit", 0.14, { color: "#d9ceff", font: mono, weight: 700 }, x0, -2.35);
  return {
    group: g,
    cam: [ck(0, [x0 + 0.6, 1.5, 11.5], [x0 + 0.2, 0.2, 0], 30, 0.4, 0.09), ck(T.start(3) - st, [x0 + 0.1, 0.9, 13.6], [x0, -0.1, 0], 30, 0.3, 0.09), ck(T.start(4) - st, [x0, 0.7, 14.2], [x0, -0.1, 0], 30, 0, 0.09)],
    update: (l, abs) => {
      win.position.x = x0; sc2.set({ lineK: 1, wx: x0, mode: "groups" });
      fade(tq, ramp(abs, tQ - 0.1, tQ + 0.2)); fade(te, ramp(abs, tE - 0.1, tE + 0.2)); fade(tr, ramp(abs, tR - 0.1, tR + 0.2));
      const p = 0.38 * ramp(abs, tS3, tS3 + 1.0) + 0.0, r = 0.42 * ramp(abs, tS3 + 0.8, tS3 + 2.4); const w1 = 3.0 * p, w2 = 3.0 * r;
      f1.scale.x = Math.max(0.001, w1); f1.position.set(x0 - 1.5 + w1 / 2, -1.95, 0.46); f2.scale.x = Math.max(0.001, w2); f2.position.set(x0 - 1.5 + w1 + w2 / 2, -1.95, 0.46);
      f1.visible = w1 > 0.01; f2.visible = w2 > 0.01; fade(gb, ramp(abs, tS3 - 0.3, tS3 + 0.1)); fade(gl, ramp(abs, tS3 + 0.2, tS3 + 0.6));
      m.update(abs); void l;
    },
  };
}
/** 4: window slides right; the oldest tokens fall off the left, go dark and sink. */
function shot4(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const tS4 = T.sentence(4).s, tS5 = T.sentence(5).s; const x0 = 1.9;
  const wx = (a: number) => x0 + 5.4 * ramp(a, tS4 + 0.1, tS4 + 4.4) + 1.2 * ramp(a, tS5, tS5 + 4);
  const tFor = fw(T, "never", 0, { sent: 5, f: 0.6 }).s;
  const nv = mkLab(g, "never seen again", 0.2, { color: "#d9ceff", font: mono, weight: 700, bg: "rgba(10,7,22,.7)" }, 0, 0);
  return {
    group: g,
    cam: [...follow(st, T.start(4), T.start(6), 14, wx, (t, x) => ck(t, [x - 0.7 - 0.4 * Math.min(1, t / 6), 1.2, 15.2], [x - 0.5, -0.3, 0], 32, t === 0 ? 0.5 : 0.7, 0.09))],
    update: (l, abs) => {
      const x = wx(abs); win.position.x = x; sc2.set({ lineK: 1, wx: x, mode: "fall" });
      nv.position.set(x - 2.9, -0.3, 0.4); fade(nv, ramp(abs, tFor - 0.1, tFor + 0.3) * 0.95);
      m.update(abs); void l;
    },
  };
}
/** 5: an instruction chip slips out of the window and fades. */
function shot5(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const tS6 = T.sentence(6).s; const tQ = fw(T, "quietly", 0, { sent: 6, f: 0.75 }).s;
  const kp = sc2.keyPos(); const x0 = kp.x + 0.2;
  const wx = (a: number) => x0 + 3.9 * ramp(a, tQ - 0.9, tQ + 1.6);
  const lb = mkLab(g, "instruction", 0.15, chipLab("#ffd37a"), kp.x, kp.y + 0.55);
  return {
    group: g,
    cam: follow(st, T.start(6), T.start(7), 8, wx, (t, x) => ck(t, [x - 0.1, 1.3, 13.6], [x - 0.9, 0.3, 0], 30, t === 0 ? 0.4 : 0.6, 0.09)),
    update: (l, abs) => {
      const x = wx(abs); win.position.x = x; const out = ramp(abs, tQ + 0.2, tQ + 1.6);
      sc2.set({ lineK: 1, wx: x, mode: "fall", keyBright: ramp(abs, tS6 + 0.2, tS6 + 0.8), keyOut: out });
      lb.position.set(kp.x, kp.y + 0.55 - out * 0.7, 0.45); fade(lb, ramp(abs, tS6 + 0.5, tS6 + 1.0) * (1 - ramp(abs, tQ + 0.9, tQ + 1.8)));
      m.update(abs); void l;
    },
  };
}
/** 6: the key chip is placed in the window and stamped again near the right edge; calm hold. */
function shot6(ctx: ShotCtx, st: number): ShotInstance {
  const { g, sc2, win, m } = base(ctx); const { T } = ctx;
  const tS7 = T.sentence(7).s, tS8 = T.sentence(8).s, tRp = fw(T, "repeat", 0, { sent: 7, f: 0.7 }).s; const x0 = 4.0;
  const mkKey = (t: string) => { const q = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.14), new THREE.MeshPhysicalMaterial({ color: col("#ffd37a"), emissive: col("#ffb040"), emissiveIntensity: 1.2, metalness: 0.2, roughness: 0.25, clearcoat: 1, envMap: ctx.env })); q.add(b); const l = label(t, 0.14, { color: "#2a1608", weight: 900, font: mono }); l.position.z = 0.09; q.add(l); const h = halo("#ffb040", 2.6, 0.7); h.position.z = -0.1; q.add(h); g.add(q); return q; };
  const k1 = mkKey("instruction"), k2 = mkKey("instruction"); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 48), beam("#ffd37a", 0.9)); g.add(ring);
  return {
    group: g,
    cam: [ck(0, [x0 + 0.4, 1.2, 14.8], [x0, 0, 0], 32, 0.4, 0.09), ck(tRp - st, [x0 + 0.2, 0.9, 13.0], [x0 + 0.1, 0, 0], 30, 0.4, 0.09), ck(tS8 - st + 0.8, [x0, 0.5, 11.2], [x0, 0, 0], 30, 0.1, 0.09), ck(T.total - st, [x0, 0.4, 10.8], [x0, 0, 0], 30, 0, 0.09)],
    update: (l, abs) => {
      win.position.x = x0; const dim = ramp(abs, tS8, tS8 + 1.2); sc2.set({ lineK: 1, wx: x0, mode: "fall", dim: 0.1 + dim * 0.9 });
      const u = ramp(abs, tS7 + 0.5, tS7 + 1.6); k1.position.set(x0 - 3.6 * (1 - u), 0.2 * (1 - u), 0.4); k1.scale.setScalar(0.85 + 0.15 * u); fade(k1, ramp(abs, tS7 + 0.3, tS7 + 0.7));
      const s = ramp(abs, tRp, tRp + 0.35); k2.position.set(x0 + 1.15, -0.9 + (1 - s) * 0.5, 0.4); k2.scale.setScalar(0.6 + 0.3 * s); fade(k2, s);
      const r = inv(tRp, tRp + 0.9, abs); ring.position.set(x0 + 1.15, -0.9, 0.4); ring.scale.setScalar(0.4 + r * 2.0); fade(ring, r > 0 && r < 1 ? 1 - r : 0);
      m.update(abs); void l;
    },
  };
}

export const film: FilmDef = {
  id: "s015", date: "2027-01-15", slug: "The-Context-Window", title: sc.title, format: "short", accent: C.orange, script: sc, timing,
  music: () => ({ bpm: 84, root: 40, mode: "dorian", seed: 15, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => {
    const S = (i: number) => T.start(i);
    return [
      { id: "window", start: 0, end: S(1), build: (c) => shot1(c, 0) },
      { id: "tokens", start: S(1), end: S(2), trans: "pulse", build: (c) => shot2(c, S(1)) },
      { id: "groups", start: S(2), end: S(4), trans: "whip", build: (c) => shot3(c, S(2)) },
      { id: "slide", start: S(4), end: S(6), trans: "flash", build: (c) => shot4(c, S(4)) },
      { id: "slip", start: S(6), end: S(7), trans: "dip", build: (c) => shot5(c, S(6)) },
      { id: "keep", start: S(7), end: T.total, trans: "whip", build: (c) => shot6(c, S(7)) },
    ];
  },
  overlay: ({ t, T, fmt }) => {
    const s = (i: number) => T.sentence(i); const w = (n: string, sent: number, f = 0.5) => fw(T, n, 0, { sent, f });
    const k = (a: number, b: number, text: string, o: Partial<Parameters<typeof Kin>[0]> = {}) => <Kin key={text} t={t} a={a} b={b} text={text} top={150} size={fmt.portrait ? 132 : 96} accent={C.orange} {...o} />;
    return <>
      {k(w("window", 0, 0.5).s - 0.1, s(0).e + 0.5, "Window")}
      {k(w("tokens", 1, 0.45).s - 0.05, s(1).e + 0.3, "Tokens")}
      {k(w("share", 3, 0.6).s - 0.1, s(3).e + 0.4, "Shared")}
      {k(w("slides", 4, 0.6).s - 0.1, s(4).e + 0.3, "Slides out")}
      {k(w("never", 5, 0.6).s - 0.2, s(5).e + 0.4, "Never seen")}
      {k(w("quietly", 6, 0.75).s - 0.15, s(6).e + 0.3, "Quietly lost")}
      {k(w("repeat", 7, 0.7).s - 0.15, s(7).e + 0.5, "Repeat it")}
      {k(s(8).s + 0.2, s(8).e + 0.2, "Right thing inside", { size: 96, dot: false, color: "#d9ceff" })}
    </>;
  },
};
void WIN_H;
