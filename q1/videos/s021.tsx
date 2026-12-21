import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { easeInCubic, easeInOutCubic, easeOutCubic, easeOutExpo, inv, lerp, mulberry32, smooth, win } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { Kin, backdrop, glowPool, labelMesh, rrect } from "../kit/props/film-d-common";
import { makePad, makePlume, makeRocket } from "../kit/props/film-d-rocket";
import script from "../scripts/s021.json";

const ACCENT = C.orange;
const sc = script as unknown as Script;
const timing = getTiming(sc);

const SKY: [number, string][] = [[0, "#060715"], [0.38, "#171641"], [0.47, "#6b3560"], [0.5, "#f0733f"], [0.52, "#3a1d2a"], [0.6, "#0e0b12"], [1, "#08070c"]];

function lights(g: THREE.Object3D) {
  g.add(new THREE.AmbientLight("#8e92ff", 0.45));
  const rim = new THREE.DirectionalLight("#ff9a5c", 2.4); rim.position.set(-6, 2, -9); g.add(rim);
  const key = new THREE.DirectionalLight("#b9c0ff", 1.3); key.position.set(5, 6, 8); g.add(key);
}

const tag = (text: string, hex: string, w = 1.5) => {
  const l = labelMesh(w, 480, 120, (c) => { c.fillStyle = "rgba(13,12,17,.72)"; rrect(c, 4, 4, 472, 112, 30); c.fill(); c.lineWidth = 5; c.strokeStyle = hex; rrect(c, 4, 4, 472, 112, 30); c.stroke(); c.font = `700 54px ${FONT_MONO}`; c.fillStyle = "#f7f2e4"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 240, 64); });
  l.repaint(0); return l;
};

/** Deterministic spark burst, positions are a pure function of tau. */
function sparks(count: number, seed: number, speed: number, hex: string, size = 0.09) {
  const rnd = mulberry32(seed); const dirs: number[] = [];
  for (let i = 0; i < count; i++) { const a = rnd() * Math.PI * 2, b = (rnd() - 0.4) * Math.PI; const s = 0.35 + rnd() * 0.65; dirs.push(Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s, Math.sin(a) * Math.cos(b) * s); }
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: hex, size, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const set = (tau: number) => {
    for (let i = 0; i < count; i++) { const k = i * 3; pos[k] = dirs[k] * speed * tau; pos[k + 1] = dirs[k + 1] * speed * tau - 2.2 * tau * tau; pos[k + 2] = dirs[k + 2] * speed * tau; }
    geo.attributes.position.needsUpdate = true; mat.opacity = tau <= 0 ? 0 : Math.max(0, 1 - tau / 2.2);
  };
  set(0); return { points: pts, set };
}

/** Twilight pad world. */
function padWorld(ctx: ShotCtx) {
  const g = new THREE.Group(); g.add(backdrop(SKY)); lights(g);
  const pad = makePad(ctx.env); g.add(pad.group);
  const dust = motes(120, [16, 8, 16], "#ffb482", 3, 0.05); dust.points.position.y = 3; g.add(dust.points);
  return { g, pad, dust };
}

/** Shot 1: pad, ignition, tilt up. */
function launchShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const w = padWorld(ctx); const S1 = T.sentence(1);
  const r = makeRocket(ctx.env, true); w.g.add(r.group); const plume = makePlume(); r.group.add(plume.group); plume.group.position.y = 0.05;
  const pool = glowPool("#ff8a3d", 8, 0.5); pool.position.y = 0.32; w.g.add(pool);
  const heat = glowSprite("#ff8a3d", 9, 0.4); heat.position.set(0, 0.9, 0.5); w.g.add(heat);
  const spk = sparks(90, 3, 2.2, "#ffd9a0", 0.07); w.g.add(spk.points);
  return {
    group: w.g,
    cam: [{ t: 0, p: [2.6, 0.35, 14], l: [0, 1.4, 0], fov: 34, v: 0.5 }, { t: S1.s - 0.12 + 0.2, p: [1.8, 0.6, 14.5], l: [0, 2.4, 0], fov: 34 }, { t: S1.s + 3.5, p: [0.8, 1.0, 18.5], l: [0, 3.2, 0], fov: 34, v: 0.2 }],
    update: (_t, abs) => {
      const ign = smooth(inv(S1.s - 0.2, S1.s + 1.4, abs)); const lift = easeInCubic(inv(S1.s + 1.2, S1.e + 0.9, abs));
      r.group.position.set(0, 0.3 + 2.4 * lift, 0); r.group.rotation.y = 0.35; r.group.scale.setScalar(0.9);
      plume.set(0.18 + 0.82 * ign, abs); (plume.group as THREE.Object3D).position.y = 0.05;
      pool.material.opacity = 0.25 + 0.5 * ign; heat.material.opacity = 0.2 + 0.5 * ign; heat.position.y = 0.9 + 2.4 * lift;
      spk.points.position.set(0, 0.5, 0); spk.set(((abs * 0.9) % 2.2) * ign);
      w.pad.lights.forEach((l, i) => { l.material.opacity = 0.55 + 0.45 * Math.sin(abs * 3 + i * 2) ; }); w.dust.update(abs);
    },
  };
}

/** Shot 2: two rockets, code block passes from small to large, value bar stretches. */
function compareShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const w = padWorld(ctx); const S2 = T.sentence(2), S3 = T.sentence(3); const larger = T.find("larger");
  const small = makeRocket(ctx.env, false), big = makeRocket(ctx.env, true);
  small.group.scale.setScalar(0.55); small.group.position.set(-1.35, 0.3, 0); big.group.scale.setScalar(0.85); big.group.position.set(1.25, 0.3, 0);
  w.g.add(small.group, big.group);
  const pl = makePlume(); big.group.add(pl.group);
  const t4 = tag("ARIANE 4", "#8e92ff", 1.25), t5 = tag("ARIANE 5", ACCENT, 1.25); t4.mesh.position.set(-1.35, -0.55, 1.8); t5.mesh.position.set(1.25, -0.55, 1.8); w.g.add(t4.mesh, t5.mesh);
  const block = labelMesh(1.3, 520, 220, (c) => { c.fillStyle = "rgba(251,99,62,.22)"; rrect(c, 8, 8, 504, 204, 36); c.fill(); c.lineWidth = 8; c.strokeStyle = "#ffb482"; rrect(c, 8, 8, 504, 204, 36); c.stroke(); c.font = `700 52px ${FONT_MONO}`; c.fillStyle = "#fff1e6"; c.fillText("guidance", 40, 92); c.fillText("{ code }", 40, 160); }); block.repaint(0);
  const bh = glowSprite("#fb633e", 3.4, 0.55); w.g.add(block.mesh, bh);
  const barMat = (hex: string) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2, envMap: ctx.env });
  const bar4 = new THREE.Mesh(new RoundedBoxGeometry(0.28, 1, 0.28, 3, 0.06), barMat("#8e92ff")), bar5 = new THREE.Mesh(new RoundedBoxGeometry(0.28, 1, 0.28, 3, 0.06), barMat(ACCENT));
  w.g.add(bar4, bar5);
  const gl = glowPool("#fb633e", 7, 0.3); gl.position.y = 0.33; w.g.add(gl);
  const vl = labelMesh(1.5, 520, 90, (c) => { c.font = `600 44px ${FONT_MONO}`; c.fillStyle = "#ffd5c5"; c.textAlign = "center"; c.fillText("velocity value", 260, 62); }); vl.repaint(0); vl.mesh.position.set(0.0, -1.05, 2.0); w.g.add(vl.mesh);
  return {
    group: w.g,
    cam: [{ t: 0, p: [-3.2, 1.3, 14.5], l: [0, 2.0, 0], fov: 34, v: 0.5 }, { t: 5, p: [0.5, 2.0, 15], l: [0.3, 2.1, 0], fov: 34 }, { t: 10.5, p: [3.4, 2.3, 14], l: [0.3, 2.3, 0], fov: 34, v: 0.2 }],
    update: (_t, abs) => {
      const sh = easeOutExpo(inv(S2.s + 0.4, S2.s + 1.4, abs)); const pass = easeInOutCubic(inv(S2.s + 2.6, S2.s + 4.2, abs));
      small.group.scale.setScalar(0.55 * (0.6 + 0.4 * sh)); big.group.scale.setScalar(0.85 * (0.5 + 0.5 * sh));
      const a: [number, number] = [-1.35, 1.6], b: [number, number] = [1.25, 2.4];
      const px = lerp(a[0], b[0], pass), py = lerp(a[1], b[1], pass) + Math.sin(pass * Math.PI) * 1.1;
      block.mesh.position.set(px, py, 1.2); bh.position.set(px, py, 1.1); const bo = inv(S2.s + 1.8, S2.s + 2.6, abs) * (1 - inv(S2.s + 4.2, S2.s + 5.0, abs)); block.setOpacity(bo); bh.material.opacity = 0.55 * bo;
      const acc = smooth(inv(S3.s, larger.s + 0.6, abs)); const run = smooth(inv(S3.s + 0.2, S3.e, abs));
      big.group.position.y = 0.3 + 0.7 * run * run * 3 + Math.sin(abs * 40) * 0.01 * run; pl.set(0.2 + 0.8 * smooth(inv(S3.s - 0.3, S3.s + 0.8, abs)), abs);
      t4.setOpacity(sh); t5.setOpacity(sh); vl.setOpacity(inv(S3.s + 0.2, S3.s + 0.9, abs));
      const h4 = 0.9, h5 = 0.9 + 2.9 * easeOutCubic(inv(larger.s - 0.2, larger.s + 1.0, abs));
      bar4.scale.y = h4; bar4.position.set(-2.1, 0.35 + h4 / 2, 1.2); bar5.scale.y = h5; bar5.position.set(2.1, 0.35 + h5 / 2, 1.2); bar4.visible = bar5.visible = abs > S3.s + 0.1;
      w.pad.lights.forEach((l) => { l.material.opacity = 0.6; }); w.dust.update(abs);
    },
  };
}

/** The bit scene: 64 cubes (8x8) in a pipe pushing toward a 4x4 socket. Pure function of absolute time. */
function bitWorld(ctx: ShotCtx, T: Timeline) {
  const g = new THREE.Group();
  g.add(backdrop([[0, "#05050c"], [0.5, "#130d1f"], [1, "#05040a"]]));
  g.add(new THREE.AmbientLight("#8e92ff", 0.5));
  const k1 = new THREE.DirectionalLight("#ffd9c4", 1.8); k1.position.set(3, 6, 9); g.add(k1);
  const rim = new THREE.PointLight("#fb633e", 70, 40, 1.5); rim.position.set(-4, 2, -1); g.add(rim);
  const FY = -2.4;
  const floorM = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: "#0b0a12", metalness: 0.9, roughness: 0.22, envMap: ctx.env, envMapIntensity: 0.9 })); floorM.rotation.x = -Math.PI / 2; floorM.position.y = FY; g.add(floorM);
  const cell = 0.3; const slabMat = new THREE.MeshStandardMaterial({ color: "#26242f", metalness: 0.85, roughness: 0.3, envMap: ctx.env, envMapIntensity: 1.1 });
  const slab = new THREE.Group(); const ow = 4.2, hole = 4 * cell;
  const bars: [number, number, number, number][] = [[0, (ow + hole) / 4, ow, (ow - hole) / 2], [0, -(ow + hole) / 4, ow, (ow - hole) / 2], [(ow + hole) / 4, 0, (ow - hole) / 2, hole], [-(ow + hole) / 4, 0, (ow - hole) / 2, hole]];
  bars.forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.5, 2, 0.04), slabMat); m.position.set(x, y, 0); slab.add(m); });
  const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(hole * 0.72, 0.025, 8, 4), new THREE.MeshBasicMaterial({ color: "#8e92ff", toneMapped: false })); rimGlow.rotation.z = Math.PI / 4; rimGlow.position.z = 0.27; slab.add(rimGlow);
  slab.position.y = 0; g.add(slab);
  const pipeMat = new THREE.MeshBasicMaterial({ color: "#fb633e", transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.015, 8, 64), pipeMat); t.position.z = 0.9 + i * 1.6; g.add(t); }
  const cubes: { m: THREE.Mesh; mat: THREE.MeshStandardMaterial; gx: number; gy: number; inside: boolean; v: THREE.Vector3; spin: number }[] = [];
  const rnd = mulberry32(77); const geo = new RoundedBoxGeometry(0.25, 0.25, 0.25, 2, 0.05);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const mat = new THREE.MeshStandardMaterial({ color: "#2b2118", emissive: "#fb633e", emissiveIntensity: 1.3, roughness: 0.3, metalness: 0.3, envMap: ctx.env });
    const m = new THREE.Mesh(geo, mat); g.add(m); const gx = (i - 3.5) * cell, gy = (j - 3.5) * cell; const inside = i >= 2 && i <= 5 && j >= 2 && j <= 5;
    cubes.push({ m, mat, gx, gy, inside, v: new THREE.Vector3((rnd() - 0.5) * 4 + gx * 3.5, 2.2 + rnd() * 2.5, 0.3 + rnd() * 1.2), spin: (rnd() - 0.5) * 9 });
  }
  const S4 = T.sentence(4), S5 = T.sentence(5);
  const hit = S5.s - 0.05;
  const flash = glowSprite("#ff5a3a", 6, 0); flash.position.set(0, 0, 0.8); g.add(flash);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: "#ff8a5c", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ring.position.z = 0.4; g.add(ring);
  const spk = sparks(140, 12, 3.2, "#ffb482", 0.1); spk.points.position.set(0, 0, 0.5); g.add(spk.points);
  const update = (abs: number) => {
    const u = easeInOutCubic(inv(S4.s + 0.8, hit, abs)); const zb = lerp(6.0, 0.42, u); const tau = abs - hit;
    cubes.forEach((c) => {
      const p = c.m.position; c.m.rotation.set(0, 0, 0);
      if (tau < 0) { p.set(c.gx, c.gy, zb); c.mat.emissiveIntensity = 1.2 + 0.3 * Math.sin(abs * 3 + c.gx * 5); c.mat.emissive.set("#fb633e"); }
      else if (c.inside) { const z = 0.42 - 2.4 * easeOutCubic(inv(0, 1.2, tau)); p.set(c.gx, c.gy, z); c.mat.emissiveIntensity = 1.2; c.mat.emissive.set("#fb633e"); }
      else {
        const sq = tau < 0.35 ? Math.sin(tau * 40) * 0.01 * (1 - tau / 0.35) : 0; const te = Math.max(0, tau - 0.3);
        const tt = Math.min(te, 2.2); const y = Math.max(FY + 0.13, c.gy + c.v.y * tt - 4.4 * tt * tt * 0.5 * 2); const settle = inv(1.2, 2.2, tt);
        p.set(c.gx + c.v.x * Math.min(te, 1.5) * 0.45 + sq, y, 0.42 + c.v.z * Math.min(te, 1.5) * 0.9); c.m.rotation.set(c.spin * tt * (1 - settle), c.spin * tt * 0.5 * (1 - settle), 0);
        const hot = tau < 0.3 ? 1.6 : 1.6 * Math.exp(-(tau - 0.3) * 0.9) + 0.35; c.mat.emissiveIntensity = hot; c.mat.emissive.set(tau < 0.3 ? "#ff2a2a" : "#fb633e");
      }
    });
    flash.material.opacity = tau < 0 ? 0 : Math.max(0, 0.95 * Math.exp(-tau * 2.2)); flash.scale.setScalar(5 + 6 * Math.min(1, tau));
    const ru = inv(0, 1.4, tau); ring.scale.setScalar(0.4 + 4.2 * easeOutCubic(ru)); (ring.material as THREE.MeshBasicMaterial).opacity = tau < 0 ? 0 : 0.8 * (1 - ru);
    spk.set(Math.max(0, tau - 0.1));
    pipeMat.opacity = 0.16 * (1 - inv(0, 0.5, tau));
    rim.intensity = 60 + 50 * (tau > 0 ? Math.exp(-tau * 1.5) : 0);
  };
  return { g, update, hit };
}

function bitShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const b = bitWorld(ctx, T); const S4 = T.sentence(4), S5 = T.sentence(5);
  const t64 = tag("64-bit", ACCENT, 1.2), t16 = tag("16-bit", "#8e92ff", 1.2); t64.mesh.position.set(-0.2, 2.35, 4); t16.mesh.position.set(1.9, 1.2, 0.8); b.g.add(t64.mesh, t16.mesh);
  const base = S4.s - 0.12;
  return {
    group: b.g,
    cam: [{ t: 0, p: [1.6, 2.2, 17], l: [0, 0.4, 2], fov: 34, v: 0.5 }, { t: S5.s - base - 0.2, p: [1.0, 1.2, 14], l: [0, 0.2, 1.6], fov: 34, v: 0.8 }, { t: S5.s - base + 1.5, p: [-2.6, 1.8, 10.5], l: [0, -0.2, 1], fov: 34 }, { t: S5.e - base + 1.5, p: [-1.6, 2.4, 11.5], l: [0, -0.4, 1.2], fov: 34, v: 0.2 }],
    update: (_t, abs) => { b.update(abs); t64.setOpacity(inv(S4.s + 0.3, S4.s + 0.9, abs) * (1 - inv(S5.s - 0.2, S5.s + 0.2, abs))); t16.setOpacity(inv(S4.s + 1.2, S4.s + 1.8, abs)); },
  };
}

/** Shot 4: the rocket veers, tilts, breaks into scattered sparks. */
function breakShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const w = padWorld(ctx); const S6 = T.sentence(6); const veer = T.find("veered"); const dest = T.find("destroyed", 1);
  const r = makeRocket(ctx.env, true); w.g.add(r.group); const pl = makePlume(); r.group.add(pl.group);
  const fire = glowSprite("#ff7a3a", 8, 0); w.g.add(fire); const fire2 = glowSprite("#fff1c9", 4, 0); w.g.add(fire2);
  const spk = sparks(220, 31, 4.5, "#ffb482", 0.12); w.g.add(spk.points); const spk2 = sparks(120, 32, 2.5, "#fff1c9", 0.08); w.g.add(spk2.points);
  const trail = motes(60, [1.2, 6, 1.2], "#ff9a5c", 8, 0.12); w.g.add(trail.points);
  const base = S6.s;
  return {
    group: w.g,
    cam: [{ t: 0, p: [3.6, 1.2, 15], l: [0, 3.0, 0], fov: 34, v: 0.4 }, { t: 3, p: [2.0, 3.4, 14.5], l: [0, 4.8, 0], fov: 34 }, { t: 6, p: [0.6, 4.2, 14.5], l: [0, 5.4, 0], fov: 34, v: 0.1 }],
    update: (_t, abs) => {
      const u = inv(base - 0.5, dest.s, abs); const y = 1.6 + 4.4 * u * u; const tilt = 1.15 * smooth(inv(veer.s, dest.s + 0.1, abs));
      const pos = new THREE.Vector3(Math.sin(tilt) * 0.0 + 0.6 * smooth(inv(veer.s, dest.s, abs)), y, 0);
      const tau = abs - dest.s; const broke = tau > 0;
      r.group.position.copy(pos); r.group.rotation.set(0, 0.35, -tilt); r.group.scale.setScalar(0.85); if (!(pos.y === pos.y) || !(tilt === tilt)) r.group.position.set(0, 3, 0);
      pl.set(broke ? 0 : 1, abs);
      r.parts.forEach((p) => {
        if (!broke) { p.mesh.position.copy(p.rest); p.mesh.rotation.set(0, 0, 0); return; }
        const t = Math.min(tau, 3);
        p.mesh.position.set(p.rest.x + p.vel.x * t, p.rest.y + p.vel.y * t - 2.4 * t * t, p.rest.z + p.vel.z * t); p.mesh.rotation.set(p.spin.x * t, p.spin.y * t, p.spin.z * t);
        p.mesh.visible = tau < 2.6;
      });
      const c = new THREE.Vector3(pos.x, pos.y + 2.4, 0);
      fire.position.copy(c); fire.material.opacity = broke ? Math.max(0, 0.95 * Math.exp(-tau * 1.6)) : 0; fire.scale.setScalar(4 + 9 * Math.min(1, tau * 1.2));
      fire2.position.copy(c); fire2.material.opacity = broke ? Math.max(0, Math.exp(-tau * 4)) : 0; fire2.scale.setScalar(3 + 5 * Math.min(1, tau * 3));
      spk.points.position.copy(c); spk.set(Math.max(0, tau)); spk2.points.position.copy(c); spk2.set(Math.max(0, tau));
      trail.points.position.set(pos.x - tilt * 0.7, pos.y - 2.8, 0); (trail.points.material as THREE.PointsMaterial).opacity = broke ? 0 : 0.7; trail.update(abs);
      w.pad.lights.forEach((l) => { l.material.opacity = 0.5; }); w.dust.update(abs);
    },
  };
}

/** Shot 5: dim old code block with crossed-out assumption, push toward the settled overflow. */
function afterShot(ctx: ShotCtx): ShotInstance {
  const T = ctx.T; const b = bitWorld(ctx, T); const S7 = T.sentence(7), S8 = T.sentence(8);
  const card = labelMesh(2.6, 960, 560, (c, t) => {
    c.fillStyle = "rgba(20,18,30,.82)"; rrect(c, 4, 4, 952, 552, 40); c.fill(); c.lineWidth = 5; c.strokeStyle = "#524e57"; rrect(c, 4, 4, 952, 552, 40); c.stroke();
    c.font = `600 50px ${FONT_MONO}`; c.fillStyle = "#9a96a6"; c.fillText("speed = read_speed()", 56, 110); c.fillText("small = to_16bit(speed)", 56, 190); c.fillText("steer(small)", 56, 270);
    const k = Math.min(1, Math.max(0, t));
    c.fillStyle = "rgba(251,99,62,.18)"; rrect(c, 56, 340, 840, 130, 28); c.fill(); c.font = `700 46px ${FONT_MONO}`; c.fillStyle = "#ffb482"; c.fillText("assumed: value stays small", 90, 420);
    c.strokeStyle = "#fb633e"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(84, 405); c.lineTo(84 + 800 * k, 405); c.stroke();
  }, true);
  card.mesh.position.set(0.0, 0.9, 2.2); b.g.add(card.mesh);
  const strike = T.find("no longer held");
  return {
    group: b.g,
    cam: [{ t: 0, p: [-1.6, 2.4, 13], l: [0, -0.4, 1.2], fov: 34, v: 0.4 }, { t: 5.5, p: [-0.8, 1.2, 10.8], l: [0, -1.0, 1.4], fov: 34 }, { t: 10, p: [-0.2, 0.8, 9.2], l: [0, -1.4, 1.6], fov: 34, v: 0 }],
    update: (_t, abs) => { b.update(abs); card.repaint(inv(strike.s - 0.2, strike.e + 0.3, abs)); card.setOpacity(0.7 * inv(S7.s - 0.1, S7.s + 0.6, abs) * (1 - inv(S8.s, S8.s + 1.0, abs))); card.mesh.position.y = 0.9 + 0.06 * Math.sin(abs); },
  };
}

/** Shot 6: calm twilight, empty pad, one small glowing socket and a waiting pipe. */
function endShot(ctx: ShotCtx): ShotInstance {
  const w = padWorld(ctx); const g = w.g;
  const slabMat = new THREE.MeshStandardMaterial({ color: "#26242f", metalness: 0.85, roughness: 0.3, envMap: ctx.env });
  const sock = new THREE.Group(); const hole = 1.2, ow = 2.4;
  ([[0, (ow + hole) / 4, ow, (ow - hole) / 2], [0, -(ow + hole) / 4, ow, (ow - hole) / 2], [(ow + hole) / 4, 0, (ow - hole) / 2, hole], [-(ow + hole) / 4, 0, (ow - hole) / 2, hole]] as number[][]).forEach(([x, y, ww, h]) => { const m = new THREE.Mesh(new RoundedBoxGeometry(ww, h, 0.4, 2, 0.04), slabMat); m.position.set(x, y, 0); sock.add(m); });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.03, 8, 4), new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false })); rim.rotation.z = Math.PI / 4; rim.position.z = 0.22; sock.add(rim);
  const sh = glowSprite(ACCENT, 5, 0.45); sh.position.z = 0.4; sock.add(sh);
  sock.position.set(0.9, 1.9, 0); sock.rotation.y = -0.4; g.add(sock);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.6, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: "#8e92ff", metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.28, side: THREE.DoubleSide, envMap: ctx.env, envMapIntensity: 1.4 }));
  pipe.rotation.z = Math.PI / 2; pipe.rotation.y = 0.4; pipe.position.set(-2.1, 1.9, 0.9); g.add(pipe);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: "#8e92ff", toneMapped: false })); edge.position.set(-0.35, 1.9, 1.35); edge.rotation.y = Math.PI / 2 - 0.4; g.add(edge);
  const pool = glowPool(ACCENT, 7, 0.22); pool.position.set(0.9, 0.02, 0); g.add(pool);
  return {
    group: g,
    cam: [{ t: 0, p: [1.0, 1.2, 13], l: [0, 0.9, 0], fov: 34, v: 0.3 }, { t: 8, p: [0.3, 1.5, 15.5], l: [0, 1.1, 0], fov: 34, v: 0 }],
    update: (t, abs) => { sock.position.y = 1.9 + Math.sin(abs * 0.9) * 0.06; pipe.position.y = 1.9 + Math.sin(abs * 0.9 + 1) * 0.06; sh.material.opacity = 0.4 + 0.08 * Math.sin(abs * 1.4); w.pad.lights.forEach((l) => { l.material.opacity = 0.5; }); w.dust.update(abs); },
  };
}

export const film: FilmDef = {
  id: "s021", date: "2027-01-21", slug: "Thirty-Seven-Seconds", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "launch", start: 0, end: T.start(2), build: launchShot },
    { id: "compare", start: T.start(2), end: T.start(4), trans: "whip", build: compareShot },
    { id: "bits", start: T.start(4), end: T.start(6), trans: "cut", build: bitShot },
    { id: "break", start: T.start(6), end: T.start(7), trans: "flash", build: breakShot },
    { id: "after", start: T.start(7), end: T.start(9), trans: "dip", build: afterShot },
    { id: "end", start: T.start(9), end: T.total, trans: "dip", build: endShot },
  ],
  overlay: ({ t, T, fmt }) => {
    const top = fmt.portrait ? 170 : 90; const sz = fmt.portrait ? 128 : 96; const s = (i: number) => T.sentence(i);
    const jun = T.find("june"), a4 = T.find("ariane four"), fast = T.find("faster"), ov = T.find("overflow"), sec = T.find("seconds", 1), asm = T.find("assumptions");
    const k = inv(s(6).s, sec.s, t); const n = Math.round(37 * easeOutCubic(k));
    const counter = t >= s(6).s - 0.1 && t < s(6).e + 0.3 ? (
      <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center", fontFamily: FONT_MONO, fontWeight: 800, color: C.cream, fontSize: sz * 1.15, letterSpacing: -4, opacity: inv(s(6).s - 0.1, s(6).s + 0.3, t) * (1 - inv(s(6).e - 0.1, s(6).e + 0.3, t)), textShadow: "0 6px 34px rgba(0,0,0,.7)" }}>
        <span style={{ fontSize: sz * 0.5, color: ACCENT }}>T+</span>{String(n).padStart(2, "0")}<span style={{ fontSize: sz * 0.5, color: ACCENT }}> s</span>
      </div>) : null;
    return (
      <>
        <Kin t={t} a={s(0).s + 0.15} b={s(0).e + 0.9} text="37 seconds." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={jun.s - 0.1} b={s(1).e + 0.1} text="4 June 1996" top={top} size={sz * 0.95} accent={ACCENT} sub="Ariane 5 · first flight" />
        <Kin t={t} a={a4.s - 0.1} b={a4.e + 1.6} text="Ariane 4 code." top={top} size={sz * 0.82} accent={ACCENT} />
        <Kin t={t} a={fast.s - 0.1} b={s(3).e - 0.1} text="Faster." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={s(4).s + 0.4} b={s(4).e + 0.2} text="64 into 16." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={ov.s - 0.1} b={s(5).e + 0.2} text="Overflow." top={top} size={sz} accent={ACCENT} />
        {counter}
        <Kin t={t} a={asm.s - 0.1} b={s(7).e + 0.1} text="Old assumptions." top={top} size={sz * 0.8} accent={ACCENT} />
        <Kin t={t} a={s(8).s + 0.1} b={s(8).e + 0.4} text="Reused code." top={top} size={sz * 0.9} accent={ACCENT} />
        <Kin t={t} a={s(9).s + 0.3} b={s(9).s + 2.6} text="Check first." top={top} size={sz * 0.9} accent={ACCENT} />
      </>
    );
  },
};
