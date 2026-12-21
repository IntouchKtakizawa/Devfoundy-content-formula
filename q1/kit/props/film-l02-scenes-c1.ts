import * as THREE from "three";
import { PAL, Scene, SceneFn, Slab, at, beam, binMesh, DataCard, cardBg, diskDrive, glowSprite, hex, label, lerp, ph, ramStick, S, E, stage, tabFrame, mulberry32, Label } from "./film-l02-kit";
import { RoundedBoxGeometry } from "../../../components/core/common";
import { FONT_MONO } from "../../../components/brand/tokens";
import type { Timeline } from "../types";

/* =============== M: a window onto a void, a locked door, then localStorage as a storage rack (176.7 - 195.0 s) =============== */
export const sceneStorage: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.4, seed: 131, motes: 150 });
  const frame = tabFrame(ctx.env, 4.8, 3.4, "A browser tab"); g.add(frame.group);
  const void_ = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.8), new THREE.MeshBasicMaterial({ color: hex("#7a6bff"), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); void_.position.set(0, -0.15, -0.1); frame.group.add(void_);
  const halo = glowSprite(PAL.violet, 8, 0.0); halo.position.set(0, 0, -0.6); frame.group.add(halo);
  const win = new Slab(ctx.env, { w: 2.0, h: 1.3, kind: "blank", title: "Window", tint: PAL.violet, px: 448 }); win.group.position.set(0, -0.2, 0.1); frame.group.add(win.group);
  // door of light + lock + faint disk
  const door = new THREE.Group(); g.add(door);
  const post = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.8, 0.1), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, toneMapped: false })); m.position.set(x, 0.1, 0); door.add(m); return m; };
  const p1 = post(-0.9), p2 = post(0.9); const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, toneMapped: false })); lintel.position.set(0, 2.0, 0); door.add(lintel);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.8), new THREE.MeshBasicMaterial({ color: hex(PAL.blue), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); panel.position.y = 0.1; door.add(panel);
  const lockBody = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.5, 0.2, 2, 0.06), new THREE.MeshStandardMaterial({ color: hex(PAL.orange), emissive: hex(PAL.orange), emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3 })); lockBody.position.set(0, 0.0, 0.12); door.add(lockBody);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd9d9e8, metalness: 1, roughness: 0.2, envMap: ctx.env })); shackle.position.set(0, 0.25, 0.12); door.add(shackle);
  const disk = diskDrive(ctx.env, 1.5); disk.group.position.set(5.2, -0.6, -2.5); disk.group.rotation.x = 0.5; g.add(disk.group);
  const spark = glowSprite(PAL.orange, 1.6, 0); g.add(spark); const ray = beam(PAL.cyan, 0.03); g.add(ray.mesh);
  const ld = label("Your real disk", { size: 0.3, px: 72 }); ld.mesh.position.set(5.2, 1.0, -2.5); g.add(ld.mesh);
  const lno = label("Not allowed", { size: 0.34, color: PAL.red, glow: PAL.red, px: 80 }); lno.mesh.position.set(0, 2.6, 0.3); g.add(lno.mesh);
  // storage rack
  const rack = new THREE.Group(); g.add(rack); const drawers: THREE.Mesh[] = []; const dmats: THREE.MeshStandardMaterial[] = [];
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.6, 1.2, 3, 0.06), new THREE.MeshPhysicalMaterial({ color: 0x20245a, transparent: true, opacity: 0.35, roughness: 0.1, clearcoat: 1, envMap: ctx.env, depthWrite: false })); rack.add(cab);
  for (let i = 0; i < 5; i++) { const m = new THREE.MeshStandardMaterial({ color: 0x2c3170, metalness: 0.6, roughness: 0.3, envMap: ctx.env, emissive: hex(PAL.violet), emissiveIntensity: 0.15 }); dmats.push(m); const d = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.4, 1.0, 2, 0.04), m); d.position.set(0, -1.0 + i * 0.5, 0.05); rack.add(d); drawers.push(d); }
  const lls = label("localStorage", { size: 0.4, color: PAL.cyan, glow: PAL.cyan, px: 90 }); lls.mesh.position.set(0, 1.9, 0.9); g.add(lls.mesh);
  const lines = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 - i * 0.2, 0.08), new THREE.MeshBasicMaterial({ color: hex(PAL.cream), transparent: true, opacity: 0, toneMapped: false })); g.add(m); return m; });
  const lt = label("It keeps text", { size: 0.28, px: 72 }); lt.mesh.position.set(-2.3, 0.4, 0.9); g.add(lt.mesh);
  const lk = label("and survives closing the tab", { size: 0.28, color: PAL.orange, glow: PAL.orange, px: 72 }); lk.mesh.position.set(0, -2.0, 1.0); g.add(lk.mesh);
  const t45 = S(T, 45), t46 = S(T, 46), t48 = S(T, 48), t49 = S(T, 49), t50 = S(T, 50), t51 = S(T, 51);
  const tClose = t50 + 1.1, tOpen = t50 + 1.9;
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const p1k = ph(abs, t45 - 0.2, t45 + 0.9); const p2k = ph(abs, t46 - 0.3, t46 + 0.7); const p3 = ph(abs, t48 - 0.3, t48 + 0.9);
      const framePos = lerp(lerp(0, -3.8, p2k), 0, p3);
      const closing = ph(abs, tClose, tClose + 0.4) * (1 - ph(abs, tOpen, tOpen + 0.5));
      frame.group.position.set(framePos, 0.2 + Math.sin(abs * 0.7) * 0.05, 0); frame.group.scale.set(lerp(1, 0.75, p2k) * (1 - 0.0) * lerp(1, 1, p3), Math.max(0.04, lerp(1, 0.75, p2k) * (1 - 0.96 * closing)), 1);
      frame.fade(p1k * (1 - p3 * 0.0)); win.setOpacity(p1k * (1 - p3) ); void_.material.opacity = 0.4 * p1k * (1 - p3); halo.material.opacity = 0.45 * p1k * (1 - p3);
      const dk = p2k * (1 - p3); door.position.set(-0.4, 0.1, 0); door.visible = dk > 0.01; [p1, p2, lintel].forEach((m) => ((m.material as THREE.Material).opacity = dk)); (panel.material as THREE.MeshBasicMaterial).opacity = 0.3 * dk * (0.8 + 0.2 * Math.sin(abs * 3)); lockBody.scale.setScalar(Math.max(0.01, dk)); shackle.scale.setScalar(Math.max(0.01, dk));
      disk.group.visible = dk > 0.01; disk.plate.rotation.y = abs * 0.5; disk.mat.opacity = 0.4; disk.mat.transparent = true; ld.set(ph(abs, t46 + 0.6, t46 + 1.3) * (1 - p3)); lno.set(ph(abs, S(T, 47) - 0.2, S(T, 47) + 0.5) * (1 - p3));
      const rayK = p2k * (1 - p3) * (abs > t46 + 0.8 ? 1 : 0); const rphase = ((abs - t46) * 0.7) % 1; ray.set(framePos + 1.4, 0, 0.1, lerp(framePos + 1.4, -1.3, Math.min(1, rphase * 1.4)), 0, 0.1, rayK); spark.position.set(-1.3, 0, 0.2); spark.material.opacity = 0.9 * rayK * (rphase > 0.65 ? 1 : 0);
      const rk = p3; rack.visible = rk > 0.01; rack.position.set(0, -0.1 + (1 - rk) * -1.0, 0.1); rack.scale.setScalar(0.6 + 0.4 * rk);
      cab.material.opacity = 0.35 * rk * (1 - closing * 0.0); lls.set(ph(abs, t49, t49 + 0.6) * rk);
      const ing = [0, 1, 2].map((i) => ph(abs, t50 + 0.1 + i * 0.3, t50 + 0.7 + i * 0.3)); lines.forEach((m, i) => { m.position.set(0, -1.0 + 2 * 0.5 + (i - 1) * 0.2 + 0.1, lerp(3.2, 0.6, ing[i])); (m.material as THREE.MeshBasicMaterial).opacity = 0.9 * Math.sin(Math.PI * Math.min(1, ing[i])) * (ing[i] > 0 ? 1 : 0); });
      drawers.forEach((d, i) => { dmats[i].emissiveIntensity = 0.15 + (i === 2 ? 1.6 * ph(abs, t48 + 0.3, t48 + 1.2) : 0) + (i === 2 ? 0.6 * ph(abs, t50 + 0.7, t50 + 1.2) : 0); d.position.z = 0.05 + (i === 2 ? 0.25 * ph(abs, t48 + 0.4, t48 + 1.0) * (1 - ph(abs, t50 + 0.8, t50 + 1.2)) : 0); });
      lt.set(ph(abs, t50 + 0.1, t50 + 0.7) * (1 - ph(abs, t50 + 1.5, t50 + 2.0))); lk.set(ph(abs, tOpen + 0.3, tOpen + 0.9) * (1 - ph(abs, t51 - 0.4, t51 + 0.1)));
    },
  };
};

/* =============== N: a filesystem as a parent-link tree (generic builder, used twice) =============== */
type FSNode = { n: string; p: number; folder: boolean; x: number; y: number };
const NODES: FSNode[] = [
  { n: "/", p: -1, folder: true, x: 0, y: 2.8 }, { n: "docs", p: 0, folder: true, x: -3.6, y: 1.3 }, { n: "pics", p: 0, folder: true, x: 0.4, y: 1.3 }, { n: "notes", p: 0, folder: true, x: 3.8, y: 1.3 },
  { n: "work", p: 1, folder: true, x: -5.0, y: -0.1 }, { n: "school", p: 1, folder: true, x: -2.6, y: -0.1 }, { n: "trip", p: 2, folder: true, x: -0.5, y: -0.1 }, { n: "c", p: 2, folder: false, x: 1.4, y: -0.1 },
  { n: "a", p: 3, folder: false, x: 3.0, y: -0.1 }, { n: "b", p: 3, folder: false, x: 4.6, y: -0.1 }, { n: "todo", p: 4, folder: false, x: -5.7, y: -1.5 }, { n: "plan", p: 4, folder: false, x: -4.3, y: -1.5 },
  { n: "report", p: 5, folder: false, x: -2.6, y: -1.5 }, { n: "img1", p: 6, folder: false, x: -1.3, y: -1.5 }, { n: "img2", p: 6, folder: false, x: 0.1, y: -1.5 },
];
const depth = (i: number): number => (NODES[i].p < 0 ? 0 : 1 + depth(NODES[i].p));
export type FSCfg = { tint: string; accent: string; bin: boolean; backups: boolean; ev: (T: Timeline) => { grow: number; pulse: number; move: number; loop: number; block: number; trash: number; restore: number } };
export const makeFS = (cfg: FSCfg): SceneFn => (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.6, seed: 141, motes: 130 }); const ev = cfg.ev(T);
  const nodeG = NODES.map((nd, i) => {
    const grp = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: nd.folder ? 0x3b2e92 : 0x8a6a1e, emissive: hex(nd.folder ? cfg.tint : PAL.amber), emissiveIntensity: nd.folder ? 0.7 : 0.5, metalness: 0.5, roughness: 0.25, envMap: ctx.env, transparent: true });
    const m = new THREE.Mesh(nd.folder ? new RoundedBoxGeometry(0.62, 0.46, 0.4, 2, 0.06) : new RoundedBoxGeometry(0.36, 0.46, 0.06, 2, 0.03), mat); grp.add(m);
    if (nd.folder) { const tab = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.09, 0.38, 2, 0.02), mat); tab.position.set(-0.17, 0.27, 0); grp.add(tab); }
    const lb = label(nd.n, { size: 0.16, px: 64 }); lb.mesh.position.set(0, -0.42, 0.25); grp.add(lb.mesh); g.add(grp); return { grp, mat, lb };
  });
  const edges = NODES.map((nd, i) => { if (nd.p < 0) return null; const b = beam(PAL.cyan, 0.018); g.add(b.mesh); return b; });
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: hex(PAL.cream), size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })); const dpos = new Float32Array(NODES.length * 3); dots.geometry.setAttribute("position", new THREE.BufferAttribute(dpos, 3)); dots.frustumCulled = false; g.add(dots);
  const bin = binMesh(ctx.env, 1.1); const binPos = new THREE.Vector3(6.0, -1.9, 0.3); bin.position.copy(binPos); g.add(bin);
  const lbin = label("Trash", { size: 0.26, color: PAL.cyan, glow: PAL.cyan, px: 72 }); lbin.mesh.position.set(binPos.x, binPos.y - 0.9, 0.4); g.add(lbin.mesh);
  const lpar = label("parent", { size: 0.26, color: PAL.orange, glow: PAL.orange, px: 72 }); lpar.mesh.position.set(3.7, 0.5, 0.4); g.add(lpar.mesh);
  const lmov = label("one parent reference", { size: 0.26, color: PAL.orange, glow: PAL.orange, px: 72 }); lmov.mesh.position.set(0, 0.5, 0.8); g.add(lmov.mesh);
  const lblk = label("Blocked", { size: 0.34, color: PAL.red, glow: PAL.red, px: 80 }); lblk.mesh.position.set(-5.0, -0.8, 0.8); g.add(lblk.mesh);
  const lloop = label("A loop", { size: 0.34, color: PAL.red, glow: PAL.red, px: 80 }); lloop.mesh.position.set(-4.2, 2.0, 0.8); g.add(lloop.mesh);
  const lren = label("renamed", { size: 0.24, color: PAL.green, glow: PAL.green, px: 72 }); g.add(lren.mesh);
  const shield = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: hex(PAL.red), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); g.add(shield);
  const flash = glowSprite(PAL.red, 2.4, 0); g.add(flash);
  const backups = [0, 1, 2].map((i) => { const s = new Slab(ctx.env, { w: 1.2, h: 0.8, kind: "blank", title: "Backup", tint: PAL.cyan, px: 256 }); s.pose(-6.0 + i * 0.2, -2.0 + i * 0.12, 0.2 - i * 0.2); if (cfg.backups) g.add(s.group); return s; });
  const lbk = label("Backups", { size: 0.26, color: PAL.cyan, glow: PAL.cyan, px: 72 }); lbk.mesh.position.set(-6.0, -2.9, 0.4); if (cfg.backups) g.add(lbk.mesh);
  const base = NODES.map((n) => new THREE.Vector3(n.x, n.y, 0)); const tgtA = new THREE.Vector3(-3.9, -0.1, 0); const nearTodo = new THREE.Vector3(-5.4, -1.0, 0);
  const posOf = (i: number, abs: number, out: THREE.Vector3) => {
    out.copy(base[i]);
    if (i === 8) { const e = ph(abs, ev.move, ev.move + 1.6); out.lerp(tgtA, e); out.y += Math.sin(e * Math.PI) * 0.9; }
    if (i === 1) { const l = ph(abs, ev.loop, ev.loop + 1.6) * (1 - ph(abs, ev.block, ev.block + 0.9)); out.lerp(nearTodo, l * 0.62); out.y += Math.sin(l * Math.PI) * 0.15; }
    if (i === 7) { const tk = ph(abs, ev.trash, ev.trash + 1.3) * (1 - ph(abs, ev.restore, ev.restore + 1.3)); const arc = Math.sin(tk * Math.PI) * 0.8; out.lerp(new THREE.Vector3(binPos.x, binPos.y + 0.3, binPos.z), tk); out.y += arc; }
    return out;
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3(); const red = hex(PAL.red), cy = hex(PAL.cyan);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const lp = ph(abs, ev.loop, ev.loop + 1.6) * (1 - ph(abs, ev.block, ev.block + 0.9)); const blockK = ph(abs, ev.block - 0.1, ev.block + 0.25) * (1 - ph(abs, ev.block + 0.6, ev.block + 1.4));
      NODES.forEach((nd, i) => {
        const dp = depth(i); const k = ph(abs, ev.grow + dp * 0.5, ev.grow + dp * 0.5 + 0.8);
        posOf(i, abs, A); const o = nodeG[i]; o.grp.position.copy(A); o.grp.scale.setScalar(Math.max(0.001, k) * (i === 7 ? 1 - 0.2 * ph(abs, ev.trash, ev.trash + 1.3) * (1 - ph(abs, ev.restore, ev.restore + 1.3)) : 1)); o.grp.visible = k > 0.003; o.grp.rotation.y = Math.sin(abs * 0.8 + i) * 0.12;
        const dim = i === 7 ? 0.5 * ph(abs, ev.trash, ev.trash + 1.3) * (1 - ph(abs, ev.restore, ev.restore + 1.3)) : 0; o.mat.opacity = 1 - dim; o.lb.set(k * (1 - dim));
        o.mat.emissiveIntensity = (nd.folder ? 0.7 : 0.5) + (i === 1 || i === 10 || i === 4 ? lp * 1.4 : 0) + (i === 8 ? ph(abs, ev.move, ev.move + 0.4) * (1 - ph(abs, ev.move + 1.6, ev.move + 2.2)) * 1.2 : 0);
        const ed = edges[i]; if (!ed) return;
        let pi = nd.p; B.copy(posOf(pi, abs, new THREE.Vector3()));
        if (i === 8) { const e = ph(abs, ev.move, ev.move + 1.6); B.copy(posOf(3, abs, new THREE.Vector3())).lerp(posOf(1, abs, new THREE.Vector3()), e); }
        const loopEdge = i === 10 || i === 4 || i === 1; const redK = loopEdge ? lp : 0;
        (ed.mesh.material as THREE.MeshBasicMaterial).color.copy(cy).lerp(red, redK);
        if (i === 1) { B.copy(posOf(0, abs, new THREE.Vector3())).lerp(posOf(10, abs, new THREE.Vector3()), lp); }
        ed.set(A.x, A.y + 0.2, A.z, B.x, B.y - 0.2, B.z, Math.min(1, k * 2) * (0.5 + 0.5 * (1 - 0)));
      });
      // little data dots travelling child -> parent
      const dk = ph(abs, ev.pulse, ev.pulse + 0.6) * (1 - ph(abs, ev.move - 0.2, ev.move + 0.2)) ; let d = 0;
      NODES.forEach((nd, i) => { if (nd.p < 0) return; const u = (abs * 0.45 + i * 0.137) % 1; posOf(i, abs, A); posOf(nd.p, abs, B); dpos[d * 3] = lerp(A.x, B.x, u); dpos[d * 3 + 1] = lerp(A.y, B.y, u); dpos[d * 3 + 2] = 0.1; d++; }); dots.geometry.attributes.position.needsUpdate = true; (dots.material as THREE.PointsMaterial).opacity = 0.9 * dk; dots.visible = dk > 0.01;
      lpar.set(ph(abs, ev.pulse + 0.8, ev.pulse + 1.4) * (1 - ph(abs, ev.pulse + 3.2, ev.pulse + 3.8)));
      lmov.mesh.position.set(-1.2, 0.8, 0.8); lmov.set(ph(abs, ev.move + 0.4, ev.move + 1.0) * (1 - ph(abs, ev.move + 2.6, ev.move + 3.2)));
      lloop.set(ph(abs, ev.loop + 0.8, ev.loop + 1.4) * (1 - ph(abs, ev.block - 0.1, ev.block + 0.2)));
      posOf(10, abs, A); shield.position.set(A.x + 0.55, A.y + 0.55, 0.35); shield.rotation.z = 0.8; (shield.material as THREE.MeshBasicMaterial).opacity = 0.45 * blockK; shield.visible = blockK > 0.01; flash.position.copy(shield.position); flash.material.opacity = 0.9 * blockK; lblk.set(ph(abs, ev.block, ev.block + 0.4) * (1 - ph(abs, ev.block + 1.4, ev.block + 2.0)));
      const bk = cfg.bin ? ph(abs, ev.trash - 1.2, ev.trash - 0.2) : 0; bin.visible = bk > 0.01; bin.scale.setScalar(Math.max(0.001, bk)); lbin.set(bk);
      posOf(7, abs, A); lren.mesh.position.set(A.x, A.y + 0.55, 0.4); lren.set(ph(abs, ev.restore + 1.0, ev.restore + 1.5) * (1 - ph(abs, ev.restore + 3.0, ev.restore + 3.5)) * (ev.restore < 1e6 ? 1 : 0));
      if (cfg.backups) { const bb = ph(abs, ev.grow + 2.0, ev.grow + 3.0); backups.forEach((s, i) => s.setOpacity(bb)); lbk.set(bb); }
    },
  };
};

/* =============== scan: stored blocks, one is corrupt (generic, used twice) =============== */
export type ScanCfg = { start: (T: Timeline) => number; scan: (T: Timeline) => number; labels: string[]; replace: boolean; broken: number };
export const makeScan = (cfg: ScanCfg): SceneFn => (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.0, seed: 151, motes: 130, rim: PAL.blue });
  const t0 = cfg.start(T), tS = cfg.scan(T); const N = cfg.labels.length; const gap = 1.7; const x0 = -((N - 1) * gap) / 2;
  const rnd = mulberry32(99);
  const blocks = cfg.labels.map((lb, i) => { const s = new Slab(ctx.env, { w: 1.35, h: 1.9, kind: "term", title: lb, lines: ["{ ... }", "text", "text", "ok"], tint: [PAL.violet, PAL.blue, PAL.cyan][i % 3], px: 320 }); s.pose(x0 + i * gap, 0.2, 0); g.add(s.group); return s; });
  const fresh = new Slab(ctx.env, { w: 1.35, h: 1.9, kind: "term", title: "default", lines: ["{ }", "", "", "fresh"], tint: PAL.green, px: 320 }); fresh.pose(x0 + cfg.broken * gap, 0.2, 0); g.add(fresh.group);
  const crack = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, (_, i) => new THREE.Vector3((rnd() - 0.5) * 1.0 + (i % 2 ? 0.2 : -0.2), (i / 12 - 0.5) * 1.8, 0.08))), new THREE.LineBasicMaterial({ color: hex(PAL.red), transparent: true, opacity: 0 })); crack.position.set(x0 + cfg.broken * gap, 0.2, 0); g.add(crack);
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.6), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); g.add(sweep);
  const checks = cfg.labels.map(() => glowSprite(PAL.green, 0.8, 0)); checks.forEach((c) => g.add(c));
  const flash = glowSprite(PAL.red, 2.4, 0); g.add(flash);
  const l1 = label("Check before trusting", { size: 0.32, color: PAL.cyan, glow: PAL.cyan, px: 80 }); l1.mesh.position.set(0, 2.5, 0.4); g.add(l1.mesh);
  const l2 = label(cfg.replace ? "A fresh default replaces it; the rest are untouched" : "Damaged data is discarded", { size: 0.28, color: PAL.cream, glow: PAL.orange, px: 72 }); l2.mesh.position.set(0, -1.7, 0.6); g.add(l2.mesh);
  const dur = 3.6; const tBreak = tS + dur * ((cfg.broken + 0.5) / N);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs); const sk = ph(abs, tS, tS + dur); const sx = lerp(x0 - 1.2, x0 + (N - 1) * gap + 1.2, sk);
      sweep.position.set(sx, 0.2, 0.2); (sweep.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, (abs - tS) / dur))); sweep.visible = abs > tS && abs < tS + dur;
      const brk = ph(abs, tBreak, tBreak + 0.5); const gone = ph(abs, tBreak + 0.7, tBreak + 1.7);
      blocks.forEach((s, i) => {
        const appear = ph(abs, t0 - 0.1 + i * 0.1, t0 + 0.8 + i * 0.1); const passed = abs > x0 + i * gap ? 1 : 0; void passed;
        const tpass = tS + dur * ((i + 0.5) / N); const ok = ph(abs, tpass, tpass + 0.4);
        if (i === cfg.broken) { s.setOpacity(appear * (1 - gone)); s.pose(x0 + i * gap + Math.sin(abs * 40) * 0.03 * brk * (1 - gone), 0.2 - gone * 1.6, -gone * 0.8, gone * 0.6); s.setGlow(brk * 0.8); }
        else { s.setOpacity(appear); s.setGlow(ok * 0.5); }
        checks[i].position.set(x0 + i * gap, 1.5, 0.3); checks[i].material.opacity = i === cfg.broken ? 0 : 0.9 * ok * (1 - ph(abs, tpass + 1.0, tpass + 1.6));
      });
      (crack.material as THREE.LineBasicMaterial).opacity = brk * (1 - gone); crack.visible = brk > 0.01 && gone < 0.99; flash.position.set(x0 + cfg.broken * gap, 0.2, 0.4); flash.material.opacity = 0.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, (abs - tBreak) / 0.9)));
      fresh.setOpacity(cfg.replace ? ph(abs, tBreak + 1.5, tBreak + 2.3) : 0); l1.set(ph(abs, tS - 0.3, tS + 0.4)); l2.set(ph(abs, tBreak + 0.9, tBreak + 1.6));
    },
  };
};
void ramStick; void E; void DataCard; void cardBg; void FONT_MONO;
