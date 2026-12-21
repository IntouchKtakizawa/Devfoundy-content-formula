import React from "react";
import * as THREE from "three";
import { C, FONT_MONO, FONT_SANS } from "../../components/brand/tokens";
import { RoundedBoxGeometry } from "../../components/core/common";
import { easeInOutCubic, easeOutBack, easeOutCubic, inv, lerp, smooth } from "../../components/core/math";
import { FilmDef, Script, ShotCtx, ShotDef, ShotInstance, Timeline } from "../kit/types";
import { getTiming } from "../kit/timing";
import { glowSprite, motes } from "../kit/stage";
import { Kin, backdrop, glowPool, labelMesh, rrect } from "../kit/props/film-d-common";
import script from "../scripts/s023.json";

const ACCENT = C.blueLight; // violet
const ADD = "#c0bbff", MUL = "#fb633e", NUM = "#f7f2e4";
const sc = script as unknown as Script;
const timing = getTiming(sc);
const XS = [-1.56, -0.78, 0, 0.78, 1.56]; const TOK = ["2", "+", "3", "×", "4"]; const ROW_Y = -0.6;

function base(ctx: ShotCtx, floorY = -1.5) {
  const g = new THREE.Group();
  g.add(backdrop([[0, "#07061a"], [0.45, "#1a1250"], [0.6, "#2b1c6e"], [1, "#07061a"]]));
  g.add(new THREE.AmbientLight("#b9b2ff", 0.5));
  const key = new THREE.DirectionalLight("#ffffff", 1.4); key.position.set(3, 8, 7); g.add(key);
  const rim = new THREE.PointLight("#8e92ff", 70, 40, 1.6); rim.position.set(-6, 3, -3); g.add(rim);
  const warm = new THREE.PointLight("#fb633e", 40, 30, 1.6); warm.position.set(5, 1, 3); g.add(warm);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: "#0c0a22", metalness: 0.95, roughness: 0.16, envMap: ctx.env, envMapIntensity: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.position.y = floorY; g.add(fl);
  const pool = glowPool("#8e92ff", 12, 0.35); pool.position.y = floorY + 0.01; g.add(pool);
  const m = motes(130, [14, 9, 12], "#c0bbff", 6, 0.05); m.points.position.y = 1.5; g.add(m.points);
  return { g, m };
}

/** Glass chip with a glowing token on it. */
function chip(env: THREE.Texture, text: string, hex: string, text2 = NUM) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.16, 3, 0.08), new THREE.MeshPhysicalMaterial({ color: "#2e2778", transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.1, clearcoat: 1, envMap: env, envMapIntensity: 1.3, emissive: hex, emissiveIntensity: 0.12 })); g.add(body);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new RoundedBoxGeometry(0.7, 0.7, 0.16, 1, 0.0)), new THREE.LineBasicMaterial({ color: hex, toneMapped: false })); g.add(edge);
  const lb = labelMesh(0.6, 256, 256, (c) => { c.font = `900 ${text.length > 1 ? 150 : 200}px ${FONT_SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = hex; c.shadowBlur = 36; c.fillStyle = text2; c.fillText(text, 128, 136); }); lb.repaint(0); lb.mesh.position.z = 0.09; g.add(lb.mesh);
  return g;
}

const tagLabel = (text: string, hex: string, w = 1.7) => {
  const l = labelMesh(w, 520, 130, (c) => { c.fillStyle = "rgba(10,8,36,.8)"; rrect(c, 4, 4, 512, 122, 36); c.fill(); c.lineWidth = 6; c.strokeStyle = hex; rrect(c, 4, 4, 512, 122, 36); c.stroke(); c.font = `700 58px ${FONT_MONO}`; c.fillStyle = "#f7f2e4"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 260, 68); });
  l.repaint(0); return l;
};

/** Tokenizer world: ribbon glides in, is chopped into five chips. */
function lexWorld(ctx: ShotCtx, T: Timeline) {
  const { g, m } = base(ctx); const chops = T.find("chops"); const tokens = T.find("tokens"); const fos = T.find("foundyos");
  const mach = new THREE.Group(); mach.position.set(0, 1.5, 0); g.add(mach);
  const metal = new THREE.MeshStandardMaterial({ color: "#26234a", metalness: 0.9, roughness: 0.26, envMap: ctx.env, envMapIntensity: 1.3 });
  mach.add(new THREE.Mesh(new RoundedBoxGeometry(4.3, 1.3, 1.5, 4, 0.12), metal));
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 0.12), new THREE.MeshBasicMaterial({ color: "#fb633e", toneMapped: false })); slot.rotation.x = Math.PI / 2; slot.position.set(0, -0.66, 0); mach.add(slot);
  const blades = [-1.17, -0.39, 0.39, 1.17].map((x) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.0, 0.1), new THREE.MeshBasicMaterial({ color: "#c0bbff", toneMapped: false, transparent: true, opacity: 0.4 })); b.position.set(x, 0, 0.76); mach.add(b); return b; });
  const lbl = tagLabel("tokenizer", "#8e92ff", 1.5); lbl.mesh.position.set(0, 0.0, 0.9); mach.add(lbl.mesh);
  const halo = glowSprite("#fb633e", 5, 0.0); halo.position.set(0, 0.9, 0.4); g.add(halo);
  const rib = labelMesh(3.6, 1200, 200, (c) => {
    c.fillStyle = "rgba(192,187,255,.16)"; rrect(c, 6, 6, 1188, 188, 60); c.fill(); c.lineWidth = 8; c.strokeStyle = "#c0bbff"; rrect(c, 6, 6, 1188, 188, 60); c.stroke();
    c.font = `800 120px ${FONT_MONO}`; c.textAlign = "center"; c.textBaseline = "middle"; c.shadowColor = "#c0bbff"; c.shadowBlur = 40; c.fillStyle = "#f7f2e4"; c.fillText("2 + 3 × 4", 600, 108);
  }); rib.repaint(0); g.add(rib.mesh);
  const rglow = glowSprite("#8e92ff", 5.5, 0.5); g.add(rglow);
  const chips = TOK.map((t, i) => { const c = chip(ctx.env, t, t === "×" ? MUL : t === "+" ? ADD : "#8e92ff", t === "×" ? "#ff9a7a" : t === "+" ? ADD : NUM); g.add(c); return c; });
  // honest simplified desktop window (illustration)
  const win = labelMesh(2.4, 800, 560, (c) => {
    c.fillStyle = "rgba(24,20,70,.7)"; rrect(c, 6, 6, 788, 548, 36); c.fill(); c.lineWidth = 5; c.strokeStyle = "rgba(192,187,255,.8)"; rrect(c, 6, 6, 788, 548, 36); c.stroke();
    c.fillStyle = "rgba(192,187,255,.18)"; c.fillRect(8, 8, 784, 72); ["#fb633e", "#f2c36b", "#7fd1b9"].forEach((h, i) => { c.fillStyle = h; c.beginPath(); c.arc(50 + i * 44, 44, 13, 0, Math.PI * 2); c.fill(); });
    c.font = `600 34px ${FONT_MONO}`; c.fillStyle = "#e6e2ff"; c.textAlign = "center"; c.fillText("FoundyOS · Calculator", 430, 56);
    c.fillStyle = "rgba(10,8,36,.8)"; rrect(c, 40, 120, 720, 130, 20); c.fill(); c.font = `700 80px ${FONT_MONO}`; c.textAlign = "right"; c.fillStyle = "#f7f2e4"; c.fillText("2+3×4", 730, 210);
    c.font = `500 28px ${FONT_MONO}`; c.textAlign = "left"; c.fillStyle = "#9a96c8"; c.fillText("simplified illustration", 44, 520);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { c.fillStyle = "rgba(192,187,255,.14)"; rrect(c, 44 + q * 180, 290 + r * 72, 160, 56, 14); c.fill(); }
  }); win.repaint(0); win.mesh.position.set(-1.7, 4.8, -3.5); win.mesh.rotation.y = 0.35; g.add(win.mesh);
  const update = (abs: number) => {
    // ribbon: glides in on an arc, hovers above the slot, plunges on "chops"
    const gi = easeInOutCubic(inv(0.3, chops.s - 0.5, abs)); const pl = easeInOutCubic(inv(chops.s - 0.35, chops.s + 0.55, abs));
    const x = lerp(-3.4, 0, gi), y = lerp(4.8, 3.3, gi) - 1.05 * pl; rib.mesh.position.set(x, y + Math.sin(abs * 1.3) * 0.05, 0.1 + (1 - gi) * -1.5); rib.mesh.rotation.z = (1 - gi) * 0.3; rib.mesh.rotation.y = (1 - gi) * -0.35;
    const sq = 1 - 0.92 * inv(chops.s + 0.1, chops.s + 0.65, abs); rib.mesh.scale.set(1, Math.max(0.02, sq), 1); rib.setOpacity(1 - inv(chops.s + 0.4, chops.s + 0.75, abs)); rglow.position.copy(rib.mesh.position); rglow.material.opacity = 0.5 * (1 - inv(chops.s + 0.2, chops.s + 0.7, abs));
    chips.forEach((c, i) => {
      const t0 = chops.s + 0.12 + i * 0.12; const u = inv(t0, t0 + 0.7, abs); const e = easeOutBack(u, 1.4);
      c.position.set(XS[i] * (0.4 + 0.6 * smoothstep(u)), lerp(1.2, ROW_Y, e), 0.2); c.scale.setScalar(Math.max(0.001, u > 0 ? 1 : 0)); c.rotation.z = (1 - e) * (i % 2 ? 0.5 : -0.5); c.visible = u > 0;
    });
    const flash = Math.exp(-Math.pow((abs - chops.s - 0.35) / 0.25, 2)); blades.forEach((b, i) => { (b.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.65 * Math.exp(-Math.pow((abs - chops.s - 0.25 - i * 0.12) / 0.14, 2)); });
    halo.material.opacity = 0.6 * flash; slot.scale.x = 1 + 0.0 * flash; lbl.setOpacity(1);
    win.setOpacity(smooth(inv(fos.s - 0.2, fos.s + 0.7, abs)) * (1 - smooth(inv(chops.s - 0.2, chops.s + 0.4, abs)))); win.mesh.position.y = 4.8 + Math.sin(abs * 0.8) * 0.06;
    mach.visible = true; m.update(abs); void tokens;
  };
  return { g, update };
}
const smoothstep = (u: number) => u * u * (3 - 2 * u);

function ribbonShot(ctx: ShotCtx): ShotInstance {
  const w = lexWorld(ctx, ctx.T);
  return {
    group: w.g,
    cam: [{ t: 0, p: [4.8, 2.6, 15.5], l: [0, 1.0, 0], fov: 32, v: 0.5 }, { t: 4.5, p: [-1.6, 2.4, 14.5], l: [0, 0.9, 0], fov: 32 }, { t: 8.3, p: [-3.2, 2.6, 13.5], l: [0, 0.8, 0], fov: 32, v: 0.2 }],
    update: (_t, abs) => w.update(abs),
  };
}
function chopShot(ctx: ShotCtx): ShotInstance {
  const w = lexWorld(ctx, ctx.T);
  return {
    group: w.g,
    cam: [{ t: 0, p: [-1.0, 1.8, 12.8], l: [0, 0.7, 0], fov: 32, v: 0.5 }, { t: 3.8, p: [0.8, 1.3, 11.6], l: [0, 0.4, 0.2], fov: 32, v: 0.1 }],
    update: (_t, abs) => w.update(abs),
  };
}

/** Nested translucent boxes: addition outside, multiplication inside. Pure function of absolute time. */
function treeWorld(ctx: ShotCtx, T: Timeline) {
  const { g, m } = base(ctx);
  const parser = T.find("parser"); const lvl = T.find("each level"); const calls = T.find("calls"); const mulW = T.find("multiplication", 0); const addW = T.find("addition");
  const solved = T.find("solved first"); const twelve = T.find("twelve", 0); const fourteen = T.find("fourteen"); const S7 = T.sentence(7), S8 = T.sentence(8);
  const glass = (w: number, h: number, d: number, hex: string) => {
    const gr = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.1), new THREE.MeshPhysicalMaterial({ color: hex, transparent: true, opacity: 0.1, roughness: 0.08, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide, emissive: hex, emissiveIntensity: 0.1 }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9, toneMapped: false }));
    gr.add(body, edge); return { gr, body, edge };
  };
  const outer = glass(4.3, 1.5, 1.5, ADD); const inner = glass(2.75, 1.1, 1.1, MUL); outer.gr.position.set(0, ROW_Y + 0.05, 0); g.add(outer.gr);
  const innerG = new THREE.Group(); innerG.position.set(0.78, ROW_Y, 0); g.add(innerG); innerG.add(inner.gr);
  const chips = TOK.map((t, i) => { const c = chip(ctx.env, t, t === "×" ? MUL : t === "+" ? ADD : "#8e92ff", t === "×" ? "#ff9a7a" : t === "+" ? ADD : NUM); g.add(c); return c; });
  const aLab = tagLabel("addition", ADD, 1.4), mLab = tagLabel("multiplication", MUL, 1.9); g.add(aLab.mesh, mLab.mesh);
  const r12 = tagLabel("= 12", MUL, 1.0), r14 = tagLabel("= 14", ADD, 1.0); g.add(r12.mesh, r14.mesh);
  const orb = glowSprite("#ffffff", 0.9, 0); g.add(orb); const orbTrail = glowSprite(MUL, 1.8, 0); g.add(orbTrail);
  const plateA = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.05, 1.8), new THREE.MeshBasicMaterial({ color: ADD, transparent: true, opacity: 0, toneMapped: false })); const plateB = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.05, 1.4), new THREE.MeshBasicMaterial({ color: MUL, transparent: true, opacity: 0, toneMapped: false })); g.add(plateA, plateB);
  const ev = labelMesh(1.6, 420, 150, (c) => { c.font = `800 100px ${FONT_MONO}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#c9c6e6"; c.fillText("eval", 210, 80); c.strokeStyle = "#fb633e"; c.lineWidth = 12; c.lineCap = "round"; c.beginPath(); c.moveTo(40, 120); c.lineTo(380, 36); c.stroke(); }); ev.repaint(0); g.add(ev.mesh);
  const dis = motes(90, [2.2, 1.0, 0.6], "#c0bbff", 71, 0.08); g.add(dis.points); const dm = dis.points.material as THREE.PointsMaterial;
  const update = (abs: number) => {
    const go = easeOutCubic(inv(parser.s, parser.s + 1.0, abs)), gi = easeOutCubic(inv(lvl.s, lvl.s + 1.0, abs));
    const ki = smooth(inv(twelve.s - 0.1, twelve.s + 0.7, abs)) * (1 - smooth(inv(S7.s - 0.1, S7.s + 0.9, abs)));
    const ko = smooth(inv(fourteen.s - 0.1, fourteen.s + 0.8, abs)) * (1 - smooth(inv(S7.s - 0.1, S7.s + 0.9, abs)));
    const lift = smooth(inv(S7.s + 0.2, S7.s + 1.8, abs)); const ky = 1.35 * lift;
    outer.gr.scale.set(Math.max(0.001, go) * (1 - 0.82 * ko), go, go); innerG.scale.set(Math.max(0.001, gi) * (1 - 0.72 * ki), gi, gi); innerG.position.y = ROW_Y + ky;
    const glow = (k: number) => 0.9 + 0.1 * k;
    const gl = (t0: number, w = 0.45) => Math.exp(-Math.pow((abs - t0) / w, 2));
    (outer.edge.material as THREE.LineBasicMaterial).opacity = 0.55 + 0.45 * Math.max(gl(addW.s + 0.2), gl(fourteen.s + 0.3), lift * 0.6); (inner.edge.material as THREE.LineBasicMaterial).opacity = 0.55 + 0.45 * Math.max(gl(mulW.s + 0.3), gl(solved.s + 0.3, 0.9), gl(twelve.s + 0.3), lift * 0.6) * glow(1);
    (outer.body.material as THREE.MeshPhysicalMaterial).opacity = 0.08 + 0.1 * Math.max(gl(fourteen.s + 0.3), lift * 0.7); (inner.body.material as THREE.MeshPhysicalMaterial).opacity = 0.1 + 0.2 * Math.max(gl(solved.s + 0.4, 0.9), gl(twelve.s + 0.3), lift * 0.7);
    chips.forEach((c, i) => {
      const inInner = i >= 2; const k = inInner ? ki : ko; const appear = easeOutBack(inv(parser.s + 0.1 + i * 0.05, parser.s + 0.7 + i * 0.05, abs), 1.3);
      const collapse = i < 2 ? ko : ki; c.scale.setScalar(Math.max(0.001, appear * (1 - collapse * (1 - 0.0)))); c.position.set(XS[i], ROW_Y + (inInner ? ky : 0), 0.0); c.visible = c.scale.x > 0.01; void k;
    });
    aLab.mesh.position.set(-0.55, ROW_Y + 1.25, 0.2); aLab.setOpacity(go * Math.max(0, 1 - ko * 0.0) * inv(parser.s + 0.4, parser.s + 1.0, abs)); aLab.mesh.scale.setScalar(1 - 0.0);
    mLab.mesh.position.set(0.9, ROW_Y + 0.95 + ky, 0.55); mLab.setOpacity(inv(lvl.s + 0.2, lvl.s + 0.9, abs));
    r12.mesh.position.set(0.9, ROW_Y + 0.0 + ky, 0.7); r12.setOpacity(ki * (1 - lift) + inv(S7.s + 1.0, S7.s + 1.6, abs)); r14.mesh.position.set(-0.55, ROW_Y + 0.45, 0.9); r14.setOpacity(ko * (1 - lift) + inv(S7.s + 1.0, S7.s + 1.6, abs));
    r12.mesh.position.y = ROW_Y - 0.65 + ky; r14.mesh.position.y = ROW_Y - 1.1;
    // call pulse from addition down to multiplication
    const cu = inv(calls.s - 0.1, calls.s + 1.0, abs); const op = cu > 0 && cu < 1 ? 1 : 0; const e = easeInOutCubic(cu);
    orb.position.set(lerp(-0.55, 0.9, e), lerp(ROW_Y + 1.25, ROW_Y + 0.95 + ky, e), 0.6); orb.material.opacity = op * 0.9; orbTrail.position.copy(orb.position); orbTrail.material.opacity = op * 0.7;
    (plateA.material as THREE.MeshBasicMaterial).opacity = 0.55 * lift; plateA.position.set(0, ROW_Y - 0.95, 0); (plateB.material as THREE.MeshBasicMaterial).opacity = 0.65 * lift; plateB.position.set(0.78, ROW_Y - 0.65 + ky * 0.0 + ky, 0);
    const ek = inv(S8.s - 0.1, S8.s + 0.4, abs) * (1 - inv(S8.s + 1.0, S8.s + 1.9, abs)); ev.setOpacity(ek); ev.mesh.position.set(-0.9, ROW_Y + 2.1, 0.4); ev.mesh.scale.setScalar(1 + 0.3 * inv(S8.s + 1.0, S8.s + 1.9, abs));
    dm.opacity = 0.9 * Math.exp(-Math.pow((abs - S8.s - 1.4) / 0.9, 2)) * inv(S8.s + 0.8, S8.s + 1.1, abs); dis.points.position.set(1.0, ROW_Y + 2.2 + 0.6 * inv(S8.s + 1.0, S8.s + 3, abs), 0.4); dis.update(abs);
    m.update(abs);
  };
  return { g, update };
}

function treeShot(ctx: ShotCtx): ShotInstance {
  const w = treeWorld(ctx, ctx.T);
  return { group: w.g, cam: [{ t: 0, p: [3.2, 1.6, 13.5], l: [0, -1.2, 0], fov: 32, v: 0.5 }, { t: 5, p: [-2.6, 2.4, 13], l: [0, -1.2, 0], fov: 32 }, { t: 10.2, p: [0.8, 3.0, 13], l: [0, -1.3, 0], fov: 32, v: 0.2 }], update: (_t, abs) => w.update(abs) };
}
function craneShot(ctx: ShotCtx): ShotInstance {
  const w = treeWorld(ctx, ctx.T);
  return { group: w.g, cam: [{ t: 0, p: [0.8, 3.0, 13], l: [0, -1.3, 0], fov: 32, v: 0.5 }, { t: 3.5, p: [-1.8, 6.0, 12], l: [0, -1.4, 0], fov: 32 }, { t: 8, p: [1.2, 9.0, 9.5], l: [0, -1.5, 0.8], fov: 32, v: 0.2 }], update: (_t, abs) => w.update(abs) };
}
function layersShot(ctx: ShotCtx): ShotInstance {
  const w = treeWorld(ctx, ctx.T);
  return { group: w.g, cam: [{ t: 0, p: [1.2, 9.0, 9.5], l: [0, -1.5, 0.8], fov: 32, v: 0.3 }, { t: 3, p: [1.6, 3.4, 14], l: [0, -0.5, 0], fov: 32 }, { t: 8.2, p: [0.8, 2.6, 15], l: [0, -0.4, 0], fov: 32, v: 0.1 }], update: (_t, abs) => w.update(abs) };
}
function endShot(ctx: ShotCtx): ShotInstance {
  const w = treeWorld(ctx, ctx.T);
  return { group: w.g, cam: [{ t: 0, p: [0.8, 2.6, 15], l: [0, -0.4, 0], fov: 32, v: 0.2 }, { t: 6, p: [0.4, 2.4, 16.5], l: [0, -0.4, 0], fov: 32, v: 0 }], update: (_t, abs) => w.update(abs) };
}

export const film: FilmDef = {
  id: "s023", date: "2027-01-23", slug: "A-Calculator-Without-Eval", title: sc.title, format: "short", accent: ACCENT, script: sc, timing,
  music: () => ({ bpm: 96, root: 38, mode: "dorian", seed: 11, hits: [], ticks: [] }),
  shots: (T): ShotDef[] => [
    { id: "ribbon", start: 0, end: T.start(2), build: ribbonShot },
    { id: "chop", start: T.start(2), end: T.start(3), trans: "pulse", build: chopShot },
    { id: "tree", start: T.start(3), end: T.start(5), trans: "dip", build: treeShot },
    { id: "crane", start: T.start(5), end: T.start(7), trans: "whip", build: craneShot },
    { id: "layers", start: T.start(7), end: T.start(9), trans: "dip", build: layersShot },
    { id: "end", start: T.start(9), end: T.total, trans: "dip", build: endShot },
  ],
  overlay: ({ t, T, fmt }) => {
    const top = fmt.portrait ? 170 : 90; const sz = fmt.portrait ? 128 : 96; const s = (i: number) => T.sentence(i);
    const fos = T.find("foundyos"), chops = T.find("chops"), parser = T.find("parser"), add = T.find("addition"), deeper = T.find("deeper"), tw = T.find("twelve", 0), fo = T.find("fourteen"), nest = T.find("nest"), ev = T.find("eval", 1);
    return (
      <>
        <Kin t={t} a={s(0).s + 0.2} b={s(0).e + 1.0} text="No eval." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={fos.s - 0.1} b={s(1).e + 0.2} text="FoundyOS" top={top} size={sz * 0.95} accent={ACCENT} sub="a desktop in your browser" />
        <Kin t={t} a={chops.s - 0.1} b={s(2).e + 0.3} text="Tokens." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={parser.s - 0.1} b={s(3).e + 0.2} text="A tree." top={top} size={sz} accent={ACCENT} />
        <Kin t={t} a={add.s - 0.1} b={s(4).e + 0.2} text="Calls nest." top={top} size={sz * 0.92} accent={ACCENT} />
        <Kin t={t} a={deeper.s - 0.1} b={s(5).e + 0.2} text="Deeper first." top={top} size={sz * 0.9} accent={MUL} />
        <Kin t={t} a={tw.s - 0.1} b={fo.s - 0.15} text="12" top={top} size={sz * 1.15} accent={MUL} bar={false} />
        <Kin t={t} a={fo.s - 0.1} b={s(6).e + 0.2} text="14" top={top} size={sz * 1.15} accent={ADD} bar={false} />
        <Kin t={t} a={nest.s - 0.1} b={s(7).e + 0.2} text="Depth = priority." top={top} size={sz * 0.74} accent={ACCENT} />
        <Kin t={t} a={ev.s - 0.1} b={s(8).e + 0.4} text="No eval." top={top} size={sz} accent={MUL} />
        <Kin t={t} a={s(9).s + 0.2} b={s(9).s + 1.6} text="Tidy." top={top} size={sz} accent={ACCENT} />
      </>
    );
  },
};
