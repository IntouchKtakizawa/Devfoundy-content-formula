import * as THREE from "three";
import {
  PAL, Scene, SceneFn, Slab, at, beam, binMesh, chip, diskDrive, fader, glowSprite, hex, label, lerp, mulberry32, miniDesk, ph, ramStick, rrect, S, E, stage, swarm, tabFrame,
} from "./film-l02-kit";

/* =============== A: a single glass window inside a browser tab (0 - 8.4 s) =============== */
export const sceneTab: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group();
  const st = stage(g, ctx, { floorY: -2.0, seed: 3, motes: 150 });
  const frame = tabFrame(ctx.env, 4.6, 3.2, "A browser tab"); frame.group.position.z = -0.18; g.add(frame.group);
  const win = new Slab(ctx.env, { w: 3.3, h: 2.0, kind: "blank", title: "Window", px: 640 }); win.group.position.y = frame.innerY; g.add(win.group);
  const ghosts = [PAL.blue, PAL.cyan, PAL.violet].map((tint, i) => { const s = new Slab(ctx.env, { w: 3.3, h: 2.0, kind: i === 1 ? "files" : i === 2 ? "term" : "blank", title: ["Files", "Terminal", "Window"][i], tint, px: 384 }); s.group.visible = false; g.add(s.group); return s; });
  const halo = glowSprite(PAL.violet, 11, 0.4); halo.position.set(0, 0, -1.5); g.add(halo);
  const sweep = glowSprite("#ffffff", 3, 0.0); sweep.scale.set(1.2, 7, 1); g.add(sweep);
  const sw = swarm(130, 11, (i, r) => [(r() - 0.5) * 3.2, (r() - 0.5) * 1.9 + frame.innerY, 0.05], PAL.cyan, 0.1, 8); g.add(sw.points);
  const dissS = E(T, 3) - 0.9, dissE = E(T, 3) + 0.3;
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const open = ph(abs, 0.1, 1.5);
      sw.set(ph(abs, 0, 1.6), 1 - ph(abs, 1.3, 2.2));
      win.setOpacity(open); win.group.scale.setScalar(0.88 + 0.12 * open); win.group.position.y = frame.innerY + Math.sin(abs * 0.9) * 0.04; win.setGlow(0.55 * (1 - ph(abs, 1.2, 2.6)));
      frame.fade(ph(abs, 0.9, 2.1) * (1 - ph(abs, dissS, dissE)));
      sweep.position.set(-4 + 8 * ph(abs, 0.2, 1.6), 0, 0.5); sweep.material.opacity = 0.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, (abs - 0.2) / 1.4)));
      halo.material.opacity = 0.2 + 0.25 * (1 - ph(abs, 0, 2.5));
      const mult = ph(abs, dissS + 0.2, dissE + 1.4);
      ghosts.forEach((s, i) => { s.setOpacity(mult * 0.9); s.group.position.set((i - 1) * 0.35 * mult, frame.innerY + (i + 1) * 0.28 * mult, -(i + 1) * 0.55 * mult); s.group.rotation.y = 0.12 * (i - 1) * mult; });
    },
  };
};

/* =============== B: separate panels -> a stack in depth -> one desktop plane (8.4 - 23.8 s) =============== */
type Pose = [number, number, number, number, number]; // x y z ry scale
export const sceneDesk: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group();
  const st = stage(g, ctx, { floorY: -2.4, seed: 21, motes: 170 });
  const rnd = mulberry32(77);
  const defs: { kind: any; title: string; tint: string; w: number; h: number }[] = [
    { kind: "blank", title: "Window", tint: PAL.violet, w: 2.3, h: 1.5 }, { kind: "dock", title: "", tint: PAL.violet, w: 3.8, h: 0.62 }, { kind: "files", title: "Files", tint: PAL.amber, w: 2.3, h: 1.5 },
    { kind: "term", title: "Terminal", tint: PAL.cyan, w: 2.3, h: 1.5 }, { kind: "trash", title: "Trash", tint: PAL.blue, w: 1.7, h: 1.7 }, { kind: "dock", title: "", tint: PAL.blue, w: 7.2, h: 0.4 },
    { kind: "edit", title: "Editor", tint: PAL.blue, w: 2.3, h: 1.5 }, { kind: "calc", title: "Calc", tint: PAL.violet, w: 1.8, h: 1.7 },
    ...[0, 1, 2, 3].map((i) => ({ kind: "blank" as const, title: ["Notes", "Tasks", "Photos", "Mail"][i], tint: [PAL.cyan, PAL.violet, PAL.blue, PAL.amber][i], w: 2.2, h: 1.45 })),
  ];
  const slabs = defs.map((d) => { const s = new Slab(ctx.env, { ...d, px: 448 }); g.add(s.group); return s; });
  const P0: Pose[] = [[-5.2, 0.5, 0.2, 0.12, 1], [-1.4, -1.1, 1.0, 0, 1], [1.5, 0.5, 0, -0.1, 1], [4.4, 0.2, 0.4, 0.1, 1], [7.4, 0.3, 0.1, -0.15, 1], [0, 3.2, -6, 0, 1], [-3, 1.4, -4.5, 0.2, 1], [3, -0.4, -4.2, -0.2, 1]];
  for (let i = 0; i < 4; i++) P0.push([(rnd() - 0.5) * 18, rnd() * 3 - 1, -3 - rnd() * 5, (rnd() - 0.5) * 0.7, 1]);
  const P1: Pose[] = defs.map((_, i) => [Math.sin(i * 1.3) * 1.6, Math.cos(i * 0.9) * 0.6, -i * 2.1, 0.22 * Math.sin(i * 0.7), 1]);
  const P2: Pose[] = [[0.2, 0.15, 0.25, 0, 1], [0, -1.95, 0.35, 0, 1], [-2.5, 0.75, 0.1, 0, 1], [2.5, 0.2, 0.18, 0, 1], [3.8, -1.2, 0.3, 0, 0.7], [0, 2.3, 0.05, 0, 1], [-3.4, -0.5, -0.1, 0, 1], [3.8, 1.5, -0.1, 0, 1], [0, 0, -3, 0, 1], [0, 0, -3, 0, 1], [0, 0, -3, 0, 1], [0, 0, -3, 0, 1]];
  const tags = [["Windows", at(T, "windows", 4)], ["Dock", at(T, "a dock", 4)], ["File manager", at(T, "file manager", 4)], ["Terminal", at(T, "a terminal", 4)], ["Trash", at(T, "trash can", 4)]] as [string, number][];
  const labels = tags.map(([txt]) => { const l = label(txt, { size: 0.3, glow: PAL.cyan, px: 80 }); g.add(l.mesh); return l; });
  const t1 = S(T, 5) - 0.3, t2 = S(T, 6) - 0.2;
  const tmp = new THREE.Vector3();
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const a = ph(abs, t1, t1 + 2.4), b = ph(abs, t2, t2 + 2.6);
      slabs.forEach((s, i) => {
        const p0 = P0[i], p1 = P1[i], p2 = P2[i]; const e0 = Math.min(1, a * 1.0); const dl = (i % 5) * 0.06;
        const aa = ph(abs, t1 + dl, t1 + 2.4 + dl), bb = ph(abs, t2 + dl, t2 + 2.6 + dl);
        const f = (k: number) => lerp(lerp(p0[k], p1[k], aa), p2[k], bb);
        const bob = (1 - bb) * Math.sin(abs * 0.7 + i) * 0.1;
        s.pose(f(0) + (1 - bb) * Math.sin(abs * 0.3 + i * 2) * 0.12, f(1) + bob, f(2), f(3), f(4));
        const appear = ph(abs, 8.4 + i * 0.07, 9.2 + i * 0.07) * (i >= 8 ? 1 - bb : 1);
        s.setOpacity(appear); s.setGlow(0);
        void e0;
      });
      tags.forEach(([, tw], k) => { const s = slabs[k]; const on = ph(abs, tw - 0.1, tw + 0.5) * (1 - ph(abs, S(T, 5) - 0.4, S(T, 5) + 0.3)); s.setGlow(on * 0.9); s.group.getWorldPosition(tmp); labels[k].mesh.position.set(s.group.position.x, s.group.position.y + s.h / 2 * s.group.scale.y + 0.38, s.group.position.z); labels[k].set(on); });
    },
  };
};

/* =============== C: the chip, hardware parts, a translucent OS layer, a ring of apps (23.8 - 31.9 s) =============== */
export const sceneChipVoid: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -1.0, rim: PAL.violet, fill: PAL.cyan, seed: 5, motes: 120 });
  const ch = chip(ctx.env, 1); g.add(ch.group);
  const ram = ramStick(ctx.env, 1); ram.group.position.set(-3.8, 0.35, 1.2); ram.group.rotation.y = 0.5; g.add(ram.group);
  const disk = diskDrive(ctx.env, 1); disk.group.position.set(3.8, 0.05, 1.2); g.add(disk.group);
  const lc = label("Processor", { size: 0.26, px: 72 }), lr = label("Memory", { size: 0.26, px: 72 }), ld = label("Disk", { size: 0.26, px: 72 }), lh = label("Hardware", { size: 0.34, color: PAL.cyan, glow: PAL.cyan, px: 80 });
  lc.mesh.position.set(0, 0.9, 2.2); lr.mesh.position.set(-3.8, 1.0, 1.2); ld.mesh.position.set(3.8, 0.95, 1.2); lh.mesh.position.set(0, -0.55, 3.2); g.add(lc.mesh, lr.mesh, ld.mesh, lh.mesh);
  const plate = new Slab(ctx.env, { w: 8.2, h: 5.2, kind: "blank", tint: PAL.violet, faceOp: 0, bodyOp: 0.5, px: 128, thick: 0.1 }); plate.group.rotation.x = -Math.PI / 2; g.add(plate.group);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.2, 5.2, 0.1)), new THREE.LineBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0.8 })); edges.rotation.x = -Math.PI / 2; g.add(edges);
  const lo = label("Operating system", { size: 0.32, color: PAL.violet, glow: PAL.violet, px: 80 }); lo.mesh.position.set(0, 1.55, 3.0); g.add(lo.mesh);
  const apps = [0, 1, 2, 3, 4, 5].map((i) => { const s = new Slab(ctx.env, { w: 1.5, h: 1.0, kind: (["files", "term", "edit", "blank", "calc", "blank"] as const)[i], title: ["Files", "Terminal", "Editor", "Notes", "Calc", "Photos"][i], tint: [PAL.amber, PAL.cyan, PAL.blue, PAL.violet, PAL.violet, PAL.cyan][i], px: 384 }); g.add(s.group); return s; });
  const la = label("Your programs", { size: 0.32, color: PAL.cream, glow: PAL.orange, px: 80 }); la.mesh.position.set(0, 4.2, 0.0); g.add(la.mesh);
  const halo = glowSprite(PAL.violet, 11, 0.4); halo.position.set(0, 0.4, -1.5); g.add(halo);
  const t0 = S(T, 7), tHw = at(T, "your hardware", 8), tBetween = at(T, "sits between", 8), tApps = at(T, "everything else", 8);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const c = ph(abs, t0 + 0.2, t0 + 1.4); ch.group.position.y = lerp(-2.2, 0.1, c); ch.group.scale.setScalar(0.3 + 0.7 * c); ch.pulse(0.5 + 0.5 * Math.sin(abs * 3));
      halo.material.opacity = 0.1 + 0.3 * c;
      const h = ph(abs, tHw - 0.3, tHw + 0.9);
      ram.group.visible = disk.group.visible = h > 0.01; ram.group.position.y = lerp(-1.5, 0.35, h); disk.group.position.y = lerp(-1.5, 0.05, h); disk.plate.rotation.y = abs * 0.8;
      lc.set(h); lr.set(h); ld.set(h); lh.set(ph(abs, tHw + 0.3, tHw + 1.2));
      const p = ph(abs, tBetween - 0.2, tBetween + 1.4); plate.group.position.set(lerp(14, 0, p), 1.55, 0); edges.position.copy(plate.group.position); plate.setOpacity(p); (edges.material as THREE.LineBasicMaterial).opacity = 0.8 * p; lo.set(ph(abs, tBetween + 0.8, tBetween + 1.6));
      apps.forEach((s, i) => { const k = ph(abs, tApps + i * 0.14, tApps + 0.9 + i * 0.14); const a = (i / 6) * Math.PI * 2 + abs * 0.2; s.pose(Math.sin(a) * 2.7, lerp(1.0, 3.1, k) + Math.sin(abs + i) * 0.06, Math.cos(a) * 1.6 - 0.2, a * 0.4, 0.5 + 0.5 * k); s.setOpacity(k); });
      la.set(ph(abs, tApps + 0.6, tApps + 1.4));
    },
  };
};

/* =============== D: sharing -> protection -> usable (31.9 - 52.4 s) =============== */
export const sceneShare: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -1.0, seed: 9, motes: 150 });
  const ch = chip(ctx.env, 0.7); g.add(ch.group);
  const ram = ramStick(ctx.env, 0.9); ram.group.position.set(-2.2, 0.3, 1.6); g.add(ram.group);
  const disk = diskDrive(ctx.env, 0.9); disk.group.position.set(2.2, 0.1, 1.6); g.add(disk.group);
  const lp = label("One processor", { size: 0.24, px: 72 }), lm = label("One pool of memory", { size: 0.24, px: 72 }), ld = label("One disk", { size: 0.24, px: 72 });
  lp.mesh.position.set(0, 1.0, 0.6); lm.mesh.position.set(-2.2, 1.0, 1.6); ld.mesh.position.set(2.2, 0.95, 1.6); g.add(lp.mesh, lm.mesh, ld.mesh);
  const N = 14; const kinds = ["blank", "files", "term", "edit", "blank", "calc", "blank"] as const;
  const progs = Array.from({ length: N }, (_, i) => { const s = new Slab(ctx.env, { w: 1.15, h: 0.78, kind: kinds[i % 7], title: ["App", "Files", "Shell", "Editor", "App", "Calc", "App"][i % 7], tint: [PAL.violet, PAL.blue, PAL.cyan, PAL.amber][i % 4], px: 320 }); g.add(s.group); return s; });
  const walls = [-1.05, 1.05].flatMap((v) => [0, 1].map((ax) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.4), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); if (ax === 0) m.position.set(v, 0, 0), m.rotation.y = Math.PI / 2; else m.position.set(0, 0, v); g.add(m); return m; }));
  const flare = glowSprite(PAL.orange, 1.8, 0); g.add(flare);
  const icons = [["F", "Files"], [">_", "Shell"], ["Aa", "Text"], ["#", "Calc"], ["T", "Trash"]].map(([ic, ti], i) => { const s = new Slab(ctx.env, { w: 0.8, h: 0.8, kind: "tile", icon: ic, title: ti, tint: [PAL.amber, PAL.cyan, PAL.blue, PAL.violet, PAL.red][i], px: 256 }); g.add(s.group); return s; });
  const dock = new Slab(ctx.env, { w: 4.2, h: 0.62, kind: "dock", px: 512 }); g.add(dock.group);
  const lw = label("Protection", { size: 0.38, color: PAL.cyan, glow: PAL.cyan, px: 80 }); lw.mesh.position.set(0, 2.8, -2.0); g.add(lw.mesh);
  const lu = label("Something usable", { size: 0.38, color: PAL.cream, glow: PAL.orange, px: 80 }); lu.mesh.position.set(0, 3.0, -1.0); g.add(lu.mesh);
  const t9 = S(T, 9), t11 = S(T, 11), t13 = S(T, 13); const tDoz = at(T, "dozens of programs", 10), tPool = at(T, "one pool", 10), tDisk = at(T, "one disk", 10), tWreck = at(T, "wreck another", 12), tRead = at(T, "read what", 12);
  const cells: [number, number][] = [[-3.4, -3.4], [0, -3.4], [3.4, -3.4], [-3.4, 0], [0, 0], [3.4, 0], [-3.4, 3.4], [0, 3.4], [3.4, 3.4]];
  const desk: [number, number, number][] = [[-2.4, 1.2, 0], [0.4, 0.3, 0.2], [2.6, 1.0, 0], [-1.2, -0.5, 0.4], [2.2, -0.4, 0.3]];
  const bounce = (abs: number, t0: number) => { const u = (abs - t0) / 0.9; if (u < 0 || u > 1) return 0; return Math.sin(u * Math.PI); };
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      ch.pulse(0.4 + 0.5 * Math.sin(abs * 4) * ph(abs, t9, t9 + 2)); ch.group.position.y = 0.0;
      const hw = ph(abs, t9 + 0.2, t9 + 1.2); ram.group.visible = disk.group.visible = true; ram.group.scale.setScalar(hw); disk.group.scale.setScalar(hw); disk.plate.rotation.y = abs;
      const fade2 = 1 - ph(abs, t11 - 0.3, t11 + 0.6);
      lp.set(ph(abs, t9 + 1.5, t9 + 2.3) * fade2); lm.set(ph(abs, tPool, tPool + 0.5) * fade2); ld.set(ph(abs, tDisk, tDisk + 0.5) * fade2);
      const pull = ph(abs, t9 + 0.3, tDoz + 2.8); const wallsK = ph(abs, t11, t11 + 1.2) * (1 - ph(abs, t13, t13 + 1.2)); const toDesk = ph(abs, t13, t13 + 1.8);
      progs.forEach((s, i) => {
        const a = (i / N) * Math.PI * 2 + i * 0.3; const R = lerp(7.5, 2.8, pull) + Math.sin(abs * 7 + i * 2.1) * 0.22 * pull; const jx = Math.sin(abs * 9.3 + i) * 0.16 * pull * (1 - wallsK), jz = Math.cos(abs * 8.1 + i * 1.7) * 0.16 * pull * (1 - wallsK);
        const ring: [number, number, number] = [Math.sin(a) * R + jx, 0.7 + Math.sin(abs * 1.7 + i) * 0.25 * (1 - wallsK), Math.cos(a) * R * 0.8 + jz];
        const ci = i < 9 ? i : -1;
        let x = ring[0], y = ring[1], z = ring[2]; let ry = a + Math.PI; let sc = 1;
        if (ci >= 0) { const cx = cells[ci][0] * 0.62, cz = cells[ci][1] * 0.62; const k = ph(abs, t11 + ci * 0.06, t11 + 1.0 + ci * 0.06); x = lerp(x, cx, k); z = lerp(z, cz, k); y = lerp(y, 0.8, k); ry = lerp(ry, 0, k); }
        else { sc = 1 - ph(abs, t11, t11 + 0.8); }
        if (ci === 3 || ci === 5) { const b = bounce(abs, ci === 3 ? tWreck : tRead); x += (ci === 3 ? 1 : -1) * 0.5 * b * wallsK; }
        if (ci >= 0 && i < 5) { const d = desk[i]; x = lerp(x, d[0], toDesk); y = lerp(y, d[1] + 0.2, toDesk); z = lerp(z, d[2] - 0.3, toDesk); ry = lerp(ry, 0, toDesk); sc = lerp(sc, 1.45, toDesk); }
        else if (ci >= 5) { sc *= 1 - ph(abs, t13, t13 + 0.7); }
        s.pose(x, y, z, ry, Math.max(0.001, sc)); s.setOpacity(ph(abs, t9 - 0.2 + i * 0.05, t9 + 0.6 + i * 0.05) * (sc > 0.01 ? 1 : 0));
        s.setGlow(ci === 3 || ci === 5 ? bounce(abs, ci === 3 ? tWreck : tRead) * 0.9 : 0);
      });
      walls.forEach((w, k) => { const h = Math.max(0.001, wallsK); w.scale.y = h; w.position.y = 1.2 * h; (w.material as THREE.MeshBasicMaterial).opacity = 0.22 * wallsK * (0.8 + 0.2 * Math.sin(abs * 3 + k)); });
      const b1 = bounce(abs, tWreck), b2 = bounce(abs, tRead); flare.position.set(-1.7 * 0.0 - 1.7 + 0.0, 0.8, -3.4 * 0.62 * 0); const bb = Math.max(b1, b2); flare.position.set(b1 > b2 ? -1.05 : 1.05, 0.8, 0); flare.material.opacity = 0.9 * Math.max(0, bb - 0.6) / 0.4;
      lw.set(ph(abs, t11 + 0.6, t11 + 1.4) * (1 - ph(abs, t13 - 0.3, t13 + 0.4)));
      const du = ph(abs, t13 + 0.6, t13 + 1.8); icons.forEach((s, i) => { s.pose(-3.5 + i * 0.9 + (i > 3 ? 0 : 0), 1.7 - (i % 2) * 0.0, 0.2, 0, 1); s.pose(-3.6, 1.8 - i * 0.95, 0.1, 0, 1); s.setOpacity(du); });
      dock.pose(0, -1.4, 0.4, 0, 1); dock.setOpacity(du); lu.set(ph(abs, t13 + 1.2, t13 + 2.0));
      ch.group.visible = abs < t13 + 1.2 && true; ram.group.visible = disk.group.visible = ch.group.visible;
    },
  };
};

/* =============== E: hardware -> kernel -> desktop as a 3D stack; web page as guest in a sandbox (52.4 - 72.7 s) =============== */
export const sceneKernel: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -3.6, seed: 31, motes: 140 });
  const Y = [-2.2, 0, 2.5];
  // hardware layer
  const board = new Slab(ctx.env, { w: 7.4, h: 4.2, kind: "blank", tint: PAL.blue, faceOp: 0, bodyOp: 0.5, px: 128, thick: 0.1 }); board.group.rotation.x = -Math.PI / 2; board.group.position.y = Y[0]; g.add(board.group);
  const ch = chip(ctx.env, 0.7); ch.group.position.set(0, Y[0] + 0.1, 0); g.add(ch.group);
  const ram = ramStick(ctx.env, 0.8); ram.group.position.set(-2.6, Y[0] + 0.3, 0.6); g.add(ram.group);
  const disk = diskDrive(ctx.env, 0.8); disk.group.position.set(2.6, Y[0] + 0.1, 0.6); g.add(disk.group);
  const hwPts: [number, number, number][] = [[0, Y[0] + 0.3, 0], [-2.6, Y[0] + 0.45, 0.6], [2.6, Y[0] + 0.25, 0.6]];
  // kernel layer
  const kplate = new Slab(ctx.env, { w: 7.4, h: 4.2, kind: "blank", tint: PAL.violet, faceOp: 0, bodyOp: 0.3, px: 128, thick: 0.08 }); kplate.group.rotation.x = -Math.PI / 2; kplate.group.position.y = Y[1]; g.add(kplate.group);
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x2a1860, emissive: hex(PAL.violet), emissiveIntensity: 2.0, metalness: 0.6, roughness: 0.2, envMap: ctx.env, transparent: true });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 2), coreMat); core.position.y = Y[1] + 0.6; g.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshBasicMaterial({ color: hex(PAL.cyan), wireframe: true, transparent: true, opacity: 0.5, toneMapped: false })); shell.position.copy(core.position); g.add(shell);
  const cglow = glowSprite(PAL.violet, 5, 0.6); cglow.position.copy(core.position); g.add(cglow);
  const threads = hwPts.map(() => beam(PAL.cyan, 0.02)); threads.forEach((b) => g.add(b.mesh));
  // desktop layer
  const dplate = new Slab(ctx.env, { w: 7.4, h: 4.2, kind: "blank", tint: PAL.cyan, faceOp: 0, bodyOp: 0.28, px: 128, thick: 0.08 }); dplate.group.rotation.x = -Math.PI / 2; dplate.group.position.y = Y[2]; g.add(dplate.group);
  const win = [0, 1, 2].map((i) => { const s = new Slab(ctx.env, { w: 2.2, h: 1.4, kind: (["files", "term", "edit"] as const)[i], title: ["Files", "Terminal", "Editor"][i], tint: [PAL.amber, PAL.cyan, PAL.blue][i], px: 384 }); s.group.rotation.x = -Math.PI / 2 + 0.0; s.group.position.set([-1.9, 1.6, -0.2][i], Y[2] + 0.18 + i * 0.05, [0.6, 0.9, -1.1][i]); g.add(s.group); return s; });
  const dockS = new Slab(ctx.env, { w: 3.4, h: 0.5, kind: "dock", px: 512 }); dockS.group.rotation.x = -Math.PI / 2; dockS.group.position.set(0, Y[2] + 0.15, 1.7); g.add(dockS.group);
  // labels (left of stack)
  const L = [label("Hardware", { size: 0.3, color: PAL.blue, glow: PAL.blue, px: 80 }), label("Kernel", { size: 0.3, color: PAL.violet, glow: PAL.violet, px: 80 }), label("Everything you see", { size: 0.3, color: PAL.cyan, glow: PAL.cyan, px: 80 })];
  L.forEach((l, i) => { l.mesh.position.set(-4.1, Y[i] + 0.5, 2.0); g.add(l.mesh); });
  // sandbox / tab frame around the desktop layer
  const frame = tabFrame(ctx.env, 8.2, 5.4, "A web page", PAL.cyan); frame.group.position.set(0, Y[2] + 0.9, 0.4); g.add(frame.group);
  const box = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2.4, 5.0), new THREE.MeshPhysicalMaterial({ color: 0x66aaff, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.0, clearcoat: 1, envMap: ctx.env, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide })); box.position.set(0, Y[2] + 0.5, 0); g.add(box);
  const boxEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.4, 2.4, 5.0)), new THREE.LineBasicMaterial({ color: hex(PAL.cyan), transparent: true, opacity: 0.9 })); boxEdges.position.copy(box.position); g.add(boxEdges);
  const lg = label("A guest, inside a sandbox", { size: 0.3, color: PAL.cyan, glow: PAL.cyan, px: 80 }); lg.mesh.position.set(0, Y[2] + 2.4, 2.8); g.add(lg.mesh);
  const arrows = [-2.4, 0, 2.4].map(() => beam(PAL.orange, 0.03)); arrows.forEach((a) => g.add(a.mesh));
  const sparks = [-2.4, 0, 2.4].map(() => glowSprite(PAL.orange, 0.9, 0)); sparks.forEach((s) => g.add(s));
  const t14 = S(T, 14), t15 = S(T, 15), t16 = S(T, 16), t17 = S(T, 17), t18 = S(T, 18), t18b = at(T, "inside a sandbox", 18);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      const hw = ph(abs, t14 - 1, t14); // hardware visible from the start of the scene
      void hw;
      const kOn = ph(abs, t14 - 0.2, t14 + 1.2); const flick = abs > t16 && abs < t17 + 0.2 ? 0.5 + 0.5 * Math.sin(abs * 38) * Math.sin(abs * 13) : 1; const dead = ph(abs, t17, t17 + 0.5); const back = ph(abs, t18 + 0.6, t18 + 1.6);
      const coreK = kOn * (1 - dead * 0.85 + back * 0.85) * (abs > t16 && abs < t17 + 0.8 ? flick : 1);
      core.scale.setScalar(Math.max(0.01, kOn)); core.rotation.y = abs * 0.6; core.rotation.x = abs * 0.3; shell.scale.setScalar(Math.max(0.01, kOn)); shell.rotation.y = -abs * 0.4; coreMat.emissiveIntensity = 2.2 * coreK; cglow.material.opacity = 0.65 * coreK; kplate.setOpacity(kOn);
      ch.pulse(0.5 + 0.5 * Math.sin(abs * 3));
      threads.forEach((b, i) => { const tgt = hwPts[i]; const k = ph(abs, t14 + 0.6 + i * 0.2, t14 + 1.4 + i * 0.2) * (1 - dead * (1 - back)); b.set(core.position.x, core.position.y, core.position.z, tgt[0], tgt[1], tgt[2], k); });
      const dk = ph(abs, t14 - 1.2, t14 - 0.2) ; dplate.setOpacity(dk); win.forEach((s) => s.setOpacity(dk)); dockS.setOpacity(dk);
      const hi = ph(abs, t15, t15 + 1.0) * (1 - ph(abs, t16, t16 + 0.6)); win.forEach((s, i) => s.setGlow(hi * 0.6 * (0.7 + 0.3 * Math.sin(abs * 2 + i)))); dplate.setGlow(hi * 0.1);
      L.forEach((l, i) => l.set(ph(abs, [t14 - 1, t14 + 0.3, t15 + 0.2][i], [t14 - 0.2, t14 + 1.0, t15 + 1.0][i]) * (1 - ph(abs, t16 + 0.2, t16 + 0.8) * (i === 2 ? 0 : 0))));
      frame.fade(ph(abs, t16 + 0.2, t16 + 1.6));
      const bx = ph(abs, t18b - 0.4, t18b + 1.2); box.visible = bx > 0.01; (box.material as THREE.MeshPhysicalMaterial).opacity = 0.13 * bx; (boxEdges.material as THREE.LineBasicMaterial).opacity = 0.9 * bx; boxEdges.visible = bx > 0.01; lg.set(ph(abs, t18b + 0.2, t18b + 1.0));
      arrows.forEach((a, i) => { const per = 1.6; const u = ((abs - t18b - 0.6 - i * 0.5) % per) / per; const on = abs > t18b + 0.5 ? 1 : 0; const x = [-2.4, 0, 2.4][i]; const y0 = Y[2] + 0.2; const yw = Y[2] - 0.7; const yy = lerp(y0, yw, Math.min(1, Math.max(0, u) * 1.4)); a.set(x, y0, 0.2, x, yy, 0.2, on * (u >= 0 ? 1 : 0)); const hit = u > 0.6 && u < 0.95 && on ? 1 : 0; sparks[i].position.set(x, yw, 0.2); sparks[i].material.opacity = 0.9 * hit; });
    },
  };
};

/* =============== F: the real thing vs an imitation, same ideas (72.7 - 81.4 s) =============== */
export const sceneImitation: SceneFn = (ctx) => {
  const { T } = ctx; const g = new THREE.Group(); const st = stage(g, ctx, { floorY: -2.2, seed: 41, motes: 130 });
  const real = miniDesk(ctx.env, 4.0, true, PAL.violet); real.group.position.set(-3.0, 0.2, 0); real.group.rotation.y = 0.3; g.add(real.group);
  const fake = miniDesk(ctx.env, 4.0, false, PAL.cyan); fake.group.position.set(3.0, 0.2, 0); fake.group.rotation.y = -0.3; g.add(fake.group);
  const lr = label("The real thing", { size: 0.32, color: PAL.violet, glow: PAL.violet, px: 80 }), lf = label("An imitation", { size: 0.32, color: PAL.cyan, glow: PAL.cyan, px: 80 }); lr.mesh.position.set(-3.0, 2.0, 0.4); lf.mesh.position.set(3.0, 2.0, 0.4); g.add(lr.mesh, lf.mesh);
  const bm = [0, 1, 2].map(() => beam(PAL.orange, 0.018)); bm.forEach((b) => g.add(b.mesh));
  const t19 = S(T, 19), t20 = S(T, 20);
  return {
    group: g,
    update: (abs) => {
      st.motesUpdate(abs);
      real.fade(ph(abs, t19 - 0.1, t19 + 0.9)); fake.fade(ph(abs, t19 + 1.6, t19 + 2.8));
      real.group.position.y = 0.2 + Math.sin(abs * 0.8) * 0.08; fake.group.position.y = 0.2 + Math.sin(abs * 0.8 + 1.5) * 0.08; real.group.rotation.y = 0.3 + Math.sin(abs * 0.4) * 0.1; fake.group.rotation.y = -0.3 - Math.sin(abs * 0.4) * 0.1;
      lr.set(ph(abs, t19 + 0.5, t19 + 1.2)); lf.set(ph(abs, t19 + 2.4, t19 + 3.1));
      const k = ph(abs, t20 + 0.9, t20 + 1.8); const ys = [[0.2, 0.2], [-0.4, -0.4], [-1.05, -1.05]]; void ys;
      bm.forEach((b, i) => { const y = [0.5, -0.1, -1.1][i] + 0.2; const x0 = -3.0 + [0.4, 1.0, 0.0][i], x1 = 3.0 - [0.4, 1.0, 0.0][i]; b.set(x0 + 1.0, y, 0.4, lerp(x0 + 1.0, x1 - 1.0, k), y, 0.4, k * (0.5 + 0.5 * Math.sin(abs * 3 + i))); });
    },
  };
};
