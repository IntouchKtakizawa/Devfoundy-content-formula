import React from "react";
import * as THREE from "three";
import { C } from "../../components/brand/tokens";
import { easeOutBack, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { backdrop, blobShadow, fade, kin, orb } from "../kit/props/film-b-common";
import { Ring, WedgePose, makeTomato } from "../kit/props/film-b-pomodoro";
import script from "../scripts/s006.json";

const ACCENT = C.orange;
const INK = "#2a1a12";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const RC = 1.75; // ring centre height above the floor

/** key moments, all anchored to the narration */
const K = (T: Timeline) => ({
  grabbed: T.find("grabbed").s,
  pomodoro: T.find("pomodoro").s,
  tech: T.find("technique").s - 0.3,
  cons0: T.find("twentyfive").s, cons1: T.find("work").e,
  small: T.find("five").s - 0.25,
  relight: T.start(5),
  hi0: T.find("small").s,
  day: T.find("whole").s,
  one: T.find("one block").s,
  ding: T.find("ding").s,
  rest: T.start(7) + 0.7,
});

function lights(g: THREE.Group, rim = ACCENT, warm = 1) {
  g.add(new THREE.HemisphereLight(0xfff0dc, 0x6b4129, 0.8 * warm));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.4 * warm); key.position.set(4, 9, 7); g.add(key);
  const r = new THREE.PointLight(new THREE.Color(rim), 28, 40, 1.5); r.position.set(-5, 3.5, -4); g.add(r);
  const f = new THREE.PointLight(0xffc9a0, 14, 40, 1.6); f.position.set(5, 2, 4); g.add(f);
}
function studio(ctx: ShotCtx, dark = false) {
  const g = new THREE.Group();
  g.add(backdrop(dark ? [[0, "#1b100b"], [0.5, "#3a2216"], [0.52, "#2a170e"], [1, "#0e0805"]] : [[0, "#fbefd8"], [0.45, "#ecd2ac"], [0.5, "#a97852"], [1, "#2a160c"]]));
  const fl = new THREE.Mesh(new THREE.CircleGeometry(70, 64), new THREE.MeshStandardMaterial({ color: dark ? "#3b2418" : "#7a4d33", roughness: 0.38, metalness: 0.08, envMap: ctx.env, envMapIntensity: 0.6 }));
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  lights(g, ACCENT, dark ? 0.55 : 1);
  return g;
}
const mkRing = (ctx: ShotCtx) => new Ring({ n: 25, inner: 0.68, outer: 1.18, depth: 0.24, color: "#fb633e", emissive: "#ff4f1f", env: ctx.env, seed: 3 }, -RC);
const mkSmall = (ctx: ShotCtx) => new Ring({ n: 5, inner: 0.3, outer: 0.54, depth: 0.15, color: "#ffb482", emissive: "#ff7a3a", env: ctx.env, seed: 9, gap: 0.8 }, -RC);

/** big-ring pose over time (consume -> relight -> lift -> cascade -> rest) */
function bigPose(k: ReturnType<typeof K>, abs: number, o: { ghost?: number; appear?: boolean } = {}): (i: number) => WedgePose {
  return (i) => {
    const a = o.appear ? easeOutExpo(inv(k.tech + i * 0.04, k.tech + i * 0.04 + 0.9, abs)) : 1;
    const cc = smooth(inv(k.cons0 + ((k.cons1 - k.cons0) * i) / 25, k.cons0 + ((k.cons1 - k.cons0) * i) / 25 + 0.3, abs));
    const rl = easeOutCubic(inv(k.relight + i * 0.015, k.relight + i * 0.015 + 0.5, abs));
    const consumed = cc * (1 - rl);
    const liftF = smooth(inv(k.hi0, k.hi0 + 0.5, abs)) * (1 - smooth(inv(k.day - 0.1, k.day + 0.3, abs)));
    const liftG = smooth(inv(k.one, k.one + 0.5, abs));
    const lift = i === 0 ? Math.max(liftF, liftG) : 0;
    const order = (i + 24) % 25; const fall = inv(k.ding + order * 0.05, k.ding + order * 0.05 + 0.85, abs);
    const rest = smooth(inv(k.rest + order * 0.02, k.rest + order * 0.02 + 1.5, abs));
    const dimOthers = Math.max(liftF, liftG) * (1 - fall);
    return { appear: a, consumed, lift, fall, rest, dimOthers: i === 0 ? 0 : dimOthers, glow: o.ghost !== undefined ? 0.5 : 1, op: o.ghost ?? 1 };
  };
}
function smallPose(k: ReturnType<typeof K>, abs: number, op = 1): (i: number) => WedgePose {
  return (i) => ({ appear: easeOutBack(inv(k.small + i * 0.07, k.small + i * 0.07 + 0.6, abs), 1.6), glow: 0.8 + 0.25 * Math.sin(abs * 3 + i * 0.5), op });
}

function tomatoRig(ctx: ShotCtx) {
  const tm = makeTomato(ctx.env); const wrap = new THREE.Group(); wrap.add(tm.group);
  const sh = blobShadow(3.2, 3.2, 0.55); wrap.add(sh);
  tm.group.position.y = 0.92; sh.position.y = 0.01; return { wrap, tm, sh };
}

/** 1: tomato timer reveal with the 25-wedge ring faint behind */
function shotTomato(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx); const { wrap, tm } = tomatoRig(ctx); wrap.position.x = -0.15; g.add(wrap);
    const ring = mkRing(ctx), small = mkSmall(ctx); ring.group.position.set(1.7, RC + 0.3, -3.4); ring.group.scale.setScalar(1.25); g.add(ring.group);
    const halo = glowSprite("#ffb482", 9, 0.35); halo.position.set(0, 2, -2); g.add(halo); void small;
    const m = motes(120, [14, 8, 14], "#ffd9b8", 5, 0.05); m.points.position.y = 2.5; g.add(m.points);
    return {
      group: g,
      cam: [orb([0, 1.1, 0], 10.6, 0.5, 0.1, { t: 0, frac: 0.47 }), orb([0, 1.1, 0], 8.6, -0.05, 0.14, { t: 4.4, frac: 0.47, v: 0.3 })],
      update: (t, abs) => {
        const e = easeOutBack(inv(0, 0.9, t), 1.3); wrap.scale.setScalar(Math.max(0.001, e)); wrap.rotation.y = Math.sin(t * 0.9) * 0.18 - 0.1;
        tm.setMinutes(25 - Math.floor(t * 1.2) * 0.0); tm.group.position.y = 0.92 + Math.sin(t * 2.2) * 0.012;
        ring.apply(bigPose(k, abs, { ghost: 0.3 * smooth(inv(0.3, 1.4, t)) })); ring.group.rotation.y = -0.35 + t * 0.05; m.update(abs);
      },
    };
  };
}

/** 2: cluttered, restless study desk, slow orbit */
function shotDesk(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx, true);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.25, 4), new THREE.MeshStandardMaterial({ color: "#5a3722", roughness: 0.42, metalness: 0.05, envMap: ctx.env, envMapIntensity: 0.7 })); desk.position.y = -0.125; g.add(desk);
    const std = (c: string, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05, envMap: ctx.env, envMapIntensity: 0.6 });
    // book stacks
    const cols = ["#3339a9", "#e0b48c", "#f7f2e4", "#7a3a2a", "#2d6a5a"];
    const books = new THREE.Group(); books.position.set(-1.9, 0, -0.3);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5 - i * 0.05, 0.22, 1.0), std(cols[i], 0.6)); b.position.set((i % 2) * 0.12, 0.11 + i * 0.22, 0); b.rotation.y = (i - 2) * 0.12; books.add(b); }
    g.add(books);
    // laptop
    const lap = new THREE.Group(); lap.position.set(0.55, 0, -0.5); lap.rotation.y = -0.22;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 1.25), std("#8a8c93", 0.3)); base.position.y = 0.04; lap.add(base);
    const lid = new THREE.Group(); lid.position.set(0, 0.07, -0.6); lid.rotation.x = -0.28; lap.add(lid);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 0.05), std("#767880", 0.3)); back.position.y = 0.62; lid.add(back);
    const scrMat = new THREE.MeshBasicMaterial({ color: "#7aa2ff", toneMapped: false }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.1), scrMat); scr.position.set(0, 0.62, 0.03); lid.add(scr);
    g.add(lap);
    // mug
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.5, 32), std("#f7f2e4", 0.25)); mug.position.set(2.1, 0.25, 0.6); g.add(mug);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 12, 24, Math.PI), std("#f7f2e4", 0.25)); handle.position.set(2.38, 0.27, 0.6); handle.rotation.z = -Math.PI / 2; g.add(handle);
    // lamp
    const lamp = new THREE.Group(); lamp.position.set(-2.8, 0, 0.9);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.12, 24), std("#222", 0.3)); lb.position.y = 0.06; lamp.add(lb);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 10), std("#2a2a2a", 0.3)); arm.position.set(0.15, 1.0, 0); arm.rotation.z = -0.15; lamp.add(arm);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.5, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#d4431f", roughness: 0.4, side: THREE.DoubleSide, emissive: "#ff7a3a", emissiveIntensity: 0.6 })); shade.position.set(0.5, 2.0, 0); shade.rotation.z = 0.5; lamp.add(shade);
    const bulb = glowSprite("#ffcf8a", 3.2, 0.8); bulb.position.set(0.55, 1.85, 0); lamp.add(bulb);
    const pl = new THREE.PointLight(0xffb060, 40, 18, 1.5); pl.position.set(0.55, 1.8, 0.2); lamp.add(pl); g.add(lamp);
    // restless paper scraps drifting up
    const r = mulberry32(31); const papers: { m: THREE.Mesh; x: number; z: number; ph: number; sp: number }[] = [];
    for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.72), new THREE.MeshStandardMaterial({ color: "#f3ead6", roughness: 0.8, side: THREE.DoubleSide, envMap: ctx.env, envMapIntensity: 0.4 })); const o = { m: p, x: (r() - 0.5) * 6, z: (r() - 0.5) * 3, ph: r() * 10, sp: 0.2 + r() * 0.35 }; if (i < 5) { p.position.set(o.x * 0.6, 0.015 + i * 0.012, o.z * 0.7); p.rotation.set(-Math.PI / 2, 0, r() * 6); o.sp = 0; } papers.push(o); g.add(p); }
    const ring = mkRing(ctx); ring.group.position.set(1.2, RC + 1.4, -4.2); ring.group.scale.setScalar(1.5); g.add(ring.group);
    const m = motes(220, [12, 7, 9], "#ffa860", 17, 0.06); m.points.position.set(0, 3, 0); g.add(m.points);
    const tag = new THREE.Group(); g.add(tag);
    return {
      group: g,
      cam: [orb([0, 1.0, 0], 10.4, -1.0, 0.34, { t: 0, frac: 0.47 }), orb([0, 1.0, 0], 8.4, -0.15, 0.26, { t: 3.4, frac: 0.47 }), orb([0, 1.0, 0], 8.0, 0.55, 0.2, { t: 6.8, frac: 0.47, v: 0.6 })],
      update: (t, abs) => {
        const fl = 0.75 + 0.18 * Math.sin(abs * 7.3) + 0.12 * Math.sin(abs * 13.1 + 1.7) + 0.08 * Math.sin(abs * 23);
        pl.intensity = 40 * fl; bulb.material.opacity = 0.55 * fl; scrMat.color.setHSL(0.6 + 0.02 * Math.sin(abs * 3), 0.7, 0.55 + 0.1 * Math.sin(abs * 9.7) * Math.sin(abs * 2.1));
        papers.forEach((p, i) => { if (p.sp === 0) return; const u = ((abs * p.sp + p.ph) % 4) / 4; p.m.position.set(p.x + Math.sin(abs * 0.8 + p.ph) * 0.4, 0.4 + u * 4.5, p.z - 0.5); p.m.rotation.set(abs * 0.6 + p.ph, abs * 0.9, abs * 0.4 + i); (p.m.material as THREE.MeshStandardMaterial).opacity = 1; });
        ring.apply(bigPose(k, abs, { ghost: 0.22 })); ring.group.rotation.y = 0.4 + t * 0.07; m.update(abs);
        void tag;
      },
    };
  };
}

/** 3: close-up, the timer is grabbed and set down; dial ticks */
function shotGrab(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx); const { wrap, tm } = tomatoRig(ctx); g.add(wrap);
    const halo = glowSprite("#ffb482", 8, 0.3); halo.position.set(0, 1.5, -2); g.add(halo);
    const m = motes(90, [10, 6, 10], "#ffd9b8", 8, 0.045); m.points.position.y = 2; g.add(m.points);
    const land = k.grabbed + 0.25;
    return {
      group: g,
      cam: [orb([0, 1.0, 0], 9.0, 0.6, 0.14, { t: 0, frac: 0.472 }), orb([0, 1.0, 0], 7.2, 0.1, 0.1, { t: 3.2, frac: 0.472, v: 0.4 })],
      update: (t, abs) => {
        const u = inv(land - 0.9, land, abs); const e = easeOutCubic(u);
        wrap.position.set((1 - e) * 4.2, Math.sin(Math.min(1, u) * Math.PI) * 2.2, (1 - e) * 1.5);
        const sq = u >= 1 ? Math.max(0, 1 - (abs - land) * 3) * Math.sin((abs - land) * 28) * 0.07 : 0;
        wrap.scale.set(1 + sq, 1 - sq, 1 + sq); wrap.rotation.set(0, (1 - e) * 3.4 + Math.sin(abs * 0.8) * 0.12 - 0.15, (1 - e) * 0.6);
        tm.setMinutes(25 - Math.floor(Math.max(0, abs - land) * 4) * 0.5);
        m.update(abs);
      },
    };
  };
}

/** 4: Pomodoro = tomato; the timer dissolves into the ring clock */
function shotMorph(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx); const { wrap, tm, sh } = tomatoRig(ctx); g.add(wrap);
    const ring = mkRing(ctx); ring.group.position.set(0, RC, 0); g.add(ring.group);
    const glo = glowSprite("#ffb482", 7, 0.0); glo.position.set(0, RC, -0.6); g.add(glo);
    const m = motes(140, [10, 8, 10], "#ffd9b8", 12, 0.05); m.points.position.y = 2; g.add(m.points);
    return {
      group: g,
      cam: [orb([0, 1.4, 0], 11.5, -0.35, 0.12, { t: 0, frac: 0.47 }), orb([0, RC, 0], 10.5, 0.0, 0.1, { t: 5, frac: 0.47, v: 0.4 })],
      update: (t, abs) => {
        const mo = smooth(inv(k.tech - 0.1, k.tech + 0.9, abs));
        wrap.position.y = mo * (RC - 0.9) * 1.0; wrap.scale.setScalar(Math.max(0.0001, 1 - smooth(inv(k.tech + 0.1, k.tech + 1.1, abs))));
        wrap.rotation.y = abs * 0.9 * (0.3 + mo * 2) - 0.4; sh.visible = mo < 0.5; tm.setMinutes(25);
        ring.apply(bigPose(k, abs, { appear: true })); ring.group.rotation.y = Math.sin(abs * 0.5) * 0.1;
        glo.material.opacity = 0.5 * Math.sin(Math.PI * smooth(inv(k.tech - 0.2, k.tech + 1.6, abs))); m.update(abs);
      },
    };
  };
}

/** 5+6: 25 wedges consumed, five-minute ring ignites, then one wedge lifted as "the block" */
function shotRings(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx);
    const ring = mkRing(ctx); ring.group.position.set(-0.25, RC, 0); g.add(ring.group);
    const small = mkSmall(ctx); small.group.position.set(1.45, RC - 1.15, 0.9); g.add(small.group);
    const sh = blobShadow(4.2, 4.2, 0.4); sh.position.x = -0.25; g.add(sh);
    const halo = glowSprite("#ff9a62", 8, 0.28); halo.position.set(-0.25, RC, -1.4); g.add(halo);
    const sg = glowSprite("#ffb482", 3.4, 0); sg.position.copy(small.group.position); sg.position.z -= 0.3; g.add(sg);
    const m = motes(150, [12, 8, 10], "#ffd9b8", 22, 0.05); m.points.position.y = 2; g.add(m.points);
    const L = (x: number) => x - T.start(4);
    return {
      group: g,
      cam: [orb([0, RC - 0.2, 0], 13.5, -0.55, 0.1, { t: 0, frac: 0.47 }), orb([0, RC - 0.2, 0], 12, 0.0, 0.12, { t: L(k.relight), frac: 0.47, v: 0.5 }), orb([0, RC - 0.3, 0], 10.2, 0.62, 0.08, { t: L(k.day) - 0.1, frac: 0.47, v: 0.5 })],
      update: (t, abs) => {
        ring.apply(bigPose(k, abs)); ring.group.rotation.y = Math.sin(abs * 0.45) * 0.2;
        small.apply(smallPose(k, abs)); small.group.rotation.y = abs * 0.5; small.group.rotation.z = Math.sin(abs * 0.7) * 0.1;
        sg.material.opacity = 0.7 * smooth(inv(k.small, k.small + 0.8, abs)) * (0.8 + 0.2 * Math.sin(abs * 3)); m.update(abs);
      },
    };
  };
}

/** 7: a whole day of blocks collapses to one block; snap-zoom at the ding, wedges fall away one by one */
function shotDing(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx);
    const ring = mkRing(ctx); ring.group.position.set(0, RC, 0); g.add(ring.group);
    const day = new THREE.Group(); g.add(day);
    for (let i = 1; i <= 8; i++) {
      const rg = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.2, 16, 64), new THREE.MeshStandardMaterial({ color: "#fb633e", roughness: 0.4, emissive: "#ff4f1f", emissiveIntensity: 0.5, transparent: true, opacity: 0.5, envMap: ctx.env }));
      rg.position.set(((i % 3) - 1) * 0.9, RC + (i % 2 ? 0.2 : -0.1), -i * 2.6); day.add(rg);
    }
    const sh = blobShadow(4.6, 4.6, 0.4); g.add(sh);
    const flash = glowSprite("#ffd9b8", 14, 0); flash.position.set(0, RC, 0.8); g.add(flash);
    const m = motes(150, [12, 8, 12], "#ffd9b8", 41, 0.05); m.points.position.y = 2; g.add(m.points);
    const s0 = T.start(6); const L = (x: number) => x - s0;
    return {
      group: g,
      cam: [
        orb([0, RC, -1.5], 18, 0.3, 0.2, { t: 0, frac: 0.47 }),
        orb([0, RC, 0], 13.5, -0.12, 0.12, { t: L(k.one) + 0.2, frac: 0.47, v: 0.5 }),
        orb([0, RC, 0], 12.8, 0.02, 0.1, { t: L(k.ding) - 0.35, frac: 0.47, v: 0.1 }),
        orb([0, RC, 0], 8.8, 0.0, 0.06, { t: L(k.ding) + 0.05, frac: 0.47, v: 0.2, fov: 25 }),
        orb([0, RC, 0], 11, 0.08, 0.14, { t: L(T.start(7)) + 0.1, frac: 0.47, v: 0.2 }),
      ],
      update: (t, abs) => {
        ring.apply(bigPose(k, abs)); ring.group.rotation.y = Math.sin(abs * 0.4) * 0.12;
        const dk = smooth(inv(k.day, k.day + 0.9, abs)) * (1 - smooth(inv(k.one - 0.1, k.one + 0.45, abs)));
        fade(day, 0.65 * dk); day.children.forEach((c, i) => { c.rotation.y = abs * 0.2 + i; c.position.y = RC + Math.sin(abs * 0.9 + i) * 0.15; });
        sh.visible = abs > k.ding + 1.4;
        flash.material.opacity = 0.55 * Math.exp(-Math.pow((abs - k.ding) * 5, 2)); m.update(abs);
      },
    };
  };
}

/** 8: rest. The ring lies flat, the five-minute ring glows above it. Calm. */
function shotRest(T: Timeline) {
  const k = K(T);
  return (ctx: ShotCtx): ShotInstance => {
    const g = studio(ctx);
    const ring = mkRing(ctx); ring.group.position.set(0, RC, 0); g.add(ring.group);
    const small = mkSmall(ctx); small.group.position.set(0, 2.55, 0); g.add(small.group);
    const sg = glowSprite("#ffb482", 4, 0.0); sg.position.set(0, 2.55, -0.5); g.add(sg);
    const pool = glowSprite("#ff9a62", 7, 0.0); pool.position.set(0, 0.5, 0); g.add(pool);
    const m = motes(120, [10, 7, 10], "#ffd9b8", 52, 0.045); m.points.position.y = 2; g.add(m.points);
    return {
      group: g,
      cam: [orb([0, 1.3, 0], 10.8, 0.2, 0.2, { t: 0, frac: 0.47 }), orb([0, 1.3, 0], 12, -0.1, 0.34, { t: 5.6, frac: 0.47, v: 0 })],
      update: (t, abs) => {
        ring.apply(bigPose(k, abs)); small.apply(smallPose(k, abs)); small.group.rotation.y = abs * 0.35;
        const r = smooth(inv(k.rest, k.rest + 1.8, abs)); small.group.position.y = 2.55 + Math.sin(abs * 0.9) * 0.05;
        sg.material.opacity = 0.3 * r; pool.material.opacity = 0.35 * r; m.update(abs);
      },
    };
  };
}

export const film: FilmDef = {
  id: "s006", date: "2027-01-06", slug: "Twenty-Five-Minutes-On-Five-Off", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 43, mode: "major", seed: 206, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "tomato", start: 0, end: T.start(1), build: shotTomato(T) },
    { id: "desk", start: T.start(1), end: T.start(2), trans: "dip", build: shotDesk(T) },
    { id: "grab", start: T.start(2), end: T.start(3), trans: "whip", build: shotGrab(T) },
    { id: "morph", start: T.start(3), end: T.start(4), trans: "pulse", build: shotMorph(T) },
    { id: "rings", start: T.start(4), end: T.start(6), trans: "cut", build: shotRings(T) },
    { id: "ding", start: T.start(6), end: T.start(7), trans: "flash", build: shotDing(T) },
    { id: "rest", start: T.start(7), end: T.total, trans: "dip", build: shotRest(T) },
  ],
  overlay: ({ t, T }) => {
    const k = K(T); const dark = (t >= T.start(1) && t < T.start(2)) || t >= T.start(7);
    const o = { color: dark ? C.cream : INK, shadow: dark ? undefined : "0 2px 0 rgba(255,255,255,.35), 0 8px 30px rgba(255,255,255,.2)" };
    const s = (i: number) => T.sentence(i);
    const rest = T.sentence(7);
    return (
      <>
        {kin(t, "*Tomato*\ntimer", s(0).s + 0.7, s(0).e, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "a" })}
        {kin(t, "Struggling\nto *focus*", T.find("struggled").s - 0.1, s(1).e + 0.2, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "b", size: 112 })}
        {kin(t, "Kitchen *timer*", k.grabbed - 0.2, s(2).e + 0.2, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "c", size: 112 })}
        {kin(t, "*Pomodoro*\n= tomato", k.pomodoro - 0.1, s(3).e - 0.7, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "d" })}
        {kin(t, "*25* on\n*5* off", T.find("twentyfive").s - 0.15, s(4).e + 0.1, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "e" })}
        {kin(t, "Not the number.\n*A small block*", s(5).s + 0.1, s(5).e + 0.2, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "f", size: 100 })}
        {kin(t, "One *block.*\nThen a *ding.*", T.sentence(6).s, k.ding + 0.5, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "g", size: 112 })}
        {kin(t, "A *real* break", rest.s + 0.3, rest.e + 0.4, { ...o, accent: dark ? ACCENT : "#d4300c", top: 150, key: "h", size: 112 })}
      </>
    );
  },
};
void lerp;
