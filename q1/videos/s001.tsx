import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { easeOutCubic, easeOutExpo, inv, smooth, win } from "../../components/core/math";
import { drawEditor, drawGraphPanel, drawMark, drawTerminal, drawTokens, rr } from "../../components/scene/ui";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance } from "../kit/types";
import { getTiming } from "../kit/timing";
import { addLights, floor, glowSprite, motes, panel, col } from "../kit/stage";
import script from "../scripts/s001.json";

const ACCENT = C.orange;
const sc = script as unknown as Script;
const timing = getTiming(sc);

const CODE = `function greet(name) {
  return "Hello, " + name;
}

const screen = render(
  <Card title="Hello">
    <Button>Tap</Button>
  </Card>
);`;

/** Shot 1: a blank file floats in the void, cursor blinking. */
function emptyFile(ctx: ShotCtx): ShotInstance {
  const g = new THREE.Group(); addLights(g, ACCENT);
  g.add(floor(ctx.env, -2.2));
  const p = panel(ctx, 3.2, [960, 1240], (c, t) => {
    c.fillStyle = "#fbf9f2"; rr(c, 0, 0, 960, 1240, 34); c.fill();
    c.fillStyle = "#d9d5c8"; c.fillRect(70, 96, 220, 12);
    c.font = `500 44px ${FONT_MONO}`; c.fillStyle = "#cbc7bc"; c.fillText("untitled.js", 70, 200);
    const on = Math.floor(t * 2.2) % 2 === 0; if (on) { c.fillStyle = C.orange; c.fillRect(74, 290, 20, 56); }
  }, { glow: ACCENT, radius: 34 });
  p.group.position.set(0, 0.35, 0); g.add(p.group);
  const m = motes(160, [14, 8, 14], "#8e92ff", 5, 0.06); m.points.position.y = 1; g.add(m.points);
  const halo = glowSprite(ACCENT, 7, 0.28); halo.position.set(0, 0.3, -0.6); g.add(halo);
  const P = ctx.fmt.portrait; const d = P ? 11 : 7.2;
  return {
    group: g,
    cam: [{ t: 0, p: [0.9, 0.6, d + 2.2], l: [0, 0.3, 0], fov: P ? 34 : 28, v: 0.8 }, { t: 3.2, p: [-0.4, 0.45, d - 0.8], l: [0, 0.35, 0], fov: P ? 34 : 28, v: 0 }, { t: 12, p: [-0.4, 0.4, d - 1.2], l: [0, 0.35, 0], fov: P ? 34 : 28, v: 0 }],
    update: (t: number, abs: number) => { p.paint(t); p.setOpacity(smooth(inv(0, 0.5, t))); p.group.rotation.y = Math.sin(t * 0.5) * 0.12; p.group.position.y = 0.35 + Math.sin(t * 0.8) * 0.08; m.update(abs); },
  };
}

/** Shot 2: code types itself in a floating editor, orbiting camera. */
function typing(ctx: ShotCtx): ShotInstance {
  const g = new THREE.Group(); addLights(g, "#8e92ff");
  g.add(floor(ctx.env, -2.4, 120, "#fb633e"));
  const P = ctx.fmt.portrait; const W = P ? 3.4 : 5.2;
  const ed = panel(ctx, W, [1280, 900], (c, t) => drawEditor(c, 1280, 900, CODE, "app.js", Math.min(1, t / 5.2)), { glow: "#8e92ff" });
  g.add(ed.group);
  const m = motes(140, [14, 8, 14], ACCENT, 9, 0.06); g.add(m.points);
  const halo = glowSprite("#8e92ff", 9, 0.3); halo.position.set(0, 0, -1); g.add(halo);
  const d = P ? 8.6 : 7.5;
  return {
    group: g,
    cam: [{ t: 0, p: [-3.2, 1.2, d], l: [0, 0, 0], fov: 30 }, { t: 3, p: [0.5, 0.5, d - 1.2], l: [0, 0, 0], fov: 30, v: 0.9 }, { t: 7, p: [3.0, 0.6, d - 0.4], l: [0, 0, 0], fov: 30, v: 0.3 }],
    update: (t: number, abs: number) => { ed.paint(t); ed.setOpacity(smooth(inv(0, 0.4, t))); ed.group.rotation.y = -0.15 + Math.sin(t * 0.4) * 0.05; m.update(abs); },
  };
}

/** Shot 3: functions become screens - a ring of app windows assembles and orbits. */
function screens(ctx: ShotCtx): ShotInstance {
  const g = new THREE.Group(); addLights(g, ACCENT);
  g.add(floor(ctx.env, -2.6));
  const P = ctx.fmt.portrait;
  const painters: [number, number, (c: CanvasRenderingContext2D, t: number) => void][] = [
    [1100, 760, (c, t) => drawEditor(c, 1100, 760, CODE, "app.js", 1)],
    [1000, 700, (c, t) => drawTerminal(c, 1000, 700, Math.min(1, t / 4))],
    [1000, 700, (c, t) => drawTokens(c, 1000, 700, Math.min(1, t / 3))],
    [1000, 700, (c, t) => drawGraphPanel(c, 1000, 700, t)],
    [900, 640, (c, t) => { c.fillStyle = "#0d0c11"; rr(c, 0, 0, 900, 640, 28); c.fill(); drawMark(c, 450, 320, 220); }],
  ];
  const ps = painters.map(([w, h, f], i) => { const p = panel(ctx, P ? 2.6 : 3.4, [w, h], f); g.add(p.group); return p; });
  const m = motes(160, [16, 9, 16], "#8e92ff", 21, 0.06); g.add(m.points);
  const R = P ? 3.2 : 4.6;
  return {
    group: g,
    cam: [{ t: 0, p: [0, 1.6, P ? 15 : 12], l: [0, 0, 0], fov: P ? 32 : 30 }, { t: 6, p: [0, 3.2, P ? 19 : 15], l: [0, 0, 0], fov: P ? 32 : 30, v: 0.4 }],
    update: (t: number, abs: number) => {
      ps.forEach((p, i) => {
        const a = (i / ps.length) * Math.PI * 2 + t * 0.35; const e = easeOutExpo(inv(i * 0.18, i * 0.18 + 0.9, t));
        p.paint(t); p.setOpacity(e);
        p.group.position.set(Math.sin(a) * R * e, Math.sin(t * 0.7 + i) * 0.25 + (P ? 0.3 : 0), Math.cos(a) * R * e - R * 0.2);
        p.group.lookAt(0, p.group.position.y, 0); p.group.rotateY(Math.PI);
      });
      m.update(abs);
    },
  };
}

/** Shot 4: the mark, settling. */
function mark(ctx: ShotCtx): ShotInstance {
  const g = new THREE.Group(); addLights(g, ACCENT);
  g.add(floor(ctx.env, -2.0, 120, "#8e92ff"));
  const P = ctx.fmt.portrait;
  const p = panel(ctx, P ? 3.4 : 3.6, [900, 900], (c) => { c.fillStyle = "#0d0c11"; rr(c, 0, 0, 900, 900, 60); c.fill(); drawMark(c, 450, 450, 520); }, { animated: false, glow: ACCENT, radius: 60 });
  g.add(p.group);
  const halo = glowSprite(ACCENT, 9, 0.35); halo.position.z = -0.5; g.add(halo);
  const m = motes(120, [12, 8, 12], "#8e92ff", 33, 0.05); g.add(m.points);
  return {
    group: g,
    cam: [{ t: 0, p: [0, 0.2, P ? 14 : 9.5], l: [0, 0, 0], fov: 30 }, { t: 5, p: [0, 0.1, P ? 11.5 : 7.8], l: [0, 0, 0], fov: 30, v: 0 }],
    update: (t: number, abs: number) => { p.paint(t); p.setOpacity(1); p.group.rotation.y = Math.sin(t * 0.6) * 0.18; m.update(abs); },
  };
}

export const film: FilmDef = {
  id: "s001", date: "2027-01-01", slug: "Every-App-Starts-Empty", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "empty", start: 0, end: T.start(2), build: emptyFile },
    { id: "typing", start: T.start(2), end: T.start(4), trans: "pulse", build: typing },
    { id: "screens", start: T.start(4), end: T.start(6), trans: "whip", build: screens },
    { id: "mark", start: T.start(6), end: T.total, trans: "flash", build: mark },
  ],
  overlay: ({ t, T, fmt }) => {
    const s = T.sentence(0); const h = T.find("one line", 0);
    const tag = (txt: string, a: number, b: number, big = false) => {
      const k = win(t, a, a + 0.25, b - 0.2, b); if (k <= 0) return null;
      return <div style={{ position: "absolute", left: 0, right: 0, top: fmt.portrait ? 300 : 120, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 900, fontSize: fmt.portrait ? 124 : 96, letterSpacing: -4, color: C.cream, opacity: k, transform: `translateY(${(1 - easeOutCubic(k)) * 30}px)`, textShadow: "0 6px 30px rgba(0,0,0,.6)" }}>{txt}<span style={{ color: ACCENT }}>.</span></div>;
    };
    return <>{tag("Empty", s.s + 0.9, s.e)}{tag("One line", h.s - 0.1, h.e + 0.3)}</>;
  },
};
